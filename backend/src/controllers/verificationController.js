import { FoundItem } from '../models/FoundItem.js';
import { Verification } from '../models/Verification.js';
import { Notification } from '../models/Notification.js';
import { env } from '../config/env.js';
import { isValidObjectId } from '../middleware/validate.js';
import {
  createVerificationGrant,
  hashToken,
  verifyAnswerHash,
  verifyVerificationGrantToken,
} from '../utils/crypto.js';
import { serializePublicFoundItem, serializeRevealedFoundItem } from '../utils/serializer.js';

export async function getVerificationSession(req, res, next) {
  try {
    const { id } = req.params;
    if (!isValidObjectId(id)) {
      return res.status(400).json({ message: 'Invalid found item ID.' });
    }

    const item = await FoundItem.findOne({ _id: id, isRemoved: false });
    if (!item) {
      return res.status(404).json({ message: 'Found item not found.' });
    }

    if (String(item.finder) === String(req.user._id)) {
      return res.status(400).json({
        message: 'You uploaded this item. You can manage it directly from your dashboard.',
        isOwner: true,
      });
    }

    const existing = await Verification.findOne({
      foundItem: item._id,
      user: req.user._id,
    });

    const now = Date.now();
    const isLocked = Boolean(existing?.lockedUntil && existing.lockedUntil.getTime() > now);
    const hasActiveGrant = Boolean(
      existing?.status === 'verified' &&
        existing?.accessGrantExpiresAt &&
        existing.accessGrantExpiresAt.getTime() > now
    );

    return res.json({
      item: serializePublicFoundItem(item),
      questions: item.verificationQuestions.map((q) => ({
        id: String(q._id),
        prompt: q.prompt,
      })),
      verificationState: {
        status: isLocked ? 'locked' : existing?.status || 'pending',
        attemptCount: existing?.attemptCount || 0,
        failedAttempts: existing?.failedAttempts || 0,
        maxAttempts: env.maxVerificationAttempts,
        attemptsRemaining: Math.max(
          0,
          env.maxVerificationAttempts - (existing?.failedAttempts || 0)
        ),
        lockedUntil: isLocked ? existing.lockedUntil : null,
        hasActiveGrant,
      },
    });
  } catch (err) {
    return next(err);
  }
}

