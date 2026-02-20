import { Router } from 'express';
import {
  createInvite,
  acceptInvite,
  getLinkedStudents,
  getMyGuardians,
} from '../controllers/guardian.controller';
import { requireAuth, requireRole } from '../middleware/auth.middleware';

const router = Router();

// All guardian routes require authentication
router.use(requireAuth);

// POST /api/guardian/invite  — Student sends invite to a parent
router.post('/invite', requireRole('student'), createInvite);

// POST /api/guardian/accept  — Parent accepts an invite token
router.post('/accept', requireRole('parent'), acceptInvite);

// GET /api/guardian/linked-students  — Parent views linked students
router.get('/linked-students', requireRole('parent'), getLinkedStudents);

// GET /api/guardian/my-guardians  — Student views linked parents
router.get('/my-guardians', requireRole('student'), getMyGuardians);

export default router;
