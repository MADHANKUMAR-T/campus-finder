import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

dotenv.config({ path: path.resolve(__dirname, '../../.env') });

const isProd = process.env.NODE_ENV === 'production';

if (isProd && (!process.env.JWT_SECRET || !process.env.VERIFICATION_SECRET)) {
  throw new Error('JWT_SECRET and VERIFICATION_SECRET must be set in production.');
}

export const env = {
  port: Number(process.env.PORT) || 5000,
  nodeEnv: process.env.NODE_ENV || 'development',
  isProd,
  clientUrl: process.env.CLIENT_URL || 'http://localhost:5173',
  mongodbUri: (process.env.MONGODB_URI || '').trim(),
  jwtSecret:
    process.env.JWT_SECRET || 'campus_finder_dev_jwt_secret_change_in_production_64chars_min',
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || '7d',
  verificationSecret:
    process.env.VERIFICATION_SECRET || 'campus_finder_dev_verification_secret_change_in_production',
  allowedEmailDomains: (
    process.env.ALLOWED_EMAIL_DOMAINS || '.edu,.ac.in,.ac.uk,.edu.au,campus.edu'
  )
    .split(',')
    .map((d) => d.trim().toLowerCase())
    .filter(Boolean),
  cloudinary: {
    cloudName: (process.env.CLOUDINARY_CLOUD_NAME || '').trim(),
    apiKey: (process.env.CLOUDINARY_API_KEY || '').trim(),
    apiSecret: (process.env.CLOUDINARY_API_SECRET || '').trim(),
  },
  smtp: {
    host: (process.env.SMTP_HOST || '').trim(),
    port: Number(process.env.SMTP_PORT) || 587,
    user: (process.env.SMTP_USER || '').trim(),
    pass: (process.env.SMTP_PASS || '').trim(),
    from: process.env.SMTP_FROM || '"Campus Finder" <noreply@campusfinder.edu>',
  },
  autoSeedDev: process.env.AUTO_SEED_DEV !== 'false',
  maxVerificationAttempts: Number(process.env.MAX_VERIFICATION_ATTEMPTS) || 5,
  verificationLockoutMinutes: Number(process.env.VERIFICATION_LOCKOUT_MINUTES) || 15,
};

export const isCloudinaryConfigured = Boolean(
  env.cloudinary.cloudName && env.cloudinary.apiKey && env.cloudinary.apiSecret
);

export const isSmtpConfigured = Boolean(env.smtp.host && env.smtp.user && env.smtp.pass);
