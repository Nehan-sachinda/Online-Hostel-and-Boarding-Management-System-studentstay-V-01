import React, { useState, useEffect } from 'react';
import { Plus, Edit2, MoreVertical, MapPin, UserCheck, ShieldCheck, Ban, Loader2, AlertCircle, Star } from 'lucide-react';
import { adminAnalyticsAPI } from '../../utils/api';

interface HostelAnalytics {
  hostelId: string;
  name: string;
  status: string;
  bookingsCount: number;
  occupancy: number;
  complaintsOpenCount: number;
  avgRating: number;
}

const HostelManagementPage: React.FC = () => {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [hostels, setHostels] = useState<HostelAnalytics[]>([]);

  useEffect(() => {
    const fetchHostels = async () => {
      try {
        const res = await adminAnalyticsAPI.getHostelAnalytics();
        if (res.success) {
          setHostels(res.data.hostels || []);
        } else {
          setError(res.error || 'Failed to fetch hostels');
        }
      } catch {
        setError('An error occurred while fetching hostel data');
      }
      setLoading(false);
    };
    fetchHostels();
  }, []);
  return (
    <div className="space-y-6 animate-fade-in">
       <div className="flex justify-between items-center">
         <div>
           <h1 className="text-2xl font-bold text-gray-900">Hostel Management</h1>
           <p className="text-gray-500 text-sm">Manage all registered hostels and assignments.</p>
         </div>
         <button className="bg-primary-600 hover:bg-primary-700 text-white px-4 py-2 rounded-lg text-sm font-semibold flex items-center gap-2 transition-colors shadow-sm">
           <Plus size={18} /> Add Hostel
         </button>
       </div>

       {error && (
         <div className="bg-red-50 border border-red-100 rounded-xl p-4 text-red-800 text-sm flex items-center gap-2">
           <AlertCircle size={18} />
           {error}
         </div>
       )}

       {loading ? (
         <div className="flex justify-center items-center h-64">
           <Loader2 className="animate-spin text-primary-600" size={32} />
         </div>
       ) : hostels.length === 0 ? (
         <div className="bg-white rounded-2xl border border-gray-200 shadow-sm p-12 text-center">
           <p className="text-gray-500">No hostels found</p>
         </div>
       ) : (
         <div className="bg-white rounded-2xl border border-gray-200 shadow-sm overflow-hidden">
            <table className="w-full text-left">
               <thead className="bg-gray-50 border-b border-gray-200">
                  <tr>
                     <th className="px-6 py-4 text-xs font-semibold text-gray-500 uppercase">Hostel Name</th>
                     <th className="px-6 py-4 text-xs font-semibold text-gray-500 uppercase">Status</th>
                     <th className="px-6 py-4 text-xs font-semibold text-gray-500 uppercase">Bookings</th>
                     <th className="px-6 py-4 text-xs font-semibold text-gray-500 uppercase">Occupancy</th>
                     <th className="px-6 py-4 text-xs font-semibold text-gray-500 uppercase">Open Complaints</th>
                     <th className="px-6 py-4 text-xs font-semibold text-gray-500 uppercase">Rating</th>
                     <th className="px-6 py-4 text-xs font-semibold text-gray-500 uppercase text-right">Actions</th>
                  </tr>
               </thead>
               <tbody className="divide-y divide-gray-100">
                  {hostels.map(hostel => (
                     <tr key={hostel.hostelId} className="hover:bg-gray-50 transition-colors">
                        <td className="px-6 py-4">
                           <div className="flex items-center gap-3">
                              <div className="w-10 h-10 rounded-lg bg-primary-100 flex items-center justify-center text-primary-700 font-bold">
                                {hostel.name.charAt(0).toUpperCase()}
                              </div>
                              <div>
                                 <p className="text-sm font-bold text-gray-900">{hostel.name}</p>
                                 <p className="text-xs text-gray-500">ID: {hostel.hostelId.slice(0, 8)}</p>
                              </div>
                           </div>
                        </td>
                        <td className="px-6 py-4">
                           <span className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-bold ${
                              hostel.status === 'published' ? 'bg-green-100 text-green-700' :
                              hostel.status === 'suspended' ? 'bg-red-100 text-red-700' :
                              hostel.status === 'pending' ? 'bg-yellow-100 text-yellow-700' :
                              'bg-gray-100 text-gray-700'
                           }`}>
                              {hostel.status === 'published' ? <ShieldCheck size={12}/> : <Ban size={12}/>}
                              {hostel.status}
                           </span>
                        </td>
                        <td className="px-6 py-4 text-sm text-gray-900 font-medium">{hostel.bookingsCount}</td>
                        <td className="px-6 py-4 text-sm text-gray-900 font-medium">{hostel.occupancy}</td>
                        <td className="px-6 py-4">
                           <span className={`px-2.5 py-0.5 rounded-full text-xs font-bold ${
                              hostel.complaintsOpenCount === 0 ? 'bg-green-100 text-green-700' : 
                              hostel.complaintsOpenCount < 5 ? 'bg-yellow-100 text-yellow-700' : 
                              'bg-red-100 text-red-700'
                           }`}>
                              {hostel.complaintsOpenCount}
                           </span>
                        </td>
                        <td className="px-6 py-4">
                           {hostel.avgRating ? (
                             <div className="flex items-center gap-1 text-sm font-medium text-gray-900">
                               <Star size={14} className="text-yellow-500 fill-yellow-500" />
                               {hostel.avgRating.toFixed(1)}
                             </div>
                           ) : (
                             <span className="text-xs text-gray-400">No reviews</span>
                           )}
                        </td>
                        <td className="px-6 py-4 text-right">
                           <button className="text-gray-400 hover:text-gray-600 p-1" title="More options">
                              <MoreVertical size={16} />
                           </button>
                        </td>
                     </tr>
                  ))}
               </tbody>
            </table>
         </div>
       )}
    </div>
  );
};

export default HostelManagementPage;
