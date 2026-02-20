import { Request, Response } from 'express';
import mongoose from 'mongoose';
import LeaveRequest from '../models/LeaveRequest';
import Booking from '../models/Booking';
import Hostel from '../models/Hostel';
import GuardianLink from '../models/GuardianLink';
import User from '../models/User';
import { notifyUser, notificationTemplates } from '../services/notification.service';

// ─── Helpers ─────────────────────────────────────────────────────────

const isObjectId = (v: string): boolean => mongoose.Types.ObjectId.isValid(v);

// =====================================================================
// STUDENT ENDPOINTS
// =====================================================================

// ─── POST /api/leaves  (student — create leave request) ─────────────

export const createLeave = async (req: Request, res: Response): Promise<void> => {
  try {
    const studentId = req.user!.id;
    const { fromDate, toDate, reason } = req.body;

    // Validate date ordering
    const from = new Date(fromDate);
    const to = new Date(toDate);
    if (isNaN(from.getTime()) || isNaN(to.getTime())) {
      res.status(400).json({ success: false, error: 'Invalid date format' });
      return;
    }
    if (to <= from) {
      res.status(400).json({ success: false, error: 'toDate must be after fromDate' });
      return;
    }

    // Find active checked-in booking to derive hostelId
    const activeBooking = await Booking.findOne({
      studentId,
      status: 'checked_in',
    });

    if (!activeBooking) {
      res.status(403).json({
        success: false,
        error: 'You must be checked in to a hostel to request leave',
      });
      return;
    }

    const leave = await LeaveRequest.create({
      studentId,
      hostelId: activeBooking.hostelId,
      fromDate: from,
      toDate: to,
      reason,
      status: 'pending_parent',
    });

    res.status(201).json({
      success: true,
      message: 'Leave request submitted — awaiting parent approval',
      data: leave,
    });
  } catch (err: any) {
    console.error('createLeave error:', err);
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

// ─── GET /api/leaves/my  (student — list own leaves) ────────────────

export const getMyLeaves = async (req: Request, res: Response): Promise<void> => {
  try {
    const studentId = req.user!.id;

    const leaves = await LeaveRequest.find({ studentId })
      .populate('hostelId', 'name addressText cityArea')
      .sort({ createdAt: -1 });

    res.json({ success: true, data: leaves });
  } catch (err: any) {
    console.error('getMyLeaves error:', err);
    res.status(500).json({ success: false, error: 'Server error' });
  }
};

// =====================================================================
// PARENT ENDPOINTS
// =====================================================================

// ─── GET /api/leaves/linked  (parent — leaves for linked students) ──

export const getLinkedLeaves = async (req: Request, res: Response): Promise<void> => {
  try {
    const parentId = req.user!.id;

    // Find all actively-linked student IDs
    const links = await GuardianLink.find({ parentId, status: 'active' });
    const studentIds = links.map((l) => l.studentId);

    if (studentIds.length === 0) {
      res.json({ success: true, data: [] });
      return;
    }

    const filter: any = { studentId: { $in: studentIds } };
    const { status } = req.query;
    if (status && typeof status === 'string') filter.status = status;

    const leaves = await LeaveRequest.find(filter)
      .populate('studentId', 'fullName email phone')
      .populate('hostelId', 'name addressText cityArea')
      .sort({ createdAt: -1 });

    res.json({ success: true, data: leaves });
  } catch (err: any) {
    console.error('getLinkedLeaves error:', err);
    res.status(500).json({ success: false, error: 'Server error' });
  }
};

// ─── POST /api/leaves/:id/parent-approve  (parent) ─────────────────

export const parentApprove = async (req: Request, res: Response): Promise<void> => {
  try {
    const parentId = req.user!.id;
    const { id } = req.params;

    if (!isObjectId(id)) {
      res.status(400).json({ success: false, error: 'Invalid leave ID' });
      return;
    }

    const leave = await LeaveRequest.findById(id);
    if (!leave) {
      res.status(404).json({ success: false, error: 'Leave request not found' });
      return;
    }

    // Verify active guardian link
    const link = await GuardianLink.findOne({
      parentId,
      studentId: leave.studentId,
      status: 'active',
    });
    if (!link) {
      res.status(403).json({ success: false, error: 'You are not linked to this student' });
      return;
    }

    // Enforce state machine
    if (leave.status !== 'pending_parent') {
      res.status(400).json({
        success: false,
        error: `Cannot parent-approve a leave with status "${leave.status}"`,
      });
      return;
    }

    leave.parentDecision = 'approved';
    leave.parentDecidedAt = new Date();
    leave.status = 'pending_manager';
    await leave.save();

    // Notify student
    await notifyUser(
      leave.studentId,
      notificationTemplates.leaveApprovedByParent(leave.fromDate, leave.toDate)
    );

    res.json({
      success: true,
      message: 'Leave approved by parent — now pending manager approval',
      data: leave,
    });
  } catch (err: any) {
    console.error('parentApprove error:', err);
    res.status(500).json({ success: false, error: 'Server error' });
  }
};

// ─── POST /api/leaves/:id/parent-reject  (parent) ──────────────────

export const parentReject = async (req: Request, res: Response): Promise<void> => {
  try {
    const parentId = req.user!.id;
    const { id } = req.params;

    if (!isObjectId(id)) {
      res.status(400).json({ success: false, error: 'Invalid leave ID' });
      return;
    }

    const leave = await LeaveRequest.findById(id);
    if (!leave) {
      res.status(404).json({ success: false, error: 'Leave request not found' });
      return;
    }

    // Verify active guardian link
    const link = await GuardianLink.findOne({
      parentId,
      studentId: leave.studentId,
      status: 'active',
    });
    if (!link) {
      res.status(403).json({ success: false, error: 'You are not linked to this student' });
      return;
    }

    // Enforce state machine
    if (leave.status !== 'pending_parent') {
      res.status(400).json({
        success: false,
        error: `Cannot parent-reject a leave with status "${leave.status}"`,
      });
      return;
    }

    leave.parentDecision = 'rejected';
    leave.parentDecidedAt = new Date();
    leave.status = 'rejected';
    leave.rejectionReason = req.body.reason || 'Rejected by parent';
    await leave.save();

    // Notify student
    await notifyUser(
      leave.studentId,
      notificationTemplates.leaveRejectedByParent(leave.fromDate, leave.toDate)
    );

    res.json({
      success: true,
      message: 'Leave rejected by parent',
      data: leave,
    });
  } catch (err: any) {
    console.error('parentReject error:', err);
    res.status(500).json({ success: false, error: 'Server error' });
  }
};

// =====================================================================
// MANAGER ENDPOINTS
// =====================================================================

// ─── GET /api/leaves/hostel/:hostelId  (manager) ────────────────────

export const getHostelLeaves = async (req: Request, res: Response): Promise<void> => {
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

    // Only show pending_manager and later — hide pending_parent from manager
    const filter: any = {
      hostelId,
      status: { $in: ['pending_manager', 'approved', 'rejected'] },
    };

    const { status } = req.query;
    if (status && typeof status === 'string') {
      // If caller filters to a specific status, intersect with allowed
      if (['pending_manager', 'approved', 'rejected'].includes(status)) {
        filter.status = status;
      }
    }

    const leaves = await LeaveRequest.find(filter)
      .populate('studentId', 'fullName email phone')
      .sort({ createdAt: -1 });

    res.json({ success: true, data: leaves });
  } catch (err: any) {
    console.error('getHostelLeaves error:', err);
    res.status(500).json({ success: false, error: 'Server error' });
  }
};

// ─── POST /api/leaves/:id/manager-approve  (manager) ────────────────

export const managerApprove = async (req: Request, res: Response): Promise<void> => {
  try {
    const managerId = req.user!.id;
    const { id } = req.params;

    if (!isObjectId(id)) {
      res.status(400).json({ success: false, error: 'Invalid leave ID' });
      return;
    }

    const leave = await LeaveRequest.findById(id);
    if (!leave) {
      res.status(404).json({ success: false, error: 'Leave request not found' });
      return;
    }

    // Verify manager owns the hostel
    const hostel = await Hostel.findById(leave.hostelId);
    if (!hostel || hostel.managerId.toString() !== managerId) {
      res.status(403).json({ success: false, error: 'You do not manage this hostel' });
      return;
    }

    // Enforce state machine — must be pending_manager (parent already approved)
    if (leave.status !== 'pending_manager') {
      res.status(400).json({
        success: false,
        error: `Cannot manager-approve a leave with status "${leave.status}"`,
      });
      return;
    }

    leave.managerDecision = 'approved';
    leave.managerDecidedAt = new Date();
    leave.status = 'approved';
    await leave.save();

    // Notify student and parent
    const student = await User.findById(leave.studentId);
    const guardianLink = await GuardianLink.findOne({ studentId: leave.studentId, status: 'active' });
    
    await notifyUser(
      leave.studentId,
      notificationTemplates.leaveApprovedByParent(leave.fromDate, leave.toDate)
    );
    
    if (guardianLink) {
      await notifyUser(
        guardianLink.parentId,
        notificationTemplates.leaveApprovedByManager(
          student?.fullName || 'Student',
          leave.fromDate,
          leave.toDate
        )
      );
    }

    res.json({
      success: true,
      message: 'Leave approved by manager',
      data: leave,
    });
  } catch (err: any) {
    console.error('managerApprove error:', err);
    res.status(500).json({ success: false, error: 'Server error' });
  }
};

// ─── POST /api/leaves/:id/manager-reject  (manager) ────────────────

export const managerReject = async (req: Request, res: Response): Promise<void> => {
  try {
    const managerId = req.user!.id;
    const { id } = req.params;

    if (!isObjectId(id)) {
      res.status(400).json({ success: false, error: 'Invalid leave ID' });
      return;
    }

    const leave = await LeaveRequest.findById(id);
    if (!leave) {
      res.status(404).json({ success: false, error: 'Leave request not found' });
      return;
    }

    // Verify manager owns the hostel
    const hostel = await Hostel.findById(leave.hostelId);
    if (!hostel || hostel.managerId.toString() !== managerId) {
      res.status(403).json({ success: false, error: 'You do not manage this hostel' });
      return;
    }

    // Enforce state machine
    if (leave.status !== 'pending_manager') {
      res.status(400).json({
        success: false,
        error: `Cannot manager-reject a leave with status "${leave.status}"`,
      });
      return;
    }

    leave.managerDecision = 'rejected';
    leave.managerDecidedAt = new Date();
    leave.status = 'rejected';
    leave.rejectionReason = req.body.reason || 'Rejected by manager';
    await leave.save();

    // Notify student and parent
    const student = await User.findById(leave.studentId);
    const guardianLink = await GuardianLink.findOne({ studentId: leave.studentId, status: 'active' });
    
    await notifyUser(
      leave.studentId,
      notificationTemplates.leaveRejectedByParent(leave.fromDate, leave.toDate)
    );
    
    if (guardianLink) {
      await notifyUser(
        guardianLink.parentId,
        notificationTemplates.leaveRejectedByManager(
          student?.fullName || 'Student',
          leave.fromDate,
          leave.toDate
        )
      );
    }

    res.json({
      success: true,
      message: 'Leave rejected by manager',
      data: leave,
    });
  } catch (err: any) {
    console.error('managerReject error:', err);
    res.status(500).json({ success: false, error: 'Server error' });
  }
};
