import { Router } from 'express';
import { body, param } from 'express-validator';
import { authenticate, requireRole } from '../middleware/auth.middleware';
import { validate } from '../middleware/validation.middleware';
import {
  createReview,
  getPublicHostelReviews,
  getManagerHostelReviews,
  hideReview,
  respondToReview,
  moderateReview,
} from '../controllers/review.controller';

const router = Router();

// ─── Public Routes ──────────────────────────────────────────────────

router.get(
  '/hostel/:hostelId',
  [param('hostelId').isMongoId().withMessage('Invalid hostelId')],
  validate,
  getPublicHostelReviews
);

// ─── Student Routes ─────────────────────────────────────────────────

router.post(
  '/',
  authenticate,
  requireRole('student'),
  [
    body('overallRating')
      .notEmpty()
      .withMessage('Overall rating is required')
      .isInt({ min: 1, max: 5 })
      .withMessage('Overall rating must be between 1 and 5'),
    body('categoryRatings.cleanliness')
      .notEmpty()
      .withMessage('Cleanliness rating is required')
      .isInt({ min: 1, max: 5 })
      .withMessage('Cleanliness rating must be between 1 and 5'),
    body('categoryRatings.security')
      .notEmpty()
      .withMessage('Security rating is required')
      .isInt({ min: 1, max: 5 })
      .withMessage('Security rating must be between 1 and 5'),
    body('categoryRatings.facilities')
      .notEmpty()
      .withMessage('Facilities rating is required')
      .isInt({ min: 1, max: 5 })
      .withMessage('Facilities rating must be between 1 and 5'),
    body('categoryRatings.management')
      .notEmpty()
      .withMessage('Management rating is required')
      .isInt({ min: 1, max: 5 })
      .withMessage('Management rating must be between 1 and 5'),
    body('comment')
      .notEmpty()
      .withMessage('Comment is required')
      .isLength({ min: 20 })
      .withMessage('Comment must be at least 20 characters long')
      .trim(),
    body('isPublic')
      .optional()
      .isBoolean()
      .withMessage('isPublic must be a boolean'),
  ],
  validate,
  createReview
);

// ─── Manager Routes ─────────────────────────────────────────────────

router.get(
  '/hostel/:hostelId/manage',
  authenticate,
  requireRole('manager'),
  [param('hostelId').isMongoId().withMessage('Invalid hostelId')],
  validate,
  getManagerHostelReviews
);

router.patch(
  '/:id/hide',
  authenticate,
  requireRole('manager'),
  [param('id').isMongoId().withMessage('Invalid review ID')],
  validate,
  hideReview
);

router.patch(
  '/:id/respond',
  authenticate,
  requireRole('manager'),
  [
    param('id').isMongoId().withMessage('Invalid review ID'),
    body('responseText')
      .notEmpty()
      .withMessage('Response text is required')
      .trim(),
  ],
  validate,
  respondToReview
);

// ─── Admin Routes ───────────────────────────────────────────────────

router.patch(
  '/:id/moderate',
  authenticate,
  requireRole('admin'),
  [
    param('id').isMongoId().withMessage('Invalid review ID'),
    body('moderationStatus')
      .notEmpty()
      .withMessage('Moderation status is required')
      .isIn(['approved', 'pending', 'hidden'])
      .withMessage('Status must be approved, pending, or hidden'),
  ],
  validate,
  moderateReview
);

export default router;
