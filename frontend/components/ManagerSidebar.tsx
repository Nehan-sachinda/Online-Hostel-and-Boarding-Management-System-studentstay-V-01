import React from 'react';
import { NavLink } from 'react-router-dom';
import { 
  LayoutDashboard, 
  BedDouble, 
  Users, 
  CreditCard, 
  ClipboardList, 
  CalendarDays, 
  Building,
  History,
  AlertCircle
} from 'lucide-react';

const ManagerSidebar: React.FC = () => {
  const navItems = [
    { icon: LayoutDashboard, label: 'Dashboard', path: '/manager/dashboard' },
    { icon: BedDouble, label: 'Rooms', path: '/manager/rooms' },
    { icon: Users, label: 'Students', path: '/manager/students' },
    { icon: ClipboardList, label: 'Bookings', path: '/manager/bookings' },
    { icon: CreditCard, label: 'Rent & Payments', path: '/manager/rent' },
    { icon: AlertCircle, label: 'Complaints', path: '/manager/complaints' },
    { icon: CalendarDays, label: 'Leave Requests', path: '/manager/leave' },
    { icon: History, label: 'Entry/Exit Logs', path: '/manager/logs' },
    { icon: Building, label: 'Hostel Profile', path: '/manager/profile' },
  ];

  return (
    <aside className="w-64 bg-white border-r border-gray-200 hidden lg:block h-[calc(100vh-72px)] sticky top-[72px] overflow-y-auto">
      <div className="p-6">
        <h2 className="text-xs font-semibold text-gray-500 uppercase tracking-wider mb-4">Management Console</h2>
        <nav className="space-y-1">
          {navItems.map((item) => (
            <NavLink
              key={item.path}
              to={item.path}
              className={({ isActive }) =>
                `flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-medium transition-all ${
                  isActive
                    ? 'bg-primary-50 text-primary-700'
                    : 'text-gray-600 hover:bg-gray-50 hover:text-gray-900'
                }`
              }
            >
              <item.icon size={18} />
              {item.label}
            </NavLink>
          ))}
        </nav>
      </div>

      <div className="px-6 py-4 mt-auto border-t border-gray-100">
         <div className="bg-gray-900 rounded-xl p-4 text-white">
            <h4 className="font-bold text-sm mb-1">System Status</h4>
            <div className="flex items-center gap-2 mt-2">
               <div className="w-2 h-2 bg-green-500 rounded-full animate-pulse"></div>
               <span className="text-xs text-gray-300">Online</span>
            </div>
            <p className="text-[10px] text-gray-500 mt-2">v2.4.0</p>
         </div>
      </div>
    </aside>
  );
};

export default ManagerSidebar;
