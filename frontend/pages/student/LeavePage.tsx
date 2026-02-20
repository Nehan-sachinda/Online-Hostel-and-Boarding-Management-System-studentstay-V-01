import React, { useState, useEffect, useCallback } from 'react';
import { leaveAPI } from '../../utils/api';
import { LeaveRequest } from '../../types';
import { CalendarDays, Check, Clock, X, Loader2, AlertTriangle, Send } from 'lucide-react';

const statusLabel = (s: string) => {
  switch (s) {
    case 'pending_parent': return 'Pending Parent';
    case 'pending_manager': return 'Pending Manager';
    case 'approved': return 'Approved';
    case 'rejected': return 'Rejected';
    default: return s;
  }
};

const statusColor = (s: string) => {
  switch (s) {
    case 'approved': return 'bg-green-100 text-green-700';
    case 'rejected': return 'bg-red-100 text-red-700';
    case 'pending_manager': return 'bg-blue-100 text-blue-700';
    default: return 'bg-yellow-100 text-yellow-700';
  }
};

const statusIcon = (s: string) => {
  switch (s) {
    case 'approved': return <Check size={14} />;
    case 'rejected': return <X size={14} />;
    default: return <Clock size={14} />;
  }
};

const LeavePage: React.FC = () => {
  const [leaves, setLeaves] = useState<LeaveRequest[]>([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  // Form
  const [fromDate, setFromDate] = useState('');
  const [toDate, setToDate] = useState('');
  const [reason, setReason] = useState('');

  const fetchLeaves = useCallback(async () => {
    try {
      const res = await leaveAPI.getMyLeaves();
      setLeaves(res.data || []);
    } catch {
      setError('Failed to load leave requests');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { fetchLeaves(); }, [fetchLeaves]);

  const handleSubmit = async () => {
    if (!fromDate || !toDate || !reason.trim() || reason.trim().length < 5) {
      setError('All fields are required. Reason must be at least 5 characters.');
      return;
    }
    setSubmitting(true);
    setError('');
    setSuccess('');
    try {
      await leaveAPI.create({ fromDate, toDate, reason });
      setFromDate('');
      setToDate('');
      setReason('');
      setSuccess('Leave request submitted — awaiting parent approval.');
      await fetchLeaves();
    } catch (err: any) {
      setError(err?.error || 'Failed to submit leave request');
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <Loader2 className="animate-spin text-primary-600" size={32} />
      </div>
    );
  }

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Leave Requests</h1>
          <p className="text-gray-500 text-sm">Inform the hostel when you are away. Your parent must approve first.</p>
        </div>
      </div>

      {error && (
        <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg text-sm flex items-center gap-2">
          <AlertTriangle size={16} /> {error}
        </div>
      )}
      {success && (
        <div className="bg-green-50 border border-green-200 text-green-700 px-4 py-3 rounded-lg text-sm flex items-center gap-2">
          <Check size={16} /> {success}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Form */}
        <div className="lg:col-span-1">
          <div className="bg-white rounded-2xl border border-gray-200 p-6 shadow-sm sticky top-24">
            <h3 className="font-bold text-gray-900 mb-4">Request New Leave</h3>
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">From Date</label>
                <input
                  type="date"
                  value={fromDate}
                  onChange={(e) => setFromDate(e.target.value)}
                  className="w-full p-2.5 rounded-lg border border-gray-300 focus:ring-2 focus:ring-primary-200 outline-none"
                  placeholder="Enter [field]"
                  title="From Date"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">To Date</label>
                <input
                  type="date"
                  value={toDate}
                  onChange={(e) => setToDate(e.target.value)}
                  className="w-full p-2.5 rounded-lg border border-gray-300 focus:ring-2 focus:ring-primary-200 outline-none"
                  placeholder="Enter [field]"
                  title="To Date"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Reason</label>
                <textarea
                  rows={3}
                  value={reason}
                  onChange={(e) => setReason(e.target.value)}
                  className="w-full p-3 rounded-lg border border-gray-300 focus:ring-2 focus:ring-primary-200 outline-none"
                  placeholder="Reason for leave (min 5 characters)..."
                  title="Reason for leave (min 5 characters)..."
                />
              </div>

              <div className="bg-blue-50 p-3 rounded-lg text-xs text-blue-700 border border-blue-100">
                Note: Your parent must approve first, then the hostel manager.
              </div>

              <button
                type="button"
                onClick={handleSubmit}
                disabled={submitting}
                className="w-full bg-primary-600 text-white py-2.5 rounded-xl font-bold hover:bg-primary-700 transition-colors shadow-sm disabled:opacity-50 flex items-center justify-center gap-2"
              >
                {submitting ? <Loader2 size={16} className="animate-spin" /> : <Send size={16} />}
                Submit Request
              </button>
            </div>
          </div>
        </div>

        {/* List */}
        <div className="lg:col-span-2 space-y-4">
          <h3 className="font-bold text-gray-700">Recent History</h3>
          {leaves.length === 0 ? (
            <div className="text-center py-12 text-gray-400">
              <CalendarDays size={40} className="mx-auto mb-3 opacity-30" />
              <p className="font-medium">No leave requests yet</p>
            </div>
          ) : (
            leaves.map((req) => {
              const hostel = typeof req.hostelId === 'object' ? req.hostelId : null;
              return (
                <div key={req._id} className="bg-white rounded-xl border border-gray-200 p-5 shadow-sm flex items-center justify-between">
                  <div className="flex gap-4 items-center">
                    <div className="w-12 h-12 bg-gray-100 rounded-lg flex flex-col items-center justify-center text-gray-600 font-bold leading-tight">
                      <span className="text-xs uppercase">{new Date(req.fromDate).toLocaleString('default', { month: 'short' })}</span>
                      <span className="text-lg">{new Date(req.fromDate).getDate()}</span>
                    </div>
                    <div>
                      <p className="font-bold text-gray-900">{req.reason}</p>
                      <p className="text-sm text-gray-500 flex items-center gap-2">
                        <CalendarDays size={14} /> {new Date(req.fromDate).toLocaleDateString()} to {new Date(req.toDate).toLocaleDateString()}
                      </p>
                      {hostel && <p className="text-xs text-gray-400 mt-0.5">🏠 {hostel.name}</p>}
                      {req.rejectionReason && (
                        <p className="text-xs text-red-500 mt-1">Reason: {req.rejectionReason}</p>
                      )}
                    </div>
                  </div>

                  <div className={`px-3 py-1 rounded-full text-xs font-bold flex items-center gap-1 ${statusColor(req.status)}`}>
                    {statusIcon(req.status)}
                    {statusLabel(req.status)}
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
};

export default LeavePage;
