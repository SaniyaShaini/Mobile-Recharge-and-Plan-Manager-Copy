import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowRight, CalendarClock, History, Pencil, X, Zap } from 'lucide-react';
import PlanCard from '../components/PlanCard';
import { useAuth } from '../context/AuthContext';
import { extractApiError } from '../services/apiClient';
import { planService } from '../services/planService';
import { rechargeService } from '../services/rechargeService';
import { subscriberService } from '../services/subscriberService';
import { Plan, Recharge } from '../types';

function computeDaysRemaining(expiryDateStr: string): number | null {
  const expiry = new Date(`${expiryDateStr}T23:59:59`);
  if (Number.isNaN(expiry.getTime())) return null;
  const diffMs = expiry.getTime() - Date.now();
  return Math.max(0, Math.ceil(diffMs / (1000 * 60 * 60 * 24)));
}

export default function DashboardPage() {
  const { subscriber, refreshSubscriber } = useAuth();
  const navigate = useNavigate();

  const [plans, setPlans] = useState<Plan[]>([]);
  const [history, setHistory] = useState<Recharge[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [banner, setBanner] = useState('');

  const [profileModalOpen, setProfileModalOpen] = useState(false);
  const [profileName, setProfileName] = useState('');
  const [profileMobile, setProfileMobile] = useState('');
  const [savingProfile, setSavingProfile] = useState(false);

  useEffect(() => {
    if (!subscriber) return;
    let active = true;
    (async () => {
      try {
        setLoading(true);
        const [plansData, historyData] = await Promise.all([
          planService.getAll(),
          rechargeService.getHistory(subscriber.subscriberId),
        ]);
        if (active) {
          setPlans(plansData);
          setHistory(historyData);
        }
      } catch (err) {
        if (active) setError(extractApiError(err, 'Failed to load dashboard data.'));
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, [subscriber]);

  if (!subscriber) return null;

  const activeRecharge = history.find((item) => item.rechargeStatus === 'ACTIVE') || history[0] || null;
  const daysRemaining = activeRecharge ? computeDaysRemaining(activeRecharge.expiryDate) : null;
  const totalSpent = history.reduce((sum, tx) => sum + Number(tx.rechargeAmount || 0), 0);

  const openProfileEdit = () => {
    setProfileName(subscriber.fullName);
    setProfileMobile(subscriber.mobileNumber);
    setProfileModalOpen(true);
  };

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setBanner('');
    try {
      setSavingProfile(true);
      await subscriberService.update(subscriber.subscriberId, {
        fullName: profileName.trim(),
        mobileNumber: profileMobile.trim(),
        status: subscriber.status,
      });
      await refreshSubscriber();
      setBanner('Subscriber profile updated in MySQL.');
      setProfileModalOpen(false);
    } catch (err) {
      setError(extractApiError(err, 'Could not update subscriber profile.'));
    } finally {
      setSavingProfile(false);
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-10">
      {error && (
        <div className="p-4 rounded-xl bg-red-50 border border-red-200 text-sm text-red-700">
          {error}
        </div>
      )}
      {banner && (
        <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-200 text-sm text-emerald-700">
          {banner}
        </div>
      )}

      {/* Subscriber Overview Header */}
      <section className="rounded-3xl bg-gradient-to-br from-indigo-600 via-indigo-700 to-slate-900 text-white p-6 sm:p-8 shadow-xl shadow-indigo-950/10">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div>
            <p className="text-xs font-bold uppercase tracking-wider text-indigo-200">
              Subscriber Portal · Account #{subscriber.subscriberId}
            </p>
            <h1 className="mt-1 text-2xl sm:text-3xl font-extrabold text-white">
              Welcome back, {subscriber.fullName}
            </h1>
            <p className="mt-2 text-sm text-indigo-100 flex flex-wrap items-center gap-2">
              <span>
                Mobile:{' '}
                <span className="font-mono-tabular font-bold text-white">
                  {subscriber.mobileNumber}
                </span>
              </span>
              <span className="text-indigo-300">•</span>
              <span>{subscriber.email}</span>
              <button
                type="button"
                onClick={openProfileEdit}
                className="inline-flex items-center gap-1 ml-1 px-2.5 py-0.5 rounded-full bg-white/15 hover:bg-white/25 text-xs font-semibold text-white transition-colors"
              >
                <Pencil className="w-3 h-3" />
                Edit Profile
              </button>
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <Link
              to="/history"
              className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-semibold text-white bg-white/15 border border-white/20 rounded-xl hover:bg-white/25 transition-colors whitespace-nowrap"
            >
              <History className="w-4 h-4" />
              Recharge History
            </Link>
            <Link
              to="/recharge"
              className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-bold text-slate-900 bg-orange-400 hover:bg-orange-300 rounded-xl shadow-sm transition-colors whitespace-nowrap"
            >
              <Zap className="w-4 h-4" />
              Quick Recharge
            </Link>
          </div>
        </div>

        {/* Current Recharge Status Strip */}
        <div className="mt-8 pt-6 border-t border-white/15 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          <div>
            <p className="text-xs text-indigo-200">Active Plan Status</p>
            <p className="mt-1 text-lg font-bold text-white">
              {activeRecharge ? (
                <span>
                  {activeRecharge.rechargeStatus} · {activeRecharge.planName}
                </span>
              ) : (
                'No Active Plan'
              )}
            </p>
          </div>
          <div>
            <p className="text-xs text-indigo-200">Plan Validity Expiry</p>
            <div className="mt-1 flex items-center gap-2">
              <CalendarClock className="w-4 h-4 text-orange-300" />
              <p className="text-lg font-bold text-white font-mono-tabular">
                {activeRecharge ? activeRecharge.expiryDate : '—'}
              </p>
              {daysRemaining !== null && activeRecharge?.rechargeStatus === 'ACTIVE' && (
                <span className="px-2 py-0.5 text-[11px] font-mono-tabular font-bold rounded-full bg-emerald-400/20 text-emerald-200 border border-emerald-300/30">
                  {daysRemaining}d left
                </span>
              )}
            </div>
          </div>
          <div>
            <p className="text-xs text-indigo-200">Recharges Completed</p>
            <p className="mt-1 text-lg font-bold text-white font-mono-tabular">
              {history.length}
            </p>
          </div>
          <div>
            <p className="text-xs text-indigo-200">Total Spend</p>
            <p className="mt-1 text-lg font-bold text-orange-300 font-mono-tabular">
              ₹{totalSpent.toFixed(2)}
            </p>
          </div>
        </div>
      </section>

      {/* Recommended Recharge Plans */}
      <section>
        <div className="flex items-center justify-between gap-4 mb-5">
          <div>
            <h2 className="text-xl font-bold text-slate-900">Recommended Recharge Plans</h2>
            <p className="text-sm text-slate-600">Select any plan from MySQL to proceed directly to recharge.</p>
          </div>
          <Link
            to="/plans"
            className="inline-flex items-center gap-1 text-sm font-bold text-indigo-600 hover:underline whitespace-nowrap"
          >
            All plans <ArrowRight className="w-4 h-4" />
          </Link>
        </div>

        {loading ? (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {[1, 2, 3].map((i) => (
              <div key={i} className="h-64 rounded-2xl bg-white border border-slate-200 animate-pulse" />
            ))}
          </div>
        ) : plans.length === 0 ? (
          <div className="p-8 rounded-2xl bg-white border border-slate-200 text-center">
            <p className="text-sm font-bold text-slate-900">No plans available yet</p>
            <p className="mt-1 text-sm text-slate-600">
              Plans added by the administrator or via MySQL Workbench will appear here automatically.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {plans.slice(0, 3).map((plan, idx) => (
              <PlanCard
                key={plan.planId}
                plan={plan}
                featured={idx === 1}
                onSelect={(p) => navigate(`/recharge?planId=${p.planId}`)}
              />
            ))}
          </div>
        )}
      </section>

      {/* Recent Recharge History */}
      <section className="bg-white border border-slate-200 rounded-2xl overflow-hidden shadow-sm">
        <div className="px-6 py-5 border-b border-slate-200 flex items-center justify-between gap-4">
          <div>
            <h2 className="text-lg font-bold text-slate-900">Recent Recharge History</h2>
            <p className="text-xs text-slate-500">Latest records from the MySQL recharges table</p>
          </div>
          <Link to="/history" className="text-sm font-bold text-indigo-600 hover:underline whitespace-nowrap">
            View Full History
          </Link>
        </div>

        {loading ? (
          <div className="p-6 space-y-3">
            {[1, 2, 3].map((i) => (
              <div key={i} className="h-10 bg-slate-100 rounded animate-pulse" />
            ))}
          </div>
        ) : history.length === 0 ? (
          <div className="p-10 text-center">
            <p className="text-sm font-semibold text-slate-900">No recharge transactions yet</p>
            <p className="mt-1 text-sm text-slate-500">
              Complete a recharge to view your receipt and expiry tracking here.
            </p>
            <Link
              to="/recharge"
              className="mt-4 inline-flex px-4 py-2 text-sm font-semibold text-white bg-indigo-600 rounded-xl hover:bg-indigo-700"
            >
              Recharge Now
            </Link>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-50 text-xs font-bold text-slate-500 border-b border-slate-200">
                <tr>
                  <th className="px-6 py-3">Recharge ID</th>
                  <th className="px-6 py-3">Mobile Number</th>
                  <th className="px-6 py-3">Plan</th>
                  <th className="px-6 py-3 text-right">Amount</th>
                  <th className="px-6 py-3">Expiry Date</th>
                  <th className="px-6 py-3">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {history.slice(0, 5).map((tx) => (
                  <tr key={tx.rechargeId} className="hover:bg-slate-50 transition-colors">
                    <td className="px-6 py-3.5 font-mono-tabular text-slate-500">#{tx.rechargeId}</td>
                    <td className="px-6 py-3.5 font-mono-tabular font-semibold text-slate-900">{tx.mobileNumber}</td>
                    <td className="px-6 py-3.5 font-semibold text-slate-800">{tx.planName}</td>
                    <td className="px-6 py-3.5 text-right font-mono-tabular font-bold text-slate-900">
                      ₹{Number(tx.rechargeAmount).toFixed(2)}
                    </td>
                    <td className="px-6 py-3.5 font-mono-tabular text-slate-600">{tx.expiryDate}</td>
                    <td className="px-6 py-3.5">
                      <span
                        className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold ${
                          tx.rechargeStatus === 'ACTIVE'
                            ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                            : 'bg-slate-100 text-slate-600'
                        }`}
                      >
                        {tx.rechargeStatus}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* Edit Subscriber Profile Modal */}
      {profileModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/40 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white border border-slate-200 rounded-2xl max-w-md w-full p-6 shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-200 pb-3">
              <h2 className="text-lg font-bold text-slate-900">Edit My Profile</h2>
              <button
                type="button"
                onClick={() => setProfileModalOpen(false)}
                className="p-1 rounded-lg text-slate-400 hover:bg-slate-100 hover:text-slate-900"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleSaveProfile} className="mt-4 space-y-4 text-sm">
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Full Name</label>
                <input
                  type="text"
                  required
                  value={profileName}
                  onChange={(e) => setProfileName(e.target.value)}
                  className="w-full px-3.5 py-2 bg-white text-slate-900 border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500"
                />
              </div>
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Registered Mobile Number</label>
                <input
                  type="tel"
                  required
                  maxLength={10}
                  value={profileMobile}
                  onChange={(e) => setProfileMobile(e.target.value.replace(/\D/g, ''))}
                  className="w-full px-3.5 py-2 bg-white text-slate-900 border border-slate-300 rounded-xl font-mono-tabular focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500"
                />
              </div>
              <div className="flex justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setProfileModalOpen(false)}
                  className="px-4 py-2 text-slate-700 border border-slate-300 rounded-xl hover:bg-slate-50 font-semibold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={savingProfile}
                  className="px-5 py-2 font-semibold text-white bg-indigo-600 rounded-xl hover:bg-indigo-700 disabled:opacity-60"
                >
                  {savingProfile ? 'Saving...' : 'Save Changes'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
