import mongoose from 'mongoose';

const reviewSchema = new mongoose.Schema(
  {
    appointment: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Appointment',
      required: true,
    },
    property: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Property',
      required: true,
    },
    reviewer: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    reviewee: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    reviewerRole: {
      type: String,
      enum: ['BUYER', 'HOST'],
      required: true,
    },
    // Overall user-to-user rating (Buyer rating Host, or Host rating Buyer)
    userRating: {
      type: Number,
      required: true,
      min: 1,
      max: 5,
    },
    // Property rating (applicable when Buyer reviews the deal)
    propertyRating: {
      type: Number,
      min: 1,
      max: 5,
    },
    comment: {
      type: String,
      required: true,
      trim: true,
      maxlength: 1000,
    },
    isVerifiedDeal: {
      type: Boolean,
      default: true,
    },
    isApproved: {
      type: Boolean,
      default: true,
    },
  },
  { timestamps: true }
);

// Prevent duplicate review by the same party on the same appointment
reviewSchema.index({ appointment: 1, reviewer: 1 }, { unique: true });

export const Review = mongoose.model('Review', reviewSchema);