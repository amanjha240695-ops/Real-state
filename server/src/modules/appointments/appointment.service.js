import crypto from 'crypto';
import { Appointment } from '../../models/Appointment.model.js';
import { Property } from '../../models/Property.model.js';
import { Transaction } from '../../models/Transaction.model.js';
import { User } from '../../models/User.model.js';
import { ApiError } from '../../utils/ApiError.js';
import { razorpayInstance } from '../../config/razorpay.js';
import { PROPERTY_STATUS } from '../../utils/constants.js';
import * as notificationService from '../notifications/notification.service.js';

const MAX_TRANCHE_LIMIT = 50000; // ₹50,000 Razorpay Test Mode per-transaction cap

const ACTIVE_LOCK_STATUSES = [
  'PENDING_HOST_APPROVAL',
  'CONFIRMED',
  'DEAL_LOCK_PENDING_BUYER',
  'DEAL_LOCKED',
];

const UNLOCKED_CONTACT_STATUSES = [
  'CONFIRMED',
  'DEAL_LOCK_PENDING_BUYER',
  'DEAL_LOCKED',
];

// Verifies BOTH HMAC signature AND live Razorpay payment status/order/amount when not in local dev bypass
const verifyGatewayPayment = async ({
  orderId,
  paymentId,
  signature,
  expectedAmountInr,
}) => {
  if (!orderId || !paymentId || !signature) {
    throw new ApiError(400, 'Missing Razorpay orderId, paymentId, or signature.');
  }

  const isDevBypassAllowed =
    process.env.NODE_ENV !== 'production' &&
    (signature === 'mock_signature' || signature === 'test_signature');

  if (isDevBypassAllowed) {
    return true;
  }

  const secret = (process.env.RAZORPAY_KEY_SECRET || '').trim();
  if (!secret) {
    throw new ApiError(500, 'Payment gateway secret is not configured.');
  }

  const expectedSignature = crypto
    .createHmac('sha256', secret)
    .update(`${orderId}|${paymentId}`)
    .digest('hex');

  if (expectedSignature !== signature) {
    throw new ApiError(400, 'Invalid payment signature. Transaction compromised.');
  }

  // Live Razorpay gateway fetch verification: confirms payment exists, matches order_id, status & amount
  try {
    const gatewayPayment = await razorpayInstance.payments.fetch(paymentId);
    if (!gatewayPayment || gatewayPayment.order_id !== orderId) {
      throw new ApiError(400, 'Razorpay payment does not match the generated order.');
    }
    if (!['captured', 'authorized'].includes(gatewayPayment.status)) {
      throw new ApiError(400, `Payment is not captured on Razorpay (status: ${gatewayPayment.status}).`);
    }
    if (
      typeof expectedAmountInr === 'number' &&
      expectedAmountInr > 0 &&
      Number(gatewayPayment.amount) < Math.round(expectedAmountInr * 100)
    ) {
      throw new ApiError(400, 'Captured Razorpay payment amount is less than required tranche.');
    }
  } catch (err) {
    if (err instanceof ApiError) throw err;
    throw new ApiError(
      400,
      `Razorpay gateway verification failed: ${err?.error?.description || err.message}`
    );
  }

  return true;
};

// Non-fatal notification helper
const safeNotify = async (payload) => {
  try {
    await notificationService.createNotification(payload);
  } catch (err) {
    console.error('[Notification non-fatal error]:', err.message);
  }
};

// Hide Host phone/email from Buyer until appointment reaches CONFIRMED
const sanitizeAppointmentForViewer = (appointmentDoc, viewerRole = 'BUYER') => {
  if (!appointmentDoc) return appointmentDoc;
  const apt = appointmentDoc.toObject ? appointmentDoc.toObject() : { ...appointmentDoc };

  if (viewerRole === 'BUYER' && !UNLOCKED_CONTACT_STATUSES.includes(apt.status)) {
    if (apt.host && typeof apt.host === 'object') {
      apt.host = {
        ...apt.host,
        phone: undefined,
        email: undefined,
      };
    }
  }
  return apt;
};

// Tiered Legal Paperwork Assistance Fee Helper
export const calculatePaperworkSlabFee = (propertyPrice) => {
  const price = Number(propertyPrice) || 0;
  if (price <= 10000000) return 25000;
  if (price <= 100000000) return 45000;
  return Math.round((price * 2) / 100);
};

