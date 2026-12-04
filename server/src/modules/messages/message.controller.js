import { asyncHandler } from '../../utils/asyncHandler.js';
import { ApiResponse } from '../../utils/ApiResponse.js';
import * as messageService from './message.service.js';

export const getMessages = asyncHandler(async (req, res) => {
  const messages = await messageService.getAppointmentMessages(
    req.params.appointmentId,
    req.user
  );
  res.status(200).json(new ApiResponse(200, messages, 'Messages fetched'));
});

export const sendMessage = asyncHandler(async (req, res) => {
  const message = await messageService.sendAppointmentMessage(
    req.params.appointmentId,
    req.user,
    req.body?.content
  );
  res.status(201).json(new ApiResponse(201, message, 'Message sent'));
});

export const getAdminMonitorLogs = asyncHandler(async (req, res) => {
  const logs = await messageService.getAdminMonitoredChats();
  res.status(200).json(new ApiResponse(200, logs, 'Monitored chats fetched'));
});

export const handleAdminDisclosure = asyncHandler(async (req, res) => {
  const updated = await messageService.updateMessageDisclosureByAdmin(
    req.params.messageId,
    req.body?.decision
  );
  res.status(200).json(new ApiResponse(200, updated, 'Chat disclosure permission updated'));
});