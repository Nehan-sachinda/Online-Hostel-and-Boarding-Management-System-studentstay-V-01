import React, { useEffect, useState } from 'react';
import { 
  Users, 
  CreditCard, 
  AlertTriangle, 
  CalendarDays,
  BedDouble,
  LogOut,
  ChevronRight,
  Plus
} from 'lucide-react';
import { bookingAPI, hostelAPI, rentAPI, complaintAPI, roomAPI } from '../../utils/api';
import { Link } from 'react-router-dom';
import type { Room } from '../../types';

const ManagerDashboard: React.FC = () => {
  const [pendingBookings, setPendingBookings] = useState(0);
  const [overduePayments, setOverduePayments] = useState(0);
  const [pendingComplaints, setPendingComplaints] = useState(0);
  const [totalStudents, setTotalStudents] = useState(0);
  const [totalCapacity, setTotalCapacity] = useState(0);
  const [rooms, setRooms] = useState<Room[]>([]);
  const [roomOccupancy, setRoomOccupancy] = useState<Record<string, { checkedIn: number; approved: number }>>({});
  const occupancyRate = totalCapacity > 0 ? Math.round((totalStudents / totalCapacity) * 100) : 0;

  useEffect(() => {
    hostelAPI.getMyHostels()
      .then(async (res: any) => {
        const hostels = res.data ?? [];
        let bookingTotal = 0;
        let overdueTotal = 0;
        let complaintTotal = 0;
        let beds = 0;
        let occupied = 0;
        const firstHostelId: string | null = hostels[0]?._id || hostels[0]?.id || null;
        for (const h of hostels) {
          try {
            const roomsRes: any = await roomAPI.listForHostel(h._id);
            const rList: any[] = roomsRes.success ? (roomsRes.data ?? []) : [];
            beds += rList.reduce((sum: number, r: any) => sum + (Number(r.capacity) || 0), 0);
            if (firstHostelId && (h._id || h.id) === firstHostelId) {
              setRooms(rList.map((r: any) => ({ ...r, id: r._id || r.id })));
            }
          } catch { /* ignore */ }
          try {
            const bRes: any = await bookingAPI.getHostelBookings(h._id, 'requested');
            bookingTotal += (bRes.data ?? []).length;
          } catch { /* ignore */ }
          try {
            const bIn: any = await bookingAPI.getHostelBookings(h._id, 'checked_in');
            occupied += (bIn.data ?? []).length;
          } catch { /* ignore */ }
          try {
            const rRes: any = await rentAPI.getHostelInvoices(h._id, { status: 'overdue' });
            overdueTotal += (rRes.data ?? []).length;
          } catch { /* ignore */ }
          try {
            const cRes: any = await complaintAPI.getHostelComplaints(h._id, { status: 'submitted' });
            const cRes2: any = await complaintAPI.getHostelComplaints(h._id, { status: 'in_progress' });
            complaintTotal += (cRes.data ?? []).length + (cRes2.data ?? []).length;
          } catch { /* ignore */ }
        }
        setPendingBookings(bookingTotal);
        setOverduePayments(overdueTotal);
        setPendingComplaints(complaintTotal);
        setTotalStudents(occupied);
        setTotalCapacity(beds);
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    const hostelId = (rooms[0] as any)?.hostelId;
    if (!hostelId) return;

    (async () => {
      try {
        const [checkedRes, approvedRes] = await Promise.all([
          bookingAPI.getHostelBookings(hostelId, 'checked_in') as any,
          bookingAPI.getHostelBookings(hostelId, 'approved') as any,
        ]);

        const map: Record<string, { checkedIn: number; approved: number }> = {};
        const bump = (roomId: string, k: 'checkedIn' | 'approved') => {
          if (!map[roomId]) map[roomId] = { checkedIn: 0, approved: 0 };
          map[roomId][k] += 1;
        };

        (checkedRes.data ?? []).forEach((b: any) => bump(b.roomId?._id || b.roomId, 'checkedIn'));
        (approvedRes.data ?? []).forEach((b: any) => bump(b.roomId?._id || b.roomId, 'approved'));
        setRoomOccupancy(map);
      } catch {
        // ignore
      }
    })();
  }, [rooms]);

  return (
    <div className="space-y-8 animate-fade-in">
       {/* Header Actions */}
       <div className="flex justify-between items-center">
          <h1 className="text-2xl font-bold text-gray-900">Dashboard</h1>
          <Link to="/manager/create-hostel" className="bg-primary-600 hover:bg-primary-700 text-white px-4 py-2 rounded-lg text-sm font-bold flex items-center gap-2 transition-colors shadow-sm">
             <Plus size={18} /> List New Property
          </Link>
       </div>

       {/* Header Stats */}
       <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          <div className="bg-white p-6 rounded-2xl border border-gray-200 shadow-sm flex items-center justify-between">
             <div>
                <p className="text-sm text-gray-500 font-medium">Occupancy Rate</p>
                <h3 className="text-3xl font-bold text-gray-900">{occupancyRate}%</h3>
                <p className="text-xs text-green-600 mt-1">{totalStudents} / {totalCapacity} Beds</p>
             </div>
             <div className="p-3 bg-blue-50 text-blue-600 rounded-xl">
                <Users size={24} />
             </div>
          </div>
          
          <div className="bg-white p-6 rounded-2xl border border-gray-200 shadow-sm flex items-center justify-between">
             <div>
                <p className="text-sm text-gray-500 font-medium">Pending Issues</p>
                <h3 className="text-3xl font-bold text-gray-900">{pendingComplaints}</h3>
                <p className="text-xs text-orange-600 mt-1">Maintenance & WiFi</p>
             </div>
             <div className="p-3 bg-orange-50 text-orange-600 rounded-xl">
                <AlertTriangle size={24} />
             </div>
          </div>

          <div className="bg-white p-6 rounded-2xl border border-gray-200 shadow-sm flex items-center justify-between">
             <div>
                <p className="text-sm text-gray-500 font-medium">Rent Overdue</p>
                <h3 className="text-3xl font-bold text-gray-900">{overduePayments}</h3>
                <p className="text-xs text-red-600 mt-1">Action Required</p>
             </div>
             <div className="p-3 bg-red-50 text-red-600 rounded-xl">
                <CreditCard size={24} />
             </div>
          </div>

          <div className="bg-white p-6 rounded-2xl border border-gray-200 shadow-sm flex items-center justify-between">
             <div>
                <p className="text-sm text-gray-500 font-medium">New Bookings</p>
                <h3 className="text-3xl font-bold text-gray-900">{pendingBookings}</h3>
                <p className="text-xs text-gray-500 mt-1">Review Requests</p>
             </div>
             <div className="p-3 bg-purple-50 text-purple-600 rounded-xl">
                <CalendarDays size={24} />
             </div>
          </div>
       </div>

       <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Room Availability Grid */}
          <div className="lg:col-span-2 bg-white rounded-2xl border border-gray-200 shadow-sm p-6">
             <div className="flex justify-between items-center mb-6">
                <h3 className="font-bold text-lg text-gray-900">Room Status Overview</h3>
                <Link to="/manager/rooms" className="text-primary-600 hover:text-primary-700 text-sm font-medium flex items-center gap-1">
                   Manage Rooms <ChevronRight size={16} />
                </Link>
             </div>
             
             <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                {rooms.map((room: any) => {
                   const roomId = room._id || room.id;
                   const occ = roomOccupancy[roomId] || { checkedIn: 0, approved: 0 };
                   const capacity = Number(room.capacity) || 0;
                   const status =
                     room.status === 'maintenance'
                       ? 'Maintenance'
                       : occ.checkedIn >= capacity && capacity > 0
                         ? 'Occupied'
                         : occ.approved > 0
                           ? 'Reserved'
                           : 'Available';
                   const used = Math.min(capacity, occ.checkedIn + occ.approved);

                   return (
                    <div key={roomId} className={`p-4 rounded-xl border flex flex-col gap-2 ${
                       status === 'Available' ? 'bg-green-50 border-green-200 text-green-800' :
                       status === 'Occupied' ? 'bg-gray-50 border-gray-200 text-gray-800' :
                       status === 'Maintenance' ? 'bg-red-50 border-red-200 text-red-800' :
                       'bg-yellow-50 border-yellow-200 text-yellow-800'
                    }`}>
                      <div className="flex justify-between items-center">
                         <span className="font-bold">{room.roomNo}</span>
                         <BedDouble size={16} />
                      </div>
                      <div className="text-xs opacity-80">
                         {status} • {used}/{capacity}
                      </div>
                   </div>
                   );
                })}
             </div>
             <div className="flex gap-4 mt-6 text-xs text-gray-500">
                <span className="flex items-center gap-1"><div className="w-2 h-2 rounded-full bg-green-500"></div> Available</span>
                <span className="flex items-center gap-1"><div className="w-2 h-2 rounded-full bg-gray-500"></div> Occupied</span>
                <span className="flex items-center gap-1"><div className="w-2 h-2 rounded-full bg-yellow-500"></div> Reserved</span>
                <span className="flex items-center gap-1"><div className="w-2 h-2 rounded-full bg-red-500"></div> Maintenance</span>
             </div>
          </div>

          {/* Alerts Panel */}
          <div className="bg-white rounded-2xl border border-gray-200 shadow-sm p-6">
             <h3 className="font-bold text-lg text-gray-900 mb-4">Live Monitoring</h3>
             <div className="space-y-4">
                <div className="p-4 bg-amber-50 rounded-xl border border-amber-100">
                   <div className="flex items-start gap-3">
                      <LogOut size={20} className="text-amber-600 mt-0.5" />
                      <div>
                         <p className="text-sm font-bold text-amber-800">Entry/Exit Monitoring</p>
                         <p className="text-xs text-amber-700 mt-1">Record logs on the Logs page to monitor student movement.</p>
                      </div>
                   </div>
                </div>

                <div className="p-4 bg-blue-50 rounded-xl border border-blue-100">
                   <div className="flex items-start gap-3">
                      <Users size={20} className="text-blue-600 mt-0.5" />
                      <div>
                         <p className="text-sm font-bold text-blue-800">{totalStudents} Students Checked In</p>
                         <p className="text-xs text-blue-700 mt-1">Based on active bookings.</p>
                      </div>
                   </div>
                </div>
             </div>
             <Link to="/manager/logs" className="block w-full text-center mt-6 py-2 border border-gray-200 rounded-lg text-sm text-gray-600 hover:bg-gray-50 font-medium">
                View Entry/Exit Logs
             </Link>
          </div>
       </div>
    </div>
  );
};

export default ManagerDashboard;
