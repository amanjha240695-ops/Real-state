import { Message } from '../../models/Message.model.js';
import { Appointment } from '../../models/Appointment.model.js';
import { ApiError } from '../../utils/ApiError.js';

const ALLOWED_CHAT_STATUSES = [
  'CONFIRMED',
  'DEAL_LOCK_PENDING_BUYER',
  'DEAL_LOCKED',
];

const maskSensitiveContactInfo = (rawText) => {
  let sanitized = String(rawText || '');
  let wasRedacted = false;

  const patterns = [
    /(\+?\d{1,3}[\s.-]?)?(\(?\d{3,5}\)?[\s.-]?)?\d{3,5}[\s.-]?\d{4,5}/g,
    /[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/g,
    /(https?:\/\/[^\s]+)|(www\.[^\s]+)|(\b[a-zA-Z0-9-]+\.(com|in|net|org|io|me|co)\b)/gi,
    /(^|\s)@[a-zA-Z0-9_]{3,}/g,
  ];

  patterns.forEach((regex) => {
    const next = sanitized.replace(regex, ' [Contact Info Hidden for Privacy] ');
    if (next !== sanitized) {
      wasRedacted = true;
      sanitized = next;
    }
  });

  return { sanitized: sanitized.trim(), wasRedacted };
};

export const getAppointmentMessages = async (appointmentId, user) => {
  const apt = await Appointment.findById(appointmentId);
  if (!apt) throw new ApiError(404, 'Appointment not found');

  const isParticipant =
    apt.buyer.toString() === user._id.toString() ||
    apt.host.toString() === user._id.toString();

  if (!isParticipant && user.role !== 'ADMIN') {
    throw new ApiError(403, 'You are not authorized to view this conversation');
  }

  if (isParticipant) {
    await Message.updateMany(
      {
        appointment: appointmentId,
        sender: { $ne: user._id },
        isRead: false,
      },
      { $set: { isRead: true } }
    );
  }

  const query = Message.find({ appointment: appointmentId })
    .populate('sender', 'name role')
    .sort({ createdAt: 1 });

  // Strip unmasked originalContent from non-Admin responses
  if (user.role !== 'ADMIN') {
    query.select('-originalContent');
  }

  return query;
};

export const sendAppointmentMessage = async (appointmentId, user, content) => {
  if (!content || !content.trim()) {
    throw new ApiError(400, 'Message cannot be empty');
  }

  const apt = await Appointment.findById(appointmentId);
  if (!apt) throw new ApiError(404, 'Appointment not found');

  const isBuyer = apt.buyer.toString() === user._id.toString();
  const isHost = apt.host.toString() === user._id.toString();

  if (!isBuyer && !isHost && user.role !== 'ADMIN') {
    throw new ApiError(403, 'Not authorized to message on this appointment');
  }

  if (!ALLOWED_CHAT_STATUSES.includes(apt.status) && user.role !== 'ADMIN') {
    throw new ApiError(
      400,
      'Chat unlocks once both parties confirm the site visit with Stage-1 escrow.'
    );
  }

  const rawTrimmed = content.trim();
  const { sanitized, wasRedacted } = maskSensitiveContactInfo(rawTrimmed);

  const msg = await Message.create({
    appointment: apt._id,
    property: apt.property,
    sender: user._id,
    senderRole: user.role,
    content: sanitized,
    originalContent: rawTrimmed,
    wasRedacted,
    disclosureStatus: wasRedacted ? 'PENDING' : 'NONE',
  });

  await msg.populate('sender', 'name role');
  const safeObj = msg.toObject();
  if (user.role !== 'ADMIN') {
    delete safeObj.originalContent;
  }

  return safeObj;
};

export const getAdminMonitoredChats = async () => {
  const logs = await Message.find()
    .populate('sender', 'name email role')
    .populate('property', 'title')
    .populate('appointment', 'status')
    .sort({ createdAt: -1 })
    .limit(200)
    .lean();

  return logs.map((m) => ({
    ...m,
    originalContent: m.originalContent || m.content,
    conversationId: m.appointment?._id || m.appointment || m.property?._id || m.property,
  }));
};

export const updateMessageDisclosureByAdmin = async (messageId, decision) => {
  const msg = await Message.findById(messageId);
  if (!msg) throw new ApiError(404, 'Message not found');

  if (!['APPROVED', 'REJECTED'].includes(decision)) {
    throw new ApiError(400, 'Decision must be APPROVED or REJECTED');
  }

  msg.disclosureStatus = decision;
  if (decision === 'APPROVED' && msg.originalContent) {
    msg.content = msg.originalContent;
  } else if (decision === 'REJECTED') {
    const { sanitized } = maskSensitiveContactInfo(msg.originalContent || msg.content);
    msg.content = sanitized;
  }

  await msg.save();
  return msg
    .populate('sender', 'name email role')
    .then((m) => m.populate('property', 'title'));
};