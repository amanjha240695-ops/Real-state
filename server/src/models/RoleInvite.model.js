import mongoose from 'mongoose';

const roleInviteSchema = new mongoose.Schema(
  {
    token: {
      type: String,
      required: true,
      unique: true,
      index: true,
      trim: true,
    },
    targetRole: {
      type: String,
      enum: ['BUYER', 'HOST', 'AGENT', 'ADMIN'],
      required: true,
    },
    invitedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    hostId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
    commissionRate: {
      type: Number,
      default: 1,
      min: 0.5,
      max: 10,
    },
    expiresAt: {
      type: Date,
      required: true,
      index: true,
    },
    used: {
      type: Boolean,
      default: false,
    },
    usedAt: {
      type: Date,
      default: null,
    },
    usedByEmail: {
      type: String,
      default: '',
      trim: true,
      lowercase: true,
    },
  },
  { timestamps: true }
);

export const RoleInvite =
  mongoose.models.RoleInvite || mongoose.model('RoleInvite', roleInviteSchema);