// 1. Create Appointment Intent & Generate Buyer Stage-1 Razorpay Order
export const initiateAppointment = async (buyerId, data) => {
  const { propertyId, preferredDate, timeSlot, notes } = data;

  if (!propertyId || !preferredDate || !timeSlot) {
    throw new ApiError(400, 'Property ID, preferred date, and time slot are required');
  }

  const buyer = await User.findById(buyerId);
  if (!buyer) throw new ApiError(404, 'Buyer account not found');

  if (!buyer.kyc?.isVerified) {
    throw new ApiError(
      403,
      'Government ID KYC verification is mandatory before booking an appointment and paying token fees.'
    );
  }

  const property = await Property.findById(propertyId);
  if (!property) throw new ApiError(404, 'Property not found');

  if (String(property.host) === String(buyerId)) {
    throw new ApiError(400, 'You cannot book a site visit on your own property.');
  }

  if (property.status !== PROPERTY_STATUS.ACTIVE) {
    throw new ApiError(
      400,
      'This property is currently under deal lock or no longer available for new visits.'
    );
  }

  const existingPaidLock = await Appointment.findOne({
    property: propertyId,
    buyer: buyerId,
    status: { $in: ACTIVE_LOCK_STATUSES },
    'buyerPayment.isPaid': true,
  });

  if (existingPaidLock) {
    throw new ApiError(
      409,
      'Your escrow payment for this property is already verified and locked. Please check My Appointments.'
    );
  }

  await Appointment.updateMany(
    {
      property: propertyId,
      buyer: buyerId,
      status: 'PENDING_HOST_APPROVAL',
      'buyerPayment.isPaid': false,
    },
    {
      $set: {
        status: 'BUYER_CANCELLED',
        cancellationReason: 'Superseded by a new booking attempt',
      },
    }
  );

  const basePrice = property.totalPrice || 0;
  const requiredFeeAmount = Math.round((basePrice * 5) / 100);

  if (requiredFeeAmount < 1) {
    throw new ApiError(400, 'Property price is invalid or missing for 5% token calculation');
  }

  const stage1Amount = Math.min(requiredFeeAmount, MAX_TRANCHE_LIMIT);
  const remainingBalance = Math.max(0, requiredFeeAmount - stage1Amount);
  const slabFee = calculatePaperworkSlabFee(basePrice);

  const options = {
    amount: stage1Amount * 100,
    currency: 'INR',
    receipt: `rcpt_apt_${Date.now()}`,
    notes: {
      propertyId: property._id.toString(),
      buyerId: buyerId.toString(),
      type: 'BUYER_STAGE1_VISIT_FEE',
    },
  };

  let order;
  try {
    order = await razorpayInstance.orders.create(options);
  } catch (rzpErr) {
    const rzpMessage =
      rzpErr?.error?.description || rzpErr?.message || 'Razorpay order creation failed.';
    throw new ApiError(400, `Payment Gateway Error: ${rzpMessage}`);
  }

  const hostApprovalDeadline = new Date(Date.now() + 48 * 60 * 60 * 1000);

  const appointment = await Appointment.create({
    property: propertyId,
    buyer: buyerId,
    host: property.host,
    preferredDate,
    timeSlot,
    notes,
    requiredFeeAmount,
    hostApprovalDeadline,
    buyerPayment: {
      isPaid: false,
      isFullFeePaid: false,
      paidAmount: 0,
      remainingBalance,
      razorpayOrderId: order.id,
    },
    hostPayment: {
      isPaid: false,
      isFullFeePaid: false,
      paidAmount: 0,
      remainingBalance,
    },
    paperworkService: {
      handledBySelf: true,
      optedIn: false,
      calculatedSlabFee: slabFee,
      feePaid: 0,
    },
    status: 'PENDING_HOST_APPROVAL',
  });

  return {
    appointment,
    razorpayOrder: order,
    stage1Amount,
    remainingBalance,
    calculatedPaperworkFee: slabFee,
    keyId: process.env.RAZORPAY_KEY_ID?.trim(),
  };
};

// 2. Verify Buyer Stage-1 Payment
export const verifyBuyerPayment = async (
  buyerId,
  { appointmentId, razorpayPaymentId, razorpayOrderId, razorpaySignature }
) => {
  const existing = await Appointment.findById(appointmentId);
  if (!existing) throw new ApiError(404, 'Appointment not found');
  if (existing.buyer.toString() !== buyerId.toString()) {
    throw new ApiError(403, 'Unauthorized');
  }

  if (existing.buyerPayment.isPaid) {
    const populatedAlready = await Appointment.findById(appointmentId)
      .populate('property', 'title location')
      .populate('buyer', 'name email phone');
    return sanitizeAppointmentForViewer(populatedAlready, 'BUYER');
  }

  if (
    existing.buyerPayment.razorpayOrderId &&
    existing.buyerPayment.razorpayOrderId !== razorpayOrderId
  ) {
    throw new ApiError(400, 'Order ID mismatch for Buyer Stage-1 payment.');
  }

  const stage1Paid = Math.min(existing.requiredFeeAmount, MAX_TRANCHE_LIMIT);

  await verifyGatewayPayment({
    orderId: razorpayOrderId,
    paymentId: razorpayPaymentId,
    signature: razorpaySignature,
    expectedAmountInr: stage1Paid,
  });

  const duplicatePayment = await Transaction.findOne({ gatewayPaymentId: razorpayPaymentId });
  if (duplicatePayment) {
    throw new ApiError(409, 'This Razorpay payment ID has already been processed.');
  }

  const remaining = Math.max(0, existing.requiredFeeAmount - stage1Paid);
  const newDeadline = new Date(Date.now() + 48 * 60 * 60 * 1000);

  const appointment = await Appointment.findOneAndUpdate(
    {
      _id: appointmentId,
      buyer: buyerId,
      'buyerPayment.isPaid': false,
    },
    {
      $set: {
        'buyerPayment.isPaid': true,
        'buyerPayment.isFullFeePaid': remaining === 0,
        'buyerPayment.paidAmount': stage1Paid,
        'buyerPayment.remainingBalance': remaining,
        'buyerPayment.razorpayOrderId': razorpayOrderId,
        'buyerPayment.razorpayPaymentId': razorpayPaymentId,
        'buyerPayment.paidAt': new Date(),
        'buyerPayment.refundStatus': 'NONE',
        'buyerPayment.refundAmount': 0,
        hostApprovalDeadline: newDeadline,
      },
    },
    { new: true }
  )
    .populate('property', 'title location')
    .populate('buyer', 'name email phone');

  if (!appointment) {
    const fallback = await Appointment.findById(appointmentId)
      .populate('property', 'title location')
      .populate('buyer', 'name email phone');
    return sanitizeAppointmentForViewer(fallback, 'BUYER');
  }

  await Transaction.create({
    appointment: appointment._id,
    property: appointment.property._id || appointment.property,
    user: buyerId,
    role: 'BUYER',
    amount: stage1Paid,
    type: 'APPOINTMENT_FEE',
    gatewayOrderId: razorpayOrderId,
    gatewayPaymentId: razorpayPaymentId,
    status: 'SUCCESS',
  });

  const propTitle = appointment.property?.title || 'your property';
  const buyerName = appointment.buyer?.name || 'A KYC-verified Buyer';
  const visitDateStr = new Date(appointment.preferredDate).toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });

  await safeNotify({
    recipient: appointment.host,
    title: '🔔 New Escrow-Backed Site Visit Request (48h SLA)',
    message: `${buyerName} has locked ₹${stage1Paid.toLocaleString(
      'en-IN'
    )} Stage-1 escrow for "${propTitle}" on ${visitDateStr} (${appointment.timeSlot}). Open your Host Dashboard and deposit your matching ₹${stage1Paid.toLocaleString(
      'en-IN'
    )} within 48 hours to confirm the visit.`,
    type: 'APPOINTMENT_REQUESTED',
    relatedProperty: appointment.property._id || appointment.property,
    relatedAppointment: appointment._id,
  });

  return sanitizeAppointmentForViewer(appointment, 'BUYER');
};

