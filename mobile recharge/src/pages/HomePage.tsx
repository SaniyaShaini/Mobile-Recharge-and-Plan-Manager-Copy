import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  CheckCircle2,
  Database,
  ShieldCheck,
  Smartphone,
  Sparkles,
  Zap,
} from 'lucide-react';
import PlanCard from '../components/PlanCard';
import { useAuth } from '../context/AuthContext';
import { extractApiError } from '../services/apiClient';
import { planService } from '../services/planService';
import { Plan } from '../types';

export default function HomePage() {
  const [plans, setPlans] = useState<Plan[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [quickMobile, setQuickMobile] = useState('');
  const [selectedQuickPlanId, setSelectedQuickPlanId] = useState<number | null>(null);
  const { isAuthenticated, role } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        setLoading(true);
        const allPlans = await planService.getAll();
        if (active) {
          setPlans(allPlans);
          if (allPlans.length > 0) {
            setSelectedQuickPlanId(allPlans[0].planId);
          }
        }
      } catch (err) {
        if (active) setError(extractApiError(err, 'Unable to load plans from MySQL.'));
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, []);

  const quickPlans = plans.slice(0, 4);
  const selectedQuickPlan =
    quickPlans.find((p) => p.planId === selectedQuickPlanId) || quickPlans[0] || null;

  const handleSelectPlan = (plan: Plan) => {
    const mobileQuery = quickMobile.length === 10 ? `&mobile=${quickMobile}` : '';
    navigate(`/recharge?planId=${plan.planId}${mobileQuery}`);
  };

  const handleQuickRechargeSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = quickMobile.replace(/\D/g, '').slice(0, 10);
    if (selectedQuickPlan && cleaned.length === 10) {
      navigate(`/recharge?planId=${selectedQuickPlan.planId}&mobile=${cleaned}`);
    } else if (cleaned.length === 10) {
      navigate(`/plans?mobile=${cleaned}`);
    } else if (selectedQuickPlan) {
      navigate(`/recharge?planId=${selectedQuickPlan.planId}`);
    } else {
      navigate('/plans');
    }
  };

  return (
    <div className="bg-slate-50 text-slate-900">
      {/* Warm Daylight Hero Section */}
      <section className="hero-warm-bg border-b border-slate-200/80">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 lg:py-20">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">
            <div className="lg:col-span-6 flex flex-col justify-center">
              <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-indigo-50 border border-indigo-200 text-xs font-bold text-indigo-700 w-fit mb-5">
                <Sparkles className="w-3.5 h-3.5 text-orange-500" />
                Smart Prepaid Recharge &amp; Plan Manager
              </div>
              <h1
                className="font-extrabold tracking-tight text-slate-900 leading-[1.08]"
                style={{ fontSize: 'clamp(2.25rem, 4vw, 3.5rem)', textWrap: 'balance' }}
              >
                Mobile recharges made{' '}
                <span className="text-indigo-600">simple, fast,</span> and transparent.
              </h1>
              <p className="mt-5 text-base sm:text-lg text-slate-600 leading-relaxed max-w-xl">
                Compare 5G data packs side-by-side, see exact daily costs before you pay, complete
                instant simulated recharges, and track every receipt in MySQL 8.0.
              </p>

              <div className="mt-7 flex flex-wrap items-center gap-3.5">
                <Link
                  to="/plans"
                  className="inline-flex items-center gap-2 px-6 py-3 text-sm font-semibold text-white bg-indigo-600 rounded-xl hover:bg-indigo-700 shadow-sm shadow-indigo-600/20 transition-colors whitespace-nowrap"
                >
                  Browse &amp; Compare Plans
                  <ArrowRight className="w-4 h-4" />
                </Link>
                {!isAuthenticated ? (
                  <Link
                    to="/register"
                    className="inline-flex items-center px-5 py-3 text-sm font-semibold text-slate-700 bg-white border border-slate-300 rounded-xl hover:bg-slate-50 transition-colors whitespace-nowrap"
                  >
                    Create Subscriber Account
                  </Link>
                ) : (
                  <Link
                    to={role === 'ADMIN' ? '/admin/dashboard' : '/dashboard'}
                    className="inline-flex items-center px-5 py-3 text-sm font-semibold text-indigo-700 bg-indigo-50 border border-indigo-200 rounded-xl hover:bg-indigo-100 transition-colors whitespace-nowrap"
                  >
                    Open {role === 'ADMIN' ? 'Admin Console' : 'My Dashboard'}
                  </Link>
                )}
              </div>

              <div className="mt-8 flex flex-wrap items-center gap-x-6 gap-y-2 text-xs font-semibold text-slate-600">
                <span className="inline-flex items-center gap-1.5">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                  Zero Convenience Fee
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                  Instant Validity Tracking
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                  MySQL 8.0 Verified
                </span>
              </div>
            </div>

            {/* Interactive Quick Recharge Widget */}
            <div className="lg:col-span-6">
              <div className="card-elevated rounded-3xl p-6 sm:p-8">
                <div className="flex items-center justify-between gap-4 pb-5 border-b border-slate-100">
                  <div className="flex items-center gap-3">
                    <span className="w-10 h-10 rounded-xl bg-orange-50 border border-orange-200 text-orange-600 flex items-center justify-center">
                      <Zap className="w-5 h-5" />
                    </span>
                    <div>
                      <h2 className="text-lg font-bold text-slate-900">Instant Quick Recharge</h2>
                      <p className="text-xs text-slate-500">Pick a number and jump straight to checkout</p>
                    </div>
                  </div>
                  <span className="px-2.5 py-1 rounded-full bg-emerald-50 border border-emerald-200 text-[11px] font-bold text-emerald-700">
                    Live Catalog
                  </span>
                </div>

                <form onSubmit={handleQuickRechargeSubmit} className="mt-6 space-y-5">
                  <div>
                    <label htmlFor="heroMobile" className="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-2">
                      1. Enter Prepaid Mobile Number
                    </label>
                    <div className="flex items-center rounded-xl border border-slate-300 bg-slate-50/70 focus-within:bg-white focus-within:border-indigo-500 focus-within:ring-2 focus-within:ring-indigo-500/15 transition-all px-3.5">
                      <span className="text-sm font-mono-tabular font-bold text-slate-500 pr-3 border-r border-slate-200">
                        +91
                      </span>
                      <input
                        id="heroMobile"
                        type="tel"
                        maxLength={10}
                        value={quickMobile}
                        onChange={(e) => setQuickMobile(e.target.value.replace(/\D/g, ''))}
                        placeholder="9876543210"
                        className="w-full py-3 pl-3 text-base font-mono-tabular font-semibold bg-transparent text-slate-900 placeholder:text-slate-400 focus:outline-none"
                      />
                    </div>
                  </div>

                  <div>
                    <div className="flex items-center justify-between mb-2">
                      <span className="text-xs font-bold uppercase tracking-wider text-slate-500">
                        2. Popular Plans
                      </span>
                      <Link to="/plans" className="text-xs font-semibold text-indigo-600 hover:underline">
                        View all {plans.length} plans
                      </Link>
                    </div>

                    {loading ? (
                      <div className="grid grid-cols-2 gap-2.5">
                        {[1, 2, 3, 4].map((i) => (
                          <div key={i} className="h-16 rounded-xl bg-slate-100 animate-pulse" />
                        ))}
                      </div>
                    ) : quickPlans.length === 0 ? (
                      <p className="text-xs text-slate-500 py-3">
                        No active plans yet. Add plans in the Admin Console.
                      </p>
                    ) : (
                      <div className="grid grid-cols-2 gap-2.5">
                        {quickPlans.map((p) => {
                          const selected = selectedQuickPlan?.planId === p.planId;
                          return (
                            <button
                              key={p.planId}
                              type="button"
                              onClick={() => setSelectedQuickPlanId(p.planId)}
                              className={`p-3 rounded-xl border text-left transition-all ${
                                selected
                                  ? 'border-indigo-600 bg-indigo-50/70 ring-2 ring-indigo-600/15'
                                  : 'border-slate-200 bg-white hover:border-slate-300 hover:bg-slate-50'
                              }`}
                            >
                              <div className="flex items-baseline justify-between gap-2">
                                <span className="text-lg font-extrabold font-mono-tabular text-slate-900">
                                  ₹{Number(p.price).toFixed(0)}
                                </span>
                                <span className="text-[11px] font-mono-tabular font-semibold text-slate-500">
                                  {p.validityDays}d
                                </span>
                              </div>
                              <p className="mt-0.5 text-xs font-semibold text-slate-700 truncate">
                                {p.dataLimit}
                              </p>
                            </button>
                          );
                        })}
                      </div>
                    )}
                  </div>

                  {selectedQuickPlan && (
                    <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 flex items-center justify-between gap-3 text-xs">
                      <div className="min-w-0">
                        <p className="font-bold text-slate-900 truncate">{selectedQuickPlan.planName}</p>
                        <p className="text-slate-600 truncate">
                          {selectedQuickPlan.callingBenefits} · {selectedQuickPlan.smsBenefits}
                        </p>
                      </div>
                      <span className="font-mono-tabular font-bold text-emerald-700 bg-emerald-50 border border-emerald-200 px-2 py-1 rounded-lg shrink-0">
                        ₹{(selectedQuickPlan.price / selectedQuickPlan.validityDays).toFixed(1)}/day
                      </span>
                    </div>
                  )}

                  <button
                    type="submit"
                    className="w-full py-3.5 px-5 inline-flex items-center justify-center gap-2 text-sm font-bold text-white bg-gradient-to-r from-indigo-600 to-indigo-700 rounded-xl hover:from-indigo-700 hover:to-indigo-800 shadow-md shadow-indigo-600/20 transition-all"
                  >
                    <Smartphone className="w-4 h-4" />
                    {selectedQuickPlan
                      ? `Continue with ₹${Number(selectedQuickPlan.price).toFixed(0)} Plan`
                      : 'Explore Recharge Plans'}
                  </button>
                </form>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* How It Works / Trust Strip */}
      <section className="bg-white border-b border-slate-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="flex items-start gap-3.5">
            <div className="p-2.5 rounded-xl bg-indigo-50 border border-indigo-100 text-indigo-600 shrink-0">
              <Database className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-slate-900">Mandatory MySQL 8.0 Storage</h3>
              <p className="mt-0.5 text-xs text-slate-600 leading-relaxed">
                Every subscriber, plan tariff, and recharge transaction is persisted in InnoDB tables.
              </p>
            </div>
          </div>
          <div className="flex items-start gap-3.5">
            <div className="p-2.5 rounded-xl bg-orange-50 border border-orange-100 text-orange-600 shrink-0">
              <Zap className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-slate-900">Atomic Recharge Transactions</h3>
              <p className="mt-0.5 text-xs text-slate-600 leading-relaxed">
                Safely completes prior active plans and calculates exact validity expiry dates.
              </p>
            </div>
          </div>
          <div className="flex items-start gap-3.5">
            <div className="p-2.5 rounded-xl bg-emerald-50 border border-emerald-100 text-emerald-600 shrink-0">
              <ShieldCheck className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-slate-900">Full Admin Plan Control</h3>
              <p className="mt-0.5 text-xs text-slate-600 leading-relaxed">
                Create, edit, or deactivate plans and audit live revenue analytics anytime.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Featured Recharge Plans */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
          <div>
            <h2 className="text-2xl sm:text-3xl font-bold text-slate-900 tracking-tight">
              Featured Recharge Plans
            </h2>
            <p className="mt-1.5 text-sm sm:text-base text-slate-600">
              Popular prepaid packs loaded live from the MySQL <span className="font-mono-tabular text-slate-800 font-semibold">plans</span> table.
            </p>
          </div>
          <Link
            to="/plans"
            className="inline-flex items-center gap-1.5 text-sm font-bold text-indigo-600 hover:text-indigo-700 whitespace-nowrap"
          >
            Compare all {plans.length} plans
            <ArrowRight className="w-4 h-4" />
          </Link>
        </div>

        {loading && (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {[1, 2, 3].map((i) => (
              <div key={i} className="h-72 rounded-2xl bg-white border border-slate-200 animate-pulse p-6" />
            ))}
          </div>
        )}

        {!loading && error && (
          <div className="p-4 rounded-xl bg-red-50 border border-red-200 text-sm text-red-700">
            {error}
          </div>
        )}

        {!loading && !error && plans.length === 0 && (
          <div className="p-10 rounded-2xl bg-white border border-slate-200 text-center">
            <Database className="w-8 h-8 text-indigo-600 mx-auto mb-3" />
            <p className="text-base font-bold text-slate-900">No recharge plans added yet</p>
            <p className="mt-1.5 text-sm text-slate-600 max-w-md mx-auto">
              Add plans via the Admin Console or directly in MySQL Workbench to display them here.
            </p>
            <div className="mt-5 flex justify-center">
              <Link
                to="/admin/login"
                className="px-4 py-2 text-sm font-semibold text-white bg-indigo-600 rounded-xl hover:bg-indigo-700"
              >
                Open Admin Console
              </Link>
            </div>
          </div>
        )}

        {!loading && !error && plans.length > 0 && (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {plans.slice(0, 3).map((plan, idx) => (
              <PlanCard key={plan.planId} plan={plan} featured={idx === 1} onSelect={handleSelectPlan} />
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
