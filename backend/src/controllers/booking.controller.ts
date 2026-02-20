import { Request, Response } from 'express';
import mongoose from 'mongoose';
import Booking from '../models/Booking';
import Hostel from '../models/Hostel';
import Room from '../models/Room';
import { notifyUser, notificationTemplates } from '../services/notification.service';

// ─── Helpers ─────────────────────────────────────────────────────────

const isObjectId = (v: string): boolean => mongoose.Types.ObjectId.isValid(v);

/**
 * Count bookings that occupy a seat in a room (approved or checked-in).
 */
const activeBookingCount = (roomId: string) =>
  Booking.countDocuments({
    roomId,
    status: { $in: ['approved', 'checked_in'] },
  });

// =====================================================================
// STUDENT ENDPOINTS
// =====================================================================

// ─── POST /api/bookings  (student — request a booking) ──────────────

export const requestBooking = async (req: Request, res: Response): Promise<void> => {
  try {
    const studentId = req.user!.id;
    const { hostelId, roomId } = req.body;

    // --- Validate IDs ---
    if (!hostelId || !isObjectId(hostelId)) {
      res.status(400).json({ success: false, error: 'Valid hostelId is required' });
      return;
    }
    if (!roomId || !isObjectId(roomId)) {
      res.status(400).json({ success: false, error: 'Valid roomId is required' });
      return;
    }

    // --- Check hostel is published ---
    const hostel = await Hostel.findById(hostelId);
    if (!hostel) {
      res.status(404).json({ success: false, error: 'Hostel not found' });
      return;
    }
    if (hostel.status !== 'published') {
      res.status(400).json({ success: false, error: 'This hostel is not accepting bookings' });
      return;
    }

    // --- Check room belongs to hostel & is active ---
    const room = await Room.findById(roomId);
    if (!room || room.hostelId.toString() !== hostelId) {
      res.status(404).json({ success: false, error: 'Room not found in the specified hostel' });
      return;
    }
    if (room.status !== 'active') {
      res.status(400).json({ success: false, error: 'This room is currently under maintenance' });
      return;
    }

    // --- Student must not already be checked-in somewhere ---
    const checkedIn = await Booking.findOne({
      studentId,
      status: 'checked_in',
    });
    if (checkedIn) {
      res.status(409).json({
        success: false,
        error: 'You are already checked in at another hostel. Check out first.',
      });
      return;
    }

    // --- Prevent duplicate pending/approved booking for same room ---
    const existing = await Booking.findOne({
      studentId,
      roomId,
      status: { $in: ['requested', 'approved'] },
    });
    if (existing) {
      res.status(409).json({
        success: false,
        error: 'You already have an active booking request for this room',
      });
      return;
    }

    // --- Room capacity check ---
    const occupied = await activeBookingCount(roomId);
    if (occupied >= room.capacity) {
      res.status(409).json({
        success: false,
        error: 'This room is fully occupied. No available beds.',
      });
      return;
    }

    // --- Create booking ---
    const booking = await Booking.create({
      studentId,
      hostelId,
      roomId,
    });

    res.status(201).json({
      success: true,
      message: 'Booking request submitted',
      data: booking,
    });
  } catch (err: any) {
    console.error('requestBooking error:', err);
    res.status(500).json({ success: false, error: 'Server error' });
  }
};

// ─── GET /api/bookings/my  (student — list my bookings) ─────────────

export const getMyBookings = async (req: Request, res: Response): Promise<void> => {
  try {
    const studentId = req.user!.id;

    const bookings = await Booking.find({ studentId })
      .populate('hostelId', 'name addressText cityArea images')
      .populate('roomId', 'roomNo type priceMonthly')
      .sort({ requestedAt: -1 });

    res.json({ success: true, data: bookings });
  } catch (err: any) {
    console.error('getMyBookings error:', err);
    res.status(500).json({ success: false, error: 'Server error' });
  }
};

// =====================================================================
// MANAGER ENDPOINTS
// =====================================================================

/**
 * Helper: load booking + verify the manager owns the hostel.
 * Returns { booking, hostel } or sends an error response & returns null.
 */
const loadBookingForManager = async (
  req: Request,
  res: Response,
): Promise<{ booking: any; hostel: any } | null> => {
  const { id } = req.params;
  const managerId = req.user!.id;

  if (!isObjectId(id)) {
    res.status(400).json({ success: false, error: 'Invalid booking ID' });
    return null;
  }

  const booking = await Booking.findById(id);
  if (!booking) {
    res.status(404).json({ success: false, error: 'Booking not found' });
    return null;
  }

  const hostel = await Hostel.findById(booking.hostelId);
  if (!hostel || hostel.managerId.toString() !== managerId) {
    res.status(403).json({
      success: false,
      error: 'You do not manage this hostel',
    });
    return null;
  }

  return { booking, hostel };
};

