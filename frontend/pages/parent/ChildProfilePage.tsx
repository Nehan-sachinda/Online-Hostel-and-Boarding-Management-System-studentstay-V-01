import React, { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { MapPin, Phone, Shield, Home, CreditCard, Loader2, AlertCircle } from 'lucide-react';
import { entryExitAPI, guardianAPI } from '../../utils/api';

type LinkedStudent = {
  studentId: string;
  fullName: string;
  email: string;
  phone?: string | null;
};

const ChildProfilePage: React.FC = () => {
  const [students, setStudents] = useState<LinkedStudent[]>([]);
  const [selectedStudentId, setSelectedStudentId] = useState('');
  const [logs, setLogs] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const selectedStudent = useMemo(
    () => students.find((s) => s.studentId === selectedStudentId) || null,
    [students, selectedStudentId]
  );

  const latestLog = logs[0] || null;
  const hostel = latestLog?.hostelId || null;

  useEffect(() => {
    (async () => {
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
        }));
        setStudents(list);
        setSelectedStudentId((prev) => prev || list[0]?.studentId || '');
      } catch {
        setError('Failed to fetch linked students');
        setStudents([]);
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  useEffect(() => {
    if (!selectedStudentId) return;
    (async () => {
      setLoading(true);
      setError('');
      try {
        const res: any = await entryExitAPI.getLinkedStudentLogs(selectedStudentId, {});
        if (!res.success) {
          setError(res.error || res.message || 'Failed to fetch logs');
          setLogs([]);
          return;
        }
        setLogs(res.data ?? []);
      } catch {
        setError('Failed to fetch logs');
        setLogs([]);
      } finally {
        setLoading(false);
      }
    })();
  }, [selectedStudentId]);

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex justify-between items-center">
        <h1 className="text-2xl font-bold text-gray-900">Child Profile</h1>
        <Link to="/parent/payments" className="bg-primary-600 text-white px-4 py-2 rounded-lg text-sm font-bold flex items-center gap-2 hover:bg-primary-700 transition-colors shadow-sm">
          <CreditCard size={16} /> Pay Rent
        </Link>
      </div>

      {students.length > 1 && (
        <div className="bg-white rounded-2xl border border-gray-200 shadow-sm p-4 flex items-center gap-3">
          <span className="text-sm font-semibold text-gray-700">Student:</span>
          <select
            className="border border-gray-300 rounded-lg px-3 py-2 text-sm bg-white"
            value={selectedStudentId}
            onChange={(e) => setSelectedStudentId(e.target.value)}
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
        <div className="flex justify-center items-center h-64">
          <Loader2 className="animate-spin text-primary-600" size={32} />
        </div>
      ) : !selectedStudent ? (
        <div className="bg-white rounded-2xl border border-gray-200 p-12 shadow-sm text-center text-gray-500">
          No linked student.
        </div>
      ) : (
        <div className="bg-white rounded-2xl border border-gray-200 p-8 shadow-sm">
          <div className="flex flex-col md:flex-row gap-8 items-start">
            <div className="flex flex-col items-center gap-4">
              <div className="w-32 h-32 rounded-full object-cover border-4 border-gray-100 bg-gray-200" />
              <div className="text-center">
                <h2 className="font-bold text-xl text-gray-900">{selectedStudent.fullName}</h2>
                <p className="text-sm text-gray-500">{selectedStudent.email}</p>
              </div>
            </div>

            <div className="flex-grow w-full space-y-8">
              <div>
                <h3 className="text-sm font-bold text-gray-900 uppercase tracking-wide border-b border-gray-100 pb-2 mb-4">Personal Information</h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div>
                    <label className="text-xs text-gray-500 font-semibold block mb-1">Mobile Number</label>
                    <div className="flex items-center gap-2 text-gray-700">
                      <Phone size={16} className="text-gray-400" /> {selectedStudent.phone || '-'}
                    </div>
                  </div>
                  <div>
                    <label className="text-xs text-gray-500 font-semibold block mb-1">Link Status</label>
                    <div className="flex items-center gap-2 text-gray-700">
                      <Shield size={16} className="text-gray-400" /> Active
                    </div>
                  </div>
                </div>
              </div>

              <div>
                <h3 className="text-sm font-bold text-gray-900 uppercase tracking-wide border-b border-gray-100 pb-2 mb-4">Accommodation Details</h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6 bg-gray-50 p-6 rounded-xl border border-gray-100">
                  <div>
                    <label className="text-xs text-gray-500 font-semibold block mb-1">Hostel Name</label>
                    <div className="flex items-center gap-2 text-gray-900 font-bold">
                      <Home size={16} className="text-primary-600" /> {hostel?.name || 'N/A'}
                    </div>
                  </div>
                  <div>
                    <label className="text-xs text-gray-500 font-semibold block mb-1">Last Event</label>
                    <div className="text-gray-900 font-bold">
                      {latestLog ? `${latestLog.type} @ ${new Date(latestLog.loggedAt).toLocaleString()}` : 'N/A'}
                    </div>
                  </div>
                  <div>
                    <label className="text-xs text-gray-500 font-semibold block mb-1">Location</label>
                    <div className="flex items-center gap-2 text-gray-700 text-sm">
                      <MapPin size={16} className="text-gray-400" /> {hostel?.addressText || '-'}
                    </div>
                  </div>
                  <div>
                    <label className="text-xs text-gray-500 font-semibold block mb-1">City / Area</label>
                    <div className="text-gray-700 text-sm">{hostel?.cityArea || '-'}</div>
                  </div>
                </div>
              </div>

              <div>
                <div className="bg-red-50 border border-red-100 p-4 rounded-xl flex items-start gap-3">
                  <Shield size={20} className="text-red-500 mt-0.5" />
                  <div>
                    <h4 className="font-bold text-red-700 text-sm">Emergency Protocol</h4>
                    <p className="text-xs text-red-600 mt-1">If you suspect an emergency, contact the hostel management or local authorities.</p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default ChildProfilePage;

