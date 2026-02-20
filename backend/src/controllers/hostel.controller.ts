import { Request, Response } from 'express';
import mongoose from 'mongoose';
import Hostel from '../models/Hostel';
import Room from '../models/Room';

// ─── Helpers ─────────────────────────────────────────────────────────

/** Ensure a string is a valid Mongo ObjectId. */
const isObjectId = (v: string): boolean => mongoose.Types.ObjectId.isValid(v);

// =====================================================================
// MANAGER ENDPOINTS
// =====================================================================

// ─── POST /api/hostels  (manager — create draft) ────────────────────

export const createHostel = async (req: Request, res: Response): Promise<void> => {
  try {
    const managerId = req.user!.id;

    const {
      name,
      description,
      addressText,
      cityArea,
      location,
      genderType,
      amenities,
      images,
    } = req.body;

    const hostel = await Hostel.create({
      name,
      description,
      addressText,
      cityArea,
      location: location ?? { type: 'Point', coordinates: [0, 0] },
      genderType,
      amenities: amenities ?? [],
      images: images ?? [],
      managerId,
      status: 'draft',
    });

    res.status(201).json({
      success: true,
      message: 'Hostel created as draft',
      data: hostel,
    });
  } catch (err: any) {
    console.error('createHostel error:', err);
    res.status(500).json({ success: false, message: 'Failed to create hostel' });
  }
};

// ─── PATCH /api/hostels/:id  (manager — update own, draft/pending) ──

export const updateHostel = async (req: Request, res: Response): Promise<void> => {
  try {
    const { id } = req.params;
    if (!isObjectId(id)) {
      res.status(400).json({ success: false, message: 'Invalid hostel ID' });
      return;
    }

    const hostel = await Hostel.findById(id);
    if (!hostel) {
      res.status(404).json({ success: false, message: 'Hostel not found' });
      return;
    }

    // Ownership check
    if (hostel.managerId.toString() !== req.user!.id) {
      res.status(403).json({ success: false, message: 'You can only edit your own hostels' });
      return;
    }

    // Status check — allow draft, rejected, and published
    if (!['draft', 'rejected', 'published'].includes(hostel.status)) {
      res.status(400).json({
        success: false,
        message: `Cannot edit a hostel with status "${hostel.status}".`,
      });
      return;
    }

    // Whitelist updatable fields
    const allowed = [
      'name', 'description', 'addressText', 'cityArea',
      'location', 'genderType', 'amenities', 'images',
    ] as const;

    for (const key of allowed) {
      if (req.body[key] !== undefined) {
        (hostel as any)[key] = req.body[key];
      }
    }

    // If it was rejected, move back to draft on edit
    if (hostel.status === 'rejected') {
      hostel.status = 'draft';
      hostel.rejectionReason = undefined;
    }

    // If it was published, move to pending (requires re-approval)
    if (hostel.status === 'published') {
      hostel.status = 'pending';
    }

    await hostel.save();

    res.json({ success: true, message: 'Hostel updated', data: hostel });
  } catch (err) {
    console.error('updateHostel error:', err);
    res.status(500).json({ success: false, message: 'Failed to update hostel' });
  }
};

// ─── POST /api/hostels/:id/submit  (manager — submit for approval) ─

export const submitHostel = async (req: Request, res: Response): Promise<void> => {
  try {
    const { id } = req.params;
    if (!isObjectId(id)) {
      res.status(400).json({ success: false, message: 'Invalid hostel ID' });
      return;
    }

    const hostel = await Hostel.findById(id);
    if (!hostel) {
      res.status(404).json({ success: false, message: 'Hostel not found' });
      return;
    }

    if (hostel.managerId.toString() !== req.user!.id) {
      res.status(403).json({ success: false, message: 'You can only submit your own hostels' });
      return;
    }

    if (hostel.status !== 'draft') {
      res.status(400).json({
        success: false,
        message: `Cannot submit a hostel with status "${hostel.status}". Only drafts can be submitted.`,
      });
      return;
    }

    // Basic completeness check
    if (!hostel.name || !hostel.addressText || !hostel.cityArea) {
      res.status(400).json({
        success: false,
        message: 'Hostel must have name, address, and city/area before submitting.',
      });
      return;
    }

    hostel.status = 'pending';
    hostel.rejectionReason = undefined;
    await hostel.save();

    res.json({ success: true, message: 'Hostel submitted for approval', data: hostel });
  } catch (err) {
    console.error('submitHostel error:', err);
    res.status(500).json({ success: false, message: 'Failed to submit hostel' });
  }
};

