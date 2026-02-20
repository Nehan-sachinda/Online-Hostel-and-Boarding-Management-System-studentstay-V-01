import { Request, Response } from 'express';
import mongoose from 'mongoose';
import Review from '../models/Review';
import Booking from '../models/Booking';
import Hostel from '../models/Hostel';

const isObjectId = (v: string): boolean => mongoose.Types.ObjectId.isValid(v);

// =====================================================================
// STUDENT ENDPOINTS
// =====================================================================

// ─── POST /api/reviews (student — create review) ────────────────────

export const createReview = async (req: Request, res: Response): Promise<void> => {
  try {
    const studentId = req.user!.id;
    const { overallRating, categoryRatings, comment, isPublic } = req.body;

    // Find student's current checked-in booking
    const activeBooking = await Booking.findOne({
      studentId,
      status: 'checked_in',
    });

    if (!activeBooking) {
      res.status(400).json({
        success: false,
        error: 'You must have an active checked-in booking to leave a review',
      });
      return;
    }

    const hostelId = activeBooking.hostelId;

    // Check if student already reviewed this hostel
    const existingReview = await Review.findOne({ hostelId, studentId });
    if (existingReview) {
      res.status(400).json({
        success: false,
        error: 'You have already reviewed this hostel',
      });
      return;
    }

    const review = await Review.create({
      hostelId,
      studentId,
      bookingId: activeBooking._id,
      overallRating,
      categoryRatings,
      comment,
      isPublic: isPublic !== undefined ? isPublic : true,
      moderationStatus: 'approved',
    });

    const populated = await Review.findById(review._id)
      .populate('studentId', 'fullName')
      .populate('hostelId', 'name');

    res.status(201).json({
      success: true,
      message: 'Review created successfully',
      data: populated,
    });
  } catch (error: any) {
    console.error('createReview error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to create review',
      details: error.message,
    });
  }
};

// =====================================================================
// PUBLIC ENDPOINTS
// =====================================================================

// ─── GET /api/reviews/hostel/:hostelId (public — list approved reviews) ─

export const getPublicHostelReviews = async (req: Request, res: Response): Promise<void> => {
  try {
    const { hostelId } = req.params;
    const { sort = 'most_recent' } = req.query;

    if (!isObjectId(hostelId)) {
      res.status(400).json({ success: false, error: 'Invalid hostelId' });
      return;
    }

    // Filter: public and approved only
    const filter = {
      hostelId,
      isPublic: true,
      moderationStatus: 'approved',
    };

    // Sorting
    let sortOption: any = { createdAt: -1 }; // most_recent
    if (sort === 'highest') sortOption = { overallRating: -1, createdAt: -1 };
    if (sort === 'lowest') sortOption = { overallRating: 1, createdAt: -1 };

    const reviews = await Review.find(filter)
      .sort(sortOption)
      .populate('studentId', 'fullName')
      .lean();

    // Calculate rating summary
    const allRatings = reviews.map((r) => r.overallRating);
    const total = allRatings.length;
    const avgRating = total > 0 ? allRatings.reduce((a, b) => a + b, 0) / total : 0;

    // Breakdown by rating (1-5)
    const breakdown: Record<number, number> = { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 };
    allRatings.forEach((r) => {
      breakdown[r] = (breakdown[r] || 0) + 1;
    });

    res.json({
      success: true,
      data: {
        reviews,
        summary: {
          avgRating: Math.round(avgRating * 10) / 10,
          total,
          breakdown,
        },
      },
    });
  } catch (error: any) {
    console.error('getPublicHostelReviews error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to fetch reviews',
      details: error.message,
    });
  }
};

// =====================================================================
// MANAGER ENDPOINTS
// =====================================================================

// ─── GET /api/reviews/hostel/:hostelId/manage (manager — all reviews) ─

