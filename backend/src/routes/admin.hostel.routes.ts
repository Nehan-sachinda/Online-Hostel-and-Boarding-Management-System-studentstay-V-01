import { Router } from 'express';
import { requireAuth, requireRole } from '../middleware/auth.middleware';
import {
  listAllHostels,
  listPendingHostels,
  approveHostel,
  rejectHostel,
  suspendHostel,
  activateHostel,
} from '../controllers/hostel.controller';

const router = Router();

// All admin hostel routes require auth + admin role
router.use(requireAuth, requireRole('admin'));

// GET  /api/admin/hostels            → list all hostels (optional ?status=)
router.get('/', listAllHostels);

// GET  /api/admin/hostels/pending    → list pending approvals (FIFO)
router.get('/pending', listPendingHostels);

// POST /api/admin/hostels/:id/approve
router.post('/:id/approve', approveHostel);

// POST /api/admin/hostels/:id/reject
router.post('/:id/reject', rejectHostel);

// POST /api/admin/hostels/:id/suspend
router.post('/:id/suspend', suspendHostel);

// POST /api/admin/hostels/:id/activate
router.post('/:id/activate', activateHostel);

export default router;