// 3. Host Initiates Stage-1 Payment to Confirm Site Visit
export const initiateHostConfirmation = async (hostId, appointmentId) => {
  const appointment = await Appointment.findById(appointmentId);
  if (!appointment) throw new ApiError(404, 'Appointment not found');

  if (appointment.host.toString() !== hostId.toString()) {
    throw new ApiError(403, 'Unauthorized: Only the property owner can confirm this appointment.');
  }

  if (!appointment.buyerPayment.isPaid) {
    throw new ApiError(400, 'Buyer has not completed their Stage-1 escrow deposit yet');
  }

  if (appointment.hostPayment.isPaid || appointment.status === 'CONFIRMED') {
    throw new ApiError(409, 'This site visit is already confirmed and locked.');
  }

  if (new Date() > appointment.hostApprovalDeadline) {
    throw new ApiError(400, 'The 48-hour acceptance window for this appointment has expired');
  }

  const stage1Amount = Math.min(appointment.requiredFeeAmount, MAX_TRANCHE_LIMIT);

  const options = {
    amount: stage1Amount * 100,
    currency: 'INR',
    receipt: `rcpt_host_${Date.now()}`,
    notes: {
      appointmentId: appointment._id.toString(),
      hostId: hostId.toString(),
      type: 'HOST_STAGE1_CONFIRMATION_FEE',
    },
  };

  let order;
  try {
    order = await razorpayInstance.orders.create(options);
  } catch (rzpErr) {
    const rzpMessage =
      rzpErr?.error?.description || rzpErr?.message || 'Razorpay host order creation failed.';
    throw new ApiError(400, `Payment Gateway Error: ${rzpMessage}`);
  }

  appointment.hostPayment.razorpayOrderId = order.id;
  await appointment.save();

  return {
    appointment,
    razorpayOrder: order,
    stage1Amount,
    keyId: process.env.RAZORPAY_KEY_ID?.trim(),
  };
};

// 4. Verify Host Stage-1 Payment
export const verifyHostPayment = async (
  hostId,
  { appointmentId, razorpayPaymentId, razorpayOrderId, razorpaySignature }
) => {
  const existing = await Appointment.findById(appointmentId);
  if (!existing) throw new ApiError(404, 'Appointment not found');

  if (existing.host.toString() !== hostId.toString()) {
    throw new ApiError(403, 'Unauthorized: Only the assigned Host can verify this payment.');
  }

  if (existing.hostPayment.isPaid && existing.status === 'CONFIRMED') {
    return Appointment.findById(appointmentId)
      .populate('property', 'title location')
      .populate('host', 'name email phone')
      .populate('buyer', 'name email phone');
  }

  if (
    existing.hostPayment.razorpayOrderId &&
    existing.hostPayment.razorpayOrderId !== razorpayOrderId
  ) {
    throw new ApiError(400, 'Order ID mismatch for Host Stage-1 confirmation.');
  }

  const stage1Paid = Math.min(existing.requiredFeeAmount, MAX_TRANCHE_LIMIT);

  await verifyGatewayPayment({
    orderId: razorpayOrderId,
    paymentId: razorpayPaymentId,
    signature: razorpaySignature,
    expectedAmountInr: stage1Paid,
  });

  const duplicatePayment = await Transaction.findOne({ gatewayPaymentId: razorpayPaymentId });
  if (duplicatePayment) {
    throw new ApiError(409, 'This Razorpay payment ID has already been processed.');
  }

  const remaining = Math.max(0, existing.requiredFeeAmount - stage1Paid);

  const appointment = await Appointment.findOneAndUpdate(
    {
      _id: appointmentId,
      host: hostId,
      'hostPayment.isPaid': false,
    },
    {
      $set: {
        'hostPayment.isPaid': true,
        'hostPayment.isFullFeePaid': remaining === 0,
        'hostPayment.paidAmount': stage1Paid,
        'hostPayment.remainingBalance': remaining,
        'hostPayment.razorpayOrderId': razorpayOrderId,
        'hostPayment.razorpayPaymentId': razorpayPaymentId,
        'hostPayment.paidAt': new Date(),
        status: 'CONFIRMED',
      },
    },
    { new: true }
  )
    .populate('property', 'title location')
    .populate('host', 'name email phone')
    .populate('buyer', 'name email phone');

  if (!appointment) {
    return Appointment.findById(appointmentId)
      .populate('property', 'title location')
      .populate('host', 'name email phone')
      .populate('buyer', 'name email phone');
  }

  await Transaction.create({
    appointment: appointment._id,
    property: appointment.property._id || appointment.property,
    user: hostId,
    role: 'HOST',
    amount: stage1Paid,
    type: 'APPOINTMENT_FEE',
    gatewayOrderId: razorpayOrderId,
    gatewayPaymentId: razorpayPaymentId,
    status: 'SUCCESS',
  });

  const prop = appointment.property || {};
  const hostUser = appointment.host || {};
  const loc = prop.location || {};
  const fullAddress = [
    loc.streetAddress || loc.address,
    loc.locality,
    loc.city,
    loc.state,
    loc.pincode,
  ]
    .filter(Boolean)
    .join(', ');

  const formattedDate = new Date(appointment.preferredDate).toLocaleDateString('en-IN', {
    weekday: 'short',
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });

  const hostPhoneText = hostUser.phone ? ` | Host Contact: ${hostUser.phone}` : '';

  await safeNotify({
    recipient: appointment.buyer._id || appointment.buyer,
    title: '🎉 Congratulations! Site Visit Approved & Confirmed',
    message: `Great news! ${hostUser.name || 'The Host'} approved your visit for "${
      prop.title || 'Property'
    }" and matched ₹${stage1Paid.toLocaleString(
      'en-IN'
    )} in escrow. Please reach the property on ${formattedDate} between ${
      appointment.timeSlot
    }. Address: ${fullAddress || 'Check Meeting Pass'}${hostPhoneText}.`,
    type: 'APPOINTMENT_CONFIRMED',
    relatedProperty: prop._id || appointment.property,
    relatedAppointment: appointment._id,
  });

  return appointment;
};

