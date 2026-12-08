import { Router } from 'express';
import {
  confirmClaimReturned,
  createClaim,
  listMyClaims,
  updateClaimStatus,
} from '../controllers/claimController.js';
import { requireAuth } from '../middleware/auth.js';

const router = Router();

router.use(requireAuth);
router.get('/mine', listMyClaims);
router.post('/', createClaim);
router.post('/:id/confirm-return', confirmClaimReturned);
router.patch('/:id/status', updateClaimStatus);

export default router;
