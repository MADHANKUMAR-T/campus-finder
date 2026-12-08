import { Router } from 'express';
import {
  getAdminAnalytics,
  listAllReportsAndItems,
  listAllUsers,
  moderateItem,
  resolveModerationReport,
  toggleSuspendUser,
} from '../controllers/adminController.js';
import { requireAdmin, requireAuth } from '../middleware/auth.js';

const router = Router();

router.use(requireAuth, requireAdmin);

router.get('/analytics', getAdminAnalytics);
router.get('/users', listAllUsers);
router.patch('/users/:id/suspend', toggleSuspendUser);
router.get('/items', listAllReportsAndItems);
router.patch('/items/:type/:id/moderate', moderateItem);
router.patch('/reports/:id', resolveModerationReport);

export default router;
