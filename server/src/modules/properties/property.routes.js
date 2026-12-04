import { Router } from 'express';
import * as propertyController from './property.controller.js';
import { verifyJWT } from '../../middleware/auth.middleware.js';
import { authorizeRoles } from '../../middleware/role.middleware.js';
import { validate } from '../../middleware/validate.middleware.js';
import { upload } from '../../middleware/upload.middleware.js';
import { createPropertySchema, updatePropertyStatusSchema } from './property.validation.js';
import { ROLES } from '../../utils/constants.js';

const router = Router();

// Public routes
router.get('/', propertyController.getProperties);
router.get('/:id', propertyController.getPropertyById);

// Protected routes (Host & Admin)
router.post(
  '/',
  verifyJWT,
  authorizeRoles(ROLES.HOST, ROLES.ADMIN),
  validate(createPropertySchema),
  propertyController.createProperty
);

// Property image upload route
router.post(
  '/:id/images',
  verifyJWT,
  authorizeRoles(ROLES.HOST, ROLES.ADMIN),
  upload.array('images', 10),
  propertyController.uploadPropertyImages
);

router.patch(
  '/:id',
  verifyJWT,
  authorizeRoles(ROLES.HOST, ROLES.ADMIN),
  propertyController.updateProperty
);

// Admin-only route for approval/rejection
router.patch(
  '/:id/status',
  verifyJWT,
  authorizeRoles(ROLES.ADMIN),
  validate(updatePropertyStatusSchema),
  propertyController.updatePropertyStatus
);

router.patch(
  '/:id/settle-account',
  verifyJWT,
  authorizeRoles(ROLES.ADMIN),
  propertyController.settleHostAccount
);

router.patch(
  '/:id/archive-deleted',
  verifyJWT,
  authorizeRoles(ROLES.ADMIN),
  propertyController.archiveDeletedProperty
);

export default router;