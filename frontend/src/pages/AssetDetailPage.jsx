import { useState, useEffect, useMemo } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import {
  LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer,
} from 'recharts';
import { ArrowLeft, Building2, Users, Calendar, DollarSign } from 'lucide-react';
import { api } from '../lib/api';
import { LoadingPage } from '../components/ui/Loading';
import ErrorState from '../components/ui/ErrorState';

const MONTHS = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
const SUBCATS = ['Rental Income','Other Income','G&A','R&M','Admin','Utilities'];
const REVENUE_CATS = ['Rental Income','Other Income'];
const EXPENSE_CATS = ['G&A','R&M','Admin','Utilities'];

function fmt(n) {
  if (n == null) return '—';
  if (Math.abs(n) >= 1000000) return `$${(n / 1000000).toFixed(1)}M`;
  if (Math.abs(n) >= 1000) return `$${(n / 1000).toFixed(0)}K`;
  return `$${Math.round(n)}`;
}

function fmtFull(n) {
  return '$' + Math.round(n).toLocaleString();
}

function currencyTick(v) {
  if (Math.abs(v) >= 1000000) return `$${(v/1000000).toFixed(1)}M`;
  if (Math.abs(v) >= 1000) return `$${(v/1000).toFixed(0)}K`;
  return `$${v}`;
}

function CustomTooltip({ active, payload, label }) {
  if (!active || !payload?.length) return null;
  return (
    <div className="bg-white border border-gray-200 rounded-lg shadow-lg p-3 text-sm">
      <p className="font-semibold text-gray-900 mb-2">{label}</p>
      {payload.map(p => (
        <div key={p.dataKey} className="flex items-center gap-2 mb-1">
          <div className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: p.color }} />
          <span className="text-gray-600">{p.name}:</span>
          <span className="font-medium text-gray-900">{fmtFull(p.value)}</span>
        </div>
      ))}
    </div>
  );
}

function InfoPill({ icon: Icon, label, value }) {
  return (
    <div className="flex items-center gap-2 text-sm">
      <Icon className="w-4 h-4 text-gray-400" />
      <span className="text-gray-500">{label}:</span>
      <span className="font-medium text-gray-900">{value}</span>
    </div>
  );
}

