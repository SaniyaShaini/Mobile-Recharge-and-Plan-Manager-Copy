import { Plan } from '../types';

interface PlanCardProps {
  plan: Plan;
  onSelect: (plan: Plan) => void;
  actionLabel?: string;
}

export default function PlanCard({ plan, onSelect, actionLabel = 'Recharge Now' }: PlanCardProps) {
  return (
    <article className="bg-slate-900 border border-slate-800 rounded-xl p-6 flex flex-col justify-between transition-colors hover:border-blue-500/60">
      <div>
        <div className="flex items-center justify-between gap-2 text-xs text-slate-400">
          <span>{plan.category}</span>
          <span className="font-mono-tabular">{plan.validityDays} Days Validity</span>
        </div>

        <div className="mt-3 flex items-baseline justify-between gap-4">
          <h3 className="text-lg font-bold text-slate-100 leading-snug">{plan.planName}</h3>
          <span className="text-2xl font-bold text-blue-400 font-mono-tabular shrink-0">
            ₹{Number(plan.price).toFixed(0)}
          </span>
        </div>

        <p className="mt-2.5 text-sm text-slate-400 leading-relaxed line-clamp-2">
          {plan.description}
        </p>

        <dl className="mt-5 pt-4 border-t border-slate-800 space-y-2.5 text-sm">
          <div className="flex items-center justify-between gap-3">
            <dt className="text-slate-400">Data</dt>
            <dd className="font-medium text-slate-100 font-mono-tabular text-right">{plan.dataLimit}</dd>
          </div>
          <div className="flex items-center justify-between gap-3">
            <dt className="text-slate-400">Calling</dt>
            <dd className="font-medium text-slate-100 text-right">{plan.callingBenefits}</dd>
          </div>
          <div className="flex items-center justify-between gap-3">
            <dt className="text-slate-400">SMS</dt>
            <dd className="font-medium text-slate-100 text-right">{plan.smsBenefits}</dd>
          </div>
        </dl>
      </div>

      <button
        type="button"
        onClick={() => onSelect(plan)}
        className="mt-6 w-full py-2.5 px-4 text-sm font-semibold text-white bg-blue-600 rounded-lg hover:bg-blue-500 transition-colors whitespace-nowrap"
      >
        {actionLabel}
      </button>
    </article>
  );
}
