import { useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { Menu, X } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

export default function Navbar() {
  const { isAuthenticated, role, subscriber, logout } = useAuth();
  const navigate = useNavigate();
  const [mobileOpen, setMobileOpen] = useState(false);

  const handleLogout = () => {
    logout();
    setMobileOpen(false);
    navigate('/');
  };

  const navLinkClass = ({ isActive }: { isActive: boolean }) =>
    `whitespace-nowrap shrink-0 text-sm font-medium transition-colors pb-0.5 border-b-2 ${
      isActive
        ? 'text-blue-400 border-blue-500'
        : 'text-slate-400 border-transparent hover:text-slate-100'
    }`;

  return (
    <header className="sticky top-0 z-40 bg-slate-950/90 backdrop-blur border-b border-slate-800">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-8">
        {/* Zone 1: Single text element wordmark */}
        <Link
          to="/"
          className="text-xl font-bold tracking-tight text-slate-100 whitespace-nowrap shrink-0"
        >
          RechargeHub
        </Link>

        {/* Zone 2: Concise single-line text navigation links */}
        <nav className="hidden md:flex items-center gap-7">
          <NavLink to="/" end className={navLinkClass}>
            Home
          </NavLink>
          <NavLink to="/plans" className={navLinkClass}>
            Recharge Plans
          </NavLink>
          <NavLink to="/contact" className={navLinkClass}>
            Contact
          </NavLink>
          {isAuthenticated && role === 'SUBSCRIBER' && (
            <NavLink to="/dashboard" className={navLinkClass}>
              Dashboard
            </NavLink>
          )}
          {isAuthenticated && role === 'ADMIN' && (
            <NavLink to="/admin/dashboard" className={navLinkClass}>
              Admin Console
            </NavLink>
          )}
        </nav>

        {/* Zone 3: Primary authentication / session actions */}
        <div className="hidden md:flex items-center gap-3 shrink-0">
          {!isAuthenticated ? (
            <>
              <Link
                to="/login"
                className="px-3.5 py-2 text-sm font-medium text-slate-300 hover:text-white transition-colors whitespace-nowrap shrink-0"
              >
                Login
              </Link>
              <Link
                to="/register"
                className="px-4 py-2 text-sm font-semibold text-white bg-blue-600 rounded-lg hover:bg-blue-500 transition-colors whitespace-nowrap shrink-0"
              >
                Register
              </Link>
            </>
          ) : (
            <>
              <span className="text-sm text-slate-300 whitespace-nowrap shrink-0 max-w-[160px] truncate">
                {role === 'ADMIN' ? 'Administrator' : subscriber?.fullName}
              </span>
              <button
                type="button"
                onClick={handleLogout}
                className="px-4 py-2 text-sm font-medium text-slate-200 border border-slate-700 rounded-lg hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0"
              >
                Logout
              </button>
            </>
          )}
        </div>

        {/* Mobile menu trigger */}
        <button
          type="button"
          onClick={() => setMobileOpen((o) => !o)}
          aria-label="Toggle navigation menu"
          className="md:hidden p-2 rounded-lg text-slate-300 hover:text-white hover:bg-slate-800"
        >
          {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
        </button>
      </div>

      {/* Mobile drawer */}
      {mobileOpen && (
        <div className="md:hidden border-t border-slate-800 bg-slate-950 px-4 py-4 space-y-3">
          <div className="flex flex-col gap-2">
            <Link to="/" onClick={() => setMobileOpen(false)} className="py-2 text-sm font-medium text-slate-300">
              Home
            </Link>
            <Link to="/plans" onClick={() => setMobileOpen(false)} className="py-2 text-sm font-medium text-slate-300">
              Recharge Plans
            </Link>
            <Link to="/contact" onClick={() => setMobileOpen(false)} className="py-2 text-sm font-medium text-slate-300">
              Contact
            </Link>
            {isAuthenticated && role === 'SUBSCRIBER' && (
              <>
                <Link to="/dashboard" onClick={() => setMobileOpen(false)} className="py-2 text-sm font-medium text-blue-400">
                  Dashboard
                </Link>
                <Link to="/recharge" onClick={() => setMobileOpen(false)} className="py-2 text-sm font-medium text-slate-300">
                  Mobile Recharge
                </Link>
                <Link to="/history" onClick={() => setMobileOpen(false)} className="py-2 text-sm font-medium text-slate-300">
                  Recharge History
                </Link>
              </>
            )}
            {isAuthenticated && role === 'ADMIN' && (
              <Link to="/admin/dashboard" onClick={() => setMobileOpen(false)} className="py-2 text-sm font-medium text-blue-400">
                Admin Console
              </Link>
            )}
          </div>
          <div className="pt-3 border-t border-slate-800 flex items-center gap-3">
            {!isAuthenticated ? (
              <>
                <Link
                  to="/login"
                  onClick={() => setMobileOpen(false)}
                  className="flex-1 text-center py-2 text-sm font-medium text-slate-200 border border-slate-700 rounded-lg"
                >
                  Login
                </Link>
                <Link
                  to="/register"
                  onClick={() => setMobileOpen(false)}
                  className="flex-1 text-center py-2 text-sm font-semibold text-white bg-blue-600 rounded-lg"
                >
                  Register
                </Link>
              </>
            ) : (
              <button
                type="button"
                onClick={handleLogout}
                className="w-full py-2 text-sm font-medium text-slate-200 border border-slate-700 rounded-lg"
              >
                Logout
              </button>
            )}
          </div>
        </div>
      )}
    </header>
  );
}
