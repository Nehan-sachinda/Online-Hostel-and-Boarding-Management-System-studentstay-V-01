import React, { useState, useEffect, useCallback } from 'react';
import { leaveAPI, hostelAPI } from '../../utils/api';
import { LeaveRequest } from '../../types';
import { Check, X, CalendarDays, Loader2, AlertTriangle, Clock } from 'lucide-react';

const statusLabel = (s: string) => {
  switch (s) {
    case 'pending_manager': return 'Pending Your Approval';
    case 'approved': return 'Approved';
    case 'rejected': return 'Rejected';
    default: return s;
  }
};

const statusColor = (s: string) => {
  switch (s) {
    case 'approved': return 'bg-green-100 text-green-700';
    case 'rejected': return 'bg-red-100 text-red-700';
    default: return 'bg-yellow-100 text-yellow-700';
  }
};

const ManagerLeavePage: React.FC = () => {
  const [leaves, setLeaves] = useState<LeaveRequest[]>([]);
  const [hostels, setHostels] = useState<{ _id: string; name: string }[]>([]);
  const [selectedHostel, setSelectedHostel] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [actionLoading, setActionLoading] = useState<string | null>(null);

  // Load manager's hostels first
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

  const fetchLeaves = useCallback(async () => {
    if (!selectedHostel) { setLoading(false); return; }
    setLoading(true);
    try {
      const res = await leaveAPI.getHostelLeaves(selectedHostel);
      setLeaves(res.data || []);
    } catch {
      setError('Failed to load leave requests');
    } finally {
      setLoading(false);
    }
  }, [selectedHostel]);

  useEffect(() => { fetchLeaves(); }, [fetchLeaves]);

  const handleApprove = async (id: string) => {
    setActionLoading(id);
    setError('');
    try {
      await leaveAPI.managerApprove(id);
      await fetchLeaves();
    } catch (err: any) {
      setError(err?.error || 'Failed to approve');
    } finally {
      setActionLoading(null);
    }
  };

  const handleReject = async (id: string) => {
    const reason = prompt('Reason for rejection:');
    if (!reason || !reason.trim()) {
      setError('Rejection reason is required');
      return;
    }
    setActionLoading(id);
    setError('');
    try {
      await leaveAPI.managerReject(id, reason);
      await fetchLeaves();
    } catch (err: any) {
      setError(err?.error || 'Failed to reject');
    } finally {
      setActionLoading(null);
    }
  };

  if (loading && leaves.length === 0) {
    return (
      <div className="flex items-center justify-center h-64">
        <Loader2 className="animate-spin text-primary-600" size={32} />
      </div>
    );
  }

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex flex-col sm:flex-row sm:justify-between sm:items-center gap-3">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Leave Approvals</h1>
          <p className="text-gray-500 text-sm">Review student leave requests (parent-approved only).</p>
        </div>
        {hostels.length > 1 && (
          <select
            value={selectedHostel}
            onChange={(e) => setSelectedHostel(e.target.value)}
            className="border border-gray-300 rounded-lg p-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary-500"
            title="Select a hostel to view its leave requests"
          >
            {hostels.map((h) => (
              <option key={h._id} value={h._id}>{h.name}</option>
            ))}
          </select>
        )}
      </div>

      {error && (
        <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg text-sm flex items-center gap-2">
          <AlertTriangle size={16} /> {error}
        </div>
      )}

      {hostels.length === 0 ? (
        <div className="text-center py-16 text-gray-400">
          <CalendarDays size={40} className="mx-auto mb-3 opacity-30" />
          <p className="font-medium">No hostels found</p>
          <p className="text-sm">Create a hostel first to manage leave requests.</p>
        </div>
      ) : leaves.length === 0 ? (
        <div className="text-center py-16 text-gray-400">
          <CalendarDays size={40} className="mx-auto mb-3 opacity-30" />
          <p className="font-medium">No leave requests</p>
          <p className="text-sm">No parent-approved leave requests for this hostel.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4">
          {leaves.map((req) => {
            const student = typeof req.studentId === 'object' ? req.studentId : null;
            const isActing = actionLoading === req._id;

            return (
              <div key={req._id} className="bg-white rounded-xl border border-gray-200 p-6 shadow-sm flex flex-col md:flex-row gap-6 justify-between items-center">
                <div className="flex gap-4 items-center">
                  <div className="w-12 h-12 bg-purple-50 text-purple-600 rounded-xl flex items-center justify-center">
                    <CalendarDays size={24} />
                  </div>
                  <div>
                    <h3 className="font-bold text-gray-900 text-lg">{student ? student.fullName : 'Student'}</h3>
                    <p className="text-sm text-gray-600">{req.reason}</p>
                    <p className="text-xs text-gray-400 mt-1">
                      {new Date(req.fromDate).toLocaleDateString()} to {new Date(req.toDate).toLocaleDateString()}
                    </p>
                    {req.parentDecidedAt && (
                      <p className="text-xs text-green-600 mt-0.5 flex items-center gap-1">
                        <Check size={10} /> Parent approved on {new Date(req.parentDecidedAt).toLocaleDateString()}
                      </p>
                    )}
                    {req.rejectionReason && (
                      <p className="text-xs text-red-500 mt-0.5">Reason: {req.rejectionReason}</p>
                    )}
                  </div>
                </div>

                <div className="flex items-center gap-4">
                  {req.status === 'pending_manager' ? (
                    <>
                      <button
                        onClick={() => handleReject(req._id)}
                        disabled={isActing}
                        className="flex items-center gap-2 px-4 py-2 bg-red-50 text-red-600 rounded-lg font-bold text-sm hover:bg-red-100 disabled:opacity-50"
                      >
                        {isActing ? <Loader2 size={16} className="animate-spin" /> : <X size={16} />} Reject
                      </button>
                      <button
                        onClick={() => handleApprove(req._id)}
                        disabled={isActing}
                        className="flex items-center gap-2 px-4 py-2 bg-green-600 text-white rounded-lg font-bold text-sm hover:bg-green-700 shadow-md disabled:opacity-50"
                      >
                        {isActing ? <Loader2 size={16} className="animate-spin" /> : <Check size={16} />} Approve
                      </button>
                    </>
                  ) : (
                    <span className={`px-3 py-1 rounded-full text-xs font-bold flex items-center gap-1 ${statusColor(req.status)}`}>
                      {req.status === 'approved' ? <Check size={12} /> : <X size={12} />}
                      {statusLabel(req.status)}
                    </span>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};

export default ManagerLeavePage;
