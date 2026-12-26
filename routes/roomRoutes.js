const express = require('express');
const router = express.Router();
const roomController = require('../controllers/roomController');
const { optionalAuth, requireOwner } = require('../middleware/auth');
const { uploadRoomMedia } = require('../middleware/upload');

// Public search (with optionalAuth so logged-in users see owner contact info)
router.get('/', optionalAuth, roomController.getRooms);

// Owner-protected dashboard list (must be before /:id)
router.get('/owner/my-rooms', requireOwner, roomController.getMyRooms);

// Single room details
router.get('/:id', optionalAuth, roomController.getRoomById);

// Create & manage listings (Owner only)
router.post('/', requireOwner, uploadRoomMedia, roomController.createRoom);
router.put('/:id', requireOwner, uploadRoomMedia, roomController.updateRoom);
router.patch('/:id/rent', requireOwner, roomController.updateRent);
router.patch('/:id/location', requireOwner, roomController.updateLocation);
router.patch('/:id/status', requireOwner, roomController.updateStatus);
router.delete('/:id', requireOwner, roomController.deleteRoom);

// Manage room media (Owner only)
router.delete('/:id/media/:mediaId', requireOwner, roomController.deleteMedia);
router.patch('/:id/thumbnail/:mediaId', requireOwner, roomController.setThumbnail);

module.exports = router;