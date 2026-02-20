import { Request, Response, NextFunction } from 'express';
import { User } from '../models';
import type { UserRole } from '../models/User';
import { verifyAccessToken } from '../utils/jwt';

// ─── requireAuth ─────────────────────────────────────────────────────
// Reads "Authorization: Bearer <token>", verifies the JWT, loads the
// user from MongoDB, blocks suspended accounts, and attaches req.user.

export const requireAuth = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    // 1. Extract token
    const header = req.headers.authorization;
    if (!header?.startsWith('Bearer ')) {
      res.status(401).json({
        success: false,
        error: 'Authentication required. Provide a Bearer token.',
      });
      return;
    }

    const token = header.slice(7); // strip "Bearer "

    // 2. Verify JWT
    const result = verifyAccessToken(token);
    if (!result.valid) {
      res.status(401).json({
        success: false,
        error: result.error === 'expired' ? 'Token has expired' : 'Invalid token',
      });
      return;
    }

    // 3. Load user from DB
    const user = await User.findById(result.payload.id);
    if (!user) {
      res.status(401).json({
        success: false,
        error: 'User belonging to this token no longer exists',
      });
      return;
    }

    // 4. Block inactive accounts
    if (user.status !== 'active') {
      res.status(403).json({
        success: false,
        error: 'Account is suspended. Contact support.',
      });
      return;
    }

    // 5. Attach user to request (matches Express.Request augmentation)
    req.user = {
      id: user._id.toString(),
      email: user.email,
      fullName: user.fullName,
      role: user.role,
      status: user.status,
    };

    next();
  } catch {
    res.status(401).json({
      success: false,
      error: 'Authentication failed',
    });
  }
};

// ─── requireRole ─────────────────────────────────────────────────────
// Must be used AFTER requireAuth.  Checks req.user.role against an
// allow-list.

export const requireRole = (...roles: UserRole[]) => {
  return (req: Request, res: Response, next: NextFunction): void => {
    if (!req.user) {
      res.status(401).json({
        success: false,
        error: 'Authentication required',
      });
      return;
    }

    if (!roles.includes(req.user.role)) {
      res.status(403).json({
        success: false,
        error: `Access denied. Required role: ${roles.join(' or ')}`,
      });
      return;
    }

    next();
  };
};

// ─── requireAdmin ────────────────────────────────────────────────────
// Convenience middleware for admin-only routes. Use after authenticate.

export const requireAdmin = (req: Request, res: Response, next: NextFunction): void => {
  if (!req.user) {
    res.status(401).json({ success: false, error: 'Authentication required' });
    return;
  }
  if (req.user.role !== 'admin') {
    res.status(403).json({ success: false, error: 'Admin access required' });
    return;
  }
  next();
};

// ── Back-compat aliases (old names used across the codebase) ─────────
export const authenticate = requireAuth;
export const authorize = requireRole;
