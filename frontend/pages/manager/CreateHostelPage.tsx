import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Check, ChevronRight, ChevronLeft, MapPin, Upload, Building, DollarSign } from 'lucide-react';
import MapComponent from '../../components/MapComponent';
import { hostelAPI, roomAPI } from '../../utils/api';

const CreateHostelPage: React.FC = () => {
   const navigate = useNavigate();
   const [step, setStep] = useState(1);
   const [submitting, setSubmitting] = useState(false);
   const [error, setError] = useState('');
   const [formData, setFormData] = useState({
      name: '',
      type: 'Mixed',
      description: '',
      address: '',
      cityArea: '',
      locationCoords: { x: 50, y: 50 },
      amenities: [] as string[],
      imageUrls: ['', '', ''],
      price: '',
      capacity: 1,
   });

   const handleNext = () => setStep(step + 1);
   const handleBack = () => setStep(step - 1);

   const percentToGeo = (coords: { x: number; y: number }): [number, number] => {
      // This UI uses a stylized "map". Convert percent to a reasonable lat/lng box
      // so the backend can store GeoJSON coordinates.
      const minLng = 79.85;
      const maxLng = 80.05;
      const minLat = 6.78;
      const maxLat = 6.90;
      const lng = minLng + (coords.x / 100) * (maxLng - minLng);
      const lat = maxLat - (coords.y / 100) * (maxLat - minLat);
      return [Number(lng.toFixed(6)), Number(lat.toFixed(6))];
   };

   const handleSubmit = async () => {
      setSubmitting(true);
      setError('');

      try {
         const genderType = formData.type.toLowerCase() === 'male' ? 'male' : formData.type.toLowerCase() === 'female' ? 'female' : 'mixed';
         const coordinates = percentToGeo(formData.locationCoords);

         // Filter out empty image URLs
         const images = formData.imageUrls
            .filter(url => url.trim())
            .map(url => ({ url: url.trim() }));

         const createRes: any = await hostelAPI.create({
            name: formData.name,
            description: formData.description,
            addressText: formData.address,
            cityArea: formData.cityArea,
            genderType,
            amenities: formData.amenities,
            images,
            location: { type: 'Point', coordinates },
         });

         if (!createRes.success) {
            setError(createRes.error || createRes.message || 'Failed to create hostel');
            return;
         }

         const hostelId = createRes.data?._id || createRes.data?.id;
         if (!hostelId) {
            setError('Hostel created but no ID was returned');
            return;
         }

         // Create an initial room so "starting price" has a real meaning (min room price).
         const priceMonthly = Number(formData.price || 0);
         if (Number.isFinite(priceMonthly) && priceMonthly > 0) {
            await roomAPI.addToHostel(hostelId, {
               roomNo: 'R-001',
               type: 'shared',
               capacity: Math.max(1, Number(formData.capacity || 1)),
               priceMonthly,
               floor: '1',
               status: 'active',
            });
         }

         const submitRes: any = await hostelAPI.submit(hostelId);
         if (!submitRes.success) {
            setError(submitRes.error || submitRes.message || 'Hostel created, but failed to submit for approval');
            return;
         }

         navigate('/manager/dashboard');
      } catch {
         setError('Failed to submit listing');
      } finally {
         setSubmitting(false);
      }
   };

   const amenitiesList = ['WiFi', 'AC', 'Meals', 'Security', 'Gym', 'Laundry', 'Parking', 'Study Area'];

   const toggleAmenity = (amenity: string) => {
      setFormData(prev => ({
         ...prev,
         amenities: prev.amenities.includes(amenity)
            ? prev.amenities.filter(a => a !== amenity)
            : [...prev.amenities, amenity]
      }));
   };

   return (
      <div className="min-h-screen bg-gray-50 p-4 md:p-8">
         <div className="max-w-3xl mx-auto">
            <div className="mb-8">
               <h1 className="text-2xl font-bold text-gray-900">List Your Hostel</h1>
               <p className="text-gray-500">Follow the steps to publish your property on StudentStay.</p>
            </div>

            {error && (
               <div className="mb-6 bg-red-50 border border-red-100 p-4 rounded-xl text-sm text-red-800">
                  {error}
               </div>
            )}

            {/* Progress Bar */}
            <div className="flex items-center justify-between mb-8 relative">
               <div className="absolute top-1/2 left-0 w-full h-1 bg-gray-200 -z-10 rounded-full"></div>
               <div
                  className={`absolute top-1/2 left-0 h-1 bg-primary-600 -z-10 rounded-full transition-all duration-300 progress-bar-width`}
                  style={{ width: `${((step - 1) / 3) * 100}%` }}
               ></div>

               {[1, 2, 3, 4].map((s) => (
                  <div
                     key={s}
                     className={`w-10 h-10 rounded-full flex items-center justify-center text-sm font-bold transition-all border-4 ${step >= s
                           ? 'bg-primary-600 border-primary-100 text-white'
                           : 'bg-white border-gray-100 text-gray-400'
                        }`}
                  >
                     {step > s ? <Check size={18} /> : s}
                  </div>
               ))}
            </div>

            <div className="bg-white rounded-2xl shadow-xl border border-gray-200 overflow-hidden">

               {/* Step 1: Basic Info */}
               {step === 1 && (
                  <div className="p-8 animate-fade-in">
                     <div className="flex items-center gap-3 mb-6">
                        <div className="p-2 bg-blue-50 text-blue-600 rounded-lg"><Building size={24} /></div>
                        <h2 className="text-xl font-bold text-gray-900">Basic Information</h2>
                     </div>

                     <div className="space-y-6">
                        <div>
                           <label className="block text-sm font-bold text-gray-700 mb-2">Hostel Name</label>
                           <input
                              type="text"
                              className="w-full p-3 border border-gray-300 rounded-xl focus:ring-2 focus:ring-primary-500 outline-none"
                              placeholder="e.g. Green Valley Student Hub"
                              value={formData.name}
                              onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                           />
                        </div>

                        <div className="grid grid-cols-2 gap-6">
                           <div>
                              <label className="block text-sm font-bold text-gray-700 mb-2">Type</label>
                              <select
                                 className="w-full p-3 border border-gray-300 rounded-xl focus:ring-2 focus:ring-primary-500 outline-none bg-white"
                                 value={formData.type}
                                 onChange={(e) => setFormData({ ...formData, type: e.target.value as any })}
                                 title="Select hostel type"
                              >
                                 <option>Mixed</option>
                                 <option>Male</option>
                                 <option>Female</option>
                              </select>
                           </div>
                           <div>
                              <label className="block text-sm font-bold text-gray-700 mb-2">Capacity</label>
                              <input
                                 type="number"
                                 className="w-full p-3 border border-gray-300 rounded-xl focus:ring-2 focus:ring-primary-500 outline-none"
                                 placeholder="Beds in first room"
                                 value={formData.capacity}
                                 onChange={(e) => setFormData({ ...formData, capacity: Number(e.target.value) })}
                              />
                           </div>
                        </div>

                        <div>
                           <label className="block text-sm font-bold text-gray-700 mb-2">Description</label>
                           <textarea
                              rows={4}
                              className="w-full p-3 border border-gray-300 rounded-xl focus:ring-2 focus:ring-primary-500 outline-none"
                              placeholder="Describe your hostel, rules, and atmosphere..."
                              value={formData.description}
                              onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                           ></textarea>
                        </div>
                     </div>
                  </div>
               )}

               {/* Step 2: Location */}
               {step === 2 && (
                  <div className="p-8 animate-fade-in">
                     <div className="flex items-center gap-3 mb-6">
                        <div className="p-2 bg-red-50 text-red-600 rounded-lg"><MapPin size={24} /></div>
                        <h2 className="text-xl font-bold text-gray-900">Location & Map</h2>
                     </div>

                     <div className="space-y-6">
                        <div>
                           <label className="block text-sm font-bold text-gray-700 mb-2">Full Address</label>
                           <input
                              type="text"
                              className="w-full p-3 border border-gray-300 rounded-xl focus:ring-2 focus:ring-primary-500 outline-none"
                              placeholder="Street address, City"
                              value={formData.address}
                              onChange={(e) => setFormData({ ...formData, address: e.target.value })}
                           />
                        </div>

                        <div>
                           <label className="block text-sm font-bold text-gray-700 mb-2">City / Area</label>
                           <input
                              type="text"
                              className="w-full p-3 border border-gray-300 rounded-xl focus:ring-2 focus:ring-primary-500 outline-none"
                              placeholder="e.g. Homagama"
                              value={formData.cityArea}
                              onChange={(e) => setFormData({ ...formData, cityArea: e.target.value })}
                           />
                        </div>

                        <div>
                           <label className="block text-sm font-bold text-gray-700 mb-2">Pin Location on Map</label>
                           <p className="text-xs text-gray-500 mb-2">Click on the map to set the exact location of your hostel.</p>
                           <div className="h-64 rounded-xl overflow-hidden border-2 border-gray-200">
                              <MapComponent
                                 hostels={[]}
                                 interactive={true}
                                 selectedLocation={formData.locationCoords}
                                 onLocationSelect={(coords) => setFormData({ ...formData, locationCoords: coords })}
                                 className="w-full h-full"
                              />
                           </div>
                           <div className="mt-2 text-xs text-gray-400 font-mono">
                              Lat: {formData.locationCoords.y.toFixed(2)}, Lng: {formData.locationCoords.x.toFixed(2)}
                           </div>
                        </div>
                     </div>
                  </div>
               )}

               {/* Step 3: Amenities & Photos */}
               {step === 3 && (
                  <div className="p-8 animate-fade-in">
                     <div className="flex items-center gap-3 mb-6">
                        <div className="p-2 bg-purple-50 text-purple-600 rounded-lg"><Upload size={24} /></div>
                        <h2 className="text-xl font-bold text-gray-900">Amenities & Photos</h2>
                     </div>

                     <div className="space-y-6">
                        <div>
                           <label className="block text-sm font-bold text-gray-700 mb-3">Select Amenities</label>
                           <div className="flex flex-wrap gap-2">
                              {amenitiesList.map(amenity => (
                                 <button
                                    key={amenity}
                                    onClick={() => toggleAmenity(amenity)}
                                    className={`px-4 py-2 rounded-lg text-sm font-medium border transition-colors ${formData.amenities.includes(amenity)
                                          ? 'bg-primary-50 border-primary-600 text-primary-700'
                                          : 'bg-white border-gray-200 text-gray-600 hover:bg-gray-50'
                                       }`}
                                 >
                                    {amenity}
                                 </button>
                              ))}
                           </div>
                        </div>

                        <div>
                           <label className="block text-sm font-bold text-gray-700 mb-3">Hostel Image URLs</label>
                           <p className="text-xs text-gray-500 mb-3">Add up to 3 image URLs for your hostel. Use direct image links (e.g., from Imgur, Google Drive, or any image hosting service).</p>
                           <div className="space-y-3">
                              {formData.imageUrls.map((url, index) => (
                                 <div key={index}>
                                    <label className="block text-xs font-medium text-gray-600 mb-1">Image {index + 1} {index === 0 && '(Main)'}</label>
                                    <input
                                       type="url"
                                       className="w-full p-3 border border-gray-300 rounded-xl focus:ring-2 focus:ring-primary-500 outline-none"
                                       placeholder="https://example.com/image.jpg"
                                       value={url}
                                       onChange={(e) => {
                                          const newUrls = [...formData.imageUrls];
                                          newUrls[index] = e.target.value;
                                          setFormData({ ...formData, imageUrls: newUrls });
                                       }}
                                    />
                                 </div>
                              ))}
                           </div>
                           {formData.imageUrls.some(url => url.trim()) && (
                              <div className="mt-4 p-3 bg-blue-50 border border-blue-200 rounded-lg text-sm text-blue-800">
                                 <strong>Tip:</strong> Make sure the URLs point directly to image files (ending in .jpg, .png, .webp, etc.)
                              </div>
                           )}
                        </div>
                     </div>
                  </div>
               )}

               {/* Step 4: Pricing */}
               {step === 4 && (
                  <div className="p-8 animate-fade-in">
                     <div className="flex items-center gap-3 mb-6">
                        <div className="p-2 bg-green-50 text-green-600 rounded-lg"><DollarSign size={24} /></div>
                        <h2 className="text-xl font-bold text-gray-900">Pricing</h2>
                     </div>

                     <div className="space-y-6">
                        <div>
                           <label className="block text-sm font-bold text-gray-700 mb-2">Monthly Rent (Starting Price)</label>
                           <div className="relative">
                              <span className="absolute left-4 top-3.5 text-gray-500 font-bold">LKR</span>
                              <input
                                 type="number"
                                 className="w-full pl-14 p-3 border border-gray-300 rounded-xl focus:ring-2 focus:ring-primary-500 outline-none font-bold text-lg"
                                 placeholder="15000"
                                 value={formData.price}
                                 onChange={(e) => setFormData({ ...formData, price: e.target.value })}
                              />
                           </div>
                        </div>

                        <div className="bg-yellow-50 border border-yellow-100 p-4 rounded-xl">
                           <h4 className="font-bold text-sm text-yellow-800 mb-1">Review Process</h4>
                           <p className="text-xs text-yellow-700">
                              Your listing will be set to <strong>Pending Approval</strong>. Our admin team will verify the details and location within 24 hours before publishing it to the student map.
                           </p>
                        </div>
                     </div>
                  </div>
               )}

               {/* Footer Buttons */}
               <div className="bg-gray-50 p-6 border-t border-gray-200 flex justify-between">
                  {step > 1 ? (
                     <button onClick={handleBack} className="px-6 py-3 rounded-xl font-bold text-gray-600 hover:bg-gray-200 transition-colors flex items-center gap-2">
                        <ChevronLeft size={20} /> Back
                     </button>
                  ) : (
                     <div></div>
                  )}

                  {step < 4 ? (
                     <button onClick={handleNext} className="px-8 py-3 bg-gray-900 text-white rounded-xl font-bold hover:bg-gray-800 transition-colors flex items-center gap-2">
                        Next Step <ChevronRight size={20} />
                     </button>
                  ) : (
                     <button
                        onClick={handleSubmit}
                        disabled={submitting}
                        className="px-8 py-3 bg-green-600 text-white rounded-xl font-bold hover:bg-green-700 transition-colors flex items-center gap-2 shadow-lg shadow-green-200 disabled:opacity-50 disabled:cursor-not-allowed"
                     >
                        Submit Listing <Check size={20} />
                     </button>
                  )}
               </div>
            </div>
         </div>
      </div>
   );
};

export default CreateHostelPage;
