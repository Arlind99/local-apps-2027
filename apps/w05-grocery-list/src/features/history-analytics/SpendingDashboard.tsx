import { useLanguage } from '@local-apps/ui';
import { BarChart3, PieChart as PieIcon, Store, TrendingUp } from 'lucide-react';
import { useMemo } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import type { Currency, ShoppingCart } from '../../db';
import { formatCurrency, roundMoney } from '../../utils/grocery';

interface SpendingDashboardProps {
  carts: ShoppingCart[];
  currency: Currency;
  getCategoryLabel: (key: string) => string;
}

const PIE_COLORS = [
  '#10b981',
  '#0ea5e9',
  '#6366f1',
  '#f59e0b',
  '#ef4444',
  '#8b5cf6',
  '#06b6d4',
  '#ec4899',
  '#64748b',
];

export default function SpendingDashboard({
  carts,
  currency,
  getCategoryLabel,
}: SpendingDashboardProps) {
  const { language } = useLanguage();
  const isSq = language === 'sq';

  const { monthlyData, categoryData, storeData, totals } = useMemo(() => {
    const byMonth = new Map<string, { estimated: number; actual: number }>();
    const byCat = new Map<string, number>();
    const byStore = new Map<string, { spent: number; trips: number }>();

    let totalEstimated = 0;
    let totalActual = 0;

    for (const cart of carts) {
      const monthKey = (cart.completedAt || '').slice(0, 7) || 'N/A';
      const est = cart.estimatedTotal ?? 0;
      const act = cart.actualTotal ?? est;
      totalEstimated += est;
      totalActual += act;

      const m = byMonth.get(monthKey) ?? { estimated: 0, actual: 0 };
      m.estimated = roundMoney(m.estimated + est);
      m.actual = roundMoney(m.actual + act);
      byMonth.set(monthKey, m);

      const store = cart.storeName?.trim() || (isSq ? 'Pa market' : 'Unspecified');
      const s = byStore.get(store) ?? { spent: 0, trips: 0 };
      s.spent = roundMoney(s.spent + act);
      s.trips += 1;
      byStore.set(store, s);

      for (const item of cart.items) {
        const line = roundMoney((item.quantity || 0) * (item.estimatedPrice || 0));
        byCat.set(item.category, roundMoney((byCat.get(item.category) ?? 0) + line));
      }
    }

    return {
      monthlyData: Array.from(byMonth.entries())
        .sort((a, b) => a[0].localeCompare(b[0]))
        .slice(-6)
        .map(([month, v]) => ({ month, ...v })),
      categoryData: Array.from(byCat.entries())
        .filter(([, value]) => value > 0)
        .sort((a, b) => b[1] - a[1])
        .map(([key, value]) => ({ name: getCategoryLabel(key), value })),
      storeData: Array.from(byStore.entries())
        .sort((a, b) => b[1].spent - a[1].spent)
        .slice(0, 6)
        .map(([store, v]) => ({ store, ...v })),
      totals: {
        estimated: roundMoney(totalEstimated),
        actual: roundMoney(totalActual),
        trips: carts.length,
        avgTrip: carts.length > 0 ? roundMoney(totalActual / carts.length) : 0,
      },
    };
  }, [carts, getCategoryLabel, isSq]);

  if (carts.length === 0) {
    return (
      <div className="rounded-3xl border border-dashed border-zinc-300 p-10 text-center dark:border-zinc-800">
        <BarChart3 className="mx-auto mb-2 h-10 w-10 text-emerald-500/60" />
        <h3 className="text-base font-bold">
          {isSq ? 'Nuk ka ende shporta të arkivuara' : 'No archived carts yet'}
        </h3>
        <p className="mt-1 text-xs text-zinc-500">
          {isSq
            ? 'Përfundo dhe arkivo blerjen e parë për të parë grafikët e shpenzimeve.'
            : 'Finish and archive your first cart to unlock spending analytics.'}
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-5">
      {/* KPI Cards */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <div className="rounded-2xl border border-zinc-200 bg-white p-4 dark:border-zinc-800 dark:bg-zinc-900">
          <p className="text-xs text-zinc-500">
            {isSq ? 'Totali Real' : 'Total Actual'}
          </p>
          <p className="mt-1 text-lg font-bold text-emerald-600 tabular-nums dark:text-emerald-400">
            {formatCurrency(totals.actual, currency, language)}
          </p>
        </div>
        <div className="rounded-2xl border border-zinc-200 bg-white p-4 dark:border-zinc-800 dark:bg-zinc-900">
          <p className="text-xs text-zinc-500">
            {isSq ? 'Totali i Vlerësuar' : 'Total Estimated'}
          </p>
          <p className="mt-1 text-lg font-bold tabular-nums">
            {formatCurrency(totals.estimated, currency, language)}
          </p>
        </div>
        <div className="rounded-2xl border border-zinc-200 bg-white p-4 dark:border-zinc-800 dark:bg-zinc-900">
          <p className="text-xs text-zinc-500">
            {isSq ? 'Blerje të Kryera' : 'Completed Trips'}
          </p>
          <p className="mt-1 text-lg font-bold tabular-nums">{totals.trips}</p>
        </div>
        <div className="rounded-2xl border border-zinc-200 bg-white p-4 dark:border-zinc-800 dark:bg-zinc-900">
          <p className="text-xs text-zinc-500">
            {isSq ? 'Mesatarja / Shportë' : 'Average / Trip'}
          </p>
          <p className="mt-1 text-lg font-bold tabular-nums">
            {formatCurrency(totals.avgTrip, currency, language)}
          </p>
        </div>
      </div>

      {/* Monthly Bar Chart: Estimated vs Actual */}
      <div className="rounded-2xl border border-zinc-200 bg-white p-4 dark:border-zinc-800 dark:bg-zinc-900">
        <h3 className="mb-3 flex items-center gap-2 text-sm font-bold">
          <TrendingUp className="h-4 w-4 text-emerald-500" />
          {isSq
            ? 'Shpenzimet Mujore (Vlerësuar vs. Real)'
            : 'Monthly Spending (Estimated vs Actual)'}
        </h3>
        <div className="h-64 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={monthlyData}>
              <CartesianGrid strokeDasharray="3 3" opacity={0.15} />
              <XAxis dataKey="month" fontSize={12} />
              <YAxis fontSize={12} />
              <Tooltip />
              <Legend />
              <Bar
                dataKey="estimated"
                name={isSq ? 'Vlerësuar' : 'Estimated'}
                fill="#0ea5e9"
                radius={[6, 6, 0, 0]}
              />
              <Bar
                dataKey="actual"
                name={isSq ? 'Real' : 'Actual'}
                fill="#10b981"
                radius={[6, 6, 0, 0]}
              />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        {/* Category Pie Chart */}
        <div className="rounded-2xl border border-zinc-200 bg-white p-4 dark:border-zinc-800 dark:bg-zinc-900">
          <h3 className="mb-3 flex items-center gap-2 text-sm font-bold">
            <PieIcon className="h-4 w-4 text-emerald-500" />
            {isSq ? 'Shpenzimet sipas Kategorisë' : 'Spending by Category'}
          </h3>
          <div className="h-60 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={categoryData}
                  dataKey="value"
                  nameKey="name"
                  cx="50%"
                  cy="50%"
                  outerRadius={80}
                  label
                >
                  {categoryData.map((_, idx) => (
                    <Cell
                      key={idx}
                      fill={PIE_COLORS[idx % PIE_COLORS.length]}
                    />
                  ))}
                </Pie>
                <Tooltip />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Store Breakdown */}
        <div className="rounded-2xl border border-zinc-200 bg-white p-4 dark:border-zinc-800 dark:bg-zinc-900">
          <h3 className="mb-3 flex items-center gap-2 text-sm font-bold">
            <Store className="h-4 w-4 text-emerald-500" />
            {isSq ? 'Shpenzimet sipas Marketeve' : 'Spending by Store'}
          </h3>
          <div className="space-y-2.5">
            {storeData.map((row) => (
              <div
                key={row.store}
                className="flex items-center justify-between rounded-xl border border-zinc-100 px-3 py-2 text-sm dark:border-zinc-800"
              >
                <div>
                  <p className="font-semibold">{row.store}</p>
                  <p className="text-xs text-zinc-500">
                    {row.trips} {isSq ? 'blerje' : 'trips'}
                  </p>
                </div>
                <span className="font-bold text-emerald-600 tabular-nums dark:text-emerald-400">
                  {formatCurrency(row.spent, currency, language)}
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
