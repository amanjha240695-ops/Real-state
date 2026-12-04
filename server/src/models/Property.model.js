import mongoose from 'mongoose';
import { PROPERTY_CATEGORIES, LISTING_TYPES, PROPERTY_STATUS } from '../utils/constants.js';

const propertySchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: [true, 'Property title is required'],
      trim: true,
      index: true,
    },
    description: {
      type: String,
      required: [true, 'Description is required'],
      trim: true,
    },
    category: {
      type: String,
      enum: Object.values(PROPERTY_CATEGORIES),
      required: [true, 'Property category is required'],
      index: true,
    },
    listingType: {
      type: String,
      enum: Object.values(LISTING_TYPES),
      default: LISTING_TYPES.SELL,
      index: true,
    },
    totalPrice: {
      type: Number,
      required: [true, 'Total price is required'],
      min: [0, 'Price must be positive'],
      index: true,
    },
    pricePerSqFt: {
      type: Number,
      default: 0,
    },
    totalArea: {
      type: Number,
      required: [true, 'Total area is required'],
      min: [0, 'Area must be positive'],
      index: true,
    },
    areaUnit: {
      type: String,
      default: 'sq.ft',
    },
    bedrooms: {
      type: Number,
      default: 0,
      index: true,
    },
    bathrooms: {
      type: Number,
      default: 0,
      index: true,
    },
    balconies: {
      type: Number,
      default: 0,
    },
    furnishingStatus: {
      type: String,
      enum: ['Unfurnished', 'Semi-Furnished', 'Furnished'],
      default: 'Unfurnished',
    },
    parkingAvailability: {
      type: Boolean,
      default: false,
    },
    propertyAge: {
      type: Number,
      default: 0,
    },
    floor: {
      type: String,
      default: 'Ground',
    },
    amenities: {
      type: [String],
      default: [],
    },
    location: {
      streetAddress: { type: String, required: true },
      locality: { type: String, required: true, index: true },
      city: { type: String, required: true, index: true },
      state: { type: String, required: true, index: true },
      pincode: { type: String, required: true, index: true },
      country: { type: String, default: 'India' },
      coordinates: {
        latitude: { type: Number, default: null },
        longitude: { type: Number, default: null },
      },
    },
    coverImage: {
      type: String,
      default: '',
    },
    images: {
      type: [String],
      default: [],
    },
    host: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    status: {
      type: String,
      enum: Object.values(PROPERTY_STATUS),
      default: PROPERTY_STATUS.PENDING_APPROVAL,
      index: true,
    },
    rejectionReason: {
      type: String,
      default: '',
    },
    isVerified: {
      type: Boolean,
      default: false,
    },
    accountSettlement: {
      isSettled: { type: Boolean, default: false },
      settledAt: { type: Date, default: null },
      settlementNote: { type: String, default: '' },
      settledBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
    },
    archivedRecord: {
      isArchived: { type: Boolean, default: false, index: true },
      archivedAt: { type: Date, default: null },
      archiveReason: { type: String, default: '' },
      archivedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
    },
  },
  {
    timestamps: true,
  }
);

propertySchema.pre('save', async function () {
  if (this.totalArea && this.totalPrice && this.totalArea > 0) {
    this.pricePerSqFt = Math.round(this.totalPrice / this.totalArea);
  }
});

propertySchema.index({ 'location.city': 1, category: 1, status: 1, totalPrice: 1 });

export const Property = mongoose.model('Property', propertySchema);