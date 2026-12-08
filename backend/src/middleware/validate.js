import mongoose from 'mongoose';

function cleanValue(val) {
  if (typeof val === 'string') {
    return val.replace(/\u0000/g, '').trim();
  }
  if (Array.isArray(val)) {
    return val.map(cleanValue);
  }
  if (val && typeof val === 'object') {
    const cleanObj = {};
    for (const [key, inner] of Object.entries(val)) {
      if (key.startsWith('$') || key.includes('.')) continue;
      cleanObj[key] = cleanValue(inner);
    }
    return cleanObj;
  }
  return val;
}

export function sanitizeRequestBody(req, _res, next) {
  if (req.body && typeof req.body === 'object') {
    req.body = cleanValue(req.body);
  }
  next();
}

export function isValidObjectId(id) {
  return mongoose.Types.ObjectId.isValid(id);
}

export function parseJsonField(value, fallback = null) {
  if (typeof value !== 'string') return value ?? fallback;
  try {
    return JSON.parse(value);
  } catch {
    return fallback;
  }
}
