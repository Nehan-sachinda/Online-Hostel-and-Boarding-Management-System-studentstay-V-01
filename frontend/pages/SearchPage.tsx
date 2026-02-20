import React, { useState, useEffect, useCallback } from 'react';
import Header from '../components/Header';
import HostelCard from '../components/HostelCard';
import MapComponent from '../components/MapComponent';
import { hostelAPI, PublicHostelParams } from '../utils/api';
import { Hostel } from '../types';
import { Filter, SlidersHorizontal, Map as MapIcon, List, Search, MapPin, X, Loader2 } from 'lucide-react';

const SearchPage: React.FC = () => {
  const [showMapMobile, setShowMapMobile] = useState(false);
  const [selectedHostelId, setSelectedHostelId] = useState<string | undefined>(undefined);

  // Search State
  const [searchName, setSearchName] = useState('');
  const [searchLocation, setSearchLocation] = useState('');

  // Filters State
  const [priceRange, setPriceRange] = useState(50000);
  const [gender, setGender] = useState('All');
  const [sortBy, setSortBy] = useState('Recommended');

  // API data state
  const [hostels, setHostels] = useState<Hostel[]>([]);
  const [loading, setLoading] = useState(true);
  const [total, setTotal] = useState(0);

  // Read initial query param
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const q = params.get('q');
    if (q) setSearchName(q);
  }, []);

  // Fetch hostels from API
  const fetchHostels = useCallback(async () => {
    setLoading(true);
    const params: PublicHostelParams = {
      priceMax: priceRange < 50000 ? priceRange : undefined,
      limit: 50,
    };
    if (searchName.trim()) params.q = searchName.trim();
    if (searchLocation.trim()) params.cityArea = searchLocation.trim();
    if (gender !== 'All') params.genderType = gender.toLowerCase();

    const sortMap: Record<string, string> = {
      'Price: Low to High': 'price',
      'Price: High to Low': 'price',
      'Rating': 'rating',
    };
    if (sortMap[sortBy]) params.sort = sortMap[sortBy];

    try {
      const res = await hostelAPI.getPublicHostels(params);
      if (res.success) {
        let list: Hostel[] = (res.data || []).map((h: any) => ({ ...h, id: h._id || h.id }));
        // Client-side sort for high-to-low since API only does low-to-high
        if (sortBy === 'Price: Low to High') list.sort((a, b) => (a.priceFrom ?? 0) - (b.priceFrom ?? 0));
        if (sortBy === 'Price: High to Low') list.sort((a, b) => (b.priceFrom ?? 0) - (a.priceFrom ?? 0));
        setHostels(list);
        setTotal((res as any).pagination?.total ?? list.length);
      }
    } catch { /* handled */ }
    setLoading(false);
  }, [searchName, searchLocation, priceRange, gender, sortBy]);

  useEffect(() => {
    fetchHostels();
  }, [fetchHostels]);

  // Clear Search Handler
  const handleClearSearch = () => {
    setSearchName('');
    setSearchLocation('');
  };

  return (
    <div className="h-screen flex flex-col overflow-hidden">
      <Header />
      
      <div className="flex-grow pt-[72px] flex relative">
        {/* Filters Sidebar - Desktop */}
        <aside className="hidden lg:flex flex-col w-80 border-r border-gray-200 bg-white h-full overflow-y-auto p-6 z-20 shadow-[4px_0_24px_rgba(0,0,0,0.02)]">
          <div className="flex items-center gap-2 mb-8 text-gray-900">
            <Filter size={20} />
            <h2 className="font-bold text-lg">Filters</h2>
          </div>

          <div className="space-y-8">
            {/* Price Filter */}
            <div>
              <label className="text-sm font-semibold text-gray-700 mb-4 block">
                Max Price: LKR {priceRange.toLocaleString()}
              </label>
              <input 
                type="range" 
                min="5000" 
                max="50000" 
                step="1000" 
                value={priceRange} 
                onChange={(e) => setPriceRange(Number(e.target.value))}
                className="w-full h-2 bg-gray-200 rounded-lg appearance-none cursor-pointer accent-primary-600"
              />
              <div className="flex justify-between text-xs text-gray-500 mt-2">
                <span>5k</span>
                <span>50k</span>
              </div>
            </div>

            {/* Gender Filter */}
            <div>
              <label className="text-sm font-semibold text-gray-700 mb-3 block">Gender Type</label>
              <div className="flex flex-wrap gap-2">
                {['All', 'Male', 'Female', 'Mixed'].map((type) => (
                  <button
                    key={type}
                    onClick={() => setGender(type)}
                    className={`px-4 py-2 text-sm rounded-lg border transition-all ${
                      gender === type 
                        ? 'bg-primary-50 border-primary-600 text-primary-700 font-medium shadow-sm' 
                        : 'border-gray-200 text-gray-600 hover:bg-gray-50'
                    }`}
                  >
                    {type}
                  </button>
                ))}
              </div>
            </div>

            {/* Room Type */}
            <div>
              <label className="text-sm font-semibold text-gray-700 mb-3 block">Room Type</label>
              <div className="space-y-2">
                {['Single Room', 'Shared Room', 'Dormitory'].map((type) => (
                  <label key={type} className="flex items-center gap-2 cursor-pointer group">
                    <input type="checkbox" className="w-4 h-4 text-primary-600 border-gray-300 rounded focus:ring-primary-500 transition-colors" />
                    <span className="text-sm text-gray-600 group-hover:text-gray-900 transition-colors">{type}</span>
                  </label>
                ))}
              </div>
            </div>

            <button className="w-full bg-gray-900 text-white py-3 rounded-xl font-medium hover:bg-gray-800 transition-all shadow-md hover:shadow-lg transform hover:-translate-y-0.5">
              Apply Filters
            </button>
          </div>
        </aside>

        {/* Main Content Area */}
        <div className="flex-grow flex flex-col h-full overflow-hidden relative">
          
          {/* Mobile Filter Toggle Bar */}
          <div className="lg:hidden bg-white border-b border-gray-200 p-4 flex justify-between items-center z-10 shadow-sm">
             <button className="flex items-center gap-2 text-sm font-medium text-gray-700 border border-gray-300 px-3 py-1.5 rounded-lg active:bg-gray-50">
                <SlidersHorizontal size={16} /> Filters
             </button>
             <button 
                onClick={() => setShowMapMobile(!showMapMobile)}
                className="flex items-center gap-2 text-sm font-medium text-primary-600 bg-primary-50 px-3 py-1.5 rounded-lg active:bg-primary-100"
             >
                {showMapMobile ? <><List size={16}/> Show List</> : <><MapIcon size={16}/> Show Map</>}
             </button>
          </div>

          <div className="flex h-full relative">
            {/* List View */}
            <div className={`
              w-full lg:w-1/2 xl:w-2/5 p-4 md:p-6 overflow-y-auto bg-gray-50 h-full
              ${showMapMobile ? 'hidden' : 'block'} lg:block
            `}>
              
              {/* Search Section */}
              <div className="bg-white rounded-2xl p-5 border border-gray-200 shadow-sm mb-6 animate-fade-in">
                 <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
                    {/* Name Search */}
                    <div className="relative group">
                       <Search className="absolute left-3 top-3 text-gray-400 group-focus-within:text-primary-500 transition-colors" size={18} />
                       <input 
                          type="text" 
                          placeholder="Search by hostel name..." 
                          className="w-full pl-10 pr-8 py-2.5 border border-gray-300 rounded-xl text-sm outline-none focus:ring-2 focus:ring-primary-500/20 focus:border-primary-500 transition-all"
                          value={searchName}
                          onChange={(e) => setSearchName(e.target.value)}
                       />
                       {searchName && (
                          <button onClick={() => setSearchName('')} className="absolute right-3 top-3 text-gray-400 hover:text-gray-600">
                             <X size={16} />
                          </button>
                       )}
                    </div>

                    {/* Location Search */}
                    <div className="relative group">
                       <MapPin className="absolute left-3 top-3 text-gray-400 group-focus-within:text-primary-500 transition-colors" size={18} />
                       <input 
                          type="text" 
                          placeholder="Location (e.g. Homagama)" 
                          className="w-full pl-10 pr-8 py-2.5 border border-gray-300 rounded-xl text-sm outline-none focus:ring-2 focus:ring-primary-500/20 focus:border-primary-500 transition-all"
                          value={searchLocation}
                          onChange={(e) => setSearchLocation(e.target.value)}
                       />
                       {searchLocation && (
                          <button onClick={() => setSearchLocation('')} className="absolute right-3 top-3 text-gray-400 hover:text-gray-600">
                             <X size={16} />
                          </button>
                       )}
                    </div>
                 </div>
                 
                 <div className="flex justify-end items-center gap-3">
                    <button 
                       onClick={handleClearSearch}
                       className="text-sm text-gray-500 hover:text-gray-800 font-medium px-3 py-2 rounded-lg hover:bg-gray-100 transition-colors"
                    >
                       Clear Search
                    </button>
                    <button className="bg-primary-600 hover:bg-primary-700 text-white px-6 py-2 rounded-lg text-sm font-bold shadow-md hover:shadow-lg transition-all transform active:scale-95">
                       Search
                    </button>
                 </div>
              </div>

              {/* Results Header */}
              <div className="flex justify-between items-center mb-6">
                <h1 className="text-xl font-bold text-gray-900">
                  {loading ? '…' : total} Hostels Found
                </h1>
                <select 
                  value={sortBy}
                  onChange={(e) => setSortBy(e.target.value)}
                  className="bg-white border border-gray-200 text-sm font-medium text-gray-700 rounded-lg p-2 outline-none focus:ring-2 focus:ring-primary-500/20 cursor-pointer hover:border-gray-300 transition-colors"
                >
                  <option>Recommended</option>
                  <option>Price: Low to High</option>
                  <option>Price: High to Low</option>
                  <option>Rating</option>
                </select>
              </div>

              {/* Hostel List */}
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-1 gap-6 pb-20">
                {loading ? (
                  <div className="col-span-full flex justify-center py-16">
                    <Loader2 className="animate-spin text-primary-600" size={36} />
                  </div>
                ) : hostels.length === 0 ? (
                   <div className="text-center py-16 bg-white rounded-2xl border border-dashed border-gray-300">
                      <div className="w-16 h-16 bg-gray-100 rounded-full flex items-center justify-center mx-auto mb-4 text-gray-400">
                         <Search size={32} />
                      </div>
                      <h3 className="text-lg font-bold text-gray-900 mb-1">No hostels found</h3>
                      <p className="text-gray-500 text-sm max-w-xs mx-auto">
                         We couldn't find any matches for "{searchName || searchLocation}". 
                         Try adjusting your search terms or filters.
                      </p>
                      <button 
                         onClick={() => { handleClearSearch(); setPriceRange(50000); setGender('All'); }}
                         className="mt-4 text-primary-600 font-semibold text-sm hover:underline"
                      >
                         Reset all filters
                      </button>
                   </div>
                ) : (
                  hostels.map((hostel) => (
                    <div key={hostel.id} onClick={() => setSelectedHostelId(hostel.id)} className="cursor-pointer">
                       <HostelCard hostel={hostel} />
                    </div>
                  ))
                )}
              </div>
            </div>

            {/* Map View */}
            <div className={`
              absolute inset-0 z-0 lg:static lg:block lg:w-1/2 xl:w-3/5 h-full
              ${showMapMobile ? 'block' : 'hidden'}
            `}>
              <MapComponent 
                hostels={hostels} 
                selectedHostelId={selectedHostelId}
                onHostelSelect={setSelectedHostelId}
                className="w-full h-full" 
              />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default SearchPage;
