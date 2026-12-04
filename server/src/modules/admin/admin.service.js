import { Property } from '../../models/Property.model.js';
import { User } from '../../models/User.model.js';
import { Appointment } from '../../models/Appointment.model.js';
import { Transaction } from '../../models/Transaction.model.js';
import { ApiError } from '../../utils/ApiError.js';
import * as notificationService from '../notifications/notification.service.js';

// 1. Full Platform Statistics & Revenue Dashboard
export const getPlatformDashboardStats = async () => {
  const financialStats = await Transaction.aggregate([
    {
      $group: {
        _id: '$type',
        totalAmount: { $sum: '$amount' },
        count: { $sum: 1 },
      },
    },
  ]);

  let dealLockRevenue = 0;
  let penaltyEarnings = 0;
  let totalRefunds = 0;

  financialStats.forEach((stat) => {
    if (stat._id === 'DEAL_LOCK_REVENUE') dealLockRevenue += stat.totalAmount;
    if (stat._id === 'HOST_PENALTY_FEE') penaltyEarnings += stat.totalAmount;
    if (stat._id === 'FULL_REFUND' || stat._id === 'PARTIAL_REFUND') totalRefunds += stat.totalAmount;
  });

  const propertyCounts = await Property.aggregate([
    {
      $group: {
        _id: '$status',
        count: { $sum: 1 },
      },
    },
  ]);

  const userCounts = await User.aggregate([
    {
      $group: {
        _id: '$role',
        count: { $sum: 1 },
      },
    },
  ]);

  const totalAppointments = await Appointment.countDocuments();

  return {
    financials: {
      netPlatformEarnings: dealLockRevenue + penaltyEarnings,
      dealLockRevenue,
      penaltyEarnings,
      totalRefundedVolume: totalRefunds,
    },
    properties: propertyCounts.reduce((acc, curr) => {
      acc[curr._id] = curr.count;
      return acc;
    }, {}),
    users: userCounts.reduce((acc, curr) => {
      acc[curr._id] = curr.count;
      return acc;
    }, {}),
    totalAppointments,
  };
};

// 2. Moderate Property (Approve / Reject Listing)
export const moderateProperty = async (propertyId, { status, rejectionReason }) => {
  if (!['AVAILABLE', 'REJECTED'].includes(status)) {
    throw new ApiError(400, 'Invalid status update. Allowed values: AVAILABLE, REJECTED');
  }

  const property = await Property.findById(propertyId);
  if (!property) throw new ApiError(404, 'Property not found');

  property.status = status;
  if (rejectionReason) property.rejectionReason = rejectionReason;
  await property.save();

  // Send in-app notification to host
  await notificationService.createNotification({
    recipient: property.host,
    title: status === 'AVAILABLE' ? 'Property Approved! 🎉' : 'Property Listing Rejected',
    message:
      status === 'AVAILABLE'
        ? `Your property "${property.title}" has been approved and is now live on the marketplace.`
        : `Your property listing was rejected. Reason: ${rejectionReason || 'Does not meet platform guidelines.'}`,
    type: 'PROPERTY_APPROVED',
    relatedProperty: property._id,
  });

  return property;
};

// 3. User Management List (with pagination and role filter)
export const getAllUsers = async (query = {}) => {
  const { role, page = 1, limit = 20, search } = query;
  const filter = {};

  if (role) filter.role = role;
  if (search) {
    filter.$or = [
      { name: { $regex: search, $options: 'i' } },
      { email: { $regex: search, $options: 'i' } },
      { phone: { $regex: search, $options: 'i' } },
    ];
  }

  const skip = (page - 1) * limit;
  const users = await User.find(filter)
    .select('-password')
    .sort({ createdAt: -1 })
    .skip(skip)
    .limit(Number(limit));

  const total = await User.countDocuments(filter);

  return {
    users,
    total,
    page: Number(page),
    pages: Math.ceil(total / limit),
  };
};

// 4. Update User Role or Status
export const updateUserStatus = async (userId, updateData) => {
  const { role, isBlocked } = updateData;
  const user = await User.findById(userId);
  if (!user) throw new ApiError(404, 'User not found');

  if (role) user.role = role;
  if (typeof isBlocked === 'boolean') user.isBlocked = isBlocked;

  await user.save();
  return user;
};