import React, { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { CreditCard, CalendarDays, Bell, AlertCircle, ChevronRight, Plus, BedDouble, Loader2 } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { bookingAPI, leaveAPI, notificationAPI, rentAPI } from '../../utils/api';
import type { Booking } from '../../types';
import GuardianManagement from '../../components/GuardianManagement';

const StudentDashboard: React.FC = () => {
  const { user } = useAuth();
  const [loading, setLoading] = useState(true);
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [leaveCountMonth, setLeaveCountMonth] = useState(0);
  const [unreadCount, setUnreadCount] = useState(0);
  const [recentNotifications, setRecentNotifications] = useState<any[]>([]);
  const [rentStatus, setRentStatus] = useState<string>('N/A');

  const activeBooking = useMemo(() => {
    const list = bookings || [];
    return (
      list.find((b: any) => b.status === 'checked_in') ||
      list.find((b: any) => b.status === 'approved') ||
      null
    );
  }, [bookings]);

  useEffect(() => {
    (async () => {
      setLoading(true);
      try {
        const [bRes, nRes, lRes, rRes] = await Promise.all([
          bookingAPI.getMyBookings() as any,
          notificationAPI.getMyNotifications(1, 3) as any,
          leaveAPI.getMyLeaves() as any,
          rentAPI.getMyInvoices() as any,
        ]);

        if (bRes?.success) setBookings(bRes.data ?? []);
        if (nRes?.success) {
          setUnreadCount(nRes.data?.unreadCount || 0);
          setRecentNotifications(nRes.data?.notifications || []);
        }
        if (lRes?.success) {
          const now = new Date();
          const month = now.getMonth();
          const year = now.getFullYear();
          const count = (lRes.data ?? []).filter((lr: any) => {
            const dt = new Date(lr.createdAt || lr.fromDate || Date.now());
            return dt.getMonth() === month && dt.getFullYear() === year;
          }).length;
          setLeaveCountMonth(count);
        }
        if (rRes?.success) {
          const invoices = rRes.data ?? [];
          const latest = invoices[0];
          setRentStatus(latest?.status ? String(latest.status).toUpperCase() : invoices.length ? 'DUE' : 'N/A');
        }
      } catch {
        // ignore; page still renders
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  const hostelName = (activeBooking as any)?.hostelId?.name || 'No active hostel';
  const roomNo = (activeBooking as any)?.roomId?.roomNo || 'N/A';

  const stats = [
    { label: 'Rent Status', value: rentStatus, sub: 'Latest invoice', color: 'bg-green-100 text-green-700', icon: CreditCard },
    { label: 'My Room', value: roomNo, sub: hostelName, color: 'bg-blue-100 text-blue-700', icon: BedDouble },
    { label: 'Leave', value: `${leaveCountMonth} Requests`, sub: 'This month', color: 'bg-orange-100 text-orange-700', icon: CalendarDays },
  ];

  return (
    <div className="space-y-8 animate-fade-in">
      <div className="bg-gradient-to-r from-primary-600 to-indigo-700 rounded-3xl p-8 text-white shadow-xl relative overflow-hidden">
        <div className="relative z-10">
          <h1 className="text-3xl font-bold mb-2">Welcome back, {user?.name.split(' ')[0]}!</h1>
          <p className="text-primary-100 mb-6 max-w-lg">
            {activeBooking ? (
              <>You have an active stay at <span className="font-semibold text-white">{hostelName}</span>.</>
            ) : (
              <>You do not have an active stay yet. Browse hostels and request a booking.</>
            )}
          </p>
          <div className="flex flex-wrap gap-3">
            <Link to="/student/payments" className="bg-white/20 backdrop-blur-md hover:bg-white/30 px-5 py-2.5 rounded-lg text-sm font-semibold transition-colors flex items-center gap-2">
              <CreditCard size={16} /> Payments
            </Link>
            <Link to="/student/complaints" className="bg-white/20 backdrop-blur-md hover:bg-white/30 px-5 py-2.5 rounded-lg text-sm font-semibold transition-colors flex items-center gap-2">
              <AlertCircle size={16} /> Report Issue
            </Link>
            <Link to="/student/leave" className="bg-white/20 backdrop-blur-md hover:bg-white/30 px-5 py-2.5 rounded-lg text-sm font-semibold transition-colors flex items-center gap-2">
              <CalendarDays size={16} /> Request Leave
            </Link>
          </div>
        </div>
        <div className="absolute top-0 right-0 w-64 h-64 bg-white/10 rounded-full blur-3xl -mr-16 -mt-16" />
        <div className="absolute bottom-0 right-20 w-32 h-32 bg-indigo-500/30 rounded-full blur-2xl" />
      </div>

      {loading ? (
        <div className="flex justify-center items-center h-40">
          <Loader2 className="animate-spin text-primary-600" size={32} />
        </div>
      ) : (
        <>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {stats.map((stat, idx) => (
              <div key={idx} className="bg-white p-6 rounded-2xl border border-gray-100 shadow-sm flex items-center justify-between hover:shadow-md transition-shadow">
                <div>
                  <p className="text-sm text-gray-500 font-medium mb-1">{stat.label}</p>
                  <h3 className="text-2xl font-bold text-gray-900">{stat.value}</h3>
                  <p className="text-xs text-gray-400 mt-1">{stat.sub}</p>
                </div>
                <div className={`w-12 h-12 rounded-xl flex items-center justify-center ${stat.color}`}>
                  <stat.icon size={24} />
                </div>
              </div>
            ))}
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
            <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-6">
              <div className="flex justify-between items-center mb-6">
                <h3 className="font-bold text-lg text-gray-900 flex items-center gap-2">
                  <Bell size={20} className="text-gray-400" /> Recent Notifications
                </h3>
                <Link to="/student/notifications" className="text-sm text-primary-600 hover:text-primary-700 font-medium">
                  View All
                </Link>
              </div>

              <div className="space-y-4">
                {(recentNotifications || []).length === 0 ? (
                  <p className="text-sm text-gray-500">No notifications.</p>
                ) : (
                  recentNotifications.map((n: any) => (
                    <div key={n._id} className="flex gap-4 p-3 rounded-xl hover:bg-gray-50 transition-colors border border-transparent hover:border-gray-100">
                      <div className={`mt-1 w-2 h-2 rounded-full flex-shrink-0 ${n.isRead ? 'bg-gray-300' : 'bg-primary-600'}`} />
                      <div>
                        <h4 className="text-sm font-semibold text-gray-800">{n.title}</h4>
                        <p className="text-xs text-gray-500 line-clamp-1 mt-0.5">{n.message}</p>
                        <p className="text-[10px] text-gray-400 mt-1">{new Date(n.createdAt).toLocaleString()}</p>
                      </div>
                    </div>
                  ))
                )}
              </div>

              {unreadCount > 0 && <p className="text-xs text-gray-500 mt-4">{unreadCount} unread</p>}
            </div>

            <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-6 flex flex-col">
              <h3 className="font-bold text-lg text-gray-900 mb-4">My Hostel</h3>
              {activeBooking ? (
                <>
                  <div className="flex items-center gap-4 mb-6">
                    <img
                      src={(activeBooking as any).hostelId?.images?.[0]?.url || 'https://picsum.photos/200'}
                      alt={hostelName}
                      className="w-16 h-16 rounded-lg object-cover bg-gray-100"
                    />
                    <div>
                      <h4 className="font-bold text-gray-900">{hostelName}</h4>
                      <p className="text-sm text-gray-500">{(activeBooking as any).hostelId?.addressText}</p>
                    </div>
                  </div>
                  <div className="space-y-3 mt-auto">
                    <Link to="/student/room" className="w-full flex justify-between items-center p-3 rounded-xl bg-gray-50 hover:bg-gray-100 transition-colors text-sm font-medium text-gray-700 group">
                      View Room Details
                      <ChevronRight size={16} className="text-gray-400 group-hover:text-gray-600 transition-colors" />
                    </Link>
                    <Link to="/student/complaints" className="w-full flex justify-between items-center p-3 rounded-xl bg-gray-50 hover:bg-gray-100 transition-colors text-sm font-medium text-gray-700 group">
                      Maintenance Requests
                      <Plus size={16} className="text-gray-400 group-hover:text-gray-600 transition-colors" />
                    </Link>
                  </div>
                </>
              ) : (
                <div className="mt-auto">
                  <p className="text-sm text-gray-500 mb-4">No active stay yet.</p>
                  <Link to="/search" className="inline-flex items-center gap-2 bg-gray-900 text-white px-4 py-2 rounded-lg text-sm font-semibold">
                    Browse Hostels <ChevronRight size={16} />
                  </Link>
                </div>
              )}
            </div>
          </div>

          {/* Guardian Management */}
          <GuardianManagement />
        </>
      )}
    </div>
  );
};

export default StudentDashboard;

