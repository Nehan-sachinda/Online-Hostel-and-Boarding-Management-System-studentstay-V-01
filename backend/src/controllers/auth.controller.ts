import { Request, Response } from 'express';
import { User } from '../models';
import ProfileExtra from '../models/ProfileExtra';
import GuardianInvite from '../models/GuardianInvite';
import { signAccessToken } from '../utils/jwt';
import { hashPassword, verifyPassword } from '../utils/password';
import crypto from 'crypto';

// ─── Helpers ─────────────────────────────────────────────────────────

const ALLOWED_REGISTER_ROLES = ['student', 'parent', 'manager'] as const;

/** Strip sensitive fields and return a plain object safe for JSON. */
const safeUser = (doc: any) => {
  const obj = doc.toObject ? doc.toObject() : { ...doc };
  delete obj.passwordHash;
  delete obj.__v;
  return obj;
};

/** Create a signed JWT for a user document. */
const issueToken = (user: any): string =>
  signAccessToken({
    id: user._id.toString(),
    email: user.email,
    role: user.role,
  });

// ─── POST /api/auth/register ────────────────────────────────────────

export const register = async (req: Request, res: Response): Promise<void> => {
  try {
    const { fullName, email, phone, password, role, parentEmail } = req.body;

    // --- manual validation -------------------------------------------
    const errors: string[] = [];
    if (!fullName || typeof fullName !== 'string' || !fullName.trim()) {
      errors.push('fullName is required');
    }
    if (!email || typeof email !== 'string' || !/^\S+@\S+\.\S+$/.test(email)) {
      errors.push('A valid email is required');
    }
    if (!password || typeof password !== 'string' || password.length < 6) {
      errors.push('Password must be at least 6 characters');
    }
    if (!role || !ALLOWED_REGISTER_ROLES.includes(role)) {
      errors.push('role must be one of: student, parent, manager');
    }
    if (errors.length) {
      res.status(400).json({ success: false, error: 'Validation failed', details: errors });
      return;
    }

    // --- check duplicate ---------------------------------------------
    const exists = await User.findOne({ email: email.toLowerCase().trim() });
    if (exists) {
      res.status(409).json({ success: false, error: 'Email already registered' });
      return;
    }

    // --- create user -------------------------------------------------
    const passwordHash = await hashPassword(password);

    const user = await User.create({
      fullName: fullName.trim(),
      email: email.toLowerCase().trim(),
      phone: phone?.trim() || undefined,
      passwordHash,
      role,
      status: 'active',
    });

    const token = issueToken(user);

    // Auto-create guardian invite if student provides parent email
    let guardianInviteToken: string | undefined;
    if (role === 'student' && parentEmail && typeof parentEmail === 'string') {
      try {
        const inviteToken = crypto.randomBytes(32).toString('base64url');
        const expiresAt = new Date(Date.now() + 72 * 60 * 60 * 1000); // 72 hours

        await GuardianInvite.create({
          studentId: user._id,
          parentEmail: parentEmail.toLowerCase().trim(),
          token: inviteToken,
          expiresAt,
        });

        guardianInviteToken = inviteToken;
        console.log(`Guardian invite created for ${parentEmail}`);
      } catch (inviteErr) {
        // Log error but don't fail registration
        console.error('Failed to create guardian invite:', inviteErr);
      }
    }

    res.status(201).json({
      success: true,
      message: 'Registration successful',
      data: {
        user: safeUser(user),
        token,
        guardianInviteToken, // Include token in response so student can share it
      },
    });
  } catch (err: any) {
    // Mongoose duplicate-key race condition
    if (err.code === 11000) {
      res.status(409).json({ success: false, error: 'Email already registered' });
      return;
    }
    console.error('Register error:', err);
    res.status(500).json({ success: false, error: 'Registration failed' });
  }
};

// ─── POST /api/auth/login ───────────────────────────────────────────

export const login = async (req: Request, res: Response): Promise<void> => {
  try {
    const { email, password } = req.body;

    // --- manual validation -------------------------------------------
    if (!email || !password) {
      res.status(400).json({ success: false, error: 'Email and password are required' });
      return;
    }

    // --- find user (include passwordHash) ----------------------------
    const user = await User.findOne({ email: email.toLowerCase().trim() }).select('+passwordHash');

    if (!user) {
      res.status(401).json({ success: false, error: 'Invalid email or password' });
      return;
    }

    // --- verify password ---------------------------------------------
    const match = await verifyPassword(password, user.passwordHash);
    if (!match) {
      res.status(401).json({ success: false, error: 'Invalid email or password' });
      return;
    }

    // --- check account status ----------------------------------------
    if (user.status !== 'active') {
      res.status(403).json({ success: false, error: 'Account is suspended' });
      return;
    }

    const token = issueToken(user);

    res.json({
      success: true,
      message: 'Login successful',
      data: { user: safeUser(user), token },
    });
  } catch (err) {
    console.error('Login error:', err);
    res.status(500).json({ success: false, error: 'Login failed' });
  }
};

// ─── GET /api/auth/me ───────────────────────────────────────────────

export const me = async (req: Request, res: Response): Promise<void> => {
  try {
    // requireAuth middleware guarantees req.user exists
    if (!req.user) {
      res.status(401).json({ success: false, error: 'Not authenticated' });
      return;
    }

    const user = await User.findById(req.user.id);
    if (!user) {
      res.status(404).json({ success: false, error: 'User not found' });
      return;
    }

    // Fetch ProfileExtra to get university and other extended fields
    const profile = await ProfileExtra.findOne({ userId: req.user.id });
    console.log('🔍 [DEBUG] Profile data for user:', req.user.id);
    console.log('🔍 [DEBUG] Profile found:', profile);
    console.log('🔍 [DEBUG] University value:', profile?.university);

    // Merge user and profile data
    const userData = safeUser(user);
    if (profile) {
      userData.university = profile.university;
      userData.avatarUrl = profile.avatarUrl;
      userData.address = profile.address;
      userData.city = profile.city;
      userData.state = profile.state;
      userData.pincode = profile.pincode;
      userData.dateOfBirth = profile.dateOfBirth;
      userData.gender = profile.gender;
      userData.emergencyContact = profile.emergencyContact;
      userData.preferences = profile.preferences;
    }

    console.log('🔍 [DEBUG] Final userData.university:', userData.university);

    res.json({
      success: true,
      data: { user: userData },
    });
  } catch (err) {
    console.error('Me error:', err);
    res.status(500).json({ success: false, error: 'Failed to fetch user' });
  }
};
