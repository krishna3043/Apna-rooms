require('dotenv').config();
const mongoose = require('mongoose');
const RoomOwner = require('../models/RoomOwner');
const RoomSeeker = require('../models/RoomSeeker');
const Room = require('../models/Room');
const Media = require('../models/Media');

async function seed() {
  const uri = process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/apna_rooms';
  await mongoose.connect(uri);
  console.log('Connected to MongoDB for seeding...');

  // Clear existing collections
  await Promise.all([
    RoomOwner.deleteMany({}),
    RoomSeeker.deleteMany({}),
    Room.deleteMany({}),
    Media.deleteMany({}),
  ]);

  // Create sample Room Owners
  const owner1 = await RoomOwner.create({
    fullName: 'Rajesh Sharma',
    contactNumber: '9876543210',
    email: 'rajesh@apnarooms.in',
    password: 'password123',
  });

  const owner2 = await RoomOwner.create({
    fullName: 'Priya Verma',
    contactNumber: '9811223344',
    email: 'priya@apnarooms.in',
    password: 'password123',
  });

  // Create sample Room Seeker
  await RoomSeeker.create({
    fullName: 'Aman Gupta',
    contactNumber: '9123456789',
    preferredLocation: 'Koramangala',
    city: 'Bengaluru',
    email: 'aman@apnarooms.in',
    password: 'password123',
  });

  const sampleRooms = [
    {
      owner: owner1._id,
      ownerName: owner1.fullName,
      contactNumber: owner1.contactNumber,
      roomLocation: 'Near Metro Gate 2, Sector 62',
      city: 'Noida',
      area: 'Sector 62',
      address: 'B-42, Block C, Sector 62, Noida, Uttar Pradesh 201309',
      latitude: 28.6279,
      longitude: 77.3649,
      roomType: '1 BHK',
  
      monthlyRent: 13500,
      electricityBill: 'Separate',
      electricityPricePerUnit: 8,
      independentRoom: 'Yes',
      attachedBathroom: 'Yes',
      kitchen: 'Yes',
      furnishing: 'Furnished',
      facilities: ['Wi-Fi', 'AC', 'Parking', 'Water Supply 24x7', 'Power Backup', 'Balcony'],
      description: 'Bright, newly painted furnished 1 BHK just 3 minutes walk from Sector 62 metro station. Ideal for working professionals or small families.',
      photos: ['/uploads/samples/1bhk-living.jpg', '/uploads/samples/modular-kitchen.jpg', '/uploads/samples/attached-bath.jpg'],
      status: 'Available',
    },
    {
      owner: owner1._id,
      ownerName: owner1.fullName,
      contactNumber: owner1.contactNumber,
      roomLocation: 'Laxmi Nagar Main Market',
      city: 'Delhi',
      area: 'Laxmi Nagar',
      address: 'H-18, Second Floor, Vikas Marg, Laxmi Nagar, New Delhi 110092',
      latitude: 28.6304,
      longitude: 77.2773,
      roomType: 'Single Room',
      
      monthlyRent: 6500,
      electricityBill: 'Included in Rent',
      electricityPricePerUnit: null,
      independentRoom: 'Yes',
      attachedBathroom: 'Yes',
      kitchen: 'No',
      furnishing: 'Furnished',
      facilities: ['Wi-Fi', 'RO Water', 'Study Table', 'Almirah'],
      description: 'Clean independent single room ideal for students and competitive exam aspirants. Quiet street with all daily essentials nearby.',
      photos: ['/uploads/samples/single-room.jpg', '/uploads/samples/attached-bath.jpg'],
      status: 'Available',
    },
    {
      owner: owner2._id,
      ownerName: owner2.fullName,
      contactNumber: owner2.contactNumber,
      roomLocation: 'Koramangala 4th Block',
      city: 'Bengaluru',
      area: 'Koramangala',
      address: '14th Cross, 4th Block, Koramangala, Bengaluru, Karnataka 560034',
      latitude: 12.9352,
      longitude: 77.6245,
      roomType: 'RK',
      
      monthlyRent: 12000,
      electricityBill: 'Separate',
      electricityPricePerUnit: 7,
      independentRoom: 'Yes',
      attachedBathroom: 'Yes',
      kitchen: 'Yes',
      furnishing: 'Furnished',
      facilities: ['Wi-Fi', 'Geyser', 'Power Backup', 'CCTV Security', 'Two-Wheeler Parking'],
      description: 'Cozy furnished studio RK in prime Koramangala location close to cafes, tech parks, and bus stops.',
      photos: ['/uploads/samples/1rk-studio.jpg', '/uploads/samples/attached-bath.jpg'],
      status: 'Available',
    },
    {
      owner: owner2._id,
      ownerName: owner2.fullName,
      contactNumber: owner2.contactNumber,
      roomLocation: 'Hinjewadi Phase 1 IT Park',
      city: 'Pune',
      area: 'Hinjewadi',
      address: 'Flat 304, Blue Ridge Lane, Hinjewadi Phase 1, Pune, Maharashtra 411057',
      latitude: 18.5913,
      longitude: 73.7389,
      roomType: '2 BHK',
      
      monthlyRent: 22000,
      electricityBill: 'Separate',
      electricityPricePerUnit: 9,
      independentRoom: 'Yes',
      attachedBathroom: 'Yes',
      kitchen: 'Yes',
      furnishing: 'Furnished',
      facilities: ['Lift', 'Parking', 'Security Guard', 'Balcony', 'Modular Kitchen', 'Gym'],
      description: 'Spacious family-friendly 2 BHK in a gated society near IT companies with cross ventilation and dedicated covered parking.',
      photos: ['/uploads/samples/2bhk-living.jpg', '/uploads/samples/modular-kitchen.jpg'],
      status: 'Available',
    },
    {
      owner: owner1._id,
      ownerName: owner1.fullName,
      contactNumber: owner1.contactNumber,
      roomLocation: 'Near Malviya Nagar Metro',
      city: 'Jaipur',
      area: 'Malviya Nagar',
      address: 'Plot 77, Sector 9, Malviya Nagar, Jaipur, Rajasthan 302017',
      latitude: 26.8549,
      longitude: 75.8056,
      roomType: 'PG',
      
      monthlyRent: 5800,
      electricityBill: 'Included in Rent',
      electricityPricePerUnit: null,
      independentRoom: 'No',
      attachedBathroom: 'Yes',
      kitchen: 'No',
      furnishing: 'Furnished',
      facilities: ['Wi-Fi', 'RO Water', 'CCTV Security', 'Laundry', 'Home-cooked Food Option'],
      description: 'Safe and hygienic PG accommodation for students and professionals with high-speed Wi-Fi and power backup.',
      photos: ['/uploads/samples/single-room.jpg', '/uploads/samples/studio-luxury.jpg'],
      status: 'Available',
    },
    {
      owner: owner2._id,
      ownerName: owner2.fullName,
      contactNumber: owner2.contactNumber,
      roomLocation: 'Andheri West Link Road',
      city: 'Mumbai',
      area: 'Andheri West',
      address: 'Wing A, 502, Shastri Nagar, Andheri West, Mumbai, Maharashtra 400053',
      latitude: 19.1363,
      longitude: 72.8277,
      roomType: '3 BHK',
    
      monthlyRent: 48000,
      electricityBill: 'Separate',
      electricityPricePerUnit: 11,
      independentRoom: 'Yes',
      attachedBathroom: 'Yes',
      kitchen: 'Yes',
      furnishing: 'Furnished',
      facilities: ['AC', 'Lift', 'Parking', 'CCTV Security', 'Balcony', 'Modular Kitchen'],
      description: 'Premium sunlit 3 BHK overlooking green park near metro station. Great for families or senior corporate executives.',
      photos: ['/uploads/samples/studio-luxury.jpg', '/uploads/samples/2bhk-living.jpg', '/uploads/samples/modular-kitchen.jpg'],
      status: 'Available',
    },
    {
      owner: owner1._id,
      ownerName: owner1.fullName,
      contactNumber: owner1.contactNumber,
      roomLocation: 'Madhapur Near Cyber Towers',
      city: 'Hyderabad',
      area: 'Madhapur',
      address: 'Road No 36, Kavuri Hills, Madhapur, Hyderabad, Telangana 500081',
      latitude: 17.4483,
      longitude: 78.3915,
      roomType: 'Shared Room',
      
      monthlyRent: 5200,
      electricityBill: 'Included in Rent',
      electricityPricePerUnit: null,
      independentRoom: 'No',
      attachedBathroom: 'Yes',
      kitchen: 'Yes',
      furnishing: 'Unfurnished',
      facilities: ['RO Water', 'Water Supply 24x7', 'Two-Wheeler Parking'],
      description: 'Affordable shared room close to HITEC City with common kitchen access and friendly flatmates.',
      photos: ['/uploads/samples/1rk-studio.jpg', '/uploads/samples/single-room.jpg'],
      status: 'Available',
    },
    {
      owner: owner2._id,
      ownerName: owner2.fullName,
      contactNumber: owner2.contactNumber,
      roomLocation: 'Indiranagar 100 Feet Road',
      city: 'Bengaluru',
      area: 'Indiranagar',
      address: 'No. 88, 12th Main, Indiranagar, Bengaluru, Karnataka 560038',
      latitude: 12.9719,
      longitude: 77.6412,
      roomType: '1 BHK',
      
      monthlyRent: 19500,
      electricityBill: 'Separate',
      electricityPricePerUnit: 8,
      independentRoom: 'Yes',
      attachedBathroom: 'Yes',
      kitchen: 'Yes',
      furnishing: 'Furnished',
      facilities: ['AC', 'Wi-Fi', 'Balcony', 'Power Backup'],
      description: 'Already rented sample room to verify that rented rooms are excluded from public search results.',
      photos: ['/uploads/samples/1bhk-living.jpg'],
      status: 'Rented',
    },
  ];

  for (const data of sampleRooms) {
    const { photos, ...roomFields } = data;
    const room = await Room.create({
      ...roomFields,
      thumbnailUrl: photos[0] || '',
    });

    const mediaDocs = photos.map((url, idx) => ({
      room: room._id,
      owner: room.owner,
      mediaType: 'photo',
      filename: url.split('/').pop(),
      originalName: url.split('/').pop(),
      url,
      mimeType: 'image/jpeg',
      size: 0,
      isThumbnail: idx === 0,
    }));

    await Media.insertMany(mediaDocs);
  }

  console.log('Seed completed successfully!');
  console.log('Demo Owner 1: rajesh@apnarooms.in / password123');
  console.log('Demo Owner 2: priya@apnarooms.in / password123');
  console.log('Demo Seeker : aman@apnarooms.in / password123');
  await mongoose.disconnect();
}

seed().catch((err) => {
  console.error('Seed error:', err);
  process.exit(1);
});