const path = require('path');
const fs = require('fs');
const multer = require('multer');

const uploadsDir = path.join(__dirname, '..', 'uploads');
if (!fs.existsSync(uploadsDir)) {
  fs.mkdirSync(uploadsDir, { recursive: true });
}

const ALLOWED_IMAGE_TYPES = ['image/jpeg', 'image/jpg', 'image/png', 'image/webp'];
const ALLOWED_VIDEO_TYPES = ['video/mp4', 'video/webm', 'video/quicktime', 'video/ogg'];

const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, uploadsDir);
  },
  filename: (req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase();
    const safePrefix = file.fieldname === 'video' ? 'video' : 'photo';
    const uniqueSuffix = `${Date.now()}-${Math.round(Math.random() * 1e9)}`;
    cb(null, `${safePrefix}-${uniqueSuffix}${ext}`);
  },
});

const fileFilter = (req, file, cb) => {
  if (file.fieldname === 'photos') {
    if (ALLOWED_IMAGE_TYPES.includes(file.mimetype)) {
      return cb(null, true);
    }
    return cb(new Error('Invalid file type for photos. Use JPG, PNG, or WEBP.'));
  }
  if (file.fieldname === 'video') {
    if (ALLOWED_VIDEO_TYPES.includes(file.mimetype)) {
      return cb(null, true);
    }
    return cb(new Error('Invalid file type for video. Use MP4, WEBM, MOV, or OGG.'));
  }
  cb(new Error('Invalid upload field.'));
};

const upload = multer({
  storage,
  fileFilter,
  limits: {
    fileSize: 50 * 1024 * 1024, // 50 MB max per file (photos validated to 5 MB below)
    files: 11,
  },
});

const uploadRoomMedia = (req, res, next) => {
  const handler = upload.fields([
    { name: 'photos', maxCount: 10 },
    { name: 'video', maxCount: 1 },
  ]);

  handler(req, res, (err) => {
    if (err) return next(err);

    // Enforce 5MB limit per photo
    const photos = (req.files && req.files.photos) || [];
    for (const photo of photos) {
      if (photo.size > 5 * 1024 * 1024) {
        // Clean up uploaded files on rejection
        const allFiles = [...photos, ...((req.files && req.files.video) || [])];
        allFiles.forEach((f) => {
          fs.unlink(f.path, () => {});
        });
        return res.status(400).json({
          success: false,
          message: `Photo "${photo.originalname}" exceeds the 5MB size limit.`,
        });
      }
    }
    next();
  });
};

module.exports = { uploadRoomMedia };