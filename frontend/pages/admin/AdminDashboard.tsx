import React, { useState, useEffect } from 'react';
import { 
  Users, 
  Building, 
  CreditCard, 
  Activity,
  Plus,
  ArrowRight,
  Loader2
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { adminAnalyticsAPI } from '../../utils/api';

const AdminDashboard: React.FC = () => {
  const [loading, setLoading] = useState(true);
  const [overview, setOverview] = useState<any>(null);

  useEffect(() => {
    const fetchOverview = async () => {
      try {
        const res = await adminAnalyticsAPI.getOverview();
        if (res.success) {
          setOverview(res.data);
        }
      } catch (error) {
        console.error('Failed to fetch analytics:', error);
      }
      setLoading(false);
    };
    fetchOverview();
  }, []);

  const totalUsers = overview?.usersByRole?.reduce((sum: number, r: any) => sum + r.count, 0) || 0;
  const totalHostels = overview?.hostelsByStatus?.reduce((sum: number, r: any) => sum + r.count, 0) || 0;
  const activeHostels = overview?.hostelsByStatus?.find((s: any) => s.status === 'approved')?.count || 0;
  const totalRevenue = overview?.totalRevenueEstimate || 0;

  return (
    <div className="space-y-8 animate-fade-in">
       {/* Welcome Banner */}
       <div className="bg-slate-900 rounded-3xl p-8 text-white shadow-xl relative overflow-hidden">
          <div className="relative z-10">
             <h1 className="text-3xl font-bold mb-2">System Overview</h1>
             <p className="text-slate-300 mb-6 max-w-lg">
                Platform performance, user growth, and system health metrics.
             </p>
             <div className="flex gap-3">
                <button className="bg-primary-600 hover:bg-primary-500 text-white px-5 py-2.5 rounded-lg text-sm font-semibold transition-colors flex items-center gap-2">
                   <Plus size={16} /> Add New Hostel
                </button>
                <Link to="/admin/reports" className="bg-white/10 hover:bg-white/20 backdrop-blur-md px-5 py-2.5 rounded-lg text-sm font-semibold transition-colors flex items-center gap-2">
                   View Audit Logs
                </Link>
             </div>
          </div>
          <div className="absolute top-0 right-0 w-64 h-64 bg-primary-600/20 rounded-full blur-3xl -mr-16 -mt-16"></div>
       </div>

       {/* KPI Cards */}
       {loading ? (
         <div className="flex justify-center items-center h-64">
           <Loader2 className="animate-spin text-primary-600" size={32} />
         </div>
       ) : (
         <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            <div className="bg-white p-6 rounded-2xl border border-gray-200 shadow-sm flex items-center justify-between">
               <div>
                  <p className="text-sm text-gray-500 font-medium">Total Hostels</p>
                  <h3 className="text-3xl font-bold text-gray-900">{totalHostels}</h3>
                  <p className="text-xs text-green-600 mt-1">{activeHostels} Active</p>
               </div>
               <div className="p-3 bg-blue-50 text-blue-600 rounded-xl">
                  <Building size={24} />
               </div>
            </div>
            
            <div className="bg-white p-6 rounded-2xl border border-gray-200 shadow-sm flex items-center justify-between">
               <div>
                  <p className="text-sm text-gray-500 font-medium">Total Users</p>
                  <h3 className="text-3xl font-bold text-gray-900">{totalUsers}</h3>
                  <p className="text-xs text-gray-500 mt-1">Students, Parents, Managers</p>
               </div>
               <div className="p-3 bg-purple-50 text-purple-600 rounded-xl">
                  <Users size={24} />
               </div>
            </div>

            <div className="bg-white p-6 rounded-2xl border border-gray-200 shadow-sm flex items-center justify-between">
               <div>
                  <p className="text-sm text-gray-500 font-medium">Platform Revenue</p>
                  <h3 className="text-3xl font-bold text-gray-900">₹{(totalRevenue / 1000000).toFixed(2)}M</h3>
                  <p className="text-xs text-gray-500 mt-1">Total collected</p>
               </div>
               <div className="p-3 bg-green-50 text-green-600 rounded-xl">
                  <CreditCard size={24} />
               </div>
            </div>

            <div className="bg-white p-6 rounded-2xl border border-gray-200 shadow-sm flex items-center justify-between">
               <div>
                  <p className="text-sm text-gray-500 font-medium">Total Bookings</p>
                  <h3 className="text-3xl font-bold text-gray-900">{overview?.bookingsByStatus?.reduce((sum: number, b: any) => sum + b.count, 0) || 0}</h3>
                  <p className="text-xs text-gray-500 mt-1">All statuses</p>
               </div>
               <div className="p-3 bg-orange-50 text-orange-600 rounded-xl">
                  <Activity size={24} />
               </div>
            </div>
         </div>
       )}

       <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Recent Activity Feed */}
          <div className="lg:col-span-2 bg-white rounded-2xl border border-gray-200 shadow-sm p-6">
             <div className="flex justify-between items-center mb-6">
                <h3 className="font-bold text-lg text-gray-900">Recent System Activity</h3>
                <Link to="/admin/reports" className="text-primary-600 hover:text-primary-700 text-sm font-medium flex items-center gap-1">
                   View All <ArrowRight size={16} />
                </Link>
             </div>
             
             <div className="space-y-6">
                <div className="flex gap-4 items-start">
                   <div className="w-2 h-2 mt-2 rounded-full bg-blue-500 flex-shrink-0"></div>
                   <div>
                      <p className="text-sm font-semibold text-gray-900">New Hostel Registered</p>
                      <p className="text-xs text-gray-500">"City View Heights" was added by Admin.</p>
                      <p className="text-[10px] text-gray-400 mt-1">2 hours ago</p>
                   </div>
                </div>
                <div className="flex gap-4 items-start">
                   <div className="w-2 h-2 mt-2 rounded-full bg-green-500 flex-shrink-0"></div>
                   <div>
                      <p className="text-sm font-semibold text-gray-900">New User Signups</p>
                      <p className="text-xs text-gray-500">15 new students registered today.</p>
                      <p className="text-[10px] text-gray-400 mt-1">5 hours ago</p>
                   </div>
                </div>
                <div className="flex gap-4 items-start">
                   <div className="w-2 h-2 mt-2 rounded-full bg-red-500 flex-shrink-0"></div>
                   <div>
                      <p className="text-sm font-semibold text-gray-900">Critical Alert</p>
                      <p className="text-xs text-gray-500">SMS Gateway latency detected (Solved).</p>
                      <p className="text-[10px] text-gray-400 mt-1">1 day ago</p>
                   </div>
                </div>
                <div className="flex gap-4 items-start">
                   <div className="w-2 h-2 mt-2 rounded-full bg-blue-500 flex-shrink-0"></div>
                   <div>
                      <p className="text-sm font-semibold text-gray-900">Manager Assigned</p>
                      <p className="text-xs text-gray-500">Mr. Silva assigned to Green Valley Student Hub.</p>
                      <p className="text-[10px] text-gray-400 mt-1">1 day ago</p>
                   </div>
                </div>
             </div>
          </div>

          {/* System Health Indicators */}
          <div className="bg-white rounded-2xl border border-gray-200 shadow-sm p-6">
             <h3 className="font-bold text-lg text-gray-900 mb-6">Service Status</h3>
             <div className="space-y-4">
                <div className="flex items-center justify-between p-3 bg-green-50 border border-green-100 rounded-xl">
                   <span className="text-sm font-medium text-gray-700">Web Platform</span>
                   <span className="px-2 py-0.5 bg-green-200 text-green-800 text-xs font-bold rounded">Operational</span>
                </div>
                <div className="flex items-center justify-between p-3 bg-green-50 border border-green-100 rounded-xl">
                   <span className="text-sm font-medium text-gray-700">Database</span>
                   <span className="px-2 py-0.5 bg-green-200 text-green-800 text-xs font-bold rounded">Operational</span>
                </div>
                <div className="flex items-center justify-between p-3 bg-green-50 border border-green-100 rounded-xl">
                   <span className="text-sm font-medium text-gray-700">Payment Gateway</span>
                   <span className="px-2 py-0.5 bg-green-200 text-green-800 text-xs font-bold rounded">Operational</span>
                </div>
                <div className="flex items-center justify-between p-3 bg-yellow-50 border border-yellow-100 rounded-xl">
                   <span className="text-sm font-medium text-gray-700">SMS Notifications</span>
                   <span className="px-2 py-0.5 bg-yellow-200 text-yellow-800 text-xs font-bold rounded">Degraded</span>
                </div>
             </div>
          </div>
       </div>
    </div>
  );
};

export default AdminDashboard;
