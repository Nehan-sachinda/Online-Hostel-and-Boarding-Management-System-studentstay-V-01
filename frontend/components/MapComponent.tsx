import React, { useState } from 'react';
import { MapPin, Navigation } from 'lucide-react';
import { Hostel } from '../types';
import { Link } from 'react-router-dom';

/** Convert [lng, lat] GeoJSON coordinates to percentage-based map position.
 *  Uses a bounding box around the dataset for relative positioning.
 */
function coordsToPercent(
  hostels: Hostel[],
  coords: [number, number]
): { x: number; y: number } {
  const lngs = hostels.map(h => h.location?.coordinates?.[0] ?? 0).filter(Boolean);
  const lats = hostels.map(h => h.location?.coordinates?.[1] ?? 0).filter(Boolean);
  if (lngs.length === 0) return { x: 50, y: 50 };

  const pad = 0.005; // padding in degrees
  const minLng = Math.min(...lngs) - pad;
  const maxLng = Math.max(...lngs) + pad;
  const minLat = Math.min(...lats) - pad;
  const maxLat = Math.max(...lats) + pad;

  const rangeLng = maxLng - minLng || 1;
  const rangeLat = maxLat - minLat || 1;

  const x = 10 + ((coords[0] - minLng) / rangeLng) * 80; // 10%-90% range
  const y = 10 + ((maxLat - coords[1]) / rangeLat) * 80;  // invert lat (north = top)
  return { x: Math.max(5, Math.min(95, x)), y: Math.max(5, Math.min(95, y)) };
}

interface MapComponentProps {
  hostels: Hostel[];
  selectedHostelId?: string;
  onHostelSelect?: (id: string) => void;
  className?: string;
  onLocationSelect?: (coords: { x: number; y: number }) => void;
  interactive?: boolean;
  selectedLocation?: { x: number; y: number };
}

const MapComponent: React.FC<MapComponentProps> = ({ 
  hostels, 
  selectedHostelId, 
  onHostelSelect, 
  className,
  onLocationSelect,
  interactive,
  selectedLocation
}) => {
  const [hoveredId, setHoveredId] = useState<string | null>(null);

  const handleMapClick = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!interactive || !onLocationSelect) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const x = ((e.clientX - rect.left) / rect.width) * 100;
    const y = ((e.clientY - rect.top) / rect.height) * 100;
    onLocationSelect({ x, y });
  };

  return (
    <div 
      className={`relative bg-slate-200 overflow-hidden group ${className} ${interactive ? 'cursor-crosshair' : ''}`}
      onClick={handleMapClick}
    >
      {/* Map Background Pattern - Simulating a map grid/streets */}
      <div 
        className="absolute inset-0 opacity-20 pointer-events-none"
        style={{
          backgroundImage: 'linear-gradient(#94a3b8 1px, transparent 1px), linear-gradient(90deg, #94a3b8 1px, transparent 1px)',
          backgroundSize: '40px 40px'
        }}
      />
      {/* Simulated Roads/Features */}
      <div className="absolute top-1/4 left-0 w-full h-2 bg-white/40 rotate-12 transform origin-left pointer-events-none" />
      <div className="absolute top-0 right-1/4 h-full w-2 bg-white/40 rotate-12 transform origin-top pointer-events-none" />
      <div className="absolute top-1/2 left-1/3 w-32 h-32 bg-blue-300/20 rounded-full blur-xl pointer-events-none" />

      {/* Markers */}
      {hostels.map((hostel) => {
        const isSelected = selectedHostelId === hostel.id;
        const isHovered = hoveredId === hostel.id;
        const pos = coordsToPercent(hostels, hostel.location?.coordinates ?? [0, 0]);
        
        return (
          <div
            key={hostel.id}
            className="absolute transform -translate-x-1/2 -translate-y-full cursor-pointer transition-all duration-300 z-10"
            style={{ left: `${pos.x}%`, top: `${pos.y}%` }}
            onClick={(e) => {
              e.stopPropagation();
              onHostelSelect && onHostelSelect(hostel.id);
            }}
            onMouseEnter={() => setHoveredId(hostel.id)}
            onMouseLeave={() => setHoveredId(null)}
          >
            {/* Tooltip Card (Show on hover or select) */}
            {(isHovered || isSelected) && (
              <div className="absolute bottom-full mb-3 left-1/2 transform -translate-x-1/2 w-48 bg-white rounded-lg shadow-xl p-2 z-50 animate-fade-in-up">
                <img src={hostel.images?.[0]?.url || `https://picsum.photos/400/300?random=${hostel.id}`} alt={hostel.name} className="w-full h-24 object-cover rounded mb-2" />
                <h4 className="font-bold text-xs text-gray-800 line-clamp-1">{hostel.name}</h4>
                <p className="text-xs text-primary-600 font-semibold">{hostel.priceFrom != null ? `LKR ${hostel.priceFrom.toLocaleString()}/mo` : 'Price TBD'}</p>
                {isSelected && !interactive && (
                  <Link to={`/hostel/${hostel.id}`} className="block mt-1 text-center bg-gray-900 text-white text-[10px] py-1 rounded hover:bg-primary-600">
                    View Details
                  </Link>
                )}
                <div className="absolute bottom-[-6px] left-1/2 transform -translate-x-1/2 w-3 h-3 bg-white rotate-45" />
              </div>
            )}

            {/* Pin Icon */}
            <div className={`relative transition-transform ${isSelected || isHovered ? 'scale-125' : 'scale-100'}`}>
              <MapPin 
                size={isSelected ? 40 : 32} 
                className={`${isSelected ? 'text-primary-600 fill-primary-100' : 'text-red-500 fill-red-100'} drop-shadow-md`} 
              />
              <div className="absolute bottom-0 left-1/2 transform -translate-x-1/2 translate-y-1/2 w-2 h-1 bg-black/30 rounded-full blur-[1px]" />
            </div>
          </div>
        );
      })}

      {/* Selected Location Marker (Wizard Mode) */}
      {selectedLocation && (
        <div 
          className="absolute transform -translate-x-1/2 -translate-y-full z-20 animate-bounce"
          style={{ left: `${selectedLocation.x}%`, top: `${selectedLocation.y}%` }}
        >
           <MapPin size={40} className="text-primary-600 fill-primary-100 drop-shadow-xl" />
           <div className="absolute bottom-0 left-1/2 transform -translate-x-1/2 translate-y-1/2 w-3 h-1.5 bg-black/30 rounded-full blur-[2px]" />
        </div>
      )}

      {/* Map Controls (Visual Only) */}
      <div className="absolute bottom-6 right-6 flex flex-col gap-2 pointer-events-auto">
        <button className="bg-white p-2 rounded-lg shadow-md hover:bg-gray-50 text-gray-600">
          <Navigation size={20} />
        </button>
        <div className="bg-white rounded-lg shadow-md flex flex-col">
          <button className="p-2 hover:bg-gray-50 text-gray-600 font-bold border-b">+</button>
          <button className="p-2 hover:bg-gray-50 text-gray-600 font-bold">-</button>
        </div>
      </div>
      
      {/* Map Attribution Mock */}
      <div className="absolute bottom-1 right-1 bg-white/80 px-1 text-[10px] text-gray-500 pointer-events-none">
        © MapData Contributors
      </div>
    </div>
  );
};

export default MapComponent;
