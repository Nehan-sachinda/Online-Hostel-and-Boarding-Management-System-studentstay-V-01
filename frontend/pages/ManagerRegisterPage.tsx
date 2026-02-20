import React from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Home, Mail, Phone, Building } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

const ManagerRegisterPage: React.FC = () => {
  const navigate = useNavigate();
  const { signup } = useAuth();

  const [firstName, setFirstName] = React.useState('');
  const [lastName, setLastName] = React.useState('');
  const [email, setEmail] = React.useState('');
  const [phone, setPhone] = React.useState('');
  const [password, setPassword] = React.useState('');

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    const result = await signup(email, password, {
      full_name: `${firstName} ${lastName}`.trim(),
      phone,
      role: 'manager',
    });
    if (result.success) {
      navigate('/manager/create-hostel');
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
        <h2 className="text-xl font-semibold text-gray-700">Become a Partner</h2>
        <p className="text-sm text-gray-500 mt-2">List your hostel and reach thousands of students.</p>
      </div>

      <div className="bg-white w-full max-w-lg rounded-2xl shadow-xl border border-gray-100 p-8">
        <form onSubmit={handleRegister} className="space-y-6">
           <div className="space-y-4">
             <h3 className="text-lg font-bold text-gray-800 border-b border-gray-100 pb-2">Manager Details</h3>
             <div className="grid grid-cols-2 gap-4">
                <div>
                   <label className="text-xs font-semibold text-gray-600 mb-1 block">First Name</label>
                   <input type="text" className="w-full p-3 rounded-lg border border-gray-300 focus:ring-2 focus:ring-primary-200 outline-none" placeholder="John" value={firstName} onChange={(e) => setFirstName(e.target.value)} required />
                </div>
                <div>
                   <label className="text-xs font-semibold text-gray-600 mb-1 block">Last Name</label>
                   <input type="text" className="w-full p-3 rounded-lg border border-gray-300 focus:ring-2 focus:ring-primary-200 outline-none" placeholder="Doe" value={lastName} onChange={(e) => setLastName(e.target.value)} required />
                </div>
             </div>
             <div>
                <label className="text-xs font-semibold text-gray-600 mb-1 block">Email Address</label>
                <div className="relative">
                   <Mail className="absolute left-3 top-3.5 text-gray-400" size={18}/>
                   <input type="email" className="w-full pl-10 p-3 rounded-lg border border-gray-300 focus:ring-2 focus:ring-primary-200 outline-none" placeholder="manager@example.com" value={email} onChange={(e) => setEmail(e.target.value)} required />
                </div>
             </div>
             <div>
                <label className="text-xs font-semibold text-gray-600 mb-1 block">Mobile Number</label>
                <div className="relative">
                   <Phone className="absolute left-3 top-3.5 text-gray-400" size={18}/>
                   <input type="tel" className="w-full pl-10 p-3 rounded-lg border border-gray-300 focus:ring-2 focus:ring-primary-200 outline-none" placeholder="+94 7X XXX XXXX" value={phone} onChange={(e) => setPhone(e.target.value)} required />
                </div>
             </div>
             <div>
                <label className="text-xs font-semibold text-gray-600 mb-1 block">Password</label>
                <input type="password" className="w-full p-3 rounded-lg border border-gray-300 focus:ring-2 focus:ring-primary-200 outline-none" placeholder="Create a strong password" value={password} onChange={(e) => setPassword(e.target.value)} required />
             </div>
           </div>

           <div className="bg-blue-50 p-4 rounded-xl flex items-start gap-3">
              <Building className="text-blue-600 flex-shrink-0" size={24} />
              <div>
                 <h4 className="font-bold text-sm text-blue-800">Start Listing Immediately</h4>
                 <p className="text-xs text-blue-600 mt-1">
                    After registration, you will be guided to list your first property. It will be reviewed by our admin team before going live.
                 </p>
              </div>
           </div>

           <button type="submit" className="w-full bg-primary-600 hover:bg-primary-700 text-white py-3 rounded-xl font-bold transition-all shadow-md">
              Create Manager Account
           </button>
        </form>
      </div>
      
      <p className="mt-6 text-sm text-gray-500">
        Already have an account? <Link to="/login" className="text-primary-600 font-semibold">Log in</Link>
      </p>
    </div>
  );
};

export default ManagerRegisterPage;
