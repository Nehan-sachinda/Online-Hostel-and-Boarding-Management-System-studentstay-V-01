import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Home, AlertCircle, CheckCircle, Loader2 } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

const RegisterStudentPage: React.FC = () => {
    const [step, setStep] = useState(1);
    const [isLoading, setIsLoading] = useState(false);
    const [error, setError] = useState('');

    // Form data
    const [formData, setFormData] = useState({
        firstName: '',
        lastName: '',
        university: '',
        email: '',
        phone: '',
        password: '',
        confirmPassword: '',
        parentEmail: '',
        parentPhone: '',
    });

    const { signup } = useAuth();
    const navigate = useNavigate();

    const handleInputChange = (field: string, value: string) => {
        setFormData(prev => ({ ...prev, [field]: value }));
        setError('');
    };

    const handleSubmit = async () => {
        if (formData.password !== formData.confirmPassword) {
            setError('Passwords do not match');
            return;
        }

        if (formData.password.length < 6) {
            setError('Password must be at least 6 characters');
            return;
        }

        setIsLoading(true);
        setError('');

        try {
            const result = await signup(
                formData.email,
                formData.password,
                {
                    full_name: `${formData.firstName} ${formData.lastName}`,
                    phone: formData.phone,
                    role: 'student',
                    parentEmail: formData.parentEmail || undefined,
                }
            );

            if (result.success) {
                // Store guardian invite token if created
                if (result.data?.guardianInviteToken && formData.parentEmail) {
                    localStorage.setItem('guardianInviteToken', result.data.guardianInviteToken);
                    localStorage.setItem('guardianInviteEmail', formData.parentEmail);
                }

                // Show success and redirect
                setTimeout(() => {
                    navigate('/student/dashboard');
                }, 500);
            } else {
                setError(result.error || 'Registration failed');
            }
        } catch (err) {
            setError('An unexpected error occurred');
        } finally {
            setIsLoading(false);
        }
    };

    return (
        <div className="min-h-screen bg-gray-50 flex flex-col justify-center items-center p-4">
            <div className="mb-8 text-center">
                <Link to="/" className="inline-flex items-center gap-2 group mb-4">
                    <div className="bg-primary-600 text-white p-2 rounded-lg">
                        <Home size={24} />
                    </div>
                    <span className="text-2xl font-bold text-gray-900">Student<span className="text-primary-600">Stay</span></span>
                </Link>
                <h2 className="text-xl font-semibold text-gray-700">Create Student Account</h2>
            </div>

            <div className="bg-white w-full max-w-lg rounded-2xl shadow-xl border border-gray-100 p-8">

                {error && (
                    <div className="bg-red-50 text-red-600 p-3 rounded-lg text-sm flex items-center gap-2 mb-4">
                        <AlertCircle size={16} /> {error}
                    </div>
                )}

                {/* Steps Indicator */}
                <div className="flex items-center justify-between mb-8 relative">
                    <div className="absolute left-0 top-1/2 w-full h-0.5 bg-gray-100 -z-10"></div>
                    {[1, 2, 3].map((s) => (
                        <div
                            key={s}
                            className={`w-8 h-8 rounded-full flex items-center justify-center text-sm font-bold transition-all ${step >= s ? 'bg-primary-600 text-white ring-4 ring-white' : 'bg-gray-200 text-gray-500 bg-white border border-gray-200'
                                }`}
                        >
                            {step > s ? <CheckCircle size={16} /> : s}
                        </div>
                    ))}
                </div>

                {step === 1 && (
                    <div className="space-y-4 animate-fade-in">
                        <h3 className="text-lg font-bold text-gray-800 mb-2">Personal Details</h3>
                        <div className="grid grid-cols-2 gap-4">
                            <div>
                                <label className="text-xs font-semibold text-gray-600 mb-1 block">First Name</label>
                                <input
                                    type="text"
                                    value={formData.firstName}
                                    onChange={(e) => handleInputChange('firstName', e.target.value)}
                                    className="w-full p-3 rounded-lg border border-gray-300 focus:ring-2 focus:ring-primary-200 outline-none"
                                    placeholder="John"
                                    required
                                />
                            </div>
                            <div>
                                <label className="text-xs font-semibold text-gray-600 mb-1 block">Last Name</label>
                                <input
                                    type="text"
                                    value={formData.lastName}
                                    onChange={(e) => handleInputChange('lastName', e.target.value)}
                                    className="w-full p-3 rounded-lg border border-gray-300 focus:ring-2 focus:ring-primary-200 outline-none"
                                    placeholder="Doe"
                                    required
                                />
                            </div>
                        </div>
                        <div>
                            <label className="text-xs font-semibold text-gray-600 mb-1 block">University / Institute</label>
                            <input
                                type="text"
                                value={formData.university}
                                onChange={(e) => handleInputChange('university', e.target.value)}
                                className="w-full p-3 rounded-lg border border-gray-300 focus:ring-2 focus:ring-primary-200 outline-none"
                                placeholder="University of Colombo"
                            />
                        </div>
                        <button
                            onClick={() => setStep(2)}
                            className="w-full bg-primary-600 text-white py-3 rounded-lg font-semibold mt-4 hover:bg-primary-700 transition-colors"
                            disabled={!formData.firstName || !formData.lastName}
                        >
                            Next: Contact Info
                        </button>
                    </div>
                )}

                {step === 2 && (
                    <div className="space-y-4 animate-fade-in">
                        <h3 className="text-lg font-bold text-gray-800 mb-2">Contact Information</h3>
                        <div>
                            <label className="text-xs font-semibold text-gray-600 mb-1 block">Email Address</label>
                            <input
                                type="email"
                                value={formData.email}
                                onChange={(e) => handleInputChange('email', e.target.value)}
                                className="w-full p-3 rounded-lg border border-gray-300 focus:ring-2 focus:ring-primary-200 outline-none"
                                placeholder="student@example.com"
                                required
                            />
                        </div>
                        <div>
                            <label className="text-xs font-semibold text-gray-600 mb-1 block">Mobile Number</label>
                            <input
                                type="tel"
                                value={formData.phone}
                                onChange={(e) => handleInputChange('phone', e.target.value)}
                                className="w-full p-3 rounded-lg border border-gray-300 focus:ring-2 focus:ring-primary-200 outline-none"
                                placeholder="+94 7X XXX XXXX"
                            />
                        </div>
                        <div>
                            <label className="text-xs font-semibold text-gray-600 mb-1 block">Password</label>
                            <input
                                type="password"
                                value={formData.password}
                                onChange={(e) => handleInputChange('password', e.target.value)}
                                className="w-full p-3 rounded-lg border border-gray-300 focus:ring-2 focus:ring-primary-200 outline-none"
                                placeholder="Create a strong password (min 6 chars)"
                                required
                            />
                        </div>
                        <div>
                            <label className="text-xs font-semibold text-gray-600 mb-1 block">Confirm Password</label>
                            <input
                                type="password"
                                value={formData.confirmPassword}
                                onChange={(e) => handleInputChange('confirmPassword', e.target.value)}
                                className="w-full p-3 rounded-lg border border-gray-300 focus:ring-2 focus:ring-primary-200 outline-none"
                                placeholder="Re-enter password"
                                required
                            />
                        </div>
                        <div className="flex gap-3 mt-4">
                            <button
                                onClick={() => setStep(1)}
                                className="w-1/3 bg-gray-100 text-gray-600 py-3 rounded-lg font-semibold hover:bg-gray-200 transition-colors"
                            >
                                Back
                            </button>
                            <button
                                onClick={() => setStep(3)}
                                className="w-2/3 bg-primary-600 text-white py-3 rounded-lg font-semibold hover:bg-primary-700 transition-colors"
                                disabled={!formData.email || !formData.password}
                            >
                                Next: Parent Details
                            </button>
                        </div>
                    </div>
                )}

                {step === 3 && (
                    <div className="space-y-4 animate-fade-in">
                        <h3 className="text-lg font-bold text-gray-800 mb-2">Parent/Guardian Info (Optional)</h3>
                        <p className="text-sm text-gray-500 mb-4 bg-blue-50 p-3 rounded-lg">
                            We will notify your parent/guardian for safety verification (optional).
                        </p>

                        <div>
                            <label className="text-xs font-semibold text-gray-600 mb-1 block">Parent Email</label>
                            <input
                                type="email"
                                value={formData.parentEmail}
                                onChange={(e) => handleInputChange('parentEmail', e.target.value)}
                                className="w-full p-3 rounded-lg border border-gray-300 focus:ring-2 focus:ring-primary-200 outline-none"
                                placeholder="parent@example.com"
                            />
                        </div>
                        <div>
                            <label className="text-xs font-semibold text-gray-600 mb-1 block">Parent Contact Number</label>
                            <input
                                type="tel"
                                value={formData.parentPhone}
                                onChange={(e) => handleInputChange('parentPhone', e.target.value)}
                                className="w-full p-3 rounded-lg border border-gray-300 focus:ring-2 focus:ring-primary-200 outline-none"
                                placeholder="+94 7X XXX XXXX"
                            />
                        </div>

                        <div className="flex gap-3 mt-6">
                            <button
                                onClick={() => setStep(2)}
                                className="w-1/3 bg-gray-100 text-gray-600 py-3 rounded-lg font-semibold hover:bg-gray-200 transition-colors"
                                disabled={isLoading}
                            >
                                Back
                            </button>
                            <button
                                onClick={handleSubmit}
                                className="w-2/3 bg-green-600 hover:bg-green-700 text-white py-3 rounded-lg font-semibold shadow-lg shadow-green-200 disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
                                disabled={isLoading}
                            >
                                {isLoading ? (
                                    <>
                                        <Loader2 size={18} className="animate-spin" />
                                        Creating Account...
                                    </>
                                ) : (
                                    'Create Account'
                                )}
                            </button>
                        </div>
                    </div>
                )}

            </div>

            <p className="mt-6 text-sm text-gray-500">
                Already have an account? <Link to="/login" className="text-primary-600 font-semibold">Log in</Link>
            </p>
        </div>
    );
};

export default RegisterStudentPage;
