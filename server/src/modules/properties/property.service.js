import mongoose from 'mongoose';
import { Property } from '../../models/Property.model.js';
import { User } from '../../models/User.model.js';
import { ApiError } from '../../utils/ApiError.js';
import { PROPERTY_STATUS } from '../../utils/constants.js';

const MAX_ACTIVE_LISTINGS_PER_HOST = 8;
const MAX_PAGE_LIMIT = 100;

const escapeRegex = (str) => String(str).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

export const createProperty = async (hostId, propertyData) => {
  // 1. Host KYC Guard
  const host = await User.findById(hostId);
  if (!host) {
    throw new ApiError(404, 'Host account not found');
  }

  if (!host.kyc?.isVerified) {
    throw new ApiError(
      403,
      'Government ID KYC verification is mandatory before listing a property on the platform.'
    );
  }

  // 2. Max 8 Live/In-Pipeline Properties Cap per Host
  const currentLiveCount = await Property.countDocuments({
    host: hostId,
    status: {
      $in: [
        PROPERTY_STATUS.PENDING_APPROVAL,
        PROPERTY_STATUS.APPROVED,
        PROPERTY_STATUS.ACTIVE,
        PROPERTY_STATUS.UNDER_NEGOTIATION,
        PROPERTY_STATUS.DEAL_LOCKED,
      ],
    },
  });

  if (currentLiveCount >= MAX_ACTIVE_LISTINGS_PER_HOST) {
    throw new ApiError(
      400,
      `Listing limit reached: You can keep a maximum of ${MAX_ACTIVE_LISTINGS_PER_HOST} active properties live at a time. Complete a sale (SOLD) before listing another property.`
    );
  }

  const property = await Property.create({
    ...propertyData,
    host: hostId,
    status: PROPERTY_STATUS.PENDING_APPROVAL,
  });
  return property;
};

export const getProperties = async (queryParams) => {
  const {
    city,
    state,
    category,
    listingType,
    minPrice,
    maxPrice,
    minArea,
    maxArea,
    bedrooms,
    search,
    sortBy = 'createdAt',
    sortOrder = 'desc',
    page = 1,
    limit = 10,
    status = PROPERTY_STATUS.ACTIVE,
  } = queryParams;

  const query = {};

  // Public site never displays SOLD or DELISTED properties
  if (status) {
    query.status = status;
  } else {
    query.status = { $nin: [PROPERTY_STATUS.SOLD, PROPERTY_STATUS.DELISTED] };
  }

  if (city) {
    query['location.city'] = { $regex: new RegExp(`^${escapeRegex(city.trim())}$`, 'i') };
  }

  if (state) {
    query['location.state'] = { $regex: new RegExp(`^${escapeRegex(state.trim())}$`, 'i') };
  }

  if (category) {
    query.category = category;
  }

  if (listingType) {
    query.listingType = listingType;
  }

  if (minPrice || maxPrice) {
    query.totalPrice = {};
    if (minPrice) query.totalPrice.$gte = Number(minPrice);
    if (maxPrice) query.totalPrice.$lte = Number(maxPrice);
  }

  if (minArea || maxArea) {
    query.totalArea = {};
    if (minArea) query.totalArea.$gte = Number(minArea);
    if (maxArea) query.totalArea.$lte = Number(maxArea);
  }

  if (bedrooms) {
    query.bedrooms = Number(bedrooms);
  }

  if (search) {
    const safeSearch = escapeRegex(String(search).trim().slice(0, 80));
    query.$or = [
      { title: { $regex: safeSearch, $options: 'i' } },
      { 'location.locality': { $regex: safeSearch, $options: 'i' } },
      { 'location.city': { $regex: safeSearch, $options: 'i' } },
    ];
  }

  const pageNum = Math.max(1, parseInt(page, 10) || 1);
  const limitNum = Math.min(MAX_PAGE_LIMIT, Math.max(1, parseInt(limit, 10) || 10));
  const skip = (pageNum - 1) * limitNum;

  const allowedSortFields = ['createdAt', 'totalPrice', 'totalArea', 'viewsCount'];
  const safeSortBy = allowedSortFields.includes(sortBy) ? sortBy : 'createdAt';
  const sortCriteria = { [safeSortBy]: sortOrder === 'asc' ? 1 : -1 };

  // Public populate exposes ONLY public host identity (no email/phone leak)
  const [properties, total] = await Promise.all([
    Property.find(query)
      .populate('host', 'name avatar rating totalReviews')
      .sort(sortCriteria)
      .skip(skip)
      .limit(limitNum)
      .lean(),
    Property.countDocuments(query),
  ]);

  return {
    properties,
    pagination: {
      total,
      page: pageNum,
      limit: limitNum,
      totalPages: Math.ceil(total / limitNum),
    },
  };
};

