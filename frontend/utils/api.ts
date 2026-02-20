const API_BASE_URL = 'http://localhost:5000/api';
const DEFAULT_TIMEOUT_MS = 15000;

// Get stored auth token
const getToken = (): string | null => {
  return localStorage.getItem('token');
};

// Set auth token
export const setToken = (token: string): void => {
  localStorage.setItem('token', token);
};

// Remove auth token
export const removeToken = (): void => {
  localStorage.removeItem('token');
};

// Generic API request helper
async function apiRequest<T = any>(
  endpoint: string,
  options: RequestInit = {}
): Promise<{ success: boolean; data?: T; message?: string; error?: string; details?: any }> {
  const token = getToken();

  const headers: HeadersInit = {
    'Content-Type': 'application/json',
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
    ...options.headers
  };

  try {
    // Avoid indefinite "spinners" when the backend never responds.
    const hasExternalSignal = !!options.signal;
    const controller = hasExternalSignal ? null : new AbortController();
    const timeout = hasExternalSignal
      ? null
      : setTimeout(() => controller!.abort(), DEFAULT_TIMEOUT_MS);

    try {
      const response = await fetch(`${API_BASE_URL}${endpoint}`, {
        ...options,
        headers,
        signal: options.signal ?? controller!.signal,
      });

      // Backend is expected to return JSON, but be defensive to avoid hangs/crashes.
      const contentType = response.headers.get('content-type') || '';
      if (contentType.includes('application/json')) {
        const data = await response.json();
        return data;
      }

      const text = await response.text();
      return {
        success: response.ok,
        data: text as any,
        ...(response.ok ? {} : { error: `Request failed (${response.status})` }),
      };
    } finally {
      if (timeout) clearTimeout(timeout);
    }
  } catch (error) {
    if ((error as any)?.name === 'AbortError') {
      return {
        success: false,
        error: `Request timed out after ${Math.round(DEFAULT_TIMEOUT_MS / 1000)}s. Please try again.`,
      };
    }
    return {
      success: false,
      error: 'Network error. Please check your connection.'
    };
  }
}

// ==========================================
// AUTH API
// ==========================================

export const authAPI = {
  register: (body: {
    email: string;
    password: string;
    role: string;
    fullName: string;
    phone?: string;
    parentEmail?: string;
  }) =>
    apiRequest('/auth/register', {
      method: 'POST',
      body: JSON.stringify(body)
    }),

  login: (email: string, password: string) =>
    apiRequest('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password })
    }),

  getCurrentUser: () => apiRequest('/auth/me'),
};

// ==========================================
// GUARDIAN API
// ==========================================

export const guardianAPI = {
  /** Student creates an invite for a parent */
  createInvite: (parentEmail: string) =>
    apiRequest('/guardian/invite', {
      method: 'POST',
      body: JSON.stringify({ parentEmail }),
    }),

  /** Parent accepts an invite token */
  acceptInvite: (token: string) =>
    apiRequest('/guardian/accept', {
      method: 'POST',
      body: JSON.stringify({ token }),
    }),

  /** Parent fetches their linked students */
  getLinkedStudents: () => apiRequest('/guardian/linked-students'),

  /** Student fetches their linked guardians/parents */
  getMyGuardians: () => apiRequest('/guardian/my-guardians'),
};

// ==========================================
// HOSTEL API (Phase 3)
// ==========================================

export interface PublicHostelParams {
  q?: string;
  cityArea?: string;
  genderType?: string;
  roomType?: string;
  priceMin?: number;
  priceMax?: number;
  amenities?: string;
  sort?: string;
  page?: number;
  limit?: number;
}