// 5. PHASE 1 OF DEAL LOCK (Host Side)
export const initiateHostDealLock = async (hostId, appointmentId) => {
  const appointment = await Appointment.findById(appointmentId).populate('property');
  if (!appointment) throw new ApiError(404, 'Appointment not found');

  if (appointment.host.toString() !== hostId.toString()) {
    throw new ApiError(403, 'Unauthorized: Only the property owner can initiate Deal Lock.');
  }

  if (appointment.status !== 'CONFIRMED') {
    throw new ApiError(400, 'Deal Lock can only be initiated on a CONFIRMED site visit');
  }

  const property = await Property.findById(appointment.property._id || appointment.property);
  if (!property) throw new ApiError(404, 'Property not found');

  if (property.status === PROPERTY_STATUS.SOLD || property.status === PROPERTY_STATUS.DEAL_LOCKED) {
    throw new ApiError(400, 'This property has already been sold or locked.');
  }

  const hostPaidSoFar = appointment.hostPayment.paidAmount || 0;
  const hostDue = Math.max(0, appointment.requiredFeeAmount - hostPaidSoFar);

  if (hostDue > 0) {
    const gatewayPayableNow = Math.min(hostDue, MAX_TRANCHE_LIMIT);

    const options = {
      amount: gatewayPayableNow * 100,
      currency: 'INR',
      receipt: `rcpt_host_lock_${Date.now()}`,
      notes: {
        appointmentId: appointment._id.toString(),
        hostId: hostId.toString(),
        trancheAmount: gatewayPayableNow,
        type: 'HOST_DEAL_LOCK_BALANCE',
      },
    };

    let order;
    try {
      order = await razorpayInstance.orders.create(options);
    } catch (rzpErr) {
      throw new ApiError(
        400,
        `Payment Gateway Error: ${rzpErr?.error?.description || rzpErr?.message}`
      );
    }

    appointment.hostPayment.dealLockOrderId = order.id;
    await appointment.save();

    return {
      requiresPayment: true,
      balanceDue: gatewayPayableNow,
      remainingAfterTranche: Math.max(0, hostDue - gatewayPayableNow),
      razorpayOrder: order,
      keyId: process.env.RAZORPAY_KEY_ID?.trim(),
      appointment,
    };
  }

  return await finalizeHostDealLockTransition(appointment, property);
};

// Verify Host Stage-2 Balance (Atomic Compare-and-Swap prevents concurrent tranche race)
export const verifyHostDealLockBalance = async (
  hostId,
  { appointmentId, razorpayPaymentId, razorpayOrderId, razorpaySignature }
) => {
  if (!appointmentId || !razorpayPaymentId || !razorpayOrderId || !razorpaySignature) {
    throw new ApiError(400, 'Missing required Razorpay verification fields for Deal Lock.');
  }

  const appointment = await Appointment.findById(appointmentId);
  if (!appointment) throw new ApiError(404, 'Appointment not found');

  if (appointment.host.toString() !== hostId.toString()) {
    throw new ApiError(403, 'Unauthorized: Only the property owner can verify Deal Lock payment.');
  }

  if (appointment.status === 'DEAL_LOCK_PENDING_BUYER' && appointment.hostPayment.isFullFeePaid) {
    const property = await Property.findById(appointment.property);
    return {
      requiresPayment: false,
      appointment,
      slabFee: calculatePaperworkSlabFee(property?.totalPrice || 0),
    };
  }

  if (
    appointment.hostPayment.dealLockOrderId &&
    appointment.hostPayment.dealLockOrderId !== razorpayOrderId
  ) {
    throw new ApiError(400, 'Order ID mismatch for Host Deal Lock balance.');
  }

  const hostPaidSoFar = appointment.hostPayment.paidAmount || 0;
  const hostDueBefore = Math.max(0, appointment.requiredFeeAmount - hostPaidSoFar);
  const actualTranchePaid = Math.min(hostDueBefore, MAX_TRANCHE_LIMIT);

  await verifyGatewayPayment({
    orderId: razorpayOrderId,
    paymentId: razorpayPaymentId,
    signature: razorpaySignature,
    expectedAmountInr: actualTranchePaid,
  });

  const duplicatePayment = await Transaction.findOne({ gatewayPaymentId: razorpayPaymentId });
  if (duplicatePayment) {
    throw new ApiError(409, 'This Razorpay payment ID has already been recorded.');
  }

  const newPaidTotal = hostPaidSoFar + actualTranchePaid;
  const newRemaining = Math.max(0, appointment.requiredFeeAmount - newPaidTotal);

  // Atomic compare-and-swap on hostPayment.paidAmount & dealLockOrderId prevents lost updates under concurrency
  const updatedApt = await Appointment.findOneAndUpdate(
    {
      _id: appointmentId,
      host: hostId,
      'hostPayment.paidAmount': hostPaidSoFar,
      'hostPayment.dealLockOrderId': razorpayOrderId,
    },
    {
      $set: {
        'hostPayment.paidAmount': newPaidTotal,
        'hostPayment.remainingBalance': newRemaining,
        'hostPayment.isFullFeePaid': newRemaining === 0,
        'hostPayment.dealLockPaymentId': razorpayPaymentId,
        'hostPayment.dealLockOrderId': null,
      },
    },
    { new: true }
  );

  if (!updatedApt) {
    throw new ApiError(409, 'Concurrent payment update detected. Please refresh and verify status.');
  }

  if (actualTranchePaid > 0) {
    await Transaction.create({
      appointment: updatedApt._id,
      property: updatedApt.property,
      user: hostId,
      role: 'HOST',
      amount: actualTranchePaid,
      type: 'APPOINTMENT_FEE',
      gatewayOrderId: razorpayOrderId,
      gatewayPaymentId: razorpayPaymentId,
      status: 'SUCCESS',
    });
  }

  const property = await Property.findById(updatedApt.property);
  if (!property) throw new ApiError(404, 'Property not found');

  if (newRemaining > 0) {
    return {
      requiresPayment: true,
      balanceDue: Math.min(newRemaining, MAX_TRANCHE_LIMIT),
      remainingAfterTranche: newRemaining,
      appointment: updatedApt,
      slabFee: calculatePaperworkSlabFee(property.totalPrice),
    };
  }

  return await finalizeHostDealLockTransition(updatedApt, property);
};

