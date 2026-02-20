import { Request, Response } from 'express';
import { User, Hostel, Booking, Complaint, Review } from '../models';
import RentPayment from '../models/RentPayment';
import LeaveRequest from '../models/LeaveRequest';

// GET /api/admin/analytics/overview
export const getOverview = async (req: Request, res: Response) => {
  try {
    // Total users by role
    const usersByRole = await User.aggregate([
      { $group: { _id: '$role', count: { $sum: 1 } } },
      { $project: { role: '$_id', count: 1, _id: 0 } },
    ]);

    // Total hostels by status
    const hostelsByStatus = await Hostel.aggregate([
      { $group: { _id: '$status', count: { $sum: 1 } } },
      { $project: { status: '$_id', count: 1, _id: 0 } },
    ]);

    // Total bookings by status
    const bookingsByStatus = await Booking.aggregate([
      { $group: { _id: '$status', count: { $sum: 1 } } },
      { $project: { status: '$_id', count: 1, _id: 0 } },
    ]);

    // Total complaints by status
    const complaintsByStatus = await Complaint.aggregate([
      { $group: { _id: '$status', count: { $sum: 1 } } },
      { $project: { status: '$_id', count: 1, _id: 0 } },
    ]);

    // Total revenue estimate (sum of successful rent payments)
    const revenueResult = await RentPayment.aggregate([
      { $match: { status: 'paid' } },
      { $group: { _id: null, total: { $sum: '$amount' } } },
    ]);
    const totalRevenueEstimate = revenueResult[0]?.total || 0;

    res.json({
      success: true,
      data: {
        usersByRole,
        hostelsByStatus,
        bookingsByStatus,
        complaintsByStatus,
        totalRevenueEstimate,
      },
    });
  } catch (error) {
    console.error('Analytics overview error:', error);
    res.status(500).json({ success: false, error: 'Failed to fetch analytics overview' });
  }
};

// GET /api/admin/analytics/hostels
export const getHostelAnalytics = async (req: Request, res: Response) => {
  try {
    const hostels = await Hostel.aggregate([
      {
        $lookup: {
          from: 'bookings',
          localField: '_id',
          foreignField: 'hostelId',
          as: 'bookings',
        },
      },
      {
        $lookup: {
          from: 'complaints',
          localField: '_id',
          foreignField: 'hostelId',
          as: 'complaints',
        },
      },
      {
        $lookup: {
          from: 'reviews',
          localField: '_id',
          foreignField: 'hostelId',
          as: 'reviews',
        },
      },
      {
        $project: {
          hostelId: '$_id',
          name: 1,
          status: 1,
          bookingsCount: { $size: '$bookings' },
          occupancy: {
            $size: {
              $filter: {
                input: '$bookings',
                as: 'booking',
                cond: { $eq: ['$$booking.status', 'checked_in'] },
              },
            },
          },
          complaintsOpenCount: {
            $size: {
              $filter: {
                input: '$complaints',
                as: 'complaint',
                cond: {
                  $in: ['$$complaint.status', ['submitted', 'in_progress']],
                },
              },
            },
          },
          avgRating: { $avg: '$reviews.rating' },
        },
      },
      { $sort: { bookingsCount: -1 } },
    ]);

    res.json({ success: true, data: { hostels } });
  } catch (error) {
    console.error('Hostel analytics error:', error);
    res.status(500).json({ success: false, error: 'Failed to fetch hostel analytics' });
  }
};

