import { asyncHandler } from '../../utils/asyncHandler.js';
import { ApiResponse } from '../../utils/ApiResponse.js';
import * as adminService from './admin.service.js';

export const getDashboardStats = asyncHandler(async (req, res) => {
  const stats = await adminService.getPlatformDashboardStats();
  return res.status(200).json(new ApiResponse(200, stats, 'Admin dashboard statistics retrieved'));
});

export const moderateProperty = asyncHandler(async (req, res) => {
  const property = await adminService.moderateProperty(req.params.propertyId, req.body);
  return res.status(200).json(new ApiResponse(200, property, 'Property status updated successfully'));
});

export const getUsers = asyncHandler(async (req, res) => {
  const data = await adminService.getAllUsers(req.query);
  return res.status(200).json(new ApiResponse(200, data, 'Users list retrieved'));
});

export const updateUser = asyncHandler(async (req, res) => {
  const updatedUser = await adminService.updateUserStatus(req.params.userId, req.body);
  return res.status(200).json(new ApiResponse(200, updatedUser, 'User status updated successfully'));
});