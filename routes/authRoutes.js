const express = require('express');
const router = express.Router();
const authController = require('../controllers/authController');
const { optionalAuth } = require('../middleware/auth');

router.post('/owner/register', authController.registerOwner);
router.post('/owner/login', authController.loginOwner);
router.post('/seeker/register', authController.registerSeeker);
router.post('/seeker/login', authController.loginSeeker);
router.post('/logout', authController.logout);
router.get('/me', optionalAuth, authController.getMe);

module.exports = router;