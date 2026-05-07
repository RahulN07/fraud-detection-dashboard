import { useState } from 'react'
import { predictAPI } from '../utils/api'
import { Zap, AlertTriangle, CheckCircle, Loader2, ChevronDown } from 'lucide-react'

const PRESETS = {
  low: {
    label: '✅ Low Risk',
    data: { v1: 1.2, v2: 0.5, v3: -0.3, v4: 0.8, v5: -0.1, v6: 0.2, v7: 0.1,
      v8: 0.05, v9: -0.2, v10: 0.3, v11: -0.1, v12: 0.4, v13: -0.2, v14: 0.1,
      v15: -0.3, v16: 0.2, v17: -0.1, v18: 0.05, v19: 0.1, v20: -0.05,
      v21: 0.02, v22: 0.01, v23: -0.01, v24: 0.03, v25: -0.02, v26: 0.04,
      v27: -0.01, v28: 0.02, amount: 45.0, time_seconds: 3600 },
  },
  medium: {
    label: '⚠️ Medium Risk',
    data: { v1: -1.5, v2: 2.1, v3: -2.3, v4: 1.8, v5: -0.8, v6: 1.2, v7: -0.5,
      v8: 0.8, v9: -1.2, v10: 1.5, v11: -0.8, v12: 2.1, v13: -1.5, v14: 1.1,
      v15: -0.9, v16: 0.7, v17: -1.1, v18: 0.5, v19: 0.3, v20: -0.4,
      v21: 0.2, v22: 0.1, v23: -0.1, v24: 0.3, v25: -0.2, v26: 0.4,
      v27: -0.1, v28: 0.2, amount: 850.0, time_seconds: 7200 },
  },
  high: {
    label: '🚨 High Risk',
    data: { v1: -3.5, v2: 4.2, v3: -5.1, v4: 3.8, v5: -2.5, v6: 3.2, v7: -2.8,
      v8: 2.1, v9: -3.5, v10: 4.2, v11: -3.2, v12: 5.1, v13: -4.5, v14: 3.8,
      v15: -2.9, v16: 3.7, v17: -4.1, v18: 2.5, v19: 1.3, v20: -2.4,
      v21: 1.2, v22: 0.8, v23: -0.7, v24: 1.3, v25: -0.9, v26: 1.4,
      v27: -0.6, v28: 0.9, amount: 4999.99, time_seconds: 1800 },
  },
}

const DEFAULT_FORM = Object.fromEntries(
  [...Array.from({ length: 28 }, (_, i) => [`v${i + 1}`, 0]), ['amount', 100], ['time_seconds', 0]]
)

