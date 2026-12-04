import express from 'express';
import mongoose from 'mongoose';
import * as authMod from '../../middleware/auth.middleware.js';
import { asyncHandler } from '../../utils/asyncHandler.js';
import { ApiError } from '../../utils/ApiError.js';
import { ApiResponse } from '../../utils/ApiResponse.js';
import { RoleInvite } from '../../models/RoleInvite.model.js';
import { User } from '../../models/User.model.js';

const router = express.Router();

const protect =
  authMod.protect ||
  authMod.authenticate ||
  authMod.verifyJWT ||
  authMod.authMiddleware ||
  authMod.default;

// 1. Create a Single-Use, Time-Limited Role Invite Link (Admin: Host/Agent | Host: Agent only, Max 5)
router.post(
  '/create',
  protect,
  asyncHandler(async (req, res) => {
    const creatorRole = String(req.user?.role || '').toUpperCase();
    const targetRole = String(req.body?.targetRole || '').toUpperCase();

    if (!['AGENT', 'HOST'].includes(targetRole)) {
      throw new ApiError(400, 'Invalid target role for invite.');
    }

    if (creatorRole === 'HOST') {
      if (targetRole !== 'AGENT') {
        throw new ApiError(403, 'Hosts can only generate invite links for Field Agents.');
      }

      const existingAgentsCount = await User.countDocuments({
        role: 'AGENT',
        assignedHostId: req.user._id,
      });

      if (existingAgentsCount >= 5) {
        throw new ApiError(400, 'Maximum limit reached: A Host can have up to 5 Field Agents.');
      }
    } else if (creatorRole !== 'ADMIN') {
      throw new ApiError(403, 'Only Admin or Verified Hosts can generate invite links.');
    }

    const token =
      req.body?.token ||
      `INV-${Date.now().toString(36).toUpperCase()}-${Math.random()
        .toString(36)
        .slice(2, 8)
        .toUpperCase()}`;

    const expiresAt = req.body?.expiresAt
      ? new Date(req.body.expiresAt)
      : new Date(Date.now() + 30 * 60 * 1000);

    const rate =
      creatorRole === 'HOST'
        ? Math.min(2, Math.max(1, Number(req.body?.commissionRate) || 1))
        : Number(req.body?.commissionRate) || 1;

    const invite = await RoleInvite.create({
      token,
      targetRole,
      invitedBy: req.user._id,
      hostId: creatorRole === 'HOST' ? req.user._id : req.body?.hostId || null,
      commissionRate: rate,
      expiresAt,
    });

    res.status(201).json(new ApiResponse(201, invite, 'One-time invite link saved'));
  })
);

// 2. Validate Invite Token (Public — called when opening /register?invite=TOKEN)
router.get(
  '/validate/:token',
  asyncHandler(async (req, res) => {
    const invite = await RoleInvite.findOne({ token: req.params.token }).populate(
      'invitedBy',
      'name role phone email'
    );

    if (!invite) {
      throw new ApiError(404, 'This invite link is invalid or does not exist.');
    }
    if (invite.used) {
      throw new ApiError(410, 'This one-time invite link has already been used.');
    }
    if (new Date() > new Date(invite.expiresAt)) {
      throw new ApiError(410, 'This invite link has expired.');
    }

    res.status(200).json(new ApiResponse(200, invite, 'Invite link is valid'));
  })
);

