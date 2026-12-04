import { User } from '../../models/User.model.js';
import { ApiError } from '../../utils/ApiError.js';

// Predefined realistic addresses mock database
const SAMPLE_MOCK_ADDRESSES = [
  {
    line1: 'Flat 402, Royal Palms Residency',
    locality: 'Sarita Vihar',
    city: 'New Delhi',
    district: 'South East Delhi',
    state: 'Delhi',
    pincode: '110076',
  },
  {
    line1: 'House No. 12/B, Sector 15',
    locality: 'Vasundhara',
    city: 'Ghaziabad',
    district: 'Ghaziabad',
    state: 'Uttar Pradesh',
    pincode: '201012',
  },
  {
    line1: 'Tower 4, Flat 1102, Green Glen',
    locality: 'Bellandur',
    city: 'Bengaluru',
    district: 'Bengaluru Urban',
    state: 'Karnataka',
    pincode: '560103',
  },
  {
    line1: 'Plot 88, Lane 3, Kothrud',
    locality: 'Near Shivaji Statue',
    city: 'Pune',
    district: 'Pune',
    state: 'Maharashtra',
    pincode: '411038',
  },
];

export const verifyAadhaarSmartMock = async (userId, aadhaarNumber) => {
  if (!aadhaarNumber) {
    throw new ApiError(400, 'Aadhaar number is required');
  }

  // Sanitize the Aadhaar number by removing spaces and hyphens
  const sanitizedAadhaar = aadhaarNumber.toString().replace(/[\s-]/g, '');

  // UIDAI Standard Regex: 12 digits, cannot start with 0 or 1
  const aadhaarRegex = /^[2-9]{1}[0-9]{11}$/;
  if (!aadhaarRegex.test(sanitizedAadhaar)) {
    throw new ApiError(400, 'Invalid Aadhaar format. Must be a valid 12-digit number not starting with 0 or 1.');
  }

  const user = await User.findById(userId);
  if (!user) {
    throw new ApiError(404, 'User not found');
  }

  if (user.kyc?.isVerified) {
    throw new ApiError(400, 'User is already KYC verified');
  }

  // 2-Second realistic network verification delay
  await new Promise((resolve) => setTimeout(resolve, 2000));

  // Pick deterministic/consistent address based on aadhaar last digit
  const lastDigit = parseInt(sanitizedAadhaar.slice(-1), 10) || 0;
  const addressTemplate = SAMPLE_MOCK_ADDRESSES[lastDigit % SAMPLE_MOCK_ADDRESSES.length];

  const fullAddress = `${addressTemplate.line1}, ${addressTemplate.locality}, ${addressTemplate.city}, ${addressTemplate.state} - ${addressTemplate.pincode}`;

  // Auto-populate user KYC details
  user.kyc = {
    isVerified: true,
    aadhaarLastFour: sanitizedAadhaar.slice(-4),
    legalName: user.name, // Auto sync with user registered name
    gender: 'M',
    dob: '2000-01-01',
    verifiedAddress: {
      ...addressTemplate,
      fullAddress,
    },
    verifiedAt: new Date(),
  };

  await user.save();

  return {
    isVerified: true,
    legalName: user.kyc.legalName,
    aadhaarMasked: `XXXXXXXX${user.kyc.aadhaarLastFour}`,
    verifiedAddress: user.kyc.verifiedAddress,
    verifiedAt: user.kyc.verifiedAt,
  };
};

export const getKycStatus = async (userId) => {
  const user = await User.findById(userId).select('name email phone role kyc');
  if (!user) {
    throw new ApiError(404, 'User not found');
  }

  return {
    isKycVerified: user.kyc?.isVerified || false,
    kycDetails: user.kyc?.isVerified
      ? {
          legalName: user.kyc.legalName,
          aadhaarMasked: user.kyc.aadhaarLastFour ? `XXXXXXXX${user.kyc.aadhaarLastFour}` : null,
          verifiedAddress: user.kyc.verifiedAddress,
          verifiedAt: user.kyc.verifiedAt,
        }
      : null,
  };
};