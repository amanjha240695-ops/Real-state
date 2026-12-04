import mongoose, { Schema } from 'mongoose';

const transactionSchema = new Schema(
  {
    appointment: {
      type: Schema.Types.ObjectId,
      ref: 'Appointment',
      required: true,
    },
    property: {
      type: Schema.Types.ObjectId,
      ref: 'Property',
      required: true,
    },
    user: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    role: {
      type: String,
      enum: ['BUYER', 'HOST'],
      required: true,
    },
    amount: {
      type: Number,
      required: true,
    },
    type: {
      type: String,
      enum: [
        'APPOINTMENT_FEE',    // Initial 5% payment
        'FULL_REFUND',        // 100% refund
        'HOST_PENALTY_FEE',   // 1% platform revenue from host fault
        'PARTIAL_REFUND',     // 99% refund to host
        'DEAL_LOCK_REVENUE',  // Converted to final platform profit
      ],
      required: true,
    },
    paymentGateway: {
      type: String,
      default: 'RAZORPAY_TEST',
    },
    gatewayOrderId: { type: String },
    gatewayPaymentId: { type: String },
    gatewayRefundId: { type: String },
    status: {
      type: String,
      enum: ['SUCCESS', 'FAILED', 'REFUNDED'],
      default: 'SUCCESS',
    },
  },
  {
    timestamps: true,
  }
);

transactionSchema.index({ appointment: 1, user: 1 });
transactionSchema.index({ type: 1, status: 1 });

export const Transaction = mongoose.model('Transaction', transactionSchema);