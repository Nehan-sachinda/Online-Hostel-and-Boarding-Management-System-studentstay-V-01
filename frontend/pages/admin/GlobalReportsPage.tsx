import React, { useState, useEffect } from 'react';
import { BarChart3, TrendingUp, Users, Download, FileText, Loader2, Clock } from 'lucide-react';
import { adminAnalyticsAPI } from '../../utils/api';

const GlobalReportsPage: React.FC = () => {
  const [loading, setLoading] = useState(true);
  const [revenueData, setRevenueData] = useState<any[]>([]);
  const [operationsData, setOperationsData] = useState<any>(null);

  useEffect(() => {
    const fetchAnalytics = async () => {
      try {
        const [revenueRes, operationsRes] = await Promise.all([
          adminAnalyticsAPI.getRevenueAnalytics(),
          adminAnalyticsAPI.getOperationsAnalytics(),
        ]);
        
        if (revenueRes.success) {
          setRevenueData(revenueRes.data.revenueByMonth || []);
        }
        if (operationsRes.success) {
          setOperationsData(operationsRes.data);
        }
      } catch (error) {
        console.error('Failed to fetch analytics:', error);
      }
      setLoading(false);
    };
    fetchAnalytics();
  }, []);

  const getMonthName = (month: number) => {
    const names = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    return names[month - 1] || '';
  };

  const maxRevenue = Math.max(...revenueData.map(d => d.totalRevenue), 1);
  const lastFiveMonths = revenueData.slice(-5);
  return (
    <div className="space-y-6 animate-fade-in">
       <div className="flex justify-between items-center">
         <div>
           <h1 className="text-2xl font-bold text-gray-900">Global Reports</h1>
           <p className="text-gray-500 text-sm">System-wide analytics and performance data.</p>
         </div>
         <button className="bg-white border border-gray-300 text-gray-700 px-4 py-2 rounded-lg text-sm font-semibold flex items-center gap-2 hover:bg-gray-50">
           <Download size={18} /> Export All
         </button>
       </div>

       {loading ? (
         <div className="flex justify-center items-center h-64">
           <Loader2 className="animate-spin text-primary-600" size={32} />
         </div>
       ) : (
         <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            <div className="bg-white p-6 rounded-2xl border border-gray-200 shadow-sm">
               <h3 className="font-bold text-gray-900 mb-4 flex items-center gap-2">
                  <BarChart3 size={20} className="text-blue-500" /> Revenue Growth
               </h3>
               <div className="h-40 bg-gray-50 rounded-xl flex items-end justify-between p-4 pb-0">
                  {lastFiveMonths.length === 0 ? (
                    <p className="text-sm text-gray-500 m-auto">No revenue data</p>
                  ) : (
                    lastFiveMonths.map((data, idx) => (
                      <div 
                        key={idx} 
                        className="w-8 bg-blue-500 rounded-t-sm" 
                        style={{ height: `${(data.totalRevenue / maxRevenue) * 100}%` }}
                        title={`${getMonthName(data.month)} ${data.year}: ₹${data.totalRevenue.toLocaleString()}`}
                      ></div>
                    ))
                  )}
               </div>
               <div className="flex justify-between text-xs text-gray-500 mt-2">
                  {lastFiveMonths.map((data, idx) => (
                    <span key={idx}>{getMonthName(data.month)}</span>
                  ))}
               </div>
            </div>

            <div className="bg-white p-6 rounded-2xl border border-gray-200 shadow-sm">
               <h3 className="font-bold text-gray-900 mb-4 flex items-center gap-2">
                  <Clock size={20} className="text-purple-500" /> Operations
               </h3>
               <div className="space-y-4">
                  <div className="p-3 bg-gray-50 rounded-xl">
                     <p className="text-xs text-gray-500 mb-1">Avg Complaint Resolution</p>
                     <p className="text-2xl font-bold text-gray-900">{operationsData?.complaints?.avgResolutionTimeHours?.toFixed(1) || 0}h</p>
                  </div>
                  <div className="p-3 bg-gray-50 rounded-xl">
                     <p className="text-xs text-gray-500 mb-1">Resolved Complaints</p>
                     <p className="text-2xl font-bold text-gray-900">{operationsData?.complaints?.resolvedCount || 0}</p>
                  </div>
                  <div className="p-3 bg-gray-50 rounded-xl">
                     <p className="text-xs text-gray-500 mb-1">Leave Approvals</p>
                     <p className="text-2xl font-bold text-gray-900">{operationsData?.leaves?.approvalsCount || 0}</p>
                  </div>
               </div>
            </div>

            <div className="bg-white p-6 rounded-2xl border border-gray-200 shadow-sm">
               <h3 className="font-bold text-gray-900 mb-4 flex items-center gap-2">
                  <TrendingUp size={20} className="text-green-500" /> Revenue Summary
               </h3>
               <div className="space-y-3">
                  <div className="p-3 bg-gray-50 rounded-xl">
                     <p className="text-xs text-gray-500 mb-1">Total Revenue</p>
                     <p className="text-2xl font-bold text-gray-900">₹{(revenueData.reduce((sum, d) => sum + d.totalRevenue, 0) / 1000000).toFixed(2)}M</p>
                  </div>
                  <div className="p-3 bg-gray-50 rounded-xl">
                     <p className="text-xs text-gray-500 mb-1">Total Payments</p>
                     <p className="text-2xl font-bold text-gray-900">{revenueData.reduce((sum, d) => sum + d.count, 0)}</p>
                  </div>
                  <div className="p-3 bg-gray-50 rounded-xl">
                     <p className="text-xs text-gray-500 mb-1">Avg per Month</p>
                     <p className="text-2xl font-bold text-gray-900">₹{revenueData.length > 0 ? ((revenueData.reduce((sum, d) => sum + d.totalRevenue, 0) / revenueData.length) / 100000).toFixed(1) : 0}L</p>
                  </div>
               </div>
            </div>
         </div>
       )}

       <div className="bg-white rounded-2xl border border-gray-200 shadow-sm overflow-hidden">
          <div className="p-6 border-b border-gray-200">
             <h3 className="font-bold text-lg text-gray-900">Available Reports</h3>
          </div>
          <table className="w-full text-left">
             <tbody className="divide-y divide-gray-100">
                <tr className="hover:bg-gray-50 transition-colors">
                   <td className="px-6 py-4 flex items-center gap-3">
                      <div className="p-2 bg-blue-50 text-blue-600 rounded-lg">
                         <FileText size={20} />
                      </div>
                      <div>
                         <p className="font-bold text-sm text-gray-900">Hostel Occupancy Report</p>
                         <p className="text-xs text-gray-500">Detailed breakdown of beds and room availability.</p>
                      </div>
                   </td>
                   <td className="px-6 py-4 text-right">
                      <button className="text-sm font-semibold text-primary-600 hover:text-primary-700">Download CSV</button>
                   </td>
                </tr>
                <tr className="hover:bg-gray-50 transition-colors">
                   <td className="px-6 py-4 flex items-center gap-3">
                      <div className="p-2 bg-green-50 text-green-600 rounded-lg">
                         <FileText size={20} />
                      </div>
                      <div>
                         <p className="font-bold text-sm text-gray-900">Financial Summary (Q3 2023)</p>
                         <p className="text-xs text-gray-500">Rent collection and outstanding payments.</p>
                      </div>
                   </td>
                   <td className="px-6 py-4 text-right">
                      <button className="text-sm font-semibold text-primary-600 hover:text-primary-700">Download PDF</button>
                   </td>
                </tr>
                <tr className="hover:bg-gray-50 transition-colors">
                   <td className="px-6 py-4 flex items-center gap-3">
                      <div className="p-2 bg-orange-50 text-orange-600 rounded-lg">
                         <FileText size={20} />
                      </div>
                      <div>
                         <p className="font-bold text-sm text-gray-900">Incident & Complaint Log</p>
                         <p className="text-xs text-gray-500">History of reported issues and resolutions.</p>
                      </div>
                   </td>
                   <td className="px-6 py-4 text-right">
                      <button className="text-sm font-semibold text-primary-600 hover:text-primary-700">Download CSV</button>
                   </td>
                </tr>
             </tbody>
          </table>
       </div>
    </div>
  );
};

export default GlobalReportsPage;
