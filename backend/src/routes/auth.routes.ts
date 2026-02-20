import { Router } from 'express';
import { register, login, me } from '../controllers/auth.controller';
import { requireAuth } from '../middleware/auth.middleware';

const router = Router();

// POST /api/auth/register — create a new account (student | parent | manager)
router.post('/register', register);

// POST /api/auth/login — email + password → token
router.post('/login', login);

// GET  /api/auth/me — return the authenticated user
router.get('/me', requireAuth, me);

export default router;
