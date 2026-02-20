/** Hostel from the backend public API */
export interface Hostel {
  _id?: string;          // Mongo ID (from API)
  id: string;            // Alias — mapped from _id for convenience
  name: string;
  description: string;
  addressText: string;
  cityArea: string;
  location: {
    type: 'Point';
    coordinates: [number, number]; // [lng, lat]
  };
  genderType: 'male' | 'female' | 'mixed';
  amenities: string[];
  images: { url: string; key?: string }[];
  managerId: any;
  status: 'draft' | 'pending' | 'published' | 'rejected' | 'suspended';
  rejectionReason?: string;
  // Computed by the public list endpoint
  priceFrom?: number | null;
  totalRooms?: number;
  // Detail endpoint attaches rooms
  rooms?: Room[];
  createdAt?: string;
  updatedAt?: string;
}

export interface Review {
  _id: string;
  id?: string;
  hostelId: string | { _id: string; name: string };
  studentId: string | { _id: string; fullName: string };
  bookingId?: string;
  overallRating: number;
  categoryRatings: {
    cleanliness: number;
    security: number;
    facilities: number;
    management: number;
  };
  comment: string;
  isPublic: boolean;
  moderationStatus: 'approved' | 'pending' | 'hidden';
  managerResponse?: string;
  createdAt?: string;
  updatedAt?: string;
}

export type SortOption = 'price_low' | 'price_high' | 'rating' | 'nearest';

// Student, Parent, Manager & Admin Module Types

export interface User {
  id: string;
  name: string;
  email: string;
  role: 'student' | 'parent' | 'manager' | 'admin';
  avatar: string;
  phone: string;
  // Student Specific
  parentEmail?: string;
  parentPhone?: string;
  university?: string;
  hostelId?: string;
  roomNumber?: string;
  joinDate?: string;
  currentStatus?: 'In' | 'Out';
  lastEntryExit?: string;
  // Parent Specific
  linkedStudentId?: string;
  // Admin Specific
  status?: 'Active' | 'Disabled';
}

export interface Room {
  _id?: string;
  id: string;
  // Backend fields
  hostelId?: string;
  roomNo?: string;
  priceMonthly?: number;
  // Legacy mock fields (kept for manager pages still on mock data)
  number?: string;
  floor?: number | string;
  type: 'Single' | 'Shared' | 'Dorm' | 'single' | 'shared' | 'dorm';
  capacity: number;
  occupied?: number;
  status: string;
  price?: number;
}

export interface Booking {
  _id: string;
  id?: string;
  studentId: string | { _id: string; fullName: string; email: string; phone?: string };
  hostelId: string | { _id: string; name: string; addressText: string; cityArea: string; images: { url: string; key?: string }[] };
  roomId: string | { _id: string; roomNo: string; type: string; priceMonthly: number; capacity?: number };
  status: 'requested' | 'approved' | 'rejected' | 'checked_in' | 'checked_out' | 'cancelled';
  requestedAt: string;
  approvedBy?: string;
  approvedAt?: string;
  rejectionReason?: string;
  checkInAt?: string;
  checkOutAt?: string;
  createdAt?: string;
  updatedAt?: string;
}

export interface Payment {
  id: string;
  month: string;
  amount: number;
  date: string;
  method: 'Card' | 'Bank Transfer' | 'Cash';
  status: 'Paid' | 'Pending' | 'Overdue';
  receiptUrl?: string;
  studentName?: string; // For manager view
  studentId?: string;
  paidBy?: 'Student' | 'Parent';
}

export interface Complaint {
  _id: string;
  id?: string;
  studentId: string | { _id: string; fullName: string; email: string; phone?: string };
  hostelId: string | { _id: string; name: string; addressText: string; cityArea: string };
  roomId?: string | { _id: string; roomNo: string };
  category: string;
  description: string;
  priority: 'low' | 'medium' | 'high';
  status: 'submitted' | 'in_progress' | 'resolved' | 'closed';
  assignedTo?: string;
  managerNotes?: string;
  resolvedAt?: string;
  createdAt?: string;
  updatedAt?: string;
}

export interface LeaveRequest {
  _id: string;
  id?: string;
  studentId: string | { _id: string; fullName: string; email: string; phone?: string };
  hostelId: string | { _id: string; name: string; addressText: string; cityArea: string };
  fromDate: string;
  toDate: string;
  reason: string;
  status: 'pending_parent' | 'pending_manager' | 'approved' | 'rejected';
  parentDecision?: 'approved' | 'rejected';
  parentDecidedAt?: string;
  managerDecision?: 'approved' | 'rejected';
  managerDecidedAt?: string;
  rejectionReason?: string;
  createdAt?: string;
  updatedAt?: string;
}

export interface Notification {
  id: string;
  title: string;
  message: string;
  date: string;
  type: 'info' | 'alert' | 'success';
  isRead: boolean;
}

export interface EntryExitLog {
  _id: string;
  id?: string;
  studentId: string | { _id: string; fullName: string; email: string; phone?: string };
  hostelId: string | { _id: string; name: string; addressText: string; cityArea: string };
  type: 'entry' | 'exit';
  loggedAt: string;
  method: 'manual' | 'qr' | 'id_punch';
  note?: string;
  notificationSent: boolean;
  createdAt?: string;
  updatedAt?: string;
}
