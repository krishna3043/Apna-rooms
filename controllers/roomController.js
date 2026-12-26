const fs = require('fs');
const path = require('path');
const mongoose = require('mongoose');
const Room = require('../models/Room');
const Media = require('../models/Media');
const RoomOwner = require('../models/RoomOwner');

const UPLOADS_DIR = path.join(__dirname, '..', 'uploads');

function escapeRegex(value) {
  return String(value).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function removeDiskFile(fileUrl) {
  // Do not delete shared sample files
  if (!fileUrl || fileUrl.includes('/uploads/samples/')) return;
  const filename = path.basename(fileUrl);
  const fullPath = path.join(UPLOADS_DIR, filename);
  if (fs.existsSync(fullPath)) {
    fs.unlink(fullPath, () => {});
  }
}

function parseFacilities(raw) {
  if (!raw) return [];
  if (Array.isArray(raw)) return raw.map((s) => String(s).trim()).filter(Boolean);
  try {
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed)) return parsed.map((s) => String(s).trim()).filter(Boolean);
  } catch (e) {
    // Fallback to comma-separated string
  }
  return String(raw)
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);
}

async function attachMediaToRooms(rooms) {
  if (!rooms.length) return [];
  const roomIds = rooms.map((r) => r._id);
  const mediaDocs = await Media.find({ room: { $in: roomIds } })
    .sort({ isThumbnail: -1, createdAt: 1 })
    .lean();

  const mediaMap = new Map();
  for (const m of mediaDocs) {
    const key = m.room.toString();
    if (!mediaMap.has(key)) mediaMap.set(key, []);
    mediaMap.get(key).push(m);
  }

  return rooms.map((room) => {
    const media = mediaMap.get(room._id.toString()) || [];
    const photos = media.filter((m) => m.mediaType === 'photo');
    const video = media.find((m) => m.mediaType === 'video') || null;
    const thumb = photos.find((p) => p.isThumbnail) || photos[0] || null;
    return {
      ...room,
      thumbnailUrl: room.thumbnailUrl || (thumb ? thumb.url : ''),
      photos,
      video,
    };
  });
}

function sanitizeRoomForPublic(room, includeContact) {
  const safe = { ...room };
  if (!includeContact) {
    delete safe.contactNumber;
    delete safe.ownerEmail;
  }
  return safe;
}

