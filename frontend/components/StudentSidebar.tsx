import React from 'react';
import { NavLink } from 'react-router-dom';
import { 
  LayoutDashboard, 
  Home, 
  CreditCard, 
  ClipboardList, 
  CalendarDays, 
  MessageSquare, 
  User, 
  History 
} from 'lucide-react';

const StudentSidebar: React.FC = () => {
  const navItems = [
    { icon: LayoutDashboard, label: 'Dashboard', path: '/student/dashboard' },
    { icon: Home, label: 'My Room', path: '/student/room' },
    { icon: History, label: 'Booking Requests', path: '/student/bookings' },
    { icon: CreditCard, label: 'Payments', path: '/student/payments' },
    { icon: ClipboardList, label: 'Complaints', path: '/student/complaints' },
    { icon: CalendarDays, label: 'Leave Requests', path: '/student/leave' },
    { icon: MessageSquare, label: 'Feedback', path: '/student/feedback' },
    { icon: User, label: 'Profile Settings', path: '/student/profile' },
  ];

  return (
    <aside className="w-64 bg-white border-r border-gray-200 hidden lg:block h-[calc(100vh-72px)] sticky top-[72px] overflow-y-auto">
      <div className="p-6">
        <h2 className="text-xs font-semibold text-gray-500 uppercase tracking-wider mb-4">Main Menu</h2>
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
         <div className="bg-primary-600 rounded-xl p-4 text-white">
            <h4 className="font-bold text-sm mb-1">Need Help?</h4>
            <p className="text-xs text-primary-100 mb-3">Contact the warden for urgent issues.</p>
            <button className="w-full bg-white text-primary-700 text-xs font-bold py-2 rounded-lg hover:bg-primary-50 transition-colors">
               Call Warden
            </button>
         </div>
      </div>
    </aside>
  );
};

export default StudentSidebar;
