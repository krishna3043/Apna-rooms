const mongoose = require('mongoose');

const ROOM_TYPES = [
  'Single Room',
  'RK',
  '1 BHK',
  '2 BHK',
  '3 BHK',
  '4 BHK',
  'PG',
  'Shared Room',
  'Other',
];

const roomSchema = new mongoose.Schema(
  {
    owner: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'RoomOwner',
      required: true,
      index: true,
    },
    // Essential Room Information
    ownerName: {
      type: String,
      required: [true, 'Owner name is required'],
      trim: true,
    },
    contactNumber: {
      type: String,
      required: [true, 'Contact number is required'],
      trim: true,
      match: [/^[6-9]\d{9}$/, 'Please enter a valid 10-digit Indian mobile number'],
    },
    roomLocation: {
      type: String,
      required: [true, 'Room location is required'],
      trim: true,
    },
    city: {
      type: String,
      required: [true, 'City is required'],
      trim: true,
      index: true,
    },
    area: {
      type: String,
      required: [true, 'Area / Locality is required'],
      trim: true,
      index: true,
    },
    address: {
      type: String,
      required: [true, 'Complete address is required'],
      trim: true,
    },
    latitude: {
      type: Number,
      required: [true, 'Map latitude is required'],
      min: -90,
      max: 90,
    },
    longitude: {
      type: Number,
      required: [true, 'Map longitude is required'],
      min: -180,
      max: 180,
    },
    roomType: {
      type: String,
      required: [true, 'Room type is required'],
      enum: ROOM_TYPES,
      index: true,
    },
   
    monthlyRent: {
      type: Number,
      required: [true, 'Monthly rent is required'],
      min: [500, 'Monthly rent must be at least ₹500'],
      index: true,
    },

    // Optional Additional Information
    electricityBill: {
      type: String,
      enum: ['Included in Rent', 'Separate', ''],
      default: 'Included in Rent',
    },
    electricityPricePerUnit: {
      type: Number,
      min: 0,
      default: null,
    },
    independentRoom: {
      type: String,
      enum: ['Yes', 'No', ''],
      default: '',
    },
    attachedBathroom: {
      type: String,
      enum: ['Yes', 'No', ''],
      default: '',
    },
    kitchen: {
      type: String,
      enum: ['Yes', 'No', ''],
      default: '',
    },
    furnishing: {
      type: String,
      enum: ['Furnished', 'Unfurnished', ''],
      default: '',
    },
    facilities: {
      type: [String],
      default: [],
    },
    description: {
      type: String,
      trim: true,
      maxlength: 2000,
      default: '',
    },

    // Media Thumbnail & Availability Status
    thumbnailUrl: {
      type: String,
      default: '',
    },
    status: {
      type: String,
      enum: ['Available', 'Rented'],
      default: 'Available',
      index: true,
    },
  },
  {
    timestamps: true,
    collection: 'roomlistings',
  }
);

roomSchema.index({
  roomLocation: 'text',
  city: 'text',
  area: 'text',
  address: 'text',
  description: 'text',
  roomType: 'text',
});

roomSchema.statics.ROOM_TYPES = ROOM_TYPES;

module.exports = mongoose.model('Room', roomSchema);