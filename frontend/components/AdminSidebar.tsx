import React from 'react';
import { NavLink } from 'react-router-dom';
import { 
  LayoutDashboard, 
  Building, 
  Users, 
  Settings,
  BarChart3,
  ShieldAlert,
  ClipboardCheck
} from 'lucide-react';

const AdminSidebar: React.FC = () => {
  const navItems = [
    { icon: LayoutDashboard, label: 'Dashboard', path: '/admin/dashboard' },
    { icon: ClipboardCheck, label: 'Approvals Queue', path: '/admin/approvals' },
    { icon: Building, label: 'Hostel Management', path: '/admin/hostels' },
    { icon: Users, label: 'User Management', path: '/admin/users' },
    { icon: BarChart3, label: 'Global Reports', path: '/admin/reports' },
    { icon: Settings, label: 'System Settings', path: '/admin/settings' },
  ];

  return (
    <aside className="w-64 bg-slate-900 border-r border-slate-800 hidden lg:block h-[calc(100vh-72px)] sticky top-[72px] overflow-y-auto">
      <div className="p-6">
        <h2 className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-4 flex items-center gap-2">
           <ShieldAlert size={14} /> System Admin
        </h2>
        <nav className="space-y-1">
          {navItems.map((item) => (
            <NavLink
              key={item.path}
              to={item.path}
              className={({ isActive }) =>
                `flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-medium transition-all ${
                  isActive
                    ? 'bg-primary-600 text-white'
                    : 'text-slate-300 hover:bg-slate-800 hover:text-white'
                }`
              }
            >
              <item.icon size={18} />
              {item.label}
            </NavLink>
          ))}
        </nav>
      </div>

      <div className="px-6 py-4 mt-auto border-t border-slate-800">
         <div className="bg-slate-800 rounded-xl p-4 text-white">
            <h4 className="font-bold text-sm mb-1">Secure Session</h4>
            <div className="flex items-center gap-2 mt-2">
               <div className="w-2 h-2 bg-green-500 rounded-full animate-pulse"></div>
               <span className="text-xs text-slate-300">Encryption Active</span>
            </div>
            <p className="text-[10px] text-slate-500 mt-2">IP: 192.168.1.1</p>
         </div>
      </div>
    </aside>
  );
};

export default AdminSidebar;
