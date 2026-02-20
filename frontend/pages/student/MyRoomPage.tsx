import React, { useEffect, useMemo, useState } from 'react';
import { bookingAPI } from '../../utils/api';
import { MapPin, Wifi, Phone, ShieldCheck, Loader2 } from 'lucide-react';
import type { Booking } from '../../types';

const MyRoomPage: React.FC = () => {
  const [loading, setLoading] = useState(true);
  const [bookings, setBookings] = useState<Booking[]>([]);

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
        const res: any = await bookingAPI.getMyBookings();
        if (res.success) setBookings(res.data ?? []);
      } catch {
        // ignore
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  if (loading) {
    return (
      <div className="flex justify-center items-center h-64">
        <Loader2 className="animate-spin text-primary-600" size={32} />
      </div>
    );
  }

  const hostel = (activeBooking as any)?.hostelId;
  const room = (activeBooking as any)?.roomId;

  if (!activeBooking || !hostel || !room) return <div className="p-8">No active stay found.</div>;

  return (
    <div className="space-y-6 animate-fade-in">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">My Stay Details</h1>
        <p className="text-gray-500 text-sm">Information about your current room and hostel.</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        <div className="lg:col-span-2 space-y-6">
          <div className="bg-white rounded-2xl border border-gray-200 overflow-hidden shadow-sm">
            <div className="h-48 bg-gray-200 relative">
              <img src={hostel.images?.[0]?.url || 'https://picsum.photos/200'} alt={hostel.name} className="w-full h-full object-cover" />
              <div className="absolute inset-0 bg-gradient-to-t from-black/60 to-transparent flex items-end p-6">
                <div className="text-white">
                  <h2 className="text-2xl font-bold">{hostel.name}</h2>
                  <div className="flex items-center gap-2 text-sm opacity-90">
                    <MapPin size={16} /> {hostel.addressText}, {hostel.cityArea}
                  </div>
                </div>
              </div>
            </div>
            <div className="p-6 grid grid-cols-2 gap-6">
              <div>
                <p className="text-xs text-gray-500 uppercase font-semibold mb-1">Room Number</p>
                <p className="text-xl font-bold text-gray-900">{room.roomNo}</p>
              </div>
              <div>
                <p className="text-xs text-gray-500 uppercase font-semibold mb-1">Monthly Rent</p>
                <p className="text-xl font-bold text-primary-600">LKR {(room.priceMonthly ?? 0).toLocaleString()}</p>
              </div>
              <div>
                <p className="text-xs text-gray-500 uppercase font-semibold mb-1">Booking Status</p>
                <p className="font-medium text-gray-800">{(activeBooking as any).status}</p>
              </div>
              <div>
                <p className="text-xs text-gray-500 uppercase font-semibold mb-1">Room Type</p>
                <p className="font-medium text-gray-800">{room.type}</p>
              </div>
            </div>
          </div>

          <div className="bg-white rounded-2xl border border-gray-200 p-6 shadow-sm">
            <h3 className="font-bold text-lg text-gray-900 mb-4 flex items-center gap-2">
              <ShieldCheck size={20} className="text-green-600" /> Hostel Rules
            </h3>
            <ul className="space-y-3 text-sm text-gray-600 list-disc pl-5">
              <li>Gate closes at 10:00 PM strictly. Late entry requires warden permission.</li>
              <li>No loud noise after 11:00 PM.</li>
              <li>Visitors are allowed only in the common area between 9 AM and 6 PM.</li>
              <li>Keep your room and common areas clean.</li>
              <li>Smoking and alcohol consumption is strictly prohibited inside premises.</li>
            </ul>
          </div>
        </div>

        <div className="space-y-6">
          <div className="bg-white rounded-2xl border border-gray-200 p-6 shadow-sm">
            <h3 className="font-bold text-gray-900 mb-4">Emergency Contacts</h3>
            <div className="space-y-4">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 bg-red-50 rounded-full flex items-center justify-center text-red-600">
                  <ShieldCheck size={20} />
                </div>
                <div>
                  <p className="text-xs text-gray-500 font-semibold">Warden</p>
                  <p className="font-medium text-gray-900">Not configured</p>
                </div>
              </div>
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 bg-blue-50 rounded-full flex items-center justify-center text-blue-600">
                  <Phone size={20} />
                </div>
                <div>
                  <p className="text-xs text-gray-500 font-semibold">Front Desk</p>
                  <p className="font-medium text-gray-900">Not configured</p>
                </div>
              </div>
            </div>
          </div>

          <div className="bg-white rounded-2xl border border-gray-200 p-6 shadow-sm">
            <h3 className="font-bold text-gray-900 mb-4">Included Amenities</h3>
            <div className="flex flex-wrap gap-2">
              {(hostel.amenities || []).map((amenity: string) => (
                <span key={amenity} className="px-3 py-1 bg-gray-50 text-gray-600 text-xs rounded-lg border border-gray-100 flex items-center gap-1">
                  {amenity === 'WiFi' && <Wifi size={12} />} {amenity}
                </span>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default MyRoomPage;

