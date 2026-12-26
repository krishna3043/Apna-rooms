const mongoose = require('mongoose');

const mediaSchema = new mongoose.Schema(
  {
    room: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Room',
      required: true,
      index: true,
    },
    owner: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'RoomOwner',
      required: true,
      index: true,
    },
    mediaType: {
      type: String,
      enum: ['photo', 'video'],
      required: true,
    },
    filename: {
      type: String,
      required: true,
    },
    originalName: {
      type: String,
      default: '',
    },
    url: {
      type: String,
      required: true,
    },
    mimeType: {
      type: String,
      required: true,
    },
    size: {
      type: Number,
      default: 0,
    },
    isThumbnail: {
      type: Boolean,
      default: false,
    },
  },
  {
    timestamps: true,
    collection: 'media',
  }
);

module.exports = mongoose.model('Media', mediaSchema);