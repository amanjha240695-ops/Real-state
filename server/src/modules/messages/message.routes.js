import express from 'express';
import { verifyJWT } from '../../middleware/auth.middleware.js';
import { authorizeRoles } from '../../middleware/role.middleware.js';
import * as messageController from './message.controller.js';

const router = express.Router();

router.use(verifyJWT);

// Admin routes
router.get(
  '/admin/monitor',
  authorizeRoles('ADMIN'),
  messageController.getAdminMonitorLogs
);

router.patch(
  '/admin/:messageId/disclosure',
  authorizeRoles('ADMIN'),
  messageController.handleAdminDisclosure
);

// Appointment conversation routes
router.get('/:appointmentId', messageController.getMessages);
router.post('/:appointmentId', messageController.sendMessage);

export default router;