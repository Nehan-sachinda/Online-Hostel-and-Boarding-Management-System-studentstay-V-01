import { Router } from 'express';
import { requireAuth } from '../middleware/auth.middleware';
import { getMyNotifications, markAsRead, markAllAsRead } from '../controllers/notification.controller';
import { param } from 'express-validator';

const router = Router();

// All routes require authentication
router.use(requireAuth);

// GET /api/notifications/my - Get my notifications with pagination
router.get('/my', getMyNotifications);

// POST /api/notifications/:id/read - Mark one notification as read
router.post('/:id/read', param('id').isMongoId(), markAsRead);

// POST /api/notifications/read-all - Mark all notifications as read
router.post('/read-all', markAllAsRead);

export default router;
