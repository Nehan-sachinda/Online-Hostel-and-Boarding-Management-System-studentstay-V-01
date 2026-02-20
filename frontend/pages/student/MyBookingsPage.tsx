import React, { useEffect, useState } from 'react';
import { bookingAPI } from '../../utils/api';
import { Booking } from '../../types';
import { Clock, CheckCircle, XCircle, Loader2, LogIn, LogOut } from 'lucide-react';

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

const StatusIcon: React.FC<{ status: Booking['status'] }> = ({ status }) => {
  switch (status) {
    case 'approved': return <CheckCircle size={12} />;
    case 'rejected':
    case 'cancelled': return <XCircle size={12} />;
    case 'checked_in': return <LogIn size={12} />;
    case 'checked_out': return <LogOut size={12} />;
    default: return <Clock size={12} />;
  }
};

const MyBookingsPage: React.FC = () => {
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    bookingAPI.getMyBookings()
      .then((res: any) => setBookings(res.data ?? []))
      .catch(() => setBookings([]))
      .finally(() => setLoading(false));
  }, []);

  return (
    <div className="space-y-6 animate-fade-in">
       <div>
         <h1 className="text-2xl font-bold text-gray-900">My Booking Requests</h1>
         <p className="text-gray-500 text-sm">Track your hostel booking history and status.</p>
       </div>

       {loading ? (
         <div className="flex justify-center py-20"><Loader2 className="animate-spin text-primary-600" size={32} /></div>
       ) : bookings.length === 0 ? (
         <div className="text-center py-20 bg-white rounded-xl border border-dashed border-gray-300">
            <p className="text-gray-500">No booking requests found.</p>
         </div>
       ) : (
         <div className="space-y-4">
            {bookings.map((booking) => {
              const hostel = typeof booking.hostelId === 'object' ? booking.hostelId : null;
              const room = typeof booking.roomId === 'object' ? booking.roomId : null;
              const img = hostel?.images?.[0]?.url ?? 'https://picsum.photos/800/600?random=1';
              const name = hostel?.name ?? 'Hostel';
              const roomLabel = room ? `${room.type} — Room ${room.roomNo}` : 'Room';
              const price = room?.priceMonthly;

              return (
                <div key={booking._id} className="bg-white rounded-xl border border-gray-200 p-5 shadow-sm flex flex-col md:flex-row gap-6 items-start md:items-center">
                   <img src={img} alt={name} className="w-full md:w-32 h-32 md:h-24 object-cover rounded-lg" />

                   <div className="flex-grow">
                      <h3 className="font-bold text-lg text-gray-900">{name}</h3>
                      <p className="text-sm text-gray-600 mb-1">{roomLabel}</p>
                      <p className="text-xs text-gray-400">Requested on {new Date(booking.requestedAt).toLocaleDateString()}</p>
                   </div>

                   <div className="flex flex-col items-end min-w-[120px]">
                      {price != null && <span className="font-bold text-gray-900 mb-2">LKR {price.toLocaleString()}</span>}
                      <span className={`flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold ${statusStyle(booking.status)}`}>
                         <StatusIcon status={booking.status} />
                         {statusLabel(booking.status)}
                      </span>
                   </div>
                </div>
              );
            })}
         </div>
       )}
    </div>
  );
};

export default MyBookingsPage;