export const hostelAPI = {
  // ── Public (no auth) ────────────────────────
  getPublicHostels: (params: PublicHostelParams = {}) => {
    const qs = new URLSearchParams();
    Object.entries(params).forEach(([k, v]) => {
      if (v !== undefined && v !== '' && v !== null) qs.append(k, String(v));
    });
    const query = qs.toString();
    return apiRequest(`/hostels/public${query ? `?${query}` : ''}`);
  },

  getPublicHostelById: (id: string) => apiRequest(`/hostels/public/${id}`),

  // ── Manager (auth) ──────────────────────────
  getMyHostels: () => apiRequest('/hostels/mine'),

  create: (data: any) =>
    apiRequest('/hostels', {
      method: 'POST',
      body: JSON.stringify(data),
    }),

  update: (id: string, data: any) =>
    apiRequest(`/hostels/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(data),
    }),

  submit: (id: string) =>
    apiRequest(`/hostels/${id}/submit`, { method: 'POST' }),

  delete: (id: string) =>
    apiRequest(`/hostels/${id}`, { method: 'DELETE' }),
};

// ==========================================
// ADMIN HOSTEL API
// ==========================================

export const adminHostelAPI = {
  listAll: (status?: string) => {
    const qs = status ? `?status=${encodeURIComponent(status)}` : '';
    return apiRequest(`/admin/hostels${qs}`);
  },

  listPending: () => apiRequest('/admin/hostels/pending'),

  approve: (id: string) => apiRequest(`/admin/hostels/${id}/approve`, { method: 'POST' }),

  reject: (id: string, reason: string) =>
    apiRequest(`/admin/hostels/${id}/reject`, {
      method: 'POST',
      body: JSON.stringify({ reason }),
    }),

  suspend: (id: string, reason?: string) =>
    apiRequest(`/admin/hostels/${id}/suspend`, {
      method: 'POST',
      body: JSON.stringify({ reason }),
    }),

  activate: (id: string) =>
    apiRequest(`/admin/hostels/${id}/activate`, { method: 'POST' }),
};

// ==========================================
// BOOKING API (Phase 4)
// ==========================================

export const bookingAPI = {
  // Student
  getMyBookings: () => apiRequest('/bookings/my'),

  create: (data: { hostelId: string; roomId: string }) =>
    apiRequest('/bookings', {
      method: 'POST',
      body: JSON.stringify(data),
    }),

  // Manager
  getHostelBookings: (hostelId: string, status?: string) => {
    const qs = status ? `?status=${status}` : '';
    return apiRequest(`/bookings/hostel/${hostelId}${qs}`);
  },

  approve: (id: string) =>
    apiRequest(`/bookings/${id}/approve`, { method: 'POST' }),

  reject: (id: string, reason?: string) =>
    apiRequest(`/bookings/${id}/reject`, {
      method: 'POST',
      body: JSON.stringify({ reason }),
    }),

  checkIn: (id: string) =>
    apiRequest(`/bookings/${id}/check-in`, { method: 'POST' }),

  checkOut: (id: string) =>
    apiRequest(`/bookings/${id}/check-out`, { method: 'POST' }),
};

// ==========================================
// RENT / PAYMENT API
// ==========================================

export const rentAPI = {
  // Student
  getMyInvoices: () => apiRequest('/rent/invoices/my'),

  studentPay: (data: { invoiceId: string; amount: number; method: string }) =>
    apiRequest('/rent/pay', {
      method: 'POST',
      body: JSON.stringify(data),
    }),

  // Parent
  getLinkedStudentInvoices: (studentId: string) =>
    apiRequest(`/rent/invoices/linked/${studentId}`),

  parentPay: (data: { invoiceId: string; amount: number; method: string }) =>
    apiRequest('/rent/pay-as-parent', {
      method: 'POST',
      body: JSON.stringify(data),
    }),

  // Manager
  getHostelInvoices: (hostelId: string, params?: { month?: string; status?: string }) => {
    const qs = new URLSearchParams();
    if (params?.month) qs.set('month', params.month);
    if (params?.status) qs.set('status', params.status);
    const q = qs.toString();
    return apiRequest(`/rent/hostel/${hostelId}${q ? `?${q}` : ''}`);
  },

  recordOffline: (data: { invoiceId: string; amount: number; method?: string; note?: string }) =>
    apiRequest('/rent/record-offline', {
      method: 'POST',
      body: JSON.stringify(data),
    }),
};

// ==========================================
// USER API
// ==========================================

export const userAPI = {
  updateMe: (data: any) =>
    apiRequest('/users/me', {
      method: 'PATCH',
      body: JSON.stringify(data)
    }),

  changePassword: (currentPassword: string, newPassword: string) =>
    apiRequest('/users/change-password', {
      method: 'POST',
      body: JSON.stringify({ currentPassword, newPassword })
    }),

  // Admin
  getAllUsers: (params: Record<string, string> = {}) => {
    const qs = new URLSearchParams(params).toString();
    return apiRequest(`/admin/users${qs ? `?${qs}` : ''}`);
  },

  suspendUser: (id: string) =>
    apiRequest(`/admin/users/${id}/suspend`, { method: 'PATCH' }),

  activateUser: (id: string) =>
    apiRequest(`/admin/users/${id}/activate`, { method: 'PATCH' }),
};

// ==========================================
// COMPLAINT API (Phase 6)
// ==========================================

export const complaintAPI = {
  // Student
  create: (data: { category: string; description: string; priority?: string; hostelId?: string; roomId?: string }) =>
    apiRequest('/complaints', {
      method: 'POST',
      body: JSON.stringify(data),
    }),

  getMyComplaints: () => apiRequest('/complaints/my'),

  // Manager
  getHostelComplaints: (hostelId: string, params: Record<string, string> = {}) => {
    const qs = new URLSearchParams(params).toString();
    return apiRequest(`/complaints/hostel/${hostelId}${qs ? `?${qs}` : ''}`);
  },

  update: (id: string, data: { status?: string; assignedTo?: string; managerNotes?: string }) =>
    apiRequest(`/complaints/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(data),
    }),

  // Admin
  getAll: (params: Record<string, string> = {}) => {
    const qs = new URLSearchParams(params).toString();
    return apiRequest(`/complaints/all${qs ? `?${qs}` : ''}`);
  },
};

