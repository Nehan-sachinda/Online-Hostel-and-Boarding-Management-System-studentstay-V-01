import { UserRole, UserStatus } from '../models/User';

declare global {
  namespace Express {
    interface Request {
      /** Populated by `requireAuth` middleware after JWT verification. */
      user?: {
        id: string;
        email: string;
        fullName: string;
        role: UserRole;
        status: UserStatus;
      };
    }
  }
}

// Ensure this file is treated as a module so the augmentation merges correctly.
export {};
