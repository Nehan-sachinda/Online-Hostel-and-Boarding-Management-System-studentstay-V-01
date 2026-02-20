import Notification from '../models/Notification';
import mongoose from 'mongoose';

interface NotificationPayload {
  title: string;
  message: string;
  type: 'rent' | 'booking' | 'leave' | 'complaint' | 'system' | 'entry_exit';
  actionUrl?: string;
}

export const notifyUser = async (
  userId: string | mongoose.Types.ObjectId,
  payload: NotificationPayload
) => {
  try {
    await Notification.create({
      userId,
      ...payload,
    });
  } catch (error) {
    console.error('Failed to create notification:', error);
  }
};

export const notifyMany = async (
  userIds: (string | mongoose.Types.ObjectId)[],
  payload: NotificationPayload
) => {
  try {
    const notifications = userIds.map(userId => ({
      userId,
      ...payload,
    }));
    await Notification.insertMany(notifications);
  } catch (error) {
    console.error('Failed to create notifications:', error);
  }
};

// Template helpers for common notification events
export const notificationTemplates = {
  bookingApproved: (hostelName: string, roomNumber: string) => ({
    title: 'Booking Approved',
    message: `Your booking request for ${hostelName} - Room ${roomNumber} has been approved!`,
    type: 'booking' as const,
    actionUrl: '/student/my-bookings',
  }),

  bookingRejected: (hostelName: string, roomNumber: string, reason?: string) => ({
    title: 'Booking Rejected',
    message: `Your booking request for ${hostelName} - Room ${roomNumber} was rejected.${reason ? ` Reason: ${reason}` : ''}`,
    type: 'booking' as const,
    actionUrl: '/student/my-bookings',
  }),

  leaveApprovedByParent: (startDate: Date, endDate: Date) => ({
    title: 'Leave Approved by Parent',
    message: `Your parent has approved your leave request from ${startDate.toLocaleDateString()} to ${endDate.toLocaleDateString()}.`,
    type: 'leave' as const,
    actionUrl: '/student/leave',
  }),

  leaveRejectedByParent: (startDate: Date, endDate: Date) => ({
    title: 'Leave Rejected by Parent',
    message: `Your parent has rejected your leave request from ${startDate.toLocaleDateString()} to ${endDate.toLocaleDateString()}.`,
    type: 'leave' as const,
    actionUrl: '/student/leave',
  }),

  leaveApprovedByManager: (studentName: string, startDate: Date, endDate: Date) => ({
    title: 'Leave Request Approved',
    message: `${studentName}'s leave request from ${startDate.toLocaleDateString()} to ${endDate.toLocaleDateString()} has been approved by the hostel manager.`,
    type: 'leave' as const,
    actionUrl: '/parent/leave',
  }),

  leaveRejectedByManager: (studentName: string, startDate: Date, endDate: Date) => ({
    title: 'Leave Request Rejected',
    message: `${studentName}'s leave request from ${startDate.toLocaleDateString()} to ${endDate.toLocaleDateString()} was rejected by the hostel manager.`,
    type: 'leave' as const,
    actionUrl: '/parent/leave',
  }),

  complaintStatusChanged: (complaintTitle: string, newStatus: string) => ({
    title: 'Complaint Status Updated',
    message: `Your complaint "${complaintTitle}" status has been changed to ${newStatus}.`,
    type: 'complaint' as const,
    actionUrl: '/student/complaints',
  }),

  rentDue: (amount: number, dueDate: Date) => ({
    title: 'Rent Payment Due',
    message: `Your rent payment of ₹${amount} is due on ${dueDate.toLocaleDateString()}.`,
    type: 'rent' as const,
    actionUrl: '/student/payments',
  }),
};
