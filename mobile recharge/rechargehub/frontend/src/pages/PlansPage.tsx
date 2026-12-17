import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { LayoutGrid, Search, Table2 } from 'lucide-react';
import PlanCard from '../components/PlanCard';
import { extractApiError } from '../services/apiClient';
import { planService } from '../services/planService';
import { Plan } from '../types';

const CATEGORIES = [
  { label: 'All Plans', value: 'ALL' },
  { label: 'Popular Plans', value: 'Popular Plans' },
  { label: 'Unlimited Plans', value: 'Unlimited Plans' },
  { label: 'Data Plans', value: 'Data Plans' },
  { label: 'Long Validity Plans', value: 'Long Validity Plans' },
];

export default function PlansPage() {
  const [plans, setPlans] = useState<Plan[]>([]);
  const [selectedCategory, setSelectedCategory] = useState('ALL');
  const [viewMode, setViewMode] = useState<'cards' | 'table'>('table');
  const [searchQuery, setSearchQuery] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const navigate = useNavigate();

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        setLoading(true);
        setError('');
        const data = await planService.getAll(selectedCategory);
        if (active) setPlans(data);
      } catch (err) {
        if (active) setError(extractApiError(err, 'Failed to load recharge plans.'));
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, [selectedCategory]);

  const filteredPlans = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return plans;
    return plans.filter(
      (p) =>
        p.planName.toLowerCase().includes(q) ||
        p.description.toLowerCase().includes(q) ||
        p.dataLimit.toLowerCase().includes(q) ||
        String(p.price).includes(q)
    );
  }, [plans, searchQuery]);

  const handleSelectPlan = (plan: Plan) => {
    navigate(`/recharge?planId=${plan.planId}`);
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 pb-8 border-b border-slate-800">
        <div>
          <h1 className="text-3xl font-bold text-white tracking-tight">Mobile Recharge Plans</h1>
          <p className="mt-2 text-sm sm:text-base text-slate-400">
            Plans added through MySQL or the Admin Console appear automatically in both card and table views.
          </p>
        </div>

        <div className="relative w-full md:w-72">
          <Search className="w-4 h-4 text-slate-500 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search by plan, price, or data..."
            className="w-full pl-10 pr-4 py-2.5 text-sm bg-slate-900 text-slate-100 placeholder:text-slate-500 border border-slate-800 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
          />
        </div>
      </div>

      {/* Category Filter + View Mode Bar */}
      <div className="mt-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-1.5 p-1 bg-slate-900 border border-slate-800 rounded-lg w-fit">
          {CATEGORIES.map((cat) => (
            <button
              key={cat.value}
              type="button"
              onClick={() => setSelectedCategory(cat.value)}
              className={`px-3.5 py-2 text-xs sm:text-sm font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                selectedCategory === cat.value
                  ? 'bg-blue-600 text-white'
                  : 'text-slate-400 hover:text-slate-100'
              }`}
            >
              {cat.label}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-1 p-1 bg-slate-900 border border-slate-800 rounded-lg w-fit">
          <button
            type="button"
            onClick={() => setViewMode('table')}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
              viewMode === 'table' ? 'bg-slate-800 text-white' : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            <Table2 className="w-3.5 h-3.5" />
            Table View
          </button>
          <button
            type="button"
            onClick={() => setViewMode('cards')}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
              viewMode === 'cards' ? 'bg-slate-800 text-white' : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            <LayoutGrid className="w-3.5 h-3.5" />
            Card View
          </button>
        </div>
      </div>

      {loading && (
        <div className="mt-8 space-y-3">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="h-14 rounded-xl bg-slate-900 border border-slate-800 animate-pulse" />
          ))}
        </div>
      )}

      {!loading && error && (
        <div className="mt-8 p-4 rounded-lg bg-red-950/60 border border-red-800 text-sm text-red-300">
          {error}
        </div>
      )}

      {!loading && !error && filteredPlans.length === 0 && (
        <div className="mt-8 p-12 rounded-xl bg-slate-900 border border-slate-800 text-center">
          <p className="text-base font-semibold text-slate-100">No recharge plans available</p>
          <p className="mt-1.5 text-sm text-slate-400 max-w-md mx-auto">
            {plans.length === 0
              ? 'The plans table has no records yet. Insert plans in MySQL Workbench or create them in the Admin Console.'
              : 'No plans matched your current filter or search query.'}
          </p>
          <div className="mt-5 flex justify-center gap-3">
            {plans.length === 0 ? (
              <Link
                to="/admin/login"
                className="px-4 py-2 text-sm font-semibold text-white bg-blue-600 rounded-lg hover:bg-blue-500"
              >
                Open Admin Console
              </Link>
            ) : (
              <button
                type="button"
                onClick={() => {
                  setSelectedCategory('ALL');
                  setSearchQuery('');
                }}
                className="px-4 py-2 text-sm font-medium text-blue-400 border border-slate-700 rounded-lg hover:bg-slate-800"
              >
                Reset Filters
              </button>
            )}
          </div>
        </div>
      )}

      {!loading && !error && filteredPlans.length > 0 && viewMode === 'table' && (
        <div className="mt-8 bg-slate-900 border border-slate-800 rounded-xl overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-950/70 text-xs font-semibold text-slate-400 border-b border-slate-800">
                <tr>
                  <th className="px-5 py-3.5 whitespace-nowrap">Plan ID</th>
                  <th className="px-5 py-3.5 whitespace-nowrap">Plan Name</th>
                  <th className="px-5 py-3.5 whitespace-nowrap">Category</th>
                  <th className="px-5 py-3.5 text-right whitespace-nowrap">Price</th>
                  <th className="px-5 py-3.5 text-right whitespace-nowrap">Validity</th>
                  <th className="px-5 py-3.5 whitespace-nowrap">Data</th>
                  <th className="px-5 py-3.5 whitespace-nowrap">Calling</th>
                  <th className="px-5 py-3.5 whitespace-nowrap">SMS</th>
                  <th className="px-5 py-3.5 text-right whitespace-nowrap">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800">
                {filteredPlans.map((plan) => (
                  <tr key={plan.planId} className="hover:bg-slate-800/50 transition-colors">
                    <td className="px-5 py-4 font-mono-tabular text-slate-400">#{plan.planId}</td>
                    <td className="px-5 py-4">
                      <p className="font-semibold text-slate-100">{plan.planName}</p>
                      <p className="text-xs text-slate-400 line-clamp-1 max-w-xs">{plan.description}</p>
                    </td>
                    <td className="px-5 py-4 text-slate-300 whitespace-nowrap">{plan.category}</td>
                    <td className="px-5 py-4 text-right font-mono-tabular font-bold text-blue-400 whitespace-nowrap">
                      ₹{Number(plan.price).toFixed(2)}
                    </td>
                    <td className="px-5 py-4 text-right font-mono-tabular text-slate-200 whitespace-nowrap">
                      {plan.validityDays} Days
                    </td>
                    <td className="px-5 py-4 font-mono-tabular text-slate-200 whitespace-nowrap">
                      {plan.dataLimit}
                    </td>
                    <td className="px-5 py-4 text-slate-300">{plan.callingBenefits}</td>
                    <td className="px-5 py-4 text-slate-300 whitespace-nowrap">{plan.smsBenefits}</td>
                    <td className="px-5 py-4 text-right whitespace-nowrap">
                      <button
                        type="button"
                        onClick={() => handleSelectPlan(plan)}
                        className="px-3.5 py-1.5 text-xs font-semibold text-white bg-blue-600 rounded-lg hover:bg-blue-500 transition-colors"
                      >
                        Recharge Now
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {!loading && !error && filteredPlans.length > 0 && viewMode === 'cards' && (
        <div className="mt-8 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredPlans.map((plan) => (
            <PlanCard key={plan.planId} plan={plan} onSelect={handleSelectPlan} />
          ))}
        </div>
      )}
    </div>
  );
}
