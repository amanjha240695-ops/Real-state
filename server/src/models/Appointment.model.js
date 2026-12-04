import mongoose, { Schema } from 'mongoose';

const appointmentSchema = new Schema(
  {
    property: {
      type: Schema.Types.ObjectId,
      ref: 'Property',
      required: [true, 'Property reference is required'],
    },
    buyer: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'Buyer reference is required'],
    },
    host: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'Host reference is required'],
    },
    preferredDate: {
      type: Date,
      required: [true, 'Appointment date is required'],
    },
    timeSlot: {
      type: String,
      required: [true, 'Time slot is required'],
      enum: [
        '10:00 AM - 12:00 PM',
        '12:00 PM - 02:00 PM',
        '02:00 PM - 04:00 PM',
        '04:00 PM - 06:00 PM',
      ],
    },
    notes: {
      type: String,
      trim: true,
    },
    status: {
      type: String,
      enum: [
        'PENDING_HOST_APPROVAL',   // Buyer Stage-1 paid, waiting for Host
        'CONFIRMED',               // Host Stage-1 paid -> Site visit fixed
        'DEAL_LOCK_PENDING_BUYER', // Host initiated Deal Lock -> Property locked for new bookings, awaiting Buyer final closure + paperwork payment
        'CANCELLED_BY_HOST',       // Host rejected / 48hr expired -> 100% refund
        'HOST_NO_SHOW',            // Host fault -> 1% penalty on host, full refund to buyer
        'BUYER_CANCELLED',         // Buyer cancelled -> Full refund
        'DEAL_LOCKED',             // Buyer paid combined balance + paperwork -> Property SOLD & hidden from site
        'DEAL_LOST_REFUNDED',      // Competing request refunded after property SOLD
      ],
      default: 'PENDING_HOST_APPROVAL',
    },
    // 5% Double-Escrow Financials Tracking
    feePercentage: {
      type: Number,
      default: 5,
    },
    requiredFeeAmount: {
      type: Number,
      required: true, // Full 5% of property price
    },
    buyerPayment: {
      isPaid: { type: Boolean, default: false },
      isFullFeePaid: { type: Boolean, default: false },
      paidAmount: { type: Number, default: 0 },
      remainingBalance: { type: Number, default: 0 },
      razorpayOrderId: { type: String },
      razorpayPaymentId: { type: String },
      paidAt: { type: Date },
      dealClosureOrderId: { type: String },
      dealClosurePaymentId: { type: String },
      refundStatus: {
        type: String,
        enum: ['NONE', 'INITIATED', 'COMPLETED'],
        default: 'NONE',
      },
      refundAmount: { type: Number, default: 0 },
    },
    hostPayment: {
      isPaid: { type: Boolean, default: false },
      isFullFeePaid: { type: Boolean, default: false },
      paidAmount: { type: Number, default: 0 },
      remainingBalance: { type: Number, default: 0 },
      razorpayOrderId: { type: String },
      razorpayPaymentId: { type: String },
      paidAt: { type: Date },
      dealLockOrderId: { type: String },
      dealLockPaymentId: { type: String },
      refundStatus: {
        type: String,
        enum: ['NONE', 'INITIATED', 'COMPLETED', 'PENALTY_DEDUCTED'],
        default: 'NONE',
      },
      refundAmount: { type: Number, default: 0 },
      penaltyDeducted: { type: Number, default: 0 },
    },
    // Tiered Legal Paperwork Assistance Tracking
    paperworkService: {
      handledBySelf: { type: Boolean, default: true },
      optedIn: { type: Boolean, default: false },
      calculatedSlabFee: { type: Number, default: 0 },
      feePaid: { type: Number, default: 0 },
      deliveryPromiseHours: { type: Number, default: 48 },
      digitalPdfStatus: {
        type: String,
        enum: ['NOT_APPLICABLE', 'CERTIFICATE_ISSUED', 'FINAL_DEED_UPLOADED'],
        default: 'NOT_APPLICABLE',
      },
      courierStatus: {
        type: String,
        enum: ['NOT_APPLICABLE', 'PREPARING_HARDCOPY', 'DISPATCHED', 'DELIVERED'],
        default: 'NOT_APPLICABLE',
      },
      courierTrackingId: { type: String, default: '' },
    },
    // Three-Way Official Record Vault (Buyer, Host, Admin)
    dealRecordVault: {
      certificateNumber: { type: String },
      lockedAt: { type: Date },
      buyerCopyAvailable: { type: Boolean, default: false },
      hostCopyAvailable: { type: Boolean, default: false },
      adminCopyAvailable: { type: Boolean, default: false },
      finalDeedPdfUrl: { type: String, default: '' },
      uploadedAt: { type: Date },
    },
    hostApprovalDeadline: {
      type: Date,
      required: true,
    },
    cancellationReason: {
      type: String,
      trim: true,
    },
  },
  {
    timestamps: true,
  }
);

appointmentSchema.index({ property: 1, buyer: 1 });
appointmentSchema.index({ host: 1, status: 1 });
appointmentSchema.index({ status: 1, hostApprovalDeadline: 1 });

export const Appointment = mongoose.model('Appointment', appointmentSchema);