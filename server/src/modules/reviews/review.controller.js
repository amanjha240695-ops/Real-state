import { asyncHandler } from '../../utils/asyncHandler.js';
import { ApiResponse } from '../../utils/ApiResponse.js';
import * as reviewService from './review.service.js';

export const submitDealReview = asyncHandler(async (req, res) => {
  const review = await reviewService.createPostDealReview(req.user, req.body);
  res.status(201).json(new ApiResponse(201, review, 'Verified post-deal review submitted'));
});

export const getPropertyReviews = asyncHandler(async (req, res) => {
  const reviews = await reviewService.getReviewsByProperty(req.params.propertyId);
  res.status(200).json(new ApiResponse(200, reviews, 'Property reviews fetched'));
});

export const getUserReviews = asyncHandler(async (req, res) => {
  const reviews = await reviewService.getReviewsByUser(req.params.userId);
  res.status(200).json(new ApiResponse(200, reviews, 'User reviews fetched'));
});

export const getMyReviews = asyncHandler(async (req, res) => {
  const reviews = await reviewService.getMySubmittedReviews(req.user._id);
  res.status(200).json(new ApiResponse(200, reviews, 'My submitted reviews fetched'));
});

export const getAllAdminReviews = asyncHandler(async (req, res) => {
  const reviews = await reviewService.getAllPlatformReviewsForAdmin();
  res.status(200).json(new ApiResponse(200, reviews, 'All platform reviews fetched for Admin'));
});