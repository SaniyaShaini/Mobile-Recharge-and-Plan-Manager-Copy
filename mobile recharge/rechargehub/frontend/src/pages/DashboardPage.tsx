import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowRight, History, Zap } from 'lucide-react';
import PlanCard from '../components/PlanCard';
import { useAuth } from '../context/AuthContext';
import { extractApiError } from '../services/apiClient';
import { planService } from '../services/planService';
import { rechargeService } from '../services/rechargeService';
import { Plan, Recharge } from '../types';

export default function DashboardPage() {
  const { subscriber } = useAuth();
  const navigate = useNavigate();

  const [plans, setPlans] = useState<Plan[]>([]);
  const [history, setHistory] = useState<Recharge[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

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

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-10">
      {/* Subscriber Overview Header */}
      <section className="bg-slate-900 border border-slate-800 rounded-xl p-6 sm:p-8">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div>
            <p className="text-xs font-medium text-slate-400">
              Subscriber Dashboard · Account #{subscriber.subscriberId}
            </p>
            <h1 className="mt-1 text-2xl sm:text-3xl font-bold text-white">
              Welcome, {subscriber.fullName}
            </h1>
            <p className="mt-1.5 text-sm text-slate-400">
              Registered Mobile:{' '}
              <span className="font-mono-tabular font-semibold text-slate-100">
                {subscriber.mobileNumber}
              </span>
              <span className="mx-2 text-slate-700">|</span>
              <span>{subscriber.email}</span>
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <Link
              to="/history"
              className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-medium text-slate-200 border border-slate-700 rounded-lg hover:bg-slate-800 transition-colors whitespace-nowrap"
            >
              <History className="w-4 h-4" />
              Recharge History
            </Link>
            <Link
              to="/recharge"
              className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold text-white bg-blue-600 rounded-lg hover:bg-blue-500 transition-colors whitespace-nowrap"
            >
              <Zap className="w-4 h-4" />
              Quick Recharge
            </Link>
          </div>
        </div>

        {/* Current Recharge Status Strip */}
        <div className="mt-8 pt-6 border-t border-slate-800 grid grid-cols-1 sm:grid-cols-3 gap-6">
          <div>
            <p className="text-xs text-slate-400">Current Recharge Status</p>
            <p className="mt-1 text-lg font-bold text-slate-100">
              {activeRecharge ? (
                <span className={activeRecharge.rechargeStatus === 'ACTIVE' ? 'text-emerald-400' : 'text-slate-200'}>
                  {activeRecharge.rechargeStatus} · {activeRecharge.planName}
                </span>
              ) : (
                'No Active Plan'
              )}
            </p>
          </div>
          <div>
            <p className="text-xs text-slate-400">Plan Validity Expiry</p>
            <p className="mt-1 text-lg font-bold text-slate-100 font-mono-tabular">
              {activeRecharge ? activeRecharge.expiryDate : '—'}
            </p>
          </div>
          <div>
            <p className="text-xs text-slate-400">Total Recharges Completed</p>
            <p className="mt-1 text-lg font-bold text-slate-100 font-mono-tabular">
              {history.length}
            </p>
          </div>
        </div>
      </section>

      {error && (
        <div className="p-4 rounded-lg bg-red-950/60 border border-red-800 text-sm text-red-300">
          {error}
        </div>
      )}

      {/* Available Recharge Plans */}
      <section>
        <div className="flex items-center justify-between gap-4 mb-5">
          <div>
            <h2 className="text-xl font-bold text-white">Available Recharge Plans</h2>
            <p className="text-sm text-slate-400">Select any plan from the database to proceed directly to recharge.</p>
          </div>
          <Link
            to="/plans"
            className="inline-flex items-center gap-1 text-sm font-semibold text-blue-400 hover:underline whitespace-nowrap"
          >
            All plans <ArrowRight className="w-4 h-4" />
          </Link>
        </div>

        {loading ? (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {[1, 2, 3].map((i) => (
              <div key={i} className="h-64 rounded-xl bg-slate-900 border border-slate-800 animate-pulse" />
            ))}
          </div>
        ) : plans.length === 0 ? (
          <div className="p-8 rounded-xl bg-slate-900 border border-slate-800 text-center">
            <p className="text-sm font-semibold text-slate-200">No plans available yet</p>
            <p className="mt-1 text-sm text-slate-400">
              Plans added by the administrator or via MySQL Workbench will appear here automatically.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {plans.slice(0, 3).map((plan) => (
              <PlanCard
                key={plan.planId}
                plan={plan}
                onSelect={(p) => navigate(`/recharge?planId=${p.planId}`)}
              />
            ))}
          </div>
        )}
      </section>

      {/* Recent Recharge History */}
      <section className="bg-slate-900 border border-slate-800 rounded-xl overflow-hidden">
        <div className="px-6 py-5 border-b border-slate-800 flex items-center justify-between gap-4">
          <div>
            <h2 className="text-lg font-bold text-white">Recent Recharge History</h2>
            <p className="text-xs text-slate-400">Latest records from the recharges table</p>
          </div>
          <Link to="/history" className="text-sm font-semibold text-blue-400 hover:underline whitespace-nowrap">
            View Full History
          </Link>
        </div>

        {loading ? (
          <div className="p-6 space-y-3">
            {[1, 2, 3].map((i) => (
              <div key={i} className="h-10 bg-slate-800 rounded animate-pulse" />
            ))}
          </div>
        ) : history.length === 0 ? (
          <div className="p-10 text-center">
            <p className="text-sm font-medium text-slate-100">No recharge transactions yet</p>
            <p className="mt-1 text-sm text-slate-400">
              Complete a recharge once plans are added to view your receipt and expiry tracking here.
            </p>
            <Link
              to="/recharge"
              className="mt-4 inline-flex px-4 py-2 text-sm font-semibold text-white bg-blue-600 rounded-lg hover:bg-blue-500"
            >
              Recharge Now
            </Link>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-950/60 text-xs font-semibold text-slate-400 border-b border-slate-800">
                <tr>
                  <th className="px-6 py-3">Recharge ID</th>
                  <th className="px-6 py-3">Mobile Number</th>
                  <th className="px-6 py-3">Plan</th>
                  <th className="px-6 py-3 text-right">Amount</th>
                  <th className="px-6 py-3">Expiry Date</th>
                  <th className="px-6 py-3">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800">
                {history.slice(0, 5).map((tx) => (
                  <tr key={tx.rechargeId} className="hover:bg-slate-800/50 transition-colors">
                    <td className="px-6 py-3.5 font-mono-tabular text-slate-300">#{tx.rechargeId}</td>
                    <td className="px-6 py-3.5 font-mono-tabular text-slate-100">{tx.mobileNumber}</td>
                    <td className="px-6 py-3.5 font-medium text-slate-100">{tx.planName}</td>
                    <td className="px-6 py-3.5 text-right font-mono-tabular font-semibold text-slate-100">
                      ₹{Number(tx.rechargeAmount).toFixed(2)}
                    </td>
                    <td className="px-6 py-3.5 font-mono-tabular text-slate-400">{tx.expiryDate}</td>
                    <td className="px-6 py-3.5">
                      <span
                        className={`text-xs font-semibold ${
                          tx.rechargeStatus === 'ACTIVE' ? 'text-emerald-400' : 'text-slate-400'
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
    </div>
  );
}
