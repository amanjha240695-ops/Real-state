import { Notification } from '../../models/Notification.model.js';
import { ApiError } from '../../utils/ApiError.js';

// Helper: Dispatch notification (internal service call)
export const createNotification = async ({
  recipient,
  title,
  message,
  type,
  relatedProperty,
  relatedAppointment,
  metadata = {},
}) => {
  return await Notification.create({
    recipient,
    title,
    message,
    type,
    relatedProperty,
    relatedAppointment,
    metadata,
  });
};

// 1. Get logged-in user's notifications
export const getUserNotifications = async (userId, page = 1, limit = 20) => {
  const skip = (page - 1) * limit;

  const notifications = await Notification.find({ recipient: userId })
    .populate('relatedProperty', 'title coverImage pricing.expectedPrice')
    .sort({ createdAt: -1 })
    .skip(skip)
    .limit(limit);

  const total = await Notification.countDocuments({ recipient: userId });
  const unreadCount = await Notification.countDocuments({ recipient: userId, isRead: false });

  return {
    notifications,
    unreadCount,
    total,
    page,
    pages: Math.ceil(total / limit),
  };
};

// 2. Mark single notification as read
export const markAsRead = async (userId, notificationId) => {
  const notification = await Notification.findById(notificationId);
  if (!notification) throw new ApiError(404, 'Notification not found');

  if (notification.recipient.toString() !== userId.toString()) {
    throw new ApiError(403, 'Unauthorized');
  }

  notification.isRead = true;
  await notification.save();

  return notification;
};

// 3. Mark all notifications as read
export const markAllAsRead = async (userId) => {
  await Notification.updateMany({ recipient: userId, isRead: false }, { $set: { isRead: true } });
  return { message: 'All notifications marked as read' };
};