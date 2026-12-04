import { Review } from '../../models/Review.model.js';
import { Appointment } from '../../models/Appointment.model.js';
import { User } from '../../models/User.model.js';
import { ApiError } from '../../utils/ApiError.js';

export const createPostDealReview = async (user, payload) => {
  const { appointmentId, userRating, propertyRating, comment } = payload;

  if (!appointmentId || !userRating || !comment?.trim()) {
    throw new ApiError(400, 'Appointment ID, rating, and review comment are required.');
  }

  const apt = await Appointment.findById(appointmentId);
  if (!apt) throw new ApiError(404, 'Appointment record not found.');

  if (apt.status !== 'DEAL_LOCKED') {
    throw new ApiError(
      403,
      'Verified reviews can only be submitted after the property deal is officially locked (DEAL_LOCKED).'
    );
  }

  const isBuyer = apt.buyer.toString() === user._id.toString();
  const isHost = apt.host.toString() === user._id.toString();

  if (!isBuyer && !isHost) {
    throw new ApiError(403, 'You are not a party to this closed property deal.');
  }

  if (isBuyer && !propertyRating) {
    throw new ApiError(400, 'Please rate both the Property and the Host.');
  }

  const existing = await Review.findOne({
    appointment: appointmentId,
    reviewer: user._id,
  });
  if (existing) {
    throw new ApiError(400, 'You have already submitted your verified review for this deal.');
  }

  const revieweeId = isBuyer ? apt.host : apt.buyer;

  const review = await Review.create({
    appointment: apt._id,
    property: apt.property,
    reviewer: user._id,
    reviewee: revieweeId,
    reviewerRole: isBuyer ? 'BUYER' : 'HOST',
    userRating: Number(userRating),
    propertyRating: isBuyer ? Number(propertyRating) : undefined,
    comment: comment.trim(),
    isVerifiedDeal: true,
    isApproved: true,
  });

  // Recalculate target user's average rating
  const allUserReviews = await Review.find({ reviewee: revieweeId, isApproved: true });
  const totalCount = allUserReviews.length;
  const avgScore =
    totalCount > 0
      ? Number(
          (
            allUserReviews.reduce((sum, r) => sum + (r.userRating || 0), 0) / totalCount
          ).toFixed(1)
        )
      : 0;

  await User.findByIdAndUpdate(revieweeId, {
    $set: {
      rating: avgScore,
      totalReviews: totalCount,
    },
  });

  return review;
};

export const getReviewsByProperty = async (propertyId) => {
  return Review.find({ property: propertyId, isApproved: true })
    .populate('reviewer', 'name role')
    .sort({ createdAt: -1 });
};

export const getReviewsByUser = async (userId) => {
  return Review.find({ reviewee: userId, isApproved: true })
    .populate('reviewer', 'name role')
    .populate('property', 'title')
    .sort({ createdAt: -1 });
};

export const getMySubmittedReviews = async (userId) => {
  return Review.find({ reviewer: userId }).select('appointment userRating propertyRating comment createdAt');
};

export const getAllPlatformReviewsForAdmin = async () => {
  return Review.find({})
    .populate('reviewer', 'name email role')
    .populate('targetUser', 'name email role rating totalReviews')
    .populate('property', 'title location category totalPrice')
    .sort({ createdAt: -1 })
    .lean();
};