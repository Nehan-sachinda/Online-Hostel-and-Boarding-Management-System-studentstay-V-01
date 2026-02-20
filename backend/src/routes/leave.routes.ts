import { Router } from 'express';
import { body } from 'express-validator';
import { authenticate, requireRole } from '../middleware/auth.middleware';
import { validate } from '../middleware/validation.middleware';
import {
  createLeave,
  getMyLeaves,
  getLinkedLeaves,
  parentApprove,
  parentReject,
  getHostelLeaves,
  managerApprove,
  managerReject,
} from '../controllers/leave.controller';

const router = Router();

// All routes require authentication
router.use(authenticate);

// ─── Student Routes ─────────────────────────────────────────────────

router.post(
  '/',
  requireRole('student'),
  [
    body('fromDate')
      .notEmpty()
      .withMessage('fromDate is required')
      .isISO8601()
      .withMessage('fromDate must be a valid date'),
    body('toDate')
      .notEmpty()
      .withMessage('toDate is required')
      .isISO8601()
      .withMessage('toDate must be a valid date'),
    body('reason')
      .trim()
      .isLength({ min: 5 })
      .withMessage('Reason must be at least 5 characters'),
  ],
  validate,
  createLeave,
);

router.get(
  '/my',
  requireRole('student'),
  getMyLeaves,
);

// ─── Parent Routes ──────────────────────────────────────────────────

router.get(
  '/linked',
  requireRole('parent'),
  getLinkedLeaves,
);

router.post(
  '/:id/parent-approve',
  requireRole('parent'),
  parentApprove,
);

router.post(
  '/:id/parent-reject',
  requireRole('parent'),
  [
    body('reason')
      .optional()
      .trim(),
  ],
  validate,
  parentReject,
);

// ─── Manager Routes ─────────────────────────────────────────────────

router.get(
  '/hostel/:hostelId',
  requireRole('manager'),
  getHostelLeaves,
);

router.post(
  '/:id/manager-approve',
  requireRole('manager'),
  managerApprove,
);

router.post(
  '/:id/manager-reject',
  requireRole('manager'),
  [
    body('reason')
      .trim()
      .notEmpty()
      .withMessage('Rejection reason is required'),
  ],
  validate,
  managerReject,
);

export default router;
