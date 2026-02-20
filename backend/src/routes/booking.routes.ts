import { Router } from 'express';
import { body } from 'express-validator';
import { requireAuth, requireRole } from '../middleware/auth.middleware';
import { validate } from '../middleware/validation.middleware';
import {
  requestBooking,
  getMyBookings,
  getHostelBookings,
  approveBooking,
  rejectBooking,
  checkIn,
  checkOut,
} from '../controllers/booking.controller';

const router = Router();

// =====================================================================
// STUDENT
// =====================================================================

// POST /api/bookings            → request a booking
router.post(
  '/',
  requireAuth,
  requireRole('student'),
  validate([
    body('hostelId').notEmpty().withMessage('hostelId is required'),
    body('roomId').notEmpty().withMessage('roomId is required'),
  ]),
  requestBooking,
);

// GET /api/bookings/my           → list my bookings
router.get(
  '/my',
  requireAuth,
  requireRole('student'),
  getMyBookings,
);

// =====================================================================
// MANAGER
// =====================================================================

// GET /api/bookings/hostel/:hostelId  → list bookings for own hostel
router.get(
  '/hostel/:hostelId',
  requireAuth,
  requireRole('manager'),
  getHostelBookings,
);

// POST /api/bookings/:id/approve
router.post(
  '/:id/approve',
  requireAuth,
  requireRole('manager'),
  approveBooking,
);

// POST /api/bookings/:id/reject
router.post(
  '/:id/reject',
  requireAuth,
  requireRole('manager'),
  validate([
    body('reason').optional().trim(),
  ]),
  rejectBooking,
);

// POST /api/bookings/:id/check-in
router.post(
  '/:id/check-in',
  requireAuth,
  requireRole('manager'),
  checkIn,
);

// POST /api/bookings/:id/check-out
router.post(
  '/:id/check-out',
  requireAuth,
  requireRole('manager'),
  checkOut,
);

export default router;
