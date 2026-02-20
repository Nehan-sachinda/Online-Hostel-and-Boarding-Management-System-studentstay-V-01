import React from 'react';
import { HashRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import StudentLayout from './layouts/StudentLayout';
import ParentLayout from './layouts/ParentLayout';
import ManagerLayout from './layouts/ManagerLayout';
import AdminLayout from './layouts/AdminLayout';

// Public Pages
import HomePage from './pages/HomePage';
import SearchPage from './pages/SearchPage';
import HostelDetailsPage from './pages/HostelDetailsPage';
import LoginPage from './pages/LoginPage';
import RegisterPage from './pages/RegisterPage';
import RegisterLandingPage from './pages/RegisterLandingPage';
import RegisterStudentPage from './pages/RegisterStudentPage';
import RegisterParentPage from './pages/RegisterParentPage';
import RegisterManagerPage from './pages/RegisterManagerPage';
import ManagerRegisterPage from './pages/ManagerRegisterPage';

// Student Pages
import StudentDashboard from './pages/student/StudentDashboard';
import MyRoomPage from './pages/student/MyRoomPage';
import MyBookingsPage from './pages/student/MyBookingsPage';
import PaymentsPage from './pages/student/PaymentsPage';
import ComplaintsPage from './pages/student/ComplaintsPage';
import LeavePage from './pages/student/LeavePage';
import ProfilePage from './pages/student/ProfilePage';
import FeedbackPage from './pages/student/FeedbackPage';
import NotificationsPage from './pages/student/NotificationsPage';

// Parent Pages
import ParentDashboard from './pages/parent/ParentDashboard';
import ChildLogsPage from './pages/parent/ChildLogsPage';
import ParentLeavePage from './pages/parent/ParentLeavePage';
import ParentSettingsPage from './pages/parent/ParentSettingsPage';
import ChildProfilePage from './pages/parent/ChildProfilePage';
import ParentPaymentPage from './pages/parent/ParentPaymentPage';

// Manager Pages
import ManagerDashboard from './pages/manager/ManagerDashboard';
import RoomManagementPage from './pages/manager/RoomManagementPage';
import BookingRequestsPage from './pages/manager/BookingRequestsPage';
import StudentManagementPage from './pages/manager/StudentManagementPage';
import RentManagementPage from './pages/manager/RentManagementPage';
import ManagerComplaintsPage from './pages/manager/ManagerComplaintsPage';
import ManagerLeavePage from './pages/manager/ManagerLeavePage';
import EntryExitMonitorPage from './pages/manager/EntryExitMonitorPage';
import HostelProfileSettingsPage from './pages/manager/HostelProfileSettingsPage';
import CreateHostelPage from './pages/manager/CreateHostelPage';

// Admin Pages
import AdminDashboard from './pages/admin/AdminDashboard';
import HostelManagementPage from './pages/admin/HostelManagementPage';
import UserManagementPage from './pages/admin/UserManagementPage';
import SystemSettingsPage from './pages/admin/SystemSettingsPage';
import GlobalReportsPage from './pages/admin/GlobalReportsPage';
import HostelApprovalsPage from './pages/admin/HostelApprovalsPage';

// Scroll to top on route change
const ScrollToTop = () => {
  const { pathname } = React.useMemo(() => window.location, []);

  React.useEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname]);

  return null;
};

const App: React.FC = () => {
  return (
    <AuthProvider>
      <Router>
        <ScrollToTop />
        <Routes>
          {/* Public Routes */}
          <Route path="/" element={<HomePage />} />
          <Route path="/search" element={<SearchPage />} />
          <Route path="/hostel/:id" element={<HostelDetailsPage />} />
          <Route path="/login" element={<LoginPage />} />
          <Route path="/register" element={<RegisterLandingPage />} />
          <Route path="/register/student" element={<RegisterStudentPage />} />
          <Route path="/register/parent" element={<RegisterParentPage />} />
          <Route path="/register/manager" element={<RegisterManagerPage />} />
          {/* Legacy routes for backward compatibility */}
          <Route path="/register/old" element={<RegisterPage />} />
          <Route path="/partner/register" element={<ManagerRegisterPage />} />

          {/* Protected Student Routes */}
          <Route path="/student" element={<StudentLayout />}>
            <Route index element={<Navigate to="dashboard" replace />} />
            <Route path="dashboard" element={<StudentDashboard />} />
            <Route path="room" element={<MyRoomPage />} />
            <Route path="bookings" element={<MyBookingsPage />} />
            <Route path="payments" element={<PaymentsPage />} />
            <Route path="complaints" element={<ComplaintsPage />} />
            <Route path="leave" element={<LeavePage />} />
            <Route path="profile" element={<ProfilePage />} />
            <Route path="notifications" element={<NotificationsPage />} />
            <Route path="feedback" element={<FeedbackPage />} />
          </Route>

          {/* Protected Parent Routes */}
          <Route path="/parent" element={<ParentLayout />}>
            <Route index element={<Navigate to="dashboard" replace />} />
            <Route path="dashboard" element={<ParentDashboard />} />
            <Route path="logs" element={<ChildLogsPage />} />
            <Route path="leave" element={<ParentLeavePage />} />
            <Route path="settings" element={<ParentSettingsPage />} />
            <Route path="child-profile" element={<ChildProfilePage />} />
            <Route path="payments" element={<ParentPaymentPage />} />
          </Route>

          {/* Protected Manager Routes */}
          <Route path="/manager" element={<ManagerLayout />}>
            <Route index element={<Navigate to="dashboard" replace />} />
            <Route path="dashboard" element={<ManagerDashboard />} />
            <Route path="create-hostel" element={<CreateHostelPage />} />
            <Route path="rooms" element={<RoomManagementPage />} />
            <Route path="bookings" element={<BookingRequestsPage />} />
            <Route path="students" element={<StudentManagementPage />} />
            <Route path="rent" element={<RentManagementPage />} />
            <Route path="complaints" element={<ManagerComplaintsPage />} />
            <Route path="leave" element={<ManagerLeavePage />} />
            <Route path="logs" element={<EntryExitMonitorPage />} />
            <Route path="profile" element={<HostelProfileSettingsPage />} />
          </Route>

          {/* Protected Admin Routes */}
          <Route path="/admin" element={<AdminLayout />}>
            <Route index element={<Navigate to="dashboard" replace />} />
            <Route path="dashboard" element={<AdminDashboard />} />
            <Route path="approvals" element={<HostelApprovalsPage />} />
            <Route path="hostels" element={<HostelManagementPage />} />
            <Route path="users" element={<UserManagementPage />} />
            <Route path="settings" element={<SystemSettingsPage />} />
            <Route path="reports" element={<GlobalReportsPage />} />
          </Route>

          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </Router>
    </AuthProvider>
  );
};

export default App;
