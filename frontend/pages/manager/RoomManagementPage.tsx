import React, { useEffect, useMemo, useState } from 'react';
import { Plus, Edit2, Trash2, Loader2, AlertCircle, X } from 'lucide-react';
import { hostelAPI, roomAPI } from '../../utils/api';
import type { Room, Hostel } from '../../types';

interface RoomFormData {
  roomNo: string;
  type: 'single' | 'shared' | 'dorm';
  capacity: number;
  priceMonthly: number;
  floor: string;
  status: 'active' | 'maintenance';
}

const RoomManagementPage: React.FC = () => {
  const [hostels, setHostels] = useState<Hostel[]>([]);
  const [selectedHostelId, setSelectedHostelId] = useState<string>('');
  const [rooms, setRooms] = useState<Room[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  // Modal state
  const [showModal, setShowModal] = useState(false);
  const [editingRoom, setEditingRoom] = useState<any>(null);
  const [formData, setFormData] = useState<RoomFormData>({
    roomNo: '',
    type: 'shared',
    capacity: 1,
    priceMonthly: 0,
    floor: '',
    status: 'active',
  });

  // Delete confirmation modal
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [roomToDelete, setRoomToDelete] = useState<any>(null);

  const selectedHostel = useMemo(
    () => hostels.find((h: any) => (h._id || h.id) === selectedHostelId) || null,
    [hostels, selectedHostelId]
  );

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

  const loadRooms = async (hostelId: string) => {
    if (!hostelId) return;
    setLoading(true);
    setError('');
    try {
      const res: any = await roomAPI.listForHostel(hostelId);
      if (!res.success) {
        setError(res.error || res.message || 'Failed to load rooms');
        setRooms([]);
        return;
      }
      setRooms((res.data ?? []).map((r: any) => ({ ...r, id: r._id || r.id })));
    } catch {
      setError('Failed to load rooms');
      setRooms([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadHostels();
  }, []);

  useEffect(() => {
    if (selectedHostelId) loadRooms(selectedHostelId);
  }, [selectedHostelId]);

  const openAddModal = () => {
    setEditingRoom(null);
    setFormData({
      roomNo: '',
      type: 'shared',
      capacity: 1,
      priceMonthly: 0,
      floor: '',
      status: 'active',
    });
    setShowModal(true);
  };

  const openEditModal = (room: any) => {
    setEditingRoom(room);
    setFormData({
      roomNo: room.roomNo || '',
      type: room.type || 'shared',
      capacity: room.capacity || 1,
      priceMonthly: room.priceMonthly || 0,
      floor: room.floor || '',
      status: room.status || 'active',
    });
    setShowModal(true);
  };

  const closeModal = () => {
    setShowModal(false);
    setEditingRoom(null);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedHostelId) return;

    setSaving(true);
    setError('');

    try {
      if (editingRoom) {
        // Update existing room
        const res: any = await roomAPI.update(editingRoom._id || editingRoom.id, {
          status: formData.status,
          priceMonthly: Math.max(0, formData.priceMonthly || 0),
          capacity: Math.max(1, formData.capacity || 1),
          floor: formData.floor.trim() || undefined,
        });
        if (!res.success) {
          setError(res.error || res.message || 'Failed to update room');
          return;
        }
      } else {
        // Add new room
        const res: any = await roomAPI.addToHostel(selectedHostelId, {
          roomNo: formData.roomNo.trim(),
          type: formData.type,
          capacity: Math.max(1, formData.capacity || 1),
          priceMonthly: Math.max(0, formData.priceMonthly || 0),
          floor: formData.floor.trim() || undefined,
          status: formData.status,
        });
        if (!res.success) {
          setError(res.error || res.message || 'Failed to add room');
          return;
        }
      }

      await loadRooms(selectedHostelId);
      closeModal();
    } catch {
      setError(editingRoom ? 'Failed to update room' : 'Failed to add room');
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteRoom = (room: any) => {
    setRoomToDelete(room);
    setShowDeleteModal(true);
  };

  const confirmDelete = async () => {
    if (!roomToDelete) return;

    setSaving(true);
    setError('');
    try {
      const res: any = await roomAPI.delete(roomToDelete._id || roomToDelete.id);
      if (!res.success) {
        setError(res.error || res.message || 'Failed to delete room');
        return;
      }
      await loadRooms(selectedHostelId);
      setShowDeleteModal(false);
      setRoomToDelete(null);
    } catch {
      setError('Failed to delete room');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Room Management</h1>
          <p className="text-gray-500 text-sm">Manage hostel room inventory and pricing.</p>
        </div>
        <button
          onClick={openAddModal}
          disabled={saving || !selectedHostelId}
          className="bg-gray-900 hover:bg-gray-800 text-white px-4 py-2 rounded-lg text-sm font-semibold flex items-center gap-2 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
        >
          {saving ? <Loader2 size={18} className="animate-spin" /> : <Plus size={18} />} Add Room
        </button>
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
          {selectedHostel && (
            <span className="text-xs text-gray-500 truncate">
              {selectedHostel.addressText}, {selectedHostel.cityArea}
            </span>
          )}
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
      ) : rooms.length === 0 ? (
        <div className="bg-white rounded-2xl border border-gray-200 shadow-sm p-12 text-center">
          <p className="text-gray-500">No rooms yet.</p>
        </div>
      ) : (
        <div className="bg-white rounded-2xl border border-gray-200 shadow-sm overflow-hidden">
          <table className="w-full text-left">
            <thead className="bg-gray-50 border-b border-gray-200">
              <tr>
                <th className="px-6 py-4 text-xs font-semibold text-gray-500 uppercase">Room No</th>
                <th className="px-6 py-4 text-xs font-semibold text-gray-500 uppercase">Type</th>
                <th className="px-6 py-4 text-xs font-semibold text-gray-500 uppercase">Floor</th>
                <th className="px-6 py-4 text-xs font-semibold text-gray-500 uppercase">Capacity</th>
                <th className="px-6 py-4 text-xs font-semibold text-gray-500 uppercase">Status</th>
                <th className="px-6 py-4 text-xs font-semibold text-gray-500 uppercase">Price</th>
                <th className="px-6 py-4 text-xs font-semibold text-gray-500 uppercase text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {rooms.map((room: any) => (
                <tr key={room.id} className="hover:bg-gray-50 transition-colors">
                  <td className="px-6 py-4 text-sm font-bold text-gray-900">{room.roomNo}</td>
                  <td className="px-6 py-4 text-sm text-gray-600">{room.type}</td>
                  <td className="px-6 py-4 text-sm text-gray-600">{room.floor || '-'}</td>
                  <td className="px-6 py-4 text-sm text-gray-600">{room.capacity}</td>
                  <td className="px-6 py-4">
                    <span
                      className={`inline-flex px-2.5 py-0.5 rounded-full text-xs font-bold ${room.status === 'active' ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'
                        }`}
                    >
                      {room.status}
                    </span>
                  </td>
                  <td className="px-6 py-4 text-sm font-medium text-gray-900">
                    LKR {(room.priceMonthly ?? 0).toLocaleString()}
                  </td>
                  <td className="px-6 py-4 text-right">
                    <button
                      onClick={() => openEditModal(room)}
                      className="text-gray-400 hover:text-primary-600 transition-colors p-2"
                      disabled={saving}
                      title="Edit"
                    >
                      <Edit2 size={16} />
                    </button>
                    <button
                      onClick={() => handleDeleteRoom(room)}
                      className="text-gray-400 hover:text-red-600 transition-colors p-2"
                      disabled={saving}
                      title="Delete"
                    >
                      <Trash2 size={16} />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Room Form Modal */}
      {showModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl p-6 w-full max-w-md shadow-xl">
            <div className="flex justify-between items-center mb-6">
              <h2 className="text-xl font-bold text-gray-900">
                {editingRoom ? 'Edit Room' : 'Add New Room'}
              </h2>
              <button
                onClick={closeModal}
                className="text-gray-400 hover:text-gray-600"
                disabled={saving}
              >
                <X size={24} />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Room Number <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  required
                  disabled={!!editingRoom}
                  className="w-full px-3 py-2.5 border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-primary-500 disabled:bg-gray-100"
                  placeholder="e.g., A-101"
                  value={formData.roomNo}
                  onChange={(e) => setFormData({ ...formData, roomNo: e.target.value })}
                />
                {editingRoom && (
                  <p className="text-xs text-gray-500 mt-1">Room number cannot be changed</p>
                )}
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Room Type <span className="text-red-500">*</span>
                </label>
                <select
                  required
                  disabled={!!editingRoom}
                  className="w-full px-3 py-2.5 border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-primary-500 disabled:bg-gray-100"
                  value={formData.type}
                  onChange={(e) => setFormData({ ...formData, type: e.target.value as any })}
                >
                  <option value="single">Single</option>
                  <option value="shared">Shared</option>
                  <option value="dorm">Dorm</option>
                </select>
                {editingRoom && (
                  <p className="text-xs text-gray-500 mt-1">Room type cannot be changed</p>
                )}
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Capacity <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="number"
                    required
                    min="1"
                    className="w-full px-3 py-2.5 border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-primary-500"
                    value={formData.capacity}
                    onChange={(e) => setFormData({ ...formData, capacity: Number(e.target.value) })}
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Floor</label>
                  <input
                    type="text"
                    className="w-full px-3 py-2.5 border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-primary-500"
                    placeholder="e.g., 1"
                    value={formData.floor}
                    onChange={(e) => setFormData({ ...formData, floor: e.target.value })}
                  />
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Monthly Price (LKR) <span className="text-red-500">*</span>
                </label>
                <input
                  type="number"
                  required
                  min="0"
                  step="100"
                  className="w-full px-3 py-2.5 border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-primary-500"
                  placeholder="15000"
                  value={formData.priceMonthly}
                  onChange={(e) => setFormData({ ...formData, priceMonthly: Number(e.target.value) })}
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Status <span className="text-red-500">*</span>
                </label>
                <select
                  required
                  className="w-full px-3 py-2.5 border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-primary-500"
                  value={formData.status}
                  onChange={(e) => setFormData({ ...formData, status: e.target.value as any })}
                >
                  <option value="active">Active</option>
                  <option value="maintenance">Maintenance</option>
                </select>
              </div>

              <div className="flex gap-3 pt-4">
                <button
                  type="button"
                  onClick={closeModal}
                  className="flex-1 px-4 py-2.5 rounded-xl font-medium text-gray-700 hover:bg-gray-100 transition-colors"
                  disabled={saving}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="flex-1 bg-primary-600 text-white px-4 py-2.5 rounded-xl font-medium hover:bg-primary-700 transition-colors flex items-center justify-center gap-2 disabled:opacity-50"
                >
                  {saving ? (
                    <>
                      <Loader2 className="animate-spin" size={18} />
                      {editingRoom ? 'Updating...' : 'Adding...'}
                    </>
                  ) : (
                    editingRoom ? 'Update Room' : 'Add Room'
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Delete Confirmation Modal */}
      {showDeleteModal && roomToDelete && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl p-6 w-full max-w-md shadow-xl">
            <div className="flex justify-between items-center mb-4">
              <h2 className="text-xl font-bold text-gray-900">Delete Room</h2>
              <button
                onClick={() => {
                  setShowDeleteModal(false);
                  setRoomToDelete(null);
                }}
                className="text-gray-400 hover:text-gray-600"
                disabled={saving}
              >
                <X size={24} />
              </button>
            </div>

            <div className="mb-6">
              <p className="text-gray-700">
                Are you sure you want to delete room <strong>{roomToDelete.roomNo}</strong>?
              </p>
              <p className="text-red-600 text-sm mt-2">
                This action cannot be undone.
              </p>
            </div>

            <div className="flex gap-3">
              <button
                type="button"
                onClick={() => {
                  setShowDeleteModal(false);
                  setRoomToDelete(null);
                }}
                className="flex-1 px-4 py-2.5 rounded-xl font-medium text-gray-700 hover:bg-gray-100 transition-colors"
                disabled={saving}
              >
                Cancel
              </button>
              <button
                onClick={confirmDelete}
                disabled={saving}
                className="flex-1 bg-red-600 text-white px-4 py-2.5 rounded-xl font-medium hover:bg-red-700 transition-colors flex items-center justify-center gap-2 disabled:opacity-50"
              >
                {saving ? (
                  <>
                    <Loader2 className="animate-spin" size={18} />
                    Deleting...
                  </>
                ) : (
                  'Delete Room'
                )}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default RoomManagementPage;