// ─── GET /api/bookings/hostel/:hostelId  (manager) ──────────────────

export const getHostelBookings = async (req: Request, res: Response): Promise<void> => {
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

    const { status } = req.query;
    const filter: any = { hostelId };
    if (status && typeof status === 'string') {
      filter.status = status;
    }

    const bookings = await Booking.find(filter)
      .populate('studentId', 'fullName email phone')
      .populate('roomId', 'roomNo type priceMonthly capacity')
      .sort({ requestedAt: -1 });

    res.json({ success: true, data: bookings });
  } catch (err: any) {
    console.error('getHostelBookings error:', err);
    res.status(500).json({ success: false, error: 'Server error' });
  }
};

// ─── POST /api/bookings/:id/approve  (manager) ─────────────────────

export const approveBooking = async (req: Request, res: Response): Promise<void> => {
  try {
    const result = await loadBookingForManager(req, res);
    if (!result) return;
    const { booking } = result;

    if (booking.status !== 'requested') {
      res.status(400).json({
        success: false,
        error: `Cannot approve a booking with status "${booking.status}"`,
      });
      return;
    }

    // --- Room capacity re-check (race-safe) ---
    const room = await Room.findById(booking.roomId);
    if (!room) {
      res.status(404).json({ success: false, error: 'Room no longer exists' });
      return;
    }
    const occupied = await activeBookingCount(booking.roomId.toString());
    if (occupied >= room.capacity) {
      res.status(409).json({
        success: false,
        error: 'Room is now at full capacity. Cannot approve.',
      });
      return;
    }

    booking.status = 'approved';
    booking.approvedBy = req.user!.id;
    booking.approvedAt = new Date();
    await booking.save();

    // Notify student
    const hostel = await Hostel.findById(booking.hostelId);
    await notifyUser(
      booking.studentId,
      notificationTemplates.bookingApproved(
        hostel?.name || 'Hostel',
        room.roomNo || 'Room'
      )
    );

    res.json({ success: true, message: 'Booking approved', data: booking });
  } catch (err: any) {
    console.error('approveBooking error:', err);
    res.status(500).json({ success: false, error: 'Server error' });
  }
};

// ─── POST /api/bookings/:id/reject  (manager) ──────────────────────

export const rejectBooking = async (req: Request, res: Response): Promise<void> => {
  try {
    const result = await loadBookingForManager(req, res);
    if (!result) return;
    const { booking } = result;

    if (booking.status !== 'requested') {
      res.status(400).json({
        success: false,
        error: `Cannot reject a booking with status "${booking.status}"`,
      });
      return;
    }

    const { reason } = req.body;

    booking.status = 'rejected';
    booking.rejectionReason = reason || undefined;
    await booking.save();

    // Notify student
    const room = await Room.findById(booking.roomId);
    const hostel = await Hostel.findById(booking.hostelId);
    await notifyUser(
      booking.studentId,
      notificationTemplates.bookingRejected(
        hostel?.name || 'Hostel',
        room?.roomNo || 'Room',
        reason
      )
    );

    res.json({ success: true, message: 'Booking rejected', data: booking });
  } catch (err: any) {
    console.error('rejectBooking error:', err);
    res.status(500).json({ success: false, error: 'Server error' });
  }
};

// ─── POST /api/bookings/:id/check-in  (manager) ────────────────────

export const checkIn = async (req: Request, res: Response): Promise<void> => {
  try {
    const result = await loadBookingForManager(req, res);
    if (!result) return;
    const { booking } = result;

    if (booking.status !== 'approved') {
      res.status(400).json({
        success: false,
        error: `Cannot check in a booking with status "${booking.status}". Must be "approved".`,
      });
      return;
    }

    booking.status = 'checked_in';
    booking.checkInAt = new Date();
    await booking.save();

    res.json({ success: true, message: 'Student checked in', data: booking });
  } catch (err: any) {
    console.error('checkIn error:', err);
    res.status(500).json({ success: false, error: 'Server error' });
  }
};

// ─── POST /api/bookings/:id/check-out  (manager) ───────────────────

export const checkOut = async (req: Request, res: Response): Promise<void> => {
  try {
    const result = await loadBookingForManager(req, res);
    if (!result) return;
    const { booking } = result;

    if (booking.status !== 'checked_in') {
      res.status(400).json({
        success: false,
        error: `Cannot check out a booking with status "${booking.status}". Must be "checked_in".`,
      });
      return;
    }

    booking.status = 'checked_out';
    booking.checkOutAt = new Date();
    await booking.save();

    res.json({ success: true, message: 'Student checked out', data: booking });
  } catch (err: any) {
    console.error('checkOut error:', err);
    res.status(500).json({ success: false, error: 'Server error' });
  }
};