// ─── GET /api/hostels/mine  (manager — list own hostels) ────────────

export const getMyHostels = async (req: Request, res: Response): Promise<void> => {
  try {
    const hostels = await Hostel.find({ managerId: req.user!.id })
      .sort({ updatedAt: -1 })
      .lean();

    res.json({ success: true, data: hostels });
  } catch (err) {
    console.error('getMyHostels error:', err);
    res.status(500).json({ success: false, message: 'Failed to fetch hostels' });
  }
};

// ─── DELETE /api/hostels/:id  (manager — only draft/rejected) ───────

export const deleteHostel = async (req: Request, res: Response): Promise<void> => {
  try {
    const { id } = req.params;
    if (!isObjectId(id)) {
      res.status(400).json({ success: false, message: 'Invalid hostel ID' });
      return;
    }

    const hostel = await Hostel.findById(id);
    if (!hostel) {
      res.status(404).json({ success: false, message: 'Hostel not found' });
      return;
    }

    if (hostel.managerId.toString() !== req.user!.id) {
      res.status(403).json({ success: false, message: 'You can only delete your own hostels' });
      return;
    }

    if (!['draft', 'rejected'].includes(hostel.status)) {
      res.status(400).json({
        success: false,
        message: `Cannot delete a hostel with status "${hostel.status}". Only draft or rejected hostels can be deleted.`,
      });
      return;
    }

    // Delete rooms associated with this hostel, then the hostel itself
    await Room.deleteMany({ hostelId: hostel._id });
    await hostel.deleteOne();

    res.json({ success: true, message: 'Hostel and its rooms deleted' });
  } catch (err) {
    console.error('deleteHostel error:', err);
    res.status(500).json({ success: false, message: 'Failed to delete hostel' });
  }
};

// =====================================================================
// PUBLIC ENDPOINTS
// =====================================================================

// ─── GET /api/hostels/public  (public — list published, with filters)

export const listPublicHostels = async (req: Request, res: Response): Promise<void> => {
  try {
    const {
      q,
      cityArea,
      genderType,
      roomType,
      priceMin,
      priceMax,
      amenities,
      sort = 'recommended',
      page = '1',
      limit = '12',
    } = req.query as Record<string, string | undefined>;

    const pageNum = Math.max(1, parseInt(page || '1', 10));
    const limitNum = Math.min(50, Math.max(1, parseInt(limit || '12', 10)));
    const skip = (pageNum - 1) * limitNum;

    // ── Build hostel filter ──────────────────────────────────────
    const filter: any = { status: 'published' };

    if (q) {
      filter.name = { $regex: q, $options: 'i' };
    }
    if (cityArea) {
      filter.cityArea = { $regex: cityArea, $options: 'i' };
    }
    if (genderType && ['male', 'female', 'mixed'].includes(genderType)) {
      filter.genderType = genderType;
    }
    if (amenities) {
      const list = amenities.split(',').map((a) => a.trim()).filter(Boolean);
      if (list.length) {
        filter.amenities = { $all: list };
      }
    }

    // ── Room-based filters (roomType / price range) ──────────────
    // If roomType or price filters are set we need to find matching
    // hostel IDs via the Room collection first.
    let hostelIdsFromRoomFilter: string[] | null = null;

    if (roomType || priceMin || priceMax) {
      const roomFilter: any = {};

      if (roomType && ['single', 'shared', 'dorm'].includes(roomType)) {
        roomFilter.type = roomType;
      }
      if (priceMin) roomFilter.priceMonthly = { ...roomFilter.priceMonthly, $gte: Number(priceMin) };
      if (priceMax) roomFilter.priceMonthly = { ...roomFilter.priceMonthly, $lte: Number(priceMax) };

      const matchingRooms = await Room.find(roomFilter).distinct('hostelId');
      hostelIdsFromRoomFilter = matchingRooms.map((id) => id.toString());

      if (hostelIdsFromRoomFilter.length === 0) {
        // No rooms match → return empty result immediately
        res.json({
          success: true,
          data: [],
          pagination: { page: pageNum, limit: limitNum, total: 0, pages: 0 },
        });
        return;
      }
      filter._id = { $in: hostelIdsFromRoomFilter };
    }

    // ── Sort ─────────────────────────────────────────────────────
    let sortObj: Record<string, 1 | -1> = { createdAt: -1 }; // recommended = newest
    if (sort === 'price') {
      sortObj = { 'priceHint': 1, createdAt: -1 }; // placeholder, sort by name
      // True price sort would require aggregation; fall back to newest
      sortObj = { createdAt: -1 };
    }
    // 'rating' placeholder — no rating field yet
    if (sort === 'rating') {
      sortObj = { createdAt: -1 };
    }

    // ── Query ────────────────────────────────────────────────────
    const [hostels, total] = await Promise.all([
      Hostel.find(filter).sort(sortObj).skip(skip).limit(limitNum).lean(),
      Hostel.countDocuments(filter),
    ]);

    // Attach cheapest room price for each hostel (for cards)
    const hostelIds = hostels.map((h) => h._id);
    const cheapestRooms = await Room.aggregate([
      { $match: { hostelId: { $in: hostelIds }, status: 'active' } },
      { $group: { _id: '$hostelId', minPrice: { $min: '$priceMonthly' }, totalRooms: { $sum: 1 } } },
    ]);
    const priceMap = new Map(cheapestRooms.map((r) => [r._id.toString(), r]));

    const data = hostels.map((h) => {
      const rm = priceMap.get((h._id as any).toString());
      return {
        ...h,
        priceFrom: rm?.minPrice ?? null,
        totalRooms: rm?.totalRooms ?? 0,
      };
    });

    res.json({
      success: true,
      data,
      pagination: {
        page: pageNum,
        limit: limitNum,
        total,
        pages: Math.ceil(total / limitNum),
      },
    });
  } catch (err) {
    console.error('listPublicHostels error:', err);
    res.status(500).json({ success: false, message: 'Failed to fetch hostels' });
  }
};

