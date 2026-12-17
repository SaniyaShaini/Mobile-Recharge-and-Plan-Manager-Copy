import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Search, X } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { extractApiError } from '../services/apiClient';
import { rechargeService } from '../services/rechargeService';
import { Recharge } from '../types';

export default function HistoryPage() {
  const { subscriber } = useAuth();
  const [records, setRecords] = useState<Recharge[]>([]);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [selectedTx, setSelectedTx] = useState<Recharge | null>(null);

  useEffect(() => {
    if (!subscriber) return;
    let active = true;
    (async () => {
      try {
        setLoading(true);
        const data = await rechargeService.getHistory(subscriber.subscriberId);
        if (active) setRecords(data);
      } catch (err) {
        if (active) setError(extractApiError(err, 'Failed to load recharge history.'));
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, [subscriber]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return records;
    return records.filter(
      (r) =>
        String(r.rechargeId).includes(q) ||
        r.mobileNumber.includes(q) ||
        (r.planName || '').toLowerCase().includes(q) ||
        r.paymentMethod.toLowerCase().includes(q)
    );
  }, [records, search]);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-6 border-b border-slate-800">
        <div>
          <h1 className="text-3xl font-bold text-white tracking-tight">Recharge History</h1>
          <p className="mt-1.5 text-sm text-slate-400">
            Complete log of all mobile recharges stored in the <span className="font-mono-tabular text-slate-300">recharges</span> table.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <div className="relative w-64">
            <Search className="w-4 h-4 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Filter by ID, mobile, or plan..."
              className="w-full pl-9 pr-3 py-2 text-sm bg-slate-900 text-slate-100 placeholder:text-slate-500 border border-slate-800 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>
          <Link
            to="/recharge"
            className="px-4 py-2 text-sm font-semibold text-white bg-blue-600 rounded-lg hover:bg-blue-500 whitespace-nowrap"
          >
            New Recharge
          </Link>
        </div>
      </div>

      {error && (
        <div className="mt-6 p-4 rounded-lg bg-red-950/60 border border-red-800 text-sm text-red-300">
          {error}
        </div>
      )}

      <div className="mt-6 bg-slate-900 border border-slate-800 rounded-xl overflow-hidden">
        {loading ? (
          <div className="p-6 space-y-3">
            {[1, 2, 3, 4].map((i) => (
              <div key={i} className="h-11 bg-slate-800 rounded animate-pulse" />
            ))}
          </div>
        ) : filtered.length === 0 ? (
          <div className="p-12 text-center">
            <p className="text-base font-semibold text-slate-100">No recharge records found</p>
            <p className="mt-1 text-sm text-slate-400">
              {records.length === 0
                ? 'You have not completed any mobile recharges yet.'
                : 'No transactions matched your search filter.'}
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-950/70 text-xs font-semibold text-slate-400 border-b border-slate-800">
                <tr>
                  <th className="px-4 py-3 whitespace-nowrap">Recharge ID</th>
                  <th className="px-4 py-3 whitespace-nowrap">Mobile Number</th>
                  <th className="px-4 py-3 whitespace-nowrap">Plan Name</th>
                  <th className="px-4 py-3 text-right whitespace-nowrap">Amount</th>
                  <th className="px-4 py-3 whitespace-nowrap">Recharge Date</th>
                  <th className="px-4 py-3 whitespace-nowrap">Expiry Date</th>
                  <th className="px-4 py-3 whitespace-nowrap">Payment Method</th>
                  <th className="px-4 py-3 whitespace-nowrap">Payment Status</th>
                  <th className="px-4 py-3 whitespace-nowrap">Recharge Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800">
                {filtered.map((tx) => (
                  <tr
                    key={tx.rechargeId}
                    onClick={() => setSelectedTx(tx)}
                    className="hover:bg-slate-800/50 cursor-pointer transition-colors"
                  >
                    <td className="px-4 py-3.5 font-mono-tabular text-blue-400 font-medium">
                      #{tx.rechargeId}
                    </td>
                    <td className="px-4 py-3.5 font-mono-tabular text-slate-100">{tx.mobileNumber}</td>
                    <td className="px-4 py-3.5 font-medium text-slate-100">{tx.planName}</td>
                    <td className="px-4 py-3.5 text-right font-mono-tabular font-semibold text-slate-100">
                      ₹{Number(tx.rechargeAmount).toFixed(2)}
                    </td>
                    <td className="px-4 py-3.5 font-mono-tabular text-slate-400 whitespace-nowrap">
                      {tx.rechargeDate}
                    </td>
                    <td className="px-4 py-3.5 font-mono-tabular text-slate-300 whitespace-nowrap">
                      {tx.expiryDate}
                    </td>
                    <td className="px-4 py-3.5 text-slate-300 whitespace-nowrap">{tx.paymentMethod}</td>
                    <td className="px-4 py-3.5">
                      <span className="text-xs font-semibold text-emerald-400">{tx.paymentStatus}</span>
                    </td>
                    <td className="px-4 py-3.5">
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
      </div>

      {selectedTx && (
        <div className="fixed inset-0 z-50 bg-black/70 flex items-center justify-center p-4">
          <div className="bg-slate-900 border border-slate-800 rounded-xl max-w-md w-full p-6">
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <h2 className="text-lg font-bold text-white">
                Transaction #{selectedTx.rechargeId}
              </h2>
              <button
                type="button"
                onClick={() => setSelectedTx(null)}
                aria-label="Close transaction details"
                className="p-1 rounded-lg text-slate-400 hover:bg-slate-800 hover:text-white"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <dl className="mt-4 space-y-2.5 text-sm">
              <div className="flex justify-between">
                <dt className="text-slate-400">Mobile Number</dt>
                <dd className="font-mono-tabular font-medium text-white">{selectedTx.mobileNumber}</dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-slate-400">Plan Name</dt>
                <dd className="font-medium text-white">{selectedTx.planName}</dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-slate-400">Amount</dt>
                <dd className="font-mono-tabular font-semibold text-blue-400">
                  ₹{Number(selectedTx.rechargeAmount).toFixed(2)}
                </dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-slate-400">Recharge Date</dt>
                <dd className="font-mono-tabular text-slate-300">{selectedTx.rechargeDate}</dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-slate-400">Expiry Date</dt>
                <dd className="font-mono-tabular text-white">{selectedTx.expiryDate}</dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-slate-400">Payment Method</dt>
                <dd className="text-slate-200">{selectedTx.paymentMethod}</dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-slate-400">Payment Status</dt>
                <dd className="font-semibold text-emerald-400">{selectedTx.paymentStatus}</dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-slate-400">Recharge Status</dt>
                <dd className="font-semibold text-white">{selectedTx.rechargeStatus}</dd>
              </div>
            </dl>
          </div>
        </div>
      )}
    </div>
  );
}