// 3. Atomic Single-Use Invite Consumption (Verifies matching newly registered account BEFORE locking token)
router.post(
  '/consume',
  asyncHandler(async (req, res) => {
    const { token, email } = req.body || {};
    if (!token || !email) {
      throw new ApiError(400, 'Invite token and registered email are required.');
    }

    const normalizedEmail = String(email).trim().toLowerCase();
    const now = new Date();
    const recentCutoff = new Date(Date.now() - 10 * 60 * 1000);

    // Verify target newly-created user exists BEFORE burning the one-time invite token
    const candidateUser = await User.findOne({
      email: normalizedEmail,
      createdAt: { $gte: recentCutoff },
    });

    if (!candidateUser) {
      throw new ApiError(
        400,
        'Invite can only be applied to a newly registered account matching the invite email.'
      );
    }

    const invite = await RoleInvite.findOneAndUpdate(
      {
        token: String(token).trim(),
        used: false,
        expiresAt: { $gt: now },
      },
      {
        $set: {
          used: true,
          usedAt: now,
          usedByEmail: normalizedEmail,
        },
      },
      { new: true }
    );

    if (!invite) {
      const existing = await RoleInvite.findOne({ token: String(token).trim() });
      if (!existing) throw new ApiError(404, 'Invalid invite token.');
      if (existing.used) throw new ApiError(409, 'This invite link has already been consumed.');
      throw new ApiError(410, 'This invite link has expired.');
    }

    await User.findByIdAndUpdate(candidateUser._id, {
      $set: {
        role: invite.targetRole,
        ...(invite.hostId ? { assignedHostId: invite.hostId } : {}),
        commissionRate: invite.commissionRate,
        isVerified: true,
        'kyc.isVerified': true,
        'kyc.verifiedAt': now,
      },
    });

    res.status(200).json(new ApiResponse(200, invite, 'Invite link consumed and KYC verified'));
  })
);

// 4. Synced Team Agents Endpoint (For Host: own assigned agents | For Admin: all platform agents)
router.get(
  '/team-agents',
  protect,
  asyncHandler(async (req, res) => {
    const requesterRole = String(req.user?.role || '').toUpperCase();
    const requesterId = req.user?._id;

    let query = { role: 'AGENT' };

    if (requesterRole === 'HOST') {
      const hostInvites = await RoleInvite.find({
        $or: [{ hostId: requesterId }, { invitedBy: requesterId }],
        used: true,
        usedByEmail: { $ne: null },
      }).select('usedByEmail commissionRate');

      for (const inv of hostInvites) {
        if (inv.usedByEmail) {
          await User.updateOne(
            { email: inv.usedByEmail.toLowerCase(), role: 'AGENT', assignedHostId: null },
            {
              $set: {
                assignedHostId: requesterId,
                commissionRate: inv.commissionRate || 1,
              },
            }
          );
        }
      }

      query = { role: 'AGENT', assignedHostId: requesterId };
    } else if (requesterRole !== 'ADMIN') {
      throw new ApiError(403, 'Only Host or Admin can view team agents.');
    }

    const agents = await User.find(query)
      .select(
        'name email phone role assignedHostId commissionRate kyc status createdAt totalAgentPaid agentPayoutHistory agentTickets resignationStatus'
      )
      .populate('assignedHostId', 'name email phone')
      .sort({ createdAt: -1 });

    res
      .status(200)
      .json(new ApiResponse(200, { agents, count: agents.length }, 'Synced agents fetched'));
  })
);

// 5. Synced Hiring Host & Payout Ledger Endpoint (For Logged-in Agent Portal)
router.get(
  '/my-host',
  protect,
  asyncHandler(async (req, res) => {
    const agentUser = await User.findById(req.user?._id)
      .select(
        'name email phone role assignedHostId commissionRate kyc totalAgentPaid agentPayoutHistory agentTickets resignationStatus'
      )
      .populate('assignedHostId', 'name email phone role');

    let hostInfo = agentUser?.assignedHostId || null;

    if (!hostInfo && agentUser?.email) {
      const invite = await RoleInvite.findOne({
        usedByEmail: agentUser.email.toLowerCase(),
      })
        .populate('hostId', 'name email phone role')
        .populate('invitedBy', 'name email phone role');

      const resolvedHost = invite?.hostId || invite?.invitedBy || null;
      if (resolvedHost) {
        hostInfo = resolvedHost;
        await User.findByIdAndUpdate(agentUser._id, {
          $set: {
            assignedHostId: resolvedHost._id,
            commissionRate: invite?.commissionRate || agentUser.commissionRate || 1,
          },
        });
      }
    }

    res.status(200).json(
      new ApiResponse(
        200,
        {
          agent: agentUser,
          hiringHost: hostInfo,
          commissionRate: agentUser?.commissionRate || 1,
        },
        'Agent hiring host and payout details fetched'
      )
    );
  })
);