// ==========================================
// LEAVE API (Phase 6)
// ==========================================

export const leaveAPI = {
  // Student
  create: (data: { fromDate: string; toDate: string; reason: string }) =>
    apiRequest('/leaves', {
      method: 'POST',
      body: JSON.stringify(data),
    }),

  getMyLeaves: () => apiRequest('/leaves/my'),

  // Parent
  getLinkedLeaves: (status?: string) => {
    const qs = status ? `?status=${status}` : '';
    return apiRequest(`/leaves/linked${qs}`);
  },

  parentApprove: (id: string) =>
    apiRequest(`/leaves/${id}/parent-approve`, { method: 'POST' }),

  parentReject: (id: string, reason?: string) =>
    apiRequest(`/leaves/${id}/parent-reject`, {
      method: 'POST',
      body: JSON.stringify({ reason }),
    }),

  // Manager
  getHostelLeaves: (hostelId: string, status?: string) => {
    const qs = status ? `?status=${status}` : '';
    return apiRequest(`/leaves/hostel/${hostelId}${qs}`);
  },

  managerApprove: (id: string) =>
    apiRequest(`/leaves/${id}/manager-approve`, { method: 'POST' }),

  managerReject: (id: string, reason: string) =>
    apiRequest(`/leaves/${id}/manager-reject`, {
      method: 'POST',
      body: JSON.stringify({ reason }),
    }),
};

// ==========================================
// ENTRY/EXIT API (Phase 7)
// ==========================================

export const entryExitAPI = {
  // Manager
  logEntryExit: (data: { studentId: string; type: 'entry' | 'exit'; method?: string; note?: string }) =>
    apiRequest('/entry-exit/log', {
      method: 'POST',
      body: JSON.stringify(data),
    }),

  getHostelLogs: (hostelId: string, params: Record<string, string> = {}) => {
    const qs = new URLSearchParams(params).toString();
    return apiRequest(`/entry-exit/hostel/${hostelId}${qs ? `?${qs}` : ''}`);
  },

  // Parent
  getLinkedStudentLogs: (studentId: string, params: Record<string, string> = {}) => {
    const qs = new URLSearchParams(params).toString();
    return apiRequest(`/entry-exit/linked/${studentId}${qs ? `?${qs}` : ''}`);
  },

  // Student
  getMyLogs: (params: Record<string, string> = {}) => {
    const qs = new URLSearchParams(params).toString();
    return apiRequest(`/entry-exit/my${qs ? `?${qs}` : ''}`);
  },
};

