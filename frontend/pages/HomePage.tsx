import React, { useState, useEffect } from 'react';
import { Search, MapPin, Shield, Clock, Home, ArrowRight, UserCheck, Loader2 } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import Header from '../components/Header';
import Footer from '../components/Footer';
import HostelCard from '../components/HostelCard';
import MapComponent from '../components/MapComponent';
import { hostelAPI } from '../utils/api';
import { Hostel } from '../types';

const HomePage: React.FC = () => {
  const navigate = useNavigate();
  const [searchLocation, setSearchLocation] = useState('');
  const [hostels, setHostels] = useState<Hostel[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchFeatured = async () => {
      setLoading(true);
      try {
        const res = await hostelAPI.getPublicHostels({ limit: 6, sort: 'recommended' });
        if (res.success && res.data) {
          const mapped = (Array.isArray(res.data) ? res.data : res.data).map((h: any) => ({ ...h, id: h._id || h.id }));
          setHostels(mapped);
        }
      } catch { /* network error handled by apiRequest */ }
      setLoading(false);
    };
    fetchFeatured();
  }, []);

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    navigate(`/search${searchLocation ? `?q=${encodeURIComponent(searchLocation)}` : ''}`);
  };

  return (
    <div className="min-h-screen flex flex-col">
      <Header />

      {/* Hero Section */}
      <section className="relative pt-20 pb-12 lg:pt-32 lg:pb-24 overflow-hidden">
        {/* Background */}
        <div className="absolute inset-0 z-0">
          <img 
            src="https://images.unsplash.com/photo-1555854877-bab0e564b8d5?ixlib=rb-1.2.1&auto=format&fit=crop&w=1920&q=80" 
            alt="Students studying" 
            className="w-full h-full object-cover opacity-10"
          />
          <div className="absolute inset-0 bg-gradient-to-b from-white/0 via-white/80 to-white"></div>
        </div>

        <div className="container mx-auto px-4 md:px-6 relative z-10">
          <div className="max-w-3xl mx-auto text-center mb-10">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-primary-50 text-primary-700 text-sm font-medium mb-6">
              <span className="relative flex h-2 w-2">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-primary-400 opacity-75"></span>
                <span className="relative inline-flex rounded-full h-2 w-2 bg-primary-500"></span>
              </span>
              #1 Trusted Student Housing Platform
            </div>
            <h1 className="text-4xl md:text-6xl font-extrabold text-gray-900 tracking-tight mb-6">
              Find Safe, Verified <br />
              <span className="text-transparent bg-clip-text bg-gradient-to-r from-primary-600 to-indigo-500">
                Student Hostels
              </span> Near You
            </h1>
            <p className="text-lg text-gray-600 mb-8 max-w-2xl mx-auto">
              Browse verified listings, view on map, and book your stay securely. 
              Real-time availability updates and parent notifications included.
            </p>

            {/* Search Box */}
            <form onSubmit={handleSearch} className="bg-white p-2 rounded-2xl shadow-xl border border-gray-100 flex flex-col sm:flex-row gap-2 max-w-2xl mx-auto">
              <div className="flex-grow flex items-center px-4 bg-gray-50 rounded-xl h-14">
                <MapPin className="text-gray-400 mr-3" />
                <input 
                  type="text" 
                  placeholder="Where do you want to stay? (e.g. Homagama)" 
                  className="bg-transparent w-full outline-none text-gray-900 placeholder-gray-500"
                  value={searchLocation}
                  onChange={(e) => setSearchLocation(e.target.value)}
                />
              </div>
              <button 
                type="submit"
                className="bg-primary-600 hover:bg-primary-700 text-white h-14 px-8 rounded-xl font-semibold transition-colors flex items-center justify-center gap-2"
              >
                <Search size={20} />
                Search Hostels
              </button>
            </form>
            
            <div className="mt-6 flex justify-center gap-4 text-sm font-medium text-gray-500">
              <span className="flex items-center gap-1"><Shield size={16} className="text-green-500"/> Verified Listings</span>
              <span className="flex items-center gap-1"><UserCheck size={16} className="text-blue-500"/> Parent Approved</span>
            </div>
          </div>
        </div>
      </section>

      {/* Map Preview Section */}
      <section className="py-12 bg-white">
        <div className="container mx-auto px-4 md:px-6">
          <div className="bg-white rounded-3xl shadow-2xl border border-gray-200 overflow-hidden flex flex-col md:flex-row h-[500px]">
            <div className="w-full md:w-1/3 p-8 flex flex-col justify-center bg-slate-50">
              <h2 className="text-2xl font-bold mb-4">Explore on Map</h2>
              <p className="text-gray-600 mb-6">
                See exactly where you'll be staying. Check distance to campus, nearby bus stops, and shops.
              </p>
              <button onClick={() => navigate('/search')} className="bg-white border border-gray-300 text-gray-900 px-6 py-3 rounded-xl font-medium hover:bg-gray-50 hover:border-gray-400 transition-all text-left flex items-center justify-between group">
                Open Interactive Map
                <ArrowRight size={20} className="text-gray-400 group-hover:text-primary-600 group-hover:translate-x-1 transition-all"/>
              </button>
            </div>
            <div className="w-full md:w-2/3 relative">
              <MapComponent hostels={hostels} className="w-full h-full" />
              <div className="absolute inset-0 bg-gradient-to-l from-transparent via-transparent to-slate-50/20 pointer-events-none md:block hidden"></div>
            </div>
          </div>
        </div>
      </section>

      {/* Featured Hostels */}
      <section className="py-20 bg-gray-50">
        <div className="container mx-auto px-4 md:px-6">
          <div className="flex justify-between items-end mb-12">
            <div>
              <h2 className="text-3xl font-bold text-gray-900 mb-4">Top Rated Hostels</h2>
              <p className="text-gray-600">Most popular choices among students this week.</p>
            </div>
            <button onClick={() => navigate('/search')} className="text-primary-600 font-semibold hover:text-primary-700 flex items-center gap-2">
              View All <ArrowRight size={18} />
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
            {loading ? (
              <div className="col-span-full flex justify-center py-16">
                <Loader2 className="animate-spin text-primary-600" size={36} />
              </div>
            ) : hostels.length === 0 ? (
              <div className="col-span-full text-center py-16">
                <p className="text-gray-500">No hostels available at the moment.</p>
              </div>
            ) : (
              hostels.slice(0, 3).map((hostel) => (
                <HostelCard key={hostel.id} hostel={hostel} />
              ))
            )}
          </div>
        </div>
      </section>

      {/* How It Works */}
      <section id="how-it-works" className="py-20 bg-white">
        <div className="container mx-auto px-4 md:px-6">
          <div className="text-center mb-16">
            <h2 className="text-3xl font-bold text-gray-900 mb-4">How It Works</h2>
            <p className="text-gray-600">Simple steps to secure your accommodation.</p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-4 gap-8">
            {[
              { icon: Search, title: "1. Search", desc: "Filter by price, location, and facilities." },
              { icon: MapPin, title: "2. View", desc: "Check details, photos, and map location." },
              { icon: UserCheck, title: "3. Register", desc: "Create a student account securely." },
              { icon: Home, title: "4. Move In", desc: "Book your spot and move in safely." }
            ].map((step, idx) => (
              <div key={idx} className="relative text-center group">
                <div className="w-16 h-16 bg-primary-50 text-primary-600 rounded-2xl flex items-center justify-center mx-auto mb-6 group-hover:scale-110 transition-transform duration-300">
                  <step.icon size={32} />
                </div>
                <h3 className="text-xl font-bold mb-2">{step.title}</h3>
                <p className="text-gray-500 text-sm px-4">{step.desc}</p>
                {idx !== 3 && (
                  <div className="hidden md:block absolute top-8 left-1/2 w-full h-0.5 bg-gray-100 -z-10"></div>
                )}
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* CTA Section */}
      <section className="py-20 bg-gray-900 text-white relative overflow-hidden">
        <div className="absolute top-0 right-0 w-64 h-64 bg-primary-600 rounded-full blur-3xl opacity-20 -mr-32 -mt-32"></div>
        <div className="absolute bottom-0 left-0 w-64 h-64 bg-teal-500 rounded-full blur-3xl opacity-20 -ml-32 -mb-32"></div>
        
        <div className="container mx-auto px-4 md:px-6 relative z-10 text-center">
          <h2 className="text-3xl md:text-5xl font-bold mb-6">Ready to find your new home?</h2>
          <p className="text-gray-300 text-lg mb-10 max-w-2xl mx-auto">
            Join thousands of students who have found safe and affordable accommodation through StudentStay.
          </p>
          <div className="flex flex-col sm:flex-row gap-4 justify-center">
            <button onClick={() => navigate('/register')} className="bg-primary-600 hover:bg-primary-500 text-white px-8 py-4 rounded-xl font-bold text-lg transition-all transform hover:scale-105 shadow-lg shadow-primary-900/50">
              Get Started – Register Now
            </button>
            <button onClick={() => navigate('/search')} className="bg-white/10 hover:bg-white/20 text-white px-8 py-4 rounded-xl font-bold text-lg backdrop-blur-sm transition-all">
              Browse Listings
            </button>
          </div>
        </div>
      </section>

      <Footer />
    </div>
  );
};

export default HomePage;
