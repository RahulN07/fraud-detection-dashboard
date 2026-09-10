import { useRef, useState } from 'react'
import {
  Activity,
  AlertTriangle,
  CheckCircle,
  Radio,
  Play,
  Square,
  ShieldAlert,
  Clock,
  Zap,
} from 'lucide-react'

type Txn = {
  transaction_id: string

  bank: string
  merchant: string
  country: string
  device: string
  card_type: string
  transaction_type: string

  amount: number
  time_seconds: number

  rf_probability: number
  ann_probability: number
  risk_score: number

  risk_level: 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL'

  final_verdict: boolean
  models_agree: boolean

  action: 'APPROVED' | 'FLAGGED' | 'BLOCKED' | 'BLOCKED IMMEDIATELY'

  reasons?: string[]
}

export default function LiveMonitorPage() {
  const socketRef = useRef<WebSocket | null>(null)

  const [transactions, setTransactions] = useState<Txn[]>([])
  const [connected, setConnected] = useState(false)
  const [running, setRunning] = useState(false)

  const connectSocket = () => {
    if (socketRef.current) return

    const socket = new WebSocket('ws://localhost:8000/ws/live-transactions')

    socket.onopen = () => {
      setConnected(true)
      console.log('Live monitor connected')
    }

    socket.onmessage = (event) => {
      const data = JSON.parse(event.data)

      if (data.type === 'stopped') return

      setTransactions((prev) => [data, ...prev].slice(0, 25))
    }

    socket.onclose = () => {
      setConnected(false)
      setRunning(false)
      socketRef.current = null
    }

    socketRef.current = socket
  }

  const startMonitoring = () => {
    connectSocket()

    setTimeout(() => {
      socketRef.current?.send(JSON.stringify({ type: 'start' }))
      setRunning(true)
    }, 300)
  }

  const stopMonitoring = () => {
    socketRef.current?.close()
    setConnected(false)
    setRunning(false)
    socketRef.current = null
  }

  const total = transactions.length

  const approved = transactions.filter(
    (t) => t.action === 'APPROVED'
  ).length

  const flagged = transactions.filter(
    (t) => t.action === 'FLAGGED'
  ).length

  const blocked = transactions.filter(
    (t) =>
      t.action === 'BLOCKED' ||
      t.action === 'BLOCKED IMMEDIATELY'
  ).length

  const latestFraud = transactions.find((t) => t.final_verdict)

  const riskClass = (risk: string) => {
    if (risk === 'LOW')
      return 'bg-success-500/10 text-success-500 border-success-500/30'

    if (risk === 'MEDIUM')
      return 'bg-warning-500/10 text-warning-500 border-warning-500/30'

    if (risk === 'HIGH')
      return 'bg-orange-500/10 text-orange-400 border-orange-500/30'

    return 'bg-danger-500/10 text-danger-400 border-danger-500/30'
  }

  const actionClass = (action: string) => {
    if (action === 'APPROVED') return 'text-success-500'

    if (action === 'FLAGGED') return 'text-warning-500'

    return 'text-danger-400'
  }

  return (
    <div className="p-6 space-y-6 animate-fade-in">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="font-display text-2xl font-semibold text-white">
            Real-Time Fraud Monitoring Center
          </h1>

          <p className="text-slate-500 text-sm mt-1">
            Live transaction stream, ML/DL risk scoring,
            and automated fraud response
          </p>
        </div>

        <div className="flex items-center gap-3">
          <div
            className={`flex items-center gap-2 text-sm ${
              connected
                ? 'text-success-500'
                : 'text-danger-400'
            }`}
          >
            <Radio size={16} />
            {connected ? 'Live Connected' : 'Disconnected'}
          </div>

          {!running ? (
            <button
              onClick={startMonitoring}
              className="btn-primary flex items-center gap-2"
            >
              <Play size={15} />
              Start Monitoring
            </button>
          ) : (
            <button
              onClick={stopMonitoring}
              className="bg-danger-500/20 text-danger-400 border border-danger-500/40 px-4 py-2 rounded-lg flex items-center gap-2"
            >
              <Square size={15} />
              Stop
            </button>
          )}
        </div>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <StatCard
          icon={Activity}
          label="Live Transactions"
          value={total}
          color="text-brand-400"
        />

        <StatCard
          icon={CheckCircle}
          label="Approved"
          value={approved}
          color="text-success-500"
        />

        <StatCard
          icon={AlertTriangle}
          label="Flagged"
          value={flagged}
          color="text-warning-500"
        />

        <StatCard
          icon={ShieldAlert}
          label="Blocked"
          value={blocked}
          color="text-danger-400"
        />
      </div>

      {/* Fraud Alert */}
      {latestFraud && (
        <div className="card border border-danger-500/40 bg-danger-500/10">
          <div className="flex items-start gap-4">
            <div className="w-12 h-12 rounded-xl bg-danger-500/20 flex items-center justify-center">
              <ShieldAlert
                className="text-danger-400"
                size={26}
              />
            </div>

            <div className="flex-1">
              <div className="flex items-center justify-between gap-4">
                <div>
                  <p className="text-danger-400 font-semibold text-lg">
                    Fraud Alert Detected
                  </p>

                  <p className="text-slate-400 text-sm">
                    Transaction{' '}
                    {latestFraud.transaction_id.slice(0, 14)} blocked
                    by fraud engine
                  </p>
                </div>

                <div className="text-right">
                  <p className="text-xs text-slate-500">
                    Risk Score
                  </p>

                  <p className="text-2xl font-semibold text-danger-400">
                    {(latestFraud.risk_score * 100).toFixed(1)}%
                  </p>
                </div>
              </div>

              <div className="mt-3 grid grid-cols-1 md:grid-cols-2 gap-2">
                {(latestFraud.reasons || []).map(
                  (reason, index) => (
                    <div
                      key={index}
                      className="text-xs text-slate-300 bg-slate-900/70 rounded-lg px-3 py-2"
                    >
                      • {reason}
                    </div>
                  )
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Table */}
      <div className="card">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-sm font-semibold text-slate-300 flex items-center gap-2">
            <Zap size={15} className="text-brand-400" />
            Live Transaction Feed
          </h3>

          <p className="text-xs text-slate-500 flex items-center gap-1">
            <Clock size={13} />
            Updates every 2 seconds
          </p>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="text-left border-b border-slate-800">
                <th className="pb-2 text-slate-500 font-medium">
                  Txn ID
                </th>

                <th className="pb-2 text-slate-500 font-medium">
                  Bank
                </th>

                <th className="pb-2 text-slate-500 font-medium">
                  Merchant
                </th>

                <th className="pb-2 text-slate-500 font-medium">
                  Country
                </th>

                <th className="pb-2 text-slate-500 font-medium">
                  Device
                </th>

                <th className="pb-2 text-slate-500 font-medium">
                  Amount
                </th>

                <th className="pb-2 text-slate-500 font-medium">
                  Risk
                </th>

                <th className="pb-2 text-slate-500 font-medium">
                  Score
                </th>

                <th className="pb-2 text-slate-500 font-medium">
                  RF
                </th>

                <th className="pb-2 text-slate-500 font-medium">
                  ANN
                </th>

                <th className="pb-2 text-slate-500 font-medium">
                  Reason
                </th>

                <th className="pb-2 text-slate-500 font-medium">
                  Action
                </th>
              </tr>
            </thead>

            <tbody>
              {transactions.length === 0 ? (
                <tr>
                  <td
                    colSpan={12}
                    className="py-10 text-center text-slate-600"
                  >
                    Click Start Monitoring to begin real-time fraud analysis
                  </td>
                </tr>
              ) : (
                transactions.map((t) => (
                  <tr
                    key={t.transaction_id}
                    className="border-b border-slate-800/50 hover:bg-slate-800/30 transition-colors"
                  >
                    {/* Txn ID */}
                    <td className="py-3 font-mono text-xs text-slate-400">
                      {t.transaction_id.slice(0, 12)}...
                    </td>

                    {/* Bank */}
                    <td className="py-3 text-slate-200 font-medium">
                      {t.bank}
                    </td>

                    {/* Merchant */}
                    <td className="py-3 text-slate-300">
                      {t.merchant}
                    </td>

                    {/* Country */}
                    <td className="py-3 text-slate-400">
                      {t.country}
                    </td>

                    {/* Device */}
                    <td className="py-3 text-slate-400">
                      {t.device}
                    </td>

                    {/* Amount */}
                    <td className="py-3 text-slate-300 font-medium">
                      ₹{t.amount.toFixed(2)}
                    </td>

                    {/* Risk */}
                    <td className="py-3">
                      <span
                        className={`px-2 py-1 rounded-full border text-xs font-semibold ${riskClass(
                          t.risk_level
                        )}`}
                      >
                        {t.risk_level}
                      </span>
                    </td>

                    {/* Score */}
                    <td className="py-3 text-slate-300">
                      {(t.risk_score * 100).toFixed(1)}%
                    </td>

                    {/* RF */}
                    <td className="py-3 text-slate-400">
                      {(t.rf_probability * 100).toFixed(1)}%
                    </td>

                    {/* ANN */}
                    <td className="py-3 text-slate-400">
                      {(t.ann_probability * 100).toFixed(1)}%
                    </td>

                    {/* Reason */}
                    <td className="py-3 text-slate-400 text-xs max-w-xs">
                      {t.reasons?.[0] ||
                        'Transaction pattern looks normal'}
                    </td>

                    {/* Action */}
                    <td
                      className={`py-3 font-semibold ${actionClass(
                        t.action
                      )}`}
                    >
                      {t.action}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  )
}

function StatCard({
  icon: Icon,
  label,
  value,
  color,
}: {
  icon: any
  label: string
  value: number
  color: string
}) {
  return (
    <div className="card">
      <div className="flex items-center gap-3">
        <div
          className={`w-11 h-11 rounded-xl bg-slate-800 flex items-center justify-center ${color}`}
        >
          <Icon size={22} />
        </div>

        <div>
          <p className="text-slate-500 text-xs">{label}</p>

          <p className={`text-2xl font-semibold ${color}`}>
            {value}
          </p>
        </div>
      </div>
    </div>
  )
}