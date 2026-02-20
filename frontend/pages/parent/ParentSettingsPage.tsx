import React, { useState } from 'react';
import { Bell, Mail, MessageSquare, Smartphone } from 'lucide-react';

const ParentSettingsPage: React.FC = () => {
  const [settings, setSettings] = useState({
    entryExit: true,
    leave: true,
    rent: false,
    sms: true,
    email: true
  });

  const toggle = (key: keyof typeof settings) => {
    setSettings(prev => ({ ...prev, [key]: !prev[key] }));
  };

  return (
    <div className="space-y-6 animate-fade-in max-w-3xl">
       <div>
         <h1 className="text-2xl font-bold text-gray-900">Alert Settings</h1>
         <p className="text-gray-500 text-sm">Manage how and when you want to be notified.</p>
       </div>

       <div className="bg-white rounded-2xl border border-gray-200 shadow-sm overflow-hidden">
          <div className="p-6 border-b border-gray-100">
             <h3 className="font-bold text-gray-900 mb-4 flex items-center gap-2">
                <Bell size={20} className="text-primary-600" /> Event Notifications
             </h3>
             <div className="space-y-4">
                <div className="flex items-center justify-between">
                   <div>
                      <p className="font-medium text-gray-900">Entry / Exit Alerts</p>
                      <p className="text-xs text-gray-500">Get notified when your child enters or leaves the hostel.</p>
                   </div>
                   <button 
                      onClick={() => toggle('entryExit')}
                      className={`w-11 h-6 flex items-center rounded-full p-1 transition-colors ${settings.entryExit ? 'bg-primary-600' : 'bg-gray-300'}`}
                   >
                      <div className={`bg-white w-4 h-4 rounded-full shadow-md transform transition-transform ${settings.entryExit ? 'translate-x-5' : ''}`}></div>
                   </button>
                </div>
                <div className="flex items-center justify-between">
                   <div>
                      <p className="font-medium text-gray-900">Leave Requests</p>
                      <p className="text-xs text-gray-500">Receive updates when a leave request is submitted.</p>
                   </div>
                   <button 
                      onClick={() => toggle('leave')}
                      className={`w-11 h-6 flex items-center rounded-full p-1 transition-colors ${settings.leave ? 'bg-primary-600' : 'bg-gray-300'}`}
                   >
                      <div className={`bg-white w-4 h-4 rounded-full shadow-md transform transition-transform ${settings.leave ? 'translate-x-5' : ''}`}></div>
                   </button>
                </div>
                <div className="flex items-center justify-between">
                   <div>
                      <p className="font-medium text-gray-900">Rent Reminders</p>
                      <p className="text-xs text-gray-500">Get notified about upcoming rent deadlines.</p>
                   </div>
                   <button 
                      onClick={() => toggle('rent')}
                      className={`w-11 h-6 flex items-center rounded-full p-1 transition-colors ${settings.rent ? 'bg-primary-600' : 'bg-gray-300'}`}
                   >
                      <div className={`bg-white w-4 h-4 rounded-full shadow-md transform transition-transform ${settings.rent ? 'translate-x-5' : ''}`}></div>
                   </button>
                </div>
             </div>
          </div>

          <div className="p-6">
             <h3 className="font-bold text-gray-900 mb-4 flex items-center gap-2">
                <Smartphone size={20} className="text-primary-600" /> Notification Channels
             </h3>
             <div className="space-y-4">
                <div className="flex items-center justify-between">
                   <div className="flex items-center gap-3">
                      <div className="p-2 bg-gray-100 rounded-lg text-gray-600"><MessageSquare size={18} /></div>
                      <div>
                         <p className="font-medium text-gray-900">SMS Alerts</p>
                         <p className="text-xs text-gray-500">Send alerts to +94 71 *** 6543</p>
                      </div>
                   </div>
                   <button 
                      onClick={() => toggle('sms')}
                      className={`w-11 h-6 flex items-center rounded-full p-1 transition-colors ${settings.sms ? 'bg-primary-600' : 'bg-gray-300'}`}
                   >
                      <div className={`bg-white w-4 h-4 rounded-full shadow-md transform transition-transform ${settings.sms ? 'translate-x-5' : ''}`}></div>
                   </button>
                </div>
                <div className="flex items-center justify-between">
                   <div className="flex items-center gap-3">
                      <div className="p-2 bg-gray-100 rounded-lg text-gray-600"><Mail size={18} /></div>
                      <div>
                         <p className="font-medium text-gray-900">Email Alerts</p>
                         <p className="text-xs text-gray-500">Send alerts to parent01@demo.com</p>
                      </div>
                   </div>
                   <button 
                      onClick={() => toggle('email')}
                      className={`w-11 h-6 flex items-center rounded-full p-1 transition-colors ${settings.email ? 'bg-primary-600' : 'bg-gray-300'}`}
                   >
                      <div className={`bg-white w-4 h-4 rounded-full shadow-md transform transition-transform ${settings.email ? 'translate-x-5' : ''}`}></div>
                   </button>
                </div>
             </div>
          </div>
          
          <div className="bg-gray-50 p-6 border-t border-gray-200">
             <h4 className="text-xs font-bold text-gray-500 uppercase mb-3">Sample Alert Preview</h4>
             <div className="bg-white border border-gray-200 rounded-lg p-3 text-sm text-gray-600 flex gap-3">
                <div className="w-1 bg-green-500 rounded-full"></div>
                <div>
                   <span className="font-bold text-gray-800">[StudentStay]</span> Kavindu Perera entered Green Valley Hostel at 18:30 on 2023-10-25.
                </div>
             </div>
          </div>
       </div>

       <div className="flex justify-end">
          <button className="bg-gray-900 text-white px-8 py-3 rounded-xl font-bold hover:bg-gray-800 transition-colors shadow-md">
             Save Preferences
          </button>
       </div>
    </div>
  );
};

export default ParentSettingsPage;
