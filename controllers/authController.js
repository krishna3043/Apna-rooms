const RoomOwner = require('../models/RoomOwner');
const RoomSeeker = require('../models/RoomSeeker');
const { signToken, setAuthCookie } = require('../middleware/auth');

function formatValidationError(err) {
  if (err.code === 11000) {
    return 'An account with this email already exists.';
  }
  if (err.name === 'ValidationError') {
    return Object.values(err.errors)
      .map((e) => e.message)
      .join('. ');
  }
  return err.message || 'Authentication failed.';
}

function sendAuthResponse(res, statusCode, user, message) {
  const token = signToken({ id: user.id, role: user.role });
  setAuthCookie(res, token);
  res.status(statusCode).json({
    success: true,
    message,
    token,
    user,
  });
}

// POST /api/auth/owner/register
exports.registerOwner = async (req, res) => {
  try {
    const { fullName, contactNumber, email, password } = req.body;

    if (!fullName || !contactNumber || !email || !password) {
      return res.status(400).json({
        success: false,
        message: 'All fields (Full Name, Contact Number, Email, Password) are required.',
      });
    }

    const existing = await RoomOwner.findOne({ email: email.toLowerCase().trim() });
    if (existing) {
      return res.status(409).json({
        success: false,
        message: 'A Room Owner account with this email already exists.',
      });
    }

    const owner = await RoomOwner.create({
      fullName: fullName.trim(),
      contactNumber: contactNumber.trim(),
      email: email.toLowerCase().trim(),
      password,
    });

    sendAuthResponse(
      res,
      201,
      {
        id: owner._id.toString(),
        fullName: owner.fullName,
        contactNumber: owner.contactNumber,
        email: owner.email,
        role: 'owner',
      },
      'Owner account created successfully!'
    );
  } catch (err) {
    res.status(400).json({ success: false, message: formatValidationError(err) });
  }
};

// POST /api/auth/owner/login
exports.loginOwner = async (req, res) => {
  try {
    const { email, password } = req.body;
    if (!email || !password) {
      return res.status(400).json({ success: false, message: 'Email and password are required.' });
    }

    const owner = await RoomOwner.findOne({ email: email.toLowerCase().trim() }).select('+password');
    if (!owner) {
      return res.status(401).json({ success: false, message: 'Invalid email or password.' });
    }

    const isMatch = await owner.comparePassword(password);
    if (!isMatch) {
      return res.status(401).json({ success: false, message: 'Invalid email or password.' });
    }

    sendAuthResponse(
      res,
      200,
      {
        id: owner._id.toString(),
        fullName: owner.fullName,
        contactNumber: owner.contactNumber,
        email: owner.email,
        role: 'owner',
      },
      'Login successful! Welcome back.'
    );
  } catch (err) {
    res.status(500).json({ success: false, message: formatValidationError(err) });
  }
};

// POST /api/auth/seeker/register
exports.registerSeeker = async (req, res) => {
  try {
    const { fullName, contactNumber, preferredLocation, city, email, password } = req.body;

    if (!fullName || !contactNumber || !preferredLocation || !city || !email || !password) {
      return res.status(400).json({
        success: false,
        message: 'All fields are required to register as a Room Seeker.',
      });
    }

    const existing = await RoomSeeker.findOne({ email: email.toLowerCase().trim() });
    if (existing) {
      return res.status(409).json({
        success: false,
        message: 'A Room Seeker account with this email already exists.',
      });
    }

    const seeker = await RoomSeeker.create({
      fullName: fullName.trim(),
      contactNumber: contactNumber.trim(),
      preferredLocation: preferredLocation.trim(),
      city: city.trim(),
      email: email.toLowerCase().trim(),
      password,
    });

    sendAuthResponse(
      res,
      201,
      {
        id: seeker._id.toString(),
        fullName: seeker.fullName,
        contactNumber: seeker.contactNumber,
        preferredLocation: seeker.preferredLocation,
        city: seeker.city,
        email: seeker.email,
        role: 'seeker',
      },
      'Account created! Redirecting to room search...'
    );
  } catch (err) {
    res.status(400).json({ success: false, message: formatValidationError(err) });
  }
};

// POST /api/auth/seeker/login
exports.loginSeeker = async (req, res) => {
  try {
    const { email, password } = req.body;
    if (!email || !password) {
      return res.status(400).json({ success: false, message: 'Email and password are required.' });
    }

    const seeker = await RoomSeeker.findOne({ email: email.toLowerCase().trim() }).select('+password');
    if (!seeker) {
      return res.status(401).json({ success: false, message: 'Invalid email or password.' });
    }

    const isMatch = await seeker.comparePassword(password);
    if (!isMatch) {
      return res.status(401).json({ success: false, message: 'Invalid email or password.' });
    }

    sendAuthResponse(
      res,
      200,
      {
        id: seeker._id.toString(),
        fullName: seeker.fullName,
        contactNumber: seeker.contactNumber,
        preferredLocation: seeker.preferredLocation,
        city: seeker.city,
        email: seeker.email,
        role: 'seeker',
      },
      'Login successful! Finding rooms for you...'
    );
  } catch (err) {
    res.status(500).json({ success: false, message: formatValidationError(err) });
  }
};

// POST /api/auth/logout
exports.logout = (req, res) => {
  res.clearCookie('apna_token', { httpOnly: true, sameSite: 'lax' });
  res.json({ success: true, message: 'Logged out successfully.' });
};

// GET /api/auth/me
exports.getMe = (req, res) => {
  if (!req.user) {
    return res.json({ success: true, authenticated: false, user: null });
  }
  res.json({ success: true, authenticated: true, user: req.user });
};