const finalizeHostDealLockTransition = async (appointment, property) => {
  const lockedProp = await Property.findOneAndUpdate(
    {
      _id: property._id,
      status: { $in: [PROPERTY_STATUS.ACTIVE, PROPERTY_STATUS.UNDER_NEGOTIATION] },
    },
    { $set: { status: PROPERTY_STATUS.UNDER_NEGOTIATION } },
    { new: true }
  );

  if (!lockedProp) {
    throw new ApiError(409, 'Property is no longer available to lock.');
  }

  const slabFee = calculatePaperworkSlabFee(property.totalPrice);
  appointment.paperworkService.calculatedSlabFee = slabFee;
  appointment.status = 'DEAL_LOCK_PENDING_BUYER';
  await appointment.save();

  await safeNotify({
    recipient: appointment.buyer,
    title: '🎉 Congratulations! Deal Lock Initiated by Host',
    message: `The host has locked "${property.title}" for you! Complete your remaining escrow balance & choose your legal paperwork preference to finalize the deal.`,
    type: 'DEAL_LOCK_INITIATED',
    relatedProperty: property._id,
    relatedAppointment: appointment._id,
  });

  return {
    requiresPayment: false,
    appointment,
    slabFee,
  };
};

// 6. PHASE 2 OF DEAL LOCK (Buyer Side)
export const initiateBuyerDealClosure = async (buyerId, appointmentId, { handlePaperworkSelf }) => {
  const appointment = await Appointment.findById(appointmentId).populate('property');
  if (!appointment) throw new ApiError(404, 'Appointment not found');

  if (appointment.buyer.toString() !== buyerId.toString()) {
    throw new ApiError(403, 'Unauthorized');
  }

  if (appointment.status !== 'DEAL_LOCK_PENDING_BUYER' && appointment.status !== 'CONFIRMED') {
    throw new ApiError(400, 'This appointment is not ready for Deal Closure.');
  }

  const property = await Property.findById(appointment.property._id || appointment.property);
  if (!property) throw new ApiError(404, 'Property not found');

  if (property.status === PROPERTY_STATUS.SOLD) {
    throw new ApiError(409, 'This property has already been sold.');
  }

  const buyerPaidSoFar = appointment.buyerPayment.paidAmount || 0;
  const buyerRemainingEscrow = Math.max(0, appointment.requiredFeeAmount - buyerPaidSoFar);

  const isSelf = Boolean(handlePaperworkSelf);
  const slabFee = calculatePaperworkSlabFee(property.totalPrice);
  const paperworkFee = isSelf
    ? 0
    : Math.max(0, slabFee - (appointment.paperworkService.feePaid || 0));
  const combinedTotalPayable = buyerRemainingEscrow + paperworkFee;

  appointment.paperworkService.handledBySelf = isSelf;
  appointment.paperworkService.optedIn = !isSelf;
  appointment.paperworkService.calculatedSlabFee = slabFee;

  if (combinedTotalPayable <= 0) {
    await appointment.save();
    return await executeFinalSoldAndVault(appointment, property, buyerId, 0, 0, 'FREE_CLOSURE');
  }

  const payableNow = Math.min(combinedTotalPayable, MAX_TRANCHE_LIMIT);

  const options = {
    amount: payableNow * 100,
    currency: 'INR',
    receipt: `rcpt_buyer_close_${Date.now()}`,
    notes: {
      appointmentId: appointment._id.toString(),
      buyerId: buyerId.toString(),
      trancheAmount: payableNow,
      type: 'BUYER_COMBINED_DEAL_CLOSURE',
    },
  };

  let order;
  try {
    order = await razorpayInstance.orders.create(options);
  } catch (rzpErr) {
    throw new ApiError(
      400,
      `Payment Gateway Error: ${rzpErr?.error?.description || rzpErr?.message}`
    );
  }

  appointment.buyerPayment.dealClosureOrderId = order.id;
  await appointment.save();

  return {
    requiresPayment: true,
    buyerRemainingEscrow,
    paperworkFee,
    combinedTotalPayable: payableNow,
    remainingAfterTranche: Math.max(0, combinedTotalPayable - payableNow),
    razorpayOrder: order,
    keyId: process.env.RAZORPAY_KEY_ID?.trim(),
    appointment,
  };
};

