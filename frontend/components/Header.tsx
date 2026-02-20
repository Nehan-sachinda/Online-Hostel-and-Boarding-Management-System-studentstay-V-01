import React, { useState, useEffect, useRef } from 'react';
import { Menu, X, Home, Map, LogIn, UserPlus, Info, Bell, ChevronDown, User, LogOut, LayoutDashboard, Settings, Building, BedDouble, ShieldAlert, BarChart3, Users, PlusCircle } from 'lucide-react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { notificationAPI } from '../utils/api';

const Header: React.FC = () => {
  const { isAuthenticated, user, logout } = useAuth();
  const [isScrolled, setIsScrolled] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [profileDropdownOpen, setProfileDropdownOpen] = useState(false);
  const [unreadNotifications, setUnreadNotifications] = useState(0);
  const location = useLocation();
  const navigate = useNavigate();
  const dropdownRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleScroll = () => {
      setIsScrolled(window.scrollY > 20);
    };
    window.addEventListener('scroll', handleScroll);
    
    const handleClickOutside = (event: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setProfileDropdownOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);

    return () => {
      window.removeEventListener('scroll', handleScroll);
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, []);

  useEffect(() => {
    if (!isAuthenticated) {
      setUnreadNotifications(0);
      return;
    }

    let cancelled = false;
    (async () => {
      try {
        const res: any = await notificationAPI.getMyNotifications(1, 1);
        if (!cancelled && res?.success) {
          setUnreadNotifications(res.data?.unreadCount || 0);
        }
      } catch {
        // ignore
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [isAuthenticated]);

  const handleLogout = () => {
    logout();
    navigate('/login');
    setProfileDropdownOpen(false);
  };

  const navClass = `fixed w-full z-50 transition-all duration-300 ${
    isScrolled ? 'bg-white shadow-md py-3' : 'bg-white/90 backdrop-blur-md py-4 shadow-sm'
  }`;

  const linkClass = (path: string) => 
    `text-sm font-medium transition-colors hover:text-primary-600 ${
      location.pathname === path ? 'text-primary-600' : 'text-gray-600'
    }`;

  return (
    <header className={navClass}>
      <div className="container mx-auto px-4 md:px-6 flex justify-between items-center">
        {/* Logo */}
        <Link to="/" className="flex items-center gap-2 group">
          <div className="bg-primary-600 text-white p-1.5 rounded-lg group-hover:scale-105 transition-transform">
            <Home size={20} />
          </div>
          <span className="text-xl font-bold text-gray-900 tracking-tight">Student<span className="text-primary-600">Stay</span></span>
        </Link>

        {/* Desktop Nav */}
        <nav className="hidden md:flex items-center gap-8">
          <Link to="/" className={linkClass('/')}>Home</Link>
          <Link to="/search" className={linkClass('/search')}>Browse Hostels</Link>
          {!isAuthenticated && (
             <>
                <Link to="/partner/register" className="text-sm font-medium text-gray-600 hover:text-primary-600 transition-colors flex items-center gap-1">
                   List Your Property
                </Link>
                <a href="#how-it-works" className="text-sm font-medium text-gray-600 hover:text-primary-600 transition-colors">How It Works</a>
             </>
          )}
          {isAuthenticated && user?.role === 'student' && <Link to="/student/dashboard" className={linkClass('/student/dashboard')}>Dashboard</Link>}
          {isAuthenticated && user?.role === 'parent' && <Link to="/parent/dashboard" className={linkClass('/parent/dashboard')}>Dashboard</Link>}
          {isAuthenticated && user?.role === 'manager' && <Link to="/manager/dashboard" className={linkClass('/manager/dashboard')}>Manager Console</Link>}
          {isAuthenticated && user?.role === 'admin' && <Link to="/admin/dashboard" className={linkClass('/admin/dashboard')}>Admin Panel</Link>}
        </nav>

        {/* Right Side Actions */}
        <div className="hidden md:flex items-center gap-4">
          {isAuthenticated ? (
            <div className="flex items-center gap-4">
               {/* Notifications */}
               <Link to={user?.role === 'parent' ? "/parent/settings" : "/student/notifications"} className="relative p-2 text-gray-500 hover:bg-gray-100 rounded-full transition-colors">
                  <Bell size={20} />
                  {unreadNotifications > 0 && (
                    <span className="absolute top-1.5 right-1.5 w-2 h-2 bg-red-500 rounded-full border border-white"></span>
                  )}
               </Link>

               {/* User Profile Dropdown */}
               <div className="relative" ref={dropdownRef}>
                  <button 
                    onClick={() => setProfileDropdownOpen(!profileDropdownOpen)}
                    className="flex items-center gap-2 pl-2 pr-1 py-1 rounded-full border border-gray-200 hover:border-gray-300 transition-colors"
                  >
                    <img src={user?.avatar} alt="User" className="w-8 h-8 rounded-full bg-gray-200 object-cover" />
                    <span className="text-sm font-medium text-gray-700 max-w-[100px] truncate">{user?.name}</span>
                    <ChevronDown size={14} className="text-gray-400" />
                  </button>

                  {profileDropdownOpen && (
                    <div className="absolute right-0 mt-2 w-56 bg-white rounded-xl shadow-lg border border-gray-100 py-2 animate-fade-in-up origin-top-right">
                       <div className="px-4 py-2 border-b border-gray-50 mb-1">
                          <p className="text-sm font-bold text-gray-900">{user?.name}</p>
                          <p className="text-xs text-gray-500 truncate">{user?.email}</p>
                          <p className="text-[10px] uppercase font-bold text-primary-600 mt-1">{user?.role}</p>
                       </div>
                       
                       {/* Student Menu */}
                       {user?.role === 'student' && (
                         <>
                           <Link to="/student/dashboard" className="flex items-center gap-3 px-4 py-2 text-sm text-gray-700 hover:bg-gray-50" onClick={() => setProfileDropdownOpen(false)}>
                              <LayoutDashboard size={16} /> Dashboard
                           </Link>
                           <Link to="/student/room" className="flex items-center gap-3 px-4 py-2 text-sm text-gray-700 hover:bg-gray-50" onClick={() => setProfileDropdownOpen(false)}>
                              <Home size={16} /> My Room
                           </Link>
                           <Link to="/student/profile" className="flex items-center gap-3 px-4 py-2 text-sm text-gray-700 hover:bg-gray-50" onClick={() => setProfileDropdownOpen(false)}>
                              <User size={16} /> Profile Settings
                           </Link>
                         </>
                       )}

                       {/* Parent Menu */}
                       {user?.role === 'parent' && (
                         <>
                           <Link to="/parent/dashboard" className="flex items-center gap-3 px-4 py-2 text-sm text-gray-700 hover:bg-gray-50" onClick={() => setProfileDropdownOpen(false)}>
                              <LayoutDashboard size={16} /> Dashboard
                           </Link>
                           <Link to="/parent/child-profile" className="flex items-center gap-3 px-4 py-2 text-sm text-gray-700 hover:bg-gray-50" onClick={() => setProfileDropdownOpen(false)}>
                              <User size={16} /> Child Profile
                           </Link>
                           <Link to="/parent/settings" className="flex items-center gap-3 px-4 py-2 text-sm text-gray-700 hover:bg-gray-50" onClick={() => setProfileDropdownOpen(false)}>
                              <Settings size={16} /> Notifications
                           </Link>
                         </>
                       )}

                       {/* Manager Menu */}
                       {user?.role === 'manager' && (
                         <>
                           <Link to="/manager/dashboard" className="flex items-center gap-3 px-4 py-2 text-sm text-gray-700 hover:bg-gray-50" onClick={() => setProfileDropdownOpen(false)}>
                              <LayoutDashboard size={16} /> Dashboard
                           </Link>
                           <Link to="/manager/rooms" className="flex items-center gap-3 px-4 py-2 text-sm text-gray-700 hover:bg-gray-50" onClick={() => setProfileDropdownOpen(false)}>
                              <BedDouble size={16} /> Rooms
                           </Link>
                           <Link to="/manager/profile" className="flex items-center gap-3 px-4 py-2 text-sm text-gray-700 hover:bg-gray-50" onClick={() => setProfileDropdownOpen(false)}>
                              <Building size={16} /> Hostel Profile
                           </Link>
                         </>
                       )}

                       {/* Admin Menu */}
                       {user?.role === 'admin' && (
                         <>
                           <Link to="/admin/dashboard" className="flex items-center gap-3 px-4 py-2 text-sm text-gray-700 hover:bg-gray-50" onClick={() => setProfileDropdownOpen(false)}>
                              <LayoutDashboard size={16} /> Dashboard
                           </Link>
                           <Link to="/admin/users" className="flex items-center gap-3 px-4 py-2 text-sm text-gray-700 hover:bg-gray-50" onClick={() => setProfileDropdownOpen(false)}>
                              <Users size={16} /> Manage Users
                           </Link>
                           <Link to="/admin/settings" className="flex items-center gap-3 px-4 py-2 text-sm text-gray-700 hover:bg-gray-50" onClick={() => setProfileDropdownOpen(false)}>
                              <Settings size={16} /> System Settings
                           </Link>
                         </>
                       )}

                       <div className="border-t border-gray-50 my-1"></div>
                       <button onClick={handleLogout} className="w-full flex items-center gap-3 px-4 py-2 text-sm text-red-600 hover:bg-red-50 text-left">
                          <LogOut size={16} /> Logout
                       </button>
                    </div>
                  )}
               </div>
            </div>
          ) : (
            <>
              <Link to="/login" className="text-sm font-medium text-gray-700 hover:text-primary-600">Log In</Link>
              <Link to="/register" className="bg-primary-600 hover:bg-primary-700 text-white px-4 py-2 rounded-full text-sm font-medium transition-all shadow-md hover:shadow-lg">
                Register Now
              </Link>
            </>
          )}
        </div>

        {/* Mobile Menu Toggle */}
        <button 
          className="md:hidden p-2 text-gray-600"
          onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
        >
          {mobileMenuOpen ? <X size={24} /> : <Menu size={24} />}
        </button>
      </div>

      {/* Mobile Menu */}
      {mobileMenuOpen && (
        <div className="md:hidden absolute top-full left-0 w-full bg-white border-t shadow-lg py-4 px-4 flex flex-col gap-4 max-h-[80vh] overflow-y-auto">
          <Link to="/" className="flex items-center gap-3 py-2 text-gray-700" onClick={() => setMobileMenuOpen(false)}>
            <Home size={18} /> Home
          </Link>
          <Link to="/search" className="flex items-center gap-3 py-2 text-gray-700" onClick={() => setMobileMenuOpen(false)}>
            <Map size={18} /> Browse Hostels
          </Link>
          
          {isAuthenticated ? (
            <>
              <div className="py-2 border-t border-gray-100">
                <p className="text-xs font-semibold text-gray-500 uppercase tracking-wider mb-2">My Account ({user?.role})</p>
                {user?.role === 'student' ? (
                  <>
                    <Link to="/student/dashboard" className="flex items-center gap-3 py-2 text-primary-600 font-medium" onClick={() => setMobileMenuOpen(false)}>
                      <LayoutDashboard size={18} /> Dashboard
                    </Link>
                    <Link to="/student/room" className="flex items-center gap-3 py-2 text-gray-700" onClick={() => setMobileMenuOpen(false)}>
                      <Home size={18} /> My Room
                    </Link>
                  </>
                ) : user?.role === 'parent' ? (
                  <>
                     <Link to="/parent/dashboard" className="flex items-center gap-3 py-2 text-primary-600 font-medium" onClick={() => setMobileMenuOpen(false)}>
                      <LayoutDashboard size={18} /> Dashboard
                    </Link>
                    <Link to="/parent/logs" className="flex items-center gap-3 py-2 text-gray-700" onClick={() => setMobileMenuOpen(false)}>
                      <Map size={18} /> Entry/Exit Logs
                    </Link>
                  </>
                ) : user?.role === 'manager' ? (
                  <>
                    <Link to="/manager/dashboard" className="flex items-center gap-3 py-2 text-primary-600 font-medium" onClick={() => setMobileMenuOpen(false)}>
                      <LayoutDashboard size={18} /> Dashboard
                    </Link>
                    <Link to="/manager/rooms" className="flex items-center gap-3 py-2 text-gray-700" onClick={() => setMobileMenuOpen(false)}>
                      <BedDouble size={18} /> Manage Rooms
                    </Link>
                  </>
                ) : (
                  <>
                    <Link to="/admin/dashboard" className="flex items-center gap-3 py-2 text-primary-600 font-medium" onClick={() => setMobileMenuOpen(false)}>
                      <LayoutDashboard size={18} /> Dashboard
                    </Link>
                    <Link to="/admin/hostels" className="flex items-center gap-3 py-2 text-gray-700" onClick={() => setMobileMenuOpen(false)}>
                      <Building size={18} /> Hostels
                    </Link>
                  </>
                )}
                <button onClick={handleLogout} className="w-full flex items-center gap-3 py-2 text-red-600">
                  <LogOut size={18} /> Logout
                </button>
              </div>
            </>
          ) : (
            <>
              <Link to="/partner/register" className="flex items-center gap-3 py-2 text-gray-700" onClick={() => setMobileMenuOpen(false)}>
                <PlusCircle size={18} /> List Your Property
              </Link>
              <Link to="/#how-it-works" className="flex items-center gap-3 py-2 text-gray-700" onClick={() => setMobileMenuOpen(false)}>
                <Info size={18} /> How It Works
              </Link>
              <hr className="border-gray-100" />
              <Link to="/login" className="flex items-center gap-3 py-2 text-gray-700" onClick={() => setMobileMenuOpen(false)}>
                <LogIn size={18} /> Log In
              </Link>
              <Link to="/register" className="flex items-center gap-3 py-2 text-primary-600 font-medium" onClick={() => setMobileMenuOpen(false)}>
                <UserPlus size={18} /> Register as Student
              </Link>
            </>
          )}
        </div>
      )}
    </header>
  );
};

export default Header;