// GET /api/admin/analytics/revenue?from&to
export const getRevenueAnalytics = async (req: Request, res: Response): Promise<void> => {
  try {
    const { from, to } = req.query;

    // Validate date parameters
    let matchStage: any = { status: 'paid' };
    if (from || to) {
      matchStage.paidAt = {};
      if (from) {
        const fromDate = new Date(from as string);
        if (isNaN(fromDate.getTime())) {
          res.status(400).json({ success: false, error: 'Invalid "from" date format' });
          return;
        }
        matchStage.paidAt.$gte = fromDate;
      }
      if (to) {
        const toDate = new Date(to as string);
        if (isNaN(toDate.getTime())) {
          res.status(400).json({ success: false, error: 'Invalid "to" date format' });
          return;
        }
        matchStage.paidAt.$lte = toDate;
      }
    }

    const revenueByMonth = await RentPayment.aggregate([
      { $match: matchStage },
      {
        $group: {
          _id: {
            year: { $year: '$paidAt' },
            month: { $month: '$paidAt' },
          },
          totalRevenue: { $sum: '$amount' },
          count: { $sum: 1 },
        },
      },
      {
        $project: {
          _id: 0,
          year: '$_id.year',
          month: '$_id.month',
          totalRevenue: 1,
          count: 1,
        },
      },
      { $sort: { year: 1, month: 1 } },
    ]);

    res.json({ success: true, data: { revenueByMonth } });
  } catch (error) {
    console.error('Revenue analytics error:', error);
    res.status(500).json({ success: false, error: 'Failed to fetch revenue analytics' });
  }
};

// GET /api/admin/analytics/operations?from&to
export const getOperationsAnalytics = async (req: Request, res: Response): Promise<void> => {
  try {
    const { from, to } = req.query;

    // Build date filter
    let dateFilter: any = {};
    if (from || to) {
      if (from) {
        const fromDate = new Date(from as string);
        if (isNaN(fromDate.getTime())) {
          res.status(400).json({ success: false, error: 'Invalid "from" date format' });
          return;
        }
        dateFilter.$gte = fromDate;
      }
      if (to) {
        const toDate = new Date(to as string);
        if (isNaN(toDate.getTime())) {
          res.status(400).json({ success: false, error: 'Invalid "to" date format' });
          return;
        }
        dateFilter.$lte = toDate;
      }
    }

    // Complaint resolution time average
    const complaintMatchStage: any = { status: 'resolved', resolvedAt: { $exists: true } };
    if (Object.keys(dateFilter).length > 0) {
      complaintMatchStage.resolvedAt = { ...complaintMatchStage.resolvedAt, ...dateFilter };
    }

    const complaintResolution = await Complaint.aggregate([
      { $match: complaintMatchStage },
      {
        $project: {
          resolutionTimeMs: {
            $subtract: ['$resolvedAt', '$createdAt'],
          },
        },
      },
      {
        $group: {
          _id: null,
          avgResolutionTimeMs: { $avg: '$resolutionTimeMs' },
          count: { $sum: 1 },
        },
      },
    ]);

    const avgComplaintResolutionTimeMs = complaintResolution[0]?.avgResolutionTimeMs || 0;
    const avgComplaintResolutionTimeHours = avgComplaintResolutionTimeMs / (1000 * 60 * 60);
    const resolvedComplaintsCount = complaintResolution[0]?.count || 0;

    // Leave approvals count
    const leaveMatchStage: any = { status: 'approved' };
    if (Object.keys(dateFilter).length > 0) {
      leaveMatchStage.managerDecidedAt = dateFilter;
    }

    const leaveApprovals = await LeaveRequest.aggregate([
      { $match: leaveMatchStage },
      { $count: 'count' },
    ]);
    const leaveApprovalsCount = leaveApprovals[0]?.count || 0;

    // Leave rejections count (optional)
    const leaveRejectionsMatchStage: any = { status: 'rejected' };
    if (Object.keys(dateFilter).length > 0) {
      leaveRejectionsMatchStage.$or = [
        { parentDecidedAt: dateFilter },
        { managerDecidedAt: dateFilter },
      ];
    }

    const leaveRejections = await LeaveRequest.aggregate([
      { $match: leaveRejectionsMatchStage },
      { $count: 'count' },
    ]);
    const leaveRejectionsCount = leaveRejections[0]?.count || 0;

    res.json({
      success: true,
      data: {
        complaints: {
          avgResolutionTimeHours: Math.round(avgComplaintResolutionTimeHours * 100) / 100,
          resolvedCount: resolvedComplaintsCount,
        },
        leaves: {
          approvalsCount: leaveApprovalsCount,
          rejectionsCount: leaveRejectionsCount,
        },
      },
    });
  } catch (error) {
    console.error('Operations analytics error:', error);
    res.status(500).json({ success: false, error: 'Failed to fetch operations analytics' });
  }
};
