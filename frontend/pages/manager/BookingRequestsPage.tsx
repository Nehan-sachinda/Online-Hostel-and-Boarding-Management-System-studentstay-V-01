import React, { useEffect, useState, useCallback } from 'react';
import { bookingAPI, hostelAPI } from '../../utils/api';
import { Booking } from '../../types';
import { Check, X, Clock, User, Loader2, LogIn, LogOut, AlertCircle } from 'lucide-react';

const statusLabel = (s: Booking['status']) => {
  switch (s) {
    case 'requested': return 'Pending';
    case 'approved': return 'Approved';
    case 'rejected': return 'Rejected';
    case 'checked_in': return 'Checked In';
    case 'checked_out': return 'Checked Out';
    case 'cancelled': return 'Cancelled';
    default: return s;
  }
};

const statusStyle = (s: Booking['status']) => {
  switch (s) {
    case 'approved': return 'bg-green-100 text-green-700';
    case 'rejected':
    case 'cancelled': return 'bg-red-100 text-red-700';
    case 'checked_in': return 'bg-blue-100 text-blue-700';
    case 'checked_out': return 'bg-gray-100 text-gray-600';
    default: return 'bg-yellow-100 text-yellow-700';
  }
};

const BookingRequestsPage: React.FC = () => {
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [hostels, setHostels] = useState<{ _id: string; name: string }[]>([]);
  const [selectedHostel, setSelectedHostel] = useState('');
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState<string | null>(null);
  const [rejectId, setRejectId] = useState<string | null>(null);
  const [rejectReason, setRejectReason] = useState('');

  // Load manager's hostels on mount
  useEffect(() => {
    hostelAPI.getMyHostels()
      .then((res: any) => {
        const list = res.data ?? [];
        setHostels(list);
        if (list.length > 0) setSelectedHostel(list[0]._id);
      })
      .catch(() => setHostels([]))
      .finally(() => setLoading(false));
  }, []);

  // Fetch bookings when selected hostel changes
  const fetchBookings = useCallback(async () => {
    if (!selectedHostel) return;
    setLoading(true);
    try {
      const res: any = await bookingAPI.getHostelBookings(selectedHostel);
      setBookings(res.data ?? []);
    } catch {
      setBookings([]);
    } finally {
      setLoading(false);
    }
  }, [selectedHostel]);

  useEffect(() => {
    fetchBookings();
  }, [fetchBookings]);

  // Actions
  const handleApprove = async (id: string) => {
    setActionLoading(id);
    try {
      await bookingAPI.approve(id);
      await fetchBookings();
    } catch (err: any) {
      alert(err?.error || 'Failed to approve');
    } finally {
      setActionLoading(null);
    }
  };

  const handleReject = async () => {
    if (!rejectId) return;
    setActionLoading(rejectId);
    try {
      await bookingAPI.reject(rejectId, rejectReason || undefined);
      setRejectId(null);
      setRejectReason('');
      await fetchBookings();
    } catch (err: any) {
      alert(err?.error || 'Failed to reject');
    } finally {
      setActionLoading(null);
    }
  };

  const handleCheckIn = async (id: string) => {
    setActionLoading(id);
    try {
      await bookingAPI.checkIn(id);
      await fetchBookings();
    } catch (err: any) {
      alert(err?.error || 'Failed to check in');
    } finally {
      setActionLoading(null);
    }
  };

  const handleCheckOut = async (id: string) => {
    setActionLoading(id);
    try {
      await bookingAPI.checkOut(id);
      await fetchBookings();
    } catch (err: any) {
      alert(err?.error || 'Failed to check out');
    } finally {
      setActionLoading(null);
    }
  };

  return (
    <div className="space-y-6 animate-fade-in">
       <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
         <div>
           <h1 className="text-2xl font-bold text-gray-900">Booking Requests</h1>
           <p className="text-gray-500 text-sm">Approve or reject incoming student applications.</p>
         </div>

         {hostels.length > 1 && (
           <select
             value={selectedHostel}
             onChange={(e) => setSelectedHostel(e.target.value)}
             className="border border-gray-300 rounded-lg px-3 py-2 text-sm bg-white"
             title="Filter booking requests"
           >
             {hostels.map((h) => (
               <option key={h._id} value={h._id}>{h.name}</option>
             ))}
           </select>
         )}
       </div>

       {loading ? (
         <div className="flex justify-center py-20"><Loader2 className="animate-spin text-primary-600" size={32} /></div>
       ) : bookings.length === 0 ? (
         <div className="text-center py-20 bg-white rounded-xl border border-dashed border-gray-300">
            <p className="text-gray-500">No booking requests for this hostel.</p>
         </div>
       ) : (
         <div className="grid grid-cols-1 gap-4">
            {bookings.map(booking => {
              const student = typeof booking.studentId === 'object' ? booking.studentId : null;
              const room = typeof booking.roomId === 'object' ? booking.roomId : null;
              const studentName = student?.fullName ?? 'Student';
              const roomLabel = room ? `${room.type} — Room ${room.roomNo}` : 'Room';
              const isActioning = actionLoading === booking._id;

              return (
                <div key={booking._id} className="bg-white rounded-xl border border-gray-200 p-6 shadow-sm flex flex-col md:flex-row gap-6 justify-between items-center">
                   <div className="flex gap-4 items-center w-full">
                      <div className="w-12 h-12 bg-primary-50 rounded-full flex items-center justify-center text-primary-600">
                         <User size={24} />
                      </div>
                      <div>
                         <h3 className="font-bold text-gray-900 text-lg">{studentName}</h3>
                         <p className="text-sm text-gray-500">Requested: {roomLabel}</p>
                         {room?.priceMonthly != null && (
                           <p className="text-xs text-gray-400">LKR {room.priceMonthly.toLocaleString()} / month</p>
                         )}
                         <div className="flex items-center gap-2 mt-1 text-xs text-gray-400">
                            <Clock size={12} /> {new Date(booking.requestedAt).toLocaleDateString()}
                         </div>
                      </div>
                   </div>

                   <div className="flex items-center gap-6 w-full md:w-auto justify-between md:justify-end">
                       <div className="text-right">
                          <p className="text-xs text-gray-500 uppercase font-semibold">Status</p>
                          <span className={`inline-flex px-2 py-0.5 rounded text-xs font-bold ${statusStyle(booking.status)}`}>
                             {statusLabel(booking.status)}
                          </span>
                       </div>

                       <div className="flex gap-2">
                         {booking.status === 'requested' && (
                           <>
                             <button
                               disabled={isActioning}
                               onClick={() => { setRejectId(booking._id); setRejectReason(''); }}
                               className="p-2 bg-red-50 text-red-600 rounded-lg hover:bg-red-100 transition-colors disabled:opacity-50"
                               title="Reject"
                             >
                               <X size={20} />
                             </button>
                             <button
                               disabled={isActioning}
                               onClick={() => handleApprove(booking._id)}
                               className="px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors font-medium flex items-center gap-2 shadow-md disabled:opacity-50"
                             >
                               {isActioning ? <Loader2 size={18} className="animate-spin" /> : <Check size={18} />} Approve
                             </button>
                           </>
                         )}

                         {booking.status === 'approved' && (
                           <button
                             disabled={isActioning}
                             onClick={() => handleCheckIn(booking._id)}
                             className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors font-medium flex items-center gap-2 shadow-md disabled:opacity-50"
                           >
                             {isActioning ? <Loader2 size={18} className="animate-spin" /> : <LogIn size={18} />} Check In
                           </button>
                         )}

                         {booking.status === 'checked_in' && (
                           <button
                             disabled={isActioning}
                             onClick={() => handleCheckOut(booking._id)}
                             className="px-4 py-2 bg-gray-600 text-white rounded-lg hover:bg-gray-700 transition-colors font-medium flex items-center gap-2 shadow-md disabled:opacity-50"
                           >
                             {isActioning ? <Loader2 size={18} className="animate-spin" /> : <LogOut size={18} />} Check Out
                           </button>
                         )}
                       </div>
                   </div>
                </div>
              );
            })}
         </div>
       )}

       {/* Reject Modal */}
       {rejectId && (
         <div className="fixed inset-0 bg-black/40 z-50 flex items-center justify-center p-4">
           <div className="bg-white rounded-2xl shadow-xl max-w-md w-full p-6 space-y-4">
             <div className="flex items-center gap-2 text-red-600">
               <AlertCircle size={20} /> <h3 className="font-bold text-lg">Reject Booking</h3>
             </div>
             <textarea
               value={rejectReason}
               onChange={(e) => setRejectReason(e.target.value)}
               placeholder="Reason for rejection (optional)"
               className="w-full border border-gray-300 rounded-lg p-3 text-sm resize-none h-24 focus:ring-2 focus:ring-red-200 focus:border-red-400 outline-none"
             />
             <div className="flex justify-end gap-3">
               <button
                 onClick={() => setRejectId(null)}
                 className="px-4 py-2 text-sm text-gray-600 hover:bg-gray-100 rounded-lg"
               >
                 Cancel
               </button>
               <button
                 onClick={handleReject}
                 disabled={actionLoading === rejectId}
                 className="px-4 py-2 text-sm bg-red-600 text-white rounded-lg hover:bg-red-700 disabled:opacity-50 font-medium"
               >
                 {actionLoading === rejectId ? 'Rejecting…' : 'Reject'}
               </button>
             </div>
           </div>
         </div>
       )}
    </div>
  );
};

export default BookingRequestsPage;
