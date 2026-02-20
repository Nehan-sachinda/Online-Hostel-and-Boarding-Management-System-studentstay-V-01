import { Router } from 'express';
import { authenticate, requireAdmin } from '../middleware/auth.middleware';
import {
  getOverview,
  getHostelAnalytics,
  getRevenueAnalytics,
  getOperationsAnalytics,
} from '../controllers/admin.analytics.controller';

const router = Router();

// All routes require authentication and admin role
router.use(authenticate);
router.use(requireAdmin);

// GET /api/admin/analytics/overview
router.get('/overview', getOverview);

// GET /api/admin/analytics/hostels
router.get('/hostels', getHostelAnalytics);

// GET /api/admin/analytics/revenue?from&to
router.get('/revenue', getRevenueAnalytics);

// GET /api/admin/analytics/operations?from&to
router.get('/operations', getOperationsAnalytics);

export default router;
