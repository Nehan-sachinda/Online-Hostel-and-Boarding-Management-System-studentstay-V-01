import { Router } from 'express';
import { body } from 'express-validator';
import { requireAuth, requireRole } from '../middleware/auth.middleware';
import { validate } from '../middleware/validation.middleware';
import {
  getMyInvoices,
  studentPay,
  getLinkedStudentInvoices,
  parentPay,
  getHostelInvoices,
  recordOfflinePayment,
} from '../controllers/payment.controller';

const router = Router();

// =====================================================================
// STUDENT
// =====================================================================

// GET /api/rent/invoices/my
router.get(
  '/invoices/my',
  requireAuth,
  requireRole('student'),
  getMyInvoices,
);

// POST /api/rent/pay
router.post(
  '/pay',
  requireAuth,
  requireRole('student'),
  validate([
    body('invoiceId').notEmpty().withMessage('invoiceId is required'),
    body('amount').isFloat({ gt: 0 }).withMessage('Amount must be positive'),
    body('method').isIn(['card', 'bank', 'cash']).withMessage('Method must be card, bank, or cash'),
  ]),
  studentPay,
);

// =====================================================================
// PARENT
// =====================================================================

// GET /api/rent/invoices/linked/:studentId
router.get(
  '/invoices/linked/:studentId',
  requireAuth,
  requireRole('parent'),
  getLinkedStudentInvoices,
);

// POST /api/rent/pay-as-parent
router.post(
  '/pay-as-parent',
  requireAuth,
  requireRole('parent'),
  validate([
    body('invoiceId').notEmpty().withMessage('invoiceId is required'),
    body('amount').isFloat({ gt: 0 }).withMessage('Amount must be positive'),
    body('method').isIn(['card', 'bank', 'cash']).withMessage('Method must be card, bank, or cash'),
  ]),
  parentPay,
);

// =====================================================================
// MANAGER
// =====================================================================

// GET /api/rent/hostel/:hostelId
router.get(
  '/hostel/:hostelId',
  requireAuth,
  requireRole('manager'),
  getHostelInvoices,
);

// POST /api/rent/record-offline
router.post(
  '/record-offline',
  requireAuth,
  requireRole('manager'),
  validate([
    body('invoiceId').notEmpty().withMessage('invoiceId is required'),
    body('amount').isFloat({ gt: 0 }).withMessage('Amount must be positive'),
    body('method').optional().isIn(['card', 'bank', 'cash']).withMessage('Method must be card, bank, or cash'),
  ]),
  recordOfflinePayment,
);

export default router;
