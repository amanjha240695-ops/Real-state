import dotenv from 'dotenv';
import mongoose from 'mongoose';
import { Property } from './models/Property.model.js';
import { User } from './models/User.model.js';
import { PROPERTY_CATEGORIES, LISTING_TYPES, PROPERTY_STATUS } from './utils/constants.js';

dotenv.config();

const MONGO_URI =
  process.env.MONGODB_URI ||
  process.env.MONGO_URI ||
  process.env.DATABASE_URL ||
  'mongodb://127.0.0.1:27017/realestate';

const SAMPLE_PROPERTIES = [
  {
    title: '3 BHK Luxury Builder Floor with Terrace Garden in South Extension',
    description:
      'Spacious east-facing 3 BHK luxury builder floor featuring Italian marble flooring, modular kitchen, dedicated lift, and 2 covered car parkings. 5 minutes walk from South Extension Metro Station.',
    category: PROPERTY_CATEGORIES.APARTMENT || 'Apartment',
    listingType: LISTING_TYPES.SELL || 'SELL',
    totalPrice: 14500000,
    totalArea: 1850,
    areaUnit: 'sq.ft',
    bedrooms: 3,
    bathrooms: 3,
    balconies: 2,
    furnishingStatus: 'Semi-Furnished',
    parkingAvailability: true,
    propertyAge: 1,
    floor: '3rd of 4 Floors',
    amenities: ['24x7 Security', 'Power Backup', 'Lift / Elevator', 'Covered Parking', 'Modular Kitchen', 'Vastu Compliant'],
    location: {
      streetAddress: 'B-42, South Extension Part II',
      locality: 'South Extension',
      city: 'New Delhi',
      state: 'Delhi',
      pincode: '110049',
      country: 'India',
    },
    coverImage: 'https://images.unsplash.com/photo-1600596542815-ffad4c1539a9?auto=format&fit=crop&w=900&q=80',
    images: [
      'https://images.unsplash.com/photo-1600596542815-ffad4c1539a9?auto=format&fit=crop&w=900&q=80',
      'https://images.unsplash.com/photo-1600607687939-ce8a6c25118c?auto=format&fit=crop&w=900&q=80',
    ],
  },
  {
    title: '4 BHK Independent Duplex Villa with Private Lawn in Sector 50',
    description:
      'Gated community independent villa with landscaped front lawn, double-height living room, servant quarter, and solar power backup. Clear freehold registry papers.',
    category: PROPERTY_CATEGORIES.VILLA || 'Villa',
    listingType: LISTING_TYPES.SELL || 'SELL',
    totalPrice: 28500000,
    totalArea: 3200,
    areaUnit: 'sq.ft',
    bedrooms: 4,
    bathrooms: 5,
    balconies: 3,
    furnishingStatus: 'Furnished',
    parkingAvailability: true,
    propertyAge: 2,
    floor: 'Ground + 1',
    amenities: ['24x7 Security', 'Power Backup', 'Clubhouse', 'Gymnasium', 'Swimming Pool', 'Park / Garden'],
    location: {
      streetAddress: 'Villa 18, Nirvana Courtyard',
      locality: 'Sector 50',
      city: 'Gurugram',
      state: 'Haryana',
      pincode: '122018',
      country: 'India',
    },
    coverImage: 'https://images.unsplash.com/photo-1613977257363-707ba9348227?auto=format&fit=crop&w=900&q=80',
    images: [
      'https://images.unsplash.com/photo-1613977257363-707ba9348227?auto=format&fit=crop&w=900&q=80',
      'https://images.unsplash.com/photo-1600585154340-be6161a56a0c?auto=format&fit=crop&w=900&q=80',
    ],
  },
  {
    title: 'Prime Ground-Floor Commercial Retail Showroom in Sector 62',
    description:
      'High-visibility corner commercial retail showroom facing 60-meter main road. Ideal for bank branch, flagship retail brand, or corporate clinic with ample visitor parking.',
    category: PROPERTY_CATEGORIES.COMMERCIAL || 'Commercial Property',
    listingType: LISTING_TYPES.SELL || 'SELL',
    totalPrice: 19500000,
    totalArea: 1600,
    areaUnit: 'sq.ft',
    bedrooms: 0,
    bathrooms: 2,
    balconies: 0,
    furnishingStatus: 'Semi-Furnished',
    parkingAvailability: true,
    propertyAge: 0,
    floor: 'Ground Floor',
    amenities: ['24x7 Security', 'Power Backup', 'Lift / Elevator', 'Covered Parking'],
    location: {
      streetAddress: 'Shop G-04, Tech Square Plaza',
      locality: 'Sector 62',
      city: 'Noida',
      state: 'Uttar Pradesh',
      pincode: '201309',
      country: 'India',
    },
    coverImage: 'https://images.unsplash.com/photo-1497366216548-37526070297c?auto=format&fit=crop&w=900&q=80',
    images: [
      'https://images.unsplash.com/photo-1497366216548-37526070297c?auto=format&fit=crop&w=900&q=80',
      'https://images.unsplash.com/photo-1497366811353-6870744d04b2?auto=format&fit=crop&w=900&q=80',
    ],
  },
  {
    title: '2 BHK Smart Apartment Overlooking Central Park in Dwarka Sector 12',
    description:
      'Well-ventilated 2 BHK DDA-approved society flat with 24x7 water supply, piped gas connection, and park view balcony. Immediate possession available.',
    category: PROPERTY_CATEGORIES.APARTMENT || 'Apartment',
    listingType: LISTING_TYPES.SELL || 'SELL',
    totalPrice: 7800000,
    totalArea: 1150,
    areaUnit: 'sq.ft',
    bedrooms: 2,
    bathrooms: 2,
    balconies: 2,
    furnishingStatus: 'Semi-Furnished',
    parkingAvailability: true,
    propertyAge: 4,
    floor: '5th of 10 Floors',
    amenities: ['24x7 Security', 'Power Backup', 'Lift / Elevator', 'Park / Garden', 'Vastu Compliant'],
    location: {
      streetAddress: 'Flat 504, Ashirwad Apartments',
      locality: 'Dwarka Sector 12',
      city: 'New Delhi',
      state: 'Delhi',
      pincode: '110078',
      country: 'India',
    },
    coverImage: 'https://images.unsplash.com/photo-1545324418-cc1a3fa10c00?auto=format&fit=crop&w=900&q=80',
    images: [
      'https://images.unsplash.com/photo-1545324418-cc1a3fa10c00?auto=format&fit=crop&w=900&q=80',
    ],
  },
  {
    title: 'Corner Residential Freehold Plot near Yamuna Expressway',
    description:
      'Authority-approved residential plot in a rapidly developing township with wide 40-ft internal roads, street lighting, and gated boundary wall.',
    category: PROPERTY_CATEGORIES.PLOT || 'Residential Plot',
    listingType: LISTING_TYPES.SELL || 'SELL',
    totalPrice: 5400000,
    totalArea: 1800,
    areaUnit: 'sq.ft',
    bedrooms: 0,
    bathrooms: 0,
    balconies: 0,
    furnishingStatus: 'Unfurnished',
    parkingAvailability: true,
    propertyAge: 0,
    floor: 'Ground',
    amenities: ['24x7 Security', 'Park / Garden', 'Vastu Compliant'],
    location: {
      streetAddress: 'Plot 112, Green Valley Enclave',
      locality: 'Sector 22D',
      city: 'Greater Noida',
      state: 'Uttar Pradesh',
      pincode: '203201',
      country: 'India',
    },
    coverImage: 'https://images.unsplash.com/photo-1500382017468-9049fed747ef?auto=format&fit=crop&w=900&q=80',
    images: [
      'https://images.unsplash.com/photo-1500382017468-9049fed747ef?auto=format&fit=crop&w=900&q=80',
    ],
  },
  {
    title: '3 BHK Fully Furnished Corporate Flat for Rent in Indiranagar',
    description:
      'Move-in ready 3 BHK apartment with premium teakwood furniture, split ACs in all rooms, high-speed fiber setup, and covered stilt parking.',
    category: PROPERTY_CATEGORIES.APARTMENT || 'Apartment',
    listingType: LISTING_TYPES.RENT || 'RENT',
    totalPrice: 65000,
    totalArea: 1650,
    areaUnit: 'sq.ft',
    bedrooms: 3,
    bathrooms: 3,
    balconies: 2,
    furnishingStatus: 'Furnished',
    parkingAvailability: true,
    propertyAge: 2,
    floor: '2nd of 5 Floors',
    amenities: ['24x7 Security', 'Power Backup', 'Lift / Elevator', 'Covered Parking', 'Modular Kitchen'],
    location: {
      streetAddress: '14th Main, HAL 2nd Stage',
      locality: 'Indiranagar',
      city: 'Bengaluru',
      state: 'Karnataka',
      pincode: '560038',
      country: 'India',
    },
    coverImage: 'https://images.unsplash.com/photo-1522708323590-d24dbb6b0267?auto=format&fit=crop&w=900&q=80',
    images: [
      'https://images.unsplash.com/photo-1522708323590-d24dbb6b0267?auto=format&fit=crop&w=900&q=80',
    ],
  },
  {
    title: 'Independent 2-Storey Family House in Boring Road',
    description:
      'Well-maintained independent house with 4 spacious bedrooms, wide front veranda, borewell + municipal water, and clear ancestral title.',
    category: PROPERTY_CATEGORIES.INDEPENDENT_HOUSE || 'Independent House',
    listingType: LISTING_TYPES.SELL || 'SELL',
    totalPrice: 12500000,
    totalArea: 2400,
    areaUnit: 'sq.ft',
    bedrooms: 4,
    bathrooms: 3,
    balconies: 2,
    furnishingStatus: 'Semi-Furnished',
    parkingAvailability: true,
    propertyAge: 5,
    floor: 'Ground + 1',
    amenities: ['Power Backup', 'Covered Parking', 'Vastu Compliant', 'Modular Kitchen'],
    location: {
      streetAddress: 'House 29, Anandpuri',
      locality: 'Boring Road',
      city: 'Patna',
      state: 'Bihar',
      pincode: '800001',
      country: 'India',
    },
    coverImage: 'https://images.unsplash.com/photo-1580587771525-78b9dba3b914?auto=format&fit=crop&w=900&q=80',
    images: [
      'https://images.unsplash.com/photo-1580587771525-78b9dba3b914?auto=format&fit=crop&w=900&q=80',
    ],
  },
  {
    title: '18-Room Operational Boutique Business Hotel near Aerocity',
    description:
      'Turnkey 18-room boutique hotel with reception lobby, rooftop dining lounge, commercial kitchen, and high year-round corporate occupancy.',
    category: PROPERTY_CATEGORIES.HOTEL || 'Hotel',
    listingType: LISTING_TYPES.SELL || 'SELL',
    totalPrice: 46000000,
    totalArea: 5400,
    areaUnit: 'sq.ft',
    bedrooms: 18,
    bathrooms: 20,
    balconies: 6,
    furnishingStatus: 'Furnished',
    parkingAvailability: true,
    propertyAge: 3,
    floor: 'G + 3 Floors',
    amenities: ['24x7 Security', 'Power Backup', 'Lift / Elevator', 'Covered Parking'],
    location: {
      streetAddress: 'Plot 88, Mahipalpur Extension',
      locality: 'Aerocity Zone',
      city: 'New Delhi',
      state: 'Delhi',
      pincode: '110037',
      country: 'India',
    },
    coverImage: 'https://images.unsplash.com/photo-1566073771259-6a8506099945?auto=format&fit=crop&w=900&q=80',
    images: [
      'https://images.unsplash.com/photo-1566073771259-6a8506099945?auto=format&fit=crop&w=900&q=80',
    ],
  },
  {
    title: 'Executive Guest House & Serviced Suites in Banjara Hills',
    description:
      '10-suite executive guest house situated in a quiet diplomatic enclave with conference room, dining hall, and 100% DG backup.',
    category: PROPERTY_CATEGORIES.GUEST_HOUSE || 'Guest House',
    listingType: LISTING_TYPES.SELL || 'SELL',
    totalPrice: 34000000,
    totalArea: 4100,
    areaUnit: 'sq.ft',
    bedrooms: 10,
    bathrooms: 11,
    balconies: 4,
    furnishingStatus: 'Furnished',
    parkingAvailability: true,
    propertyAge: 2,
    floor: 'G + 2 Floors',
    amenities: ['24x7 Security', 'Power Backup', 'Covered Parking', 'Park / Garden'],
    location: {
      streetAddress: 'Road No. 12, Banjara Hills',
      locality: 'Banjara Hills',
      city: 'Hyderabad',
      state: 'Telangana',
      pincode: '500034',
      country: 'India',
    },
    coverImage: 'https://images.unsplash.com/photo-1582719478250-c89cae4dc85b?auto=format&fit=crop&w=900&q=80',
    images: [
      'https://images.unsplash.com/photo-1582719478250-c89cae4dc85b?auto=format&fit=crop&w=900&q=80',
    ],
  },
  {
    title: 'Cozy 1 BHK Studio Room for Working Professionals in Koramangala',
    description:
      'Bright, newly painted 1 BHK studio apartment with attached bath, modular kitchenette, and high-speed Wi-Fi readiness near 4th Block.',
    category: PROPERTY_CATEGORIES.ROOM || 'Room',
    listingType: LISTING_TYPES.RENT || 'RENT',
    totalPrice: 24000,
    totalArea: 620,
    areaUnit: 'sq.ft',
    bedrooms: 1,
    bathrooms: 1,
    balconies: 1,
    furnishingStatus: 'Furnished',
    parkingAvailability: false,
    propertyAge: 1,
    floor: '2nd Floor',
    amenities: ['24x7 Security', 'Power Backup', 'Modular Kitchen'],
    location: {
      streetAddress: '7th Cross, 4th Block',
      locality: 'Koramangala',
      city: 'Bengaluru',
      state: 'Karnataka',
      pincode: '560034',
      country: 'India',
    },
    coverImage: 'https://images.unsplash.com/photo-1502672260266-1c1ef2d93688?auto=format&fit=crop&w=900&q=80',
    images: [
      'https://images.unsplash.com/photo-1502672260266-1c1ef2d93688?auto=format&fit=crop&w=900&q=80',
    ],
  },
];

