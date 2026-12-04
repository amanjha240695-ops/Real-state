import { User } from '../../models/User.model.js';
import { ApiError } from '../../utils/ApiError.js';

const ALLOWED_SELF_REGISTER_ROLES = ['BUYER', 'HOST'];

export const registerUser = async ({ name, email, phone, password, role }) => {
  const existingUser = await User.findOne({ email: String(email).toLowerCase() });
  if (existingUser) {
    throw new ApiError(409, 'User with this email already exists.');
  }

  const normalizedRole = String(role || 'BUYER').toUpperCase();
  if (!ALLOWED_SELF_REGISTER_ROLES.includes(normalizedRole)) {
    throw new ApiError(
      403,
      'Self-registration is restricted to Buyer or Host roles. Agents require an invite link.'
    );
  }

  // Always start KYC as PENDING so users must complete the dedicated KYC verification flow
  const user = await User.create({
    name,
    email: String(email).toLowerCase(),
    phone,
    password,
    role: normalizedRole,
    kyc: {
      isVerified: false,
      status: 'PENDING',
    },
  });

  const token = user.generateAuthToken();
  const createdUser = await User.findById(user._id);

  return { user: createdUser, token };
};

export const loginUser = async ({ email, password }) => {
  const user = await User.findOne({ email: String(email).toLowerCase() }).select('+password');
  if (!user) {
    throw new ApiError(401, 'Invalid credentials');
  }

  const isPasswordValid = await user.isPasswordCorrect(password);
  if (!isPasswordValid) {
    throw new ApiError(401, 'Invalid credentials');
  }

  const token = user.generateAuthToken();
  const loggedInUser = await User.findById(user._id);

  return { user: loggedInUser, token };
};