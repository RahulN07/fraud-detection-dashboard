import { useEffect, useState } from 'react'
import { analyticsAPI } from '../utils/api'
import {
  AlertTriangle, CheckCircle, Activity, DollarSign,
  TrendingUp, RefreshCw
} from 'lucide-react'
import {
  Chart as ChartJS, CategoryScale, LinearScale, BarElement,
  LineElement, PointElement, Title, Tooltip, Legend, Filler
} from 'chart.js'
import { Bar, Line } from 'react-chartjs-2'

ChartJS.register(CategoryScale, LinearScale, BarElement, LineElement, PointElement, Title, Tooltip, Legend, Filler)

const CHART_OPTS = {
  responsive: true,
  maintainAspectRatio: false,
  plugins: { legend: { labels: { color: '#94a3b8', font: { size: 11 } } } },
  scales: {
    x: { ticks: { color: '#64748b' }, grid: { color: 'rgba(255,255,255,0.03)' } },
    y: { ticks: { color: '#64748b' }, grid: { color: 'rgba(255,255,255,0.05)' } },
  },
}

function KPICard({ label, value, sub, icon: Icon, color }: any) {
  return (
    <div className="card flex items-start gap-4">
      <div className={`w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0 ${color}`}>
        <Icon size={18} />
      </div>
      <div>
        <p className="text-slate-500 text-xs mb-1">{label}</p>
        <p className="text-2xl font-display font-semibold text-white">{value}</p>
        {sub && <p className="text-xs text-slate-500 mt-0.5">{sub}</p>}
      </div>
    </div>
  )
}

function RiskBadge({ score }: { score: number | null }) {
  if (score === null) return <span className="text-slate-600 text-xs">—</span>
  if (score < 0.3) return <span className="badge-genuine">LOW</span>
  if (score < 0.6) return <span className="badge-warning">MEDIUM</span>
  if (score < 0.8) return <span className="badge-fraud">HIGH</span>
  return <span className="badge-fraud">CRITICAL</span>
}

