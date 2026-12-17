import { ArrowRight, Clock, MessageSquare, PhoneCall, Sparkles, Wifi } from 'lucide-react';
import { Plan } from '../types';

interface PlanCardProps {
  plan: Plan;
  onSelect: (plan: Plan) => void;
  actionLabel?: string;
  compared?: boolean;
  onToggleCompare?: (plan: Plan) => void;
  featured?: boolean;
}

const CATEGORY_STYLES: Record<string, string> = {
  'Popular Plans': 'bg-orange-50 text-orange-700 border-orange-200',
  'Unlimited Plans': 'bg-indigo-50 text-indigo-700 border-indigo-200',
  'Data Plans': 'bg-emerald-50 text-emerald-700 border-emerald-200',
  'Long Validity Plans': 'bg-sky-50 text-sky-700 border-sky-200',
};

export default function PlanCard({
  plan,
  onSelect,
  actionLabel = 'Recharge Now',
  compared = false,
  onToggleCompare,
  featured = false,
}: PlanCardProps) {
  const dailyRate = plan.validityDays > 0 ? plan.price / plan.validityDays : plan.price;
  const badgeStyle =
    CATEGORY_STYLES[plan.category] || 'bg-slate-100 text-slate-700 border-slate-200';

  return (
    <article
      className={`group relative rounded-2xl p-6 flex flex-col justify-between transition-all duration-200 bg-white border ${
        compared
          ? 'border-indigo-600 ring-2 ring-indigo-600/15 shadow-lg shadow-indigo-950/5'
          : featured
            ? 'border-indigo-200 shadow-md shadow-indigo-950/5 hover:border-indigo-400 hover:-translate-y-0.5 hover:shadow-xl'
            : 'border-slate-200 shadow-sm hover:border-indigo-300 hover:-translate-y-0.5 hover:shadow-lg hover:shadow-slate-900/5'
      }`}
    >
      <div>
        <div className="flex items-center justify-between gap-2">
          <span className={`px-2.5 py-1 rounded-full text-[11px] font-bold border ${badgeStyle}`}>
            {plan.category}
          </span>
          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-slate-100 text-xs font-mono-tabular font-semibold text-slate-700">
            <Clock className="w-3.5 h-3.5 text-slate-500" />
            {plan.validityDays} Days
          </span>
        </div>

        <div className="mt-4 flex items-start justify-between gap-4">
          <div>
            {featured && (
              <span className="inline-flex items-center gap-1 text-[11px] font-bold text-orange-600 mb-1">
                <Sparkles className="w-3 h-3" />
                Top Choice
              </span>
            )}
            <h3 className="text-lg font-bold text-slate-900 leading-snug">
              {plan.planName}
            </h3>
          </div>
          <div className="text-right shrink-0">
            <span className="text-3xl font-extrabold text-slate-900 font-mono-tabular">
              ₹{Number(plan.price).toFixed(0)}
            </span>
            <p className="text-[11px] font-mono-tabular font-semibold text-emerald-600">
              ₹{dailyRate.toFixed(1)}/day
            </p>
          </div>
        </div>

        <p className="mt-2.5 text-sm text-slate-600 leading-relaxed line-clamp-2">
          {plan.description}
        </p>

        <dl className="mt-5 pt-4 border-t border-slate-100 space-y-2.5 text-sm">
          <div className="flex items-center justify-between gap-3">
            <dt className="inline-flex items-center gap-2 text-slate-500">
              <span className="p-1 rounded-md bg-indigo-50 text-indigo-600">
                <Wifi className="w-3.5 h-3.5" />
              </span>
              Data
            </dt>
            <dd className="font-bold text-slate-900 font-mono-tabular text-right">
              {plan.dataLimit}
            </dd>
          </div>
          <div className="flex items-center justify-between gap-3">
            <dt className="inline-flex items-center gap-2 text-slate-500">
              <span className="p-1 rounded-md bg-emerald-50 text-emerald-600">
                <PhoneCall className="w-3.5 h-3.5" />
              </span>
              Calling
            </dt>
            <dd className="font-medium text-slate-700 text-right">{plan.callingBenefits}</dd>
          </div>
          <div className="flex items-center justify-between gap-3">
            <dt className="inline-flex items-center gap-2 text-slate-500">
              <span className="p-1 rounded-md bg-orange-50 text-orange-600">
                <MessageSquare className="w-3.5 h-3.5" />
              </span>
              SMS
            </dt>
            <dd className="font-medium text-slate-700 text-right">{plan.smsBenefits}</dd>
          </div>
        </dl>
      </div>

      <div className="mt-6 flex items-center gap-2">
        <button
          type="button"
          onClick={() => onSelect(plan)}
          className="flex-1 inline-flex items-center justify-center gap-1.5 py-2.5 px-4 text-sm font-semibold text-white bg-indigo-600 rounded-xl hover:bg-indigo-700 shadow-sm shadow-indigo-600/20 transition-colors whitespace-nowrap"
        >
          {actionLabel}
          <ArrowRight className="w-3.5 h-3.5" />
        </button>
        {onToggleCompare && (
          <button
            type="button"
            onClick={() => onToggleCompare(plan)}
            className={`px-3 py-2.5 text-xs font-semibold rounded-xl border transition-colors whitespace-nowrap ${
              compared
                ? 'border-indigo-600 bg-indigo-50 text-indigo-700'
                : 'border-slate-200 text-slate-600 hover:bg-slate-50 hover:text-slate-900'
            }`}
          >
            {compared ? 'Added' : 'Compare'}
          </button>
        )}
      </div>
    </article>
  );
}