export default function PredictionPage() {
  const [form, setForm] = useState<Record<string, number>>(DEFAULT_FORM as any)
  const [result, setResult] = useState<any>(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [showFeatures, setShowFeatures] = useState(false)

  type RiskType = 'low' | 'medium' | 'high'

const runSample = async (riskType: RiskType) => {
  setError('')
  setLoading(true)
  setResult(null)

  try {
    const res = await predictAPI.sample(riskType)
    setResult(res.data)
  } catch (e: unknown) {
    const err = e as { response?: { data?: { detail?: string } } }
    setError(err.response?.data?.detail || 'Prediction failed')
  } finally {
    setLoading(false)
  }
}

  const handleChange = (key: string, value: string) => {
    setForm(f => ({ ...f, [key]: parseFloat(value) || 0 }))
  }

  const handleSubmit = async () => {
    setError('')
    setLoading(true)
    try {
      const res = await predictAPI.predict(form)
      setResult(res.data)
    } catch (e: any) {
      setError(e.response?.data?.detail || 'Prediction failed')
    } finally {
      setLoading(false)
    }
  }

  const riskColor = (score: number) => {
    if (score < 0.3) return 'text-success-500'
    if (score < 0.6) return 'text-warning-500'
    if (score < 0.8) return 'text-orange-400'
    return 'text-danger-500'
  }

  return (
    <div className="p-6 animate-fade-in">
      <div className="max-w-4xl">
        <h1 className="font-display text-xl font-semibold text-white mb-1">Fraud Prediction</h1>
        <p className="text-slate-500 text-sm mb-6">Submit a transaction for real-time analysis</p>

        <div className="grid grid-cols-1 lg:grid-cols-5 gap-6">
          {/* Input panel */}
          <div className="lg:col-span-3 space-y-4">
            {/* Presets */}
            <div className="card">
              <p className="text-sm text-slate-400 mb-3 font-medium">Quick Presets</p>
              <div className="flex gap-2 flex-wrap">
                {Object.entries(PRESETS).map(([key, { label }]) => (
                  <button key={key} onClick={() => runSample(key as RiskType)} className="btn-secondary text-sm py-1.5 px-3">
                    {label}
                  </button>
                ))}
              </div>
            </div>

            {/* Amount & Time */}
            <div className="card">
              <p className="text-sm font-medium text-slate-300 mb-4">Transaction Details</p>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs text-slate-500 mb-1.5">Amount ($)</label>
                  <input type="number" className="input" value={form.amount} onChange={e => handleChange('amount', e.target.value)} step="0.01" />
                </div>
                <div>
                  <label className="block text-xs text-slate-500 mb-1.5">Time (seconds)</label>
                  <input type="number" className="input" value={form.time_seconds} onChange={e => handleChange('time_seconds', e.target.value)} />
                </div>
              </div>
            </div>

            {/* PCA Features (collapsible) */}
            <div className="card">
              <button
                onClick={() => setShowFeatures(f => !f)}
                className="w-full flex items-center justify-between text-sm font-medium text-slate-300"
              >
                <span>PCA Feature Values (V1–V28)</span>
                <ChevronDown size={14} className={`transition-transform ${showFeatures ? 'rotate-180' : ''}`} />
              </button>
              {showFeatures && (
                <div className="mt-4 grid grid-cols-4 gap-3">
                  {Array.from({ length: 28 }, (_, i) => `v${i + 1}`).map(key => (
                    <div key={key}>
                      <label className="block text-xs text-slate-500 mb-1">{key.toUpperCase()}</label>
                      <input
                        type="number"
                        className="input text-xs py-1.5"
                        value={form[key]}
                        onChange={e => handleChange(key, e.target.value)}
                        step="0.001"
                      />
                    </div>
                  ))}
                </div>
              )}
            </div>

            {error && (
              <p className="text-danger-400 text-sm flex items-center gap-2">
                <AlertTriangle size={13} /> {error}
              </p>
            )}

            <button
              onClick={handleSubmit}
              disabled={loading}
              className="btn-primary flex items-center gap-2 py-2.5 px-6"
            >
              {loading ? <Loader2 size={15} className="animate-spin" /> : <Zap size={15} />}
              {loading ? 'Analyzing...' : 'Run Prediction'}
            </button>
          </div>

          {/* Result panel */}
          <div className="lg:col-span-2">
            {!result ? (
              <div className="card h-full flex items-center justify-center text-center py-16">
                <div>
                  <div className="w-12 h-12 bg-slate-800 rounded-xl flex items-center justify-center mx-auto mb-3">
                    <Zap size={20} className="text-slate-600" />
                  </div>
                  <p className="text-slate-600 text-sm">Results will appear here</p>
                </div>
              </div>
            ) : (
              <div className="space-y-4 animate-slide-up">
                {/* Verdict */}
                <div className={`card border-2 ${result.final_verdict ? 'border-danger-500/50 bg-danger-500/5' : 'border-success-500/50 bg-success-500/5'}`}>
                  <div className="flex items-center gap-3 mb-2">
                    {result.final_verdict
                      ? <AlertTriangle size={22} className="text-danger-400" />
                      : <CheckCircle size={22} className="text-success-500" />}
                    <div>
                      <p className="text-xs text-slate-500">Final Verdict</p>
                      <p className={`font-display font-semibold text-lg ${result.final_verdict ? 'text-danger-400' : 'text-success-500'}`}>
                        {result.final_verdict ? 'FRAUD' : 'GENUINE'}
                      </p>
                    </div>
                  </div>
                  <div className="text-xs text-slate-500 font-mono bg-slate-800/60 rounded px-2 py-1 mt-2 truncate">
                    {result.transaction_id}
                  </div>
                </div>

                {/* Risk Score */}
                <div className="card">
                  <p className="text-xs text-slate-500 mb-1">Risk Score</p>
                  <p className={`text-3xl font-display font-semibold ${riskColor(result.risk_score)}`}>
                    {(result.risk_score * 100).toFixed(1)}%
                  </p>
                  <div className="mt-2 h-1.5 bg-slate-800 rounded-full overflow-hidden">
                    <div
                      className="h-full rounded-full transition-all duration-500"
                      style={{
                        width: `${result.risk_score * 100}%`,
                        background: result.risk_score > 0.7 ? '#f43f5e' : result.risk_score > 0.4 ? '#f59e0b' : '#22c55e'
                      }}
                    />
                  </div>
                  <p className={`text-xs mt-1 font-medium ${riskColor(result.risk_score)}`}>{result.risk_level} RISK</p>
                </div>

                {/* Model comparison */}
                <div className="card space-y-3">
                  <p className="text-xs font-medium text-slate-400">Model Results</p>
                  {[
                    { name: 'Random Forest', pred: result.rf_prediction, prob: result.rf_probability },
                    { name: 'Neural Network', pred: result.ann_prediction, prob: result.ann_probability },
                  ].map(m => (
                    <div key={m.name} className="flex items-center justify-between">
                      <div>
                        <p className="text-xs text-slate-300">{m.name}</p>
                        <p className={`text-xs font-medium ${m.pred ? 'text-danger-400' : 'text-success-500'}`}>
                          {m.pred ? 'FRAUD' : 'GENUINE'}
                        </p>
                      </div>
                      <div className="text-right">
                        <p className="text-xs text-slate-500">Probability</p>
                        <p className="text-sm font-mono text-slate-200">{(m.prob * 100).toFixed(2)}%</p>
                      </div>
                    </div>
                  ))}
                  <div className={`text-xs mt-2 px-2 py-1 rounded ${result.models_agree ? 'bg-success-500/10 text-success-500' : 'bg-warning-500/10 text-warning-500'}`}>
                    {result.models_agree ? '✓ Models agree' : '⚠ Models disagree'}
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}
