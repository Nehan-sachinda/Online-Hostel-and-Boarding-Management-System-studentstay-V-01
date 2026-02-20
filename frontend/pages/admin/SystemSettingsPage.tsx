import React from 'react';
import { Bell, Mail, Smartphone, CreditCard, Shield, Globe } from 'lucide-react';

const SystemSettingsPage: React.FC = () => {
  return (
    <div className="space-y-6 animate-fade-in max-w-4xl">
       <div>
         <h1 className="text-2xl font-bold text-gray-900">System Settings</h1>
         <p className="text-gray-500 text-sm">Configure global platform behavior and integrations.</p>
       </div>

       <div className="bg-white rounded-2xl border border-gray-200 shadow-sm overflow-hidden">
          <div className="p-6 border-b border-gray-100">
             <h3 className="font-bold text-gray-900 mb-4 flex items-center gap-2">
                <Bell size={20} className="text-primary-600" /> Notifications & Templates
             </h3>
             <div className="space-y-4">
                <div className="flex items-center justify-between">
                   <div>
                      <p className="font-medium text-gray-900">SMS Gateway</p>
                      <p className="text-xs text-gray-500">Service Provider: Twilio (Connected)</p>
                   </div>
                   <label className="relative inline-flex items-center cursor-pointer">
                      <input type="checkbox" className="sr-only peer" checked readOnly />
                      <div className="w-11 h-6 bg-gray-200 peer-focus:outline-none peer-focus:ring-4 peer-focus:ring-primary-300 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-primary-600"></div>
                   </label>
                </div>
                <div className="flex items-center justify-between">
                   <div>
                      <p className="font-medium text-gray-900">Email Service</p>
                      <p className="text-xs text-gray-500">Service Provider: AWS SES (Connected)</p>
                   </div>
                   <label className="relative inline-flex items-center cursor-pointer">
                      <input type="checkbox" className="sr-only peer" checked readOnly />
                      <div className="w-11 h-6 bg-gray-200 peer-focus:outline-none peer-focus:ring-4 peer-focus:ring-primary-300 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-primary-600"></div>
                   </label>
                </div>
             </div>
          </div>

          <div className="p-6 border-b border-gray-100">
             <h3 className="font-bold text-gray-900 mb-4 flex items-center gap-2">
                <CreditCard size={20} className="text-primary-600" /> Payments
             </h3>
             <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                   <label className="block text-sm font-medium text-gray-700 mb-1">Gateway Provider</label>
                   <select className="w-full border border-gray-300 rounded-lg p-2.5 text-sm">
                      <option>Stripe</option>
                      <option>PayPal</option>
                      <option>Razorpay</option>
                   </select>
                </div>
                <div>
                   <label className="block text-sm font-medium text-gray-700 mb-1">Currency</label>
                   <select className="w-full border border-gray-300 rounded-lg p-2.5 text-sm">
                      <option>LKR (Sri Lankan Rupee)</option>
                      <option>USD (US Dollar)</option>
                   </select>
                </div>
             </div>
          </div>

          <div className="p-6">
             <h3 className="font-bold text-gray-900 mb-4 flex items-center gap-2">
                <Shield size={20} className="text-primary-600" /> Security
             </h3>
             <div className="space-y-4">
                <div className="flex items-center justify-between">
                   <div>
                      <p className="font-medium text-gray-900">Enforce Strong Passwords</p>
                      <p className="text-xs text-gray-500">Require numbers and special characters.</p>
                   </div>
                   <label className="relative inline-flex items-center cursor-pointer">
                      <input type="checkbox" className="sr-only peer" checked readOnly />
                      <div className="w-11 h-6 bg-gray-200 peer-focus:outline-none peer-focus:ring-4 peer-focus:ring-primary-300 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-primary-600"></div>
                   </label>
                </div>
                <div>
                   <label className="block text-sm font-medium text-gray-700 mb-1">Session Timeout (Minutes)</label>
                   <input type="number" defaultValue={30} className="w-24 border border-gray-300 rounded-lg p-2 text-sm" />
                </div>
             </div>
          </div>
       </div>

       <div className="flex justify-end gap-3">
          <button className="px-6 py-2.5 bg-white border border-gray-300 rounded-xl font-semibold text-gray-700 hover:bg-gray-50">Cancel</button>
          <button className="px-6 py-2.5 bg-gray-900 text-white rounded-xl font-bold hover:bg-gray-800 shadow-md">Save Configuration</button>
       </div>
    </div>
  );
};

export default SystemSettingsPage;