export default function DashboardPage() {
  const [data, setData] = useState<any>(null)
  const [loading, setLoading] = useState(true)

  const fetchData = async () => {
    setLoading(true)
    try {
      const res = await analyticsAPI.dashboard()
      setData(res.data)
    } catch (e) {
      console.error(e)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => { fetchData() }, [])

  if (loading) return (
    <div className="p-8 flex items-center justify-center h-full">
      <div className="text-center">
        <div className="w-8 h-8 border-2 border-brand-500 border-t-transparent rounded-full animate-spin mx-auto mb-3" />
        <p className="text-slate-500 text-sm">Loading dashboard...</p>
      </div>
    </div>
  )

  const kpis = data?.kpis || {}
  const trend = data?.daily_trend || []
  const recent = data?.recent_transactions || []

  const barData = {
    labels: trend.map((d: any) => d.date),
    datasets: [
      {
        label: 'Genuine',
        data: trend.map((d: any) => d.genuine),
        backgroundColor: 'rgba(34,197,94,0.7)',
        borderRadius: 4,
      },
      {
        label: 'Fraud',
        data: trend.map((d: any) => d.fraud),
        backgroundColor: 'rgba(244,63,94,0.7)',
        borderRadius: 4,
      },
    ],
  }

  const lineData = {
    labels: trend.map((d: any) => d.date),
    datasets: [{
      label: 'Total Transactions',
      data: trend.map((d: any) => d.total),
      borderColor: '#4f6ef7',
      backgroundColor: 'rgba(79,110,247,0.08)',
      fill: true,
      tension: 0.4,
      pointRadius: 4,
      pointBackgroundColor: '#4f6ef7',
    }],
  }

  return (
    <div className="p-6 space-y-6 animate-fade-in">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="font-display text-xl font-semibold text-white">Dashboard</h1>
          <p className="text-slate-500 text-sm mt-0.5">Real-time fraud detection overview</p>
        </div>
        <button onClick={fetchData} className="btn-secondary flex items-center gap-2 text-sm py-1.5">
          <RefreshCw size={13} />
          Refresh
        </button>
      </div>

      {/* KPIs */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <KPICard
          label="Total Transactions"
          value={kpis.total_transactions?.toLocaleString() ?? '—'}
          icon={Activity}
          color="bg-brand-600/20 text-brand-400"
        />
        <KPICard
          label="Fraud Detected"
          value={kpis.total_fraud?.toLocaleString() ?? '—'}
          sub={`${kpis.fraud_rate ?? 0}% fraud rate`}
          icon={AlertTriangle}
          color="bg-danger-500/20 text-danger-400"
        />
        <KPICard
          label="Genuine"
          value={kpis.total_genuine?.toLocaleString() ?? '—'}
          icon={CheckCircle}
          color="bg-success-500/20 text-success-500"
        />
        <KPICard
          label="Total Amount"
          value={`$${Number(kpis.total_amount ?? 0).toLocaleString(undefined, { maximumFractionDigits: 0 })}`}
          sub={`$${Number(kpis.fraud_amount ?? 0).toLocaleString(undefined, { maximumFractionDigits: 0 })} fraud`}
          icon={DollarSign}
          color="bg-warning-500/20 text-warning-500"
        />
      </div>

      {/* Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="card">
          <h3 className="text-sm font-semibold text-slate-300 mb-4 flex items-center gap-2">
            <TrendingUp size={14} className="text-brand-400" />
            7-Day Transaction Trend
          </h3>
          <div className="h-52">
            <Line data={lineData} options={CHART_OPTS as any} />
          </div>
        </div>
        <div className="card">
          <h3 className="text-sm font-semibold text-slate-300 mb-4 flex items-center gap-2">
            <AlertTriangle size={14} className="text-danger-400" />
            Fraud vs Genuine (Daily)
          </h3>
          <div className="h-52">
            <Bar data={barData} options={CHART_OPTS as any} />
          </div>
        </div>
      </div>

      {/* Recent Transactions */}
      <div className="card">
        <h3 className="text-sm font-semibold text-slate-300 mb-4">Recent Transactions</h3>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="text-left border-b border-slate-800">
                <th className="pb-2 text-slate-500 font-medium pr-4">Transaction ID</th>
                <th className="pb-2 text-slate-500 font-medium pr-4">Amount</th>
                <th className="pb-2 text-slate-500 font-medium pr-4">Status</th>
                <th className="pb-2 text-slate-500 font-medium pr-4">Risk Score</th>
                <th className="pb-2 text-slate-500 font-medium pr-4">RF Prob</th>
                <th className="pb-2 text-slate-500 font-medium pr-4">ANN Prob</th>
                <th className="pb-2 text-slate-500 font-medium">Time</th>
              </tr>
            </thead>
            <tbody>
              {recent.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-8 text-center text-slate-600">No transactions yet</td>
                </tr>
              ) : recent.map((t: any) => (
                <tr key={t.transaction_id} className="border-b border-slate-800/50 hover:bg-slate-800/30 transition-colors">
                  <td className="py-2.5 pr-4 font-mono text-xs text-slate-400">{t.transaction_id.slice(0, 16)}…</td>
                  <td className="py-2.5 pr-4 text-slate-200">${Number(t.amount).toFixed(2)}</td>
                  <td className="py-2.5 pr-4">
                    {t.is_fraud
                      ? <span className="badge-fraud">FRAUD</span>
                      : <span className="badge-genuine">GENUINE</span>}
                  </td>
                  <td className="py-2.5 pr-4"><RiskBadge score={t.risk_score} /></td>
                  <td className="py-2.5 pr-4 font-mono text-xs text-slate-400">
                    {t.rf_probability != null ? (t.rf_probability * 100).toFixed(1) + '%' : '—'}
                  </td>
                  <td className="py-2.5 pr-4 font-mono text-xs text-slate-400">
                    {t.ann_probability != null ? (t.ann_probability * 100).toFixed(1) + '%' : '—'}
                  </td>
                  <td className="py-2.5 text-slate-500 text-xs">
                    {t.created_at ? new Date(t.created_at).toLocaleTimeString() : '—'}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  )
}
