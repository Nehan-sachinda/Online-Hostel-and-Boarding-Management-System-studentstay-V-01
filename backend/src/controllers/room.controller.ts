import { Request, Response } from 'express';
import mongoose from 'mongoose';
import Hostel from '../models/Hostel';
import Room from '../models/Room';

// ─── Helpers ─────────────────────────────────────────────────────────

const isObjectId = (v: string): boolean => mongoose.Types.ObjectId.isValid(v);

/**
 * Verify the requesting manager owns the hostel and that the hostel
 * is not suspended. Returns the hostel doc on success or sends an
 * error response and returns null.
 */
const verifyHostelOwnership = async (
  hostelId: string,
  userId: string,
  res: Response,
): Promise<InstanceType<typeof Hostel> | null> => {
  if (!isObjectId(hostelId)) {
    res.status(400).json({ success: false, message: 'Invalid hostel ID' });
    return null;
  }

  const hostel = await Hostel.findById(hostelId);
  if (!hostel) {
    res.status(404).json({ success: false, message: 'Hostel not found' });
    return null;
  }

  if (hostel.managerId.toString() !== userId) {
    res.status(403).json({ success: false, message: 'You can only manage rooms in your own hostels' });
    return null;
  }

  if (hostel.status === 'suspended') {
    res.status(400).json({
      success: false,
      message: 'Cannot modify rooms while the hostel is suspended',
    });
    return null;
  }

  return hostel;
};

// =====================================================================
// POST /api/hostels/:hostelId/rooms  — add a room
// =====================================================================

export const addRoom = async (req: Request, res: Response): Promise<void> => {
  try {
    const hostel = await verifyHostelOwnership(
      req.params.hostelId,
      req.user!.id,
      res,
    );
    if (!hostel) return;

    const { roomNo, floor, type, capacity, priceMonthly, status } = req.body;

    const room = await Room.create({
      hostelId: hostel._id,
      roomNo,
      floor: floor || undefined,
      type: type || 'shared',
      capacity,
      priceMonthly,
      status: status || 'active',
    });

    res.status(201).json({
      success: true,
      message: 'Room added',
      data: room,
    });
  } catch (err: any) {
    // Duplicate compound key (hostelId + roomNo)
    if (err.code === 11000) {
      res.status(409).json({
        success: false,
        message: `Room number "${req.body.roomNo}" already exists in this hostel`,
      });
      return;
    }
    console.error('addRoom error:', err);
    res.status(500).json({ success: false, message: 'Failed to add room' });
  }
};

// =====================================================================
// GET /api/hostels/:hostelId/rooms  — list rooms for a hostel
// =====================================================================

export const listRooms = async (req: Request, res: Response): Promise<void> => {
  try {
    const hostel = await verifyHostelOwnership(
      req.params.hostelId,
      req.user!.id,
      res,
    );
    if (!hostel) return;

    const rooms = await Room.find({ hostelId: hostel._id })
      .sort({ roomNo: 1 })
      .lean();

    res.json({ success: true, data: rooms });
  } catch (err) {
    console.error('listRooms error:', err);
    res.status(500).json({ success: false, message: 'Failed to list rooms' });
  }
};

// =====================================================================
// PATCH /api/rooms/:id  — update a room
// =====================================================================

export const updateRoom = async (req: Request, res: Response): Promise<void> => {
  try {
    const { id } = req.params;
    if (!isObjectId(id)) {
      res.status(400).json({ success: false, message: 'Invalid room ID' });
      return;
    }

    const room = await Room.findById(id);
    if (!room) {
      res.status(404).json({ success: false, message: 'Room not found' });
      return;
    }

    // Ownership + suspension check via the parent hostel
    const hostel = await verifyHostelOwnership(
      room.hostelId.toString(),
      req.user!.id,
      res,
    );
    if (!hostel) return;

    // Whitelist updatable fields
    const allowed = ['roomNo', 'floor', 'type', 'capacity', 'priceMonthly', 'status'] as const;
    for (const key of allowed) {
      if (req.body[key] !== undefined) {
        (room as any)[key] = req.body[key];
      }
    }

    await room.save(); // triggers Mongoose validators (min capacity, min price, enum)

    res.json({ success: true, message: 'Room updated', data: room });
  } catch (err: any) {
    if (err.code === 11000) {
      res.status(409).json({
        success: false,
        message: `Room number "${req.body.roomNo}" already exists in this hostel`,
      });
      return;
    }
    if (err.name === 'ValidationError') {
      const details = Object.values(err.errors).map((e: any) => ({
        field: e.path,
        message: e.message,
      }));
      res.status(400).json({ success: false, error: 'Validation failed', details });
      return;
    }
    console.error('updateRoom error:', err);
    res.status(500).json({ success: false, message: 'Failed to update room' });
  }
};

// =====================================================================
// DELETE /api/rooms/:id  — delete a room
// =====================================================================

export const deleteRoom = async (req: Request, res: Response): Promise<void> => {
  try {
    const { id } = req.params;
    if (!isObjectId(id)) {
      res.status(400).json({ success: false, message: 'Invalid room ID' });
      return;
    }

    const room = await Room.findById(id);
    if (!room) {
      res.status(404).json({ success: false, message: 'Room not found' });
      return;
    }

    const hostel = await verifyHostelOwnership(
      room.hostelId.toString(),
      req.user!.id,
      res,
    );
    if (!hostel) return;

    await room.deleteOne();

    res.json({ success: true, message: 'Room deleted' });
  } catch (err) {
    console.error('deleteRoom error:', err);
    res.status(500).json({ success: false, message: 'Failed to delete room' });
  }
};
