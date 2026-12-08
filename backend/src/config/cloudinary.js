import { v2 as cloudinary } from 'cloudinary';
import fs from 'fs/promises';
import path from 'path';
import crypto from 'crypto';
import { fileURLToPath } from 'url';
import { env, isCloudinaryConfigured } from './env.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
export const LOCAL_UPLOADS_DIR = path.resolve(__dirname, '../../uploads');

if (isCloudinaryConfigured) {
  cloudinary.config({
    cloud_name: env.cloudinary.cloudName,
    api_key: env.cloudinary.apiKey,
    api_secret: env.cloudinary.apiSecret,
  });
}

const MIME_TO_EXT = {
  'image/jpeg': '.jpg',
  'image/png': '.png',
  'image/webp': '.webp',
};

/**
 * Uploads an image buffer either to Cloudinary (when configured) or
 * securely to local disk under backend/uploads/ in development mode.
 */
export async function storeImageBuffer(file, folder = 'campus-finder/items') {
  if (!file || !file.buffer) {
    throw new Error('No image buffer provided');
  }

  if (isCloudinaryConfigured) {
    const result = await new Promise((resolve, reject) => {
      const stream = cloudinary.uploader.upload_stream(
        {
          folder,
          resource_type: 'image',
          transformation: [{ width: 1400, height: 1400, crop: 'limit', quality: 'auto' }],
        },
        (err, res) => {
          if (err) reject(err);
          else resolve(res);
        }
      );
      stream.end(file.buffer);
    });
    return {
      url: result.secure_url,
      publicId: result.public_id,
      storage: 'cloudinary',
    };
  }

  await fs.mkdir(LOCAL_UPLOADS_DIR, { recursive: true });
  const ext = MIME_TO_EXT[file.mimetype] || '.jpg';
  const filename = `${Date.now()}-${crypto.randomBytes(12).toString('hex')}${ext}`;
  const fullPath = path.join(LOCAL_UPLOADS_DIR, filename);
  await fs.writeFile(fullPath, file.buffer);

  return {
    url: `/uploads/${filename}`,
    publicId: filename,
    storage: 'local-dev',
  };
}