// GET /api/rooms (Public room search & filters — only Available rooms)
exports.getRooms = async (req, res) => {
  try {
    const {
      city,
      area,
      search,
      minRent,
      maxRent,
      roomType,
      electricity,
      independent,
      attachedBathroom,
      furnishing,
      sort,
    } = req.query;

    const filter = { status: 'Available' };
    let hasActiveFilters = false;

    if (city && city.trim()) {
      hasActiveFilters = true;
      filter.city = { $regex: escapeRegex(city.trim()), $options: 'i' };
    }
    if (area && area.trim()) {
      hasActiveFilters = true;
      filter.area = { $regex: escapeRegex(area.trim()), $options: 'i' };
    }
    if (search && search.trim()) {
      hasActiveFilters = true;
      const rx = { $regex: escapeRegex(search.trim()), $options: 'i' };
      filter.$or = [
        { roomLocation: rx },
        { city: rx },
        { area: rx },
        { address: rx },
        { roomType: rx },
        { description: rx },
      ];
    }
    if (minRent || maxRent) {
      hasActiveFilters = true;
      filter.monthlyRent = {};
      if (minRent !== undefined && minRent !== '' && !Number.isNaN(Number(minRent))) {
        filter.monthlyRent.$gte = Number(minRent);
      }
      if (maxRent !== undefined && maxRent !== '' && !Number.isNaN(Number(maxRent))) {
        filter.monthlyRent.$lte = Number(maxRent);
      }
      if (Object.keys(filter.monthlyRent).length === 0) delete filter.monthlyRent;
    }
    if (roomType && roomType.trim()) {
      hasActiveFilters = true;
      filter.roomType = roomType.trim();
    }
    if (electricity && electricity.trim()) {
      hasActiveFilters = true;
      filter.electricityBill = electricity.trim();
    }
    if (independent && independent.trim()) {
      hasActiveFilters = true;
      filter.independentRoom = independent.trim();
    }
    if (attachedBathroom && attachedBathroom.trim()) {
      hasActiveFilters = true;
      filter.attachedBathroom = attachedBathroom.trim();
    }
    if (furnishing && furnishing.trim()) {
      hasActiveFilters = true;
      filter.furnishing = furnishing.trim();
    }

    let sortObj = { createdAt: -1 };
    if (sort === 'price_asc') sortObj = { monthlyRent: 1, createdAt: -1 };
    else if (sort === 'price_desc') sortObj = { monthlyRent: -1, createdAt: -1 };
    else if (sort === 'newest') sortObj = { createdAt: -1 };

    let matchedRooms = await Room.find(filter).sort(sortObj).lean();
    let exactMatch = true;
    let message = '';

    if (matchedRooms.length === 0 && hasActiveFilters) {
      exactMatch = false;
      message = 'No exact matching rooms found. Showing other available rooms.';
      matchedRooms = await Room.find({ status: 'Available' }).sort(sortObj).lean();
    }

    const matchedIds = matchedRooms.map((r) => r._id);
    const allAvailableRaw = await Room.find({ status: 'Available' }).sort({ createdAt: -1 }).lean();

    // Explore more: show rooms not in filtered result, or other featured rooms when showing all
    let exploreRaw = allAvailableRaw.filter(
      (r) => !matchedIds.some((id) => id.toString() === r._id.toString())
    );
    if (exploreRaw.length === 0) {
      exploreRaw = [...allAvailableRaw].slice(0, 6);
    } else {
      exploreRaw = exploreRaw.slice(0, 6);
    }

    const roomsWithMedia = await attachMediaToRooms(matchedRooms);
    const exploreWithMedia = await attachMediaToRooms(exploreRaw);

    const isAuthenticated = Boolean(req.user);

    // Distinct cities and areas for filter suggestions
    const [cities, areas] = await Promise.all([
      Room.distinct('city', { status: 'Available' }),
      Room.distinct('area', { status: 'Available' }),
    ]);

    res.json({
      success: true,
      exactMatch,
      message,
      total: roomsWithMedia.length,
      rooms: roomsWithMedia.map((r) => sanitizeRoomForPublic(r, isAuthenticated)),
      exploreMore: exploreWithMedia.map((r) => sanitizeRoomForPublic(r, isAuthenticated)),
      meta: {
        cities: cities.filter(Boolean).sort(),
        areas: areas.filter(Boolean).sort(),
      },
    });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// GET /api/rooms/owner/my-rooms (Protected: Owner only)
exports.getMyRooms = async (req, res) => {
  try {
    const rooms = await Room.find({ owner: req.user.id }).sort({ createdAt: -1 }).lean();
    const roomsWithMedia = await attachMediaToRooms(rooms);

    const total = rooms.length;
    const available = rooms.filter((r) => r.status === 'Available').length;
    const rented = rooms.filter((r) => r.status === 'Rented').length;

    res.json({
      success: true,
      stats: { total, available, rented },
      rooms: roomsWithMedia,
    });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// GET /api/rooms/:id (Public details; contact info hidden unless authenticated)
exports.getRoomById = async (req, res) => {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ success: false, message: 'Invalid room ID.' });
    }

    const room = await Room.findById(id).lean();
    if (!room) {
      return res.status(404).json({ success: false, message: 'Room listing not found.' });
    }

    const isOwner = req.user && req.user.role === 'owner' && req.user.id === room.owner.toString();
    const isAuthenticated = Boolean(req.user);

    const [enriched] = await attachMediaToRooms([room]);
    let ownerEmail = null;
    if (isAuthenticated) {
      const ownerDoc = await RoomOwner.findById(room.owner).select('email').lean();
      ownerEmail = ownerDoc ? ownerDoc.email : null;
    }

    const payload = sanitizeRoomForPublic({ ...enriched, ownerEmail }, isAuthenticated);
    res.json({
      success: true,
      isAuthenticated,
      isOwner,
      room: payload,
    });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// POST /api/rooms (Protected: Owner only)
exports.createRoom = async (req, res) => {
  try {
    const {
      ownerName,
      contactNumber,
      roomLocation,
      city,
      area,
      address,
      latitude,
      longitude,
      roomType,
      monthlyRent,
      electricityBill,
      electricityPricePerUnit,
      independentRoom,
      attachedBathroom,
      kitchen,
      furnishing,
      facilities,
      description,
      thumbnailIndex,
    } = req.body;

    const room = await Room.create({
      owner: req.user.id,
      ownerName: (ownerName || req.user.fullName).trim(),
      contactNumber: (contactNumber || req.user.contactNumber).trim(),
      roomLocation: roomLocation ? roomLocation.trim() : '',
      city: city ? city.trim() : '',
      area: area ? area.trim() : '',
      address: address ? address.trim() : '',
      latitude: Number(latitude),
      longitude: Number(longitude),
      roomType,
      monthlyRent: Number(monthlyRent),
      electricityBill: electricityBill || 'Included in Rent',
      electricityPricePerUnit:
        electricityBill === 'Separate' && electricityPricePerUnit !== '' && electricityPricePerUnit !== undefined
          ? Number(electricityPricePerUnit)
          : null,
      independentRoom: independentRoom || '',
      attachedBathroom: attachedBathroom || '',
      kitchen: kitchen || '',
      furnishing: furnishing || '',
      facilities: parseFacilities(facilities),
      description: description ? description.trim() : '',
      status: 'Available',
    });

    const photos = (req.files && req.files.photos) || [];
    const videos = (req.files && req.files.video) || [];
    const chosenThumbIdx = Math.max(0, Math.min(Number(thumbnailIndex) || 0, Math.max(0, photos.length - 1)));

    const mediaRecords = [];
    for (let i = 0; i < photos.length; i++) {
      const f = photos[i];
      mediaRecords.push({
        room: room._id,
        owner: req.user.id,
        mediaType: 'photo',
        filename: f.filename,
        originalName: f.originalname,
        url: `/uploads/${f.filename}`,
        mimeType: f.mimetype,
        size: f.size,
        isThumbnail: i === chosenThumbIdx,
      });
    }

    if (videos.length > 0) {
      const v = videos[0];
      mediaRecords.push({
        room: room._id,
        owner: req.user.id,
        mediaType: 'video',
        filename: v.filename,
        originalName: v.originalname,
        url: `/uploads/${v.filename}`,
        mimeType: v.mimetype,
        size: v.size,
        isThumbnail: false,
      });
    }

    if (mediaRecords.length > 0) {
      await Media.insertMany(mediaRecords);
      const thumbRecord = mediaRecords.find((m) => m.mediaType === 'photo' && m.isThumbnail);
      if (thumbRecord) {
        room.thumbnailUrl = thumbRecord.url;
        await room.save();
      }
    }

    const [enriched] = await attachMediaToRooms([room.toObject()]);
    res.status(201).json({
      success: true,
      message: 'Room published successfully! It is now live in search results.',
      room: enriched,
    });
  } catch (err) {
    // Cleanup files if DB save failed
    if (req.files) {
      Object.values(req.files)
        .flat()
        .forEach((f) => fs.unlink(f.path, () => {}));
    }
    const msg =
      err.name === 'ValidationError'
        ? Object.values(err.errors)
            .map((e) => e.message)
            .join('. ')
        : err.message;
    res.status(400).json({ success: false, message: msg });
  }
};

// PUT /api/rooms/:id (Protected: Owner only, owns listing)
exports.updateRoom = async (req, res) => {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ success: false, message: 'Invalid room ID.' });
    }

    const room = await Room.findById(id);
    if (!room) {
      return res.status(404).json({ success: false, message: 'Room not found.' });
    }
    if (room.owner.toString() !== req.user.id) {
      return res.status(403).json({ success: false, message: 'You can only edit your own room listings.' });
    }

    const updatableFields = [
      'ownerName',
      'contactNumber',
      'roomLocation',
      'city',
      'area',
      'address',
      'roomType',
      'electricityBill',
      'independentRoom',
      'attachedBathroom',
      'kitchen',
      'furnishing',
      'description',
      'status',
    ];

    for (const field of updatableFields) {
      if (req.body[field] !== undefined) {
        room[field] = typeof req.body[field] === 'string' ? req.body[field].trim() : req.body[field];
      }
    }

    if (req.body.latitude !== undefined && req.body.latitude !== '') room.latitude = Number(req.body.latitude);
    if (req.body.longitude !== undefined && req.body.longitude !== '') room.longitude = Number(req.body.longitude);
   
    if (req.body.monthlyRent !== undefined && req.body.monthlyRent !== '') room.monthlyRent = Number(req.body.monthlyRent);

    if (room.electricityBill === 'Separate') {
      if (req.body.electricityPricePerUnit !== undefined && req.body.electricityPricePerUnit !== '') {
        room.electricityPricePerUnit = Number(req.body.electricityPricePerUnit);
      }
    } else {
      room.electricityPricePerUnit = null;
    }

    if (req.body.facilities !== undefined) {
      room.facilities = parseFacilities(req.body.facilities);
    }

    // Handle optional newly uploaded photos & video
    const photos = (req.files && req.files.photos) || [];
    const videos = (req.files && req.files.video) || [];

    if (photos.length > 0) {
      const existingPhotoCount = await Media.countDocuments({ room: room._id, mediaType: 'photo' });
      const newPhotos = photos.map((f, idx) => ({
        room: room._id,
        owner: req.user.id,
        mediaType: 'photo',
        filename: f.filename,
        originalName: f.originalname,
        url: `/uploads/${f.filename}`,
        mimeType: f.mimetype,
        size: f.size,
        isThumbnail: existingPhotoCount === 0 && idx === 0,
      }));
      await Media.insertMany(newPhotos);
      if (existingPhotoCount === 0) {
        room.thumbnailUrl = newPhotos[0].url;
      }
    }

    if (videos.length > 0) {
      // Replace existing video
      const oldVideos = await Media.find({ room: room._id, mediaType: 'video' });
      for (const oldV of oldVideos) {
        removeDiskFile(oldV.url);
      }
      await Media.deleteMany({ room: room._id, mediaType: 'video' });

      const v = videos[0];
      await Media.create({
        room: room._id,
        owner: req.user.id,
        mediaType: 'video',
        filename: v.filename,
        originalName: v.originalname,
        url: `/uploads/${v.filename}`,
        mimeType: v.mimetype,
        size: v.size,
        isThumbnail: false,
      });
    }

    await room.save();
    const [enriched] = await attachMediaToRooms([room.toObject()]);

    res.json({
      success: true,
      message: 'Room updated successfully!',
      room: enriched,
    });
  } catch (err) {
    const msg =
      err.name === 'ValidationError'
        ? Object.values(err.errors)
            .map((e) => e.message)
            .join('. ')
        : err.message;
    res.status(400).json({ success: false, message: msg });
  }
};

