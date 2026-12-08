import multer from 'multer';

const ALLOWED_MIMES = new Set(['image/jpeg', 'image/png', 'image/webp']);
const MAX_FILE_SIZE = 5 * 1024 * 1024; // 5 MB per image

export function hasValidImageSignature(buffer, mimetype) {
  if (!buffer || buffer.length < 12) return false;

  if (mimetype === 'image/jpeg') {
    return buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff;
  }
  if (mimetype === 'image/png') {
    return (
      buffer[0] === 0x89 &&
      buffer[1] === 0x50 &&
      buffer[2] === 0x4e &&
      buffer[3] === 0x47
    );
  }
  if (mimetype === 'image/webp') {
    return (
      buffer.subarray(0, 4).toString('ascii') === 'RIFF' &&
      buffer.subarray(8, 12).toString('ascii') === 'WEBP'
    );
  }
  return false;
}

const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: MAX_FILE_SIZE,
    files: 6,
  },
  fileFilter: (_req, file, cb) => {
    if (!ALLOWED_MIMES.has(file.mimetype)) {
      return cb(new Error('Only JPEG, PNG, and WEBP image files are allowed.'));
    }
    return cb(null, true);
  },
});

export const uploadFoundImages = upload.fields([
  { name: 'publicImages', maxCount: 4 },
  { name: 'privateImages', maxCount: 2 },
]);

export const uploadLostImages = upload.array('images', 4);

export function validateUploadedBuffers(files) {
  for (const file of files) {
    if (!hasValidImageSignature(file.buffer, file.mimetype)) {
      throw new Error(`Invalid or corrupted image file: ${file.originalname}`);
    }
  }
}
