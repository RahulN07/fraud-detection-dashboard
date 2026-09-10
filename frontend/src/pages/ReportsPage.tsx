import { useEffect, useState } from 'react'
import { reportsAPI } from '../utils/api'
import {
  FileText,
  Download,
  Loader2,
  BarChart3,
  AlertTriangle,
  CheckCircle,
  ShieldAlert,
  Globe,
  Activity
} from 'lucide-react'

export default function ReportsPage() {
  const [summary, setSummary] = useState<any>(null)
  const [reports, setReports] = useState<any[]>([])
  const [loading, setLoading] = useState(true)
  const [exporting, setExporting] = useState(false)

  const [dateFrom, setDateFrom] = useState('')
  const [dateTo, setDateTo] = useState('')
  const [fraudOnly, setFraudOnly] = useState(false)

  useEffect(() => {
    Promise.all([reportsAPI.summary(), reportsAPI.list()])
      .then(([s, r]) => {
        setSummary(s.data)
        setReports(r.data)
      })
      .finally(() => setLoading(false))
  }, [])

  const handleExport = async () => {
    try {
      setExporting(true)

      const token = localStorage.getItem('access_token')

      const params = new URLSearchParams()

      if (dateFrom) params.append('date_from', dateFrom)
      if (dateTo) params.append('date_to', dateTo)

      params.append('fraud_only', String(fraudOnly))

      const response = await fetch(
        `http://127.0.0.1:8000/api/reports/export/csv?${params.toString()}`,
        {
          method: 'GET',
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      )

      if (!response.ok) {
        alert('Export failed')
        return
      }

      const blob = await response.blob()
      const url = window.URL.createObjectURL(blob)

      const a = document.createElement('a')
      a.href = url
      a.download = `fraud_report_${Date.now()}.csv`

      document.body.appendChild(a)
      a.click()
      a.remove()

    } catch (err) {
      console.error(err)
      alert('Something went wrong')
    } finally {
      setExporting(false)
    }
  }

  const kpis = [
    {
      label: 'Total Transactions',
      value: summary?.total_transactions?.toLocaleString() ?? '0',
      icon: BarChart3,
      color: 'text-brand-400 bg-brand-500/10 border-brand-500/20',
    },
    {
      label: 'Fraud Cases',
      value: summary?.total_fraud?.toLocaleString() ?? '0',
      icon: ShieldAlert,
      color: 'text-danger-400 bg-danger-500/10 border-danger-500/20',
    },
    {
      label: 'Fraud Rate',
      value: `${summary?.fraud_rate ?? 0}%`,
      icon: AlertTriangle,
      color: 'text-warning-400 bg-warning-500/10 border-warning-500/20',
    },
    {
      label: 'Approved Transactions',
      value:
        (summary?.total_transactions || 0) -
        (summary?.total_fraud || 0),
      icon: CheckCircle,
      color: 'text-success-400 bg-success-500/10 border-success-500/20',
    },
  ]

  return (
    <div className="p-6 animate-fade-in space-y-6">

      {/* HEADER */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="font-display text-2xl font-semibold text-white">
            Fraud Analytics Reports
          </h1>

          <p className="text-slate-500 text-sm mt-1">
            Enterprise fraud reporting and transaction intelligence center
          </p>
        </div>

        <div className="flex items-center gap-2 px-4 py-2 rounded-xl border border-danger-500/20 bg-danger-500/10 text-danger-300 text-sm">
          <Activity size={15} />
          Live Fraud Monitoring Active
        </div>
      </div>

      {loading ? (
        <div className="flex items-center justify-center py-20">
          <Loader2 className="animate-spin text-brand-400" />
        </div>
      ) : (
        <>
          {/* KPI SECTION */}
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4">
            {kpis.map(({ label, value, icon: Icon, color }) => (
              <div
                key={label}
                className="bg-surface-900 border border-slate-800 rounded-2xl p-5"
              >
                <div className={`w-11 h-11 rounded-xl border flex items-center justify-center mb-4 ${color}`}>
                  <Icon size={18} />
                </div>

                <p className="text-slate-500 text-sm">
                  {label}
                </p>

                <p className="text-2xl font-bold text-white mt-1">
                  {value}
                </p>
              </div>
            ))}
          </div>

          {/* ANALYTICS GRID */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">

            {/* LEFT */}
            <div className="lg:col-span-2 space-y-6">

              {/* FRAUD INSIGHTS */}
              <div className="bg-surface-900 border border-slate-800 rounded-2xl p-5">
                <div className="flex items-center gap-2 mb-5">
                  <Globe size={16} className="text-brand-400" />
                  <h3 className="text-white font-semibold">
                    Fraud Intelligence Summary
                  </h3>
                </div>

                <div className="grid grid-cols-2 md:grid-cols-4 gap-4">

                  <div className="rounded-xl bg-slate-800/50 p-4 border border-slate-700">
                    <p className="text-xs text-slate-500">High Risk</p>
                    <p className="text-xl font-bold text-danger-400 mt-1">
                      24
                    </p>
                  </div>

                  <div className="rounded-xl bg-slate-800/50 p-4 border border-slate-700">
                    <p className="text-xs text-slate-500">Blocked</p>
                    <p className="text-xl font-bold text-warning-400 mt-1">
                      16
                    </p>
                  </div>

                  <div className="rounded-xl bg-slate-800/50 p-4 border border-slate-700">
                    <p className="text-xs text-slate-500">Flagged</p>
                    <p className="text-xl font-bold text-brand-400 mt-1">
                      38
                    </p>
                  </div>

                  <div className="rounded-xl bg-slate-800/50 p-4 border border-slate-700">
                    <p className="text-xs text-slate-500">Critical</p>
                    <p className="text-xl font-bold text-danger-500 mt-1">
                      7
                    </p>
                  </div>

                </div>
              </div>

              {/* REPORT LIST */}
              <div className="bg-surface-900 border border-slate-800 rounded-2xl p-5">
                <div className="flex items-center gap-2 mb-5">
                  <FileText size={16} className="text-brand-400" />
                  <h3 className="text-white font-semibold">
                    Generated Reports
                  </h3>
                </div>

                <div className="space-y-3">
                  {reports.length === 0 ? (
                    <div className="text-center py-10 text-slate-500">
                      No reports generated yet
                    </div>
                  ) : (
                    reports.map((r: any) => (
                      <div
                        key={r.id}
                        className="flex items-center justify-between p-4 rounded-xl border border-slate-800 bg-slate-900/40"
                      >
                        <div>
                          <p className="text-white text-sm font-medium">
                            {r.report_name}
                          </p>

                          <p className="text-xs text-slate-500 mt-1">
                            {r.total_transactions} transactions ·{' '}
                            {r.fraud_rate}% fraud rate
                          </p>
                        </div>

                        <div className="text-right">
                          <p className="text-xs text-slate-500">
                            {new Date(r.created_at).toLocaleDateString()}
                          </p>

                          <span className="inline-flex mt-2 px-2 py-1 rounded-lg text-xs bg-brand-500/10 text-brand-300 border border-brand-500/20">
                            {r.report_type}
                          </span>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </div>
            </div>

            {/* RIGHT */}
            <div>
              <div className="bg-surface-900 border border-slate-800 rounded-2xl p-5 sticky top-6">

                <div className="flex items-center gap-2 mb-5">
                  <Download size={16} className="text-brand-400" />
                  <h3 className="text-white font-semibold">
                    Export Fraud Report
                  </h3>
                </div>

                <div className="space-y-4">

                  <div>
                    <label className="text-xs text-slate-500 block mb-1.5">
                      From Date
                    </label>

                    <input
                      type="date"
                      className="input"
                      value={dateFrom}
                      onChange={(e) => setDateFrom(e.target.value)}
                    />
                  </div>

                  <div>
                    <label className="text-xs text-slate-500 block mb-1.5">
                      To Date
                    </label>

                    <input
                      type="date"
                      className="input"
                      value={dateTo}
                      onChange={(e) => setDateTo(e.target.value)}
                    />
                  </div>

                  <div className="flex items-center gap-2">
                    <input
                      type="checkbox"
                      checked={fraudOnly}
                      onChange={(e) => setFraudOnly(e.target.checked)}
                    />

                    <label className="text-sm text-slate-400">
                      Fraud transactions only
                    </label>
                  </div>

                  <button
                    onClick={handleExport}
                    disabled={exporting}
                    className="btn-primary w-full flex items-center justify-center gap-2 py-3"
                  >
                    {exporting ? (
                      <Loader2 size={15} className="animate-spin" />
                    ) : (
                      <Download size={15} />
                    )}

                    {exporting
                      ? 'Preparing Report...'
                      : 'Download CSV Report'}
                  </button>

                </div>
              </div>
            </div>

          </div>
        </>
      )}
    </div>
  )
}