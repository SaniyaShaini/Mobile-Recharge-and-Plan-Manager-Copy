import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Download, Printer, Search, X } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { extractApiError } from '../services/apiClient';
import { rechargeService } from '../services/rechargeService';
import { Recharge } from '../types';

export default function HistoryPage() {
  const { subscriber } = useAuth();
  const [records, setRecords] = useState<Recharge[]>([]);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'ALL' | 'ACTIVE' | 'COMPLETED'>('ALL');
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
    return records.filter((r) => {
      if (statusFilter !== 'ALL' && r.rechargeStatus !== statusFilter) return false;
      if (!q) return true;
      return (
        String(r.rechargeId).includes(q) ||
        r.mobileNumber.includes(q) ||
        (r.planName || '').toLowerCase().includes(q) ||
        r.paymentMethod.toLowerCase().includes(q)
      );
    });
  }, [records, search, statusFilter]);

  const totalSpent = useMemo(
    () => filtered.reduce((acc, r) => acc + Number(r.rechargeAmount || 0), 0),
    [filtered]
  );

  const exportCsv = () => {
    const headers = [
      'Recharge ID',
      'Mobile Number',
      'Plan Name',
      'Amount',
      'Recharge Date',
      'Expiry Date',
      'Payment Method',
      'Payment Status',
      'Recharge Status',
    ];
    const rows = filtered.map((r) => [
      r.rechargeId,
      r.mobileNumber,
      `"${(r.planName || '').replace(/"/g, '""')}"`,
      Number(r.rechargeAmount).toFixed(2),
      `"${r.rechargeDate}"`,
      `"${r.expiryDate}"`,
      `"${r.paymentMethod.replace(/"/g, '""')}"`,
      r.paymentStatus,
      r.rechargeStatus,
    ]);
    const csv = [headers.join(','), ...rows.map((row) => row.join(','))].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `recharge-history-${subscriber?.subscriberId ?? 'export'}.csv`;
    link.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-6 border-b border-slate-200">
        <div>
          <h1 className="text-3xl font-bold text-slate-900 tracking-tight">Recharge History</h1>
          <p className="mt-1.5 text-sm text-slate-600">
            Complete audit log of mobile recharges stored in the MySQL{' '}
            <span className="font-mono-tabular font-semibold text-slate-800">recharges</span> table.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="relative w-64">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Filter ID, mobile, or plan..."
              className="w-full pl-9 pr-3 py-2 text-sm bg-white text-slate-900 placeholder:text-slate-400 border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500"
            />
          </div>
          {filtered.length > 0 && (
            <button
              type="button"
              onClick={exportCsv}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-slate-700 bg-white border border-slate-300 rounded-xl hover:bg-slate-50"
            >
              <Download className="w-3.5 h-3.5" />
              Export CSV
            </button>
          )}
          <Link
            to="/recharge"
            className="px-4 py-2 text-sm font-semibold text-white bg-indigo-600 rounded-xl hover:bg-indigo-700 whitespace-nowrap"
          >
            New Recharge
          </Link>
        </div>
      </div>

      {/* Summary & Status Filter Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-1.5 p-1 bg-white border border-slate-200 rounded-xl w-fit shadow-xs">
          {(['ALL', 'ACTIVE', 'COMPLETED'] as const).map((status) => (
            <button
              key={status}
              type="button"
              onClick={() => setStatusFilter(status)}
              className={`px-3.5 py-1.5 text-xs font-bold rounded-lg transition-colors ${
                statusFilter === status ? 'bg-indigo-600 text-white' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {status}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-5 text-xs text-slate-600">
          <span>
            Showing <strong className="text-slate-900 font-mono-tabular">{filtered.length}</strong> records
          </span>
          <span>
            Filtered Total:{' '}
            <strong className="text-indigo-600 font-mono-tabular">₹{totalSpent.toFixed(2)}</strong>
          </span>
        </div>
      </div>

      {error && (
        <div className="p-4 rounded-xl bg-red-50 border border-red-200 text-sm text-red-700">
          {error}
        </div>
      )}

      <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden shadow-sm">
        {loading ? (
          <div className="p-6 space-y-3">
            {[1, 2, 3, 4].map((i) => (
              <div key={i} className="h-11 bg-slate-100 rounded animate-pulse" />
            ))}
          </div>
        ) : filtered.length === 0 ? (
          <div className="p-12 text-center">
            <p className="text-base font-bold text-slate-900">No recharge records found</p>
            <p className="mt-1 text-sm text-slate-500">
              {records.length === 0
                ? 'You have not completed any mobile recharges yet.'
                : 'No transactions matched your search filter.'}
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-50 text-xs font-bold text-slate-500 border-b border-slate-200">
                <tr>
                  <th className="px-4 py-3 whitespace-nowrap">Recharge ID</th>
                  <th className="px-4 py-3 whitespace-nowrap">Mobile Number</th>
                  <th className="px-4 py-3 whitespace-nowrap">Plan Name</th>
                  <th className="px-4 py-3 text-right whitespace-nowrap">Amount</th>
                  <th className="px-4 py-3 whitespace-nowrap">Recharge Date</th>
                  <th className="px-4 py-3 whitespace-nowrap">Expiry Date</th>
                  <th className="px-4 py-3 whitespace-nowrap">Payment Method</th>
                  <th className="px-4 py-3 whitespace-nowrap">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filtered.map((tx) => (
                  <tr
                    key={tx.rechargeId}
                    onClick={() => setSelectedTx(tx)}
                    className="hover:bg-slate-50 cursor-pointer transition-colors"
                  >
                    <td className="px-4 py-3.5 font-mono-tabular text-indigo-600 font-semibold">
                      #{tx.rechargeId}
                    </td>
                    <td className="px-4 py-3.5 font-mono-tabular font-semibold text-slate-900">{tx.mobileNumber}</td>
                    <td className="px-4 py-3.5 font-semibold text-slate-800">{tx.planName}</td>
                    <td className="px-4 py-3.5 text-right font-mono-tabular font-bold text-slate-900">
                      ₹{Number(tx.rechargeAmount).toFixed(2)}
                    </td>
                    <td className="px-4 py-3.5 font-mono-tabular text-slate-500 whitespace-nowrap">
                      {tx.rechargeDate}
                    </td>
                    <td className="px-4 py-3.5 font-mono-tabular text-slate-700 whitespace-nowrap">
                      {tx.expiryDate}
                    </td>
                    <td className="px-4 py-3.5 text-slate-600 whitespace-nowrap">{tx.paymentMethod}</td>
                    <td className="px-4 py-3.5">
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
      </div>

      {selectedTx && (
        <div className="fixed inset-0 z-50 bg-slate-900/40 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white border border-slate-200 rounded-2xl max-w-md w-full p-6 shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-200 pb-3">
              <h2 className="text-lg font-bold text-slate-900">
                Receipt #{selectedTx.rechargeId}
              </h2>
              <div className="flex items-center gap-2 no-print">
                <button
                  type="button"
                  onClick={() => window.print()}
                  className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100 hover:text-slate-900"
                  title="Print receipt"
                >
                  <Printer className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => setSelectedTx(null)}
                  aria-label="Close transaction details"
                  className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100 hover:text-slate-900"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>
            <dl className="mt-4 space-y-2.5 text-sm">
              <div className="flex justify-between">
                <dt className="text-slate-500">Mobile Number</dt>
                <dd className="font-mono-tabular font-semibold text-slate-900">{selectedTx.mobileNumber}</dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-slate-500">Plan Name</dt>
                <dd className="font-semibold text-slate-900">{selectedTx.planName}</dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-slate-500">Amount</dt>
                <dd className="font-mono-tabular font-bold text-indigo-600">
                  ₹{Number(selectedTx.rechargeAmount).toFixed(2)}
                </dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-slate-500">Recharge Date</dt>
                <dd className="font-mono-tabular text-slate-700">{selectedTx.rechargeDate}</dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-slate-500">Expiry Date</dt>
                <dd className="font-mono-tabular font-semibold text-slate-900">{selectedTx.expiryDate}</dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-slate-500">Payment Method</dt>
                <dd className="text-slate-700">{selectedTx.paymentMethod}</dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-slate-500">Payment Status</dt>
                <dd className="font-bold text-emerald-600">{selectedTx.paymentStatus}</dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-slate-500">Recharge Status</dt>
                <dd className="font-bold text-slate-900">{selectedTx.rechargeStatus}</dd>
              </div>
            </dl>
          </div>
        </div>
      )}
    </div>
  );
}
