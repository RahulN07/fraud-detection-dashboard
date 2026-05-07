import { useEffect, useState } from 'react'
import { transactionsAPI } from '../utils/api'
import { Search, Filter, ChevronLeft, ChevronRight, Loader2 } from 'lucide-react'

function RiskBadge({ score }: { score: number | null }) {
  if (score === null) return <span className="text-slate-600 text-xs">—</span>
  if (score < 0.3) return <span className="badge-genuine">LOW</span>
  if (score < 0.6) return <span className="badge-warning">MED</span>
  if (score < 0.8) return <span className="badge-fraud">HIGH</span>
  return <span className="badge-fraud">CRIT</span>
}

export default function TransactionsPage() {
  const [data, setData] = useState<any>(null)
  const [loading, setLoading] = useState(true)
  const [page, setPage] = useState(0)
  const [fraudOnly, setFraudOnly] = useState<boolean | undefined>(undefined)
  const LIMIT = 20

  const fetchData = async () => {
    setLoading(true)
    try {
      const res = await transactionsAPI.list(page * LIMIT, LIMIT, fraudOnly)
      setData(res.data)
    } catch (e) {
      console.error(e)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => { fetchData() }, [page, fraudOnly])

  const items = data?.items || []
  const total = data?.total || 0
  const totalPages = Math.ceil(total / LIMIT)

  return (
    <div className="p-6 animate-fade-in">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="font-display text-xl font-semibold text-white">Transactions</h1>
          <p className="text-slate-500 text-sm mt-0.5">{total.toLocaleString()} total records</p>
        </div>
        <div className="flex items-center gap-2">
          <select
            value={fraudOnly === undefined ? 'all' : fraudOnly ? 'fraud' : 'genuine'}
            onChange={e => {
              const v = e.target.value
              setFraudOnly(v === 'all' ? undefined : v === 'fraud')
              setPage(0)
            }}
            className="input py-1.5 text-sm w-36"
          >
            <option value="all">All</option>
            <option value="fraud">Fraud Only</option>
            <option value="genuine">Genuine Only</option>
          </select>
        </div>
      </div>

      <div className="card">
        {loading ? (
          <div className="py-16 flex items-center justify-center">
            <Loader2 size={20} className="animate-spin text-brand-400" />
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="text-left border-b border-slate-800">
                  {['Transaction ID', 'Amount', 'Status', 'Risk', 'RF %', 'ANN %', 'Agree', 'Time'].map(h => (
                    <th key={h} className="pb-3 pr-4 text-slate-500 font-medium text-xs">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {items.length === 0 ? (
                  <tr><td colSpan={8} className="py-12 text-center text-slate-600">No transactions found</td></tr>
                ) : items.map((t: any) => (
                  <tr key={t.transaction_id} className="border-b border-slate-800/40 hover:bg-slate-800/20 transition-colors">
                    <td className="py-3 pr-4 font-mono text-xs text-slate-400">{t.transaction_id.slice(0, 14)}…</td>
                    <td className="py-3 pr-4 text-slate-200">${Number(t.amount).toFixed(2)}</td>
                    <td className="py-3 pr-4">
                      {t.is_fraud ? <span className="badge-fraud">FRAUD</span> : <span className="badge-genuine">OK</span>}
                    </td>
                    <td className="py-3 pr-4"><RiskBadge score={t.risk_score} /></td>
                    <td className="py-3 pr-4 font-mono text-xs text-slate-400">
                      {t.rf_probability != null ? (t.rf_probability * 100).toFixed(1) + '%' : '—'}
                    </td>
                    <td className="py-3 pr-4 font-mono text-xs text-slate-400">
                      {t.ann_probability != null ? (t.ann_probability * 100).toFixed(1) + '%' : '—'}
                    </td>
                    <td className="py-3 pr-4">
                      {t.models_agree === null ? <span className="text-slate-600">—</span>
                        : t.models_agree ? <span className="text-success-500 text-xs">✓</span>
                        : <span className="text-warning-500 text-xs">✗</span>}
                    </td>
                    <td className="py-3 text-slate-500 text-xs">
                      {t.created_at ? new Date(t.created_at).toLocaleString() : '—'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {/* Pagination */}
        {totalPages > 1 && (
          <div className="flex items-center justify-between mt-4 pt-4 border-t border-slate-800">
            <p className="text-xs text-slate-500">
              Page {page + 1} of {totalPages}
            </p>
            <div className="flex gap-2">
              <button onClick={() => setPage(p => Math.max(0, p - 1))} disabled={page === 0} className="btn-secondary py-1 px-2">
                <ChevronLeft size={14} />
              </button>
              <button onClick={() => setPage(p => Math.min(totalPages - 1, p + 1))} disabled={page >= totalPages - 1} className="btn-secondary py-1 px-2">
                <ChevronRight size={14} />
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
