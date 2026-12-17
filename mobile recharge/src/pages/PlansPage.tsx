import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { ArrowUpDown, LayoutGrid, RefreshCw, Scale, Search, Table2, X } from 'lucide-react';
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

type SortOption = 'price_asc' | 'price_desc' | 'validity_desc' | 'daily_value';

export default function PlansPage() {
  const [allPlans, setAllPlans] = useState<Plan[]>([]);
  const [selectedCategory, setSelectedCategory] = useState('ALL');
  const [sortBy, setSortBy] = useState<SortOption>('price_asc');
  const [viewMode, setViewMode] = useState<'cards' | 'table'>('cards');
  const [searchQuery, setSearchQuery] = useState('');
  const [compareIds, setCompareIds] = useState<number[]>([]);
  const [compareOpen, setCompareOpen] = useState(false);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState('');

  const [searchParams] = useSearchParams();
  const prefilledMobile = searchParams.get('mobile') || '';
  const navigate = useNavigate();

  const fetchPlans = useCallback(async (isManualRefresh = false) => {
    try {
      if (isManualRefresh) setRefreshing(true);
      else setLoading(true);
      setError('');
      const data = await planService.getAll('ALL');
      setAllPlans(data);
    } catch (err) {
      setError(extractApiError(err, 'Failed to load recharge plans from MySQL.'));
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    fetchPlans(false);
  }, [fetchPlans]);

  const categoryCounts = useMemo(() => {
    const counts: Record<string, number> = { ALL: allPlans.length };
    for (const p of allPlans) {
      counts[p.category] = (counts[p.category] || 0) + 1;
    }
    return counts;
  }, [allPlans]);

  const filteredPlans = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const list = allPlans.filter((p) => {
      if (selectedCategory !== 'ALL' && p.category !== selectedCategory) return false;
      if (!q) return true;
      return (
        p.planName.toLowerCase().includes(q) ||
        p.description.toLowerCase().includes(q) ||
        p.dataLimit.toLowerCase().includes(q) ||
        p.callingBenefits.toLowerCase().includes(q) ||
        String(p.price).includes(q)
      );
    });

    return [...list].sort((a, b) => {
      if (sortBy === 'price_asc') return a.price - b.price;
      if (sortBy === 'price_desc') return b.price - a.price;
      if (sortBy === 'validity_desc') return b.validityDays - a.validityDays;
      return a.price / a.validityDays - b.price / b.validityDays;
    });
  }, [allPlans, selectedCategory, searchQuery, sortBy]);

  const comparedPlans = useMemo(
    () => allPlans.filter((p) => compareIds.includes(p.planId)),
    [allPlans, compareIds]
  );

  const toggleCompare = (plan: Plan) => {
    setCompareIds((prev) => {
      if (prev.includes(plan.planId)) return prev.filter((id) => id !== plan.planId);
      if (prev.length >= 3) return [...prev.slice(1), plan.planId];
      return [...prev, plan.planId];
    });
  };

  const handleSelectPlan = (plan: Plan) => {
    const mobileQuery = prefilledMobile ? `&mobile=${encodeURIComponent(prefilledMobile)}` : '';
    navigate(`/recharge?planId=${plan.planId}${mobileQuery}`);
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 pb-8 border-b border-slate-200">
        <div>
          <h1 className="text-3xl font-bold text-slate-900 tracking-tight">Mobile Recharge Plans</h1>
          <p className="mt-2 text-sm sm:text-base text-slate-600">
            Browse, filter, and compare prepaid plans synced live from the MySQL{' '}
            <span className="font-mono-tabular font-semibold text-slate-800">plans</span> table.
            {prefilledMobile && (
              <span className="ml-2 inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-mono-tabular font-semibold bg-indigo-50 text-indigo-700 border border-indigo-200">
                For +91 {prefilledMobile}
              </span>
            )}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3 w-full md:w-auto">
          <div className="relative flex-1 md:w-64">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search plan, price, or data..."
              className="w-full pl-10 pr-4 py-2.5 text-sm bg-white text-slate-900 placeholder:text-slate-400 border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500"
            />
          </div>
          <button
            type="button"
            onClick={() => fetchPlans(true)}
            disabled={refreshing}
            title="Refresh plans from MySQL"
            className="inline-flex items-center gap-1.5 px-3.5 py-2.5 text-xs font-semibold text-slate-700 bg-white border border-slate-300 rounded-xl hover:bg-slate-50 disabled:opacity-60"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${refreshing ? 'animate-spin' : ''}`} />
            Sync
          </button>
        </div>
      </div>

      {/* Category Filter + Sort + View Mode Bar */}
      <div className="mt-6 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-1.5 p-1 bg-white border border-slate-200 rounded-xl w-fit shadow-xs">
          {CATEGORIES.map((cat) => (
            <button
              key={cat.value}
              type="button"
              onClick={() => setSelectedCategory(cat.value)}
              className={`px-3.5 py-2 text-xs sm:text-sm font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 flex items-center gap-1.5 ${
                selectedCategory === cat.value
                  ? 'bg-indigo-600 text-white shadow-sm'
                  : 'text-slate-600 hover:text-slate-900 hover:bg-slate-50'
              }`}
            >
              <span>{cat.label}</span>
              <span
                className={`text-[11px] font-mono-tabular px-1.5 py-0.5 rounded-md ${
                  selectedCategory === cat.value ? 'bg-indigo-500 text-white' : 'bg-slate-100 text-slate-600'
                }`}
              >
                {categoryCounts[cat.value] ?? 0}
              </span>
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="inline-flex items-center gap-2 px-3 py-2 bg-white border border-slate-200 rounded-xl text-xs shadow-xs">
            <ArrowUpDown className="w-3.5 h-3.5 text-slate-500" />
            <select
              aria-label="Sort recharge plans"
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as SortOption)}
              className="bg-transparent text-slate-800 font-semibold focus:outline-none"
            >
              <option value="price_asc">Price: Low to High</option>
              <option value="price_desc">Price: High to Low</option>
              <option value="validity_desc">Validity: Longest First</option>
              <option value="daily_value">Best Value (₹/Day)</option>
            </select>
          </div>

          <div className="flex items-center gap-1 p-1 bg-white border border-slate-200 rounded-xl w-fit shadow-xs">
            <button
              type="button"
              onClick={() => setViewMode('cards')}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap ${
                viewMode === 'cards' ? 'bg-slate-900 text-white' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <LayoutGrid className="w-3.5 h-3.5" />
              Cards
            </button>
            <button
              type="button"
              onClick={() => setViewMode('table')}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap ${
                viewMode === 'table' ? 'bg-slate-900 text-white' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <Table2 className="w-3.5 h-3.5" />
              Table
            </button>
          </div>
        </div>
      </div>

      {loading && (
        <div className="mt-8 grid grid-cols-1 md:grid-cols-3 gap-6">
          {[1, 2, 3].map((i) => (
            <div key={i} className="h-64 rounded-2xl bg-white border border-slate-200 animate-pulse" />
          ))}
        </div>
      )}

      {!loading && error && (
        <div className="mt-8 p-4 rounded-xl bg-red-50 border border-red-200 text-sm text-red-700">
          {error}
        </div>
      )}

      {!loading && !error && filteredPlans.length === 0 && (
        <div className="mt-8 p-12 rounded-2xl bg-white border border-slate-200 text-center">
          <p className="text-base font-bold text-slate-900">No recharge plans available</p>
          <p className="mt-1.5 text-sm text-slate-600 max-w-md mx-auto">
            {allPlans.length === 0
              ? 'The MySQL plans table has no active records yet. Create them in the Admin Console.'
              : 'No plans matched your current filter or search query.'}
          </p>
          <div className="mt-5 flex justify-center gap-3">
            {allPlans.length === 0 ? (
              <Link
                to="/admin/login"
                className="px-4 py-2 text-sm font-semibold text-white bg-indigo-600 rounded-xl hover:bg-indigo-700"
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
                className="px-4 py-2 text-sm font-semibold text-indigo-700 border border-indigo-200 bg-indigo-50 rounded-xl hover:bg-indigo-100"
              >
                Reset Filters
              </button>
            )}
          </div>
        </div>
      )}

      {!loading && !error && filteredPlans.length > 0 && viewMode === 'table' && (
        <div className="mt-8 bg-white border border-slate-200 rounded-2xl overflow-hidden shadow-sm">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-50 text-xs font-bold text-slate-500 border-b border-slate-200">
                <tr>
                  <th className="px-5 py-3.5 whitespace-nowrap">Plan Name</th>
                  <th className="px-5 py-3.5 whitespace-nowrap">Category</th>
                  <th className="px-5 py-3.5 text-right whitespace-nowrap">Price</th>
                  <th className="px-5 py-3.5 text-right whitespace-nowrap">₹/Day</th>
                  <th className="px-5 py-3.5 text-right whitespace-nowrap">Validity</th>
                  <th className="px-5 py-3.5 whitespace-nowrap">Data</th>
                  <th className="px-5 py-3.5 whitespace-nowrap">Calling</th>
                  <th className="px-5 py-3.5 text-right whitespace-nowrap">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredPlans.map((plan) => {
                  const isCompared = compareIds.includes(plan.planId);
                  return (
                    <tr key={plan.planId} className="hover:bg-slate-50/80 transition-colors">
                      <td className="px-5 py-4">
                        <p className="font-bold text-slate-900">{plan.planName}</p>
                        <p className="text-xs text-slate-500 line-clamp-1 max-w-xs">{plan.description}</p>
                      </td>
                      <td className="px-5 py-4 text-slate-600 whitespace-nowrap">{plan.category}</td>
                      <td className="px-5 py-4 text-right font-mono-tabular font-bold text-slate-900 whitespace-nowrap">
                        ₹{Number(plan.price).toFixed(0)}
                      </td>
                      <td className="px-5 py-4 text-right font-mono-tabular text-xs font-semibold text-emerald-600 whitespace-nowrap">
                        ₹{(plan.price / plan.validityDays).toFixed(1)}
                      </td>
                      <td className="px-5 py-4 text-right font-mono-tabular text-slate-700 whitespace-nowrap">
                        {plan.validityDays} Days
                      </td>
                      <td className="px-5 py-4 font-mono-tabular font-medium text-slate-800 whitespace-nowrap">
                        {plan.dataLimit}
                      </td>
                      <td className="px-5 py-4 text-slate-600">{plan.callingBenefits}</td>
                      <td className="px-5 py-4 text-right whitespace-nowrap space-x-2">
                        <button
                          type="button"
                          onClick={() => toggleCompare(plan)}
                          className={`px-2.5 py-1.5 text-xs font-semibold rounded-lg border transition-colors ${
                            isCompared
                              ? 'border-indigo-600 bg-indigo-50 text-indigo-700'
                              : 'border-slate-200 text-slate-600 hover:bg-slate-100'
                          }`}
                        >
                          {isCompared ? 'Compared' : 'Compare'}
                        </button>
                        <button
                          type="button"
                          onClick={() => handleSelectPlan(plan)}
                          className="px-3.5 py-1.5 text-xs font-semibold text-white bg-indigo-600 rounded-lg hover:bg-indigo-700 transition-colors"
                        >
                          Recharge
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {!loading && !error && filteredPlans.length > 0 && viewMode === 'cards' && (
        <div className="mt-8 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredPlans.map((plan) => (
            <PlanCard
              key={plan.planId}
              plan={plan}
              onSelect={handleSelectPlan}
              compared={compareIds.includes(plan.planId)}
              onToggleCompare={toggleCompare}
            />
          ))}
        </div>
      )}

      {/* Floating Plan Comparison Bar */}
      {comparedPlans.length > 0 && (
        <div className="fixed bottom-5 left-1/2 -translate-x-1/2 z-40 w-[92%] max-w-2xl bg-white/95 backdrop-blur-md border border-indigo-200 rounded-2xl px-5 py-3.5 shadow-2xl shadow-slate-900/15 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <span className="p-2 rounded-xl bg-indigo-50 text-indigo-600">
              <Scale className="w-4 h-4" />
            </span>
            <p className="text-sm font-semibold text-slate-900">
              {comparedPlans.length} {comparedPlans.length === 1 ? 'plan' : 'plans'} selected for comparison
            </p>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setCompareIds([])}
              className="px-3 py-1.5 text-xs font-semibold text-slate-500 hover:text-slate-900"
            >
              Clear
            </button>
            <button
              type="button"
              onClick={() => setCompareOpen(true)}
              className="px-4 py-2 text-xs font-semibold text-white bg-indigo-600 rounded-xl hover:bg-indigo-700 shadow-sm"
            >
              Compare Side-by-Side
            </button>
          </div>
        </div>
      )}

      {/* Plan Comparison Modal */}
      {compareOpen && comparedPlans.length > 0 && (
        <div className="fixed inset-0 z-50 bg-slate-900/40 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white border border-slate-200 rounded-2xl max-w-4xl w-full p-6 max-h-[90vh] overflow-y-auto shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-200 pb-4">
              <div>
                <h2 className="text-xl font-bold text-slate-900">Side-by-Side Plan Comparison</h2>
                <p className="text-xs text-slate-500 mt-0.5">Comparing {comparedPlans.length} MySQL tariff plans</p>
              </div>
              <button
                type="button"
                onClick={() => setCompareOpen(false)}
                className="p-1.5 rounded-lg text-slate-400 hover:bg-slate-100 hover:text-slate-900"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="mt-5 overflow-x-auto">
              <table className="w-full text-sm text-left">
                <thead>
                  <tr className="border-b border-slate-200">
                    <th className="py-3 pr-4 text-xs font-bold text-slate-500">Attribute</th>
                    {comparedPlans.map((p) => (
                      <th key={p.planId} className="py-3 px-4 font-bold text-slate-900 min-w-[170px]">
                        {p.planName}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  <tr>
                    <td className="py-3 pr-4 text-slate-500">Price</td>
                    {comparedPlans.map((p) => (
                      <td key={p.planId} className="py-3 px-4 font-mono-tabular font-extrabold text-indigo-600 text-base">
                        ₹{Number(p.price).toFixed(0)}
                      </td>
                    ))}
                  </tr>
                  <tr>
                    <td className="py-3 pr-4 text-slate-500">Daily Cost</td>
                    {comparedPlans.map((p) => (
                      <td key={p.planId} className="py-3 px-4 font-mono-tabular font-semibold text-emerald-600">
                        ₹{(p.price / p.validityDays).toFixed(2)}/day
                      </td>
                    ))}
                  </tr>
                  <tr>
                    <td className="py-3 pr-4 text-slate-500">Validity</td>
                    {comparedPlans.map((p) => (
                      <td key={p.planId} className="py-3 px-4 font-mono-tabular text-slate-800">
                        {p.validityDays} Days
                      </td>
                    ))}
                  </tr>
                  <tr>
                    <td className="py-3 pr-4 text-slate-500">Data Quota</td>
                    {comparedPlans.map((p) => (
                      <td key={p.planId} className="py-3 px-4 font-mono-tabular text-slate-900 font-semibold">
                        {p.dataLimit}
                      </td>
                    ))}
                  </tr>
                  <tr>
                    <td className="py-3 pr-4 text-slate-500">Calling</td>
                    {comparedPlans.map((p) => (
                      <td key={p.planId} className="py-3 px-4 text-slate-700">{p.callingBenefits}</td>
                    ))}
                  </tr>
                  <tr>
                    <td className="py-3 pr-4 text-slate-500">SMS</td>
                    {comparedPlans.map((p) => (
                      <td key={p.planId} className="py-3 px-4 text-slate-700">{p.smsBenefits}</td>
                    ))}
                  </tr>
                  <tr>
                    <td className="py-4 pr-4" />
                    {comparedPlans.map((p) => (
                      <td key={p.planId} className="py-4 px-4">
                        <button
                          type="button"
                          onClick={() => {
                            setCompareOpen(false);
                            handleSelectPlan(p);
                          }}
                          className="w-full py-2 px-3 text-xs font-semibold text-white bg-indigo-600 rounded-xl hover:bg-indigo-700"
                        >
                          Choose Plan
                        </button>
                      </td>
                    ))}
                  </tr>
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