async function seedProperties() {
  try {
    console.log('Connecting to MongoDB...');
    await mongoose.connect(MONGO_URI);

    // Find existing verified Hosts (or fallback to any Host / Admin user)
    let hosts = await User.find({ role: 'HOST' }).sort({ createdAt: 1 });
    if (hosts.length === 0) {
      hosts = await User.find({ role: 'ADMIN' }).limit(1);
    }

    if (hosts.length === 0) {
      console.error('No HOST or ADMIN user found in database. Please register a Host first.');
      process.exit(1);
    }

    // Ensure at least 2 hosts exist so 10 properties stay cleanly within the 8-per-host limit
    let secondaryHost = hosts[1];
    if (!secondaryHost) {
      secondaryHost = await User.findOneAndUpdate(
        { email: 'partner.host@vrshoot.in' },
        {
          $setOnInsert: {
            name: 'Rajesh Sharma (Verified Partner Host)',
            email: 'partner.host@vrshoot.in',
            password: 'SeededHost@2026!',
            phone: '9811223344',
            role: 'HOST',
            isVerified: true,
            kyc: { isVerified: true, verifiedAt: new Date() },
          },
        },
        { upsert: true, new: true }
      );
      hosts.push(secondaryHost);
    }

    const docsToInsert = SAMPLE_PROPERTIES.map((item, idx) => {
      // First 6 go to your primary Host, remaining 4 go to the second Host
      const assignedHost = idx < 6 ? hosts[0] : hosts[1 % hosts.length];
      return {
        ...item,
        host: assignedHost._id,
        status: PROPERTY_STATUS.ACTIVE || 'ACTIVE',
        isVerified: true,
      };
    });

    const created = await Property.insertMany(docsToInsert);
    console.log(`Successfully inserted ${created.length} verified ACTIVE properties into MongoDB!`);
    process.exit(0);
  } catch (err) {
    console.error('Error seeding properties:', err.message);
    process.exit(1);
  }
}

seedProperties();