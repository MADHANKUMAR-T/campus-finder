import crypto from 'crypto';
import jwt from 'jsonwebtoken';
import { env } from '../config/env.js';

export function normalizeAnswer(value) {
  if (typeof value !== 'string') return '';
  return value
    .trim()
    .toLowerCase()
    .replace(/\s+/g, ' ')
    .replace(/^[.,!?;:'"]|[.,!?;:'"]$/g, '')
    .trim();
}

export function hashVerificationAnswer(itemId, questionIndex, rawAnswer) {
  const normalized = normalizeAnswer(rawAnswer);
  return crypto
    .createHmac('sha256', env.verificationSecret)
    .update(`${String(itemId)}:${Number(questionIndex)}:${normalized}`)
    .digest('hex');
}

export function verifyAnswerHash(itemId, questionIndex, candidateAnswer, expectedHash) {
  if (!expectedHash || typeof candidateAnswer !== 'string') return false;
  const candidateHash = hashVerificationAnswer(itemId, questionIndex, candidateAnswer);
  const candidateBuf = Buffer.from(candidateHash, 'hex');
  const expectedBuf = Buffer.from(expectedHash, 'hex');
  if (candidateBuf.length !== expectedBuf.length) return false;
  return crypto.timingSafeEqual(candidateBuf, expectedBuf);
}

export function hashToken(rawToken) {
  return crypto.createHash('sha256').update(String(rawToken)).digest('hex');
}

export function generateRandomToken(bytes = 32) {
  return crypto.randomBytes(bytes).toString('hex');
}

export function signAuthToken(user) {
  return jwt.sign(
    {
      sub: String(user._id),
      role: user.role,
      email: user.email,
    },
    env.jwtSecret,
    { expiresIn: env.jwtExpiresIn }
  );
}

export function createVerificationGrant({ verificationId, foundItemId, userId }) {
  const jti = generateRandomToken(24);
  const expiresInSeconds = 30 * 60; // 30 minutes short-lived server authorization
  const expiresAt = new Date(Date.now() + expiresInSeconds * 1000);

  const token = jwt.sign(
    {
      purpose: 'verification_grant',
      verificationId: String(verificationId),
      foundItemId: String(foundItemId),
      userId: String(userId),
      jti,
    },
    env.verificationSecret,
    { expiresIn: expiresInSeconds }
  );

  return {
    token,
    jtiHash: hashToken(jti),
    expiresAt,
  };
}

export function verifyVerificationGrantToken(token) {
  const payload = jwt.verify(token, env.verificationSecret);
  if (!payload || payload.purpose !== 'verification_grant' || !payload.jti) {
    throw new Error('Invalid verification grant token');
  }
  return payload;
}
