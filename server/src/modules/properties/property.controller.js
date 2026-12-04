import fs from 'fs/promises';
import { asyncHandler } from '../../utils/asyncHandler.js';
import { ApiResponse } from '../../utils/ApiResponse.js';
import { ApiError } from '../../utils/ApiError.js';
import { Property } from '../../models/Property.model.js';
import * as propertyService from './property.service.js';
import * as imageService from '../../services/image.service.js';

const cleanupTempFiles = async (files = []) => {
  await Promise.allSettled(
    files.map((file) => (file?.path ? fs.unlink(file.path) : Promise.resolve()))
  );
};

export const createProperty = asyncHandler(async (req, res) => {
  const property = await propertyService.createProperty(req.user._id, req.body);
  return res
    .status(201)
    .json(
      new ApiResponse(
        201,
        property,
        'Property created successfully and submitted for approval'
      )
    );
});

export const getProperties = asyncHandler(async (req, res) => {
  const result = await propertyService.getProperties(req.query);
  return res
    .status(200)
    .json(new ApiResponse(200, result, 'Properties retrieved successfully'));
});

export const getPropertyById = asyncHandler(async (req, res) => {
  const property = await propertyService.getPropertyById(req.params.id);
  return res
    .status(200)
    .json(new ApiResponse(200, property, 'Property details retrieved'));
});

export const updateProperty = asyncHandler(async (req, res) => {
  const property = await propertyService.updateProperty(
    req.params.id,
    req.user._id,
    req.user.role,
    req.body
  );
  return res
    .status(200)
    .json(new ApiResponse(200, property, 'Property updated successfully'));
});

export const updatePropertyStatus = asyncHandler(async (req, res) => {
  const { status, rejectionReason } = req.body;
  const property = await propertyService.updatePropertyStatus(
    req.params.id,
    status,
    rejectionReason,
    req.user.role
  );
  return res
    .status(200)
    .json(
      new ApiResponse(
        200,
        property,
        'Property status updated successfully'
      )
    );
});

export const uploadPropertyImages = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const uploadedFiles = req.files || [];

  try {
    if (uploadedFiles.length === 0) {
      throw new ApiError(400, 'Please provide at least one image to upload.');
    }

    const property = await Property.findById(id);
    if (!property) {
      throw new ApiError(404, 'Property not found');
    }

    if (
      property.host.toString() !== req.user._id.toString() &&
      req.user.role !== 'ADMIN'
    ) {
      throw new ApiError(403, 'Unauthorized. You do not own this property.');
    }

    const uploadPromises = uploadedFiles.map((file) =>
      imageService.uploadToCloudinary(file.path)
    );

    const uploadResults = await Promise.all(uploadPromises);
    const uploadedUrls = uploadResults.map((result) => result.url);

    if (!property.coverImage && uploadedUrls.length > 0) {
      property.coverImage = uploadedUrls[0];
    }

    property.images.push(...uploadedUrls);
    await property.save();

    return res.status(200).json(
      new ApiResponse(
        200,
        {
          coverImage: property.coverImage,
          images: property.images,
        },
        'Images uploaded to Cloudinary successfully'
      )
    );
  } finally {
    // Always delete local Multer temp files whether upload succeeded or failed
    await cleanupTempFiles(uploadedFiles);
  }
});

export const settleHostAccount = asyncHandler(async (req, res) => {
  const updated = await propertyService.settleHostPropertyAccount(
    req.params.id,
    req.user,
    req.body?.settlementNote
  );
  res.status(200).json(new ApiResponse(200, updated, 'Host account marked as settled'));
});

export const archiveDeletedProperty = asyncHandler(async (req, res) => {
  const archived = await propertyService.archiveDeletedSoldProperty(
    req.params.id,
    req.user,
    req.body?.archiveReason
  );
  res
    .status(200)
    .json(new ApiResponse(200, archived, 'Property deleted and moved to Deleted History'));
});