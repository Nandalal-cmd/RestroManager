import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

const API = import.meta.env.VITE_API_URL || '/api';

import {
  MdDashboard,
  MdRestaurantMenu,
  MdTableBar,
  MdShoppingCart,
  MdReceipt,
  MdLogout,
  MdRestaurant,
  MdPeople,
  MdAssignment,
} from 'react-icons/md';

const adminNavItems = [
  { path: '/', label: 'Dashboard', icon: MdDashboard },
  { path: '/users', label: 'Users', icon: MdPeople },
  { path: '/waiters', label: 'Waiters', icon: MdAssignment },
  { path: '/menu', label: 'Menu', icon: MdRestaurantMenu },
  { path: '/tables', label: 'Tables', icon: MdTableBar },
  { path: '/orders', label: 'Orders', icon: MdShoppingCart },
  { path: '/billing', label: 'Billing', icon: MdReceipt },
];

const waiterNavItems = [
  { path: '/', label: 'Dashboard', icon: MdDashboard },
  { path: '/menu', label: 'Menu', icon: MdRestaurantMenu },
  { path: '/tables', label: 'Tables', icon: MdTableBar },
  { path: '/orders', label: 'Orders', icon: MdShoppingCart },
  { path: '/billing', label: 'Billing', icon: MdReceipt },
];

const Navbar = () => {
  const { user, logout } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  return (
    <aside className="fixed left-0 top-0 h-full w-64 glass border-r border-slate-700/50 flex flex-col z-50">
      {/* Logo */}
      <div className="p-6 border-b border-slate-700/50">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-primary-500 to-primary-700 flex items-center justify-center">
            <MdRestaurant className="text-white text-xl" />
          </div>
          <div>
            <h1 className="text-lg font-bold text-white">RestroManager</h1>
            <p className="text-xs text-slate-400">Management System</p>
          </div>
        </div>
      </div>

      {/* Nav Links */}
      <nav className="flex-1 p-4 space-y-1">
        {(user?.role === 'admin' ? adminNavItems : waiterNavItems).map((item) => {
          const isActive = location.pathname === item.path;
          const Icon = item.icon;
          return (
            <Link
              key={item.path}
              to={item.path}
              id={`nav-${item.label.toLowerCase()}`}
              className={`flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-medium transition-all duration-200 ${
                isActive
                  ? 'bg-primary-500/20 text-primary-400 shadow-lg shadow-primary-500/10'
                  : 'text-slate-400 hover:bg-slate-700/50 hover:text-white'
              }`}
            >
              <Icon className={`text-xl ${isActive ? 'text-primary-400' : ''}`} />
              {item.label}
            </Link>
          );
        })}
      </nav>

      {/* User Info & Logout */}
      <div className="p-4 border-t border-slate-700/50">
        <Link
          to="/profile"
          className="flex items-center gap-3 mb-3 px-4 hover:bg-slate-700/30 rounded-xl py-2 transition-all"
        >
          {user?.image ? (
            <img src={`${API.replace('/api', '')}${user.image}`} alt="" className="w-8 h-8 rounded-full object-cover" />
          ) : (
            <div className="w-8 h-8 rounded-full bg-gradient-to-br from-primary-400 to-primary-600 flex items-center justify-center text-white text-sm font-bold shrink-0">
              {user?.name?.charAt(0).toUpperCase()}
            </div>
          )}
          <div className="flex-1 min-w-0">
            <p className="text-sm font-medium text-white truncate">{user?.name}</p>
            <p className="text-xs text-slate-400 capitalize">{user?.role}</p>
          </div>
        </Link>
        <button
          onClick={handleLogout}
          id="btn-logout"
          className="flex items-center gap-3 px-4 py-2.5 rounded-xl text-sm text-slate-400 hover:bg-red-500/10 hover:text-red-400 w-full transition-all duration-200"
        >
          <MdLogout className="text-xl" />
          Logout
        </button>
      </div>
    </aside>
  );
};

export default Navbar;