export default function AssetDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [year, setYear] = useState(2024);

  function load() {
    setLoading(true);
    setError(null);
    api.get(`/properties/${id}/financials?year=${year}`)
      .then(res => setData(res.data))
      .catch(err => setError(err.message))
      .finally(() => setLoading(false));
  }

  useEffect(() => { load(); }, [id, year]);

  // Build pivot: month → { subcategory → { actual, budget } }
  const pivot = useMemo(() => {
    if (!data?.records) return {};
    const map = {};
    for (const r of data.records) {
      if (!map[r.month]) map[r.month] = {};
      map[r.month][r.subcategory] = { actual: r.actual, budget: r.budget };
    }
    return map;
  }, [data]);

  // NOI chart data
  const chartData = useMemo(() => {
    return MONTHS.map((name, i) => {
      const m = pivot[i + 1] || {};
      const revActual = (m['Rental Income']?.actual || 0) + (m['Other Income']?.actual || 0);
      const revBudget = (m['Rental Income']?.budget || 0) + (m['Other Income']?.budget || 0);
      const expActual = EXPENSE_CATS.reduce((s, k) => s + (m[k]?.actual || 0), 0);
      const expBudget = EXPENSE_CATS.reduce((s, k) => s + (m[k]?.budget || 0), 0);
      return {
        month: name,
        'NOI Actual': revActual - expActual,
        'NOI Budget': revBudget - expBudget,
        'Revenue Actual': revActual,
        'Revenue Budget': revBudget,
      };
    });
  }, [pivot]);

  // Annual totals
  const totals = useMemo(() => {
    const t = {};
    for (const sub of SUBCATS) {
      let actual = 0, budget = 0;
      for (let m = 1; m <= 12; m++) {
        actual += pivot[m]?.[sub]?.actual || 0;
        budget += pivot[m]?.[sub]?.budget || 0;
      }
      t[sub] = { actual, budget };
    }
    const revActual = (t['Rental Income']?.actual || 0) + (t['Other Income']?.actual || 0);
    const revBudget = (t['Rental Income']?.budget || 0) + (t['Other Income']?.budget || 0);
    const expActual = EXPENSE_CATS.reduce((s, k) => s + (t[k]?.actual || 0), 0);
    const expBudget = EXPENSE_CATS.reduce((s, k) => s + (t[k]?.budget || 0), 0);
    return { ...t, totalRevenue: { actual: revActual, budget: revBudget }, totalExpenses: { actual: expActual, budget: expBudget }, noi: { actual: revActual - expActual, budget: revBudget - expBudget } };
  }, [pivot]);

  if (loading) return <LoadingPage />;
  if (error) return <ErrorState message={error} onRetry={load} />;

  const { property, availableYears = [2024, 2023] } = data;

  function varClass(val, isExpense = false) {
    if (val === 0) return 'text-gray-500';
    return (isExpense ? val > 0 : val > 0) ? 'text-emerald-600' : 'text-red-600';
  }

  function cellVariance(sub, isExpense) {
    const variance = (totals[sub]?.actual || 0) - (totals[sub]?.budget || 0);
    const display = isExpense ? -variance : variance;
    const cls = varClass(display);
    return <span className={`text-xs ${cls}`}>{display >= 0 ? '+' : ''}{fmt(display)}</span>;
  }

  return (
    <div className="space-y-8">
      {/* Back + header */}
      <div>
        <button
          onClick={() => navigate('/')}
          className="flex items-center gap-1.5 text-sm text-gray-500 hover:text-gray-900 transition-colors mb-4"
        >
          <ArrowLeft className="w-4 h-4" />
          Back to Portfolio
        </button>
        <div className="flex items-start justify-between gap-4 flex-wrap">
          <div>
            <h1 className="text-2xl font-bold text-gray-900">{property.name}</h1>
            <p className="text-sm text-gray-500 mt-1">{property.address}</p>
          </div>
          <select
            value={year}
            onChange={e => setYear(Number(e.target.value))}
            className="input-field w-auto"
          >
            {availableYears.map(y => <option key={y} value={y}>{y}</option>)}
          </select>
        </div>
      </div>

      {/* Property info pills */}
      <div className="card card-body">
        <div className="flex flex-wrap gap-x-8 gap-y-3">
          <InfoPill icon={Users} label="Manager" value={property.propertyManager} />
          <InfoPill icon={Building2} label="Units" value={property.units} />
          <InfoPill icon={Calendar} label="Year Built" value={property.yearBuilt} />
          <InfoPill icon={DollarSign} label="Purchase Price" value={fmtFull(property.purchasePrice)} />
          <InfoPill icon={DollarSign} label="Annual NOI" value={fmt(totals.noi?.actual)} />
          <InfoPill icon={DollarSign} label="Cap Rate" value={`${(((totals.noi?.actual || 0) / property.purchasePrice) * 100).toFixed(1)}%`} />
        </div>
      </div>

      {/* NOI Trend chart */}
      <div>
        <h2 className="text-lg font-semibold text-gray-900 mb-4">NOI Trend — {year}</h2>
        <div className="card card-body">
          <ResponsiveContainer width="100%" height={280}>
            <LineChart data={chartData} margin={{ top: 4, right: 16, bottom: 0, left: 8 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
              <XAxis dataKey="month" tick={{ fontSize: 12, fill: '#9ca3af' }} />
              <YAxis tickFormatter={currencyTick} tick={{ fontSize: 12, fill: '#9ca3af' }} width={72} />
              <Tooltip content={<CustomTooltip />} />
              <Legend wrapperStyle={{ fontSize: 12, paddingTop: 8 }} />
              <Line type="monotone" dataKey="NOI Actual" stroke="#2563EB" strokeWidth={2.5} dot={{ r: 3 }} activeDot={{ r: 5 }} />
              <Line type="monotone" dataKey="NOI Budget" stroke="#93C5FD" strokeWidth={2} strokeDasharray="5 4" dot={false} />
            </LineChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* T-12 P&L Table */}
      <div>
        <h2 className="text-lg font-semibold text-gray-900 mb-4">T-12 P&amp;L — {year}</h2>
        <div className="card overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm min-w-max">
              <thead>
                <tr className="bg-gray-50 border-b border-gray-200">
                  <th className="px-4 py-3 text-left text-xs font-semibold text-gray-500 uppercase tracking-wide sticky left-0 bg-gray-50 z-10 min-w-[140px]">Line Item</th>
                  {MONTHS.map(m => (
                    <th key={m} className="px-3 py-3 text-right text-xs font-semibold text-gray-500 uppercase tracking-wide min-w-[80px]">{m}</th>
                  ))}
                  <th className="px-4 py-3 text-right text-xs font-semibold text-gray-500 uppercase tracking-wide min-w-[90px]">Annual</th>
                  <th className="px-4 py-3 text-right text-xs font-semibold text-gray-500 uppercase tracking-wide min-w-[90px]">Variance</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {/* Revenue section */}
                <tr className="bg-emerald-50/40">
                  <td className="px-4 py-2 sticky left-0 bg-emerald-50/40 z-10">
                    <span className="text-xs font-bold text-emerald-700 uppercase tracking-wide">Revenue</span>
                  </td>
                  {MONTHS.map((_, i) => <td key={i} />)}
                  <td /><td />
                </tr>
                {REVENUE_CATS.map(sub => (
                  <tr key={sub} className="hover:bg-gray-50">
                    <td className="px-4 py-2.5 text-gray-700 sticky left-0 bg-white z-10">{sub}</td>
                    {MONTHS.map((_, i) => (
                      <td key={i} className="px-3 py-2.5 text-right text-gray-600">
                        {fmt(pivot[i+1]?.[sub]?.actual)}
                      </td>
                    ))}
                    <td className="px-4 py-2.5 text-right font-medium text-gray-800">{fmt(totals[sub]?.actual)}</td>
                    <td className="px-4 py-2.5 text-right">{cellVariance(sub, false)}</td>
                  </tr>
                ))}
                <tr className="bg-emerald-50/60 font-semibold">
                  <td className="px-4 py-2.5 text-emerald-800 sticky left-0 bg-emerald-50/60 z-10">Total Revenue</td>
                  {MONTHS.map((_, i) => {
                    const m = pivot[i+1] || {};
                    const total = (m['Rental Income']?.actual || 0) + (m['Other Income']?.actual || 0);
                    return <td key={i} className="px-3 py-2.5 text-right text-emerald-700">{fmt(total)}</td>;
                  })}
                  <td className="px-4 py-2.5 text-right text-emerald-800">{fmt(totals.totalRevenue?.actual)}</td>
                  <td className="px-4 py-2.5 text-right">
                    <span className={`text-xs ${varClass((totals.totalRevenue?.actual || 0) - (totals.totalRevenue?.budget || 0))}`}>
                      {fmt((totals.totalRevenue?.actual || 0) - (totals.totalRevenue?.budget || 0))}
                    </span>
                  </td>
                </tr>

                {/* Expenses section */}
                <tr className="bg-red-50/40">
                  <td className="px-4 py-2 sticky left-0 bg-red-50/40 z-10">
                    <span className="text-xs font-bold text-red-700 uppercase tracking-wide">Expenses</span>
                  </td>
                  {MONTHS.map((_, i) => <td key={i} />)}
                  <td /><td />
                </tr>
                {EXPENSE_CATS.map(sub => (
                  <tr key={sub} className="hover:bg-gray-50">
                    <td className="px-4 py-2.5 text-gray-700 sticky left-0 bg-white z-10">{sub}</td>
                    {MONTHS.map((_, i) => (
                      <td key={i} className="px-3 py-2.5 text-right text-gray-600">
                        {fmt(pivot[i+1]?.[sub]?.actual)}
                      </td>
                    ))}
                    <td className="px-4 py-2.5 text-right font-medium text-gray-800">{fmt(totals[sub]?.actual)}</td>
                    <td className="px-4 py-2.5 text-right">{cellVariance(sub, true)}</td>
                  </tr>
                ))}
                <tr className="bg-red-50/60 font-semibold">
                  <td className="px-4 py-2.5 text-red-800 sticky left-0 bg-red-50/60 z-10">Total Expenses</td>
                  {MONTHS.map((_, i) => {
                    const m = pivot[i+1] || {};
                    const total = EXPENSE_CATS.reduce((s, k) => s + (m[k]?.actual || 0), 0);
                    return <td key={i} className="px-3 py-2.5 text-right text-red-700">{fmt(total)}</td>;
                  })}
                  <td className="px-4 py-2.5 text-right text-red-800">{fmt(totals.totalExpenses?.actual)}</td>
                  <td className="px-4 py-2.5 text-right">
                    <span className={`text-xs ${varClass((totals.totalExpenses?.budget || 0) - (totals.totalExpenses?.actual || 0), true)}`}>
                      {fmt((totals.totalExpenses?.budget || 0) - (totals.totalExpenses?.actual || 0))}
                    </span>
                  </td>
                </tr>

                {/* NOI row */}
                <tr className="bg-primary-50 font-bold">
                  <td className="px-4 py-3 text-primary-800 sticky left-0 bg-primary-50 z-10 text-base">NOI</td>
                  {MONTHS.map((_, i) => {
                    const m = pivot[i+1] || {};
                    const rev = (m['Rental Income']?.actual || 0) + (m['Other Income']?.actual || 0);
                    const exp = EXPENSE_CATS.reduce((s, k) => s + (m[k]?.actual || 0), 0);
                    return <td key={i} className="px-3 py-3 text-right text-primary-700">{fmt(rev - exp)}</td>;
                  })}
                  <td className="px-4 py-3 text-right text-primary-800 text-base">{fmt(totals.noi?.actual)}</td>
                  <td className="px-4 py-3 text-right">
                    <span className={`text-xs font-medium ${varClass((totals.noi?.actual || 0) - (totals.noi?.budget || 0))}`}>
                      {fmt((totals.noi?.actual || 0) - (totals.noi?.budget || 0))}
                    </span>
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
}
