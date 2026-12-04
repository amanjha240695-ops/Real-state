import mongoose from 'mongoose';

const messageSchema = new mongoose.Schema(
  {
    appointment: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Appointment',
      required: true,
      index: true,
    },
    property: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Property',
      required: true,
    },
    sender: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    senderRole: {
      type: String,
      enum: ['BUYER', 'HOST', 'ADMIN'],
      required: true,
    },
    content: {
      type: String,
      required: true,
      trim: true,
      maxlength: 2000,
    },
    originalContent: {
      type: String,
      default: '',
      trim: true,
      maxlength: 2000,
    },
    wasRedacted: {
      type: Boolean,
      default: false,
    },
    disclosureStatus: {
      type: String,
      enum: ['NONE', 'PENDING', 'APPROVED', 'REJECTED'],
      default: 'NONE',
    },
    isRead: {
      type: Boolean,
      default: false,
    },
    content: { type: String, required: true },
originalContent: { type: String, default: '' },
wasRedacted: { type: Boolean, default: false },
disclosureStatus: {
  type: String,
  enum: ['NONE', 'PENDING', 'APPROVED', 'REJECTED'],
  default: 'NONE',
},
  },
  { timestamps: true }
);

export const Message = mongoose.model('Message', messageSchema);