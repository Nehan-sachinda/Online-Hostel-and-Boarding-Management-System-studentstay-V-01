import { Router } from 'express';
import { body } from 'express-validator';
import { requireAuth, requireRole } from '../middleware/auth.middleware';
import { validate } from '../middleware/validation.middleware';
import {
  addRoom,
  listRooms,
  updateRoom,
  deleteRoom,
} from '../controllers/room.controller';

// =====================================================================
// Hostel-scoped routes  →  mounted at /api/hostels/:hostelId/rooms
// =====================================================================

export const hostelRoomRouter = Router({ mergeParams: true }); // gives access to :hostelId

hostelRoomRouter.use(requireAuth, requireRole('manager'));

// POST /api/hostels/:hostelId/rooms
hostelRoomRouter.post(
  '/',
  validate([
    body('roomNo').trim().notEmpty().withMessage('Room number is required'),
    body('type')
      .optional()
      .isIn(['single', 'shared', 'dorm'])
      .withMessage('Type must be single, shared, or dorm'),
    body('capacity')
      .isInt({ min: 1 })
      .withMessage('Capacity must be an integer ≥ 1'),
    body('priceMonthly')
      .isFloat({ min: 0 })
      .withMessage('Monthly price must be a number ≥ 0'),
    body('floor').optional().trim(),
    body('status')
      .optional()
      .isIn(['active', 'maintenance'])
      .withMessage('Status must be active or maintenance'),
  ]),
  addRoom,
);

// GET /api/hostels/:hostelId/rooms
hostelRoomRouter.get('/', listRooms);

// =====================================================================
// Standalone room routes  →  mounted at /api/rooms
// =====================================================================

export const roomRouter = Router();

roomRouter.use(requireAuth, requireRole('manager'));

// PATCH /api/rooms/:id
roomRouter.patch(
  '/:id',
  validate([
    body('roomNo').optional().trim().notEmpty().withMessage('Room number cannot be empty'),
    body('type')
      .optional()
      .isIn(['single', 'shared', 'dorm'])
      .withMessage('Type must be single, shared, or dorm'),
    body('capacity')
      .optional()
      .isInt({ min: 1 })
      .withMessage('Capacity must be an integer ≥ 1'),
    body('priceMonthly')
      .optional()
      .isFloat({ min: 0 })
      .withMessage('Monthly price must be a number ≥ 0'),
    body('floor').optional().trim(),
    body('status')
      .optional()
      .isIn(['active', 'maintenance'])
      .withMessage('Status must be active or maintenance'),
  ]),
  updateRoom,
);

// DELETE /api/rooms/:id
roomRouter.delete('/:id', deleteRoom);
