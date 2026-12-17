import { Database } from 'lucide-react';
import { Link } from 'react-router-dom';

export default function Footer() {
  return (
    <footer className="bg-white border-t border-slate-200 mt-auto">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-8">
          <div className="md:col-span-2">
            <p className="text-lg font-bold text-slate-900">Mobile Recharge and Plan Manager</p>
            <p className="mt-2 text-sm text-slate-600 max-w-md leading-relaxed">
              Smart prepaid plan discovery, instant simulated recharges, and real-time subscriber
              management backed by MySQL 8.0 InnoDB storage.
            </p>
            <div className="mt-4 inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-emerald-50 border border-emerald-200 text-xs font-semibold text-emerald-700">
              <Database className="w-3.5 h-3.5 text-emerald-600" />
              <span>Mandatory Storage: MySQL 8.0 (InnoDB)</span>
            </div>
          </div>
          <div>
            <p className="text-sm font-bold text-slate-900 mb-3">Subscriber Links</p>
            <ul className="space-y-2 text-sm text-slate-600">
              <li><Link to="/plans" className="hover:text-indigo-600 transition-colors">Recharge Plans</Link></li>
              <li><Link to="/register" className="hover:text-indigo-600 transition-colors">Create Account</Link></li>
              <li><Link to="/login" className="hover:text-indigo-600 transition-colors">Subscriber Login</Link></li>
            </ul>
          </div>
          <div>
            <p className="text-sm font-bold text-slate-900 mb-3">Administration &amp; Support</p>
            <ul className="space-y-2 text-sm text-slate-600">
              <li><Link to="/admin/login" className="hover:text-indigo-600 transition-colors">Admin Console</Link></li>
              <li><Link to="/contact" className="hover:text-indigo-600 transition-colors">Help &amp; Contact</Link></li>
            </ul>
          </div>
        </div>
        <div className="mt-8 pt-6 border-t border-slate-200 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2 text-xs text-slate-500">
          <span>Mobile Recharge and Plan Manager · Campus Utility Academic Project</span>
          <span>Simulated payments only — no real banking or UPI transactions processed</span>
        </div>
      </div>
    </footer>
  );
}
