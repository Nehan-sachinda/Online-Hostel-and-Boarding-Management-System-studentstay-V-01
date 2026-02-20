import React, { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { MapPin, Clock, ShieldCheck, History, CalendarDays, Bell, CreditCard, Loader2, AlertCircle } from 'lucide-react';
import { entryExitAPI, guardianAPI, leaveAPI } from '../../utils/api';
import AcceptGuardianInvite from '../../components/AcceptGuardianInvite';

type LinkedStudent = {
  studentId: string;
  fullName: string;
  email: string;
  phone?: string | null;
  status?: string;
};

const ParentDashboard: React.FC = () => {
  const [students, setStudents] = useState<LinkedStudent[]>([]);
  const [selectedStudentId, setSelectedStudentId] = useState<string>('');
  const [logs, setLogs] = useState<any[]>([]);
  const [pendingLeaves, setPendingLeaves] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const selectedStudent = useMemo(
    () => students.find((s) => s.studentId === selectedStudentId) || null,
    [students, selectedStudentId]
  );

  const latestLog = logs[0] || null;
  const currentStatus = latestLog?.type === 'entry' ? 'In' : latestLog?.type === 'exit' ? 'Out' : 'Unknown';
  const lastEntryExit = latestLog?.loggedAt ? new Date(latestLog.loggedAt).toLocaleString() : 'N/A';
  const hostel = latestLog?.hostelId || null;

  const refreshStudents = async () => {
    setLoading(true);
    setError('');
    try {
      const res: any = await guardianAPI.getLinkedStudents();
      if (!res.success) {
        setError(res.error || res.message || 'Failed to fetch linked students');
        setStudents([]);
        return;
      }
      const list = (res.data ?? []).map((s: any) => ({
        studentId: s.studentId,
        fullName: s.fullName,
        email: s.email,
        phone: s.phone,
        status: s.status,
      }));
      setStudents(list);
      setSelectedStudentId((prev) => prev || list[0]?.studentId || '');
    } catch {
      setError('Failed to fetch linked students');
      setStudents([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    refreshStudents();
  }, []);

  useEffect(() => {
    if (!selectedStudentId) return;
    (async () => {
      setLoading(true);
      setError('');
      try {
        const res: any = await entryExitAPI.getLinkedStudentLogs(selectedStudentId, {});
        if (!res.success) {
          setError(res.error || res.message || 'Failed to fetch entry/exit logs');
          setLogs([]);
          return;
        }
        setLogs(res.data ?? []);
      } catch {
        setError('Failed to fetch entry/exit logs');
        setLogs([]);
      } finally {
        setLoading(false);
      }
    })();
  }, [selectedStudentId]);

  useEffect(() => {
    leaveAPI.getLinkedLeaves('pending_parent')
      .then((res: any) => setPendingLeaves((res.data ?? []).length))
      .catch(() => { });
  }, []);

  const recentLogs = logs.slice(0, 3);

  return (
    <div className="space-y-6 animate-fade-in">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Parent Dashboard</h1>
        <p className="text-gray-500 text-sm">Monitor your child's safety and hostel status.</p>
      </div>

      {students.length > 1 && (
        <div className="bg-white rounded-2xl border border-gray-200 shadow-sm p-4 flex items-center gap-3">
          <span className="text-sm font-semibold text-gray-700">Student:</span>
          <select
            className="border border-gray-300 rounded-lg px-3 py-2 text-sm bg-white"
            value={selectedStudentId}
            onChange={(e) => setSelectedStudentId(e.target.value)}
            title="Select a student to view their activity"
          >
            {students.map((s) => (
              <option key={s.studentId} value={s.studentId}>
                {s.fullName}
              </option>
            ))}
          </select>
        </div>
      )}

      {error && (
        <div className="bg-red-50 border border-red-100 rounded-xl p-4 text-red-800 text-sm flex items-center gap-2">
          <AlertCircle size={18} />
          {error}
        </div>
      )}

      {loading ? (
        <div className="flex justify-center items-center h-40">
          <Loader2 className="animate-spin text-primary-600" size={32} />
        </div>
      ) : students.length === 0 ? (
        <AcceptGuardianInvite onInviteAccepted={refreshStudents} />
      ) : (
        <>
          <div className="bg-white rounded-2xl p-6 border border-gray-200 shadow-sm">
            <div className="flex flex-col md:flex-row gap-6 items-start md:items-center justify-between">
              <div className="flex gap-4 items-center">
                <div className="w-16 h-16 rounded-full border-2 border-gray-100 bg-gray-200" />
                <div>
                  <h2 className="text-xl font-bold text-gray-900">{selectedStudent?.fullName || 'No linked student'}</h2>
                  <div className="flex items-center gap-2 text-gray-500 text-sm">
                    <MapPin size={14} /> {hostel ? `${hostel.name} • ${hostel.cityArea}` : 'No hostel data yet'}
                  </div>
                </div>
              </div>

              <div
                className={`px-6 py-3 rounded-xl border flex items-center gap-3 ${currentStatus === 'In'
                  ? 'bg-green-50 border-green-100 text-green-700'
                  : currentStatus === 'Out'
                    ? 'bg-amber-50 border-amber-100 text-amber-700'
                    : 'bg-gray-50 border-gray-200 text-gray-600'
                  }`}
              >
                <div className="relative">
                  <div className={`w-3 h-3 rounded-full ${currentStatus === 'In' ? 'bg-green-500' : currentStatus === 'Out' ? 'bg-amber-500' : 'bg-gray-400'}`} />
                </div>
                <div className="text-right">
                  <p className="text-xs font-semibold uppercase opacity-80">Current Status</p>
                  <p className="font-bold text-lg">
                    {currentStatus === 'In' ? 'INSIDE HOSTEL' : currentStatus === 'Out' ? 'OUTSIDE' : 'UNKNOWN'}
                  </p>
                </div>
              </div>
            </div>

            <div className="mt-6 pt-6 border-t border-gray-100 grid grid-cols-1 md:grid-cols-3 gap-6">
              <div className="flex items-center gap-3">
                <div className="p-2 bg-gray-100 rounded-lg text-gray-600">
                  <Clock size={18} />
                </div>
                <div>
                  <p className="text-xs text-gray-500 font-semibold uppercase">Last Update</p>
                  <p className="text-sm font-medium text-gray-900">{lastEntryExit}</p>
                </div>
              </div>
              <div className="flex items-center gap-3">
                <div className="p-2 bg-blue-100 rounded-lg text-blue-600">
                  <ShieldCheck size={18} />
                </div>
                <div>
                  <p className="text-xs text-gray-500 font-semibold uppercase">Safety Status</p>
                  <p className="text-sm font-medium text-gray-900">Linked</p>
                </div>
              </div>
              <div className="flex items-center gap-3">
                <div className="p-2 bg-purple-100 rounded-lg text-purple-600">
                  <Bell size={18} />
                </div>
                <div>
                  <p className="text-xs text-gray-500 font-semibold uppercase">Pending Alerts</p>
                  <p className="text-sm font-medium text-gray-900">{pendingLeaves} Leave Requests</p>
                </div>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="bg-white rounded-2xl border border-gray-200 shadow-sm p-6">
              <div className="flex justify-between items-center mb-6">
                <h3 className="font-bold text-gray-900 flex items-center gap-2">
                  <History size={18} className="text-gray-400" /> Recent Activity
                </h3>
                <Link to="/parent/logs" className="text-sm text-primary-600 hover:text-primary-700 font-medium">
                  View Full Log
                </Link>
              </div>

              <div className="space-y-4">
                {recentLogs.length === 0 ? (
                  <p className="text-sm text-gray-500">No logs yet.</p>
                ) : (
                  recentLogs.map((log) => {
                    const dt = new Date(log.loggedAt);
                    return (
                      <div key={log._id} className="flex gap-4 items-start">
                        <div className="flex flex-col items-center">
                          <div className={`w-2 h-2 rounded-full ${log.type === 'entry' ? 'bg-green-500' : 'bg-red-500'}`} />
                          <div className="w-0.5 h-full bg-gray-100 my-1" />
                        </div>
                        <div className="pb-4">
                          <p className="text-sm font-bold text-gray-900">
                            {log.type === 'entry' ? 'Entry' : 'Exit'} @ {dt.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                          </p>
                          <p className="text-xs text-gray-500">{dt.toLocaleDateString()}</p>
                        </div>
                      </div>
                    );
                  })
                )}
              </div>
            </div>

            <div className="bg-white rounded-2xl border border-gray-200 shadow-sm p-6">
              <h3 className="font-bold text-gray-900 mb-6">Quick Actions</h3>
              <div className="grid grid-cols-1 gap-3">
                <Link to="/parent/payments" className="flex items-center justify-between p-4 rounded-xl border border-green-100 bg-green-50 hover:bg-green-100 transition-colors group">
                  <div className="flex items-center gap-3">
                    <div className="p-2 bg-green-200 text-green-700 rounded-lg">
                      <CreditCard size={20} />
                    </div>
                    <span className="font-bold text-green-900">Pay Hostel Rent</span>
                  </div>
                  <span className="text-xs font-bold text-green-700 bg-white px-2 py-1 rounded">VIEW</span>
                </Link>
                <Link to="/parent/logs" className="flex items-center justify-between p-4 rounded-xl border border-gray-100 hover:bg-gray-50 transition-colors group">
                  <div className="flex items-center gap-3">
                    <div className="p-2 bg-blue-50 text-blue-600 rounded-lg">
                      <History size={20} />
                    </div>
                    <span className="font-medium text-gray-700">View Entry/Exit Log</span>
                  </div>
                  <Clock size={16} className="text-gray-400 group-hover:text-blue-500" />
                </Link>
                <Link to="/parent/leave" className="flex items-center justify-between p-4 rounded-xl border border-gray-100 hover:bg-gray-50 transition-colors group">
                  <div className="flex items-center gap-3">
                    <div className="p-2 bg-purple-50 text-purple-600 rounded-lg">
                      <CalendarDays size={20} />
                    </div>
                    <span className="font-medium text-gray-700">View Leave Requests</span>
                  </div>
                  {pendingLeaves > 0 && <span className="bg-red-500 text-white text-xs px-2 py-0.5 rounded-full">{pendingLeaves} New</span>}
                </Link>
                <Link to="/parent/settings" className="flex items-center justify-between p-4 rounded-xl border border-gray-100 hover:bg-gray-50 transition-colors group">
                  <div className="flex items-center gap-3">
                    <div className="p-2 bg-gray-100 text-gray-600 rounded-lg">
                      <Bell size={20} />
                    </div>
                    <span className="font-medium text-gray-700">Notification Settings</span>
                  </div>
                </Link>
              </div>
            </div>
          </div>
        </>
      )}
    </div>
  );
};

export default ParentDashboard;