// ─── GET /api/hostels/public/:id  (public — detail + rooms) ─────────

export const getPublicHostelDetail = async (req: Request, res: Response): Promise<void> => {
  try {
    const { id } = req.params;
    if (!isObjectId(id)) {
      res.status(400).json({ success: false, message: 'Invalid hostel ID' });
      return;
    }

    const hostel = await Hostel.findOne({ _id: id, status: 'published' })
      .populate('managerId', 'fullName email phone')
      .lean();

    if (!hostel) {
      res.status(404).json({ success: false, message: 'Hostel not found' });
      return;
    }

    const rooms = await Room.find({ hostelId: id, status: 'active' })
      .sort({ roomNo: 1 })
      .lean();

    res.json({
      success: true,
      data: { ...hostel, rooms },
    });
  } catch (err) {
    console.error('getPublicHostelDetail error:', err);
    res.status(500).json({ success: false, message: 'Failed to fetch hostel details' });
  }
};

// =====================================================================
// ADMIN ENDPOINTS
// =====================================================================

// ─── GET /api/admin/hostels/pending ─────────────────────────────────

export const listPendingHostels = async (_req: Request, res: Response): Promise<void> => {
  try {
    const hostels = await Hostel.find({ status: 'pending' })
      .populate('managerId', 'fullName email phone')
      .sort({ createdAt: 1 }) // oldest first (FIFO queue)
      .lean();

    res.json({ success: true, data: hostels });
  } catch (err) {
    console.error('listPendingHostels error:', err);
    res.status(500).json({ success: false, message: 'Failed to fetch pending hostels' });
  }
};

// ─── POST /api/admin/hostels/:id/approve ────────────────────────────

export const approveHostel = async (req: Request, res: Response): Promise<void> => {
  try {
    const { id } = req.params;
    if (!isObjectId(id)) {
      res.status(400).json({ success: false, message: 'Invalid hostel ID' });
      return;
    }

    const hostel = await Hostel.findById(id);
    if (!hostel) {
      res.status(404).json({ success: false, message: 'Hostel not found' });
      return;
    }

    if (hostel.status !== 'pending') {
      res.status(400).json({
        success: false,
        message: `Cannot approve a hostel with status "${hostel.status}". Only pending hostels can be approved.`,
      });
      return;
    }

    hostel.status = 'published';
    hostel.rejectionReason = undefined;
    await hostel.save();

    res.json({ success: true, message: 'Hostel approved and published', data: hostel });
  } catch (err) {
    console.error('approveHostel error:', err);
    res.status(500).json({ success: false, message: 'Failed to approve hostel' });
  }
};