// Verify Buyer Combined Payment (Atomic Compare-and-Swap prevents concurrent tranche race)
export const verifyBuyerDealClosure = async (
  buyerId,
  { appointmentId, handlePaperworkSelf, razorpayPaymentId, razorpayOrderId, razorpaySignature }
) => {
  const appointment = await Appointment.findById(appointmentId);
  if (!appointment) throw new ApiError(404, 'Appointment not found');
  if (appointment.buyer.toString() !== buyerId.toString()) throw new ApiError(403, 'Unauthorized');

  if (appointment.status === 'DEAL_LOCKED') {
    return {
      lockedAppointment: appointment,
      certificateNumber: appointment.dealRecordVault?.certificateNumber,
      competingRefundedCount: 0,
    };
  }

  if (
    appointment.buyerPayment.dealClosureOrderId &&
    appointment.buyerPayment.dealClosureOrderId !== razorpayOrderId
  ) {
    throw new ApiError(400, 'Order ID mismatch for Buyer Deal Closure.');
  }

  const property = await Property.findById(appointment.property);
  if (!property) throw new ApiError(404, 'Property not found');

  const buyerPaidSoFar = appointment.buyerPayment.paidAmount || 0;
  const buyerRemainingEscrow = Math.max(0, appointment.requiredFeeAmount - buyerPaidSoFar);

  const isSelf = Boolean(handlePaperworkSelf);
  const slabFee = calculatePaperworkSlabFee(property.totalPrice);
  const alreadyPaidPaperwork = appointment.paperworkService.feePaid || 0;
  const remainingPaperworkDue = isSelf ? 0 : Math.max(0, slabFee - alreadyPaidPaperwork);

  const totalDueBefore = buyerRemainingEscrow + remainingPaperworkDue;
  const actualTranchePaid = Math.min(totalDueBefore, MAX_TRANCHE_LIMIT);

  await verifyGatewayPayment({
    orderId: razorpayOrderId,
    paymentId: razorpayPaymentId,
    signature: razorpaySignature,
    expectedAmountInr: actualTranchePaid,
  });

  const duplicatePayment = await Transaction.findOne({ gatewayPaymentId: razorpayPaymentId });
  if (duplicatePayment) {
    throw new ApiError(409, 'This Razorpay payment ID has already been processed.');
  }

  const escrowPaidNow = Math.min(buyerRemainingEscrow, actualTranchePaid);
  const paperworkPaidNow = Math.max(0, actualTranchePaid - escrowPaidNow);

  const newBuyerPaid = buyerPaidSoFar + escrowPaidNow;
  const newBuyerRemaining = Math.max(0, appointment.requiredFeeAmount - newBuyerPaid);
  const newPaperworkPaid = alreadyPaidPaperwork + paperworkPaidNow;
  const newPaperworkRemaining = isSelf ? 0 : Math.max(0, slabFee - newPaperworkPaid);

  // Atomic compare-and-swap on buyerPayment.paidAmount & dealClosureOrderId
  const updatedApt = await Appointment.findOneAndUpdate(
    {
      _id: appointmentId,
      buyer: buyerId,
      status: { $ne: 'DEAL_LOCKED' },
      'buyerPayment.paidAmount': buyerPaidSoFar,
      'buyerPayment.dealClosureOrderId': razorpayOrderId,
    },
    {
      $set: {
        'buyerPayment.paidAmount': newBuyerPaid,
        'buyerPayment.remainingBalance': newBuyerRemaining,
        'buyerPayment.isFullFeePaid': newBuyerRemaining === 0,
        'buyerPayment.dealClosurePaymentId': razorpayPaymentId,
        'buyerPayment.dealClosureOrderId': null,
        'paperworkService.handledBySelf': isSelf,
        'paperworkService.optedIn': !isSelf,
        'paperworkService.calculatedSlabFee': slabFee,
        'paperworkService.feePaid': newPaperworkPaid,
      },
    },
    { new: true }
  );

  if (!updatedApt) {
    throw new ApiError(409, 'Concurrent deal closure request detected. Please refresh status.');
  }

  if (escrowPaidNow > 0) {
    await Transaction.create({
      appointment: updatedApt._id,
      property: property._id,
      user: buyerId,
      role: 'BUYER',
      amount: escrowPaidNow,
      type: 'APPOINTMENT_FEE',
      gatewayOrderId: razorpayOrderId,
      gatewayPaymentId: razorpayPaymentId,
      status: 'SUCCESS',
    });
  }

  if (paperworkPaidNow > 0) {
    await Transaction.create({
      appointment: updatedApt._id,
      property: property._id,
      user: buyerId,
      role: 'BUYER',
      amount: paperworkPaidNow,
      type: 'DEAL_LOCK_REVENUE',
      gatewayOrderId: razorpayOrderId,
      gatewayPaymentId: razorpayPaymentId,
      status: 'SUCCESS',
    });
  }

  const totalStillRemaining = newBuyerRemaining + newPaperworkRemaining;
  if (totalStillRemaining > 0) {
    return {
      requiresPayment: true,
      buyerRemainingEscrow: newBuyerRemaining,
      paperworkFee: newPaperworkRemaining,
      combinedTotalPayable: Math.min(totalStillRemaining, MAX_TRANCHE_LIMIT),
      remainingAfterTranche: totalStillRemaining,
      appointment: updatedApt,
    };
  }

  return await executeFinalSoldAndVault(
    updatedApt,
    property,
    buyerId,
    0,
    0,
    razorpayPaymentId,
    razorpayOrderId
  );
};

