import { Link } from 'react-router-dom';

export default function Footer() {
  return (
    <footer className="bg-slate-950 border-t border-slate-800 mt-auto">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-8">
          <div className="md:col-span-2">
            <p className="text-lg font-bold text-slate-100">Mobile Recharge and Plan Manager</p>
            <p className="mt-2 text-sm text-slate-400 max-w-md leading-relaxed">
              Utility and Campus Life academic portal enabling subscribers to browse tariff plans,
              perform simulated recharges, and track transaction history alongside full administrator controls.
            </p>
          </div>
          <div>
            <p className="text-sm font-semibold text-slate-200 mb-3">Subscriber Links</p>
            <ul className="space-y-2 text-sm text-slate-400">
              <li><Link to="/plans" className="hover:text-blue-400 transition-colors">Recharge Plans</Link></li>
              <li><Link to="/register" className="hover:text-blue-400 transition-colors">Create Account</Link></li>
              <li><Link to="/login" className="hover:text-blue-400 transition-colors">Subscriber Login</Link></li>
            </ul>
          </div>
          <div>
            <p className="text-sm font-semibold text-slate-200 mb-3">Administration &amp; Support</p>
            <ul className="space-y-2 text-sm text-slate-400">
              <li><Link to="/admin/login" className="hover:text-blue-400 transition-colors">Admin Console</Link></li>
              <li><Link to="/contact" className="hover:text-blue-400 transition-colors">Contact Desk</Link></li>
            </ul>
          </div>
        </div>
        <div className="mt-8 pt-6 border-t border-slate-800/80 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2 text-xs text-slate-500">
          <span>Mobile Recharge and Plan Manager · Campus Utility Academic Project</span>
          <span>Simulated payments only — no real banking or UPI transactions processed</span>
        </div>
      </div>
    </footer>
  );
}
