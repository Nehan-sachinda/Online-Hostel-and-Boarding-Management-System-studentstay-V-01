import React, { useEffect, useMemo, useState } from 'react';
import { Save, Image as ImageIcon, Loader2, AlertCircle, Plus, X } from 'lucide-react';
import { hostelAPI } from '../../utils/api';
import type { Hostel } from '../../types';

const HostelProfileSettingsPage: React.FC = () => {
  const [hostels, setHostels] = useState<Hostel[]>([]);
  const [selectedHostelId, setSelectedHostelId] = useState('');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const selectedHostel = useMemo(
    () => hostels.find((h: any) => (h._id || h.id) === selectedHostelId) || null,
    [hostels, selectedHostelId]
  );

  const [draft, setDraft] = useState<Partial<Hostel>>({});

  useEffect(() => {
    (async () => {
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
        const id = list[0]?.id || '';
        setSelectedHostelId(id);
      } catch {
        setError('Failed to load hostels');
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  useEffect(() => {
    if (!selectedHostel) return;
    setDraft({
      name: selectedHostel.name,
      addressText: selectedHostel.addressText,
      cityArea: selectedHostel.cityArea,
      description: selectedHostel.description,
      genderType: selectedHostel.genderType,
      amenities: selectedHostel.amenities || [],
      images: selectedHostel.images || [],
    });
  }, [selectedHostelId, selectedHostel]);

  const handleSave = async () => {
    if (!selectedHostel) return;
    setSaving(true);
    setError('');
    try {
      const res: any = await hostelAPI.update(selectedHostel.id, {
        name: draft.name,
        addressText: draft.addressText,
        cityArea: draft.cityArea,
        description: draft.description,
        genderType: draft.genderType,
        amenities: draft.amenities,
        images: draft.images,
      });
      if (!res.success) {
        setError(res.error || res.message || 'Failed to save changes');
        return;
      }

      // Refresh local list so UI reflects backend truth
      const refresh: any = await hostelAPI.getMyHostels();
      if (refresh.success) {
        setHostels((refresh.data ?? []).map((h: any) => ({ ...h, id: h._id || h.id })));
      }
    } catch {
      setError('Failed to save changes');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6 animate-fade-in max-w-4xl">
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Hostel Profile</h1>
          <p className="text-gray-500 text-sm">Update your listing details. Published listings will require re-approval.</p>
        </div>
        <button
          onClick={handleSave}
          disabled={saving || !selectedHostel}
          className="bg-gray-900 hover:bg-gray-800 text-white px-6 py-2 rounded-lg text-sm font-bold flex items-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed"
        >
          {saving ? <Loader2 className="animate-spin" size={18} /> : <Save size={18} />} Save Changes
        </button>
      </div>

      {hostels.length > 1 && (
        <div className="bg-white rounded-2xl border border-gray-200 shadow-sm p-4 flex items-center gap-3">
          <span className="text-sm font-semibold text-gray-700">Hostel:</span>
          <select
            className="border border-gray-300 rounded-lg px-3 py-2 text-sm bg-white"
            value={selectedHostelId}
            onChange={(e) => setSelectedHostelId(e.target.value)}
            title="Select hostel"
          >
            {hostels.map((h) => (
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

      {selectedHostel && selectedHostel.status === 'published' && (
        <div className="bg-blue-50 border border-blue-200 rounded-xl p-4 text-blue-800 text-sm flex items-center gap-2">
          <AlertCircle size={18} />
          <div>
            <strong>Note:</strong> This listing is currently published. Any changes you make will require admin re-approval before going live.
          </div>
        </div>
      )}

      {loading ? (
        <div className="flex justify-center items-center h-64">
          <Loader2 className="animate-spin text-primary-600" size={32} />
        </div>
      ) : !selectedHostel ? (
        <div className="bg-white rounded-2xl border border-gray-200 p-12 shadow-sm text-center text-gray-500">
          No hostels found.
        </div>
      ) : (
        <div className="bg-white rounded-2xl border border-gray-200 p-8 shadow-sm space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="col-span-2">
              <label className="block text-sm font-bold text-gray-700 mb-2">Hostel Name</label>
              <input
                type="text"
                value={draft.name || ''}
                onChange={(e) => setDraft((d) => ({ ...d, name: e.target.value }))}
                className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:outline-none"
                placeholder="Enter hostel name"
                title="Hostel name"
              />
            </div>
            <div>
              <label className="block text-sm font-bold text-gray-700 mb-2">Address</label>
              <input
                type="text"
                value={draft.addressText || ''}
                onChange={(e) => setDraft((d) => ({ ...d, addressText: e.target.value }))}
                className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:outline-none"
                placeholder="Enter address"
                title="Hostel address"
              />
            </div>
            <div>
              <label className="block text-sm font-bold text-gray-700 mb-2">City / Area</label>
              <input
                type="text"
                value={draft.cityArea || ''}
                onChange={(e) => setDraft((d) => ({ ...d, cityArea: e.target.value }))}
                className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:outline-none"
                placeholder="Enter city or area"
                title="City or area"
              />
            </div>
            <div className="col-span-2">
              <label className="block text-sm font-bold text-gray-700 mb-2">Description</label>
              <textarea
                rows={4}
                value={draft.description || ''}
                onChange={(e) => setDraft((d) => ({ ...d, description: e.target.value }))}
                className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:outline-none"
                placeholder="Enter description"
                title="Hostel description"
              />
            </div>
          </div>

          <div>
            <label className="block text-sm font-bold text-gray-700 mb-2">Hostel Images</label>
            <p className="text-xs text-gray-500 mb-3">Manage your hostel images. Add direct image URLs from image hosting services.</p>

            <div className="space-y-3">
              {(draft.images || []).map((img: any, index: number) => (
                <div key={index} className="flex gap-2 items-start">
                  <div className="flex-grow">
                    <label className="block text-xs font-medium text-gray-600 mb-1">
                      Image {index + 1} {index === 0 && '(Main)'}
                    </label>
                    <input
                      type="url"
                      className="w-full p-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 outline-none text-sm"
                      placeholder="https://example.com/image.jpg"
                      value={img.url || ''}
                      onChange={(e) => {
                        const newImages = [...(draft.images || [])];
                        newImages[index] = { url: e.target.value };
                        setDraft({ ...draft, images: newImages });
                      }}
                    />
                  </div>
                  {img.url && (
                    <img
                      src={img.url}
                      alt={`Preview ${index + 1}`}
                      className="w-16 h-16 rounded-lg object-cover border border-gray-200 mt-6"
                      onError={(e) => { (e.target as HTMLImageElement).style.display = 'none'; }}
                    />
                  )}
                  <button
                    type="button"
                    onClick={() => {
                      const newImages = (draft.images || []).filter((_: any, i: number) => i !== index);
                      setDraft({ ...draft, images: newImages });
                    }}
                    className="mt-6 p-2 text-red-600 hover:bg-red-50 rounded-lg transition-colors"
                    title="Delete image"
                  >
                    <X size={18} />
                  </button>
                </div>
              ))}
            </div>

            <button
              type="button"
              onClick={() => {
                const newImages = [...(draft.images || []), { url: '' }];
                setDraft({ ...draft, images: newImages });
              }}
              className="mt-3 flex items-center gap-2 text-primary-600 hover:text-primary-700 font-medium text-sm"
            >
              <Plus size={16} />
              Add Image URL
            </button>

            {(draft.images || []).length === 0 && (
              <div className="mt-3 p-4 bg-gray-50 border border-gray-200 rounded-lg text-sm text-gray-600 text-center">
                <ImageIcon size={32} className="mx-auto mb-2 text-gray-400" />
                <p>No images added yet. Click "Add Image URL" to get started.</p>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

export default HostelProfileSettingsPage;