export const getManagerHostelReviews = async (req: Request, res: Response): Promise<void> => {
  try {
    const managerId = req.user!.id;
    const { hostelId } = req.params;

    if (!isObjectId(hostelId)) {
      res.status(400).json({ success: false, error: 'Invalid hostelId' });
      return;
    }

    // Verify hostel ownership
    const hostel = await Hostel.findOne({ _id: hostelId, managerId });
    if (!hostel) {
      res.status(403).json({
        success: false,
        error: 'You do not have permission to manage this hostel',
      });
      return;
    }

    const reviews = await Review.find({ hostelId })
      .sort({ createdAt: -1 })
      .populate('studentId', 'fullName email')
      .populate('bookingId', 'roomId status')
      .lean();

    res.json({ success: true, data: reviews });
  } catch (error: any) {
    console.error('getManagerHostelReviews error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to fetch reviews',
      details: error.message,
    });
  }
};

// ─── PATCH /api/reviews/:id/hide (manager — hide review) ────────────

export const hideReview = async (req: Request, res: Response): Promise<void> => {
  try {
    const managerId = req.user!.id;
    const { id } = req.params;

    if (!isObjectId(id)) {
      res.status(400).json({ success: false, error: 'Invalid review ID' });
      return;
    }

    const review = await Review.findById(id);
    if (!review) {
      res.status(404).json({ success: false, error: 'Review not found' });
      return;
    }

    // Verify hostel ownership
    const hostel = await Hostel.findOne({ _id: review.hostelId, managerId });
    if (!hostel) {
      res.status(403).json({
        success: false,
        error: 'You do not have permission to manage this review',
      });
      return;
    }

    review.moderationStatus = 'hidden';
    await review.save();

    res.json({
      success: true,
      message: 'Review hidden successfully',
      data: review,
    });
  } catch (error: any) {
    console.error('hideReview error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to hide review',
      details: error.message,
    });
  }
};

// ─── PATCH /api/reviews/:id/respond (manager — add response) ────────

export const respondToReview = async (req: Request, res: Response): Promise<void> => {
  try {
    const managerId = req.user!.id;
    const { id } = req.params;
    const { responseText } = req.body;

    if (!isObjectId(id)) {
      res.status(400).json({ success: false, error: 'Invalid review ID' });
      return;
    }

    if (!responseText || typeof responseText !== 'string' || responseText.trim().length === 0) {
      res.status(400).json({ success: false, error: 'Response text is required' });
      return;
    }

    const review = await Review.findById(id);
    if (!review) {
      res.status(404).json({ success: false, error: 'Review not found' });
      return;
    }

    // Verify hostel ownership
    const hostel = await Hostel.findOne({ _id: review.hostelId, managerId });
    if (!hostel) {
      res.status(403).json({
        success: false,
        error: 'You do not have permission to respond to this review',
      });
      return;
    }

    review.managerResponse = responseText.trim();
    await review.save();

    const populated = await Review.findById(review._id)
      .populate('studentId', 'fullName')
      .populate('hostelId', 'name');

    res.json({
      success: true,
      message: 'Response added successfully',
      data: populated,
    });
  } catch (error: any) {
    console.error('respondToReview error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to respond to review',
      details: error.message,
    });
  }
};

// =====================================================================
// ADMIN ENDPOINTS
// =====================================================================

// ─── PATCH /api/reviews/:id/moderate (admin — change status) ────────

export const moderateReview = async (req: Request, res: Response): Promise<void> => {
  try {
    const { id } = req.params;
    const { moderationStatus } = req.body;

    if (!isObjectId(id)) {
      res.status(400).json({ success: false, error: 'Invalid review ID' });
      return;
    }

    if (!['approved', 'pending', 'hidden'].includes(moderationStatus)) {
      res.status(400).json({
        success: false,
        error: 'Invalid moderation status. Must be approved, pending, or hidden',
      });
      return;
    }

    const review = await Review.findByIdAndUpdate(
      id,
      { moderationStatus },
      { new: true, runValidators: true }
    )
      .populate('studentId', 'fullName email')
      .populate('hostelId', 'name');

    if (!review) {
      res.status(404).json({ success: false, error: 'Review not found' });
      return;
    }

    res.json({
      success: true,
      message: 'Review moderation status updated',
      data: review,
    });
  } catch (error: any) {
    console.error('moderateReview error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to moderate review',
      details: error.message,
    });
  }
};
