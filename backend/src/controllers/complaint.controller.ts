import { Request, Response } from 'express';
import mongoose from 'mongoose';
import Complaint from '../models/Complaint';
import Booking from '../models/Booking';
import Hostel from '../models/Hostel';
import { notifyUser, notificationTemplates } from '../services/notification.service';

// ─── Helpers ─────────────────────────────────────────────────────────

const isObjectId = (v: string): boolean => mongoose.Types.ObjectId.isValid(v);

// =====================================================================
// STUDENT ENDPOINTS
// =====================================================================

// ─── POST /api/complaints  (student — create complaint) ─────────────

export const createComplaint = async (req: Request, res: Response): Promise<void> => {
  try {
    const studentId = req.user!.id;
    const { hostelId, roomId, category, description, priority } = req.body;

    // --- Find the student's active checked-in booking ---
    const activeBooking = await Booking.findOne({
      studentId,
      status: 'checked_in',
    });

    if (!activeBooking) {
      res.status(403).json({
        success: false,
        error: 'You must be checked in to a hostel to file a complaint',
      });
      return;
    }

    // --- If hostelId provided, it must match the checked-in hostel ---
    const resolvedHostelId = hostelId || activeBooking.hostelId.toString();

    if (hostelId && activeBooking.hostelId.toString() !== hostelId) {
      res.status(400).json({
        success: false,
        error: 'You can only file complaints for the hostel you are checked in to',
      });
      return;
    }

    // --- Validate optional roomId ---
    if (roomId && !isObjectId(roomId)) {
      res.status(400).json({ success: false, error: 'Invalid room ID' });
      return;
    }

    const complaint = await Complaint.create({
      studentId,
      hostelId: resolvedHostelId,
      roomId: roomId || activeBooking.roomId,
      category,
      description,
      priority: priority || 'medium',
    });

    res.status(201).json({
      success: true,
      message: 'Complaint submitted',
      data: complaint,
    });
  } catch (err: any) {
    console.error('createComplaint error:', err);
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

// ─── GET /api/complaints/my  (student — list own complaints) ────────

export const getMyComplaints = async (req: Request, res: Response): Promise<void> => {
  try {
    const studentId = req.user!.id;

    const complaints = await Complaint.find({ studentId })
      .populate('hostelId', 'name addressText cityArea')
      .populate('roomId', 'roomNo')
      .sort({ createdAt: -1 });

    res.json({ success: true, data: complaints });
  } catch (err: any) {
    console.error('getMyComplaints error:', err);
    res.status(500).json({ success: false, error: 'Server error' });
  }
};

// =====================================================================
// MANAGER ENDPOINTS
// =====================================================================

// ─── GET /api/complaints/hostel/:hostelId  (manager) ────────────────

export const getHostelComplaints = async (req: Request, res: Response): Promise<void> => {
  try {
    const managerId = req.user!.id;
    const { hostelId } = req.params;

    if (!isObjectId(hostelId)) {
      res.status(400).json({ success: false, error: 'Invalid hostel ID' });
      return;
    }

    // Verify ownership
    const hostel = await Hostel.findById(hostelId);
    if (!hostel || hostel.managerId.toString() !== managerId) {
      res.status(403).json({ success: false, error: 'You do not manage this hostel' });
      return;
    }

    // Build filter
    const filter: any = { hostelId };
    const { status, priority, q } = req.query;
    if (status && typeof status === 'string') filter.status = status;
    if (priority && typeof priority === 'string') filter.priority = priority;
    if (q && typeof q === 'string') {
      filter.$or = [
        { category: { $regex: q, $options: 'i' } },
        { description: { $regex: q, $options: 'i' } },
      ];
    }

    const complaints = await Complaint.find(filter)
      .populate('studentId', 'fullName email phone')
      .populate('roomId', 'roomNo')
      .sort({ createdAt: -1 });

    res.json({ success: true, data: complaints });
  } catch (err: any) {
    console.error('getHostelComplaints error:', err);
    res.status(500).json({ success: false, error: 'Server error' });
  }
};

// ─── PATCH /api/complaints/:id  (manager — update complaint) ────────

export const updateComplaint = async (req: Request, res: Response): Promise<void> => {
  try {
    const managerId = req.user!.id;
    const { id } = req.params;

    if (!isObjectId(id)) {
      res.status(400).json({ success: false, error: 'Invalid complaint ID' });
      return;
    }

    const complaint = await Complaint.findById(id);
    if (!complaint) {
      res.status(404).json({ success: false, error: 'Complaint not found' });
      return;
    }

    // Verify manager owns the hostel
    const hostel = await Hostel.findById(complaint.hostelId);
    if (!hostel || hostel.managerId.toString() !== managerId) {
      res.status(403).json({ success: false, error: 'You do not manage this hostel' });
      return;
    }

    const { status, assignedTo, managerNotes } = req.body;

    // Validate status transition
    if (status) {
      const allowed = ['submitted', 'in_progress', 'resolved', 'closed'];
      if (!allowed.includes(status)) {
        res.status(400).json({
          success: false,
          error: `Status must be one of: ${allowed.join(', ')}`,
        });
        return;
      }
      complaint.status = status;

      // Auto-set resolvedAt when transitioning to resolved
      if (status === 'resolved' && !complaint.resolvedAt) {
        complaint.resolvedAt = new Date();
      }
    }

    if (assignedTo !== undefined) complaint.assignedTo = assignedTo;
    if (managerNotes !== undefined) complaint.managerNotes = managerNotes;

    await complaint.save();

    // Notify student of status change
    if (status) {
      await notifyUser(
        complaint.studentId,
        notificationTemplates.complaintStatusChanged(complaint.category, status)
      );
    }

    res.json({
      success: true,
      message: 'Complaint updated',
      data: complaint,
    });
  } catch (err: any) {
    console.error('updateComplaint error:', err);
    res.status(500).json({ success: false, error: 'Server error' });
  }
};

// =====================================================================
// ADMIN ENDPOINTS
// =====================================================================

// ─── GET /api/complaints/all  (admin) ───────────────────────────────

export const getAllComplaints = async (req: Request, res: Response): Promise<void> => {
  try {
    const { status, priority, hostelId } = req.query;
    const filter: any = {};
    if (status && typeof status === 'string') filter.status = status;
    if (priority && typeof priority === 'string') filter.priority = priority;
    if (hostelId && typeof hostelId === 'string' && isObjectId(hostelId)) {
      filter.hostelId = hostelId;
    }

    const complaints = await Complaint.find(filter)
      .populate('studentId', 'fullName email')
      .populate('hostelId', 'name cityArea')
      .populate('roomId', 'roomNo')
      .sort({ createdAt: -1 });

    res.json({ success: true, data: complaints });
  } catch (err: any) {
    console.error('getAllComplaints error:', err);
    res.status(500).json({ success: false, error: 'Server error' });
  }
};
