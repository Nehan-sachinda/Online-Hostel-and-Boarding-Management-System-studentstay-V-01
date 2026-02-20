import { Request, Response } from 'express';
import mongoose from 'mongoose';
import EntryExitLog from '../models/EntryExitLog';
import Booking from '../models/Booking';
import Hostel from '../models/Hostel';
import GuardianLink from '../models/GuardianLink';

const isObjectId = (v: string): boolean => mongoose.Types.ObjectId.isValid(v);

// ─── Helper: build date-range filter ─────────────────────────────────

const dateFilter = (from?: string, to?: string) => {
  const f: any = {};
  if (from && !isNaN(Date.parse(from as string))) f.$gte = new Date(from as string);
  if (to && !isNaN(Date.parse(to as string))) f.$lte = new Date(to as string);
  return Object.keys(f).length ? f : undefined;
};

// =====================================================================
// MANAGER ENDPOINTS
// =====================================================================

// ─── POST /api/entry-exit/log  (manager — record entry/exit) ────────

export const createLog = async (req: Request, res: Response): Promise<void> => {
  try {
    const managerId = req.user!.id;
    const { studentId, type, method, note } = req.body;

    if (!studentId || !isObjectId(studentId)) {
      res.status(400).json({ success: false, error: 'Valid studentId is required' });
      return;
    }

    if (!['entry', 'exit'].includes(type)) {
      res.status(400).json({ success: false, error: 'Type must be entry or exit' });
      return;
    }

    // Find the student's active checked-in booking
    const activeBooking = await Booking.findOne({
      studentId,
      status: 'checked_in',
    });

    if (!activeBooking) {
      res.status(400).json({
        success: false,
        error: 'Student does not have an active checked-in booking',
      });
      return;
    }

    // Verify manager owns the hostel
    const hostel = await Hostel.findById(activeBooking.hostelId);
    if (!hostel || hostel.managerId.toString() !== managerId) {
      res.status(403).json({ success: false, error: 'You do not manage this hostel' });
      return;
    }

    const log = await EntryExitLog.create({
      studentId,
      hostelId: activeBooking.hostelId,
      type,
      method: method || 'manual',
      note: note || undefined,
    });

    res.status(201).json({
      success: true,
      message: `Student ${type} recorded`,
      data: log,
    });
  } catch (err: any) {
    console.error('createLog error:', err);
    if (err.name === 'ValidationError') {
      const details = Object.values(err.errors).map((e: any) => ({
        field: e.path,
        message: e.message,
      }));
      res.status(400).json({ success: false, error: 'Validation failed', details });
      return;
    }
    res.status(500).json({ success: false, error: 'Server error' });
  }
};

// ─── GET /api/entry-exit/hostel/:hostelId  (manager) ────────────────

export const getHostelLogs = async (req: Request, res: Response): Promise<void> => {
  try {
    const managerId = req.user!.id;
    const { hostelId } = req.params;

    if (!isObjectId(hostelId)) {
      res.status(400).json({ success: false, error: 'Invalid hostel ID' });
      return;
    }

    const hostel = await Hostel.findById(hostelId);
    if (!hostel || hostel.managerId.toString() !== managerId) {
      res.status(403).json({ success: false, error: 'You do not manage this hostel' });
      return;
    }

    const filter: any = { hostelId };
    const { from, to, type } = req.query;
    const range = dateFilter(from as string, to as string);
    if (range) filter.loggedAt = range;
    if (type && typeof type === 'string' && ['entry', 'exit'].includes(type)) {
      filter.type = type;
    }

    const logs = await EntryExitLog.find(filter)
      .populate('studentId', 'fullName email phone')
      .sort({ loggedAt: -1 });

    res.json({ success: true, data: logs });
  } catch (err: any) {
    console.error('getHostelLogs error:', err);
    res.status(500).json({ success: false, error: 'Server error' });
  }
};

// =====================================================================
// PARENT ENDPOINT
// =====================================================================

// ─── GET /api/entry-exit/linked/:studentId  (parent) ────────────────

export const getLinkedStudentLogs = async (req: Request, res: Response): Promise<void> => {
  try {
    const parentId = req.user!.id;
    const { studentId } = req.params;

    if (!isObjectId(studentId)) {
      res.status(400).json({ success: false, error: 'Invalid student ID' });
      return;
    }

    // Verify active guardian link
    const link = await GuardianLink.findOne({
      parentId,
      studentId,
      status: 'active',
    });
    if (!link) {
      res.status(403).json({ success: false, error: 'You are not linked to this student' });
      return;
    }

    const filter: any = { studentId };
    const { from, to } = req.query;
    const range = dateFilter(from as string, to as string);
    if (range) filter.loggedAt = range;

    const logs = await EntryExitLog.find(filter)
      .populate('hostelId', 'name addressText cityArea')
      .sort({ loggedAt: -1 });

    res.json({ success: true, data: logs });
  } catch (err: any) {
    console.error('getLinkedStudentLogs error:', err);
    res.status(500).json({ success: false, error: 'Server error' });
  }
};

// =====================================================================
// STUDENT ENDPOINT
// =====================================================================

// ─── GET /api/entry-exit/my  (student) ──────────────────────────────

export const getMyLogs = async (req: Request, res: Response): Promise<void> => {
  try {
    const studentId = req.user!.id;

    const filter: any = { studentId };
    const { from, to } = req.query;
    const range = dateFilter(from as string, to as string);
    if (range) filter.loggedAt = range;

    const logs = await EntryExitLog.find(filter)
      .populate('hostelId', 'name addressText cityArea')
      .sort({ loggedAt: -1 });

    res.json({ success: true, data: logs });
  } catch (err: any) {
    console.error('getMyLogs error:', err);
    res.status(500).json({ success: false, error: 'Server error' });
  }
};
