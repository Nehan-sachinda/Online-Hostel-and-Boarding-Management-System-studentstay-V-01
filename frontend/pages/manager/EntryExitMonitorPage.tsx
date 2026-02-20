import React, { useState, useEffect, useCallback } from 'react';
import { entryExitAPI, hostelAPI } from '../../utils/api';
import { EntryExitLog } from '../../types';
import { ArrowDownRight, ArrowUpRight, Loader2, AlertTriangle, Plus } from 'lucide-react';

const EntryExitMonitorPage: React.FC = () => {
  const [logs, setLogs] = useState<EntryExitLog[]>([]);
  const [hostels, setHostels] = useState<{ _id: string; name: string }[]>([]);
  const [selectedHostel, setSelectedHostel] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // Date filters
  const [fromDate, setFromDate] = useState('');
  const [toDate, setToDate] = useState('');

  // Modal state
  const [showModal, setShowModal] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [students, setStudents] = useState<{ id: string; name: string }[]>([]);
  const [formData, setFormData] = useState({
    studentId: '',
    type: 'entry' as 'entry' | 'exit',
    method: 'manual',
    note: ''
  });

  // Load manager's hostels
  useEffect(() => {
    (async () => {
      try {
        const res = await hostelAPI.getMyHostels();
        const list = (res.data || []).map((h: any) => ({ _id: h._id || h.id, name: h.name }));
        setHostels(list);
        if (list.length > 0) setSelectedHostel(list[0]._id);
      } catch {
        setError('Failed to load your hostels');
      }
    })();
  }, []);

  const fetchLogs = useCallback(async () => {
    if (!selectedHostel) { setLoading(false); return; }
    setLoading(true);
    setError('');
    try {
      const params: Record<string, string> = {};
      if (fromDate) params.from = fromDate;
      if (toDate) params.to = toDate;
      const res = await entryExitAPI.getHostelLogs(selectedHostel, params);
      setLogs(res.data || []);
    } catch {
      setError('Failed to load logs');
    } finally {
      setLoading(false);
    }
  }, [selectedHostel, fromDate, toDate]);

  useEffect(() => { fetchLogs(); }, [fetchLogs]);

  // Fetch checked-in students when hostel changes or modal opens
  useEffect(() => {
    if (selectedHostel && showModal) {
      (async () => {
        try {
          // Import bookingAPI dynamically safely
          const { bookingAPI } = require('../../utils/api');
          const res = await bookingAPI.getHostelBookings(selectedHostel, 'checked_in');
          const list = (res.data || []).map((b: any) => ({
            id: b.studentId._id || b.studentId.id,
            name: b.studentId.fullName || b.studentId.email
          }));
          setStudents(list);
          if (list.length > 0 && !formData.studentId) {
            setFormData(prev => ({ ...prev, studentId: list[0].id }));
          }
        } catch (err) {
          console.error('Failed to load students', err);
        }
      })();
    }
  }, [selectedHostel, showModal]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.studentId) {
      setError('Please select a student');
      return;
    }
    setSubmitting(true);
    setError('');
    try {
      await entryExitAPI.logEntryExit({
        ...formData,
        studentId: formData.studentId
      });
      setShowModal(false);
      setFormData(prev => ({ ...prev, note: '' })); // Reset note
      fetchLogs(); // Refresh list
    } catch (err: any) {
      setError(err.response?.data?.error || 'Failed to create log');
    } finally {
      setSubmitting(false);
    }
  };

  if (loading && logs.length === 0) {
    return (
      <div className="flex items-center justify-center h-64">
        <Loader2 className="animate-spin text-primary-600" size={32} />
      </div>
    );
  }

  return (
    <div className="space-y-6 animate-fade-in relative">
      {/* Header & Controls */}
      <div className="flex flex-col sm:flex-row sm:justify-between sm:items-start gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Entry / Exit Monitor</h1>
          <p className="text-gray-500 text-sm">Real-time log of student movements.</p>
        </div>
        <div className="flex flex-wrap gap-3 items-center">
          {hostels.length > 1 && (
            <select
              value={selectedHostel}
              onChange={(e) => setSelectedHostel(e.target.value)}
              className="border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary-500"
            >
              {hostels.map((h) => (
                <option key={h._id} value={h._id}>{h.name}</option>
              ))}
            </select>
          )}
          <input
            type="date"
            value={fromDate}
            onChange={(e) => setFromDate(e.target.value)}
            className="border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary-500"
          />
          <input
            type="date"
            value={toDate}
            onChange={(e) => setToDate(e.target.value)}
            className="border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary-500"
          />
          <button
            onClick={() => setShowModal(true)}
            className="flex items-center gap-2 bg-primary-600 text-white px-4 py-2 rounded-lg text-sm font-medium hover:bg-primary-700 transition-colors"
          >
            <Plus size={16} /> Record Log
          </button>
        </div>
      </div>

      {error && (
        <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg text-sm flex items-center gap-2">
          <AlertTriangle size={16} /> {error}
        </div>
      )}

      {/* Logs Table or Empty State */}
      {hostels.length === 0 ? (
        <div className="text-center py-16 text-gray-400">
          <Plus size={40} className="mx-auto mb-3 opacity-30" />
          <p className="font-medium">No hostels found</p>
          <p className="text-sm">Create a hostel first to monitor entry/exit logs.</p>
        </div>
      ) : logs.length === 0 ? (
        <div className="text-center py-16 text-gray-400 bg-white rounded-2xl border border-gray-200">
          <ArrowDownRight size={40} className="mx-auto mb-3 opacity-30" />
          <p className="font-medium">No logs yet</p>
          <p className="text-sm">Use the "Record Log" button to add entry/exit records.</p>
        </div>
      ) : (
        <div className="bg-white rounded-2xl border border-gray-200 shadow-sm overflow-hidden">
          <table className="w-full text-left">
            <thead className="bg-gray-50 border-b border-gray-200">
              <tr>
                <th className="px-6 py-4 text-xs font-semibold text-gray-500 uppercase">Student</th>
                <th className="px-6 py-4 text-xs font-semibold text-gray-500 uppercase">Date & Time</th>
                <th className="px-6 py-4 text-xs font-semibold text-gray-500 uppercase">Action</th>
                <th className="px-6 py-4 text-xs font-semibold text-gray-500 uppercase">Method</th>
                <th className="px-6 py-4 text-xs font-semibold text-gray-500 uppercase">Note</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {logs.map((log) => {
                const student = typeof log.studentId === 'object' ? log.studentId : null;
                const dt = new Date(log.loggedAt);
                return (
                  <tr key={log._id} className="hover:bg-gray-50 transition-colors">
                    <td className="px-6 py-4 text-sm font-bold text-gray-900">
                      {student ? student.fullName : 'Student'}
                    </td>
                    <td className="px-6 py-4 text-sm text-gray-600">
                      {dt.toLocaleDateString()} {dt.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                    </td>
                    <td className="px-6 py-4">
                      <span className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold ${log.type === 'entry'
                        ? 'bg-green-100 text-green-700'
                        : 'bg-red-100 text-red-700'
                        }`}>
                        {log.type === 'entry' ? <ArrowDownRight size={14} /> : <ArrowUpRight size={14} />}
                        {log.type === 'entry' ? 'Entry' : 'Exit'}
                      </span>
                    </td>
                    <td className="px-6 py-4 text-sm text-gray-500 capitalize">{log.method}</td>
                    <td className="px-6 py-4 text-sm text-gray-500">{log.note || '—'}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      {/* Create Log Modal */}
      {showModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm p-4">
          <div className="bg-white rounded-2xl shadow-xl w-full max-w-md overflow-hidden animate-scale-in">
            <div className="px-6 py-4 border-b border-gray-100 flex justify-between items-center">
              <h3 className="font-bold text-lg text-gray-900">Record Entry/Exit</h3>
              <button onClick={() => setShowModal(false)} className="text-gray-400 hover:text-gray-600">
                &times;
              </button>
            </div>

            <form onSubmit={handleSubmit} className="p-6 space-y-4">
              {students.length === 0 ? (
                <div className="text-center py-4 text-amber-600 bg-amber-50 rounded-lg text-sm">
                  No checked-in students found in this hostel.
                </div>
              ) : (
                <>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Student</label>
                    <select
                      value={formData.studentId}
                      onChange={e => setFormData({ ...formData, studentId: e.target.value })}
                      className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:ring-2 focus:ring-primary-500 focus:border-transparent outline-none transition-all"
                      required
                    >
                      {students.map(s => (
                        <option key={s.id} value={s.id}>{s.name}</option>
                      ))}
                    </select>
                  </div>

                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">Type</label>
                      <div className="flex bg-gray-100 p-1 rounded-lg">
                        <button
                          type="button"
                          onClick={() => setFormData({ ...formData, type: 'entry' })}
                          className={`flex-1 py-1.5 text-sm font-medium rounded-md transition-all ${formData.type === 'entry' ? 'bg-white shadow text-green-700' : 'text-gray-500 hover:text-gray-700'
                            }`}
                        >
                          Entry
                        </button>
                        <button
                          type="button"
                          onClick={() => setFormData({ ...formData, type: 'exit' })}
                          className={`flex-1 py-1.5 text-sm font-medium rounded-md transition-all ${formData.type === 'exit' ? 'bg-white shadow text-red-700' : 'text-gray-500 hover:text-gray-700'
                            }`}
                        >
                          Exit
                        </button>
                      </div>
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">Method</label>
                      <select
                        value={formData.method}
                        onChange={e => setFormData({ ...formData, method: e.target.value })}
                        className="w-full border border-gray-300 rounded-lg px-3 py-2 outline-none focus:ring-2 focus:ring-primary-500"
                      >
                        <option value="manual">Manual Entry</option>
                        <option value="qr" disabled>QR Scan (Coming Soon)</option>
                        <option value="id_punch" disabled>ID Punch (Coming Soon)</option>
                      </select>
                    </div>
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Note (Optional)</label>
                    <textarea
                      value={formData.note}
                      onChange={e => setFormData({ ...formData, note: e.target.value })}
                      placeholder="Reason, late arrival, etc."
                      className="w-full border border-gray-300 rounded-lg px-3 py-2 outline-none focus:ring-2 focus:ring-primary-500 min-h-[80px]"
                    />
                  </div>
                </>
              )}

              <div className="pt-2 flex gap-3">
                <button
                  type="button"
                  onClick={() => setShowModal(false)}
                  className="flex-1 px-4 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 font-medium transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting || students.length === 0}
                  className="flex-1 px-4 py-2 bg-primary-600 text-white rounded-lg hover:bg-primary-700 disabled:opacity-50 disabled:cursor-not-allowed font-medium transition-colors flex justify-center items-center gap-2"
                >
                  {submitting ? <Loader2 className="animate-spin" size={18} /> : 'Save Log'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default EntryExitMonitorPage;
