import { asyncHandler } from '../../utils/asyncHandler.js';
import { ApiResponse } from '../../utils/ApiResponse.js';
import * as notificationService from './notification.service.js';

export const getMyNotifications = asyncHandler(async (req, res) => {
  const page = parseInt(req.query.page, 10) || 1;
  const limit = parseInt(req.query.limit, 10) || 20;
  const result = await notificationService.getUserNotifications(req.user._id, page, limit);
  return res.status(200).json(new ApiResponse(200, result, 'Notifications retrieved'));
});

export const markAsRead = asyncHandler(async (req, res) => {
  const result = await notificationService.markAsRead(req.user._id, req.params.id);
  return res.status(200).json(new ApiResponse(200, result, 'Notification marked as read'));
});

export const markAllAsRead = asyncHandler(async (req, res) => {
  const result = await notificationService.markAllAsRead(req.user._id);
  return res.status(200).json(new ApiResponse(200, result, 'All notifications marked as read'));
});