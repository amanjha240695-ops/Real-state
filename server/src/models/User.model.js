import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { ROLES, ACCOUNT_STATUS } from '../utils/constants.js';

const ALLOWED_ROLES = Array.from(
  new Set([...Object.values(ROLES || {}), 'BUYER', 'HOST', 'AGENT', 'ADMIN'])
);

const userSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Full name is required'],
      trim: true,
      index: true,
    },
    email: {
      type: String,
      required: [true, 'Email address is required'],
      unique: true,
      lowercase: true,
      trim: true,
      index: true,
    },
    phone: {
      type: String,
      required: [true, 'Phone number is required'],
      trim: true,
      index: true,
    },
    password: {
      type: String,
      required: [true, 'Password is required'],
      select: false,
    },
    role: {
      type: String,
      enum: ALLOWED_ROLES,
      default: ROLES?.BUYER || 'BUYER',
      index: true,
    },
    // Field Agent Onboarding & Commission Configuration
    assignedHostId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
      index: true,
    },
    commissionRate: {
      type: Number,
      default: 1, // 1% to 2% per closed property deal
      min: 0.5,
      max: 10,
    },
    status: {
      type: String,
      enum: Object.values(ACCOUNT_STATUS),
      default: ACCOUNT_STATUS.ACTIVE,
    },
    avatar: {
      type: String,
      default: '',
    },
    isVerified: {
      type: Boolean,
      default: false,
    },
    // Smart Aadhaar KYC Details
    kyc: {
      isVerified: {
        type: Boolean,
        default: false,
      },
      aadhaarLastFour: {
        type: String,
        default: null,
      },
      legalName: {
        type: String,
        default: null,
      },
      gender: {
        type: String,
        enum: ['M', 'F', 'OTHER', null],
        default: null,
      },
      dob: {
        type: String,
        default: null,
      },
      verifiedAddress: {
        line1: { type: String, default: null },
        locality: { type: String, default: null },
        city: { type: String, default: null },
        district: { type: String, default: null },
        state: { type: String, default: null },
        pincode: { type: String, default: null },
        fullAddress: { type: String, default: null },
      },
      verifiedAt: {
        type: Date,
        default: null,
      },
    },
    resetPasswordToken: String,
    resetPasswordExpires: Date,
  },
  {
    timestamps: true,
  }
);

// Hash password before saving (Mongoose 8 async pre-save without next callback)
userSchema.pre('save', async function () {
  if (!this.isModified('password')) return;
  this.password = await bcrypt.hash(this.password, 10);
});

// Compare password method
userSchema.methods.isPasswordCorrect = async function (enteredPassword) {
  return await bcrypt.compare(enteredPassword, this.password);
};

// Generate JWT Token
userSchema.methods.generateAuthToken = function () {
  return jwt.sign(
    {
      _id: this._id,
      email: this.email,
      role: this.role,
    },
    process.env.JWT_SECRET,
    {
      expiresIn: process.env.JWT_EXPIRES_IN || '7d',
    }
  );
};

export const User = mongoose.models.User || mongoose.model('User', userSchema);