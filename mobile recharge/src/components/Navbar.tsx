import { useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { Menu, ShieldCheck, Smartphone, X } from 'lucide-react';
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
    `whitespace-nowrap shrink-0 text-sm font-semibold transition-colors pb-1 border-b-2 ${
      isActive
        ? 'text-indigo-600 border-indigo-600'
        : 'text-slate-600 border-transparent hover:text-slate-900'
    }`;

  return (
    <header className="sticky top-0 z-40 bg-white/90 backdrop-blur-md border-b border-slate-200/80">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-8">
        <Link
          to="/"
          className="inline-flex items-center gap-2.5 text-xl font-extrabold tracking-tight text-slate-900 whitespace-nowrap shrink-0"
        >
          <span className="w-9 h-9 rounded-xl bg-gradient-to-br from-indigo-600 to-indigo-700 flex items-center justify-center shadow-sm shadow-indigo-600/25">
            <Smartphone className="w-4 h-4 text-white" />
          </span>
          <span>
            Recharge<span className="text-indigo-600">Hub</span>
          </span>
        </Link>

        <nav className="hidden md:flex items-center gap-7">
          <NavLink to="/" end className={navLinkClass}>
            Home
          </NavLink>
          <NavLink to="/plans" className={navLinkClass}>
            Recharge Plans
          </NavLink>
          <NavLink to="/contact" className={navLinkClass}>
            Help &amp; Contact
          </NavLink>
          {isAuthenticated && role === 'SUBSCRIBER' && (
            <>
              <NavLink to="/dashboard" className={navLinkClass}>
                Dashboard
              </NavLink>
              <NavLink to="/recharge" className={navLinkClass}>
                Quick Recharge
              </NavLink>
              <NavLink to="/history" className={navLinkClass}>
                History
              </NavLink>
            </>
          )}
          {isAuthenticated && role === 'ADMIN' && (
            <NavLink to="/admin/dashboard" className={navLinkClass}>
              Admin Console
            </NavLink>
          )}
        </nav>

        <div className="hidden md:flex items-center gap-3 shrink-0">
          {!isAuthenticated ? (
            <>
              <Link
                to="/login"
                className="px-3.5 py-2 text-sm font-semibold text-slate-700 hover:text-indigo-600 transition-colors whitespace-nowrap shrink-0"
              >
                Sign In
              </Link>
              <Link
                to="/register"
                className="px-4 py-2 text-sm font-semibold text-white bg-indigo-600 rounded-xl hover:bg-indigo-700 shadow-sm shadow-indigo-600/20 transition-colors whitespace-nowrap shrink-0"
              >
                Get Started
              </Link>
            </>
          ) : (
            <>
              <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-slate-100 border border-slate-200 text-xs font-semibold text-slate-700 max-w-[190px] truncate">
                {role === 'ADMIN' && <ShieldCheck className="w-3.5 h-3.5 text-indigo-600 shrink-0" />}
                <span className="truncate">{role === 'ADMIN' ? 'Administrator' : subscriber?.fullName}</span>
              </span>
              <button
                type="button"
                onClick={handleLogout}
                className="px-3.5 py-1.5 text-sm font-semibold text-slate-700 border border-slate-300 rounded-xl hover:bg-slate-100 transition-colors whitespace-nowrap shrink-0"
              >
                Logout
              </button>
            </>
          )}
        </div>

        <button
          type="button"
          onClick={() => setMobileOpen((o) => !o)}
          aria-label="Toggle navigation menu"
          className="md:hidden p-2 rounded-xl text-slate-600 hover:text-slate-900 hover:bg-slate-100"
        >
          {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
        </button>
      </div>

      {mobileOpen && (
        <div className="md:hidden border-t border-slate-200 bg-white px-4 py-4 space-y-3">
          <div className="flex flex-col gap-2">
            <Link to="/" onClick={() => setMobileOpen(false)} className="py-2 text-sm font-semibold text-slate-700">
              Home
            </Link>
            <Link to="/plans" onClick={() => setMobileOpen(false)} className="py-2 text-sm font-semibold text-slate-700">
              Recharge Plans
            </Link>
            <Link to="/contact" onClick={() => setMobileOpen(false)} className="py-2 text-sm font-semibold text-slate-700">
              Help &amp; Contact
            </Link>
            {isAuthenticated && role === 'SUBSCRIBER' && (
              <>
                <Link to="/dashboard" onClick={() => setMobileOpen(false)} className="py-2 text-sm font-semibold text-indigo-600">
                  Dashboard
                </Link>
                <Link to="/recharge" onClick={() => setMobileOpen(false)} className="py-2 text-sm font-semibold text-slate-700">
                  Quick Recharge
                </Link>
                <Link to="/history" onClick={() => setMobileOpen(false)} className="py-2 text-sm font-semibold text-slate-700">
                  Recharge History
                </Link>
              </>
            )}
            {isAuthenticated && role === 'ADMIN' && (
              <Link to="/admin/dashboard" onClick={() => setMobileOpen(false)} className="py-2 text-sm font-semibold text-indigo-600">
                Admin Console
              </Link>
            )}
          </div>
          <div className="pt-3 border-t border-slate-200 flex items-center gap-3">
            {!isAuthenticated ? (
              <>
                <Link
                  to="/login"
                  onClick={() => setMobileOpen(false)}
                  className="flex-1 text-center py-2 text-sm font-semibold text-slate-700 border border-slate-300 rounded-xl"
                >
                  Sign In
                </Link>
                <Link
                  to="/register"
                  onClick={() => setMobileOpen(false)}
                  className="flex-1 text-center py-2 text-sm font-semibold text-white bg-indigo-600 rounded-xl"
                >
                  Get Started
                </Link>
              </>
            ) : (
              <button
                type="button"
                onClick={handleLogout}
                className="w-full py-2 text-sm font-semibold text-slate-700 border border-slate-300 rounded-xl"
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
