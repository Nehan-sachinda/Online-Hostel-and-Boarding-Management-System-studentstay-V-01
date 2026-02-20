import React, { useState, useEffect, useCallback } from 'react';
import { complaintAPI, hostelAPI } from '../../utils/api';
import { Complaint } from '../../types';
import { Clock, CheckCircle, Loader2, AlertTriangle, MessageSquare } from 'lucide-react';

const statusLabel = (s: string) => {
  switch (s) {
    case 'submitted': return 'Submitted';
    case 'in_progress': return 'In Progress';
    case 'resolved': return 'Resolved';
    case 'closed': return 'Closed';
    default: return s;
  }
};

const statusColor = (s: string) => {
  switch (s) {
    case 'resolved':
    case 'closed':
      return 'bg-green-100 text-green-700';
    case 'in_progress':
      return 'bg-blue-100 text-blue-700';
    default:
      return 'bg-yellow-100 text-yellow-700';
  }
};

const priorityBadge = (p: string) => {
  switch (p) {
    case 'high': return 'bg-red-100 text-red-700';
    case 'medium': return 'bg-orange-100 text-orange-700';
    default: return 'bg-gray-100 text-gray-600';
  }
};

const ManagerComplaintsPage: React.FC = () => {
  const [complaints, setComplaints] = useState<Complaint[]>([]);
  const [hostels, setHostels] = useState<{ _id: string; name: string }[]>([]);
  const [selectedHostel, setSelectedHostel] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [actionLoading, setActionLoading] = useState<string | null>(null);

  // Per-complaint status / notes editing
  const [editStatus, setEditStatus] = useState<Record<string, string>>({});
  const [editNotes, setEditNotes] = useState<Record<string, string>>({});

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

  const fetchComplaints = useCallback(async () => {
    if (!selectedHostel) { setLoading(false); return; }
    setLoading(true);
    try {
      const res = await complaintAPI.getHostelComplaints(selectedHostel);
      setComplaints(res.data || []);
    } catch {
      setError('Failed to load complaints');
    } finally {
      setLoading(false);
    }
  }, [selectedHostel]);

  useEffect(() => { fetchComplaints(); }, [fetchComplaints]);

  const handleUpdate = async (id: string) => {
    const status = editStatus[id];
    const notes = editNotes[id];
    if (!status && !notes) return;
    setActionLoading(id);
    setError('');
    try {
      const payload: any = {};
      if (status) payload.status = status;
      if (notes !== undefined) payload.managerNotes = notes;
      await complaintAPI.update(id, payload);
      setEditStatus((prev) => { const n = { ...prev }; delete n[id]; return n; });
      setEditNotes((prev) => { const n = { ...prev }; delete n[id]; return n; });
      await fetchComplaints();
    } catch (err: any) {
      setError(err?.error || 'Failed to update complaint');
    } finally {
      setActionLoading(null);
    }
  };

  if (loading && complaints.length === 0) {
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
          <h1 className="text-2xl font-bold text-gray-900">Complaints Management</h1>
          <p className="text-gray-500 text-sm">Resolve issues reported by students.</p>
        </div>
        {hostels.length > 1 && (
          <select
            value={selectedHostel}
            onChange={(e) => setSelectedHostel(e.target.value)}
            className="border border-gray-300 rounded-lg p-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary-500"
            title="Select a hostel"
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
          <MessageSquare size={40} className="mx-auto mb-3 opacity-30" />
          <p className="font-medium">No hostels found</p>
          <p className="text-sm">Create a hostel first to manage complaints.</p>
        </div>
      ) : complaints.length === 0 ? (
        <div className="text-center py-16 text-gray-400">
          <CheckCircle size={40} className="mx-auto mb-3 opacity-30" />
          <p className="font-medium">No complaints</p>
          <p className="text-sm">All clear — no complaints for this hostel.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4">
          {complaints.map((complaint) => {
            const student = typeof complaint.studentId === 'object' ? complaint.studentId : null;
            const room = typeof complaint.roomId === 'object' ? complaint.roomId : null;
            const isActing = actionLoading === complaint._id;

            return (
              <div key={complaint._id} className="bg-white rounded-xl border border-gray-200 p-6 shadow-sm">
                <div className="flex justify-between items-start mb-4">
                  <div>
                    <div className="flex items-center gap-2">
                      <h3 className="text-lg font-bold text-gray-900">{complaint.category} Issue</h3>
                      <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase ${priorityBadge(complaint.priority)}`}>{complaint.priority}</span>
                    </div>
                    <p className="text-sm text-gray-500">
                      {student ? student.fullName : 'Student'} {room ? `• Room ${room.roomNo}` : ''}
                    </p>
                  </div>
                  <span className={`px-3 py-1 rounded-full text-xs font-bold ${statusColor(complaint.status)}`}>
                    {statusLabel(complaint.status)}
                  </span>
                </div>

                <p className="text-gray-700 bg-gray-50 p-3 rounded-lg text-sm mb-4">{complaint.description}</p>

                {complaint.managerNotes && (
                  <div className="bg-blue-50 p-3 rounded-lg text-sm text-blue-700 border border-blue-100 mb-4">
                    <strong>Your note:</strong> {complaint.managerNotes}
                  </div>
                )}

                <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3 border-t border-gray-100 pt-4">
                  <div className="text-xs text-gray-400 flex items-center gap-1">
                    <Clock size={12} /> Reported: {new Date(complaint.createdAt || '').toLocaleDateString()}
                    {complaint.resolvedAt && <> • Resolved: {new Date(complaint.resolvedAt).toLocaleDateString()}</>}
                  </div>
                  <div className="flex gap-2 items-center">
                    <select
                      value={editStatus[complaint._id] || ''}
                      onChange={(e) => setEditStatus((prev) => ({ ...prev, [complaint._id]: e.target.value }))}
                      className="text-sm border border-gray-300 rounded-lg p-1.5 focus:outline-none focus:ring-2 focus:ring-primary-500"
                      title="Update status..."
                    >
                      <option value="">Update Status...</option>
                      <option value="in_progress">In Progress</option>
                      <option value="resolved">Resolved</option>
                      <option value="closed">Closed</option>
                    </select>
                    <input
                      type="text"
                      placeholder="Add note..."
                      value={editNotes[complaint._id] || ''}
                      onChange={(e) => setEditNotes((prev) => ({ ...prev, [complaint._id]: e.target.value }))}
                      className="text-sm border border-gray-300 rounded-lg p-1.5 focus:outline-none focus:ring-2 focus:ring-primary-500 w-40"
                    />
                    <button
                      onClick={() => handleUpdate(complaint._id)}
                      disabled={isActing || (!editStatus[complaint._id] && !editNotes[complaint._id])}
                      className="bg-gray-900 text-white px-3 py-1.5 rounded-lg text-sm font-medium hover:bg-gray-800 disabled:opacity-40 flex items-center gap-1"
                    >
                      {isActing && <Loader2 size={12} className="animate-spin" />}
                      Save
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};

export default ManagerComplaintsPage;
