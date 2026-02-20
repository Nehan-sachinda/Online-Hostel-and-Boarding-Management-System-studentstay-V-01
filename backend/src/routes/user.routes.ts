import { Router } from 'express';
import { body } from 'express-validator';
import { authenticate } from '../middleware/auth.middleware';
import { validate } from '../middleware/validation.middleware';
import {
  updateMyProfile,
  changePassword,
} from '../controllers/user.controller';

const router = Router();

// All routes require authentication
router.use(authenticate);

// ─── Authenticated User Routes ──────────────────────────────────────

router.patch(
  '/me',
  [
    body('fullName').optional().trim().notEmpty().withMessage('Full name cannot be empty'),
    body('phone').optional().trim(),
    body('university').optional().trim(),
    body('avatarUrl').optional().trim(),
    body('address').optional().trim(),
    body('city').optional().trim(),
    body('state').optional().trim(),
    body('pincode').optional().trim(),
    body('dateOfBirth').optional().trim(),
    body('gender').optional().isIn(['male', 'female', 'other']).withMessage('Gender must be male, female, or other'),
    body('emergencyContact').optional().trim(),
    body('preferences').optional().isObject().withMessage('Preferences must be an object'),
  ],
  validate,
  updateMyProfile
);

router.post(
  '/change-password',
  [
    body('currentPassword')
      .notEmpty()
      .withMessage('Current password is required'),
    body('newPassword')
      .notEmpty()
      .withMessage('New password is required')
      .isLength({ min: 6 })
      .withMessage('New password must be at least 6 characters long'),
  ],
  validate,
  changePassword
);

export default router;
