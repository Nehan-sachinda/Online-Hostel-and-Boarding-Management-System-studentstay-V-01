import React from 'react';
import { MapPin, Wifi } from 'lucide-react';
import { Hostel } from '../types';
import { Link } from 'react-router-dom';

interface HostelCardProps {
  hostel: Hostel;
}

const HostelCard: React.FC<HostelCardProps> = ({ hostel }) => {
  const image = hostel.images?.[0]?.url || `https://picsum.photos/800/600?random=${hostel.id}`;
  const genderLabel = hostel.genderType
    ? hostel.genderType.charAt(0).toUpperCase() + hostel.genderType.slice(1)
    : 'Mixed';
  const price = hostel.priceFrom;

  return (
    <div className="group bg-white rounded-2xl border border-gray-100 shadow-sm hover:shadow-xl transition-all duration-300 flex flex-col h-full overflow-hidden">
      {/* Image Container */}
      <div className="relative h-48 overflow-hidden">
        <img 
          src={image} 
          alt={hostel.name} 
          className="w-full h-full object-cover transform group-hover:scale-110 transition-transform duration-500"
        />
        {hostel.totalRooms != null && hostel.totalRooms > 0 ? (
          <div className="absolute top-3 left-3 bg-green-500 text-white px-2 py-1 rounded-lg text-xs font-semibold shadow-sm">
            {hostel.totalRooms} Room{hostel.totalRooms > 1 ? 's' : ''}
          </div>
        ) : (
          <div className="absolute top-3 left-3 bg-gray-500 text-white px-2 py-1 rounded-lg text-xs font-semibold shadow-sm">
            No rooms yet
          </div>
        )}
      </div>

      {/* Content */}
      <div className="p-5 flex flex-col flex-grow">
        <div className="mb-2">
          <span className={`text-xs font-medium px-2 py-1 rounded-full ${
            hostel.genderType === 'male' ? 'bg-blue-50 text-blue-600' :
            hostel.genderType === 'female' ? 'bg-pink-50 text-pink-600' :
            'bg-purple-50 text-purple-600'
          }`}>
            {genderLabel} Only
          </span>
        </div>

        <h3 className="text-lg font-bold text-gray-900 mb-1 group-hover:text-primary-600 transition-colors">
          {hostel.name}
        </h3>

        <div className="flex items-center text-gray-500 text-sm mb-4">
          <MapPin size={14} className="mr-1" />
          <span className="truncate">{hostel.addressText}, {hostel.cityArea}</span>
        </div>

        <div className="flex gap-2 mb-4">
          {hostel.amenities.slice(0, 3).map((amenity, idx) => (
            <span key={idx} className="text-xs bg-gray-50 text-gray-600 px-2 py-1 rounded border border-gray-100 flex items-center gap-1">
              {amenity === 'WiFi' && <Wifi size={10} />}
              {amenity}
            </span>
          ))}
          {hostel.amenities.length > 3 && (
            <span className="text-xs bg-gray-50 text-gray-500 px-2 py-1 rounded border border-gray-100">
              +{hostel.amenities.length - 3}
            </span>
          )}
        </div>

        <div className="mt-auto pt-4 border-t border-gray-50 flex items-end justify-between">
          <div>
            <p className="text-xs text-gray-500">Starting from</p>
            <p className="text-lg font-bold text-primary-600">
              {price != null ? `LKR ${price.toLocaleString()}` : 'Price TBD'}
              <span className="text-xs text-gray-400 font-normal"> /mo</span>
            </p>
          </div>
          <Link 
            to={`/hostel/${hostel.id}`}
            className="bg-gray-900 text-white text-sm font-medium px-4 py-2 rounded-lg hover:bg-primary-600 transition-colors"
          >
            View Details
          </Link>
        </div>
      </div>
    </div>
  );
};

export default HostelCard;
