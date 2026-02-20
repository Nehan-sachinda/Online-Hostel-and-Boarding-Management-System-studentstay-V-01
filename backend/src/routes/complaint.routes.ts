import { Router } from 'express';
import { body } from 'express-validator';
import { authenticate, requireRole } from '../middleware/auth.middleware';
import { validate } from '../middleware/validation.middleware';
import {
  createComplaint,
  getMyComplaints,
  getHostelComplaints,
  updateComplaint,
  getAllComplaints,
} from '../controllers/complaint.controller';

const router = Router();

// All routes require authentication
router.use(authenticate);

// ─── Student Routes ─────────────────────────────────────────────────

router.post(
  '/',
  requireRole('student'),
  [
    body('category')
      .trim()
      .notEmpty()
      .withMessage('Category is required'),
    body('description')
      .trim()
      .isLength({ min: 10 })
      .withMessage('Description must be at least 10 characters'),
    body('priority')
      .optional()
      .isIn(['low', 'medium', 'high'])
      .withMessage('Priority must be low, medium, or high'),
    body('hostelId')
      .optional()
      .isMongoId()
      .withMessage('Invalid hostel ID'),
    body('roomId')
      .optional()
      .isMongoId()
      .withMessage('Invalid room ID'),
  ],
  validate,
  createComplaint,
);

router.get(
  '/my',
  requireRole('student'),
  getMyComplaints,
);

// ─── Manager Routes ─────────────────────────────────────────────────

router.get(
  '/hostel/:hostelId',
  requireRole('manager'),
  getHostelComplaints,
);

router.patch(
  '/:id',
  requireRole('manager'),
  [
    body('status')
      .optional()
      .isIn(['submitted', 'in_progress', 'resolved', 'closed'])
      .withMessage('Invalid status value'),
    body('assignedTo')
      .optional()
      .trim(),
    body('managerNotes')
      .optional()
      .trim(),
  ],
  validate,
  updateComplaint,
);

// ─── Admin Routes ───────────────────────────────────────────────────

router.get(
  '/all',
  requireRole('admin'),
  getAllComplaints,
);

export default router;
