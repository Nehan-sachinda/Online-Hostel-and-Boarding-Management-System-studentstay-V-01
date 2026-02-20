import React from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Home, GraduationCap, Users, Building2 } from 'lucide-react';

const RegisterLandingPage: React.FC = () => {
  const navigate = useNavigate();

  const roles = [
    {
      id: 'student',
      title: 'Student',
      description: 'Register as a student to find and book hostel accommodations',
      icon: GraduationCap,
      color: 'blue',
      path: '/register/student',
      features: ['Book hostel rooms', 'Track entry/exit logs', 'Request leave', 'Make payments'],
    },
    {
      id: 'parent',
      title: 'Parent / Guardian',
      description: 'Register as a parent to monitor your child\'s safety and activities',
      icon: Users,
      color: 'green',
      path: '/register/parent',
      features: ['Monitor student location', 'Approve leave requests', 'Make payments', 'View activity logs'],
    },
    {
      id: 'manager',
      title: 'Hostel Manager',
      description: 'Register as a manager to manage hostel operations and students',
      icon: Building2,
      color: 'purple',
      path: '/register/manager',
      features: ['Manage hostel rooms', 'Approve leave requests', 'Track payments', 'Monitor students'],
    },
  ];

  const getColorClasses = (color: string) => {
    const colors = {
      blue: {
        bg: 'bg-blue-50',
        border: 'border-blue-200',
        icon: 'bg-blue-100 text-blue-600',
        button: 'bg-blue-600 hover:bg-blue-700',
        hover: 'hover:border-blue-300',
      },
      green: {
        bg: 'bg-green-50',
        border: 'border-green-200',
        icon: 'bg-green-100 text-green-600',
        button: 'bg-green-600 hover:bg-green-700',
        hover: 'hover:border-green-300',
      },
      purple: {
        bg: 'bg-purple-50',
        border: 'border-purple-200',
        icon: 'bg-purple-100 text-purple-600',
        button: 'bg-purple-600 hover:bg-purple-700',
        hover: 'hover:border-purple-300',
      },
    };
    return colors[color as keyof typeof colors] || colors.blue;
  };

  return (
    <div className="min-h-screen bg-gray-50 flex flex-col justify-center items-center p-4">
      <div className="mb-8 text-center">
        <Link to="/" className="inline-flex items-center gap-2 group mb-4">
          <div className="bg-primary-600 text-white p-2 rounded-lg">
            <Home size={24} />
          </div>
          <span className="text-2xl font-bold text-gray-900">
            Student<span className="text-primary-600">Stay</span>
          </span>
        </Link>
        <h1 className="text-3xl font-bold text-gray-900 mb-2">Create Your Account</h1>
        <p className="text-gray-600">Choose your role to get started</p>
      </div>

      <div className="w-full max-w-5xl grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
        {roles.map((role) => {
          const colors = getColorClasses(role.color);
          const Icon = role.icon;

          return (
            <div
              key={role.id}
              className={`bg-white rounded-2xl border-2 ${colors.border} ${colors.hover} shadow-sm p-6 transition-all duration-200 hover:shadow-lg flex flex-col`}
            >
              <div className={`${colors.icon} w-14 h-14 rounded-xl flex items-center justify-center mb-4`}>
                <Icon size={28} />
              </div>

              <h3 className="text-xl font-bold text-gray-900 mb-2">{role.title}</h3>
              <p className="text-sm text-gray-600 mb-4 flex-grow">{role.description}</p>

              <div className="mb-6">
                <p className="text-xs font-semibold text-gray-500 uppercase mb-2">Features</p>
                <ul className="space-y-1">
                  {role.features.map((feature, idx) => (
                    <li key={idx} className="text-sm text-gray-700 flex items-center gap-2">
                      <span className="w-1.5 h-1.5 rounded-full bg-gray-400"></span>
                      {feature}
                    </li>
                  ))}
                </ul>
              </div>

              <button
                onClick={() => navigate(role.path)}
                className={`w-full ${colors.button} text-white font-semibold py-3 rounded-lg transition-colors shadow-md hover:shadow-lg`}
              >
                Register as {role.title}
              </button>
            </div>
          );
        })}
      </div>

      <p className="text-sm text-gray-500">
        Already have an account?{' '}
        <Link to="/login" className="text-primary-600 font-semibold hover:text-primary-700">
          Log in
        </Link>
      </p>
    </div>
  );
};

export default RegisterLandingPage;