// 6. Atomic Idempotent Razorpay Agent Payout Recording (Prevents concurrent duplicate payout entries)
router.post(
  '/agent-payout',
  protect,
  asyncHandler(async (req, res) => {
    const payerRole = String(req.user?.role || '').toUpperCase();
    if (payerRole !== 'HOST' && payerRole !== 'ADMIN') {
      throw new ApiError(403, 'Only Host or Admin can record agent payouts.');
    }

    const { agentId, amount, note, razorpayPaymentId } = req.body || {};
    if (!agentId || !mongoose.Types.ObjectId.isValid(agentId) || Number(amount) <= 0) {
      throw new ApiError(400, 'Valid agentId and positive payout amount are required.');
    }

    const cleanTxnId = razorpayPaymentId
      ? String(razorpayPaymentId).trim()
      : `pay_rzp_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;

    const payoutEntry = {
      paidAmount: Number(amount),
      paidByRole: payerRole,
      paidByName: req.user?.name || payerRole,
      razorpayPaymentId: cleanTxnId,
      paidAt: new Date(),
      note: note || 'Commission payout transferred via Razorpay',
    };

    // Single atomic filter checks role === 'AGENT', Host ownership, AND ensures cleanTxnId is not already in array
    const filter = {
      _id: new mongoose.Types.ObjectId(agentId),
      role: 'AGENT',
      'agentPayoutHistory.razorpayPaymentId': { $ne: cleanTxnId },
      ...(payerRole === 'HOST' ? { assignedHostId: req.user._id } : {}),
    };

    const result = await User.collection.updateOne(filter, {
      $push: { agentPayoutHistory: payoutEntry },
      $inc: { totalAgentPaid: Number(amount) },
    });

    if (result.matchedCount === 0) {
      throw new ApiError(
        409,
        'Duplicate Razorpay payout ID, unauthorized agent assignment, or invalid Agent account.'
      );
    }

    res.status(200).json(new ApiResponse(200, payoutEntry, 'Razorpay payout synced to Agent Portal'));
  })
);

// 7. Agent Raises Payment Query or Resignation Request (Visible to Host & Admin)
router.post(
  '/agent-request',
  protect,
  asyncHandler(async (req, res) => {
    const { type, subject, message, expectedDate } = req.body || {};
    const agent = await User.findById(req.user?._id);
    if (!agent) throw new ApiError(404, 'Agent account not found');

    const ticket = {
      ticketId: `TKT-${Date.now().toString(36).toUpperCase()}`,
      type: type === 'RESIGNATION' ? 'RESIGNATION' : 'PAYMENT_QUERY',
      subject:
        subject ||
        (type === 'RESIGNATION' ? 'Resignation / Exit Application' : 'Commission Payout Query'),
      message: message || '',
      expectedDate: expectedDate || null,
      status: 'OPEN',
      createdAt: new Date(),
    };

    await User.collection.updateOne(
      { _id: agent._id },
      {
        $push: { agentTickets: ticket },
        ...(type === 'RESIGNATION' ? { $set: { resignationStatus: 'PENDING_EXIT' } } : {}),
      }
    );

    res.status(201).json(new ApiResponse(201, ticket, 'Request submitted to Host & Admin'));
  })
);

// 8. Admin / Host Resolves Agent Query or Approves Resignation
router.patch(
  '/agent-request/:agentId/:ticketId',
  protect,
  asyncHandler(async (req, res) => {
    const { agentId, ticketId } = req.params;
    if (!mongoose.Types.ObjectId.isValid(agentId)) {
      throw new ApiError(400, 'Invalid agent ID.');
    }

    const { status, replyNote, expectedPayoutDate, approveResignation } = req.body || {};
    const objId = new mongoose.Types.ObjectId(agentId);

    await User.collection.updateOne(
      { _id: objId, 'agentTickets.ticketId': ticketId },
      {
        $set: {
          'agentTickets.$.status': status || 'RESOLVED',
          'agentTickets.$.replyNote': replyNote || 'Acknowledged by management',
          'agentTickets.$.expectedPayoutDate': expectedPayoutDate || null,
          'agentTickets.$.resolvedAt': new Date(),
        },
      }
    );

    if (approveResignation) {
      await User.collection.updateOne(
        { _id: objId },
        { $set: { resignationStatus: 'APPROVED_EXIT', status: 'INACTIVE' } }
      );
    }

    res.status(200).json(new ApiResponse(200, null, 'Agent request updated'));
  })
);

export default router;