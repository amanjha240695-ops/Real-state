import cloudinary from '../config/cloudinary.js';
import fs from 'fs';
import { ApiError } from '../utils/ApiError.js';

export const uploadToCloudinary = async (localFilePath, folder = 'real-estate/properties') => {
  try {
    if (!localFilePath) {
      throw new Error('Local file path is missing');
    }

    // Direct file path upload (Cloudinary handles streaming internally)
    const result = await cloudinary.uploader.upload(localFilePath, {
      folder,
      resource_type: 'image',
    });

    // Remove the temporary local file after a successful upload
    if (fs.existsSync(localFilePath)) {
      fs.unlinkSync(localFilePath);
    }

    return {
      url: result.secure_url,
      publicId: result.public_id,
    };
  } catch (error) {
    // Clean the temporary file even when the upload fails
    if (fs.existsSync(localFilePath)) {
      fs.unlinkSync(localFilePath);
    }
    const errorMsg = error?.message || error?.error?.message || 'Upload failed';
    throw new ApiError(500, `Cloudinary upload failed: ${errorMsg}`);
  }
};

export const deleteFromCloudinary = async (publicId) => {
  try {
    return await cloudinary.uploader.destroy(publicId);
  } catch (error) {
    throw new ApiError(500, `Cloudinary delete failed: ${error.message}`);
  }
};