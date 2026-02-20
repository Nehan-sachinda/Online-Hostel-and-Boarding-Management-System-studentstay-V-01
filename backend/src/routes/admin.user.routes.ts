import { Router } from 'express';
import { authenticate, requireRole } from '../middleware/auth.middleware';
import { listUsers, suspendUser, activateUser } from '../controllers/user.controller';
import { param } from 'express-validator';
import { validate } from '../middleware/validation.middleware';

const router = Router();

// All routes here are admin-only
router.use(authenticate);
router.use(requireRole('admin'));

// GET /api/admin/users - List all users with filters
router.get('/', listUsers);

// PATCH /api/admin/users/:id/suspend
router.patch(
  '/:id/suspend',
  [param('id').isMongoId().withMessage('Invalid user ID')],
  validate,
  suspendUser
);

// PATCH /api/admin/users/:id/activate
router.patch(
  '/:id/activate',
  [param('id').isMongoId().withMessage('Invalid user ID')],
  validate,
  activateUser
);

export default router;
