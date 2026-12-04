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
    status: {
      type: String,
      enum: [
        'PENDING_HOST_APPROVAL', // Buyer 5% paid, waiting for Host
        'CONFIRMED',              // Host also paid 5%
        'CANCELLED_BY_HOST',      // Host rejected / 48hr expired -> 100% refund to buyer
        'HOST_NO_SHOW',           // Host fault -> 1% penalty on host, full refund to buyer
        'BUYER_CANCELLED',        // Buyer cancelled -> Full refund to buyer
        'DEAL_LOCKED',            // Deal finalized with this buyer
        'DEAL_LOST_REFUNDED',     // Deal was locked by another buyer -> Refunded + apology
      ],
      default: 'PENDING_HOST_APPROVAL',
    },
    // 5% Financials Tracking
    feePercentage: {
      type: Number,
      default: 5, // 5% each
    },
    requiredFeeAmount: {
      type: Number,
      required: true, // 5% of property.pricing.expectedPrice
    },
    buyerPayment: {
      isPaid: { type: Boolean, default: false },
      razorpayOrderId: { type: String },
      razorpayPaymentId: { type: String },
      paidAt: { type: Date },
      refundStatus: {
        type: String,
        enum: ['NONE', 'INITIATED', 'COMPLETED'],
        default: 'NONE',
      },
      refundAmount: { type: Number, default: 0 },
    },
    hostPayment: {
      isPaid: { type: Boolean, default: false },
      razorpayOrderId: { type: String },
      razorpayPaymentId: { type: String },
      paidAt: { type: Date },
      refundStatus: {
        type: String,
        enum: ['NONE', 'INITIATED', 'COMPLETED', 'PENALTY_DEDUCTED'],
        default: 'NONE',
      },
      refundAmount: { type: Number, default: 0 },
      penaltyDeducted: { type: Number, default: 0 },
    },
    hostApprovalDeadline: {
      type: Date, // Date.now() + 48 hours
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