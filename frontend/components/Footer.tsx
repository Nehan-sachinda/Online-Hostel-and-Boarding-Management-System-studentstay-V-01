import React from 'react';
import { Facebook, Twitter, Instagram, Mail, Phone, MapPin } from 'lucide-react';

const Footer: React.FC = () => {
  return (
    <footer className="bg-white border-t border-gray-200 pt-16 pb-8">
      <div className="container mx-auto px-4 md:px-6">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-12 mb-12">
          
          {/* Brand */}
          <div className="space-y-4">
            <div className="flex items-center gap-2">
              <span className="text-xl font-bold text-gray-900">Student<span className="text-primary-600">Stay</span></span>
            </div>
            <p className="text-gray-500 text-sm leading-relaxed">
              We help students find safe, affordable, and verified hostels near their university. 
              Making student life easier, one booking at a time.
            </p>
          </div>

          {/* Quick Links */}
          <div>
            <h3 className="font-semibold text-gray-900 mb-4">Platform</h3>
            <ul className="space-y-3 text-sm text-gray-500">
              <li><a href="#" className="hover:text-primary-600">About Us</a></li>
              <li><a href="#" className="hover:text-primary-600">Browse Hostels</a></li>
              <li><a href="#" className="hover:text-primary-600">Verify a Hostel</a></li>
              <li><a href="#" className="hover:text-primary-600">List Your Property</a></li>
            </ul>
          </div>

          {/* Legal */}
          <div>
            <h3 className="font-semibold text-gray-900 mb-4">Legal</h3>
            <ul className="space-y-3 text-sm text-gray-500">
              <li><a href="#" className="hover:text-primary-600">Privacy Policy</a></li>
              <li><a href="#" className="hover:text-primary-600">Terms of Service</a></li>
              <li><a href="#" className="hover:text-primary-600">Cookie Policy</a></li>
              <li><a href="#" className="hover:text-primary-600">Safety Guidelines</a></li>
            </ul>
          </div>

          {/* Contact */}
          <div>
            <h3 className="font-semibold text-gray-900 mb-4">Contact</h3>
            <ul className="space-y-3 text-sm text-gray-500">
              <li className="flex items-center gap-2">
                <Mail size={16} /> support@studentstay.com
              </li>
              <li className="flex items-center gap-2">
                <Phone size={16} /> +94 11 234 5678
              </li>
              <li className="flex items-center gap-2">
                <MapPin size={16} /> Colombo, Sri Lanka
              </li>
            </ul>
            <div className="flex gap-4 mt-6">
              <a href="#" className="text-gray-400 hover:text-primary-600"><Facebook size={20} /></a>
              <a href="#" className="text-gray-400 hover:text-primary-600"><Twitter size={20} /></a>
              <a href="#" className="text-gray-400 hover:text-primary-600"><Instagram size={20} /></a>
            </div>
          </div>
        </div>

        <div className="border-t border-gray-100 pt-8 text-center text-sm text-gray-400">
          <p>&copy; {new Date().getFullYear()} StudentStay. All rights reserved.</p>
        </div>
      </div>
    </footer>
  );
};

export default Footer;
