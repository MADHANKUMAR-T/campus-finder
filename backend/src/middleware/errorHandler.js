import multer from 'multer';
import { env } from '../config/env.js';

export function notFoundHandler(req, res) {
  res.status(404).json({ message: `Route not found: ${req.method} ${req.originalUrl}` });
}

export function errorHandler(err, _req, res, _next) {
  if (err instanceof multer.MulterError) {
    if (err.code === 'LIMIT_FILE_SIZE') {
      return res.status(400).json({ message: 'Each uploaded image must be 5 MB or smaller.' });
    }
    return res.status(400).json({ message: `Upload error: ${err.message}` });
  }

  if (err.name === 'ValidationError') {
    const errors = Object.values(err.errors || {}).map((e) => e.message);
    return res.status(400).json({ message: errors[0] || 'Validation failed', errors });
  }

  if (err.name === 'CastError') {
    return res.status(400).json({ message: 'Invalid resource identifier format.' });
  }

  if (err.message && err.message.includes('image')) {
    return res.status(400).json({ message: err.message });
  }

  const statusCode = err.statusCode || 500;
  if (!env.isProd) {
    console.error('[API Error]', err);
  }

  return res.status(statusCode).json({
    message: statusCode >= 500 ? 'An unexpected server error occurred.' : err.message,
  });
}
