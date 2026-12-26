const jwt = require('jsonwebtoken');
const RoomOwner = require('../models/RoomOwner');
const RoomSeeker = require('../models/RoomSeeker');

const JWT_SECRET = process.env.JWT_SECRET || 'apna_rooms_dev_secret_key';

function extractToken(req) {
  if (req.cookies && req.cookies.apna_token) {
    return req.cookies.apna_token;
  }
  const authHeader = req.headers.authorization;
  if (authHeader && authHeader.startsWith('Bearer ')) {
    return authHeader.split(' ')[1];
  }
  return null;
}

function signToken(payload) {
  return jwt.sign(payload, JWT_SECRET, {
    expiresIn: process.env.JWT_EXPIRES_IN || '7d',
  });
}

function setAuthCookie(res, token) {
  res.cookie('apna_token', token, {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    maxAge: 7 * 24 * 60 * 60 * 1000,
  });
}

async function resolveUser(decoded) {
  if (!decoded || !decoded.id || !decoded.role) return null;
  if (decoded.role === 'owner') {
    const owner = await RoomOwner.findById(decoded.id).lean();
    if (!owner) return null;
    return {
      id: owner._id.toString(),
      fullName: owner.fullName,
      contactNumber: owner.contactNumber,
      email: owner.email,
      role: 'owner',
    };
  }
  if (decoded.role === 'seeker') {
    const seeker = await RoomSeeker.findById(decoded.id).lean();
    if (!seeker) return null;
    return {
      id: seeker._id.toString(),
      fullName: seeker.fullName,
      contactNumber: seeker.contactNumber,
      preferredLocation: seeker.preferredLocation,
      city: seeker.city,
      email: seeker.email,
      role: 'seeker',
    };
  }
  return null;
}

async function optionalAuth(req, res, next) {
  try {
    const token = extractToken(req);
    if (!token) {
      req.user = null;
      return next();
    }
    const decoded = jwt.verify(token, JWT_SECRET);
    req.user = await resolveUser(decoded);
    next();
  } catch (err) {
    req.user = null;
    next();
  }
}

async function requireAuth(req, res, next) {
  try {
    const token = extractToken(req);
    if (!token) {
      return res.status(401).json({ success: false, message: 'Please log in to continue.' });
    }
    const decoded = jwt.verify(token, JWT_SECRET);
    const user = await resolveUser(decoded);
    if (!user) {
      return res.status(401).json({ success: false, message: 'Account not found or session expired.' });
    }
    req.user = user;
    next();
  } catch (err) {
    return res.status(401).json({ success: false, message: 'Invalid or expired session. Please log in again.' });
  }
}

function requireOwner(req, res, next) {
  requireAuth(req, res, () => {
    if (req.user.role !== 'owner') {
      return res.status(403).json({
        success: false,
        message: 'Access denied. Room Owner account required.',
      });
    }
    next();
  });
}

function requireSeeker(req, res, next) {
  requireAuth(req, res, () => {
    if (req.user.role !== 'seeker') {
      return res.status(403).json({
        success: false,
        message: 'Access denied. Room Seeker account required.',
      });
    }
    next();
  });
}

module.exports = {
  signToken,
  setAuthCookie,
  optionalAuth,
  requireAuth,
  requireOwner,
  requireSeeker,
};