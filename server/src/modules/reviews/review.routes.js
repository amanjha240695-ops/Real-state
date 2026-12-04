import express from 'express';
import * as authMiddleware from '../../middleware/auth.middleware.js';
import * as reviewController from './review.controller.js';

const router = express.Router();

const requireAuth =
  authMiddleware.protect ||
  authMiddleware.verifyJWT ||
  authMiddleware.authenticate ||
  authMiddleware.authMiddleware ||
  authMiddleware.default;

router.get('/property/:propertyId', reviewController.getPropertyReviews);
router.get('/user/:userId', reviewController.getUserReviews);

router.use(requireAuth);
router.get('/me', reviewController.getMyReviews);
router.post('/', reviewController.submitDealReview);

export default router;