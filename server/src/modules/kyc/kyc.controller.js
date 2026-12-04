import { asyncHandler } from '../../utils/asyncHandler.js';
import { ApiResponse } from '../../utils/ApiResponse.js';
import * as kycService from './kyc.service.js';

export const verifyAadhaar = asyncHandler(async (req, res) => {
  const { aadhaarNumber } = req.body;
  const result = await kycService.verifyAadhaarSmartMock(req.user._id, aadhaarNumber);
  return res
    .status(200)
    .json(new ApiResponse(200, result, 'Aadhaar identity and address verified successfully'));
});

export const getKycStatus = asyncHandler(async (req, res) => {
  const result = await kycService.getKycStatus(req.user._id);
  return res
    .status(200)
    .json(new ApiResponse(200, result, 'KYC status retrieved successfully'));
});