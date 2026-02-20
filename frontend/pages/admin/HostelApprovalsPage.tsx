import React, { useEffect, useMemo, useState } from 'react';
import MapComponent from '../../components/MapComponent';
import { Check, X, MapPin, Info, Loader2, AlertCircle } from 'lucide-react';
import { adminHostelAPI } from '../../utils/api';
import type { Hostel } from '../../types';

function mapHostel(h: any): Hostel {
  return { ...h, id: h._id || h.id };
}

const HostelApprovalsPage: React.FC = () => {
  const [pendingHostels, setPendingHostels] = useState<Hostel[]>([]);
  const [selectedHostelId, setSelectedHostelId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState<'approve' | 'reject' | null>(null);
  const [error, setError] = useState('');

  // Rejection modal
  const [showRejectModal, setShowRejectModal] = useState(false);
  const [rejectionReason, setRejectionReason] = useState('');

  const selectedHostel = useMemo(
    () => pendingHostels.find((h) => h.id === selectedHostelId) || null,
    [pendingHostels, selectedHostelId]
  );

  const fetchPending = async () => {
    setLoading(true);
    setError('');
    try {
      const res: any = await adminHostelAPI.listPending();
      if (!res.success) {
        setError(res.error || res.message || 'Failed to fetch pending hostels');
        setPendingHostels([]);
        return;
      }

      const list: Hostel[] = (res.data || []).map(mapHostel);
      setPendingHostels(list);
      setSelectedHostelId((prev) => prev && list.some((h) => h.id === prev) ? prev : (list[0]?.id ?? null));
    } catch {
      setError('Failed to fetch pending hostels');
      setPendingHostels([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchPending();
  }, []);

  const handleApprove = async () => {
    if (!selectedHostel) return;
    setActionLoading('approve');
    setError('');
    try {
      const res: any = await adminHostelAPI.approve(selectedHostel.id);
      if (!res.success) {
        setError(res.error || res.message || 'Failed to approve hostel');
        return;
      }
      await fetchPending();
    } catch {
      setError('Failed to approve hostel');
    } finally {
      setActionLoading(null);
    }
  };

  const handleReject = () => {
    if (!selectedHostel) return;
    setRejectionReason('');
    setShowRejectModal(true);
  };

  const confirmReject = async () => {
    if (!selectedHostel || !rejectionReason.trim()) return;

    setActionLoading('reject');
    setError('');
    try {
      const res: any = await adminHostelAPI.reject(selectedHostel.id, rejectionReason.trim());
      if (!res.success) {
        setError(res.error || res.message || 'Failed to reject hostel');
        return;
      }
      await fetchPending();
      setShowRejectModal(false);
      setRejectionReason('');
    } catch {
      setError('Failed to reject hostel');
    } finally {
      setActionLoading(null);
    }
  };

  return (
    <div className="space-y-6 animate-fade-in h-[calc(100vh-140px)] flex flex-col">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Approvals Queue</h1>
        <p className="text-gray-500 text-sm">Review pending hostel listings before publishing.</p>
      </div>

      {error && (
        <div className="bg-red-50 border border-red-100 rounded-xl p-4 text-red-800 text-sm flex items-center gap-2">
          <AlertCircle size={18} />
          {error}
        </div>
      )}

      {loading ? (
        <div className="flex justify-center items-center flex-1">
          <Loader2 className="animate-spin text-primary-600" size={32} />
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 flex-grow overflow-hidden">
          <div className="bg-white rounded-2xl border border-gray-200 shadow-sm overflow-hidden flex flex-col">
            <div className="p-4 border-b border-gray-100 bg-gray-50">
              <h3 className="font-bold text-gray-700 text-sm">{pendingHostels.length} Pending Requests</h3>
            </div>
            <div className="overflow-y-auto flex-grow">
              {pendingHostels.length === 0 ? (
                <div className="p-8 text-center text-gray-500 text-sm">No pending approvals.</div>
              ) : (
                <div className="divide-y divide-gray-100">
                  {pendingHostels.map((hostel) => (
                    <div
                      key={hostel.id}
                      onClick={() => setSelectedHostelId(hostel.id)}
                      className={`p-4 cursor-pointer transition-colors hover:bg-gray-50 ${selectedHostelId === hostel.id ? 'bg-primary-50 border-l-4 border-primary-600' : ''
                        }`}
                    >
                      <div className="flex justify-between items-start mb-1">
                        <h4 className={`font-bold text-sm ${selectedHostelId === hostel.id ? 'text-primary-800' : 'text-gray-900'}`}>
                          {hostel.name}
                        </h4>
                        <span className="text-xs bg-yellow-100 text-yellow-700 px-2 py-0.5 rounded font-medium">Pending</span>
                      </div>
                      <p className="text-xs text-gray-500 truncate mb-2">
                        {hostel.addressText}, {hostel.cityArea}
                      </p>
                      <div className="flex items-center gap-2 text-[10px] text-gray-400">
                        <span>Submitted by {typeof hostel.managerId === 'object' ? hostel.managerId?.fullName : 'Manager'}</span>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          <div className="lg:col-span-2 bg-white rounded-2xl border border-gray-200 shadow-sm overflow-hidden flex flex-col h-full">
            {selectedHostel ? (
              <div className="flex flex-col h-full">
                <div className="p-6 border-b border-gray-100 flex justify-between items-start bg-gray-50">
                  <div>
                    <h2 className="text-xl font-bold text-gray-900">{selectedHostel.name}</h2>
                    <div className="flex items-center gap-2 text-sm text-gray-600 mt-1">
                      <MapPin size={16} /> {selectedHostel.addressText}, {selectedHostel.cityArea}
                    </div>
                  </div>
                  <div className="flex gap-3">
                    <button
                      onClick={handleReject}
                      disabled={!!actionLoading}
                      className="px-4 py-2 bg-white border border-gray-300 text-red-600 rounded-lg text-sm font-bold hover:bg-red-50 transition-colors flex items-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                      {actionLoading === 'reject' ? <Loader2 size={16} className="animate-spin" /> : <X size={16} />} Reject
                    </button>
                    <button
                      onClick={handleApprove}
                      disabled={!!actionLoading}
                      className="px-4 py-2 bg-green-600 text-white rounded-lg text-sm font-bold hover:bg-green-700 transition-colors flex items-center gap-2 shadow-sm disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                      {actionLoading === 'approve' ? <Loader2 size={16} className="animate-spin" /> : <Check size={16} />} Approve & Publish
                    </button>
                  </div>
                </div>

                <div className="flex-grow overflow-y-auto p-6 space-y-6">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <div>
                      <h4 className="text-xs font-bold text-gray-500 uppercase mb-2">Location Check</h4>
                      <div className="h-48 rounded-xl overflow-hidden border border-gray-200 relative">
                        <MapComponent hostels={[selectedHostel]} className="w-full h-full" />
                      </div>
                    </div>
                    <div>
                      <h4 className="text-xs font-bold text-gray-500 uppercase mb-2">Property Photos</h4>
                      <div className="grid grid-cols-2 gap-2">
                        <img
                          src={selectedHostel.images?.[0]?.url || 'https://picsum.photos/200'}
                          className="w-full h-24 object-cover rounded-lg border border-gray-200"
                          alt="Main"
                        />
                        <div className="w-full h-24 bg-gray-100 rounded-lg border border-gray-200 flex items-center justify-center text-xs text-gray-400">
                          Photo 2
                        </div>
                        <div className="w-full h-24 bg-gray-100 rounded-lg border border-gray-200 flex items-center justify-center text-xs text-gray-400">
                          Photo 3
                        </div>
                        <div className="w-full h-24 bg-gray-100 rounded-lg border border-gray-200 flex items-center justify-center text-xs text-gray-400">
                          Photo 4
                        </div>
                      </div>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                    <div className="p-4 bg-gray-50 rounded-xl border border-gray-100">
                      <p className="text-xs text-gray-500 font-bold uppercase mb-1">Status</p>
                      <p className="text-lg font-bold text-gray-800">{selectedHostel.status}</p>
                    </div>
                    <div className="p-4 bg-gray-50 rounded-xl border border-gray-100">
                      <p className="text-xs text-gray-500 font-bold uppercase mb-1">Hostel Type</p>
                      <p className="text-lg font-bold text-gray-800">
                        {selectedHostel.genderType ? selectedHostel.genderType.charAt(0).toUpperCase() + selectedHostel.genderType.slice(1) : 'Mixed'} Only
                      </p>
                    </div>
                    <div className="p-4 bg-gray-50 rounded-xl border border-gray-100">
                      <p className="text-xs text-gray-500 font-bold uppercase mb-1">Manager</p>
                      <p className="text-lg font-bold text-gray-800">
                        {typeof selectedHostel.managerId === 'object' ? selectedHostel.managerId?.fullName : 'Manager'}
                      </p>
                    </div>
                  </div>

                  <div>
                    <h4 className="text-xs font-bold text-gray-500 uppercase mb-2">Description</h4>
                    <p className="text-sm text-gray-700 leading-relaxed bg-gray-50 p-4 rounded-xl border border-gray-100">
                      {selectedHostel.description || 'No description provided.'}
                    </p>
                  </div>

                  <div>
                    <h4 className="text-xs font-bold text-gray-500 uppercase mb-2">Amenities</h4>
                    <div className="flex flex-wrap gap-2">
                      {(selectedHostel.amenities || []).length === 0 ? (
                        <span className="text-sm text-gray-400">No amenities listed.</span>
                      ) : (
                        selectedHostel.amenities.map((a) => (
                          <span key={a} className="px-3 py-1 bg-white border border-gray-200 rounded-full text-xs font-medium text-gray-600">
                            {a}
                          </span>
                        ))
                      )}
                    </div>
                  </div>
                </div>
              </div>
            ) : (
              <div className="flex flex-col items-center justify-center h-full text-gray-400">
                <Info size={48} className="mb-4 opacity-50" />
                <p>Select a hostel from the list to review details.</p>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Rejection Modal */}
      {showRejectModal && selectedHostel && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl p-6 w-full max-w-md shadow-xl">
            <div className="flex justify-between items-center mb-4">
              <h2 className="text-xl font-bold text-gray-900">Reject Hostel</h2>
              <button
                onClick={() => {
                  setShowRejectModal(false);
                  setRejectionReason('');
                }}
                className="text-gray-400 hover:text-gray-600"
                disabled={!!actionLoading}
              >
                <X size={24} />
              </button>
            </div>

            <div className="mb-6">
              <p className="text-gray-700 mb-4">
                You are about to reject <strong>{selectedHostel.name}</strong>.
              </p>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Rejection Reason <span className="text-red-500">*</span>
              </label>
              <textarea
                className="w-full px-3 py-2.5 border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-primary-500 min-h-[100px]"
                placeholder="Please provide a detailed reason for rejection..."
                value={rejectionReason}
                onChange={(e) => setRejectionReason(e.target.value)}
                disabled={!!actionLoading}
              />
              <p className="text-xs text-gray-500 mt-1">
                This reason will be sent to the manager.
              </p>
            </div>

            <div className="flex gap-3">
              <button
                type="button"
                onClick={() => {
                  setShowRejectModal(false);
                  setRejectionReason('');
                }}
                className="flex-1 px-4 py-2.5 rounded-xl font-medium text-gray-700 hover:bg-gray-100 transition-colors"
                disabled={!!actionLoading}
              >
                Cancel
              </button>
              <button
                onClick={confirmReject}
                disabled={!!actionLoading || !rejectionReason.trim()}
                className="flex-1 bg-red-600 text-white px-4 py-2.5 rounded-xl font-medium hover:bg-red-700 transition-colors flex items-center justify-center gap-2 disabled:opacity-50"
              >
                {actionLoading === 'reject' ? (
                  <>
                    <Loader2 className="animate-spin" size={18} />
                    Rejecting...
                  </>
                ) : (
                  'Reject Hostel'
                )}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default HostelApprovalsPage;