// PATCH /api/rooms/:id/rent (Quick rent update)
exports.updateRent = async (req, res) => {
  try {
    const { monthlyRent } = req.body;
    const room = await Room.findById(req.params.id);
    if (!room) return res.status(404).json({ success: false, message: 'Room not found.' });
    if (room.owner.toString() !== req.user.id) {
      return res.status(403).json({ success: false, message: 'Unauthorized.' });
    }
    if (!monthlyRent || Number(monthlyRent) < 500) {
      return res.status(400).json({ success: false, message: 'Monthly rent must be at least ₹500.' });
    }
    room.monthlyRent = Number(monthlyRent);
    await room.save();
    res.json({ success: true, message: 'Rent updated successfully!', room });
  } catch (err) {
    res.status(400).json({ success: false, message: err.message });
  }
};

// PATCH /api/rooms/:id/location (Quick location update)
exports.updateLocation = async (req, res) => {
  try {
    const { roomLocation, city, area, address, latitude, longitude } = req.body;
    const room = await Room.findById(req.params.id);
    if (!room) return res.status(404).json({ success: false, message: 'Room not found.' });
    if (room.owner.toString() !== req.user.id) {
      return res.status(403).json({ success: false, message: 'Unauthorized.' });
    }
    if (roomLocation) room.roomLocation = roomLocation.trim();
    if (city) room.city = city.trim();
    if (area) room.area = area.trim();
    if (address) room.address = address.trim();
    if (latitude !== undefined && latitude !== '') room.latitude = Number(latitude);
    if (longitude !== undefined && longitude !== '') room.longitude = Number(longitude);
    await room.save();
    res.json({ success: true, message: 'Location updated successfully!', room });
  } catch (err) {
    res.status(400).json({ success: false, message: err.message });
  }
};

