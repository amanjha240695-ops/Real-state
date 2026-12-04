import { z } from 'zod';
import { PROPERTY_CATEGORIES, LISTING_TYPES, PROPERTY_STATUS } from '../../utils/constants.js';

export const createPropertySchema = z.object({
  body: z.object({
    title: z.string().min(5, 'Title must be at least 5 characters'),
    description: z.string().min(10, 'Description must be at least 10 characters'),
    category: z.enum(Object.values(PROPERTY_CATEGORIES)),
    listingType: z.enum(Object.values(LISTING_TYPES)).optional(),
    totalPrice: z.number().positive('Total price must be positive'),
    totalArea: z.number().positive('Total area must be positive'),
    areaUnit: z.string().optional(),
    bedrooms: z.number().min(0).optional(),
    bathrooms: z.number().min(0).optional(),
    balconies: z.number().min(0).optional(),
    furnishingStatus: z.enum(['Unfurnished', 'Semi-Furnished', 'Furnished']).optional(),
    parkingAvailability: z.boolean().optional(),
    propertyAge: z.number().min(0).optional(),
    floor: z.string().optional(),
    amenities: z.array(z.string()).optional(),
    location: z.object({
      streetAddress: z.string().min(1, 'Street address is required'),
      locality: z.string().min(1, 'Locality is required'),
      city: z.string().min(1, 'City is required'),
      state: z.string().min(1, 'State is required'),
      pincode: z.string().min(4, 'PIN code is required'),
      country: z.string().optional(),
      coordinates: z
        .object({
          latitude: z.number().nullable().optional(),
          longitude: z.number().nullable().optional(),
        })
        .optional(),
    }),
    coverImage: z.string().optional(),
    images: z.array(z.string()).optional(),
  }),
});

export const updatePropertyStatusSchema = z.object({
  body: z.object({
    status: z.enum(Object.values(PROPERTY_STATUS)),
    rejectionReason: z.string().optional(),
  }),
});