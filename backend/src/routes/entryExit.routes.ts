import { Router } from 'express';
import { body } from 'express-validator';
import { authenticate, requireRole } from '../middleware/auth.middleware';
import { validate } from '../middleware/validation.middleware';
import {
  createLog,
  getHostelLogs,
  getLinkedStudentLogs,
  getMyLogs,
} from '../controllers/entryExit.controller';

const router = Router();

router.use(authenticate);

// ─── Manager Routes ─────────────────────────────────────────────────

router.post(
  '/log',
  requireRole('manager'),
  [
    body('studentId')
      .notEmpty()
      .withMessage('studentId is required')
      .isMongoId()
      .withMessage('Invalid student ID'),
    body('type')
      .notEmpty()
      .withMessage('type is required')
      .isIn(['entry', 'exit'])
      .withMessage('Type must be entry or exit'),
    body('method')
      .optional()
      .isIn(['manual', 'qr', 'id_punch'])
      .withMessage('Method must be manual, qr, or id_punch'),
    body('note')
      .optional()
      .trim(),
  ],
  validate,
  createLog,
);

router.get(
  '/hostel/:hostelId',
  requireRole('manager'),
  getHostelLogs,
);

// ─── Parent Routes ──────────────────────────────────────────────────

router.get(
  '/linked/:studentId',
  requireRole('parent'),
  getLinkedStudentLogs,
);

// ─── Student Routes ─────────────────────────────────────────────────

router.get(
  '/my',
  requireRole('student'),
  getMyLogs,
);

export default router;