// PATCH /api/rooms/:id/status (Toggle Available / Rented)
exports.updateStatus = async (req, res) => {
  try {
    const { status } = req.body;
    if (!['Available', 'Rented'].includes(status)) {
      return res.status(400).json({ success: false, message: 'Status must be Available or Rented.' });
    }
    const room = await Room.findById(req.params.id);
    if (!room) return res.status(404).json({ success: false, message: 'Room not found.' });
    if (room.owner.toString() !== req.user.id) {
      return res.status(403).json({ success: false, message: 'Unauthorized.' });
    }
    room.status = status;
    await room.save();
    res.json({
      success: true,
      message: `Room marked as ${status}.`,
      room,
    });
  } catch (err) {
    res.status(400).json({ success: false, message: err.message });
  }
};

// DELETE /api/rooms/:id (Owner only)
exports.deleteRoom = async (req, res) => {
  try {
    const room = await Room.findById(req.params.id);
    if (!room) return res.status(404).json({ success: false, message: 'Room not found.' });
    if (room.owner.toString() !== req.user.id) {
      return res.status(403).json({ success: false, message: 'You can only delete your own room listings.' });
    }

    const mediaDocs = await Media.find({ room: room._id });
    for (const m of mediaDocs) {
      removeDiskFile(m.url);
    }
    await Media.deleteMany({ room: room._id });
    await Room.findByIdAndDelete(room._id);

    res.json({ success: true, message: 'Room listing deleted permanently.' });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// DELETE /api/rooms/:id/media/:mediaId
exports.deleteMedia = async (req, res) => {
  try {
    const { id, mediaId } = req.params;
    const room = await Room.findById(id);
    if (!room) return res.status(404).json({ success: false, message: 'Room not found.' });
    if (room.owner.toString() !== req.user.id) {
      return res.status(403).json({ success: false, message: 'Unauthorized.' });
    }

    const media = await Media.findOne({ _id: mediaId, room: id });
    if (!media) return res.status(404).json({ success: false, message: 'Media file not found.' });

    const wasThumbnail = media.isThumbnail;
    removeDiskFile(media.url);
    await Media.findByIdAndDelete(mediaId);

    if (wasThumbnail) {
      const nextPhoto = await Media.findOne({ room: id, mediaType: 'photo' }).sort({ createdAt: 1 });
      if (nextPhoto) {
        nextPhoto.isThumbnail = true;
        await nextPhoto.save();
        room.thumbnailUrl = nextPhoto.url;
      } else {
        room.thumbnailUrl = '';
      }
      await room.save();
    }

    const [enriched] = await attachMediaToRooms([room.toObject()]);
    res.json({ success: true, message: 'Media removed.', room: enriched });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// PATCH /api/rooms/:id/thumbnail/:mediaId
exports.setThumbnail = async (req, res) => {
  try {
    const { id, mediaId } = req.params;
    const room = await Room.findById(id);
    if (!room) return res.status(404).json({ success: false, message: 'Room not found.' });
    if (room.owner.toString() !== req.user.id) {
      return res.status(403).json({ success: false, message: 'Unauthorized.' });
    }

    const target = await Media.findOne({ _id: mediaId, room: id, mediaType: 'photo' });
    if (!target) return res.status(404).json({ success: false, message: 'Photo not found.' });

    await Media.updateMany({ room: id, mediaType: 'photo' }, { $set: { isThumbnail: false } });
    target.isThumbnail = true;
    await target.save();

    room.thumbnailUrl = target.url;
    await room.save();

    const [enriched] = await attachMediaToRooms([room.toObject()]);
    res.json({ success: true, message: 'Main thumbnail updated.', room: enriched });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};