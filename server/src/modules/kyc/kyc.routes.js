import { Router } from 'express';
import { verifyJWT } from '../../middleware/auth.middleware.js';
import * as kycController from './kyc.controller.js';

const router = Router();

router.use(verifyJWT);

// Verification and Status routes
router.post('/verify-aadhaar', kycController.verifyAadhaar);
router.get('/status', kycController.getKycStatus);

export default router;