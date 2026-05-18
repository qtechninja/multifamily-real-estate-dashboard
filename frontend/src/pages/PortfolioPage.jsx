import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { TrendingUp, DollarSign, BarChart2, Building2, ChevronRight, ArrowUpRight, ArrowDownRight } from 'lucide-react';
import { api } from '../lib/api';
import { LoadingPage, LoadingCard } from '../components/ui/Loading';
import ErrorState from '../components/ui/ErrorState';

const MONTHS = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
const YEARS = [2024, 2023];

function fmt(n) {
  if (n == null) return '—';
  if (Math.abs(n) >= 1000000) return `$${(n / 1000000).toFixed(1)}M`;
  if (Math.abs(n) >= 1000) return `$${(n / 1000).toFixed(0)}K`;
  return `$${n.toFixed(0)}`;
}

function fmtFull(n) {
  if (n == null) return '—';
  return '$' + Math.round(n).toLocaleString();
}

function VariancePill({ value, isExpense = false }) {
  const favorable = isExpense ? value > 0 : value > 0;
  const color = value === 0 ? 'text-gray-500' : favorable ? 'text-emerald-600' : 'text-red-600';
  const Icon = value >= 0 ? ArrowUpRight : ArrowDownRight;
  return (
    <span className={`inline-flex items-center gap-0.5 text-xs font-medium ${color}`}>
      <Icon className="w-3 h-3" />
      {fmt(Math.abs(value))}
    </span>
  );
}

function KPICard({ label, value, sub, icon: Icon, iconColor, trend }) {
  return (
    <div className="card card-body flex items-start gap-4">
      <div className={`w-10 h-10 rounded-lg flex items-center justify-center flex-shrink-0 ${iconColor}`}>
        <Icon className="w-5 h-5 text-white" />
      </div>
      <div className="min-w-0">
        <p className="text-sm text-gray-500 font-medium">{label}</p>
        <p className="text-2xl font-bold text-gray-900 mt-0.5">{value}</p>
        {sub && <p className="text-xs text-gray-400 mt-0.5">{sub}</p>}
        {trend}
      </div>
    </div>
  );
}

export default function PortfolioPage() {
  const navigate = useNavigate();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [year, setYear] = useState(2024);

  function load() {
    setLoading(true);
    setError(null);
    api.get(`/portfolio/kpis?year=${year}`)
      .then(res => setData(res.data))
      .catch(err => setError(err.message))
      .finally(() => setLoading(false));
  }

  useEffect(() => { load(); }, [year]);

  if (loading) return <LoadingPage />;
  if (error) return <ErrorState message={error} onRetry={load} />;

  const { revenue, expenses, noi, totalUnits, totalPortfolioValue, averageCapRate, propertyCount, properties } = data;

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex items-start justify-between gap-4 flex-wrap">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Portfolio Summary</h1>
          <p className="text-sm text-gray-500 mt-1">{propertyCount} properties · {totalUnits} total units</p>
        </div>
        <select
          value={year}
          onChange={e => setYear(Number(e.target.value))}
          className="input-field w-auto"
        >
          {YEARS.map(y => <option key={y} value={y}>{y}</option>)}
        </select>
      </div>

      {/* KPI cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <KPICard
          label="Annual NOI"
          value={fmt(noi.actual)}
          sub={`Budget: ${fmt(noi.budget)}`}
          icon={TrendingUp}
          iconColor="bg-primary-600"
          trend={<VariancePill value={noi.variance} />}
        />
        <KPICard
          label="Total Revenue"
          value={fmt(revenue.actual)}
          sub={`Budget: ${fmt(revenue.budget)}`}
          icon={DollarSign}
          iconColor="bg-emerald-600"
          trend={<VariancePill value={revenue.variance} />}
        />
        <KPICard
          label="Total Expenses"
          value={fmt(expenses.actual)}
          sub={`Budget: ${fmt(expenses.budget)}`}
          icon={BarChart2}
          iconColor="bg-amber-500"
          trend={<VariancePill value={expenses.variance} isExpense />}
        />
        <KPICard
          label="Portfolio Value"
          value={fmt(totalPortfolioValue)}
          sub={`Avg cap rate: ${averageCapRate}%`}
          icon={Building2}
          iconColor="bg-violet-600"
        />
      </div>

      {/* Properties table */}
      <div>
        <h2 className="text-lg font-semibold text-gray-900 mb-4">Properties</h2>
        <div className="card overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="bg-gray-50 border-b border-gray-200">
                  <th className="px-4 py-3 text-left text-xs font-semibold text-gray-500 uppercase tracking-wide">Property</th>
                  <th className="px-4 py-3 text-left text-xs font-semibold text-gray-500 uppercase tracking-wide hidden md:table-cell">Manager</th>
                  <th className="px-4 py-3 text-right text-xs font-semibold text-gray-500 uppercase tracking-wide hidden sm:table-cell">Purchase Price</th>
                  <th className="px-4 py-3 text-right text-xs font-semibold text-gray-500 uppercase tracking-wide hidden lg:table-cell">Units</th>
                  <th className="px-4 py-3 text-right text-xs font-semibold text-gray-500 uppercase tracking-wide">Annual NOI</th>
                  <th className="px-4 py-3 text-right text-xs font-semibold text-gray-500 uppercase tracking-wide hidden sm:table-cell">Cap Rate</th>
                  <th className="px-4 py-3 text-right text-xs font-semibold text-gray-500 uppercase tracking-wide hidden md:table-cell">Exp. Variance</th>
                  <th className="px-4 py-3" />
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {properties.map(p => (
                  <tr
                    key={p.id}
                    onClick={() => navigate(`/properties/${p.id}`)}
                    className="hover:bg-gray-50 cursor-pointer transition-colors duration-100"
                  >
                    <td className="px-4 py-4">
                      <p className="font-medium text-gray-900">{p.name}</p>
                      <p className="text-xs text-gray-500 mt-0.5">{p.address}</p>
                    </td>
                    <td className="px-4 py-4 text-gray-600 hidden md:table-cell">{p.propertyManager}</td>
                    <td className="px-4 py-4 text-right text-gray-700 font-medium hidden sm:table-cell">{fmtFull(p.purchasePrice)}</td>
                    <td className="px-4 py-4 text-right text-gray-600 hidden lg:table-cell">{p.units}</td>
                    <td className="px-4 py-4 text-right">
                      <p className="font-semibold text-gray-900">{fmt(p.noi.actual)}</p>
                      <p className="text-xs text-gray-400">${Math.round(p.noiPerUnit / 12).toLocaleString()}/unit/mo</p>
                    </td>
                    <td className="px-4 py-4 text-right hidden sm:table-cell">
                      <span className="font-medium text-gray-700">{p.capRate}%</span>
                    </td>
                    <td className="px-4 py-4 text-right hidden md:table-cell">
                      <VariancePill value={p.expenses.variance} isExpense />
                    </td>
                    <td className="px-4 py-4 text-right">
                      <ChevronRight className="w-4 h-4 text-gray-400 ml-auto" />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
}