export async function submitVerificationAnswers(req, res, next) {
  try {
    const { id } = req.params;
    const { answers } = req.body;

    if (!isValidObjectId(id)) {
      return res.status(400).json({ message: 'Invalid found item ID.' });
    }

    if (!Array.isArray(answers) || answers.length !== 3) {
      return res.status(400).json({ message: 'Please answer all three verification questions.' });
    }

    for (let i = 0; i < 3; i += 1) {
      if (typeof answers[i] !== 'string' || !answers[i].trim()) {
        return res.status(400).json({ message: 'All three answers are required.' });
      }
    }

    const item = await FoundItem.findOne({ _id: id, isRemoved: false }).select(
      '+verificationQuestions.answerHash +finderName +contactPhone +contactEmail +additionalDetails +exactLocation +privateImages'
    );
    if (!item) {
      return res.status(404).json({ message: 'Found item not found.' });
    }

    if (['Returned', 'Closed'].includes(item.status)) {
      return res.status(400).json({
        message: `This item is already marked as ${item.status} and can no longer be verified.`,
      });
    }

    if (String(item.finder) === String(req.user._id)) {
      return res.status(403).json({ message: 'Finders cannot verify their own uploaded item.' });
    }

    let verification = await Verification.findOne({
      foundItem: item._id,
      user: req.user._id,
    }).select('+accessGrantTokenHash');

    if (!verification) {
      verification = new Verification({
        foundItem: item._id,
        user: req.user._id,
      });
    }

    const now = Date.now();
    if (verification.lockedUntil && verification.lockedUntil.getTime() > now) {
      const remainingMinutes = Math.ceil((verification.lockedUntil.getTime() - now) / 60000);
      return res.status(429).json({
        verified: false,
        locked: true,
        lockedUntil: verification.lockedUntil,
        message: `Too many unsuccessful attempts. Please try again in ${remainingMinutes} minute(s).`,
      });
    }

    // If lockout expired, reset failedAttempts counter for a fresh window
    if (verification.lockedUntil && verification.lockedUntil.getTime() <= now) {
      verification.lockedUntil = null;
      verification.failedAttempts = 0;
      if (verification.status === 'locked') verification.status = 'pending';
    }

    // Verify all 3 answers server-side without disclosing which specific answer failed
    const results = item.verificationQuestions.map((q, index) =>
      verifyAnswerHash(item._id, index, answers[index], q.answerHash)
    );
    const allCorrect = results.length === 3 && results.every(Boolean);

    verification.attemptCount += 1;
    verification.lastAttemptAt = new Date();
    verification.history.push({
      attemptedAt: new Date(),
      success: allCorrect,
      ipAddress: req.ip || '',
    });

    if (!allCorrect) {
      verification.failedAttempts += 1;
      const attemptsRemaining = Math.max(
        0,
        env.maxVerificationAttempts - verification.failedAttempts
      );

      if (verification.failedAttempts >= env.maxVerificationAttempts) {
        verification.lockedUntil = new Date(
          now + env.verificationLockoutMinutes * 60 * 1000
        );
        verification.status = 'locked';
        await verification.save();

        return res.status(429).json({
          verified: false,
          locked: true,
          attemptsRemaining: 0,
          lockedUntil: verification.lockedUntil,
          message: `Verification temporarily locked for ${env.verificationLockoutMinutes} minutes after repeated unsuccessful attempts.`,
        });
      }

      await verification.save();

      return res.status(400).json({
        verified: false,
        locked: false,
        attemptsRemaining,
        message: 'Your answers could not be verified. Please try again.',
      });
    }

    // Verification succeeded: issue short-lived server-backed authorization grant
    verification.failedAttempts = 0;
    verification.lockedUntil = null;
    verification.status = 'verified';
    verification.verifiedAt = new Date();

    const grant = createVerificationGrant({
      verificationId: verification._id,
      foundItemId: item._id,
      userId: req.user._id,
    });
    verification.accessGrantTokenHash = grant.jtiHash;
    verification.accessGrantExpiresAt = grant.expiresAt;
    await verification.save();

    if (item.status === 'Found') {
      item.status = 'Pending Verification';
      await item.save();
    }

    await Promise.all([
      Notification.create({
        user: req.user._id,
        type: 'verification_success',
        title: 'Ownership verified!',
        message: `You verified ownership of "${item.itemName}". Finder contact details are now unlocked.`,
        link: `/found-items/${item._id}/verify`,
      }),
      Notification.create({
        user: item.finder,
        type: 'verification_attempt',
        title: 'Someone verified ownership of your found item',
        message: `${req.user.name} answered all three verification questions for "${item.itemName}".`,
        link: '/dashboard',
      }),
    ]);

    return res.json({
      verified: true,
      message: 'Ownership verified successfully! Contact details unlocked.',
      grantToken: grant.token,
      expiresAt: grant.expiresAt,
      revealedItem: serializeRevealedFoundItem(item),
    });
  } catch (err) {
    return next(err);
  }
}

export async function getRevealedFoundItem(req, res, next) {
  try {
    const { id } = req.params;
    if (!isValidObjectId(id)) {
      return res.status(400).json({ message: 'Invalid found item ID.' });
    }

    const item = await FoundItem.findOne({ _id: id, isRemoved: false }).select(
      '+finderName +contactPhone +contactEmail +additionalDetails +exactLocation +privateImages'
    );
    if (!item) {
      return res.status(404).json({ message: 'Found item not found.' });
    }

    const isOwner = String(item.finder) === String(req.user._id);
    const isAdmin = req.user.role === 'admin';

    if (isOwner || isAdmin) {
      return res.json({
        authorized: true,
        revealedItem: serializeRevealedFoundItem(item),
      });
    }

    const headerGrant = req.headers['x-verification-grant'];
    const verification = await Verification.findOne({
      foundItem: item._id,
      user: req.user._id,
      status: 'verified',
      accessGrantExpiresAt: { $gt: new Date() },
    }).select('+accessGrantTokenHash');

    if (!verification) {
      return res.status(403).json({
        authorized: false,
        message: 'Ownership verification is required before viewing finder contact details.',
      });
    }

    // If a grant token was supplied, validate both its signature and stored JTI hash
    if (headerGrant) {
      try {
        const payload = verifyVerificationGrantToken(String(headerGrant));
        if (
          payload.userId !== String(req.user._id) ||
          payload.foundItemId !== String(item._id) ||
          hashToken(payload.jti) !== verification.accessGrantTokenHash
        ) {
          return res.status(403).json({
            authorized: false,
            message: 'Invalid or mismatched verification grant.',
          });
        }
      } catch {
        return res.status(403).json({
          authorized: false,
          message: 'Verification grant has expired. Please verify again.',
        });
      }
    }

    return res.json({
      authorized: true,
      expiresAt: verification.accessGrantExpiresAt,
      revealedItem: serializeRevealedFoundItem(item),
    });
  } catch (err) {
    return next(err);
  }
}
