import React, { useState, useEffect, useCallback } from 'react';
import { complaintAPI } from '../../utils/api';
import { Complaint } from '../../types';
import { Plus, CheckCircle, Clock, AlertTriangle, Loader2 } from 'lucide-react';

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

const ComplaintsPage: React.FC = () => {
  const [complaints, setComplaints] = useState<Complaint[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  // Form state
  const [category, setCategory] = useState('Maintenance');
  const [description, setDescription] = useState('');
  const [priority, setPriority] = useState('medium');

  const fetchComplaints = useCallback(async () => {
    try {
      const res = await complaintAPI.getMyComplaints();
      if (!res.success && res.error) {
        setError(res.error);
        setComplaints([]);
      } else {
        setComplaints(res.data || []);
      }
    } catch (err: any) {
      if (err?.status === 403 || err?.error?.includes('403') || err?.error?.includes('Access denied')) {
        setError('You do not have permission to view complaints. Please ensure you are logged in as a student.');
      } else {
        setError('Failed to load complaints');
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { fetchComplaints(); }, [fetchComplaints]);

  const handleSubmit = async () => {
    if (!description.trim() || description.trim().length < 10) {
      setError('Description must be at least 10 characters');
      return;
    }
    setSubmitting(true);
    setError('');
    try {
      await complaintAPI.create({ category, description, priority });
      setShowForm(false);
      setDescription('');
      setCategory('Maintenance');
      setPriority('medium');
      await fetchComplaints();
    } catch (err: any) {
      setError(err?.error || 'Failed to submit complaint');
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
          <h1 className="text-2xl font-bold text-gray-900">Complaints & Issues</h1>
          <p className="text-gray-500 text-sm">Report maintenance issues or other concerns.</p>
        </div>
        <button
          onClick={() => { setShowForm(!showForm); setError(''); }}
          className="bg-primary-600 hover:bg-primary-700 text-white px-4 py-2 rounded-lg text-sm font-semibold flex items-center gap-2 transition-colors"
        >
          <Plus size={18} /> New Complaint
        </button>
      </div>

      {error && (
        <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg text-sm flex items-center gap-2">
          <AlertTriangle size={16} /> {error}
        </div>
      )}

      {showForm && (
        <div className="bg-white rounded-2xl border border-gray-200 p-6 shadow-md mb-8 animate-fade-in-up">
          <h3 className="font-bold text-gray-900 mb-4">Submit New Complaint</h3>
          <div className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Category</label>
                <select
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                  className="w-full p-2.5 rounded-lg border border-gray-300 focus:ring-2 focus:ring-primary-200 outline-none bg-white"
                  title="Choose a category for the complaint"
                >
                  <option>Maintenance</option>
                  <option>WiFi / Internet</option>
                  <option>Cleanliness</option>
                  <option>Noise Complaint</option>
                  <option>Security</option>
                  <option>Other</option>
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Priority</label>
                <select
                  value={priority}
                  onChange={(e) => setPriority(e.target.value)}
                  className="w-full p-2.5 rounded-lg border border-gray-300 focus:ring-2 focus:ring-primary-200 outline-none bg-white"
                  title="Choose a priority level for the complaint"
                >
                  <option value="low">Low</option>
                  <option value="medium">Medium</option>
                  <option value="high">High</option>
                </select>
              </div>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Description</label>
              <textarea
                rows={4}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                className="w-full p-3 rounded-lg border border-gray-300 focus:ring-2 focus:ring-primary-200 outline-none"
                placeholder="Describe the issue in detail (min 10 characters)..."
              />
            </div>
            <div className="flex justify-end gap-3">
              <button type="button" onClick={() => setShowForm(false)} className="px-4 py-2 text-gray-600 hover:bg-gray-100 rounded-lg font-medium text-sm">Cancel</button>
              <button
                type="button"
                onClick={handleSubmit}
                disabled={submitting}
                className="px-4 py-2 bg-gray-900 text-white rounded-lg font-medium text-sm hover:bg-gray-800 disabled:opacity-50 flex items-center gap-2"
              >
                {submitting && <Loader2 size={14} className="animate-spin" />}
                Submit Report
              </button>
            </div>
          </div>
        </div>
      )}

      {complaints.length === 0 ? (
        <div className="text-center py-16 text-gray-400">
          <AlertTriangle size={40} className="mx-auto mb-3 opacity-30" />
          <p className="font-medium">No complaints yet</p>
          <p className="text-sm">Click "New Complaint" to report an issue.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4">
          {complaints.map((c) => {
            const hostel = typeof c.hostelId === 'object' ? c.hostelId : null;
            const room = typeof c.roomId === 'object' ? c.roomId : null;
            return (
              <div key={c._id} className="bg-white rounded-xl border border-gray-200 p-5 shadow-sm hover:shadow-md transition-all">
                <div className="flex justify-between items-start mb-2">
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-bold text-gray-500 uppercase tracking-wider">{c.category}</span>
                    <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase ${priorityBadge(c.priority)}`}>{c.priority}</span>
                  </div>
                  <span className={`px-2.5 py-0.5 rounded-full text-xs font-medium flex items-center gap-1 ${statusColor(c.status)}`}>
                    {c.status === 'resolved' || c.status === 'closed' ? <CheckCircle size={12} /> : <Clock size={12} />}
                    {statusLabel(c.status)}
                  </span>
                </div>
                <p className="text-gray-800 mb-3">{c.description}</p>
                <div className="flex flex-wrap gap-3 text-xs text-gray-400">
                  {hostel && <span>🏠 {hostel.name}</span>}
                  {room && <span>🚪 Room {room.roomNo}</span>}
                  <span>Submitted on {new Date(c.createdAt || '').toLocaleDateString()}</span>
                </div>
                {c.managerNotes && (
                  <div className="mt-3 bg-blue-50 p-3 rounded-lg text-sm text-blue-700 border border-blue-100">
                    <strong>Manager note:</strong> {c.managerNotes}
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

export default ComplaintsPage;