// Shared Atomic Finalizer
const executeFinalSoldAndVault = async (
  appointment,
  property,
  buyerId,
  escrowBalancePaid,
  paperworkFeePaid,
  paymentId,
  orderId = 'DIRECT_CLOSURE'
) => {
  const isOptedIn = appointment.paperworkService.optedIn;
  const certNumber = `DEED-${Date.now().toString().slice(-6)}-${appointment._id
    .toString()
    .slice(-4)
    .toUpperCase()}`;

  const soldProperty = await Property.findOneAndUpdate(
    {
      _id: property._id,
      status: { $ne: PROPERTY_STATUS.SOLD },
    },
    {
      $set: { status: PROPERTY_STATUS.SOLD },
    },
    { new: true }
  );

  if (!soldProperty) {
    throw new ApiError(409, 'This property has already been locked and sold by another transaction.');
  }

  const lockedAppointment = await Appointment.findOneAndUpdate(
    {
      _id: appointment._id,
      status: { $ne: 'DEAL_LOCKED' },
    },
    {
      $set: {
        status: 'DEAL_LOCKED',
        'paperworkService.digitalPdfStatus': 'CERTIFICATE_ISSUED',
        'paperworkService.courierStatus': isOptedIn
          ? 'PREPARING_HARDCOPY'
          : 'NOT_APPLICABLE',
        dealRecordVault: {
          certificateNumber: certNumber,
          lockedAt: new Date(),
          buyerCopyAvailable: true,
          hostCopyAvailable: true,
          adminCopyAvailable: true,
        },
      },
    },
    { new: true }
  );

  if (!lockedAppointment) {
    const existingLocked = await Appointment.findById(appointment._id);
    return {
      lockedAppointment: existingLocked,
      certificateNumber: existingLocked?.dealRecordVault?.certificateNumber,
      competingRefundedCount: 0,
    };
  }

  if (escrowBalancePaid > 0) {
    await Transaction.create({
      appointment: lockedAppointment._id,
      property: property._id,
      user: buyerId,
      role: 'BUYER',
      amount: escrowBalancePaid,
      type: 'APPOINTMENT_FEE',
      gatewayOrderId: orderId,
      gatewayPaymentId: paymentId,
      status: 'SUCCESS',
    });
  }

  if (paperworkFeePaid > 0) {
    await Transaction.create({
      appointment: lockedAppointment._id,
      property: property._id,
      user: buyerId,
      role: 'BUYER',
      amount: paperworkFeePaid,
      type: 'DEAL_LOCK_REVENUE',
      gatewayOrderId: orderId,
      gatewayPaymentId: paymentId,
      status: 'SUCCESS',
    });
  }

  await Transaction.create({
    appointment: lockedAppointment._id,
    property: property._id,
    user: lockedAppointment.buyer,
    role: 'BUYER',
    amount: lockedAppointment.requiredFeeAmount,
    type: 'DEAL_LOCK_REVENUE',
    status: 'SUCCESS',
  });

  await Transaction.create({
    appointment: lockedAppointment._id,
    property: property._id,
    user: lockedAppointment.host,
    role: 'HOST',
    amount: lockedAppointment.requiredFeeAmount,
    type: 'DEAL_LOCK_REVENUE',
    status: 'SUCCESS',
  });

  await safeNotify({
    recipient: lockedAppointment.buyer,
    title: '🎉 Property Deal Locked & Official PDF Record Generated!',
    message: `Congratulations! "${property.title}" is officially locked (${certNumber}). Your digital PDF record is saved in your dashboard${
      isOptedIn
        ? ', and full legal paperwork PDFs will be delivered within 48 hours followed by physical courier.'
        : '.'
    }`,
    type: 'DEAL_LOCKED_SUCCESS',
    relatedProperty: property._id,
    relatedAppointment: lockedAppointment._id,
  });

  await safeNotify({
    recipient: lockedAppointment.host,
    title: '🏠 Property Sold & Removed from Live Listings!',
    message: `Your property "${property.title}" has been sold (${certNumber}) and removed from the public website. You now have an open slot to list your next property (Max 8 active listings allowed).`,
    type: 'PROPERTY_SOLD_SLOT_FREED',
    relatedProperty: property._id,
    relatedAppointment: lockedAppointment._id,
  });

  const competingAppointments = await Appointment.find({
    property: property._id,
    _id: { $ne: lockedAppointment._id },
    status: { $in: ['PENDING_HOST_APPROVAL', 'CONFIRMED', 'DEAL_LOCK_PENDING_BUYER'] },
  });

  for (const comp of competingAppointments) {
    comp.status = 'DEAL_LOST_REFUNDED';
    comp.cancellationReason = 'This property has been sold and locked by another buyer.';

    const compBuyerPaid = comp.buyerPayment.paidAmount || 0;
    if (comp.buyerPayment.isPaid && comp.buyerPayment.razorpayPaymentId && compBuyerPaid > 0) {
      try {
        await razorpayInstance.payments.refund(comp.buyerPayment.razorpayPaymentId, {
          amount: compBuyerPaid * 100,
        });
        comp.buyerPayment.refundStatus = 'COMPLETED';
        comp.buyerPayment.refundAmount = compBuyerPaid;

        await Transaction.create({
          appointment: comp._id,
          property: property._id,
          user: comp.buyer,
          role: 'BUYER',
          amount: compBuyerPaid,
          type: 'FULL_REFUND',
          status: 'REFUNDED',
        });
      } catch (e) {
        comp.buyerPayment.refundStatus = 'INITIATED';
      }
    }

    const compHostPaid = comp.hostPayment.paidAmount || 0;
    if (comp.hostPayment.isPaid && comp.hostPayment.razorpayPaymentId && compHostPaid > 0) {
      try {
        await razorpayInstance.payments.refund(comp.hostPayment.razorpayPaymentId, {
          amount: compHostPaid * 100,
        });
        comp.hostPayment.refundStatus = 'COMPLETED';
        comp.hostPayment.refundAmount = compHostPaid;

        await Transaction.create({
          appointment: comp._id,
          property: property._id,
          user: comp.host,
          role: 'HOST',
          amount: compHostPaid,
          type: 'FULL_REFUND',
          status: 'REFUNDED',
        });
      } catch (e) {
        comp.hostPayment.refundStatus = 'INITIATED';
      }
    }

    await comp.save();
  }

  return {
    lockedAppointment,
    certificateNumber: certNumber,
    competingRefundedCount: competingAppointments.length,
  };
};

// 7. Admin / Legal Team Uploads Final Sale Deed PDF within 48h
export const uploadFinalLegalPdf = async (
  adminId,
  appointmentId,
  { finalDeedPdfUrl, courierTrackingId }
) => {
  const appointment = await Appointment.findById(appointmentId).populate('property');
  if (!appointment) throw new ApiError(404, 'Appointment not found');

  if (appointment.status !== 'DEAL_LOCKED') {
    throw new ApiError(400, 'Final legal PDF can only be uploaded for DEAL_LOCKED records.');
  }

  appointment.paperworkService.digitalPdfStatus = 'FINAL_DEED_UPLOADED';
  if (courierTrackingId) {
    appointment.paperworkService.courierStatus = 'DISPATCHED';
    appointment.paperworkService.courierTrackingId = courierTrackingId;
  }
  appointment.dealRecordVault.finalDeedPdfUrl = finalDeedPdfUrl;
  appointment.dealRecordVault.uploadedAt = new Date();
  await appointment.save();

  const propTitle = appointment.property?.title || 'your property';
  for (const recipientId of [appointment.buyer, appointment.host]) {
    await safeNotify({
      recipient: recipientId,
      title: '📄 Official Property Legal Deed (PDF) Delivered!',
      message: `Your verified legal property papers (PDF) for "${propTitle}" have been uploaded to your Deal Record Vault${
        courierTrackingId ? ` (Courier Tracking: ${courierTrackingId})` : ''
      }.`,
      type: 'LEGAL_PDF_DELIVERED',
      relatedProperty: appointment.property?._id,
      relatedAppointment: appointment._id,
    });
  }

  return appointment;
};

