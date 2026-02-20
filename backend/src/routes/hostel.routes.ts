import { Router } from 'express';
import { body } from 'express-validator';
import { requireAuth, requireRole } from '../middleware/auth.middleware';
import { validate } from '../middleware/validation.middleware';
import {
  createHostel,
  updateHostel,
  submitHostel,
  getMyHostels,
  deleteHostel,
  listPublicHostels,
  getPublicHostelDetail,
} from '../controllers/hostel.controller';

const router = Router();

// =====================================================================
// PUBLIC (no auth)
// =====================================================================

// GET /api/hostels/public            → published list with filters
router.get('/public', listPublicHostels);

// GET /api/hostels/public/:id        → published detail + rooms
router.get('/public/:id', getPublicHostelDetail);

// =====================================================================
// MANAGER (requireAuth + manager role)
// =====================================================================

// GET /api/hostels/mine              → manager's own hostels
router.get(
  '/mine',
  requireAuth,
  requireRole('manager'),
  getMyHostels,
);

// POST /api/hostels                  → create draft hostel
router.post(
  '/',
  requireAuth,
  requireRole('manager'),
  validate([
    body('name').trim().notEmpty().withMessage('Name is required'),
    body('addressText').trim().notEmpty().withMessage('Address is required'),
    body('cityArea').trim().notEmpty().withMessage('City / area is required'),
    body('genderType')
      .isIn(['male', 'female', 'mixed'])
      .withMessage('Gender type must be male, female, or mixed'),
    body('description').optional().trim(),
    body('amenities').optional().isArray().withMessage('Amenities must be an array'),
    body('images').optional().isArray().withMessage('Images must be an array'),
    body('location').optional().isObject().withMessage('Location must be a GeoJSON object'),
  ]),
  createHostel,
);

// PATCH /api/hostels/:id             → update own hostel (draft/rejected)
router.patch(
  '/:id',
  requireAuth,
  requireRole('manager'),
  updateHostel,
);

// POST /api/hostels/:id/submit       → submit draft for approval
router.post(
  '/:id/submit',
  requireAuth,
  requireRole('manager'),
  submitHostel,
);

// DELETE /api/hostels/:id            → delete own hostel (draft/rejected)
router.delete(
  '/:id',
  requireAuth,
  requireRole('manager'),
  deleteHostel,
);

export default router;
