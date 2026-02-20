import React from 'react';
import { NavLink } from 'react-router-dom';
import { 
  LayoutDashboard, 
  User, 
  History, 
  CalendarDays, 
  Settings,
  Bell,
  CreditCard
} from 'lucide-react';

const ParentSidebar: React.FC = () => {
  const navItems = [
    { icon: LayoutDashboard, label: 'Dashboard', path: '/parent/dashboard' },
    { icon: CreditCard, label: 'Payments', path: '/parent/payments' },
    { icon: History, label: 'Entry/Exit Logs', path: '/parent/logs' },
    { icon: CalendarDays, label: 'Leave Requests', path: '/parent/leave' },
    { icon: User, label: 'Child Profile', path: '/parent/child-profile' },
    { icon: Settings, label: 'Alert Settings', path: '/parent/settings' },
  ];

  return (
    <aside className="w-64 bg-white border-r border-gray-200 hidden lg:block h-[calc(100vh-72px)] sticky top-[72px] overflow-y-auto">
      <div className="p-6">
        <h2 className="text-xs font-semibold text-gray-500 uppercase tracking-wider mb-4">Parent Portal</h2>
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
         <div className="bg-green-600 rounded-xl p-4 text-white">
            <h4 className="font-bold text-sm mb-1">Safety First</h4>
            <p className="text-xs text-green-100 mb-3">Hostel warden is available for emergency contact.</p>
            <button className="w-full bg-white text-green-700 text-xs font-bold py-2 rounded-lg hover:bg-green-50 transition-colors">
               Contact Warden
            </button>
         </div>
      </div>
    </aside>
  );
};

export default ParentSidebar;
