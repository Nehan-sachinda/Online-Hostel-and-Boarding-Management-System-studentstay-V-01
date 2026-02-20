import React, { useState, useEffect } from 'react';
import { bookingAPI, reviewAPI } from '../../utils/api';
import { Booking } from '../../types';
import { Star, Shield, ThumbsUp, AlertCircle, CheckCircle, Home, CalendarDays, MapPin, Loader2 } from 'lucide-react';

const FeedbackPage: React.FC = () => {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [isSubmitted, setIsSubmitted] = useState(false);
  const [activeBooking, setActiveBooking] = useState<Booking | null>(null);
  const [submitting, setSubmitting] = useState(false);
  
  const [comment, setComment] = useState('');
  const [isPublic, setIsPublic] = useState(true);
  const [ratings, setRatings] = useState({
    overall: 0,
    cleanliness: 0,
    security: 0,
    facilities: 0,
    management: 0
  });

  useEffect(() => {
    const fetchActiveBooking = async () => {
      setLoading(true);
      try {
        const res = await bookingAPI.getMyBookings();
        if (res.success && res.data) {
          const checkedIn = res.data.find((b: Booking) => b.status === 'checked_in');
          if (checkedIn) {
            setActiveBooking(checkedIn);
          } else {
            setError('You must have an active checked-in booking to leave a review.');
          }
        } else {
          setError(res.message || 'Unable to fetch your bookings.');
        }
      } catch {
        setError('Failed to load booking information.');
      }
      setLoading(false);
    };
    fetchActiveBooking();
  }, []);

  const handleRating = (category: string, value: number) => {
    setRatings(prev => ({ ...prev, [category]: value }));
  };

  const handleSubmit = async () => {
    if (ratings.overall === 0 || comment.length < 20) return;

    setSubmitting(true);
    try {
      const res = await reviewAPI.create({
        overallRating: ratings.overall,
        categoryRatings: {
          cleanliness: ratings.cleanliness,
          security: ratings.security,
          facilities: ratings.facilities,
          management: ratings.management,
        },
        comment,
        isPublic,
      });

      if (res.success) {
        setIsSubmitted(true);
      } else {
        setError(res.error || res.message || 'Failed to submit review');
      }
    } catch {
      setError('An error occurred while submitting your review.');
    }
    setSubmitting(false);
  };

  const renderStars = (value: number, category: string, readOnly = false) => {
    return (
      <div className="flex gap-1">
        {[1, 2, 3, 4, 5].map((star) => (
          <button
            key={star}
            disabled={readOnly}
            onClick={() => !readOnly && handleRating(category, star)}
            className={`transition-transform ${!readOnly ? 'hover:scale-110' : ''}`}
          >
            <Star 
              size={readOnly ? 16 : 24} 
              className={`${
                star <= value 
                  ? 'fill-yellow-400 text-yellow-400' 
                  : 'text-gray-300'
              }`} 
            />
          </button>
        ))}
      </div>
    );
  };

  if (loading) {
    return (
      <div className="flex justify-center items-center h-[60vh]">
        <Loader2 className="animate-spin text-primary-600" size={48} />
      </div>
    );
  }

  if (error && !activeBooking) {
    return (
      <div className="space-y-6 animate-fade-in max-w-3xl">
        <div className="bg-red-50 border border-red-100 rounded-2xl p-6 flex items-start gap-4">
          <div className="w-12 h-12 bg-red-100 rounded-full flex items-center justify-center text-red-600 flex-shrink-0">
            <AlertCircle size={28} />
          </div>
          <div>
            <h2 className="text-xl font-bold text-red-900">Cannot Submit Review</h2>
            <p className="text-red-700 mt-1">{error}</p>
          </div>
        </div>
      </div>
    );
  }

  const hostelName = typeof activeBooking?.hostelId === 'object' ? activeBooking.hostelId.name : '';
  const hostelImage = typeof activeBooking?.hostelId === 'object' && activeBooking.hostelId.images?.[0]?.url || 'https://picsum.photos/200';
  const hostelAddress = typeof activeBooking?.hostelId === 'object' ? `${activeBooking.hostelId.addressText}, ${activeBooking.hostelId.cityArea}` : '';
  const roomNo = typeof activeBooking?.roomId === 'object' ? activeBooking.roomId.roomNo : '';

  if (isSubmitted) {
    return (
      <div className="space-y-6 animate-fade-in max-w-3xl">
         <div className="bg-green-50 border border-green-100 rounded-2xl p-6 flex items-start gap-4">
            <div className="w-12 h-12 bg-green-100 rounded-full flex items-center justify-center text-green-600 flex-shrink-0">
               <CheckCircle size={28} />
            </div>
            <div>
               <h2 className="text-xl font-bold text-green-900">Thanks! Your feedback was submitted.</h2>
               <p className="text-green-700 mt-1">Your review helps other students make better decisions. It will be visible on the hostel page shortly.</p>
            </div>
         </div>

         <div className="bg-white rounded-2xl border border-gray-200 p-8 shadow-sm">
            <h3 className="text-gray-500 text-sm font-bold uppercase mb-6">Your Submission</h3>
            
            <div className="flex items-center gap-4 mb-6">
               <div className="flex items-center gap-2">
                  <span className="text-4xl font-bold text-gray-900">{ratings.overall}</span>
                  <div className="flex flex-col">
                     <div className="flex">{renderStars(ratings.overall, 'overall', true)}</div>
                     <span className="text-xs text-gray-500">Overall Rating</span>
                  </div>
               </div>
               <div className="h-10 w-px bg-gray-200 mx-4"></div>
               <div className={`px-3 py-1 rounded-full text-xs font-bold ${isPublic ? 'bg-blue-50 text-blue-700' : 'bg-gray-100 text-gray-600'}`}>
                  {isPublic ? 'Public Review' : 'Private Feedback'}
               </div>
            </div>

            <p className="text-gray-700 italic bg-gray-50 p-4 rounded-xl border border-gray-100 mb-6">
               "{comment}"
            </p>

            <div className="grid grid-cols-2 md:grid-cols-4 gap-4 pt-6 border-t border-gray-100">
               <div>
                  <span className="text-xs text-gray-500 block mb-1">Cleanliness</span>
                  {renderStars(ratings.cleanliness, 'cleanliness', true)}
               </div>
               <div>
                  <span className="text-xs text-gray-500 block mb-1">Security</span>
                  {renderStars(ratings.security, 'security', true)}
               </div>
               <div>
                  <span className="text-xs text-gray-500 block mb-1">Facilities</span>
                  {renderStars(ratings.facilities, 'facilities', true)}
               </div>
               <div>
                  <span className="text-xs text-gray-500 block mb-1">Management</span>
                  {renderStars(ratings.management, 'management', true)}
               </div>
            </div>
         </div>
      </div>
    );
  }

  return (
    <div className="space-y-6 animate-fade-in max-w-4xl">
       <div>
         <h1 className="text-2xl font-bold text-gray-900">Share Your Experience</h1>
         <p className="text-gray-500 text-sm">Rate your stay at {hostelName} to help improved services.</p>
       </div>

       {error && (
         <div className="bg-yellow-50 border border-yellow-100 rounded-xl p-4 text-yellow-800 text-sm">
           {error}
         </div>
       )}

       {/* Hostel Summary */}
       <div className="bg-white rounded-2xl border border-gray-200 p-6 shadow-sm flex flex-col md:flex-row items-center justify-between gap-6">
          <div className="flex items-center gap-4 w-full">
             <img src={hostelImage} alt={hostelName} className="w-20 h-20 rounded-xl object-cover" />
             <div>
                <div className="flex items-center gap-2 mb-1">
                   <h2 className="font-bold text-lg text-gray-900">{hostelName}</h2>
                   <span className="bg-blue-50 text-blue-700 text-xs px-2 py-0.5 rounded font-bold">You are reviewing this hostel</span>
                </div>
                <div className="flex flex-wrap gap-4 text-sm text-gray-500">
                   {roomNo && <span className="flex items-center gap-1"><Home size={14} /> Room {roomNo}</span>}
                   <span className="flex items-center gap-1"><MapPin size={14} /> {hostelAddress}</span>
                </div>
             </div>
          </div>
       </div>

       <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {/* Main Form */}
          <div className="md:col-span-2 space-y-6">
             {/* Rating Section */}
             <div className="bg-white rounded-2xl border border-gray-200 p-6 shadow-sm">
                <h3 className="font-bold text-gray-900 mb-6">How would you rate your stay?</h3>
                
                <div className="flex items-center justify-between mb-8 p-4 bg-gray-50 rounded-xl">
                   <span className="font-bold text-lg text-gray-800">Overall Experience</span>
                   <div className="flex flex-col items-end">
                      {renderStars(ratings.overall, 'overall')}
                      <span className="text-xs text-gray-500 mt-1">Click to rate</span>
                   </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-8 gap-y-6">
                   <div className="flex justify-between items-center">
                      <span className="text-sm font-medium text-gray-700">Cleanliness</span>
                      {renderStars(ratings.cleanliness, 'cleanliness')}
                   </div>
                   <div className="flex justify-between items-center">
                      <span className="text-sm font-medium text-gray-700">Security</span>
                      {renderStars(ratings.security, 'security')}
                   </div>
                   <div className="flex justify-between items-center">
                      <span className="text-sm font-medium text-gray-700">Facilities</span>
                      {renderStars(ratings.facilities, 'facilities')}
                   </div>
                   <div className="flex justify-between items-center">
                      <span className="text-sm font-medium text-gray-700">Management</span>
                      {renderStars(ratings.management, 'management')}
                   </div>
                </div>
             </div>

             {/* Feedback Form */}
             <div className="bg-white rounded-2xl border border-gray-200 p-6 shadow-sm">
                <h3 className="font-bold text-gray-900 mb-4">Detailed Feedback</h3>
                <textarea 
                   rows={5} 
                   value={comment}
                   onChange={(e) => setComment(e.target.value)}
                   className="w-full p-4 border border-gray-300 rounded-xl focus:ring-2 focus:ring-primary-500 outline-none resize-none"
                   placeholder="Share your experience to help other students. What did you like? What could be improved?"
                ></textarea>
                <div className="flex justify-between mt-2 text-xs text-gray-500">
                   <span>Min 20 characters</span>
                   <span>{comment.length}/500</span>
                </div>

                <div className="mt-6 flex items-center gap-3">
                   <input 
                      type="checkbox" 
                      id="public" 
                      checked={isPublic} 
                      onChange={() => setIsPublic(!isPublic)}
                      className="w-5 h-5 text-primary-600 rounded focus:ring-primary-500 border-gray-300" 
                   />
                   <label htmlFor="public" className="text-sm text-gray-700 cursor-pointer select-none">
                      Allow my feedback to be shown publicly <span className="text-gray-400">(Recommended)</span>
                   </label>
                </div>
             </div>

             <button 
                onClick={handleSubmit}
                disabled={ratings.overall === 0 || comment.length < 20 || submitting}
                className="w-full bg-gray-900 disabled:bg-gray-300 disabled:cursor-not-allowed text-white py-4 rounded-xl font-bold hover:bg-gray-800 transition-colors shadow-lg flex items-center justify-center gap-2"
             >
                {submitting ? <Loader2 className="animate-spin" size={20} /> : null}
                {submitting ? 'Submitting...' : 'Submit Feedback'}
             </button>
          </div>

          {/* Sidebar Info */}
          <div className="space-y-6">
             <div className="bg-blue-50 border border-blue-100 rounded-2xl p-6">
                <div className="flex items-center gap-2 text-blue-800 font-bold mb-3">
                   <Shield size={20} /> Feedback Policy
                </div>
                <ul className="text-sm text-blue-700 space-y-3 list-disc pl-4">
                   <li>Your feedback helps verify the quality of this hostel.</li>
                   <li>Offensive or abusive content will be removed immediately.</li>
                   <li>Verified student badge will be displayed next to your review.</li>
                </ul>
             </div>

             <div className="bg-white border border-gray-200 rounded-2xl p-6 shadow-sm">
                <h4 className="font-bold text-gray-900 mb-2">Why review?</h4>
                <p className="text-sm text-gray-600 mb-4">
                   Reviews build trust in the StudentStay community. Honest feedback ensures improved standards for everyone.
                </p>
                <div className="flex items-center gap-2 text-yellow-600 font-medium text-sm">
                   <ThumbsUp size={16} /> Help 500+ students
                </div>
             </div>
          </div>
       </div>
    </div>
  );
};

export default FeedbackPage;
