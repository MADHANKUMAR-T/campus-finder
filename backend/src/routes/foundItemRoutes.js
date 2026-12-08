import { Router } from 'express';
import {
  createFoundItem,
  deleteFoundItem,
  flagFoundItem,
  getFoundItem,
  listFoundItems,
  updateFoundItem,
  updateFoundItemStatus,
} from '../controllers/foundItemController.js';
import {
  getRevealedFoundItem,
  getVerificationSession,
  submitVerificationAnswers,
} from '../controllers/verificationController.js';
import { optionalAuth, requireAuth } from '../middleware/auth.js';
import { uploadLimiter, verificationLimiter } from '../middleware/rateLimiter.js';
import { uploadFoundImages } from '../middleware/upload.js';

const router = Router();

router.get('/', optionalAuth, listFoundItems);
router.get('/:id', optionalAuth, getFoundItem);
router.post('/', requireAuth, uploadLimiter, uploadFoundImages, createFoundItem);
router.put('/:id', requireAuth, updateFoundItem);
router.patch('/:id/status', requireAuth, updateFoundItemStatus);
router.delete('/:id', requireAuth, deleteFoundItem);
router.post('/:id/flag', requireAuth, flagFoundItem);

// Secure verification and contact reveal endpoints
router.get('/:id/verify', requireAuth, getVerificationSession);
router.post('/:id/verify', requireAuth, verificationLimiter, submitVerificationAnswers);
router.get('/:id/reveal', requireAuth, getRevealedFoundItem);

export default router;
