import { Router } from 'express';
import {
  getPublicStats,
  getUserDashboard,
  markAllNotificationsRead,
  markNotificationRead,
} from '../controllers/dashboardController.js';
import { requireAuth } from '../middleware/auth.js';
import { CAMPUS_LOCATIONS, ITEM_CATEGORIES, ITEM_STATUSES } from '../config/constants.js';

const router = Router();

router.get('/stats', getPublicStats);
router.get('/meta', (_req, res) => {
  res.json({
    categories: ITEM_CATEGORIES,
    locations: CAMPUS_LOCATIONS,
    statuses: ITEM_STATUSES,
  });
});

router.get('/dashboard', requireAuth, getUserDashboard);
router.patch('/notifications/read-all', requireAuth, markAllNotificationsRead);
router.patch('/notifications/:id/read', requireAuth, markNotificationRead);

export default router;
