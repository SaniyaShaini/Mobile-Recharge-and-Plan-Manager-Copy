import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowRight, Database, Smartphone } from 'lucide-react';
import PlanCard from '../components/PlanCard';
import { planService } from '../services/planService';
import { extractApiError } from '../services/apiClient';
import { Plan } from '../types';
import { useAuth } from '../context/AuthContext';

export default function HomePage() {
  const [plans, setPlans] = useState<Plan[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [heroImgFailed, setHeroImgFailed] = useState(false);
  const { isAuthenticated, role } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        setLoading(true);
        const allPlans = await planService.getAll();
        if (active) {
          setPlans(allPlans.slice(0, 3));
        }
      } catch (err) {
        if (active) setError(extractApiError(err, 'Unable to load plans.'));
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, []);

  const handleSelectPlan = (plan: Plan) => {
    navigate(`/recharge?planId=${plan.planId}`);
  };

  return (
    <div className="bg-slate-950 text-slate-100">
      {/* Hero Section */}
      <section className="border-b border-slate-800 bg-slate-950">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 lg:py-20">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-stretch">
            <div className="lg:col-span-6 flex flex-col justify-center">
              <p className="text-sm font-medium text-blue-400 mb-3 tracking-wide">
                Utility and Campus Life · Subscriber &amp; Admin Portal
              </p>
              <h1
                className="font-extrabold tracking-tight text-white leading-[1.08]"
                style={{ fontSize: 'clamp(2.25rem, 4vw, 3.5rem)', textWrap: 'balance' }}
              >
                Mobile Recharge and Plan Manager
              </h1>
              <p className="mt-5 text-base sm:text-lg text-slate-300 leading-relaxed max-w-xl">
                Register subscriber accounts, manage custom tariff plans directly from the database
                or Admin Console, process instant recharges, and track your transaction history.
              </p>

              <div className="mt-8 flex flex-wrap items-center gap-4">
                <Link
                  to="/plans"
                  className="inline-flex items-center gap-2 px-6 py-3 text-sm font-semibold text-white bg-blue-600 rounded-lg hover:bg-blue-500 transition-colors whitespace-nowrap"
                >
                  Browse Recharge Plans
                  <ArrowRight className="w-4 h-4" />
                </Link>
                {!isAuthenticated ? (
                  <Link
                    to="/register"
                    className="inline-flex items-center px-5 py-3 text-sm font-semibold text-slate-200 bg-slate-900 border border-slate-700 rounded-lg hover:bg-slate-800 transition-colors whitespace-nowrap"
                  >
                    Subscriber Registration
                  </Link>
                ) : (
                  <Link
                    to={role === 'ADMIN' ? '/admin/dashboard' : '/dashboard'}
                    className="inline-flex items-center px-5 py-3 text-sm font-semibold text-slate-200 bg-slate-900 border border-slate-700 rounded-lg hover:bg-slate-800 transition-colors whitespace-nowrap"
                  >
                    Go to Dashboard
                  </Link>
                )}
              </div>
            </div>

            <div className="lg:col-span-6">
              <div className="relative h-full min-h-[280px] lg:min-h-[380px] rounded-xl overflow-hidden border border-slate-800 bg-slate-900">
                {!heroImgFailed ? (
                  <>
                    <img
                      src="/src/assets/images/hero_mobile_recharge_dark_1797403622080.jpg"
                      alt="Subscriber managing mobile connectivity on a smartphone"
                      referrerPolicy="no-referrer"
                      onError={() => setHeroImgFailed(true)}
                      className="w-full h-full object-cover opacity-90"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-slate-950/70 via-slate-950/15 to-transparent" />
                  </>
                ) : (
                  <div className="w-full h-full flex flex-col items-center justify-center p-8 text-slate-400 bg-slate-900">
                    <Smartphone className="w-12 h-12 text-blue-400 mb-3" />
                    <p className="text-sm font-medium text-slate-200">Mobile Recharge &amp; Plans</p>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Active Recharge Plans */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
          <div>
            <h2 className="text-2xl sm:text-3xl font-bold text-white tracking-tight">
              Active Recharge Plans
            </h2>
            <p className="mt-1.5 text-sm sm:text-base text-slate-400">
              Loaded dynamically from the <span className="font-mono-tabular text-slate-300">plans</span> table.
            </p>
          </div>
          <Link
            to="/plans"
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-blue-400 hover:text-blue-300 whitespace-nowrap"
          >
            View plans catalog
            <ArrowRight className="w-4 h-4" />
          </Link>
        </div>

        {loading && (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {[1, 2, 3].map((i) => (
              <div key={i} className="h-72 rounded-xl bg-slate-900 border border-slate-800 animate-pulse p-6" />
            ))}
          </div>
        )}

        {!loading && error && (
          <div className="p-4 rounded-lg bg-red-950/60 border border-red-800 text-sm text-red-300">
            {error}
          </div>
        )}

        {!loading && !error && plans.length === 0 && (
          <div className="p-10 rounded-xl bg-slate-900 border border-slate-800 text-center">
            <Database className="w-8 h-8 text-blue-400 mx-auto mb-3" />
            <p className="text-base font-semibold text-slate-100">No recharge plans added yet</p>
            <p className="mt-1.5 text-sm text-slate-400 max-w-md mx-auto">
              The <span className="font-mono-tabular text-slate-200">plans</span> table is currently empty.
              Add plans via the Admin Console or directly in MySQL Workbench to populate plan cards and tables.
            </p>
            <div className="mt-5 flex flex-wrap justify-center gap-3">
              <Link
                to="/admin/login"
                className="px-4 py-2 text-sm font-semibold text-white bg-blue-600 rounded-lg hover:bg-blue-500 transition-colors"
              >
                Open Admin Console to Add Plans
              </Link>
              <Link
                to="/plans"
                className="px-4 py-2 text-sm font-medium text-slate-200 border border-slate-700 rounded-lg hover:bg-slate-800 transition-colors"
              >
                View Plans Table
              </Link>
            </div>
          </div>
        )}

        {!loading && !error && plans.length > 0 && (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {plans.map((plan) => (
              <PlanCard key={plan.planId} plan={plan} onSelect={handleSelectPlan} />
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
