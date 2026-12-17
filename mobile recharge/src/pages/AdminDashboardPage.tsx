import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  Activity,
  CreditCard,
  Database,
  LayoutDashboard,
  Package,
  Pencil,
  Plus,
  RefreshCw,
  Search,
  Trash2,
  Users,
  X,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { extractApiError } from '../services/apiClient';
import { dashboardService } from '../services/dashboardService';
import { planService, PlanPayload } from '../services/planService';
import { subscriberService } from '../services/subscriberService';
import { DashboardStats, HealthStatus, Plan, Recharge, Subscriber, SubscriberStatus } from '../types';

type AdminTab = 'overview' | 'subscribers' | 'plans' | 'recharges';

const EMPTY_PLAN: PlanPayload = {
  planName: '',
  price: 199,
  validityDays: 28,
  dataLimit: '1.5 GB/Day',
  callingBenefits: 'Unlimited Voice Calls',
  smsBenefits: '100 SMS/Day',
  category: 'Popular Plans',
  description: '',
  status: 'ACTIVE',
};

export default function AdminDashboardPage() {
  const { adminEmail } = useAuth();
  const [activeTab, setActiveTab] = useState<AdminTab>('overview');

  const [health, setHealth] = useState<HealthStatus | null>(null);
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [subscribers, setSubscribers] = useState<Subscriber[]>([]);
  const [plans, setPlans] = useState<Plan[]>([]);
  const [recharges, setRecharges] = useState<Recharge[]>([]);

  const [subSearch, setSubSearch] = useState('');
  const [rechargeSearch, setRechargeSearch] = useState('');

  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState('');
  const [banner, setBanner] = useState('');

  const [editingPlan, setEditingPlan] = useState<Plan | null>(null);
  const [planModalOpen, setPlanModalOpen] = useState(false);
  const [planForm, setPlanForm] = useState<PlanPayload>(EMPTY_PLAN);
  const [savingPlan, setSavingPlan] = useState(false);

  const [editingSubscriber, setEditingSubscriber] = useState<Subscriber | null>(null);
  const [subForm, setSubForm] = useState<{ fullName: string; mobileNumber: string; status: SubscriberStatus }>({
    fullName: '',
    mobileNumber: '',
    status: 'ACTIVE',
  });
  const [savingSub, setSavingSub] = useState(false);

  const [selectedRecharge, setSelectedRecharge] = useState<Recharge | null>(null);

  const initialLoadedRef = useRef(false);

  const loadAll = useCallback(async (manual = false) => {
    try {
      if (manual) setRefreshing(true);
      else setLoading(true);
      setError('');
      const [healthRes, statsRes, subsRes, plansRes, rechargesRes] = await Promise.all([
        dashboardService.getHealth(),
        dashboardService.getStats(),
        dashboardService.getAdminSubscribers(subSearch),
        planService.getAll('ALL', true),
        dashboardService.getAdminRecharges(rechargeSearch),
      ]);
      setHealth(healthRes);
      setStats(statsRes);
      setSubscribers(subsRes);
      setPlans(plansRes);
      setRecharges(rechargesRes);
      initialLoadedRef.current = true;
    } catch (err) {
      setError(extractApiError(err, 'Failed to load administrator dashboard data.'));
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [subSearch, rechargeSearch]);

  useEffect(() => {
    loadAll(false);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (!initialLoadedRef.current) return;
    const timer = setTimeout(async () => {
      try {
        const res = await dashboardService.getAdminSubscribers(subSearch);
        setSubscribers(res);
      } catch (err) {
        setError(extractApiError(err, 'Failed to search subscribers.'));
      }
    }, 300);
    return () => clearTimeout(timer);
  }, [subSearch]);

  useEffect(() => {
    if (!initialLoadedRef.current) return;
    const timer = setTimeout(async () => {
      try {
        const res = await dashboardService.getAdminRecharges(rechargeSearch);
        setRecharges(res);
      } catch (err) {
        setError(extractApiError(err, 'Failed to search recharges.'));
      }
    }, 300);
    return () => clearTimeout(timer);
  }, [rechargeSearch]);

  const openAddPlan = () => {
    setEditingPlan(null);
    setPlanForm(EMPTY_PLAN);
    setPlanModalOpen(true);
  };

  const openEditPlan = (plan: Plan) => {
    setEditingPlan(plan);
    setPlanForm({
      planName: plan.planName,
      price: plan.price,
      validityDays: plan.validityDays,
      dataLimit: plan.dataLimit,
      callingBenefits: plan.callingBenefits,
      smsBenefits: plan.smsBenefits,
      category: plan.category,
      description: plan.description,
      status: plan.status,
    });
    setPlanModalOpen(true);
  };

  const handleSavePlan = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setBanner('');
    try {
      setSavingPlan(true);
      if (editingPlan) {
        await planService.update(editingPlan.planId, planForm);
        setBanner(`Plan "${planForm.planName}" updated in MySQL plans table.`);
      } else {
        await planService.create(planForm);
        setBanner(`Plan "${planForm.planName}" inserted into MySQL plans table.`);
      }
      setPlanModalOpen(false);
      await loadAll(true);
    } catch (err) {
      setError(extractApiError(err, 'Could not save recharge plan.'));
    } finally {
      setSavingPlan(false);
    }
  };

  const handleDeletePlan = async (plan: Plan) => {
    setError('');
    setBanner('');
    try {
      await planService.remove(plan.planId);
      setBanner(`Plan "${plan.planName}" deleted.`);
      await loadAll(true);
    } catch (err) {
      setError(extractApiError(err, 'Failed to delete plan.'));
    }
  };

  const openEditSubscriber = (sub: Subscriber) => {
    setEditingSubscriber(sub);
    setSubForm({
      fullName: sub.fullName,
      mobileNumber: sub.mobileNumber,
      status: sub.status,
    });
  };

  const handleSaveSubscriber = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingSubscriber) return;
    setError('');
    setBanner('');
    try {
      setSavingSub(true);
      await subscriberService.update(editingSubscriber.subscriberId, subForm);
      setBanner(`Subscriber #${editingSubscriber.subscriberId} updated in MySQL.`);
      setEditingSubscriber(null);
      await loadAll(true);
    } catch (err) {
      setError(extractApiError(err, 'Failed to update subscriber.'));
    } finally {
      setSavingSub(false);
    }
  };

  const handleDeleteSubscriber = async (sub: Subscriber) => {
    setError('');
    setBanner('');
    try {
      await subscriberService.remove(sub.subscriberId);
      setBanner(`Subscriber "${sub.fullName}" removed from MySQL.`);
      await loadAll(true);
    } catch (err) {
      setError(extractApiError(err, 'Failed to delete subscriber.'));
    }
  };

  const navItems: Array<{ id: AdminTab; label: string; icon: React.ReactNode }> = [
    { id: 'overview', label: 'Overview', icon: <LayoutDashboard className="w-4 h-4" /> },
    { id: 'subscribers', label: 'Subscribers Table', icon: <Users className="w-4 h-4" /> },
    { id: 'plans', label: 'Plans Table', icon: <Package className="w-4 h-4" /> },
    { id: 'recharges', label: 'Recharges Table', icon: <CreditCard className="w-4 h-4" /> },
  ];

  const maxCategoryRevenue = Math.max(
    1,
    ...(stats?.categoryBreakdown?.map((c) => c.revenue) ?? [1])
  );

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <div className="flex flex-col lg:flex-row gap-8">
        {/* Sidebar Navigation */}
        <aside className="lg:w-64 shrink-0 space-y-4">
          <div className="bg-white border border-slate-200 rounded-2xl p-4 shadow-sm">
            <div className="px-3 pb-4 mb-3 border-b border-slate-200">
              <p className="text-xs font-bold uppercase tracking-wider text-indigo-600">Admin Console</p>
              <p className="mt-0.5 text-sm font-bold text-slate-900 truncate">{adminEmail}</p>
            </div>
            <nav className="space-y-1">
              {navItems.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setActiveTab(item.id)}
                  className={`w-full flex items-center gap-3 px-3 py-2.5 text-sm font-semibold rounded-xl transition-colors whitespace-nowrap ${
                    activeTab === item.id
                      ? 'bg-indigo-600 text-white shadow-sm'
                      : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                  }`}
                >
                  {item.icon}
                  {item.label}
                </button>
              ))}
            </nav>
          </div>

          {/* Live MySQL Status Card */}
          <div className="bg-white border border-slate-200 rounded-2xl p-4 text-xs space-y-2 shadow-sm">
            <div className="flex items-center justify-between">
              <span className="inline-flex items-center gap-1.5 font-bold text-slate-800">
                <Database className="w-3.5 h-3.5 text-emerald-600" />
                MySQL Storage
              </span>
              <span className="inline-flex items-center gap-1 text-emerald-700 bg-emerald-50 border border-emerald-200 px-2 py-0.5 rounded-full font-semibold">
                <Activity className="w-3 h-3" />
                {health ? `${health.latencyMs}ms` : '...'}
              </span>
            </div>
            {health && (
              <div className="text-slate-600 space-y-0.5 font-mono-tabular">
                <p>DB: {health.database}</p>
                <p className="truncate">Ver: {health.version}</p>
              </div>
            )}
            <button
              type="button"
              onClick={() => loadAll(true)}
              disabled={refreshing}
              className="w-full mt-2 inline-flex items-center justify-center gap-1.5 py-2 px-3 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 font-semibold transition-colors"
            >
              <RefreshCw className={`w-3 h-3 ${refreshing ? 'animate-spin' : ''}`} />
              Refresh MySQL Data
            </button>
          </div>
        </aside>

        {/* Main Workspace */}
        <div className="flex-1 min-w-0 space-y-6">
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

          {/* KPI Summary Grid */}
          <section className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
            <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-xs">
              <p className="text-xs font-semibold text-slate-500">Total Subscribers</p>
              <p className="mt-1.5 text-2xl font-extrabold text-slate-900 font-mono-tabular">
                {stats ? stats.totalSubscribers : '—'}
              </p>
              {stats?.activeSubscribers !== undefined && (
                <p className="mt-1 text-[11px] font-bold text-emerald-600 font-mono-tabular">
                  {stats.activeSubscribers} ACTIVE
                </p>
              )}
            </div>
            <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-xs">
              <p className="text-xs font-semibold text-slate-500">Recharge Plans</p>
              <p className="mt-1.5 text-2xl font-extrabold text-slate-900 font-mono-tabular">
                {stats ? stats.totalPlans : '—'}
              </p>
              {stats?.activePlans !== undefined && (
                <p className="mt-1 text-[11px] font-bold text-indigo-600 font-mono-tabular">
                  {stats.activePlans} ACTIVE
                </p>
              )}
            </div>
            <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-xs">
              <p className="text-xs font-semibold text-slate-500">Recharge Transactions</p>
              <p className="mt-1.5 text-2xl font-extrabold text-slate-900 font-mono-tabular">
                {stats ? stats.totalRecharges : '—'}
              </p>
              {stats?.activeRecharges !== undefined && (
                <p className="mt-1 text-[11px] font-bold text-emerald-600 font-mono-tabular">
                  {stats.activeRecharges} ACTIVE NOW
                </p>
              )}
            </div>
            <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-xs">
              <p className="text-xs font-semibold text-slate-500">Total Revenue (Simulated)</p>
              <p className="mt-1.5 text-2xl font-extrabold text-indigo-600 font-mono-tabular">
                {stats ? `₹${Number(stats.totalRechargeAmount).toFixed(2)}` : '—'}
              </p>
              <p className="mt-1 text-[11px] text-slate-500">Aggregated in MySQL</p>
            </div>
          </section>

          {/* OVERVIEW TAB */}
          {activeTab === 'overview' && (
            <div className="space-y-6">
              <div className="bg-white border border-slate-200 rounded-2xl p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-xs">
                <div>
                  <h2 className="text-lg font-bold text-slate-900">MySQL Tables: subscribers, plans, recharges</h2>
                  <p className="mt-1 text-sm text-slate-600">
                    Manage tariff plans, subscriber accounts, and recharge audit records stored in MySQL 8.0.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={openAddPlan}
                  className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-semibold text-white bg-indigo-600 rounded-xl hover:bg-indigo-700 whitespace-nowrap shrink-0 shadow-sm"
                >
                  <Plus className="w-4 h-4" />
                  Add Plan
                </button>
              </div>

              {/* Category Revenue Breakdown */}
              {stats?.categoryBreakdown && stats.categoryBreakdown.length > 0 && (
                <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-xs">
                  <h3 className="text-sm font-bold text-slate-900 mb-4">Revenue &amp; Recharges by Plan Category</h3>
                  <div className="space-y-3">
                    {stats.categoryBreakdown.map((item) => {
                      const pct = Math.max(4, Math.round((item.revenue / maxCategoryRevenue) * 100));
                      return (
                        <div key={item.category} className="space-y-1">
                          <div className="flex items-center justify-between text-xs">
                            <span className="font-semibold text-slate-700">{item.category}</span>
                            <span className="font-mono-tabular text-slate-500">
                              {item.count} txns ·{' '}
                              <strong className="text-indigo-600">₹{Number(item.revenue).toFixed(2)}</strong>
                            </span>
                          </div>
                          <div className="h-2.5 rounded-full bg-slate-100 overflow-hidden">
                            <div
                              className="h-full rounded-full bg-gradient-to-r from-indigo-600 to-orange-500 transition-all duration-300"
                              style={{ width: `${item.revenue > 0 ? pct : 3}%` }}
                            />
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Quick 3-Table Cards */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <button
                  type="button"
                  onClick={() => setActiveTab('subscribers')}
                  className="text-left bg-white border border-slate-200 hover:border-indigo-400 hover:shadow-md rounded-2xl p-5 transition-all"
                >
                  <p className="text-xs font-mono-tabular font-bold text-indigo-600">TABLE 1 · subscribers</p>
                  <p className="mt-2 text-xl font-extrabold text-slate-900 font-mono-tabular">
                    {subscribers.length} Records
                  </p>
                  <p className="mt-1 text-xs text-slate-500">View, search, update status, or delete</p>
                </button>

                <button
                  type="button"
                  onClick={() => setActiveTab('plans')}
                  className="text-left bg-white border border-slate-200 hover:border-indigo-400 hover:shadow-md rounded-2xl p-5 transition-all"
                >
                  <p className="text-xs font-mono-tabular font-bold text-indigo-600">TABLE 2 · plans</p>
                  <p className="mt-2 text-xl font-extrabold text-slate-900 font-mono-tabular">
                    {plans.length} Records
                  </p>
                  <p className="mt-1 text-xs text-slate-500">Create, edit, or deactivate recharge plans</p>
                </button>

                <button
                  type="button"
                  onClick={() => setActiveTab('recharges')}
                  className="text-left bg-white border border-slate-200 hover:border-indigo-400 hover:shadow-md rounded-2xl p-5 transition-all"
                >
                  <p className="text-xs font-mono-tabular font-bold text-indigo-600">TABLE 3 · recharges</p>
                  <p className="mt-2 text-xl font-extrabold text-slate-900 font-mono-tabular">
                    {recharges.length} Records
                  </p>
                  <p className="mt-1 text-xs text-slate-500">Audit mobile recharges and payment status</p>
                </button>
              </div>
            </div>
          )}

          {/* SUBSCRIBERS TAB */}
          {activeTab === 'subscribers' && (
            <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden shadow-sm">
              <div className="px-6 py-4 border-b border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <h2 className="text-lg font-bold text-slate-900">Subscribers Table</h2>
                <div className="relative w-full sm:w-72">
                  <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type="text"
                    value={subSearch}
                    onChange={(e) => setSubSearch(e.target.value)}
                    placeholder="Search name, email, mobile..."
                    className="w-full pl-9 pr-3 py-2 text-sm bg-white text-slate-900 placeholder:text-slate-400 border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500"
                  />
                </div>
              </div>

              {loading ? (
                <div className="p-6 space-y-3">
                  {[1, 2, 3].map((i) => (
                    <div key={i} className="h-10 bg-slate-100 rounded animate-pulse" />
                  ))}
                </div>
              ) : subscribers.length === 0 ? (
                <div className="p-10 text-center text-sm text-slate-500">
                  No registered subscribers found in the MySQL subscribers table.
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-sm">
                    <thead className="bg-slate-50 text-xs font-bold text-slate-500 border-b border-slate-200">
                      <tr>
                        <th className="px-4 py-3">ID</th>
                        <th className="px-4 py-3">Full Name</th>
                        <th className="px-4 py-3">Email</th>
                        <th className="px-4 py-3">Mobile</th>
                        <th className="px-4 py-3">Registered</th>
                        <th className="px-4 py-3">Status</th>
                        <th className="px-4 py-3 text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {subscribers.map((sub) => (
                        <tr key={sub.subscriberId} className="hover:bg-slate-50">
                          <td className="px-4 py-3 font-mono-tabular text-slate-500">#{sub.subscriberId}</td>
                          <td className="px-4 py-3 font-semibold text-slate-900">{sub.fullName}</td>
                          <td className="px-4 py-3 text-slate-600">{sub.email}</td>
                          <td className="px-4 py-3 font-mono-tabular text-slate-800">{sub.mobileNumber}</td>
                          <td className="px-4 py-3 font-mono-tabular text-xs text-slate-500">
                            {sub.registrationDate}
                          </td>
                          <td className="px-4 py-3">
                            <span
                              className={`px-2 py-0.5 rounded-full text-[11px] font-bold ${
                                sub.status === 'ACTIVE'
                                  ? 'bg-emerald-50 text-emerald-700'
                                  : sub.status === 'SUSPENDED'
                                    ? 'bg-red-50 text-red-700'
                                    : 'bg-amber-50 text-amber-700'
                              }`}
                            >
                              {sub.status}
                            </span>
                          </td>
                          <td className="px-4 py-3 text-right whitespace-nowrap">
                            <button
                              type="button"
                              onClick={() => openEditSubscriber(sub)}
                              aria-label={`Edit ${sub.fullName}`}
                              className="p-1.5 text-slate-500 hover:text-indigo-600 rounded-md hover:bg-indigo-50 mr-1"
                            >
                              <Pencil className="w-4 h-4" />
                            </button>
                            <button
                              type="button"
                              onClick={() => handleDeleteSubscriber(sub)}
                              aria-label={`Delete ${sub.fullName}`}
                              className="p-1.5 text-slate-500 hover:text-red-600 rounded-md hover:bg-red-50"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          )}

          {/* PLANS TAB */}
          {activeTab === 'plans' && (
            <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden shadow-sm">
              <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between gap-3">
                <h2 className="text-lg font-bold text-slate-900">Plans Table</h2>
                <button
                  type="button"
                  onClick={openAddPlan}
                  className="inline-flex items-center gap-1.5 px-4 py-2 text-sm font-semibold text-white bg-indigo-600 rounded-xl hover:bg-indigo-700 whitespace-nowrap"
                >
                  <Plus className="w-4 h-4" />
                  Add Plan
                </button>
              </div>

              {plans.length === 0 ? (
                <div className="p-10 text-center text-sm text-slate-500">
                  No plans in MySQL yet. Click &quot;Add Plan&quot; to insert your first plan.
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-sm">
                    <thead className="bg-slate-50 text-xs font-bold text-slate-500 border-b border-slate-200">
                      <tr>
                        <th className="px-4 py-3">ID</th>
                        <th className="px-4 py-3">Plan Name</th>
                        <th className="px-4 py-3">Category</th>
                        <th className="px-4 py-3 text-right">Price</th>
                        <th className="px-4 py-3 text-right">Validity</th>
                        <th className="px-4 py-3">Data</th>
                        <th className="px-4 py-3">Status</th>
                        <th className="px-4 py-3 text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {plans.map((plan) => (
                        <tr key={plan.planId} className="hover:bg-slate-50">
                          <td className="px-4 py-3 font-mono-tabular text-slate-500">#{plan.planId}</td>
                          <td className="px-4 py-3 font-semibold text-slate-900">{plan.planName}</td>
                          <td className="px-4 py-3 text-slate-600">{plan.category}</td>
                          <td className="px-4 py-3 text-right font-mono-tabular font-bold text-indigo-600">
                            ₹{Number(plan.price).toFixed(2)}
                          </td>
                          <td className="px-4 py-3 text-right font-mono-tabular text-slate-700">
                            {plan.validityDays}d
                          </td>
                          <td className="px-4 py-3 font-mono-tabular text-slate-700">{plan.dataLimit}</td>
                          <td className="px-4 py-3">
                            <span
                              className={`px-2 py-0.5 rounded-full text-[11px] font-bold ${
                                plan.status === 'ACTIVE'
                                  ? 'bg-emerald-50 text-emerald-700'
                                  : 'bg-slate-100 text-slate-500'
                              }`}
                            >
                              {plan.status}
                            </span>
                          </td>
                          <td className="px-4 py-3 text-right whitespace-nowrap">
                            <button
                              type="button"
                              onClick={() => openEditPlan(plan)}
                              aria-label={`Edit ${plan.planName}`}
                              className="p-1.5 text-slate-500 hover:text-indigo-600 rounded-md hover:bg-indigo-50 mr-1"
                            >
                              <Pencil className="w-4 h-4" />
                            </button>
                            <button
                              type="button"
                              onClick={() => handleDeletePlan(plan)}
                              aria-label={`Delete ${plan.planName}`}
                              className="p-1.5 text-slate-500 hover:text-red-600 rounded-md hover:bg-red-50"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          )}

          {/* RECHARGES TAB */}
          {activeTab === 'recharges' && (
            <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden shadow-sm">
              <div className="px-6 py-4 border-b border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <h2 className="text-lg font-bold text-slate-900">Recharges Table</h2>
                <div className="relative w-full sm:w-72">
                  <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type="text"
                    value={rechargeSearch}
                    onChange={(e) => setRechargeSearch(e.target.value)}
                    placeholder="Search mobile, plan, subscriber..."
                    className="w-full pl-9 pr-3 py-2 text-sm bg-white text-slate-900 placeholder:text-slate-400 border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500"
                  />
                </div>
              </div>

              {recharges.length === 0 ? (
                <div className="p-10 text-center text-sm text-slate-500">
                  No recharge transactions recorded yet in the MySQL recharges table.
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-sm">
                    <thead className="bg-slate-50 text-xs font-bold text-slate-500 border-b border-slate-200">
                      <tr>
                        <th className="px-4 py-3">ID</th>
                        <th className="px-4 py-3">Subscriber</th>
                        <th className="px-4 py-3">Mobile</th>
                        <th className="px-4 py-3">Plan</th>
                        <th className="px-4 py-3 text-right">Amount</th>
                        <th className="px-4 py-3">Payment</th>
                        <th className="px-4 py-3">Expiry</th>
                        <th className="px-4 py-3">Status</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {recharges.map((tx) => (
                        <tr
                          key={tx.rechargeId}
                          onClick={() => setSelectedRecharge(tx)}
                          className="hover:bg-slate-50 cursor-pointer"
                        >
                          <td className="px-4 py-3 font-mono-tabular text-indigo-600 font-semibold">
                            #{tx.rechargeId}
                          </td>
                          <td className="px-4 py-3 font-semibold text-slate-900">{tx.subscriberName}</td>
                          <td className="px-4 py-3 font-mono-tabular text-slate-700">{tx.mobileNumber}</td>
                          <td className="px-4 py-3 text-slate-800">{tx.planName}</td>
                          <td className="px-4 py-3 text-right font-mono-tabular font-bold text-slate-900">
                            ₹{Number(tx.rechargeAmount).toFixed(2)}
                          </td>
                          <td className="px-4 py-3 text-xs text-slate-500">
                            {tx.paymentMethod} ({tx.paymentStatus})
                          </td>
                          <td className="px-4 py-3 font-mono-tabular text-slate-500">{tx.expiryDate}</td>
                          <td className="px-4 py-3 text-xs font-bold text-emerald-600">
                            {tx.rechargeStatus}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Add / Edit Plan Modal */}
      {planModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/40 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white border border-slate-200 rounded-2xl max-w-lg w-full p-6 max-h-[90vh] overflow-y-auto shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-200 pb-3">
              <h2 className="text-lg font-bold text-slate-900">
                {editingPlan ? `Edit Plan #${editingPlan.planId}` : 'Add New Recharge Plan'}
              </h2>
              <button
                type="button"
                onClick={() => setPlanModalOpen(false)}
                className="p-1 rounded-lg text-slate-400 hover:bg-slate-100 hover:text-slate-900"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSavePlan} className="mt-4 space-y-4 text-sm">
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Plan Name</label>
                <input
                  type="text"
                  required
                  value={planForm.planName}
                  onChange={(e) => setPlanForm({ ...planForm, planName: e.target.value })}
                  className="w-full px-3 py-2 bg-white text-slate-900 border border-slate-300 rounded-xl"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Price (₹)</label>
                  <input
                    type="number"
                    step="0.01"
                    min="1"
                    required
                    value={planForm.price}
                    onChange={(e) => setPlanForm({ ...planForm, price: Number(e.target.value) })}
                    className="w-full px-3 py-2 bg-white text-slate-900 border border-slate-300 rounded-xl font-mono-tabular"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Validity (Days)</label>
                  <input
                    type="number"
                    min="1"
                    required
                    value={planForm.validityDays}
                    onChange={(e) => setPlanForm({ ...planForm, validityDays: Number(e.target.value) })}
                    className="w-full px-3 py-2 bg-white text-slate-900 border border-slate-300 rounded-xl font-mono-tabular"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Category</label>
                  <select
                    value={planForm.category}
                    onChange={(e) => setPlanForm({ ...planForm, category: e.target.value })}
                    className="w-full px-3 py-2 bg-white text-slate-900 border border-slate-300 rounded-xl"
                  >
                    <option value="Popular Plans">Popular Plans</option>
                    <option value="Unlimited Plans">Unlimited Plans</option>
                    <option value="Data Plans">Data Plans</option>
                    <option value="Long Validity Plans">Long Validity Plans</option>
                  </select>
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Status</label>
                  <select
                    value={planForm.status}
                    onChange={(e) =>
                      setPlanForm({ ...planForm, status: e.target.value as 'ACTIVE' | 'INACTIVE' })
                    }
                    className="w-full px-3 py-2 bg-white text-slate-900 border border-slate-300 rounded-xl"
                  >
                    <option value="ACTIVE">ACTIVE</option>
                    <option value="INACTIVE">INACTIVE</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Data Limit</label>
                  <input
                    type="text"
                    required
                    value={planForm.dataLimit}
                    onChange={(e) => setPlanForm({ ...planForm, dataLimit: e.target.value })}
                    className="w-full px-3 py-2 bg-white text-slate-900 border border-slate-300 rounded-xl"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Calling</label>
                  <input
                    type="text"
                    required
                    value={planForm.callingBenefits}
                    onChange={(e) => setPlanForm({ ...planForm, callingBenefits: e.target.value })}
                    className="w-full px-3 py-2 bg-white text-slate-900 border border-slate-300 rounded-xl"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">SMS</label>
                  <input
                    type="text"
                    required
                    value={planForm.smsBenefits}
                    onChange={(e) => setPlanForm({ ...planForm, smsBenefits: e.target.value })}
                    className="w-full px-3 py-2 bg-white text-slate-900 border border-slate-300 rounded-xl"
                  />
                </div>
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">Description</label>
                <textarea
                  rows={3}
                  required
                  value={planForm.description}
                  onChange={(e) => setPlanForm({ ...planForm, description: e.target.value })}
                  className="w-full px-3 py-2 bg-white text-slate-900 border border-slate-300 rounded-xl"
                />
              </div>

              <div className="flex justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setPlanModalOpen(false)}
                  className="px-4 py-2 text-slate-700 border border-slate-300 rounded-xl hover:bg-slate-50 font-semibold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={savingPlan}
                  className="px-5 py-2 font-semibold text-white bg-indigo-600 rounded-xl hover:bg-indigo-700 disabled:opacity-60"
                >
                  {savingPlan ? 'Saving...' : editingPlan ? 'Save Changes' : 'Create Plan'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Edit Subscriber Modal */}
      {editingSubscriber && (
        <div className="fixed inset-0 z-50 bg-slate-900/40 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white border border-slate-200 rounded-2xl max-w-md w-full p-6 shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-200 pb-3">
              <h2 className="text-lg font-bold text-slate-900">
                Edit Subscriber #{editingSubscriber.subscriberId}
              </h2>
              <button
                type="button"
                onClick={() => setEditingSubscriber(null)}
                className="p-1 rounded-lg text-slate-400 hover:bg-slate-100 hover:text-slate-900"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveSubscriber} className="mt-4 space-y-4 text-sm">
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Full Name</label>
                <input
                  type="text"
                  required
                  value={subForm.fullName}
                  onChange={(e) => setSubForm({ ...subForm, fullName: e.target.value })}
                  className="w-full px-3 py-2 bg-white text-slate-900 border border-slate-300 rounded-xl"
                />
              </div>
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Mobile Number</label>
                <input
                  type="tel"
                  required
                  maxLength={10}
                  value={subForm.mobileNumber}
                  onChange={(e) =>
                    setSubForm({ ...subForm, mobileNumber: e.target.value.replace(/\D/g, '') })
                  }
                  className="w-full px-3 py-2 bg-white text-slate-900 border border-slate-300 rounded-xl font-mono-tabular"
                />
              </div>
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Account Status</label>
                <select
                  value={subForm.status}
                  onChange={(e) =>
                    setSubForm({ ...subForm, status: e.target.value as SubscriberStatus })
                  }
                  className="w-full px-3 py-2 bg-white text-slate-900 border border-slate-300 rounded-xl"
                >
                  <option value="ACTIVE">ACTIVE</option>
                  <option value="INACTIVE">INACTIVE</option>
                  <option value="SUSPENDED">SUSPENDED</option>
                </select>
              </div>
              <div className="flex justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setEditingSubscriber(null)}
                  className="px-4 py-2 text-slate-700 border border-slate-300 rounded-xl hover:bg-slate-50 font-semibold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={savingSub}
                  className="px-5 py-2 font-semibold text-white bg-indigo-600 rounded-xl hover:bg-indigo-700 disabled:opacity-60"
                >
                  {savingSub ? 'Saving...' : 'Update Subscriber'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Recharge Detail Modal */}
      {selectedRecharge && (
        <div className="fixed inset-0 z-50 bg-slate-900/40 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white border border-slate-200 rounded-2xl max-w-md w-full p-6 shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-200 pb-3">
              <h2 className="text-lg font-bold text-slate-900">
                Transaction #{selectedRecharge.rechargeId}
              </h2>
              <button
                type="button"
                onClick={() => setSelectedRecharge(null)}
                className="p-1 rounded-lg text-slate-400 hover:bg-slate-100 hover:text-slate-900"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <dl className="mt-4 space-y-2.5 text-sm">
              <div className="flex justify-between">
                <dt className="text-slate-500">Subscriber</dt>
                <dd className="font-semibold text-slate-900">{selectedRecharge.subscriberName}</dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-slate-500">Mobile Number</dt>
                <dd className="font-mono-tabular text-slate-800">{selectedRecharge.mobileNumber}</dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-slate-500">Plan</dt>
                <dd className="font-semibold text-slate-900">{selectedRecharge.planName}</dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-slate-500">Amount</dt>
                <dd className="font-mono-tabular font-bold text-indigo-600">
                  ₹{Number(selectedRecharge.rechargeAmount).toFixed(2)}
                </dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-slate-500">Recharge Date</dt>
                <dd className="font-mono-tabular text-slate-700">{selectedRecharge.rechargeDate}</dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-slate-500">Expiry Date</dt>
                <dd className="font-mono-tabular font-semibold text-slate-900">{selectedRecharge.expiryDate}</dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-slate-500">Payment Method</dt>
                <dd className="text-slate-700">{selectedRecharge.paymentMethod}</dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-slate-500">Payment Status</dt>
                <dd className="font-bold text-emerald-600">{selectedRecharge.paymentStatus}</dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-slate-500">Recharge Status</dt>
                <dd className="font-bold text-slate-900">{selectedRecharge.rechargeStatus}</dd>
              </div>
            </dl>
          </div>
        </div>
      )}
    </div>
  );
}
