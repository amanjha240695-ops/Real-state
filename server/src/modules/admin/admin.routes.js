import { Router } from 'express';
import { verifyJWT, authorizeRoles } from '../../middleware/auth.middleware.js';
import * as adminController from './admin.controller.js';

const router = Router();

// Protect all Admin routes with JWT authentication and the ADMIN role
router.use(verifyJWT, authorizeRoles('ADMIN'));

router.get('/dashboard-stats', adminController.getDashboardStats);
router.patch('/properties/:propertyId/moderate', adminController.moderateProperty);
router.get('/users', adminController.getUsers);
router.patch('/users/:userId', adminController.updateUser);

export default router;