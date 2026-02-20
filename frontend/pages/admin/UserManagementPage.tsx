import React, { useState, useEffect } from 'react';
import { userAPI } from '../../utils/api';
import { Search, User, Shield, Briefcase, GraduationCap, Loader2, Lock, Unlock, AlertCircle } from 'lucide-react';

interface UserData {
  _id: string;
  fullName: string;
  email: string;
  phone?: string;
  role: string;
  status: string;
  createdAt: string;
}

const UserManagementPage: React.FC = () => {
  const [users, setUsers] = useState<UserData[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [search, setSearch] = useState('');
  const [roleFilter, setRoleFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [actionLoading, setActionLoading] = useState<string | null>(null);

  const fetchUsers = async () => {
    setLoading(true);
    setError('');
    
    const params: Record<string, string> = {};
    if (search) params.q = search;
    if (roleFilter) params.role = roleFilter;
    if (statusFilter) params.status = statusFilter;

    try {
      const res = await userAPI.getAllUsers(params);
      if (res.success) {
        setUsers(res.data.users || []);
      } else {
        setError(res.error || 'Failed to fetch users');
      }
    } catch {
      setError('An error occurred while fetching users');
    }
    setLoading(false);
  };

  useEffect(() => {
    fetchUsers();
  }, [roleFilter, statusFilter]);

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    fetchUsers();
  };

  const handleSuspend = async (userId: string) => {
    setActionLoading(userId);
    try {
      const res = await userAPI.suspendUser(userId);
      if (res.success) {
        await fetchUsers();
      } else {
        alert(res.error || 'Failed to suspend user');
      }
    } catch {
      alert('An error occurred');
    }
    setActionLoading(null);
  };

  const handleActivate = async (userId: string) => {
    setActionLoading(userId);
    try {
      const res = await userAPI.activateUser(userId);
      if (res.success) {
        await fetchUsers();
      } else {
        alert(res.error || 'Failed to activate user');
      }
    } catch {
      alert('An error occurred');
    }
    setActionLoading(null);
  };

  return (
    <div className="space-y-6 animate-fade-in">
       <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
         <div>
           <h1 className="text-2xl font-bold text-gray-900">User Management</h1>
           <p className="text-gray-500 text-sm">Control access and manage user accounts.</p>
         </div>
         <div className="flex gap-3">
            <form onSubmit={handleSearch} className="relative">
               <Search className="absolute left-3 top-2.5 text-gray-400" size={18}/>
               <input 
                 type="text" 
                 placeholder="Search users..." 
                 value={search}
                 onChange={(e) => setSearch(e.target.value)}
                 className="pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-500 w-64" 
               />
            </form>
            <select 
              value={roleFilter} 
              onChange={(e) => setRoleFilter(e.target.value)}
              className="border border-gray-300 rounded-lg px-3 py-2 bg-white text-sm focus:outline-none focus:ring-2 focus:ring-primary-500"
              title="Filter by role"
            >
               <option value="">All Roles</option>
               <option value="student">Student</option>
               <option value="parent">Parent</option>
               <option value="manager">Manager</option>
               <option value="admin">Admin</option>
            </select>
            <select 
              value={statusFilter} 
              onChange={(e) => setStatusFilter(e.target.value)}
              className="border border-gray-300 rounded-lg px-3 py-2 bg-white text-sm focus:outline-none focus:ring-2 focus:ring-primary-500"
              title="Filter by status"
            >
               <option value="">All Status</option>
               <option value="active">Active</option>
               <option value="suspended">Suspended</option>
            </select>
         </div>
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
       ) : users.length === 0 ? (
         <div className="bg-white rounded-2xl border border-gray-200 shadow-sm p-12 text-center">
           <p className="text-gray-500">No users found</p>
         </div>
       ) : (
         <div className="bg-white rounded-2xl border border-gray-200 shadow-sm overflow-hidden">
            <table className="w-full text-left">
               <thead className="bg-gray-50 border-b border-gray-200">
                  <tr>
                     <th className="px-6 py-4 text-xs font-semibold text-gray-500 uppercase">User</th>
                     <th className="px-6 py-4 text-xs font-semibold text-gray-500 uppercase">Role</th>
                     <th className="px-6 py-4 text-xs font-semibold text-gray-500 uppercase">Email</th>
                     <th className="px-6 py-4 text-xs font-semibold text-gray-500 uppercase">Phone</th>
                     <th className="px-6 py-4 text-xs font-semibold text-gray-500 uppercase">Status</th>
                     <th className="px-6 py-4 text-xs font-semibold text-gray-500 uppercase text-right">Actions</th>
                  </tr>
               </thead>
               <tbody className="divide-y divide-gray-100">
                  {users.map(user => (
                     <tr key={user._id} className="hover:bg-gray-50 transition-colors">
                        <td className="px-6 py-4">
                           <div className="flex items-center gap-3">
                              <div className="w-8 h-8 rounded-full bg-primary-100 flex items-center justify-center text-primary-700 font-bold text-sm">
                                {user.fullName.charAt(0).toUpperCase()}
                              </div>
                              <div>
                                 <p className="text-sm font-bold text-gray-900">{user.fullName}</p>
                                 <p className="text-xs text-gray-500">{user._id}</p>
                              </div>
                           </div>
                        </td>
                        <td className="px-6 py-4">
                           <span className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-bold ${
                              user.role === 'student' ? 'bg-blue-50 text-blue-700' : 
                              user.role === 'manager' ? 'bg-purple-50 text-purple-700' :
                              user.role === 'admin' ? 'bg-gray-800 text-white' :
                              'bg-orange-50 text-orange-700'
                           }`}>
                              {user.role === 'student' && <GraduationCap size={12}/>}
                              {user.role === 'manager' && <Briefcase size={12}/>}
                              {user.role === 'parent' && <User size={12}/>}
                              {user.role === 'admin' && <Shield size={12}/>}
                              <span className="capitalize">{user.role}</span>
                           </span>
                        </td>
                        <td className="px-6 py-4 text-sm text-gray-600">{user.email}</td>
                        <td className="px-6 py-4 text-sm text-gray-600">{user.phone || '-'}</td>
                        <td className="px-6 py-4">
                           <span className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-medium ${
                              user.status === 'active' ? 'bg-green-100 text-green-700' : 
                              user.status === 'suspended' ? 'bg-red-100 text-red-700' :
                              'bg-gray-100 text-gray-700'
                           }`}>
                              {user.status.charAt(0).toUpperCase() + user.status.slice(1)}
                           </span>
                        </td>
                        <td className="px-6 py-4 text-right">
                           <div className="flex justify-end gap-2">
                             {user.role !== 'admin' && (
                               <>
                                 {user.status === 'active' ? (
                                   <button 
                                     onClick={() => handleSuspend(user._id)}
                                     disabled={actionLoading === user._id}
                                     className="text-red-500 hover:text-red-700 p-1 disabled:opacity-50" 
                                     title="Suspend User"
                                   >
                                      {actionLoading === user._id ? <Loader2 className="animate-spin" size={16} /> : <Lock size={16} />}
                                   </button>
                                 ) : (
                                   <button 
                                     onClick={() => handleActivate(user._id)}
                                     disabled={actionLoading === user._id}
                                     className="text-green-500 hover:text-green-700 p-1 disabled:opacity-50" 
                                     title="Activate User"
                                   >
                                      {actionLoading === user._id ? <Loader2 className="animate-spin" size={16} /> : <Unlock size={16} />}
                                   </button>
                                 )}
                               </>
                             )}
                           </div>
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

export default UserManagementPage;
