import { useEffect, useState } from 'react'
import { analyticsAPI } from '../utils/api'
import { Radar } from 'react-chartjs-2'
import { Chart as ChartJS, RadialLinearScale, PointElement, LineElement, Filler, Tooltip, Legend } from 'chart.js'
import { BarChart3, Loader2, CheckCircle } from 'lucide-react'

ChartJS.register(RadialLinearScale, PointElement, LineElement, Filler, Tooltip, Legend)

function MetricBar({ label, value, color }: { label: string; value: number; color: string }) {
  return (
    <div>
      <div className="flex justify-between text-xs mb-1">
        <span className="text-slate-400">{label}</span>
        <span className="text-slate-200 font-mono">{(value * 100).toFixed(1)}%</span>
      </div>
      <div className="h-1.5 bg-slate-800 rounded-full overflow-hidden">
        <div className="h-full rounded-full transition-all duration-700" style={{ width: `${value * 100}%`, background: color }} />
      </div>
    </div>
  )
}

export default function ModelComparisonPage() {
  const [data, setData] = useState<any>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    analyticsAPI.modelPerformance().then(r => {
      setData(r.data)
      setLoading(false)
    }).catch(() => setLoading(false))
  }, [])

  if (loading) return (
    <div className="p-6 flex items-center justify-center h-64">
      <Loader2 size={20} className="animate-spin text-brand-400" />
    </div>
  )

  const rf = data?.random_forest
  const ann = data?.ann

  const radarData = {
    labels: ['Accuracy', 'F1 Score', 'Precision', 'Recall', 'AUC-ROC'],
    datasets: [
      {
        label: 'Random Forest',
        data: rf ? [rf.accuracy / 100, rf.f1_score, rf.precision, rf.recall, rf.auc_roc] : [],
        borderColor: '#4f6ef7',
        backgroundColor: 'rgba(79,110,247,0.15)',
        pointBackgroundColor: '#4f6ef7',
        borderWidth: 2,
      },
      {
        label: 'Neural Network',
        data: ann ? [ann.accuracy / 100, ann.f1_score, ann.precision, ann.recall, ann.auc_roc] : [],
        borderColor: '#f43f5e',
        backgroundColor: 'rgba(244,63,94,0.10)',
        pointBackgroundColor: '#f43f5e',
        borderWidth: 2,
      },
    ],
  }

  const radarOpts = {
    responsive: true,
    maintainAspectRatio: false,
    scales: {
      r: {
        min: 0.7,
        max: 1,
        ticks: { color: '#64748b', font: { size: 10 }, stepSize: 0.1 },
        grid: { color: 'rgba(255,255,255,0.05)' },
        angleLines: { color: 'rgba(255,255,255,0.05)' },
        pointLabels: { color: '#94a3b8', font: { size: 11 } },
      }
    },
    plugins: { legend: { labels: { color: '#94a3b8' } } },
  }

  return (
    <div className="p-6 animate-fade-in">
      <div className="mb-6">
        <h1 className="font-display text-xl font-semibold text-white">Model Comparison</h1>
        <p className="text-slate-500 text-sm mt-0.5">Random Forest vs Artificial Neural Network</p>
      </div>

      {/* Summary */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 mb-6">
        <div className="card text-center">
          <p className="text-xs text-slate-500 mb-1">Total Predictions</p>
          <p className="text-2xl font-display font-semibold text-white">{data?.total_predictions?.toLocaleString() ?? '0'}</p>
        </div>
        <div className="card text-center">
          <p className="text-xs text-slate-500 mb-1">Model Agreement Rate</p>
          <p className="text-2xl font-display font-semibold text-success-500">{data?.agreement_rate ?? 0}%</p>
        </div>
        <div className="card text-center">
          <p className="text-xs text-slate-500 mb-1">Best AUC-ROC</p>
          <p className="text-2xl font-display font-semibold text-brand-400">
            {Math.max(rf?.auc_roc ?? 0, ann?.auc_roc ?? 0).toFixed(2)}
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Radar Chart */}
        <div className="card">
          <h3 className="text-sm font-semibold text-slate-300 mb-4 flex items-center gap-2">
            <BarChart3 size={14} className="text-brand-400" />
            Performance Radar
          </h3>
          <div className="h-72">
            <Radar data={radarData} options={radarOpts as any} />
          </div>
        </div>

        {/* Detailed metrics */}
        <div className="space-y-4">
          {[
            { model: rf, name: 'Random Forest', color: '#4f6ef7', bg: 'bg-brand-600/20 text-brand-400' },
            { model: ann, name: 'Neural Network', color: '#f43f5e', bg: 'bg-danger-500/20 text-danger-400' },
          ].map(({ model, name, color, bg }) => model && (
            <div key={name} className="card">
              <div className="flex items-center justify-between mb-4">
                <div className="flex items-center gap-2">
                  <div className={`w-7 h-7 rounded-lg flex items-center justify-center ${bg}`}>
                    <CheckCircle size={13} />
                  </div>
                  <p className="text-sm font-semibold text-slate-200">{name}</p>
                </div>
                <span className="text-xs font-mono text-slate-400">Acc: {model.accuracy}%</span>
              </div>
              <div className="space-y-3">
                <MetricBar label="F1 Score" value={model.f1_score} color={color} />
                <MetricBar label="Precision" value={model.precision} color={color} />
                <MetricBar label="Recall" value={model.recall} color={color} />
                <MetricBar label="AUC-ROC" value={model.auc_roc} color={color} />
              </div>
              <div className="mt-3 pt-3 border-t border-slate-800 flex justify-between text-xs text-slate-500">
                <span>Fraud detected: <span className="text-slate-300">{model.fraud_detected}</span></span>
                <span>Avg prob: <span className="font-mono text-slate-300">{(model.avg_fraud_probability * 100).toFixed(2)}%</span></span>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}