// 8. Host Rejects Appointment -> 100% Refund to Buyer
export const rejectAppointmentByHost = async (hostId, appointmentId, reason) => {
  const appointment = await Appointment.findById(appointmentId);
  if (!appointment) throw new ApiError(404, 'Appointment not found');
  if (appointment.host.toString() !== hostId.toString() && hostId !== 'SYSTEM') {
    throw new ApiError(403, 'Unauthorized');
  }

  if (appointment.status !== 'PENDING_HOST_APPROVAL') {
    throw new ApiError(400, 'Cannot reject an appointment that is already confirmed or cancelled');
  }

  appointment.status = 'CANCELLED_BY_HOST';
  appointment.cancellationReason = reason || 'Rejected by Host';

  const refundAmt = appointment.buyerPayment.paidAmount || 0;
  if (appointment.buyerPayment.isPaid && appointment.buyerPayment.razorpayPaymentId && refundAmt > 0) {
    try {
      const refund = await razorpayInstance.payments.refund(
        appointment.buyerPayment.razorpayPaymentId,
        { amount: refundAmt * 100 }
      );
      appointment.buyerPayment.refundStatus = 'COMPLETED';
      appointment.buyerPayment.refundAmount = refundAmt;

      await Transaction.create({
        appointment: appointment._id,
        property: appointment.property,
        user: appointment.buyer,
        role: 'BUYER',
        amount: refundAmt,
        type: 'FULL_REFUND',
        gatewayRefundId: refund.id,
        status: 'REFUNDED',
      });
    } catch (err) {
      appointment.buyerPayment.refundStatus = 'INITIATED';
    }
  }

  await appointment.save();
  return appointment;
};

// 9. Host No-Show Resolution
export const resolveHostNoShow = async (appointmentId) => {
  const appointment = await Appointment.findById(appointmentId);
  if (!appointment) throw new ApiError(404, 'Appointment not found');
  if (appointment.status !== 'CONFIRMED') {
    throw new ApiError(400, 'Host No-Show can only be filed on CONFIRMED visits');
  }

  appointment.status = 'HOST_NO_SHOW';

  const buyerPaid = appointment.buyerPayment.paidAmount || 0;
  if (appointment.buyerPayment.isPaid && buyerPaid > 0) {
    await razorpayInstance.payments.refund(appointment.buyerPayment.razorpayPaymentId, {
      amount: buyerPaid * 100,
    });
    appointment.buyerPayment.refundStatus = 'COMPLETED';
    appointment.buyerPayment.refundAmount = buyerPaid;
  }

  const hostPaid = appointment.hostPayment.paidAmount || 0;
  if (appointment.hostPayment.isPaid && hostPaid > 0) {
    const penaltyAmount = Math.round((hostPaid * 1) / 100);
    const refundAmount = hostPaid - penaltyAmount;

    await razorpayInstance.payments.refund(appointment.hostPayment.razorpayPaymentId, {
      amount: refundAmount * 100,
    });

    appointment.hostPayment.refundStatus = 'PENALTY_DEDUCTED';
    appointment.hostPayment.refundAmount = refundAmount;
    appointment.hostPayment.penaltyDeducted = penaltyAmount;
  }

  await appointment.save();
  return appointment;
};

// 10. Admin Earnings & All Locked Deal PDF Records
export const getAdminPlatformEarnings = async () => {
  const stats = await Transaction.aggregate([
    {
      $group: {
        _id: '$type',
        totalAmount: { $sum: '$amount' },
        count: { $sum: 1 },
      },
    },
  ]);

  let totalRevenue = 0;
  let totalRefunds = 0;
  let totalPenalties = 0;

  stats.forEach((item) => {
    if (item._id === 'DEAL_LOCK_REVENUE') totalRevenue += item.totalAmount;
    if (item._id === 'HOST_PENALTY_FEE') totalPenalties += item.totalAmount;
    if (item._id === 'FULL_REFUND' || item._id === 'PARTIAL_REFUND')
      totalRefunds += item.totalAmount;
  });

  const lockedDeals = await Appointment.find({ status: 'DEAL_LOCKED' })
    .populate('property', 'title totalPrice location category')
    .populate('buyer', 'name email phone')
    .populate('host', 'name email phone')
    .sort({ updatedAt: -1 });

  return {
    netPlatformEarnings: totalRevenue + totalPenalties,
    dealLockedRevenue: totalRevenue,
    penaltyEarnings: totalPenalties,
    totalRefundedVolume: totalRefunds,
    breakdown: stats,
    lockedDeals,
  };
};

// 11. Get Buyer's Appointments (Mask Host Contact Until CONFIRMED)
export const getMyAppointments = async (buyerId) => {
  const appointments = await Appointment.find({ buyer: buyerId })
    .populate('property', 'title category totalPrice location images status')
    .populate('host', 'name email phone avatar')
    .sort({ createdAt: -1 });

  return appointments.map((apt) => sanitizeAppointmentForViewer(apt, 'BUYER'));
};

// 12. Get Host's Received Appointments
export const getHostAppointments = async (hostId) => {
  return await Appointment.find({ host: hostId })
    .populate('property', 'title category totalPrice location images status')
    .populate('buyer', 'name email phone avatar')
    .sort({ createdAt: -1 });
};

// 13. Get Single Appointment Details
export const getAppointmentById = async (userId, userRole, appointmentId) => {
  const appointment = await Appointment.findById(appointmentId)
    .populate('property')
    .populate('buyer', 'name email phone avatar')
    .populate('host', 'name email phone avatar');

  if (!appointment) throw new ApiError(404, 'Appointment not found');

  const isBuyer = appointment.buyer?._id?.toString() === userId.toString();
  const isHost = appointment.host?._id?.toString() === userId.toString();
  const isAdmin = userRole === 'ADMIN';

  if (!isBuyer && !isHost && !isAdmin) {
    throw new ApiError(403, 'Unauthorized to view this appointment');
  }

  return isBuyer && !isAdmin
    ? sanitizeAppointmentForViewer(appointment, 'BUYER')
    : appointment;
};