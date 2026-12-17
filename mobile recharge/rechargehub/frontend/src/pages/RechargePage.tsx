import React, { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { CheckCircle2 } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { extractApiError } from '../services/apiClient';
import { planService } from '../services/planService';
import { rechargeService } from '../services/rechargeService';
import { Plan, Recharge } from '../types';

const MOBILE_REGEX = /^[6-9]\d{9}$/;
const PAYMENT_METHODS = [
  'UPI (Academic Demo)',
  'Debit Card (Simulated)',
  'Credit Card (Simulated)',
  'Net Banking (Simulated)',
  'Campus Wallet (Demo)',
];

export default function RechargePage() {
  const { subscriber } = useAuth();
  const [searchParams] = useSearchParams();
  const initialPlanId = Number(searchParams.get('planId') || 0);

  const [plans, setPlans] = useState<Plan[]>([]);
  const [selectedPlanId, setSelectedPlanId] = useState<number>(initialPlanId);
  const [mobileNumber, setMobileNumber] = useState<string>(subscriber?.mobileNumber || '');
  const [paymentMethod, setPaymentMethod] = useState<string>(PAYMENT_METHODS[0]);
  const [loadingPlans, setLoadingPlans] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [receipt, setReceipt] = useState<Recharge | null>(null);

  useEffect(() => {
    if (subscriber?.mobileNumber && !mobileNumber) {
      setMobileNumber(subscriber.mobileNumber);
    }
  }, [subscriber, mobileNumber]);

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

  if (receipt) {
    return (
      <div className="max-w-2xl mx-auto px-4 sm:px-6 py-12">
        <div className="bg-slate-900 border border-slate-800 rounded-xl p-8">
          <div className="flex items-center gap-3 text-emerald-400">
            <CheckCircle2 className="w-7 h-7 shrink-0" />
            <div>
              <h1 className="text-2xl font-bold text-white">Recharge Successful</h1>
              <p className="text-sm text-slate-400">
                Your simulated academic recharge has been saved to the <span className="font-mono-tabular text-slate-200">recharges</span> table.
              </p>
            </div>
          </div>

          <dl className="mt-8 border-t border-b border-slate-800 divide-y divide-slate-800 text-sm">
            <div className="py-3 flex justify-between gap-4">
              <dt className="text-slate-400">Transaction / Recharge ID</dt>
              <dd className="font-mono-tabular font-semibold text-white">#{receipt.rechargeId}</dd>
            </div>
            <div className="py-3 flex justify-between gap-4">
              <dt className="text-slate-400">Mobile Number</dt>
              <dd className="font-mono-tabular font-semibold text-white">{receipt.mobileNumber}</dd>
            </div>
            <div className="py-3 flex justify-between gap-4">
              <dt className="text-slate-400">Plan Name</dt>
              <dd className="font-medium text-white">{receipt.planName}</dd>
            </div>
            <div className="py-3 flex justify-between gap-4">
              <dt className="text-slate-400">Amount Paid (Simulated)</dt>
              <dd className="font-mono-tabular font-bold text-blue-400">
                ₹{Number(receipt.rechargeAmount).toFixed(2)}
              </dd>
            </div>
            <div className="py-3 flex justify-between gap-4">
              <dt className="text-slate-400">Recharge Date</dt>
              <dd className="font-mono-tabular text-slate-300">{receipt.rechargeDate}</dd>
            </div>
            <div className="py-3 flex justify-between gap-4">
              <dt className="text-slate-400">Plan Expiry Date</dt>
              <dd className="font-mono-tabular font-semibold text-white">{receipt.expiryDate}</dd>
            </div>
            <div className="py-3 flex justify-between gap-4">
              <dt className="text-slate-400">Payment Method</dt>
              <dd className="text-slate-200">{receipt.paymentMethod}</dd>
            </div>
            <div className="py-3 flex justify-between gap-4">
              <dt className="text-slate-400">Payment &amp; Recharge Status</dt>
              <dd className="font-semibold text-emerald-400">
                {receipt.paymentStatus} · {receipt.rechargeStatus}
              </dd>
            </div>
          </dl>

          <div className="mt-6 flex flex-wrap items-center gap-3">
            <Link
              to="/history"
              className="px-5 py-2.5 text-sm font-semibold text-white bg-blue-600 rounded-lg hover:bg-blue-500 transition-colors"
            >
              View Recharge History
            </Link>
            <button
              type="button"
              onClick={() => setReceipt(null)}
              className="px-5 py-2.5 text-sm font-medium text-slate-200 border border-slate-700 rounded-lg hover:bg-slate-800"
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
        <h1 className="text-3xl font-bold text-white tracking-tight">Mobile Recharge</h1>
        <p className="mt-1.5 text-sm sm:text-base text-slate-400">
          Select your mobile number, choose an active plan, and complete a simulated academic payment.
        </p>
      </div>

      {error && (
        <div className="mb-6 p-4 rounded-lg bg-red-950/60 border border-red-800 text-sm text-red-300">
          {error}
        </div>
      )}

      {!loadingPlans && plans.length === 0 ? (
        <div className="bg-slate-900 border border-slate-800 rounded-xl p-10 text-center">
          <p className="text-base font-semibold text-slate-100">No active plans available for recharge</p>
          <p className="mt-1.5 text-sm text-slate-400 max-w-md mx-auto">
            Add at least one active plan via MySQL Workbench or the Admin Console before performing a recharge.
          </p>
          <Link
            to="/plans"
            className="mt-5 inline-flex px-4 py-2 text-sm font-semibold text-white bg-blue-600 rounded-lg hover:bg-blue-500"
          >
            Back to Plans
          </Link>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          <form onSubmit={handleSubmit} className="lg:col-span-7 bg-slate-900 border border-slate-800 rounded-xl p-6 sm:p-8 space-y-6">
            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label htmlFor="rechargeMobile" className="block text-sm font-medium text-slate-300">
                  Mobile Number
                </label>
                {subscriber && (
                  <button
                    type="button"
                    onClick={() => setMobileNumber(subscriber.mobileNumber)}
                    className="text-xs font-medium text-blue-400 hover:underline"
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
                className="w-full px-3.5 py-2.5 text-sm font-mono-tabular bg-slate-950 text-slate-100 placeholder:text-slate-500 border border-slate-800 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>

            <div>
              <label htmlFor="rechargePlan" className="block text-sm font-medium text-slate-300 mb-1.5">
                Select Recharge Plan
              </label>
              {loadingPlans ? (
                <div className="h-10 bg-slate-800 rounded-lg animate-pulse" />
              ) : (
                <select
                  id="rechargePlan"
                  value={selectedPlanId}
                  onChange={(e) => setSelectedPlanId(Number(e.target.value))}
                  className="w-full px-3.5 py-2.5 text-sm bg-slate-950 text-slate-100 border border-slate-800 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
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
              <label className="block text-sm font-medium text-slate-300 mb-2">
                Simulated Payment Method (Academic Demonstration)
              </label>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {PAYMENT_METHODS.map((method) => (
                  <button
                    key={method}
                    type="button"
                    onClick={() => setPaymentMethod(method)}
                    className={`px-3.5 py-2.5 text-left text-sm rounded-lg border transition-colors ${
                      paymentMethod === method
                        ? 'border-blue-500 bg-blue-600/20 text-blue-300 font-medium'
                        : 'border-slate-800 bg-slate-950 text-slate-300 hover:bg-slate-800'
                    }`}
                  >
                    {method}
                  </button>
                ))}
              </div>
              <p className="mt-2.5 text-xs text-slate-500">
                Academic demonstration notice: Selecting a payment option records a simulated PAID
                transaction without connecting to any external bank or UPI gateway.
              </p>
            </div>

            <button
              type="submit"
              disabled={submitting || loadingPlans || !selectedPlan}
              className="w-full py-3 px-4 text-sm font-semibold text-white bg-blue-600 rounded-lg hover:bg-blue-500 disabled:opacity-60 transition-colors"
            >
              {submitting
                ? 'Processing Simulated Recharge...'
                : selectedPlan
                  ? `Confirm Recharge · ₹${Number(selectedPlan.price).toFixed(0)}`
                  : 'Confirm Recharge'}
            </button>
          </form>

          {/* Plan Benefits Summary */}
          <aside className="lg:col-span-5">
            <div className="bg-slate-900 border border-slate-800 rounded-xl p-6 sm:p-8">
              <h2 className="text-lg font-bold text-white">Selected Plan Summary</h2>
              {selectedPlan ? (
                <div className="mt-5">
                  <p className="text-xs text-slate-400">
                    {selectedPlan.category} · {selectedPlan.validityDays} Days
                  </p>
                  <div className="mt-2 flex items-baseline justify-between gap-4">
                    <p className="text-xl font-bold text-white">{selectedPlan.planName}</p>
                    <p className="text-3xl font-bold text-blue-400 font-mono-tabular">
                      ₹{Number(selectedPlan.price).toFixed(0)}
                    </p>
                  </div>
                  <p className="mt-3 text-sm text-slate-400 leading-relaxed">
                    {selectedPlan.description}
                  </p>

                  <dl className="mt-6 pt-5 border-t border-slate-800 space-y-3 text-sm">
                    <div className="flex justify-between gap-4">
                      <dt className="text-slate-400">Data Allowance</dt>
                      <dd className="font-medium text-slate-100 font-mono-tabular">{selectedPlan.dataLimit}</dd>
                    </div>
                    <div className="flex justify-between gap-4">
                      <dt className="text-slate-400">Calling Benefits</dt>
                      <dd className="font-medium text-slate-100 text-right">{selectedPlan.callingBenefits}</dd>
                    </div>
                    <div className="flex justify-between gap-4">
                      <dt className="text-slate-400">SMS Benefits</dt>
                      <dd className="font-medium text-slate-100 text-right">{selectedPlan.smsBenefits}</dd>
                    </div>
                    <div className="flex justify-between gap-4">
                      <dt className="text-slate-400">Validity Period</dt>
                      <dd className="font-medium text-slate-100 font-mono-tabular">{selectedPlan.validityDays} Days</dd>
                    </div>
                  </dl>
                </div>
              ) : (
                <p className="mt-4 text-sm text-slate-400">Loading plan summary...</p>
              )}
            </div>
          </aside>
        </div>
      )}
    </div>
  );
}
