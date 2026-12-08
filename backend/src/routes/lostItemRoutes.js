import { Router } from 'express';
import {
  createLostItem,
  deleteLostItem,
  flagLostItem,
  getLostItem,
  listLostItems,
  updateLostItem,
  updateLostItemStatus,
} from '../controllers/lostItemController.js';
import { optionalAuth, requireAuth } from '../middleware/auth.js';
import { uploadLimiter } from '../middleware/rateLimiter.js';
import { uploadLostImages } from '../middleware/upload.js';

const router = Router();

router.get('/', optionalAuth, listLostItems);
router.get('/:id', optionalAuth, getLostItem);
router.post('/', requireAuth, uploadLimiter, uploadLostImages, createLostItem);
router.put('/:id', requireAuth, updateLostItem);
router.patch('/:id/status', requireAuth, updateLostItemStatus);
router.delete('/:id', requireAuth, deleteLostItem);
router.post('/:id/flag', requireAuth, flagLostItem);

export default router;
