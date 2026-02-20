import { Request, Response } from 'express';
import mongoose from 'mongoose';
import User from '../models/User';
import ProfileExtra from '../models/ProfileExtra';

const isObjectId = (v: string): boolean => mongoose.Types.ObjectId.isValid(v);

// =====================================================================
// AUTHENTICATED USER ENDPOINTS
// =====================================================================

// ─── PATCH /api/users/me (update own profile) ──────────────────────

export const updateMyProfile = async (req: Request, res: Response): Promise<void> => {
  try {
    const userId = req.user!.id;
    const { fullName, phone, university, avatarUrl, address, city, state, pincode, dateOfBirth, gender, emergencyContact, preferences } = req.body;

    // Update User model fields
    const updateData: any = {};
    if (fullName !== undefined) updateData.fullName = fullName;
    if (phone !== undefined) updateData.phone = phone;

    if (Object.keys(updateData).length > 0) {
      await User.findByIdAndUpdate(userId, updateData, { runValidators: true });
    }

    // Update or create ProfileExtra
    const extraData: any = {};
    if (university !== undefined) extraData.university = university;
    if (avatarUrl !== undefined) extraData.avatarUrl = avatarUrl;
    if (address !== undefined) extraData.address = address;
    if (city !== undefined) extraData.city = city;
    if (state !== undefined) extraData.state = state;
    if (pincode !== undefined) extraData.pincode = pincode;
    if (dateOfBirth !== undefined) extraData.dateOfBirth = dateOfBirth;
    if (gender !== undefined) extraData.gender = gender;
    if (emergencyContact !== undefined) extraData.emergencyContact = emergencyContact;
    if (preferences !== undefined) extraData.preferences = preferences;

    if (Object.keys(extraData).length > 0) {
      await ProfileExtra.findOneAndUpdate(
        { userId },
        { $set: extraData },
        { upsert: true, runValidators: true }
      );
    }

    // Fetch updated user + profile
    const user = await User.findById(userId).select('-passwordHash');
    const profile = await ProfileExtra.findOne({ userId });

    res.json({
      success: true,
      message: 'Profile updated successfully',
      data: { user, profile },
    });
  } catch (error: any) {
    console.error('updateMyProfile error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to update profile',
      details: error.message,
    });
  }
};

// ─── POST /api/users/change-password ────────────────────────────────

export const changePassword = async (req: Request, res: Response): Promise<void> => {
  try {
    const userId = req.user!.id;
    const { currentPassword, newPassword } = req.body;

    if (!currentPassword || !newPassword) {
      res.status(400).json({
        success: false,
        error: 'Current password and new password are required',
      });
      return;
    }

    if (newPassword.length < 6) {
      res.status(400).json({
        success: false,
        error: 'New password must be at least 6 characters long',
      });
      return;
    }

    // Fetch user with passwordHash
    const user = await User.findById(userId).select('+passwordHash');
    if (!user) {
      res.status(404).json({ success: false, error: 'User not found' });
      return;
    }

    // Verify current password
    const isMatch = await user.comparePassword(currentPassword);
    if (!isMatch) {
      res.status(400).json({
        success: false,
        error: 'Current password is incorrect',
      });
      return;
    }

    // Hash and update new password
    const newPasswordHash = await User.hashPassword(newPassword);
    user.passwordHash = newPasswordHash;
    await user.save();

    res.json({
      success: true,
      message: 'Password changed successfully',
    });
  } catch (error: any) {
    console.error('changePassword error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to change password',
      details: error.message,
    });
  }
};

// =====================================================================
// ADMIN ENDPOINTS
// =====================================================================

// ─── GET /api/admin/users (list users with filters) ────────────────

export const listUsers = async (req: Request, res: Response): Promise<void> => {
  try {
    const { role, status, q, page = '1', limit = '50' } = req.query;

    const filter: any = {};
    if (role) filter.role = role;
    if (status) filter.status = status;
    if (q && typeof q === 'string') {
      filter.$or = [
        { fullName: { $regex: q, $options: 'i' } },
        { email: { $regex: q, $options: 'i' } },
        { phone: { $regex: q, $options: 'i' } },
      ];
    }

    const pageNum = Math.max(1, parseInt(page as string));
    const limitNum = Math.min(100, Math.max(1, parseInt(limit as string)));
    const skip = (pageNum - 1) * limitNum;

    const [users, total] = await Promise.all([
      User.find(filter)
        .select('-passwordHash')
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limitNum)
        .lean(),
      User.countDocuments(filter),
    ]);

    res.json({
      success: true,
      data: {
        users,
        pagination: {
          page: pageNum,
          limit: limitNum,
          total,
          pages: Math.ceil(total / limitNum),
        },
      },
    });
  } catch (error: any) {
    console.error('listUsers error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to fetch users',
      details: error.message,
    });
  }
};

// ─── PATCH /api/admin/users/:id/suspend ─────────────────────────────

export const suspendUser = async (req: Request, res: Response): Promise<void> => {
  try {
    const { id } = req.params;

    if (!isObjectId(id)) {
      res.status(400).json({ success: false, error: 'Invalid user ID' });
      return;
    }

    const user = await User.findById(id).select('-passwordHash');
    if (!user) {
      res.status(404).json({ success: false, error: 'User not found' });
      return;
    }

    // Prevent suspending admins (optional safety check)
    if (user.role === 'admin') {
      res.status(403).json({
        success: false,
        error: 'Cannot suspend admin users',
      });
      return;
    }

    user.status = 'suspended';
    await user.save();

    res.json({
      success: true,
      message: 'User suspended successfully',
      data: user,
    });
  } catch (error: any) {
    console.error('suspendUser error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to suspend user',
      details: error.message,
    });
  }
};

// ─── PATCH /api/admin/users/:id/activate ────────────────────────────

export const activateUser = async (req: Request, res: Response): Promise<void> => {
  try {
    const { id } = req.params;

    if (!isObjectId(id)) {
      res.status(400).json({ success: false, error: 'Invalid user ID' });
      return;
    }

    const user = await User.findById(id).select('-passwordHash');
    if (!user) {
      res.status(404).json({ success: false, error: 'User not found' });
      return;
    }

    user.status = 'active';
    await user.save();

    res.json({
      success: true,
      message: 'User activated successfully',
      data: user,
    });
  } catch (error: any) {
    console.error('activateUser error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to activate user',
      details: error.message,
    });
  }
};
