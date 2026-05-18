import { useState, useEffect, useMemo } from 'react';
import {
  ComposedChart, Bar, Line, XAxis, YAxis, CartesianGrid, Tooltip,
  Legend, ResponsiveContainer, BarChart,
} from 'recharts';
import { api } from '../lib/api';
import { LoadingPage } from '../components/ui/Loading';
import ErrorState from '../components/ui/ErrorState';
import Badge from '../components/ui/Badge';

const MONTHS = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
const EXPENSE_CATS = ['G&A','R&M','Admin','Utilities'];
const EXPENSE_COLORS = { 'G&A': '#7C3AED', 'R&M': '#DB2777', 'Admin': '#D97706', 'Utilities': '#0891B2' };

function fmt(n) {
  if (n == null) return '—';
  if (Math.abs(n) >= 1000000) return `$${(n / 1000000).toFixed(1)}M`;
  if (Math.abs(n) >= 1000) return `$${(n / 1000).toFixed(0)}K`;
  return `$${Math.round(n)}`;
}

function pct(actual, budget) {
  if (!budget) return 0;
  return Math.round(((actual - budget) / budget) * 100 * 10) / 10;
}

function currencyTick(v) {
  if (Math.abs(v) >= 1000000) return `$${(v/1000000).toFixed(1)}M`;
  if (Math.abs(v) >= 1000) return `$${(v/1000).toFixed(0)}K`;
  return `$${v}`;
}

function CustomTooltip({ active, payload, label }) {
  if (!active || !payload?.length) return null;
  return (
    <div className="bg-white border border-gray-200 rounded-lg shadow-lg p-3 text-sm min-w-[180px]">
      <p className="font-semibold text-gray-900 mb-2">{label}</p>
      {payload.map(p => (
        <div key={p.dataKey} className="flex items-center justify-between gap-4 mb-1">
          <div className="flex items-center gap-1.5">
            <div className="w-2.5 h-2.5 rounded-sm" style={{ backgroundColor: p.fill || p.color }} />
            <span className="text-gray-600 text-xs">{p.name}</span>
          </div>
          <span className="font-medium text-gray-900 text-xs">{fmt(p.value)}</span>
        </div>
      ))}
    </div>
  );
}

