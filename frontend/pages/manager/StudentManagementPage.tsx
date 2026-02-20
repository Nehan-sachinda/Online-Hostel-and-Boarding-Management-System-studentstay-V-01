import React, { useEffect, useMemo, useState } from 'react';
import { Search, MoreVertical, Loader2, AlertCircle } from 'lucide-react';
import { bookingAPI, hostelAPI } from '../../utils/api';
import type { Hostel, Booking } from '../../types';

type Row = {
  id: string;
  fullName: string;
  email: string;
  phone?: string;
  roomNo?: string;
  status: 'checked_in' | 'approved';
  updatedAt?: string;
};

const StudentManagementPage: React.FC = () => {
  const [hostels, setHostels] = useState<Hostel[]>([]);
  const [selectedHostelId, setSelectedHostelId] = useState('');
  const [rows, setRows] = useState<Row[]>([]);
  const [q, setQ] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const filtered = useMemo(() => {
    const s = q.trim().toLowerCase();
    if (!s) return rows;
    return rows.filter((r) =>
      [r.fullName, r.email, r.phone || '', r.roomNo || ''].some((v) => v.toLowerCase().includes(s))
    );
  }, [q, rows]);

  const loadHostels = async () => {
    setLoading(true);
    setError('');
    try {
      const res: any = await hostelAPI.getMyHostels();
      if (!res.success) {
        setError(res.error || res.message || 'Failed to load hostels');
        setHostels([]);
        return;
      }
      const list: Hostel[] = (res.data ?? []).map((h: any) => ({ ...h, id: h._id || h.id }));
      setHostels(list);
      setSelectedHostelId((prev) => prev || list[0]?.id || '');
    } catch {
      setError('Failed to load hostels');
      setHostels([]);
    } finally {
      setLoading(false);
    }
  };

  const loadStudents = async (hostelId: string) => {
    if (!hostelId) return;
    setLoading(true);
    setError('');
    try {
      const [checkedRes, approvedRes] = await Promise.all([
        bookingAPI.getHostelBookings(hostelId, 'checked_in') as any,
        bookingAPI.getHostelBookings(hostelId, 'approved') as any,
      ]);

      const toRows = (bookings: Booking[], status: 'checked_in' | 'approved'): Row[] =>
        (bookings ?? []).map((b: any) => ({
          id: b._id || b.id,
          fullName: b.studentId?.fullName || 'Student',
          email: b.studentId?.email || '',
          phone: b.studentId?.phone,
          roomNo: b.roomId?.roomNo,
          status,
          updatedAt: b.updatedAt || b.approvedAt || b.requestedAt,
        }));

      const merged = [
        ...toRows(checkedRes.success ? (checkedRes.data ?? []) : [], 'checked_in'),
        ...toRows(approvedRes.success ? (approvedRes.data ?? []) : [], 'approved'),
      ].sort((a, b) => String(b.updatedAt || '').localeCompare(String(a.updatedAt || '')));

      setRows(merged);
    } catch {
      setError('Failed to load students');
      setRows([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadHostels();
  }, []);

  useEffect(() => {
    if (selectedHostelId) loadStudents(selectedHostelId);
  }, [selectedHostelId]);

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Student Management</h1>
          <p className="text-gray-500 text-sm">Boarders are derived from approved and checked-in bookings.</p>
        </div>
        <div className="relative">
          <Search className="absolute left-3 top-2.5 text-gray-400" size={18} />
          <input
            type="text"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Search students..."
            className="pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-500"
          />
        </div>
      </div>

      {hostels.length > 1 && (
        <div className="bg-white rounded-2xl border border-gray-200 shadow-sm p-4 flex items-center gap-3">
          <span className="text-sm font-semibold text-gray-700">Hostel:</span>
          <select
            className="border border-gray-300 rounded-lg px-3 py-2 text-sm bg-white"
            value={selectedHostelId}
            onChange={(e) => setSelectedHostelId(e.target.value)}
            title="Select a hostel"
          >
            {hostels.map((h: any) => (
              <option key={h.id} value={h.id}>
                {h.name}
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
      ) : (
        <div className="bg-white rounded-2xl border border-gray-200 shadow-sm overflow-hidden">
          <table className="w-full text-left">
            <thead className="bg-gray-50 border-b border-gray-200">
              <tr>
                <th className="px-6 py-4 text-xs font-semibold text-gray-500 uppercase">Student</th>
                <th className="px-6 py-4 text-xs font-semibold text-gray-500 uppercase">Room</th>
                <th className="px-6 py-4 text-xs font-semibold text-gray-500 uppercase">Phone</th>
                <th className="px-6 py-4 text-xs font-semibold text-gray-500 uppercase">Status</th>
                <th className="px-6 py-4 text-xs font-semibold text-gray-500 uppercase">Updated</th>
                <th className="px-6 py-4 text-xs font-semibold text-gray-500 uppercase text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {filtered.length === 0 ? (
                <tr>
                  <td className="px-6 py-10 text-sm text-gray-500" colSpan={6}>
                    No students found.
                  </td>
                </tr>
              ) : (
                filtered.map((r) => (
                  <tr key={r.id} className="hover:bg-gray-50 transition-colors">
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-3">
                        <div className="w-8 h-8 rounded-full bg-gray-200" />
                        <div>
                          <p className="text-sm font-bold text-gray-900">{r.fullName}</p>
                          <p className="text-xs text-gray-500">{r.email}</p>
                        </div>
                      </div>
                    </td>
                    <td className="px-6 py-4 text-sm font-medium text-gray-900">{r.roomNo || '-'}</td>
                    <td className="px-6 py-4 text-sm text-gray-500">{r.phone || '-'}</td>
                    <td className="px-6 py-4">
                      <span
                        className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-medium ${
                          r.status === 'checked_in' ? 'bg-green-100 text-green-700' : 'bg-blue-100 text-blue-700'
                        }`}
                      >
                        <div className={`w-1.5 h-1.5 rounded-full ${r.status === 'checked_in' ? 'bg-green-600' : 'bg-blue-600'}`} />
                        {r.status === 'checked_in' ? 'Checked In' : 'Approved'}
                      </span>
                    </td>
                    <td className="px-6 py-4 text-sm text-gray-500">
                      {r.updatedAt ? new Date(r.updatedAt).toLocaleString() : '-'}
                    </td>
                    <td className="px-6 py-4 text-right">
                      <button className="text-gray-400 hover:text-gray-600 p-1" title="Actions">
                        <MoreVertical size={16} />
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
};

export default StudentManagementPage;

