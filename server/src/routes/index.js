import { Router } from 'express';
import authRoutes from '../modules/auth/auth.routes.js';
import propertyRoutes from '../modules/properties/property.routes.js';
import messageRoutes from '../modules/messages/message.routes.js';
import * as authMod from '../middleware/auth.middleware.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { ApiError } from '../utils/ApiError.js';
import { ApiResponse } from '../utils/ApiResponse.js';
import { Appointment } from '../models/Appointment.model.js';
import { Property } from '../models/Property.model.js';
import { Transaction } from '../models/Transaction.model.js';

const router = Router();

const protect =
  authMod.protect ||
  authMod.authenticate ||
  authMod.verifyJWT ||
  authMod.authMiddleware ||
  authMod.default;

router.use('/auth', authRoutes);
router.use('/properties', propertyRoutes);
router.use('/messages', messageRoutes);

// Helper to resolve property IDs assigned to an Agent or owned by a Host
const getScopedPropertyIdsForStaff = async (user) => {
  const role = String(user?.role || '').toUpperCase();
  if (role === 'HOST') {
    const props = await Property.find({ host: user._id }).select('_id').lean();
    return props.map((p) => p._id);
  }
  if (role === 'AGENT') {
    const filter = user.assignedHostId
      ? { $or: [{ assignedAgent: user._id }, { host: user.assignedHostId }] }
      : { assignedAgent: user._id };
    const props = await Property.find(filter).select('_id').lean();
    return props.map((p) => p._id);
  }
  return null; // ADMIN has global access
};

// 1. Leads (Staff Only: HOST, AGENT, ADMIN — strictly scoped to their own properties)
router.get(
  '/leads',
  protect,
  asyncHandler(async (req, res) => {
    const role = String(req.user?.role || '').toUpperCase();
    if (!['HOST', 'AGENT', 'ADMIN'].includes(role)) {
      throw new ApiError(403, 'Access denied: Leads are restricted to Host, Agent, and Admin.');
    }

    const filter = {};
    if (role === 'HOST') {
      filter.host = req.user._id;
    } else if (role === 'AGENT') {
      const propIds = await getScopedPropertyIdsForStaff(req.user);
      filter.property = { $in: propIds };
    }

    const leads = await Appointment.find(filter)
      .populate('property', 'title category totalPrice location status')
      .populate('buyer', 'name email phone')
      .populate('host', 'name email phone')
      .sort({ createdAt: -1 })
      .limit(100);

    res.status(200).json(new ApiResponse(200, leads, 'Scoped leads retrieved successfully'));
  })
);

// 2. Deals (Scoped strictly to participant Buyer, Owner Host, Assigned Agent, or Admin)
router.get(
  '/deals',
  protect,
  asyncHandler(async (req, res) => {
    const role = String(req.user?.role || '').toUpperCase();
    const filter = { status: { $in: ['DEAL_LOCK_PENDING_BUYER', 'DEAL_LOCKED'] } };

    if (role === 'BUYER') {
      filter.buyer = req.user._id;
    } else if (role === 'HOST') {
      filter.host = req.user._id;
    } else if (role === 'AGENT') {
      const propIds = await getScopedPropertyIdsForStaff(req.user);
      filter.property = { $in: propIds };
    } else if (role !== 'ADMIN') {
      throw new ApiError(403, 'Unauthorized role for deals ledger.');
    }

    const deals = await Appointment.find(filter)
      .populate('property', 'title category totalPrice location status')
      .populate('buyer', 'name email phone')
      .populate('host', 'name email phone')
      .sort({ updatedAt: -1 })
      .limit(100);

    res.status(200).json(new ApiResponse(200, deals, 'Scoped deals retrieved successfully'));
  })
);

// 3. Negotiations (Staff Only: HOST, AGENT, ADMIN — strictly scoped)
router.get(
  '/negotiations',
  protect,
  asyncHandler(async (req, res) => {
    const role = String(req.user?.role || '').toUpperCase();
    if (!['HOST', 'AGENT', 'ADMIN'].includes(role)) {
      throw new ApiError(403, 'Access denied: Negotiations are restricted to staff roles.');
    }

    const filter = { status: { $in: ['CONFIRMED', 'DEAL_LOCK_PENDING_BUYER'] } };
    if (role === 'HOST') {
      filter.host = req.user._id;
    } else if (role === 'AGENT') {
      const propIds = await getScopedPropertyIdsForStaff(req.user);
      filter.property = { $in: propIds };
    }

    const negotiations = await Appointment.find(filter)
      .populate('property', 'title category totalPrice location')
      .populate('buyer', 'name email')
      .populate('host', 'name email')
      .sort({ updatedAt: -1 })
      .limit(100);

    res
      .status(200)
      .json(new ApiResponse(200, negotiations, 'Scoped negotiations retrieved successfully'));
  })
);

// 4. Legal Agreements (Scoped strictly to Buyer, Host, or Admin)
router.get(
  '/agreements',
  protect,
  asyncHandler(async (req, res) => {
    const role = String(req.user?.role || '').toUpperCase();
    const filter = { status: 'DEAL_LOCKED' };

    if (role === 'BUYER') {
      filter.buyer = req.user._id;
    } else if (role === 'HOST') {
      filter.host = req.user._id;
    } else if (role !== 'ADMIN') {
      throw new ApiError(403, 'Access denied: Legal agreements are restricted to deal parties.');
    }

    const agreements = await Appointment.find(filter)
      .populate('property', 'title category totalPrice location')
      .populate('buyer', 'name email phone')
      .populate('host', 'name email phone')
      .sort({ updatedAt: -1 })
      .limit(100);

    res.status(200).json(new ApiResponse(200, agreements, 'Legal agreements retrieved'));
  })
);

// 5. Commissions Ledger (ADMIN sees all; HOST/AGENT see only their scoped property commissions; BUYER blocked)
router.get(
  '/commissions',
  protect,
  asyncHandler(async (req, res) => {
    const role = String(req.user?.role || '').toUpperCase();
    if (!['HOST', 'AGENT', 'ADMIN'].includes(role)) {
      throw new ApiError(403, 'Access denied: Commission ledger is restricted to staff roles.');
    }

    const filter = {
      type: { $in: ['DEAL_LOCK_REVENUE', 'HOST_PENALTY_FEE'] },
      status: 'SUCCESS',
    };

    if (role === 'HOST' || role === 'AGENT') {
      const propIds = await getScopedPropertyIdsForStaff(req.user);
      filter.property = { $in: propIds };
    }

    const txns = await Transaction.find(filter)
      .populate('property', 'title totalPrice')
      .populate('user', 'name role')
      .sort({ createdAt: -1 })
      .limit(100);

    res.status(200).json(new ApiResponse(200, txns, 'Scoped commission ledger retrieved'));
  })
);

export default router;