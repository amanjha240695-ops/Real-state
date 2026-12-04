import { Router } from 'express';
import { verifyJWT, authorizeRoles } from '../../middleware/auth.middleware.js';
import * as appointmentController from './appointment.controller.js';

const router = Router();

router.use(verifyJWT);

// Dashboard & Retrieval
router.get('/my-appointments', authorizeRoles('BUYER', 'HOST', 'ADMIN'), appointmentController.getMyAppointments);
router.get('/host-requests', authorizeRoles('HOST', 'ADMIN'), appointmentController.getHostAppointments);
router.get('/admin/earnings', authorizeRoles('ADMIN'), appointmentController.getAdminEarnings);

// Stage-1 Visit Booking & Confirmation
router.post('/initiate', authorizeRoles('BUYER', 'HOST', 'ADMIN'), appointmentController.initiateAppointment);
router.post('/verify-buyer-payment', authorizeRoles('BUYER', 'HOST', 'ADMIN'), appointmentController.verifyBuyerPayment);
router.post('/:id/host-initiate', authorizeRoles('HOST', 'ADMIN'), appointmentController.initiateHostConfirmation);
router.post('/verify-host-payment', authorizeRoles('HOST', 'ADMIN'), appointmentController.verifyHostPayment);
router.patch('/:id/reject', authorizeRoles('HOST', 'ADMIN'), appointmentController.rejectAppointmentByHost);

// Two-Phase Deal Lock & Combined Paperwork Closure
router.post('/:id/host-lock-initiate', authorizeRoles('HOST', 'ADMIN'), appointmentController.initiateHostDealLock);
router.post('/verify-host-lock-balance', authorizeRoles('HOST', 'ADMIN'), appointmentController.verifyHostDealLockBalance);
router.post('/:id/buyer-closure-initiate', authorizeRoles('BUYER', 'HOST', 'ADMIN'), appointmentController.initiateBuyerDealClosure);
router.post('/verify-buyer-closure', authorizeRoles('BUYER', 'HOST', 'ADMIN'), appointmentController.verifyBuyerDealClosure);

// 3-Way Legal PDF Delivery & Admin Controls
router.patch('/:id/upload-legal-pdf', authorizeRoles('ADMIN'), appointmentController.uploadFinalLegalPdf);
router.patch('/:id/host-no-show', authorizeRoles('ADMIN'), appointmentController.resolveHostNoShow);

// Single Record
router.get('/:id', appointmentController.getAppointmentById);

export default router;