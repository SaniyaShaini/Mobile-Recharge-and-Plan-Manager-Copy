import React, { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { Check, CheckCircle2, Copy, CreditCard, Landmark, Printer, Smartphone, Wallet } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { extractApiError } from '../services/apiClient';
import { planService } from '../services/planService';
import { rechargeService } from '../services/rechargeService';
import { Plan, Recharge } from '../types';

const MOBILE_REGEX = /^[6-9]\d{9}$/;
const PAYMENT_METHODS = [
  { label: 'UPI (Academic Demo)', icon: Smartphone },
  { label: 'Debit Card (Simulated)', icon: CreditCard },
  { label: 'Credit Card (Simulated)', icon: CreditCard },
  { label: 'Net Banking (Simulated)', icon: Landmark },
  { label: 'Campus Wallet (Demo)', icon: Wallet },
];

export default function RechargePage() {
  const { subscriber } = useAuth();
  const [searchParams] = useSearchParams();
  const initialPlanId = Number(searchParams.get('planId') || 0);
  const initialMobile = searchParams.get('mobile') || '';

  const [plans, setPlans] = useState<Plan[]>([]);
  const [selectedPlanId, setSelectedPlanId] = useState<number>(initialPlanId);
  const [mobileNumber, setMobileNumber] = useState<string>(initialMobile || subscriber?.mobileNumber || '');
  const [paymentMethod, setPaymentMethod] = useState<string>(PAYMENT_METHODS[0].label);
  const [loadingPlans, setLoadingPlans] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [receipt, setReceipt] = useState<Recharge | null>(null);
  const [copiedId, setCopiedId] = useState(false);

  useEffect(() => {
    if (!initialMobile && subscriber?.mobileNumber && !mobileNumber) {
      setMobileNumber(subscriber.mobileNumber);
    }
  }, [subscriber, mobileNumber, initialMobile]);

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        setLoadingPlans(true);
        const list = await planService.getAll();
        if (active) {
          setPlans(list);
          if (list.length > 0) {
            const exists = list.some((p) => p.planId === initialPlanId);
            setSelectedPlanId(exists ? initialPlanId : list[0].planId);
          }
        }
      } catch (err) {
        if (active) setError(extractApiError(err, 'Failed to load recharge plans.'));
      } finally {
        if (active) setLoadingPlans(false);
      }
    })();
    return () => {
      active = false;
    };
  }, [initialPlanId]);

  const selectedPlan = plans.find((p) => p.planId === selectedPlanId) || null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (!MOBILE_REGEX.test(mobileNumber.trim())) {
      setError('Please enter a valid 10-digit mobile number starting with 6–9.');
      return;
    }
    if (!selectedPlan) {
      setError('Please select a recharge plan.');
      return;
    }

    try {
      setSubmitting(true);
      const created = await rechargeService.create({
        planId: selectedPlan.planId,
        mobileNumber: mobileNumber.trim(),
        paymentMethod,
      });
      setReceipt(created);
    } catch (err) {
      setError(extractApiError(err, 'Recharge failed. Please try again.'));
    } finally {
      setSubmitting(false);
    }
  };

  const handleCopyTxnId = async (id: number) => {
    try {
      await navigator.clipboard.writeText(`#${id}`);
      setCopiedId(true);
      setTimeout(() => setCopiedId(false), 1800);
    } catch {
      // Ignore clipboard failures
    }
  };

  if (receipt) {
    return (
      <div className="max-w-2xl mx-auto px-4 sm:px-6 py-12">
        <div className="bg-white border border-slate-200 rounded-3xl p-8 shadow-xl shadow-slate-900/5">
          <div className="flex items-start justify-between gap-4">
            <div className="flex items-center gap-3 text-emerald-600">
              <CheckCircle2 className="w-8 h-8 shrink-0" />
              <div>
                <h1 className="text-2xl font-bold text-slate-900">Recharge Successful</h1>
                <p className="text-sm text-slate-600">
                  Transaction committed atomically to the MySQL{' '}
                  <span className="font-mono-tabular font-semibold text-slate-800">recharges</span> table.
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => window.print()}
              className="no-print inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-slate-700 border border-slate-300 rounded-xl hover:bg-slate-50"
            >
              <Printer className="w-3.5 h-3.5" />
              Print Receipt
            </button>
          </div>

          <dl className="mt-8 border-t border-b border-slate-200 divide-y divide-slate-100 text-sm">
            <div className="py-3 flex justify-between gap-4 items-center">
              <dt className="text-slate-500">Transaction / Recharge ID</dt>
              <dd className="flex items-center gap-2 font-mono-tabular font-bold text-slate-900">
                #{receipt.rechargeId}
                <button
                  type="button"
                  onClick={() => handleCopyTxnId(receipt.rechargeId)}
                  className="no-print p-1 rounded hover:bg-slate-100 text-slate-400 hover:text-slate-800"
                  title="Copy transaction ID"
                >
                  {copiedId ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                </button>
              </dd>
            </div>
            <div className="py-3 flex justify-between gap-4">
              <dt className="text-slate-500">Mobile Number</dt>
              <dd className="font-mono-tabular font-bold text-slate-900">{receipt.mobileNumber}</dd>
            </div>
            <div className="py-3 flex justify-between gap-4">
              <dt className="text-slate-500">Plan Name</dt>
              <dd className="font-semibold text-slate-900">{receipt.planName}</dd>
            </div>
            <div className="py-3 flex justify-between gap-4">
              <dt className="text-slate-500">Amount Paid (Simulated)</dt>
              <dd className="font-mono-tabular font-bold text-indigo-600">
                ₹{Number(receipt.rechargeAmount).toFixed(2)}
              </dd>
            </div>
            <div className="py-3 flex justify-between gap-4">
              <dt className="text-slate-500">Recharge Date</dt>
              <dd className="font-mono-tabular text-slate-700">{receipt.rechargeDate}</dd>
            </div>
            <div className="py-3 flex justify-between gap-4">
              <dt className="text-slate-500">Plan Expiry Date</dt>
              <dd className="font-mono-tabular font-bold text-slate-900">{receipt.expiryDate}</dd>
            </div>
            <div className="py-3 flex justify-between gap-4">
              <dt className="text-slate-500">Payment Method</dt>
              <dd className="text-slate-700 font-medium">{receipt.paymentMethod}</dd>
            </div>
            <div className="py-3 flex justify-between gap-4">
              <dt className="text-slate-500">Payment &amp; Recharge Status</dt>
              <dd className="font-bold text-emerald-600">
                {receipt.paymentStatus} · {receipt.rechargeStatus}
              </dd>
            </div>
          </dl>

          <div className="no-print mt-6 flex flex-wrap items-center gap-3">
            <Link
              to="/history"
              className="px-5 py-2.5 text-sm font-semibold text-white bg-indigo-600 rounded-xl hover:bg-indigo-700 transition-colors"
            >
              View Recharge History
            </Link>
            <button
              type="button"
              onClick={() => setReceipt(null)}
              className="px-5 py-2.5 text-sm font-semibold text-slate-700 border border-slate-300 rounded-xl hover:bg-slate-50"
            >
              Perform Another Recharge
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-slate-900 tracking-tight">Mobile Recharge Checkout</h1>
        <p className="mt-1.5 text-sm sm:text-base text-slate-600">
          Confirm your mobile number, choose an active MySQL plan, and complete a simulated academic payment.
        </p>
      </div>

      {error && (
        <div className="mb-6 p-4 rounded-xl bg-red-50 border border-red-200 text-sm text-red-700">
          {error}
        </div>
      )}

      {!loadingPlans && plans.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-2xl p-10 text-center">
          <p className="text-base font-bold text-slate-900">No active plans available for recharge</p>
          <p className="mt-1.5 text-sm text-slate-600 max-w-md mx-auto">
            Add at least one active plan via MySQL Workbench or the Admin Console before performing a recharge.
          </p>
          <Link
            to="/plans"
            className="mt-5 inline-flex px-4 py-2 text-sm font-semibold text-white bg-indigo-600 rounded-xl hover:bg-indigo-700"
          >
            Back to Plans
          </Link>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          <form onSubmit={handleSubmit} className="lg:col-span-7 bg-white border border-slate-200 rounded-2xl p-6 sm:p-8 space-y-6 shadow-sm">
            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label htmlFor="rechargeMobile" className="block text-sm font-semibold text-slate-700">
                  Mobile Number
                </label>
                {subscriber && (
                  <button
                    type="button"
                    onClick={() => setMobileNumber(subscriber.mobileNumber)}
                    className="text-xs font-semibold text-indigo-600 hover:underline"
                  >
                    Use my registered number ({subscriber.mobileNumber})
                  </button>
                )}
              </div>
              <input
                id="rechargeMobile"
                type="tel"
                required
                maxLength={10}
                value={mobileNumber}
                onChange={(e) => setMobileNumber(e.target.value.replace(/\D/g, ''))}
                placeholder="10-digit mobile number"
                className="w-full px-3.5 py-2.5 text-sm font-mono-tabular bg-white text-slate-900 placeholder:text-slate-400 border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500"
              />
            </div>

            <div>
              <label htmlFor="rechargePlan" className="block text-sm font-semibold text-slate-700 mb-1.5">
                Select Recharge Plan
              </label>
              {loadingPlans ? (
                <div className="h-10 bg-slate-100 rounded-xl animate-pulse" />
              ) : (
                <select
                  id="rechargePlan"
                  value={selectedPlanId}
                  onChange={(e) => setSelectedPlanId(Number(e.target.value))}
                  className="w-full px-3.5 py-2.5 text-sm bg-white text-slate-900 border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500"
                >
                  {plans.map((p) => (
                    <option key={p.planId} value={p.planId}>
                      {p.planName} — ₹{Number(p.price).toFixed(0)} ({p.validityDays} Days · {p.dataLimit})
                    </option>
                  ))}
                </select>
              )}
            </div>

            <div>
              <label className="block text-sm font-semibold text-slate-700 mb-2">
                Simulated Payment Method (Academic Demonstration)
              </label>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {PAYMENT_METHODS.map(({ label, icon: Icon }) => (
                  <button
                    key={label}
                    type="button"
                    onClick={() => setPaymentMethod(label)}
                    className={`flex items-center gap-2.5 px-3.5 py-2.5 text-left text-sm rounded-xl border transition-colors ${
                      paymentMethod === label
                        ? 'border-indigo-600 bg-indigo-50 text-indigo-800 font-semibold'
                        : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                    }`}
                  >
                    <Icon className="w-4 h-4 shrink-0" />
                    <span className="truncate">{label}</span>
                  </button>
                ))}
              </div>
              <p className="mt-2.5 text-xs text-slate-500">
                Academic demonstration notice: Selecting a payment option records a simulated PAID
                transaction in MySQL without connecting to any external bank or UPI gateway.
              </p>
            </div>

            <button
              type="submit"
              disabled={submitting || loadingPlans || !selectedPlan}
              className="w-full py-3.5 px-4 text-sm font-bold text-white bg-indigo-600 rounded-xl hover:bg-indigo-700 disabled:opacity-60 shadow-sm shadow-indigo-600/20 transition-colors"
            >
              {submitting
                ? 'Processing Atomic MySQL Transaction...'
                : selectedPlan
                  ? `Confirm Recharge · ₹${Number(selectedPlan.price).toFixed(0)}`
                  : 'Confirm Recharge'}
            </button>
          </form>

          {/* Plan Benefits Summary */}
          <aside className="lg:col-span-5">
            <div className="card-elevated rounded-2xl p-6 sm:p-8 sticky top-24">
              <h2 className="text-lg font-bold text-slate-900">Selected Plan Summary</h2>
              {selectedPlan ? (
                <div className="mt-5">
                  <p className="text-xs font-bold text-indigo-600">
                    {selectedPlan.category} · {selectedPlan.validityDays} Days
                  </p>
                  <div className="mt-2 flex items-baseline justify-between gap-4">
                    <p className="text-xl font-bold text-slate-900">{selectedPlan.planName}</p>
                    <p className="text-3xl font-extrabold text-slate-900 font-mono-tabular">
                      ₹{Number(selectedPlan.price).toFixed(0)}
                    </p>
                  </div>
                  <p className="mt-3 text-sm text-slate-600 leading-relaxed">
                    {selectedPlan.description}
                  </p>

                  <dl className="mt-6 pt-5 border-t border-slate-100 space-y-3 text-sm">
                    <div className="flex justify-between gap-4">
                      <dt className="text-slate-500">Data Allowance</dt>
                      <dd className="font-semibold text-slate-900 font-mono-tabular">{selectedPlan.dataLimit}</dd>
                    </div>
                    <div className="flex justify-between gap-4">
                      <dt className="text-slate-500">Calling Benefits</dt>
                      <dd className="font-medium text-slate-800 text-right">{selectedPlan.callingBenefits}</dd>
                    </div>
                    <div className="flex justify-between gap-4">
                      <dt className="text-slate-500">SMS Benefits</dt>
                      <dd className="font-medium text-slate-800 text-right">{selectedPlan.smsBenefits}</dd>
                    </div>
                    <div className="flex justify-between gap-4">
                      <dt className="text-slate-500">Effective Daily Cost</dt>
                      <dd className="font-bold text-emerald-600 font-mono-tabular">
                        ₹{(selectedPlan.price / selectedPlan.validityDays).toFixed(2)}/day
                      </dd>
                    </div>
                  </dl>
                </div>
              ) : (
                <p className="mt-4 text-sm text-slate-500">Loading plan summary...</p>
              )}
            </div>
          </aside>
        </div>
      )}
    </div>
  );
}
