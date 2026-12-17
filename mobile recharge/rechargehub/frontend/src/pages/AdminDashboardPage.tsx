import React, { useCallback, useEffect, useState } from 'react';
import {
  CreditCard,
  LayoutDashboard,
  Package,
  Pencil,
  Plus,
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
import { DashboardStats, Plan, Recharge, Subscriber, SubscriberStatus } from '../types';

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

  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [subscribers, setSubscribers] = useState<Subscriber[]>([]);
  const [plans, setPlans] = useState<Plan[]>([]);
  const [recharges, setRecharges] = useState<Recharge[]>([]);

  const [subSearch, setSubSearch] = useState('');
  const [rechargeSearch, setRechargeSearch] = useState('');

  const [loading, setLoading] = useState(true);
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

  const loadAll = useCallback(async () => {
    try {
      setLoading(true);
      setError('');
      const [statsRes, subsRes, plansRes, rechargesRes] = await Promise.all([
        dashboardService.getStats(),
        dashboardService.getAdminSubscribers(subSearch),
        planService.getAll('ALL', true),
        dashboardService.getAdminRecharges(rechargeSearch),
      ]);
      setStats(statsRes);
      setSubscribers(subsRes);
      setPlans(plansRes);
      setRecharges(rechargesRes);
    } catch (err) {
      setError(extractApiError(err, 'Failed to load administrator dashboard data.'));
    } finally {
      setLoading(false);
    }
  }, [subSearch, rechargeSearch]);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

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
        setBanner(`Plan "${planForm.planName}" updated in the plans table.`);
      } else {
        await planService.create(planForm);
        setBanner(`Plan "${planForm.planName}" added to the plans table.`);
      }
      setPlanModalOpen(false);
      await loadAll();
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
      await loadAll();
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
      setBanner(`Subscriber #${editingSubscriber.subscriberId} updated.`);
      setEditingSubscriber(null);
      await loadAll();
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
      setBanner(`Subscriber "${sub.fullName}" removed.`);
      await loadAll();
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

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <div className="flex flex-col lg:flex-row gap-8">
        {/* Sidebar Navigation */}
        <aside className="lg:w-64 shrink-0">
          <div className="bg-slate-900 border border-slate-800 rounded-xl p-4">
            <div className="px-3 pb-4 mb-3 border-b border-slate-800">
              <p className="text-xs font-medium text-slate-400">Admin Console</p>
              <p className="mt-0.5 text-sm font-semibold text-white truncate">{adminEmail}</p>
            </div>
            <nav className="space-y-1">
              {navItems.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setActiveTab(item.id)}
                  className={`w-full flex items-center gap-3 px-3 py-2.5 text-sm font-medium rounded-lg transition-colors whitespace-nowrap ${
                    activeTab === item.id
                      ? 'bg-blue-600 text-white'
                      : 'text-slate-300 hover:bg-slate-800 hover:text-white'
                  }`}
                >
                  {item.icon}
                  {item.label}
                </button>
              ))}
            </nav>
          </div>
        </aside>

        {/* Main Workspace */}
        <div className="flex-1 min-w-0 space-y-6">
          {error && (
            <div className="p-4 rounded-lg bg-red-950/60 border border-red-800 text-sm text-red-300">
              {error}
            </div>
          )}
          {banner && (
            <div className="p-4 rounded-lg bg-emerald-950/60 border border-emerald-800 text-sm text-emerald-300">
              {banner}
            </div>
          )}

          {/* KPI Summary Grid */}
          <section className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
            <div className="bg-slate-900 border border-slate-800 rounded-xl p-5">
              <p className="text-xs text-slate-400">Total Subscribers</p>
              <p className="mt-1.5 text-2xl font-bold text-white font-mono-tabular">
                {stats ? stats.totalSubscribers : '—'}
              </p>
            </div>
            <div className="bg-slate-900 border border-slate-800 rounded-xl p-5">
              <p className="text-xs text-slate-400">Total Recharge Plans</p>
              <p className="mt-1.5 text-2xl font-bold text-white font-mono-tabular">
                {stats ? stats.totalPlans : '—'}
              </p>
            </div>
            <div className="bg-slate-900 border border-slate-800 rounded-xl p-5">
              <p className="text-xs text-slate-400">Total Recharge Transactions</p>
              <p className="mt-1.5 text-2xl font-bold text-white font-mono-tabular">
                {stats ? stats.totalRecharges : '—'}
              </p>
            </div>
            <div className="bg-slate-900 border border-slate-800 rounded-xl p-5">
              <p className="text-xs text-slate-400">Total Recharge Amount</p>
              <p className="mt-1.5 text-2xl font-bold text-blue-400 font-mono-tabular">
                {stats ? `₹${Number(stats.totalRechargeAmount).toFixed(2)}` : '—'}
              </p>
            </div>
          </section>

          {/* OVERVIEW TAB */}
          {activeTab === 'overview' && (
            <div className="space-y-6">
              <div className="bg-slate-900 border border-slate-800 rounded-xl p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                  <h2 className="text-lg font-bold text-white">Database Tables: subscribers, plans, recharges</h2>
                  <p className="mt-1 text-sm text-slate-400">
                    Add a plan here or directly in MySQL Workbench to populate the plans table.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={openAddPlan}
                  className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-semibold text-white bg-blue-600 rounded-lg hover:bg-blue-500 whitespace-nowrap shrink-0"
                >
                  <Plus className="w-4 h-4" />
                  Add Plan
                </button>
              </div>

              {/* Quick 3-Table Cards */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <button
                  type="button"
                  onClick={() => setActiveTab('subscribers')}
                  className="text-left bg-slate-900 border border-slate-800 hover:border-blue-500/60 rounded-xl p-5 transition-colors"
                >
                  <p className="text-xs font-mono-tabular text-blue-400">TABLE 1 · subscribers</p>
                  <p className="mt-2 text-xl font-bold text-white font-mono-tabular">
                    {subscribers.length} Records
                  </p>
                  <p className="mt-1 text-xs text-slate-400">View, search, update status, or delete</p>
                </button>

                <button
                  type="button"
                  onClick={() => setActiveTab('plans')}
                  className="text-left bg-slate-900 border border-slate-800 hover:border-blue-500/60 rounded-xl p-5 transition-colors"
                >
                  <p className="text-xs font-mono-tabular text-blue-400">TABLE 2 · plans</p>
                  <p className="mt-2 text-xl font-bold text-white font-mono-tabular">
                    {plans.length} Records
                  </p>
                  <p className="mt-1 text-xs text-slate-400">Create, edit, or deactivate recharge plans</p>
                </button>

                <button
                  type="button"
                  onClick={() => setActiveTab('recharges')}
                  className="text-left bg-slate-900 border border-slate-800 hover:border-blue-500/60 rounded-xl p-5 transition-colors"
                >
                  <p className="text-xs font-mono-tabular text-blue-400">TABLE 3 · recharges</p>
                  <p className="mt-2 text-xl font-bold text-white font-mono-tabular">
                    {recharges.length} Records
                  </p>
                  <p className="mt-1 text-xs text-slate-400">Audit mobile recharges and payment status</p>
                </button>
              </div>

              {/* Plans Table Preview */}
              <div className="bg-slate-900 border border-slate-800 rounded-xl overflow-hidden">
                <div className="px-6 py-4 border-b border-slate-800 flex items-center justify-between">
                  <h2 className="text-base font-bold text-white">Plans Table</h2>
                  <button
                    type="button"
                    onClick={() => setActiveTab('plans')}
                    className="text-xs font-semibold text-blue-400 hover:underline"
                  >
                    Manage Plans
                  </button>
                </div>
                {plans.length === 0 ? (
                  <div className="p-8 text-center">
                    <p className="text-sm font-medium text-slate-200">No plans added yet</p>
                    <p className="mt-1 text-xs text-slate-400">
                      Click &quot;Add Plan&quot; above or insert into the <span className="font-mono-tabular">plans</span> table in MySQL.
                    </p>
                  </div>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-sm">
                      <thead className="bg-slate-950/60 text-xs font-semibold text-slate-400 border-b border-slate-800">
                        <tr>
                          <th className="px-5 py-3">Plan ID</th>
                          <th className="px-5 py-3">Plan Name</th>
                          <th className="px-5 py-3">Category</th>
                          <th className="px-5 py-3 text-right">Price</th>
                          <th className="px-5 py-3 text-right">Validity</th>
                          <th className="px-5 py-3">Data</th>
                          <th className="px-5 py-3">Status</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-800">
                        {plans.map((plan) => (
                          <tr key={plan.planId} className="hover:bg-slate-800/50">
                            <td className="px-5 py-3 font-mono-tabular text-slate-400">#{plan.planId}</td>
                            <td className="px-5 py-3 font-medium text-slate-100">{plan.planName}</td>
                            <td className="px-5 py-3 text-slate-300">{plan.category}</td>
                            <td className="px-5 py-3 text-right font-mono-tabular font-semibold text-blue-400">
                              ₹{Number(plan.price).toFixed(2)}
                            </td>
                            <td className="px-5 py-3 text-right font-mono-tabular text-slate-200">
                              {plan.validityDays}d
                            </td>
                            <td className="px-5 py-3 font-mono-tabular text-slate-300">{plan.dataLimit}</td>
                            <td className="px-5 py-3 text-xs font-semibold text-emerald-400">
                              {plan.status}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* SUBSCRIBERS TAB */}
          {activeTab === 'subscribers' && (
            <div className="bg-slate-900 border border-slate-800 rounded-xl overflow-hidden">
              <div className="px-6 py-4 border-b border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <h2 className="text-lg font-bold text-white">Subscribers Table</h2>
                <div className="relative w-full sm:w-72">
                  <Search className="w-4 h-4 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type="text"
                    value={subSearch}
                    onChange={(e) => setSubSearch(e.target.value)}
                    placeholder="Search name, email, mobile..."
                    className="w-full pl-9 pr-3 py-2 text-sm bg-slate-950 text-slate-100 placeholder:text-slate-500 border border-slate-800 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>
              </div>

              {loading ? (
                <div className="p-6 space-y-3">
                  {[1, 2, 3].map((i) => (
                    <div key={i} className="h-10 bg-slate-800 rounded animate-pulse" />
                  ))}
                </div>
              ) : subscribers.length === 0 ? (
                <div className="p-10 text-center text-sm text-slate-400">
                  No registered subscribers found in the subscribers table.
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-sm">
                    <thead className="bg-slate-950/70 text-xs font-semibold text-slate-400 border-b border-slate-800">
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
                    <tbody className="divide-y divide-slate-800">
                      {subscribers.map((sub) => (
                        <tr key={sub.subscriberId} className="hover:bg-slate-800/50">
                          <td className="px-4 py-3 font-mono-tabular text-slate-400">#{sub.subscriberId}</td>
                          <td className="px-4 py-3 font-medium text-slate-100">{sub.fullName}</td>
                          <td className="px-4 py-3 text-slate-300">{sub.email}</td>
                          <td className="px-4 py-3 font-mono-tabular text-slate-200">{sub.mobileNumber}</td>
                          <td className="px-4 py-3 font-mono-tabular text-xs text-slate-400">
                            {sub.registrationDate}
                          </td>
                          <td className="px-4 py-3">
                            <span
                              className={`text-xs font-semibold ${
                                sub.status === 'ACTIVE'
                                  ? 'text-emerald-400'
                                  : sub.status === 'SUSPENDED'
                                    ? 'text-red-400'
                                    : 'text-amber-400'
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
                              className="p-1.5 text-slate-400 hover:text-blue-400 rounded-md hover:bg-slate-800 mr-1"
                            >
                              <Pencil className="w-4 h-4" />
                            </button>
                            <button
                              type="button"
                              onClick={() => handleDeleteSubscriber(sub)}
                              aria-label={`Delete ${sub.fullName}`}
                              className="p-1.5 text-slate-400 hover:text-red-400 rounded-md hover:bg-slate-800"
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
            <div className="bg-slate-900 border border-slate-800 rounded-xl overflow-hidden">
              <div className="px-6 py-4 border-b border-slate-800 flex items-center justify-between gap-3">
                <h2 className="text-lg font-bold text-white">Plans Table</h2>
                <button
                  type="button"
                  onClick={openAddPlan}
                  className="inline-flex items-center gap-1.5 px-4 py-2 text-sm font-semibold text-white bg-blue-600 rounded-lg hover:bg-blue-500 whitespace-nowrap"
                >
                  <Plus className="w-4 h-4" />
                  Add Plan
                </button>
              </div>

              {plans.length === 0 ? (
                <div className="p-10 text-center text-sm text-slate-400">
                  No plans in the database yet. Click &quot;Add Plan&quot; to insert your first plan.
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-sm">
                    <thead className="bg-slate-950/70 text-xs font-semibold text-slate-400 border-b border-slate-800">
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
                    <tbody className="divide-y divide-slate-800">
                      {plans.map((plan) => (
                        <tr key={plan.planId} className="hover:bg-slate-800/50">
                          <td className="px-4 py-3 font-mono-tabular text-slate-400">#{plan.planId}</td>
                          <td className="px-4 py-3 font-medium text-slate-100">{plan.planName}</td>
                          <td className="px-4 py-3 text-slate-300">{plan.category}</td>
                          <td className="px-4 py-3 text-right font-mono-tabular font-semibold text-blue-400">
                            ₹{Number(plan.price).toFixed(2)}
                          </td>
                          <td className="px-4 py-3 text-right font-mono-tabular text-slate-200">
                            {plan.validityDays}d
                          </td>
                          <td className="px-4 py-3 font-mono-tabular text-slate-300">{plan.dataLimit}</td>
                          <td className="px-4 py-3">
                            <span
                              className={`text-xs font-semibold ${
                                plan.status === 'ACTIVE' ? 'text-emerald-400' : 'text-slate-500'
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
                              className="p-1.5 text-slate-400 hover:text-blue-400 rounded-md hover:bg-slate-800 mr-1"
                            >
                              <Pencil className="w-4 h-4" />
                            </button>
                            <button
                              type="button"
                              onClick={() => handleDeletePlan(plan)}
                              aria-label={`Delete ${plan.planName}`}
                              className="p-1.5 text-slate-400 hover:text-red-400 rounded-md hover:bg-slate-800"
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
            <div className="bg-slate-900 border border-slate-800 rounded-xl overflow-hidden">
              <div className="px-6 py-4 border-b border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <h2 className="text-lg font-bold text-white">Recharges Table</h2>
                <div className="relative w-full sm:w-72">
                  <Search className="w-4 h-4 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type="text"
                    value={rechargeSearch}
                    onChange={(e) => setRechargeSearch(e.target.value)}
                    placeholder="Search mobile, plan, subscriber..."
                    className="w-full pl-9 pr-3 py-2 text-sm bg-slate-950 text-slate-100 placeholder:text-slate-500 border border-slate-800 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>
              </div>

              {recharges.length === 0 ? (
                <div className="p-10 text-center text-sm text-slate-400">
                  No recharge transactions recorded yet in the recharges table.
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-sm">
                    <thead className="bg-slate-950/70 text-xs font-semibold text-slate-400 border-b border-slate-800">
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
                    <tbody className="divide-y divide-slate-800">
                      {recharges.map((tx) => (
                        <tr
                          key={tx.rechargeId}
                          onClick={() => setSelectedRecharge(tx)}
                          className="hover:bg-slate-800/50 cursor-pointer"
                        >
                          <td className="px-4 py-3 font-mono-tabular text-blue-400 font-medium">
                            #{tx.rechargeId}
                          </td>
                          <td className="px-4 py-3 font-medium text-slate-100">{tx.subscriberName}</td>
                          <td className="px-4 py-3 font-mono-tabular text-slate-200">{tx.mobileNumber}</td>
                          <td className="px-4 py-3 text-slate-200">{tx.planName}</td>
                          <td className="px-4 py-3 text-right font-mono-tabular font-semibold text-slate-100">
                            ₹{Number(tx.rechargeAmount).toFixed(2)}
                          </td>
                          <td className="px-4 py-3 text-xs text-slate-400">
                            {tx.paymentMethod} ({tx.paymentStatus})
                          </td>
                          <td className="px-4 py-3 font-mono-tabular text-slate-400">{tx.expiryDate}</td>
                          <td className="px-4 py-3 text-xs font-semibold text-emerald-400">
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
        <div className="fixed inset-0 z-50 bg-black/70 flex items-center justify-center p-4">
          <div className="bg-slate-900 border border-slate-800 rounded-xl max-w-lg w-full p-6 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <h2 className="text-lg font-bold text-white">
                {editingPlan ? `Edit Plan #${editingPlan.planId}` : 'Add New Recharge Plan'}
              </h2>
              <button
                type="button"
                onClick={() => setPlanModalOpen(false)}
                className="p-1 rounded-lg text-slate-400 hover:bg-slate-800 hover:text-white"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSavePlan} className="mt-4 space-y-4 text-sm">
              <div>
                <label className="block font-medium text-slate-300 mb-1">Plan Name</label>
                <input
                  type="text"
                  required
                  value={planForm.planName}
                  onChange={(e) => setPlanForm({ ...planForm, planName: e.target.value })}
                  className="w-full px-3 py-2 bg-slate-950 text-slate-100 border border-slate-800 rounded-lg"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block font-medium text-slate-300 mb-1">Price (₹)</label>
                  <input
                    type="number"
                    step="0.01"
                    min="1"
                    required
                    value={planForm.price}
                    onChange={(e) => setPlanForm({ ...planForm, price: Number(e.target.value) })}
                    className="w-full px-3 py-2 bg-slate-950 text-slate-100 border border-slate-800 rounded-lg font-mono-tabular"
                  />
                </div>
                <div>
                  <label className="block font-medium text-slate-300 mb-1">Validity (Days)</label>
                  <input
                    type="number"
                    min="1"
                    required
                    value={planForm.validityDays}
                    onChange={(e) => setPlanForm({ ...planForm, validityDays: Number(e.target.value) })}
                    className="w-full px-3 py-2 bg-slate-950 text-slate-100 border border-slate-800 rounded-lg font-mono-tabular"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block font-medium text-slate-300 mb-1">Category</label>
                  <select
                    value={planForm.category}
                    onChange={(e) => setPlanForm({ ...planForm, category: e.target.value })}
                    className="w-full px-3 py-2 bg-slate-950 text-slate-100 border border-slate-800 rounded-lg"
                  >
                    <option value="Popular Plans">Popular Plans</option>
                    <option value="Unlimited Plans">Unlimited Plans</option>
                    <option value="Data Plans">Data Plans</option>
                    <option value="Long Validity Plans">Long Validity Plans</option>
                  </select>
                </div>
                <div>
                  <label className="block font-medium text-slate-300 mb-1">Status</label>
                  <select
                    value={planForm.status}
                    onChange={(e) =>
                      setPlanForm({ ...planForm, status: e.target.value as 'ACTIVE' | 'INACTIVE' })
                    }
                    className="w-full px-3 py-2 bg-slate-950 text-slate-100 border border-slate-800 rounded-lg"
                  >
                    <option value="ACTIVE">ACTIVE</option>
                    <option value="INACTIVE">INACTIVE</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block font-medium text-slate-300 mb-1">Data Limit</label>
                  <input
                    type="text"
                    required
                    value={planForm.dataLimit}
                    onChange={(e) => setPlanForm({ ...planForm, dataLimit: e.target.value })}
                    className="w-full px-3 py-2 bg-slate-950 text-slate-100 border border-slate-800 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block font-medium text-slate-300 mb-1">Calling</label>
                  <input
                    type="text"
                    required
                    value={planForm.callingBenefits}
                    onChange={(e) => setPlanForm({ ...planForm, callingBenefits: e.target.value })}
                    className="w-full px-3 py-2 bg-slate-950 text-slate-100 border border-slate-800 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block font-medium text-slate-300 mb-1">SMS</label>
                  <input
                    type="text"
                    required
                    value={planForm.smsBenefits}
                    onChange={(e) => setPlanForm({ ...planForm, smsBenefits: e.target.value })}
                    className="w-full px-3 py-2 bg-slate-950 text-slate-100 border border-slate-800 rounded-lg"
                  />
                </div>
              </div>

              <div>
                <label className="block font-medium text-slate-300 mb-1">Description</label>
                <textarea
                  rows={3}
                  required
                  value={planForm.description}
                  onChange={(e) => setPlanForm({ ...planForm, description: e.target.value })}
                  className="w-full px-3 py-2 bg-slate-950 text-slate-100 border border-slate-800 rounded-lg"
                />
              </div>

              <div className="flex justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setPlanModalOpen(false)}
                  className="px-4 py-2 text-slate-300 border border-slate-700 rounded-lg hover:bg-slate-800"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={savingPlan}
                  className="px-5 py-2 font-semibold text-white bg-blue-600 rounded-lg hover:bg-blue-500 disabled:opacity-60"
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
        <div className="fixed inset-0 z-50 bg-black/70 flex items-center justify-center p-4">
          <div className="bg-slate-900 border border-slate-800 rounded-xl max-w-md w-full p-6">
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <h2 className="text-lg font-bold text-white">
                Edit Subscriber #{editingSubscriber.subscriberId}
              </h2>
              <button
                type="button"
                onClick={() => setEditingSubscriber(null)}
                className="p-1 rounded-lg text-slate-400 hover:bg-slate-800 hover:text-white"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveSubscriber} className="mt-4 space-y-4 text-sm">
              <div>
                <label className="block font-medium text-slate-300 mb-1">Full Name</label>
                <input
                  type="text"
                  required
                  value={subForm.fullName}
                  onChange={(e) => setSubForm({ ...subForm, fullName: e.target.value })}
                  className="w-full px-3 py-2 bg-slate-950 text-slate-100 border border-slate-800 rounded-lg"
                />
              </div>
              <div>
                <label className="block font-medium text-slate-300 mb-1">Mobile Number</label>
                <input
                  type="tel"
                  required
                  maxLength={10}
                  value={subForm.mobileNumber}
                  onChange={(e) =>
                    setSubForm({ ...subForm, mobileNumber: e.target.value.replace(/\D/g, '') })
                  }
                  className="w-full px-3 py-2 bg-slate-950 text-slate-100 border border-slate-800 rounded-lg font-mono-tabular"
                />
              </div>
              <div>
                <label className="block font-medium text-slate-300 mb-1">Account Status</label>
                <select
                  value={subForm.status}
                  onChange={(e) =>
                    setSubForm({ ...subForm, status: e.target.value as SubscriberStatus })
                  }
                  className="w-full px-3 py-2 bg-slate-950 text-slate-100 border border-slate-800 rounded-lg"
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
                  className="px-4 py-2 text-slate-300 border border-slate-700 rounded-lg hover:bg-slate-800"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={savingSub}
                  className="px-5 py-2 font-semibold text-white bg-blue-600 rounded-lg hover:bg-blue-500 disabled:opacity-60"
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
        <div className="fixed inset-0 z-50 bg-black/70 flex items-center justify-center p-4">
          <div className="bg-slate-900 border border-slate-800 rounded-xl max-w-md w-full p-6">
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <h2 className="text-lg font-bold text-white">
                Transaction #{selectedRecharge.rechargeId}
              </h2>
              <button
                type="button"
                onClick={() => setSelectedRecharge(null)}
                className="p-1 rounded-lg text-slate-400 hover:bg-slate-800 hover:text-white"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <dl className="mt-4 space-y-2.5 text-sm">
              <div className="flex justify-between">
                <dt className="text-slate-400">Subscriber</dt>
                <dd className="font-medium text-white">{selectedRecharge.subscriberName}</dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-slate-400">Mobile Number</dt>
                <dd className="font-mono-tabular text-slate-200">{selectedRecharge.mobileNumber}</dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-slate-400">Plan</dt>
                <dd className="font-medium text-white">{selectedRecharge.planName}</dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-slate-400">Amount</dt>
                <dd className="font-mono-tabular font-semibold text-blue-400">
                  ₹{Number(selectedRecharge.rechargeAmount).toFixed(2)}
                </dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-slate-400">Recharge Date</dt>
                <dd className="font-mono-tabular text-slate-300">{selectedRecharge.rechargeDate}</dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-slate-400">Expiry Date</dt>
                <dd className="font-mono-tabular text-white">{selectedRecharge.expiryDate}</dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-slate-400">Payment Method</dt>
                <dd className="text-slate-200">{selectedRecharge.paymentMethod}</dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-slate-400">Payment Status</dt>
                <dd className="font-semibold text-emerald-400">{selectedRecharge.paymentStatus}</dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-slate-400">Recharge Status</dt>
                <dd className="font-semibold text-white">{selectedRecharge.rechargeStatus}</dd>
              </div>
            </dl>
          </div>
        </div>
      )}
    </div>
  );
}
