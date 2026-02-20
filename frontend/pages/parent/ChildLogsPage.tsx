import React, { useState, useEffect, useCallback } from 'react';
import { entryExitAPI, guardianAPI } from '../../utils/api';
import { EntryExitLog } from '../../types';
import { Filter, ArrowDownRight, ArrowUpRight, Loader2, AlertTriangle, Users } from 'lucide-react';

const ChildLogsPage: React.FC = () => {
  const [logs, setLogs] = useState<EntryExitLog[]>([]);
  const [students, setStudents] = useState<{ _id: string; fullName: string }[]>([]);
  const [selectedStudent, setSelectedStudent] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // Date filters
  const [fromDate, setFromDate] = useState('');
  const [toDate, setToDate] = useState('');

  // Load linked students
  useEffect(() => {
    (async () => {
      try {
        const res = await guardianAPI.getLinkedStudents();
        const list = (res.data || []).map((s: any) => ({ _id: s._id || s.id, fullName: s.fullName }));
        setStudents(list);
        if (list.length > 0) setSelectedStudent(list[0]._id);
      } catch {
        setError('Failed to load linked students');
      }
    })();
  }, []);

  const fetchLogs = useCallback(async () => {
    if (!selectedStudent) { setLoading(false); return; }
    setLoading(true);
    setError('');
    try {
      const params: Record<string, string> = {};
      if (fromDate) params.from = fromDate;
      if (toDate) params.to = toDate;
      const res = await entryExitAPI.getLinkedStudentLogs(selectedStudent, params);
      setLogs(res.data || []);
    } catch {
      setError('Failed to load logs');
    } finally {
      setLoading(false);
    }
  }, [selectedStudent, fromDate, toDate]);

  useEffect(() => { fetchLogs(); }, [fetchLogs]);

  if (loading && logs.length === 0) {
    return (
      <div className="flex items-center justify-center h-64">
        <Loader2 className="animate-spin text-primary-600" size={32} />
      </div>
    );
  }

  const selectedStudentName = students.find(s => s._id === selectedStudent)?.fullName || 'your child';

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex flex-col sm:flex-row sm:justify-between sm:items-start gap-3">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Entry / Exit Logs</h1>
          <p className="text-gray-500 text-sm">Movement history for {selectedStudentName}.</p>
        </div>
        <div className="flex flex-wrap gap-3 items-center">
          {students.length > 1 && (
            <select
              value={selectedStudent}
              onChange={(e) => setSelectedStudent(e.target.value)}
              className="border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary-500"
            >
              {students.map((s) => (
                <option key={s._id} value={s._id}>{s.fullName}</option>
              ))}
            </select>
          )}
          <input
            type="date"
            value={fromDate}
            onChange={(e) => setFromDate(e.target.value)}
            placeholder="From"
            className="border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary-500"
          />
          <input
            type="date"
            value={toDate}
            onChange={(e) => setToDate(e.target.value)}
            placeholder="To"
            className="border border-gray-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary-500"
          />
        </div>
      </div>

      {error && (
        <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg text-sm flex items-center gap-2">
          <AlertTriangle size={16} /> {error}
        </div>
      )}

      {students.length === 0 ? (
        <div className="text-center py-16 text-gray-400">
          <Users size={40} className="mx-auto mb-3 opacity-30" />
          <p className="font-medium">No linked students</p>
          <p className="text-sm">You don't have any linked students yet.</p>
        </div>
      ) : logs.length === 0 ? (
        <div className="text-center py-16 text-gray-400 bg-white rounded-2xl border border-gray-200">
          <ArrowDownRight size={40} className="mx-auto mb-3 opacity-30" />
          <p className="font-medium">No logs available</p>
          <p className="text-sm">Entry/exit logs will appear here when activity is recorded.</p>
        </div>
      ) : (
        <div className="bg-white rounded-2xl border border-gray-200 shadow-sm overflow-hidden">
          <table className="w-full text-left">
            <thead className="bg-gray-50 border-b border-gray-200">
              <tr>
                <th className="px-6 py-4 text-xs font-semibold text-gray-500 uppercase">Date & Time</th>
                <th className="px-6 py-4 text-xs font-semibold text-gray-500 uppercase">Action</th>
                <th className="px-6 py-4 text-xs font-semibold text-gray-500 uppercase">Hostel</th>
                <th className="px-6 py-4 text-xs font-semibold text-gray-500 uppercase">Method</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {logs.map((log) => {
                const hostel = typeof log.hostelId === 'object' ? log.hostelId : null;
                const dt = new Date(log.loggedAt);
                return (
                  <tr key={log._id} className="hover:bg-gray-50 transition-colors">
                    <td className="px-6 py-4 text-sm font-medium text-gray-900">
                      {dt.toLocaleDateString()} {dt.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                    </td>
                    <td className="px-6 py-4">
                      <span className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold ${
                        log.type === 'entry'
                          ? 'bg-green-100 text-green-700'
                          : 'bg-red-100 text-red-700'
                      }`}>
                        {log.type === 'entry' ? <ArrowDownRight size={14} /> : <ArrowUpRight size={14} />}
                        {log.type === 'entry' ? 'Entry' : 'Exit'}
                      </span>
                    </td>
                    <td className="px-6 py-4 text-sm text-gray-500">
                      {hostel ? hostel.name : '—'}
                    </td>
                    <td className="px-6 py-4 text-sm text-gray-500 capitalize">{log.method}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
};

export default ChildLogsPage;
