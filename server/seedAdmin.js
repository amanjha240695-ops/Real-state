import dotenv from 'dotenv';
import mongoose from 'mongoose';
import { User } from './src/models/User.model.js'; // If the models folder is directly inside server, use './models/User.model.js'

dotenv.config();

const createAdmin = async () => {
  try {
    const dbUri = process.env.MONGO_URI || process.env.MONGODB_URI;
    await mongoose.connect(dbUri);

    const email = 'admin@realestate.com';
    const password = 'Admin@1234';

    const existing = await User.findOne({ email });
    if (existing) {
      existing.role = 'ADMIN';
      existing.password = password;
      existing.isVerified = true;
      existing.set('kyc.isVerified', true);
      existing.set('kyc.verifiedAt', new Date());
      await existing.save();
    } else {
      await User.create({
        name: 'Platform Admin',
        email,
        phone: '9999999999',
        password,
        role: 'ADMIN',
        isVerified: true,
        kyc: {
          isVerified: true,
          verifiedAt: new Date(),
        },
      });
    }

    console.log('SUCCESS! Login with: admin@realestate.com / Admin@1234');
    process.exit(0);
  } catch (err) {
    console.error('Error:', err.message);
    process.exit(1);
  }
};

createAdmin();