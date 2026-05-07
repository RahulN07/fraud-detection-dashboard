import { useEffect, useState } from 'react'
import { reportsAPI } from '../utils/api'
import { FileText, Download, Loader2, BarChart3, AlertTriangle, CheckCircle } from 'lucide-react'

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

  // 🔥 FIXED FUNCTION
  const handleExport = async () => {
    try {
      setExporting(true)

      const token = localStorage.getItem("access_token")

      const params = new URLSearchParams()
      if (dateFrom) params.append("date_from", dateFrom)
      if (dateTo) params.append("date_to", dateTo)
      params.append("fraud_only", String(fraudOnly))

      const response = await fetch(
        `http://127.0.0.1:8000/api/reports/export/csv?${params.toString()}`,
        {
          method: "GET",
          headers: {
            Authorization: `Bearer ${token}`, // ✅ IMPORTANT
          },
        }
      )

      if (!response.ok) {
        const err = await response.text()
        console.error("Export failed:", err)
        alert("Export failed. Check console.")
        return
      }

      // 📥 Convert response to file
      const blob = await response.blob()
      const url = window.URL.createObjectURL(blob)

      // 📥 Trigger download
      const a = document.createElement("a")
      a.href = url
      a.download = `fraud_report_${Date.now()}.csv`
      document.body.appendChild(a)
      a.click()
      a.remove()

      alert("✅ CSV downloaded successfully")

    } catch (err) {
      console.error(err)
      alert("Something went wrong")
    } finally {
      setExporting(false)
    }
  }

  return (
    <div className="p-6 animate-fade-in">
      <div className="mb-6">
        <h1 className="font-display text-xl font-semibold text-white">Reports</h1>
        <p className="text-slate-500 text-sm mt-0.5">Export and review fraud analysis summaries</p>
      </div>

      {loading ? (
        <div className="flex items-center justify-center py-16">
          <Loader2 size={20} className="animate-spin text-brand-400" />
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">

          {/* LEFT SECTION */}
          <div className="lg:col-span-2 space-y-4">

            {/* KPI Cards */}
            <div className="grid grid-cols-3 gap-4">
              {[
                { label: 'Total Transactions', value: summary?.total_transactions?.toLocaleString() ?? '0', icon: BarChart3, color: 'text-brand-400 bg-brand-600/20' },
                { label: 'Fraud Cases', value: summary?.total_fraud?.toLocaleString() ?? '0', icon: AlertTriangle, color: 'text-danger-400 bg-danger-500/20' },
                { label: 'Fraud Rate', value: `${summary?.fraud_rate ?? 0}%`, icon: CheckCircle, color: 'text-warning-500 bg-warning-500/20' },
              ].map(({ label, value, icon: Icon, color }) => (
                <div key={label} className="card">
                  <div className={`w-8 h-8 rounded-lg flex items-center justify-center mb-3 ${color}`}>
                    <Icon size={15} />
                  </div>
                  <p className="text-xs text-slate-500">{label}</p>
                  <p className="text-xl font-display font-semibold text-white mt-0.5">{value}</p>
                </div>
              ))}
            </div>

            {/* Reports List */}
            <div className="card">
              <h3 className="text-sm font-semibold text-slate-300 mb-4">Generated Reports</h3>
              {reports.length === 0 ? (
                <p className="text-slate-600 text-sm py-8 text-center">No reports generated yet</p>
              ) : (
                <div className="space-y-2">
                  {reports.map((r: any) => (
                    <div key={r.id} className="flex items-center justify-between p-3 bg-slate-800/40 rounded-lg border border-slate-700/50">
                      <div className="flex items-center gap-3">
                        <FileText size={14} className="text-slate-500" />
                        <div>
                          <p className="text-sm text-slate-200">{r.report_name}</p>
                          <p className="text-xs text-slate-500">
                            {r.total_transactions} transactions · {r.fraud_rate}% fraud · {new Date(r.created_at).toLocaleDateString()}
                          </p>
                        </div>
                      </div>
                      <span className="text-xs text-slate-600 capitalize">{r.report_type}</span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* RIGHT EXPORT PANEL */}
          <div>
            <div className="card sticky top-6">
              <h3 className="text-sm font-semibold text-slate-300 mb-4 flex items-center gap-2">
                <Download size={14} className="text-brand-400" />
                Export CSV
              </h3>

              <div className="space-y-4">
                <div>
                  <label className="block text-xs text-slate-500 mb-1.5">From Date</label>
                  <input type="date" className="input text-sm" value={dateFrom} onChange={e => setDateFrom(e.target.value)} />
                </div>
                <div>
                  <label className="block text-xs text-slate-500 mb-1.5">To Date</label>
                  <input type="date" className="input text-sm" value={dateTo} onChange={e => setDateTo(e.target.value)} />
                </div>
                <div className="flex items-center gap-2">
                  <input
                    type="checkbox"
                    checked={fraudOnly}
                    onChange={e => setFraudOnly(e.target.checked)}
                  />
                  <label className="text-sm text-slate-400">Fraud transactions only</label>
                </div>

                <button
                  onClick={handleExport}
                  disabled={exporting}
                  className="btn-primary w-full flex items-center justify-center gap-2 py-2.5"
                >
                  {exporting ? <Loader2 size={14} className="animate-spin" /> : <Download size={14} />}
                  {exporting ? 'Preparing...' : 'Download CSV'}
                </button>
              </div>
            </div>
          </div>

        </div>
      )}
    </div>
  )
}