// ─── POST /api/admin/hostels/:id/reject ─────────────────────────────

export const rejectHostel = async (req: Request, res: Response): Promise<void> => {
  try {
    const { id } = req.params;
    if (!isObjectId(id)) {
      res.status(400).json({ success: false, message: 'Invalid hostel ID' });
      return;
    }

    const { reason } = req.body;
    if (!reason || typeof reason !== 'string' || !reason.trim()) {
      res.status(400).json({ success: false, message: 'Rejection reason is required' });
      return;
    }

    const hostel = await Hostel.findById(id);
    if (!hostel) {
      res.status(404).json({ success: false, message: 'Hostel not found' });
      return;
    }

    if (hostel.status !== 'pending') {
      res.status(400).json({
        success: false,
        message: `Cannot reject a hostel with status "${hostel.status}". Only pending hostels can be rejected.`,
      });
      return;
    }

    hostel.status = 'rejected';
    hostel.rejectionReason = reason.trim();
    await hostel.save();

    res.json({ success: true, message: 'Hostel rejected', data: hostel });
  } catch (err) {
    console.error('rejectHostel error:', err);
    res.status(500).json({ success: false, message: 'Failed to reject hostel' });
  }
};

// ─── POST /api/admin/hostels/:id/suspend ────────────────────────────

export const suspendHostel = async (req: Request, res: Response): Promise<void> => {
  try {
    const { id } = req.params;
    if (!isObjectId(id)) {
      res.status(400).json({ success: false, message: 'Invalid hostel ID' });
      return;
    }

    const hostel = await Hostel.findById(id);
    if (!hostel) {
      res.status(404).json({ success: false, message: 'Hostel not found' });
      return;
    }

    if (hostel.status !== 'published') {
      res.status(400).json({
        success: false,
        message: `Cannot suspend a hostel with status "${hostel.status}". Only published hostels can be suspended.`,
      });
      return;
    }

    hostel.status = 'suspended';
    hostel.rejectionReason = req.body.reason?.trim() || undefined;
    await hostel.save();

    res.json({ success: true, message: 'Hostel suspended', data: hostel });
  } catch (err) {
    console.error('suspendHostel error:', err);
    res.status(500).json({ success: false, message: 'Failed to suspend hostel' });
  }
};

// ─── POST /api/admin/hostels/:id/activate ───────────────────────────

export const activateHostel = async (req: Request, res: Response): Promise<void> => {
  try {
    const { id } = req.params;
    if (!isObjectId(id)) {
      res.status(400).json({ success: false, message: 'Invalid hostel ID' });
      return;
    }

    const hostel = await Hostel.findById(id);
    if (!hostel) {
      res.status(404).json({ success: false, message: 'Hostel not found' });
      return;
    }

    if (hostel.status !== 'suspended') {
      res.status(400).json({
        success: false,
        message: `Cannot activate a hostel with status "${hostel.status}". Only suspended hostels can be re-activated.`,
      });
      return;
    }

    hostel.status = 'published';
    hostel.rejectionReason = undefined;
    await hostel.save();

    res.json({ success: true, message: 'Hostel re-activated and published', data: hostel });
  } catch (err) {
    console.error('activateHostel error:', err);
    res.status(500).json({ success: false, message: 'Failed to activate hostel' });
  }
};

// ─── GET /api/admin/hostels  (admin — list all hostels) ─────────────

export const listAllHostels = async (req: Request, res: Response): Promise<void> => {
  try {
    const { status } = req.query;
    const filter: any = {};
    if (status && typeof status === 'string') {
      filter.status = status;
    }

    const hostels = await Hostel.find(filter)
      .populate('managerId', 'fullName email')
      .sort({ updatedAt: -1 })
      .lean();

    res.json({ success: true, data: hostels });
  } catch (err) {
    console.error('listAllHostels error:', err);
    res.status(500).json({ success: false, message: 'Failed to fetch hostels' });
  }
};
