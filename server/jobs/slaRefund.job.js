import { Appointment } from '../src/models/Appointment.model.js';
import { Transaction } from '../src/models/Transaction.model.js';
import { Notification } from '../src/models/Notification.model.js';
import { razorpayInstance as razorpay } from '../src/config/razorpay.js';

export const processExpiredHostApprovals = async () => {
  try {
    const now = new Date();
    const expiredCandidates = await Appointment.find({
      status: 'PENDING_HOST_APPROVAL',
      hostApprovalDeadline: { $lte: now },
    })
      .select('_id')
      .lean();

    if (!expiredCandidates.length) return;

    for (const candidate of expiredCandidates) {
      // Atomic claim: ensures only ONE scheduler worker can transition and refund this appointment
      const apt = await Appointment.findOneAndUpdate(
        {
          _id: candidate._id,
          status: 'PENDING_HOST_APPROVAL',
          hostApprovalDeadline: { $lte: now },
        },
        {
          $set: {
            status: 'CANCELLED_BY_HOST',
            cancellationReason: 'Auto-cancelled: Host missed 48-hour approval SLA',
          },
        },
        { new: true }
      ).populate('property', 'title');

      if (!apt) continue; // Already claimed by another worker instance

      let refundId = `AUTO_REFUND_${Date.now()}`;
      const paidAmount = apt.buyerPayment?.isPaid ? apt.buyerPayment?.paidAmount || 0 : 0;

      if (apt.buyerPayment?.isPaid && apt.buyerPayment?.razorpayPaymentId && paidAmount > 0) {
        try {
          const refundRes = await razorpay.payments.refund(
            apt.buyerPayment.razorpayPaymentId,
            {
              amount: Math.round(paidAmount * 100),
              notes: {
                appointmentId: apt._id.toString(),
                reason: '48_HOUR_HOST_SLA_EXPIRED',
              },
            }
          );
          refundId = refundRes.id;
        } catch (rzpErr) {
          console.error(
            `[SLA Job] Razorpay refund failed for appointment ${apt._id}:`,
            rzpErr.message
          );
          // Revert status so next scheduler run retries refund
          await Appointment.findByIdAndUpdate(apt._id, {
            $set: { status: 'PENDING_HOST_APPROVAL' },
          });
          continue;
        }
      }

      if (apt.buyerPayment && paidAmount > 0) {
        apt.buyerPayment.refundStatus = 'COMPLETED';
        apt.buyerPayment.refundAmount = paidAmount;
        await apt.save();

        await Transaction.create({
          user: apt.buyer,
          role: 'BUYER',
          appointment: apt._id,
          property: apt.property?._id || apt.property,
          type: 'FULL_REFUND',
          amount: paidAmount,
          status: 'REFUNDED',
          gatewayRefundId: refundId,
        });
      }

      await Notification.insertMany([
        {
          recipient: apt.buyer,
          title: '100% Escrow Deposit Auto-Refunded',
          message: `The host did not respond within 48 hours for "${
            apt.property?.title || 'Property'
          }". Your full deposit of ₹${paidAmount.toLocaleString('en-IN')} has been refunded.`,
          type: 'APPOINTMENT_CANCELLED',
          relatedProperty: apt.property?._id || apt.property,
          relatedAppointment: apt._id,
        },
        {
          recipient: apt.host,
          title: 'Site Visit Request Expired (48h SLA)',
          message: `You missed the 48-hour approval window for "${
            apt.property?.title || 'Property'
          }". The booking was auto-cancelled and refunded to the buyer.`,
          type: 'APPOINTMENT_CANCELLED',
          relatedProperty: apt.property?._id || apt.property,
          relatedAppointment: apt._id,
        },
      ]);

      console.log(`[SLA Job] Auto-refunded expired appointment ${apt._id}`);
    }
  } catch (error) {
    console.error('[SLA Job] Error processing expired host approvals:', error.message);
  }
};

export const startSlaRefundScheduler = () => {
  const FIFTEEN_MINUTES_MS = 15 * 60 * 1000;

  setTimeout(() => {
    processExpiredHostApprovals();
  }, 10 * 1000);

  setInterval(() => {
    processExpiredHostApprovals();
  }, FIFTEEN_MINUTES_MS);

  console.log('⏱️  48-Hour Host SLA Auto-Refund Scheduler active (runs every 15 mins)');
};