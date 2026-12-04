import * as appointmentService from './appointment.service.js';
import { ApiResponse } from '../../utils/ApiResponse.js';
import { asyncHandler } from '../../utils/asyncHandler.js';

export const initiateAppointment = asyncHandler(async (req, res) => {
  const result = await appointmentService.initiateAppointment(req.user._id, req.body);
  return res.status(201).json(new ApiResponse(201, result, 'Appointment intent created'));
});

export const verifyBuyerPayment = asyncHandler(async (req, res) => {
  const appointment = await appointmentService.verifyBuyerPayment(req.user._id, req.body);
  return res.status(200).json(new ApiResponse(200, appointment, 'Buyer Stage-1 payment verified'));
});

export const initiateHostConfirmation = asyncHandler(async (req, res) => {
  const result = await appointmentService.initiateHostConfirmation(req.user._id, req.params.id);
  return res.status(200).json(new ApiResponse(200, result, 'Host Stage-1 order created'));
});

export const verifyHostPayment = asyncHandler(async (req, res) => {
  const appointment = await appointmentService.verifyHostPayment(req.user._id, req.body);
  return res.status(200).json(new ApiResponse(200, appointment, 'Site visit confirmed'));
});

export const rejectAppointmentByHost = asyncHandler(async (req, res) => {
  const appointment = await appointmentService.rejectAppointmentByHost(
    req.user._id,
    req.params.id,
    req.body.reason
  );
  return res.status(200).json(new ApiResponse(200, appointment, 'Appointment rejected & refunded'));
});

// Phase 1 Deal Lock (Host initiates & clears any remaining balance)
export const initiateHostDealLock = asyncHandler(async (req, res) => {
  const result = await appointmentService.initiateHostDealLock(req.user._id, req.params.id);
  return res.status(200).json(new ApiResponse(200, result, 'Host Deal-Lock phase processed'));
});

export const verifyHostDealLockBalance = asyncHandler(async (req, res) => {
  const result = await appointmentService.verifyHostDealLockBalance(req.user._id, req.body);
  return res.status(200).json(new ApiResponse(200, result, 'Host Deal-Lock balance verified'));
});

// Phase 2 Deal Lock (Buyer chooses self vs platform paperwork & pays combined amount)
export const initiateBuyerDealClosure = asyncHandler(async (req, res) => {
  const result = await appointmentService.initiateBuyerDealClosure(
    req.user._id,
    req.params.id,
    req.body
  );
  return res.status(200).json(new ApiResponse(200, result, 'Buyer Deal-Closure order created'));
});

export const verifyBuyerDealClosure = asyncHandler(async (req, res) => {
  const result = await appointmentService.verifyBuyerDealClosure(req.user._id, req.body);
  return res
    .status(200)
    .json(new ApiResponse(200, result, 'Deal Locked, Property marked SOLD & 3-Way PDF issued!'));
});

export const uploadFinalLegalPdf = asyncHandler(async (req, res) => {
  const result = await appointmentService.uploadFinalLegalPdf(
    req.user._id,
    req.params.id,
    req.body
  );
  return res.status(200).json(new ApiResponse(200, result, 'Legal PDF delivered to all parties'));
});

export const resolveHostNoShow = asyncHandler(async (req, res) => {
  const appointment = await appointmentService.resolveHostNoShow(req.params.id);
  return res.status(200).json(new ApiResponse(200, appointment, 'Host no-show resolved'));
});

export const getAdminEarnings = asyncHandler(async (req, res) => {
  const stats = await appointmentService.getAdminPlatformEarnings();
  return res.status(200).json(new ApiResponse(200, stats, 'Admin ledger fetched'));
});

export const getMyAppointments = asyncHandler(async (req, res) => {
  const appointments = await appointmentService.getMyAppointments(req.user._id);
  return res.status(200).json(new ApiResponse(200, appointments, 'Buyer appointments fetched'));
});

export const getHostAppointments = asyncHandler(async (req, res) => {
  const appointments = await appointmentService.getHostAppointments(req.user._id);
  return res.status(200).json(new ApiResponse(200, appointments, 'Host appointments fetched'));
});

export const getAppointmentById = asyncHandler(async (req, res) => {
  const appointment = await appointmentService.getAppointmentById(
    req.user._id,
    req.user.role,
    req.params.id
  );
  return res.status(200).json(new ApiResponse(200, appointment, 'Appointment details fetched'));
});