export const getPropertyById = async (id) => {
  if (!mongoose.Types.ObjectId.isValid(id)) {
    throw new ApiError(400, 'Invalid property ID format.');
  }

  const property = await Property.findById(id).populate(
    'host',
    'name avatar rating totalReviews'
  );
  if (!property) {
    throw new ApiError(404, 'Property not found');
  }
  if (property.status === PROPERTY_STATUS.SOLD || property.status === PROPERTY_STATUS.DELISTED) {
    throw new ApiError(410, 'This property has already been sold and removed from active listings.');
  }
  return property;
};

export const updateProperty = async (propertyId, userId, userRole, updateData) => {
  const property = await Property.findById(propertyId);
  if (!property) {
    throw new ApiError(404, 'Property not found');
  }

  if (property.host.toString() !== userId.toString() && userRole !== 'ADMIN') {
    throw new ApiError(403, 'Unauthorized. You do not own this property.');
  }

  Object.assign(property, updateData);
  await property.save();
  return property;
};

export const updatePropertyStatus = async (propertyId, status, rejectionReason, userRole) => {
  const property = await Property.findById(propertyId);
  if (!property) {
    throw new ApiError(404, 'Property not found');
  }

  if (userRole !== 'ADMIN') {
    throw new ApiError(403, 'Only administrators can update property verification status.');
  }

  // Enforce Max 8 ACTIVE listings cap when Admin approves a property
  if (status === PROPERTY_STATUS.ACTIVE || status === PROPERTY_STATUS.APPROVED) {
    const activeCount = await Property.countDocuments({
      host: property.host,
      _id: { $ne: property._id },
      status: {
        $in: [
          PROPERTY_STATUS.ACTIVE,
          PROPERTY_STATUS.APPROVED,
          PROPERTY_STATUS.UNDER_NEGOTIATION,
          PROPERTY_STATUS.DEAL_LOCKED,
        ],
      },
    });
    if (activeCount >= MAX_ACTIVE_LISTINGS_PER_HOST) {
      throw new ApiError(
        400,
        `Host already has ${MAX_ACTIVE_LISTINGS_PER_HOST} active listings. One property must be SOLD before activating another.`
      );
    }
    property.isVerified = true;
  }

  property.status = status;
  if (rejectionReason) {
    property.rejectionReason = rejectionReason;
  }

  await property.save();
  return property;
};

export const settleHostPropertyAccount = async (propertyId, adminUser, note = '') => {
  const prop = await Property.findById(propertyId);
  if (!prop) throw new ApiError(404, 'Property not found');

  if (!['SOLD', 'DEAL_LOCKED'].includes(prop.status)) {
    throw new ApiError(
      400,
      'Host account can only be settled after the property deal is SOLD or DEAL_LOCKED.'
    );
  }

  prop.accountSettlement = {
    isSettled: true,
    settledAt: new Date(),
    settlementNote: note.trim() || 'All escrow, commission, and payout accounts cleared with Host.',
    settledBy: adminUser._id,
  };

  await prop.save();
  return prop.populate('host', 'name email phone');
};

export const archiveDeletedSoldProperty = async (propertyId, adminUser, reason = '') => {
  const prop = await Property.findById(propertyId);
  if (!prop) throw new ApiError(404, 'Property not found');

  if (!prop.accountSettlement?.isSettled) {
    throw new ApiError(
      400,
      'Please settle and clear all accounts with the Host before deleting this property.'
    );
  }

  prop.status = 'DELISTED';
  prop.archivedRecord = {
    isArchived: true,
    archivedAt: new Date(),
    archiveReason: reason.trim() || 'Sold property account settled and archived by Admin.',
    archivedBy: adminUser._id,
  };

  await prop.save();
  return prop.populate('host', 'name email phone');
};