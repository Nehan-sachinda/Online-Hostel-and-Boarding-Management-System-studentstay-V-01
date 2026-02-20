import React, { useState, useEffect } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import { MapPin, Star, Share2, Heart, Check, ShieldCheck, Clock, Wifi, Coffee, AlertCircle, ChevronDown, Filter, Loader2 } from 'lucide-react';
import Header from '../components/Header';
import Footer from '../components/Footer';
import { hostelAPI, reviewAPI, bookingAPI } from '../utils/api';
import { Hostel, Review } from '../types';
import { useAuth } from '../context/AuthContext';

const HostelDetailsPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { user, isAuthenticated } = useAuth();
  const [hostel, setHostel] = useState<Hostel | null>(null);
  const [reviews, setReviews] = useState<Review[]>([]);
  const [reviewSummary, setReviewSummary] = useState<{ avgRating: number; total: number; breakdown: Record<number, number> } | null>(null);
  const [loading, setLoading] = useState(true);
  const [reviewsLoading, setReviewsLoading] = useState(true);
  const [error, setError] = useState('');
  const [sortBy, setSortBy] = useState<'most_recent' | 'highest' | 'lowest'>('most_recent');
  const [selectedRoomId, setSelectedRoomId] = useState<string>('');
  const [bookingLoading, setBookingLoading] = useState(false);
  const [bookingError, setBookingError] = useState('');

  useEffect(() => {
    const fetchHostel = async () => {
      if (!id) return;
      setLoading(true);
      try {
        const res = await hostelAPI.getPublicHostelById(id);
        if (res.success && res.data) {
          setHostel({ ...res.data, id: res.data._id || res.data.id });
        } else {
          setError(res.message || 'Hostel not found');
        }
      } catch {
        setError('Failed to load hostel details');
      }
      setLoading(false);
    };
    fetchHostel();
  }, [id]);

  useEffect(() => {
    const fetchReviews = async () => {
      if (!id) return;
      setReviewsLoading(true);
      try {
        const res = await reviewAPI.getPublicHostelReviews(id, sortBy);
        if (res.success && res.data) {
          setReviews(res.data.reviews || []);
          setReviewSummary(res.data.summary || { avgRating: 0, total: 0, breakdown: {} });
        }
      } catch {
        // Silently fail - reviews are not critical
      }
      setReviewsLoading(false);
    };
    fetchReviews();
  }, [id, sortBy]);

  // Set default selected room when hostel loads
  useEffect(() => {
    if (hostel?.rooms && hostel.rooms.length > 0 && !selectedRoomId) {
      setSelectedRoomId(hostel.rooms[0]._id || hostel.rooms[0].id);
    }
  }, [hostel, selectedRoomId]);

  const handleBooking = async () => {
    if (!isAuthenticated) {
      navigate('/login');
      return;
    }

    if (!selectedRoomId) {
      setBookingError('Please select a room');
      return;
    }

    setBookingLoading(true);
    setBookingError('');

    try {
      const res = await bookingAPI.create({
        hostelId: id!,
        roomId: selectedRoomId,
      });

      if (res.success) {
        // Redirect to bookings page or show success message
        navigate('/student/bookings');
      } else {
        setBookingError(res.error || res.message || 'Failed to submit booking request');
      }
    } catch {
      setBookingError('An error occurred while submitting your booking');
    } finally {
      setBookingLoading(false);
    }
  };

  // Derive display values from the backend hostel shape
  const cheapestPrice = hostel?.rooms && hostel.rooms.length > 0
    ? Math.min(...hostel.rooms.map(r => r.priceMonthly))
    : hostel?.priceFrom ?? 0;
  const totalReviews = reviewSummary?.total || 0;
  const avgRating = reviewSummary?.avgRating || 0;
  const ratingCounts = reviewSummary?.breakdown || { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 };
  const displayImage = hostel?.images?.[0]?.url || `https://picsum.photos/800/600?random=${id}`;
  const genderLabel = hostel?.genderType ? hostel.genderType.charAt(0).toUpperCase() + hostel.genderType.slice(1) : '';

  if (loading) {
    return (
      <div className="bg-gray-50 min-h-screen">
        <Header />
        <div className="flex justify-center items-center h-[60vh]">
          <Loader2 className="animate-spin text-primary-600" size={48} />
        </div>
        <Footer />
      </div>
    );
  }

  if (error || !hostel) {
    return (
      <div className="bg-gray-50 min-h-screen">
        <Header />
        <div className="flex flex-col justify-center items-center h-[60vh] text-center">
          <h2 className="text-2xl font-bold text-gray-900 mb-2">Hostel not found</h2>
          <p className="text-gray-500 mb-6">{error || 'The hostel you are looking for does not exist or is no longer available.'}</p>
          <Link to="/search" className="bg-primary-600 text-white px-6 py-3 rounded-xl font-semibold hover:bg-primary-700">Browse Hostels</Link>
        </div>
        <Footer />
      </div>
    );
  }

  return (
    <div className="bg-gray-50 min-h-screen">
      <Header />

      {/* Image Gallery */}
      <div className="pt-20">
        <div className="h-[40vh] md:h-[50vh] bg-gray-200 relative grid grid-cols-1 md:grid-cols-4 gap-1 md:px-1">
          <div className="md:col-span-2 relative h-full">
            <img src={displayImage} alt={hostel.name} className="w-full h-full object-cover" />
          </div>
          <div className="hidden md:block relative h-full">
            <img src={hostel.images?.[1]?.url || `https://picsum.photos/800/600?random=${hostel.id}1`} alt="Room View" className="w-full h-full object-cover" />
          </div>
          <div className="hidden md:block relative h-full">
            <img src={hostel.images?.[2]?.url || `https://picsum.photos/800/600?random=${hostel.id}2`} alt="Washroom" className="w-full h-full object-cover" />
            <button className="absolute bottom-4 right-4 bg-white text-gray-900 px-4 py-2 rounded-lg text-sm font-semibold shadow-md hover:bg-gray-100">
              View All Photos
            </button>
          </div>
        </div>
      </div>

      <div className="container mx-auto px-4 md:px-6 py-8">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">

          {/* Main Info */}
          <div className="lg:col-span-2 space-y-8">
            {/* Header Info */}
            <div>
              <div className="flex justify-between items-start mb-4">
                <div>
                  <h1 className="text-3xl font-bold text-gray-900 mb-2">{hostel.name}</h1>
                  <div className="flex items-center text-gray-500 text-sm">
                    <MapPin size={16} className="mr-1" />
                    {hostel.addressText}, {hostel.cityArea}
                  </div>
                </div>
                <div className="flex gap-2">
                  <button className="p-2 border border-gray-200 rounded-full hover:bg-gray-100 text-gray-600"><Share2 size={20} /></button>
                  <button className="p-2 border border-gray-200 rounded-full hover:bg-gray-100 text-gray-600"><Heart size={20} /></button>
                </div>
              </div>

              <div className="flex flex-wrap gap-4 items-center border-b border-gray-200 pb-6">
                <div className="flex items-center gap-1">
                  <Star className="fill-yellow-400 text-yellow-400" size={20} />
                  <span className="font-bold text-lg">{avgRating}</span>
                  <span className="text-gray-500 text-sm">({totalReviews} reviews)</span>
                </div>
                <div className="w-px h-6 bg-gray-300 hidden sm:block"></div>
                <div className="flex items-center gap-2 text-sm text-green-600 bg-green-50 px-3 py-1 rounded-full">
                  <ShieldCheck size={16} /> Verified by StudentStay
                </div>
                <div className="text-sm px-3 py-1 bg-blue-50 text-blue-700 rounded-full font-medium">
                  {genderLabel} Only
                </div>
              </div>
            </div>

            {/* Description */}
            <div className="bg-white rounded-2xl p-6 shadow-sm">
              <h2 className="text-xl font-bold text-gray-900 mb-4">About this hostel</h2>
              <p className="text-gray-600 leading-relaxed mb-4">
                {hostel.description || 'No description available.'}
              </p>

              <h3 className="font-semibold text-gray-900 mt-6 mb-3">Amenities</h3>
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                {hostel.amenities.map(amenity => (
                  <div key={amenity} className="flex items-center gap-2 text-gray-600 text-sm">
                    {amenity === 'WiFi' ? <Wifi size={16} /> :
                      amenity === 'Meals' ? <Coffee size={16} /> :
                        <Check size={16} className="text-green-500" />}
                    {amenity}
                  </div>
                ))}
              </div>
            </div>

            {/* Reviews Section */}
            <div id="reviews" className="bg-white rounded-2xl p-6 shadow-sm">
              <div className="flex justify-between items-center mb-6">
                <h2 className="text-xl font-bold text-gray-900">Reviews from Verified Students</h2>

                <div className="relative">
                  <select
                    value={sortBy}
                    onChange={(e) => setSortBy(e.target.value as any)}
                    className="appearance-none bg-gray-50 border border-gray-200 text-gray-700 py-2 pl-4 pr-10 rounded-lg text-sm font-medium focus:outline-none focus:ring-2 focus:ring-primary-500"
                  >
                    <option value="most_recent">Most Recent</option>
                    <option value="highest">Highest Rated</option>
                    <option value="lowest">Lowest Rated</option>
                  </select>
                  <ChevronDown size={16} className="absolute right-3 top-3 text-gray-500 pointer-events-none" />
                </div>
              </div>

              {reviewsLoading ? (
                <div className="flex justify-center py-10">
                  <Loader2 className="animate-spin text-gray-400" size={32} />
                </div>
              ) : (
                <>
                  {/* Rating Summary */}
                  {totalReviews > 0 && (
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-8 mb-8 pb-8 border-b border-gray-100">
                      <div className="text-center md:text-left">
                        <div className="text-5xl font-bold text-gray-900 mb-1">{avgRating}</div>
                        <div className="flex justify-center md:justify-start gap-1 mb-2">
                          {[...Array(5)].map((_, i) => (
                            <Star key={i} size={18} className={`${i < Math.round(avgRating) ? "fill-yellow-400 text-yellow-400" : "text-gray-300"}`} />
                          ))}
                        </div>
                        <p className="text-sm text-gray-500">{totalReviews} verified reviews</p>
                      </div>

                      <div className="md:col-span-2 space-y-2">
                        {[5, 4, 3, 2, 1].map(star => {
                          const count = ratingCounts[star as keyof typeof ratingCounts] || 0;
                          const percentage = totalReviews > 0 ? (count / totalReviews) * 100 : 0;
                          return (
                            <div key={star} className="flex items-center gap-3">
                              <div className="flex items-center gap-1 w-12 text-sm font-medium text-gray-600">
                                {star} <Star size={12} className="fill-gray-400 text-gray-400" />
                              </div>
                              <div className="flex-grow h-2 bg-gray-100 rounded-full overflow-hidden">
                                <div className="h-full bg-yellow-400 rounded-full" style={{ width: `${percentage}%` }}></div>
                              </div>
                              <div className="w-8 text-right text-xs text-gray-400">{count}</div>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  )}

                  {/* Reviews List */}
                  <div className="space-y-6">
                    {reviews.length > 0 ? (
                      reviews.map(review => {
                        const studentName = typeof review.studentId === 'object' ? review.studentId.fullName : 'Anonymous';
                        const dateStr = review.createdAt ? new Date(review.createdAt).toLocaleDateString() : '';

                        return (
                          <div key={review._id} className="border-b border-gray-100 last:border-0 pb-6 last:pb-0">
                            <div className="flex justify-between items-start mb-3">
                              <div className="flex items-center gap-3">
                                <div className="w-10 h-10 bg-gradient-to-br from-primary-100 to-blue-100 rounded-full flex items-center justify-center font-bold text-primary-700">
                                  {studentName[0]}
                                </div>
                                <div>
                                  <div className="flex items-center gap-2">
                                    <p className="font-bold text-gray-900">{studentName}</p>
                                    <span className="bg-green-100 text-green-700 text-[10px] px-2 py-0.5 rounded-full font-bold flex items-center gap-0.5">
                                      <ShieldCheck size={10} /> Verified Student
                                    </span>
                                  </div>
                                  <p className="text-xs text-gray-500">{dateStr}</p>
                                </div>
                              </div>
                              <div className="flex bg-gray-50 px-2 py-1 rounded-lg border border-gray-100">
                                {[...Array(5)].map((_, i) => (
                                  <Star key={i} size={14} className={i < review.overallRating ? "fill-yellow-400 text-yellow-400" : "text-gray-300"} />
                                ))}
                              </div>
                            </div>

                            <p className="text-gray-700 text-sm leading-relaxed mb-3">
                              {review.comment}
                            </p>

                            {/* Categories */}
                            <div className="flex flex-wrap gap-4 mt-3 pt-3 border-t border-gray-50">
                              <div className="flex items-center gap-1.5 text-xs text-gray-500">
                                <span>Cleanliness:</span> <span className="font-bold text-gray-700">{review.categoryRatings.cleanliness}/5</span>
                              </div>
                              <div className="flex items-center gap-1.5 text-xs text-gray-500">
                                <span>Security:</span> <span className="font-bold text-gray-700">{review.categoryRatings.security}/5</span>
                              </div>
                              <div className="flex items-center gap-1.5 text-xs text-gray-500">
                                <span>Facilities:</span> <span className="font-bold text-gray-700">{review.categoryRatings.facilities}/5</span>
                              </div>
                              <div className="flex items-center gap-1.5 text-xs text-gray-500">
                                <span>Management:</span> <span className="font-bold text-gray-700">{review.categoryRatings.management}/5</span>
                              </div>
                            </div>

                            {/* Manager Response */}
                            {review.managerResponse && (
                              <div className="mt-4 ml-8 bg-blue-50 p-4 rounded-lg border border-blue-100">
                                <p className="text-xs font-bold text-blue-900 mb-1">Response from Management</p>
                                <p className="text-sm text-blue-800">{review.managerResponse}</p>
                              </div>
                            )}
                          </div>
                        );
                      })
                    ) : (
                      <div className="text-center py-10 bg-gray-50 rounded-xl border border-dashed border-gray-200">
                        <div className="w-12 h-12 bg-gray-200 rounded-full flex items-center justify-center mx-auto mb-3 text-gray-400">
                          <Star size={24} />
                        </div>
                        <p className="text-gray-600 font-medium">No verified reviews yet.</p>
                        <p className="text-sm text-gray-500">Be the first to share your experience!</p>
                      </div>
                    )}
                  </div>
                </>
              )}
            </div>
          </div>

          {/* Sidebar Booking Card */}
          <div className="lg:col-span-1">
            <div className="bg-white rounded-2xl shadow-lg border border-gray-100 p-6 sticky top-24">
              <div className="flex justify-between items-end mb-6">
                <div>
                  <span className="text-gray-500 text-sm">Starting from</span>
                  <div className="text-3xl font-bold text-primary-600">LKR {cheapestPrice.toLocaleString()}</div>
                </div>
                <div className="text-sm bg-gray-100 px-2 py-1 rounded text-gray-600">
                  per month
                </div>
              </div>

              <div className="space-y-4 mb-6">
                <div className="border border-gray-200 rounded-lg p-3">
                  <label className="block text-xs text-gray-500 mb-1">Available Rooms</label>
                  {hostel.rooms && hostel.rooms.length > 0 ? (
                    <select
                      className="w-full outline-none bg-transparent font-medium text-gray-900"
                      value={selectedRoomId}
                      onChange={(e) => setSelectedRoomId(e.target.value)}
                    >
                      {hostel.rooms.map((r: any) => (
                        <option key={r._id || r.roomNo} value={r._id}>
                          {r.roomNo} — {r.type} ({r.capacity} bed{r.capacity > 1 ? 's' : ''}) — LKR {r.priceMonthly.toLocaleString()}
                        </option>
                      ))}
                    </select>
                  ) : (
                    <p className="text-sm text-gray-500">No rooms listed yet</p>
                  )}
                </div>
                <div className="border border-gray-200 rounded-lg p-3 flex items-center gap-3">
                  <Clock size={18} className="text-gray-400" />
                  <div>
                    <p className="text-xs text-gray-500">Move-in Availability</p>
                    <p className="font-medium text-green-600">Immediate</p>
                  </div>
                </div>
              </div>

              {bookingError && (
                <div className="mb-4 bg-red-50 border border-red-100 rounded-lg p-3 text-red-800 text-sm flex items-center gap-2">
                  <AlertCircle size={16} />
                  {bookingError}
                </div>
              )}

              <div className="flex flex-col gap-3">
                {isAuthenticated ? (
                  <>
                    {user?.role === 'student' ? (
                      <button
                        onClick={handleBooking}
                        disabled={bookingLoading || !selectedRoomId}
                        className="w-full bg-primary-600 text-white py-3 rounded-xl font-bold text-center hover:bg-primary-700 transition-colors shadow-md disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
                      >
                        {bookingLoading ? (
                          <>
                            <Loader2 className="animate-spin" size={18} />
                            Submitting...
                          </>
                        ) : (
                          'Request Booking'
                        )}
                      </button>
                    ) : (
                      <div className="w-full bg-gray-100 text-gray-600 py-3 rounded-xl font-semibold text-center border border-gray-200">
                        Only students can book hostels
                      </div>
                    )}
                  </>
                ) : (
                  <>
                    <Link to="/register" className="w-full bg-primary-600 text-white py-3 rounded-xl font-bold text-center hover:bg-primary-700 transition-colors shadow-md">
                      Register to Book
                    </Link>
                    <Link to="/login" className="w-full bg-white border border-gray-300 text-gray-700 py-3 rounded-xl font-semibold text-center hover:bg-gray-50 transition-colors">
                      Login to Continue
                    </Link>
                  </>
                )}
              </div>

              <p className="text-center text-xs text-gray-400 mt-4 flex items-center justify-center gap-1">
                <AlertCircle size={12} /> No payment charged yet
              </p>
            </div>
          </div>

        </div>
      </div>
      <Footer />
    </div>
  );
};

export default HostelDetailsPage;
