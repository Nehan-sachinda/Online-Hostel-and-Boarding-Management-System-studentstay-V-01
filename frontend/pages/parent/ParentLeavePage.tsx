import React, { useState, useEffect, useCallback } from 'react';
import { leaveAPI } from '../../utils/api';
import { LeaveRequest } from '../../types';
import { CalendarDays, Check, X, Clock, Loader2, AlertTriangle } from 'lucide-react';

const statusLabel = (s: string) => {
  switch (s) {
    case 'pending_parent': return 'Awaiting Your Approval';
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

const ParentLeavePage: React.FC = () => {
  const [leaves, setLeaves] = useState<LeaveRequest[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [actionLoading, setActionLoading] = useState<string | null>(null);

  const fetchLeaves = useCallback(async () => {
    try {
      const res = await leaveAPI.getLinkedLeaves();
      setLeaves(res.data || []);
    } catch {
      setError('Failed to load leave requests');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { fetchLeaves(); }, [fetchLeaves]);

  const handleApprove = async (id: string) => {
    setActionLoading(id);
    setError('');
    try {
      await leaveAPI.parentApprove(id);
      await fetchLeaves();
    } catch (err: any) {
      setError(err?.error || 'Failed to approve');
    } finally {
      setActionLoading(null);
    }
  };

  const handleReject = async (id: string) => {
    const reason = prompt('Reason for rejection (optional):');
    setActionLoading(id);
    setError('');
    try {
      await leaveAPI.parentReject(id, reason || undefined);
      await fetchLeaves();
    } catch (err: any) {
      setError(err?.error || 'Failed to reject');
    } finally {
      setActionLoading(null);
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
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Leave Requests</h1>
        <p className="text-gray-500 text-sm">Review leave requests submitted by your linked student(s).</p>
      </div>

      {error && (
        <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg text-sm flex items-center gap-2">
          <AlertTriangle size={16} /> {error}
        </div>
      )}

      {leaves.length === 0 ? (
        <div className="text-center py-16 text-gray-400">
          <CalendarDays size={40} className="mx-auto mb-3 opacity-30" />
          <p className="font-medium">No leave requests</p>
          <p className="text-sm">Your linked student(s) haven't submitted any leave requests yet.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4">
          {leaves.map((req) => {
            const student = typeof req.studentId === 'object' ? req.studentId : null;
            const hostel = typeof req.hostelId === 'object' ? req.hostelId : null;
            const isActing = actionLoading === req._id;

            return (
              <div key={req._id} className="bg-white rounded-xl border border-gray-200 p-6 shadow-sm flex flex-col md:flex-row gap-6 justify-between items-start md:items-center">
                <div className="flex gap-4 items-center">
                  <div className="w-14 h-14 bg-blue-50 text-blue-600 rounded-xl flex flex-col items-center justify-center font-bold leading-tight">
                    <span className="text-xs uppercase">{new Date(req.fromDate).toLocaleString('default', { month: 'short' })}</span>
                    <span className="text-xl">{new Date(req.fromDate).getDate()}</span>
                  </div>
                  <div>
                    <div className="flex items-center gap-2 mb-1">
                      <h3 className="font-bold text-gray-900 text-lg">{req.reason}</h3>
                      <span className={`px-2 py-0.5 rounded text-xs font-bold uppercase ${statusColor(req.status)}`}>
                        {statusLabel(req.status)}
                      </span>
                    </div>
                    <p className="text-sm text-gray-500 flex items-center gap-2">
                      <CalendarDays size={16} /> {new Date(req.fromDate).toLocaleDateString()} <span className="text-gray-300">→</span> {new Date(req.toDate).toLocaleDateString()}
                    </p>
                    {student && <p className="text-xs text-gray-400 mt-1">Student: {student.fullName}</p>}
                    {hostel && <p className="text-xs text-gray-400">Hostel: {hostel.name}</p>}
                    {req.createdAt && <p className="text-xs text-gray-400">Requested on {new Date(req.createdAt).toLocaleDateString()}</p>}
                    {req.rejectionReason && (
                      <p className="text-xs text-red-500 mt-1">Rejection: {req.rejectionReason}</p>
                    )}
                  </div>
                </div>

                {req.status === 'pending_parent' ? (
                  <div className="flex gap-3 w-full md:w-auto mt-4 md:mt-0">
                    <button
                      onClick={() => handleReject(req._id)}
                      disabled={isActing}
                      className="flex-1 md:flex-none px-4 py-2 bg-red-50 text-red-600 font-bold rounded-lg hover:bg-red-100 transition-colors text-sm flex items-center gap-2 justify-center disabled:opacity-50"
                    >
                      {isActing ? <Loader2 size={16} className="animate-spin" /> : <X size={16} />} Reject
                    </button>
                    <button
                      onClick={() => handleApprove(req._id)}
                      disabled={isActing}
                      className="flex-1 md:flex-none px-6 py-2 bg-green-600 text-white font-bold rounded-lg hover:bg-green-700 transition-colors text-sm flex items-center gap-2 justify-center shadow-md disabled:opacity-50"
                    >
                      {isActing ? <Loader2 size={16} className="animate-spin" /> : <Check size={16} />} Approve
                    </button>
                  </div>
                ) : (
                  <div className="text-sm text-gray-400 italic flex items-center gap-1">
                    {req.status === 'pending_manager' && <><Clock size={14} /> Approved by you — awaiting manager</>}
                    {req.status === 'approved' && <><Check size={14} /> Fully approved</>}
                    {req.status === 'rejected' && <><X size={14} /> Rejected</>}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};

export default ParentLeavePage;