// ==========================================
// ROOM API
// ==========================================

export const roomAPI = {
  // Manager
  listForHostel: (hostelId: string) => apiRequest(`/hostels/${hostelId}/rooms`),

  addToHostel: (
    hostelId: string,
    data: { roomNo: string; type?: 'single' | 'shared' | 'dorm'; capacity: number; priceMonthly: number; floor?: string; status?: 'active' | 'maintenance' }
  ) =>
    apiRequest(`/hostels/${hostelId}/rooms`, {
      method: 'POST',
      body: JSON.stringify(data),
    }),

  update: (
    roomId: string,
    data: { roomNo?: string; type?: 'single' | 'shared' | 'dorm'; capacity?: number; priceMonthly?: number; floor?: string; status?: 'active' | 'maintenance' }
  ) =>
    apiRequest(`/rooms/${roomId}`, {
      method: 'PATCH',
      body: JSON.stringify(data),
    }),

  delete: (roomId: string) => apiRequest(`/rooms/${roomId}`, { method: 'DELETE' }),
};

// ==========================================
// REVIEW API (Phase 8)
// ==========================================

export const reviewAPI = {
  // Student
  create: (data: {
    overallRating: number;
    categoryRatings: {
      cleanliness: number;
      security: number;
      facilities: number;
      management: number;
    };
    comment: string;
    isPublic?: boolean;
  }) =>
    apiRequest('/reviews', {
      method: 'POST',
      body: JSON.stringify(data),
    }),

  // Public
  getPublicHostelReviews: (hostelId: string, sort?: string) => {
    const qs = sort ? `?sort=${sort}` : '';
    return apiRequest(`/reviews/hostel/${hostelId}${qs}`);
  },

  // Manager
  getManagerHostelReviews: (hostelId: string) =>
    apiRequest(`/reviews/hostel/${hostelId}/manage`),

  hideReview: (id: string) =>
    apiRequest(`/reviews/${id}/hide`, { method: 'PATCH' }),

  respondToReview: (id: string, responseText: string) =>
    apiRequest(`/reviews/${id}/respond`, {
      method: 'PATCH',
      body: JSON.stringify({ responseText }),
    }),

  // Admin
  moderateReview: (id: string, moderationStatus: string) =>
    apiRequest(`/reviews/${id}/moderate`, {
      method: 'PATCH',
      body: JSON.stringify({ moderationStatus }),
    }),
};

// ==========================================
// NOTIFICATION API
// ==========================================

export const notificationAPI = {
  getMyNotifications: (page = 1, limit = 20) => {
    const qs = new URLSearchParams({ page: page.toString(), limit: limit.toString() }).toString();
    return apiRequest(`/notifications/my?${qs}`);
  },

  markAsRead: (id: string) =>
    apiRequest(`/notifications/${id}/read`, { method: 'POST' }),

  markAllAsRead: () =>
    apiRequest('/notifications/read-all', { method: 'POST' }),
};

// ==========================================
// ADMIN ANALYTICS API
// ==========================================

export const adminAnalyticsAPI = {
  getOverview: () => apiRequest('/admin/analytics/overview'),

  getHostelAnalytics: () => apiRequest('/admin/analytics/hostels'),

  getRevenueAnalytics: (from?: string, to?: string) => {
    const params: Record<string, string> = {};
    if (from) params.from = from;
    if (to) params.to = to;
    const qs = new URLSearchParams(params).toString();
    return apiRequest(`/admin/analytics/revenue${qs ? `?${qs}` : ''}`);
  },

  getOperationsAnalytics: (from?: string, to?: string) => {
    const params: Record<string, string> = {};
    if (from) params.from = from;
    if (to) params.to = to;
    const qs = new URLSearchParams(params).toString();
    return apiRequest(`/admin/analytics/operations${qs ? `?${qs}` : ''}`);
  },
};

export default apiRequest;