export default function BudgetVsActualPage() {
  const [properties, setProperties] = useState([]);
  const [records, setRecords] = useState([]);
  const [loadingProps, setLoadingProps] = useState(true);
  const [loadingRecs, setLoadingRecs] = useState(false);
  const [error, setError] = useState(null);
  const [selectedPropertyId, setSelectedPropertyId] = useState('all');
  const [year, setYear] = useState(2024);

  // Load properties once
  useEffect(() => {
    api.get('/properties')
      .then(res => setProperties(res.data))
      .catch(err => setError(err.message))
      .finally(() => setLoadingProps(false));
  }, []);

  // Load financials whenever filter changes
  function loadRecords() {
    setLoadingRecs(true);
    setError(null);
    const params = new URLSearchParams({ year });
    if (selectedPropertyId !== 'all') params.set('propertyId', selectedPropertyId);
    api.get(`/financials?${params}`)
      .then(res => setRecords(res.data.records))
      .catch(err => setError(err.message))
      .finally(() => setLoadingRecs(false));
  }

  useEffect(() => {
    if (!loadingProps) loadRecords();
  }, [selectedPropertyId, year, loadingProps]);

  // Aggregate records into monthly pivot
  const monthlyData = useMemo(() => {
    const map = {};
    for (const r of records) {
      if (!map[r.month]) map[r.month] = {};
      const key = r.subcategory;
      if (!map[r.month][key]) map[r.month][key] = { actual: 0, budget: 0 };
      map[r.month][key].actual += r.actual;
      map[r.month][key].budget += r.budget;
    }
    return MONTHS.map((name, i) => {
      const m = map[i+1] || {};
      return {
        month: name,
        rentalActual: m['Rental Income']?.actual || 0,
        rentalBudget: m['Rental Income']?.budget || 0,
        otherActual: m['Other Income']?.actual || 0,
        otherBudget: m['Other Income']?.budget || 0,
        gaActual: m['G&A']?.actual || 0,
        rmActual: m['R&M']?.actual || 0,
        adminActual: m['Admin']?.actual || 0,
        utilActual: m['Utilities']?.actual || 0,
        totalExpBudget: EXPENSE_CATS.reduce((s, k) => s + (m[k]?.budget || 0), 0),
      };
    });
  }, [records]);

  // Annual variance summary
  const annualSummary = useMemo(() => {
    const subs = ['Rental Income', 'Other Income', ...EXPENSE_CATS];
    return subs.map(sub => {
      let actual = 0, budget = 0;
      for (const r of records) {
        if (r.subcategory === sub) { actual += r.actual; budget += r.budget; }
      }
      const isExpense = EXPENSE_CATS.includes(sub);
      const variance = actual - budget;
      const favorable = isExpense ? variance < 0 : variance > 0;
      const pctDiff = pct(actual, budget);
      return { sub, actual, budget, variance, favorable, pctDiff, isExpense };
    });
  }, [records]);

  if (loadingProps) return <LoadingPage />;
  if (error) return <ErrorState message={error} onRetry={loadRecords} />;

  const loading = loadingRecs;

  return (
    <div className="space-y-8">
      {/* Header + filters */}
      <div className="flex items-start justify-between gap-4 flex-wrap">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Budget vs Actual</h1>
          <p className="text-sm text-gray-500 mt-1">Monthly performance against budget</p>
        </div>
        <div className="flex items-center gap-3 flex-wrap">
          <select
            value={selectedPropertyId}
            onChange={e => setSelectedPropertyId(e.target.value)}
            className="input-field w-auto"
          >
            <option value="all">All Properties</option>
            {properties.map(p => (
              <option key={p.id} value={p.id}>{p.name}</option>
            ))}
          </select>
          <select
            value={year}
            onChange={e => setYear(Number(e.target.value))}
            className="input-field w-auto"
          >
            <option value={2024}>2024</option>
            <option value={2023}>2023</option>
          </select>
        </div>
      </div>

      {loading ? (
        <div className="flex items-center justify-center py-16">
          <div className="text-sm text-gray-500">Loading...</div>
        </div>
      ) : (
        <>
          {/* Revenue comparison */}
          <div>
            <h2 className="text-lg font-semibold text-gray-900 mb-4">Revenue vs Budget</h2>
            <div className="card card-body">
              <ResponsiveContainer width="100%" height={300}>
                <BarChart data={monthlyData} margin={{ top: 4, right: 16, bottom: 0, left: 8 }} barCategoryGap="25%">
                  <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" vertical={false} />
                  <XAxis dataKey="month" tick={{ fontSize: 12, fill: '#9ca3af' }} />
                  <YAxis tickFormatter={currencyTick} tick={{ fontSize: 12, fill: '#9ca3af' }} width={72} />
                  <Tooltip content={<CustomTooltip />} />
                  <Legend wrapperStyle={{ fontSize: 12, paddingTop: 8 }} />
                  <Bar dataKey="rentalActual" name="Rental Income Actual" fill="#2563EB" radius={[3,3,0,0]} />
                  <Bar dataKey="rentalBudget" name="Rental Income Budget" fill="#BFDBFE" radius={[3,3,0,0]} />
                  <Bar dataKey="otherActual" name="Other Income Actual" fill="#059669" radius={[3,3,0,0]} />
                  <Bar dataKey="otherBudget" name="Other Income Budget" fill="#A7F3D0" radius={[3,3,0,0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* Expense drill-down */}
          <div>
            <h2 className="text-lg font-semibold text-gray-900 mb-4">Expense Breakdown vs Budget</h2>
            <div className="card card-body">
              <ResponsiveContainer width="100%" height={320}>
                <ComposedChart data={monthlyData} margin={{ top: 4, right: 16, bottom: 0, left: 8 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" vertical={false} />
                  <XAxis dataKey="month" tick={{ fontSize: 12, fill: '#9ca3af' }} />
                  <YAxis tickFormatter={currencyTick} tick={{ fontSize: 12, fill: '#9ca3af' }} width={72} />
                  <Tooltip content={<CustomTooltip />} />
                  <Legend wrapperStyle={{ fontSize: 12, paddingTop: 8 }} />
                  <Bar dataKey="gaActual" name="G&A" stackId="exp" fill={EXPENSE_COLORS['G&A']} />
                  <Bar dataKey="rmActual" name="R&M" stackId="exp" fill={EXPENSE_COLORS['R&M']} />
                  <Bar dataKey="adminActual" name="Admin" stackId="exp" fill={EXPENSE_COLORS['Admin']} />
                  <Bar dataKey="utilActual" name="Utilities" stackId="exp" fill={EXPENSE_COLORS['Utilities']} radius={[3,3,0,0]} />
                  <Line
                    type="monotone"
                    dataKey="totalExpBudget"
                    name="Total Budget"
                    stroke="#6B7280"
                    strokeWidth={2}
                    strokeDasharray="6 3"
                    dot={false}
                  />
                </ComposedChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* Variance summary table */}
          <div>
            <h2 className="text-lg font-semibold text-gray-900 mb-4">Annual Variance Summary</h2>
            <div className="card overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="bg-gray-50 border-b border-gray-200">
                      <th className="px-4 py-3 text-left text-xs font-semibold text-gray-500 uppercase tracking-wide">Category</th>
                      <th className="px-4 py-3 text-right text-xs font-semibold text-gray-500 uppercase tracking-wide">Annual Budget</th>
                      <th className="px-4 py-3 text-right text-xs font-semibold text-gray-500 uppercase tracking-wide">Annual Actual</th>
                      <th className="px-4 py-3 text-right text-xs font-semibold text-gray-500 uppercase tracking-wide">Variance $</th>
                      <th className="px-4 py-3 text-right text-xs font-semibold text-gray-500 uppercase tracking-wide">Variance %</th>
                      <th className="px-4 py-3 text-center text-xs font-semibold text-gray-500 uppercase tracking-wide">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100">
                    {annualSummary.map(({ sub, actual, budget, variance, favorable, pctDiff, isExpense }) => {
                      const display = isExpense ? -variance : variance;
                      return (
                        <tr key={sub} className="hover:bg-gray-50">
                          <td className="px-4 py-3">
                            <div className="flex items-center gap-2">
                              {isExpense && (
                                <div className="w-2.5 h-2.5 rounded-sm" style={{ backgroundColor: EXPENSE_COLORS[sub] || '#6B7280' }} />
                              )}
                              <span className="font-medium text-gray-900">{sub}</span>
                              <span className="text-xs text-gray-400">{isExpense ? 'Expense' : 'Revenue'}</span>
                            </div>
                          </td>
                          <td className="px-4 py-3 text-right text-gray-600">{fmt(budget)}</td>
                          <td className="px-4 py-3 text-right font-medium text-gray-900">{fmt(actual)}</td>
                          <td className={`px-4 py-3 text-right font-medium ${display >= 0 ? 'text-emerald-600' : 'text-red-600'}`}>
                            {display >= 0 ? '+' : ''}{fmt(display)}
                          </td>
                          <td className={`px-4 py-3 text-right text-sm ${display >= 0 ? 'text-emerald-600' : 'text-red-600'}`}>
                            {display >= 0 ? '+' : ''}{Math.abs(pctDiff)}%
                          </td>
                          <td className="px-4 py-3 text-center">
                            <Badge variant={favorable ? 'success' : Math.abs(pctDiff) < 3 ? 'warning' : 'danger'}>
                              {favorable ? 'Favorable' : Math.abs(pctDiff) < 3 ? 'On Track' : 'Over Budget'}
                            </Badge>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
