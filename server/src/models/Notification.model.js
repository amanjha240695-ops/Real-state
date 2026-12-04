import mongoose, { Schema } from 'mongoose';

const notificationSchema = new Schema(
  {
    recipient: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'Recipient reference is required'],
    },
    title: {
      type: String,
      required: true,
      trim: true,
    },
    message: {
      type: String,
      required: true,
      trim: true,
    },
    type: {
      type: String,
      enum: [
        'APPOINTMENT_REQUESTED',   // Host alert: Buyer paid Stage-1 escrow, accept within 48h
        'APPOINTMENT_CONFIRMED',   // Buyer alert: Host matched escrow, visit confirmed
        'APPOINTMENT_REJECTED',    // Buyer alert: Refund processed
        'HOST_NO_SHOW_PENALTY',    // Host & Buyer alerts
        'DEAL_LOCK_INITIATED',     // Buyer alert: Host initiated Deal Lock
        'DEAL_LOCKED_SUCCESS',     // Buyer & Host alert: Final deal locked & PDF issued
        'PROPERTY_SOLD_SLOT_FREED',// Host alert: Property marked SOLD & listing slot freed
        'LEGAL_PDF_DELIVERED',     // Buyer & Host alert: Admin uploaded final sale deed PDF
        'DEAL_LOST_APOLOGY',       // Competing buyers apology + auto-refund
        'PROPERTY_APPROVED',       // Admin approved host's listing
        'NEW_CHAT_MESSAGE',        // New secure chat message
      ],
      required: true,
    },
    relatedProperty: {
      type: Schema.Types.ObjectId,
      ref: 'Property',
    },
    relatedAppointment: {
      type: Schema.Types.ObjectId,
      ref: 'Appointment',
    },
    isRead: {
      type: Boolean,
      default: false,
    },
    metadata: {
      type: Object,
      default: {},
    },
  },
  {
    timestamps: true,
  }
);

notificationSchema.index({ recipient: 1, isRead: 1, createdAt: -1 });

export const Notification = mongoose.model('Notification', notificationSchema);