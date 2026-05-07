import { useState } from 'react'
import { predictAPI } from '../utils/api'

export default function BatchScanPage() {
  const [file, setFile] = useState<File | null>(null)
  const [data, setData] = useState<any>(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  const upload = async () => {
    if (!file) {
      setError('Please select CSV file first')
      return
    }

    setLoading(true)
    setError('')
    setData(null)

    try {
      const res = await predictAPI.batchUpload(file)
      setData(res.data)
    } catch (err: any) {
      setError(err.response?.data?.detail || 'Upload failed')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="p-6 text-white">
      <h1 className="text-xl font-semibold mb-2">Batch Fraud Scan</h1>
      <p className="text-slate-500 text-sm mb-6">
        Upload CSV file and scan multiple transactions.
      </p>

      <div className="card max-w-xl">
        <input
          type="file"
          accept=".csv"
          onChange={(e) => setFile(e.target.files?.[0] || null)}
        />

        <button
          onClick={upload}
          disabled={loading}
          className="ml-4 bg-blue-600 px-5 py-2 rounded disabled:opacity-50"
        >
          {loading ? 'Scanning...' : 'Upload'}
        </button>

        {error && <p className="text-red-400 mt-3">{error}</p>}
      </div>

      {data && (
        <div className="mt-6">
          <p>Total: {data.total}</p>
          <p>Fraud: {data.fraud}</p>
          <p>Fraud Rate: {data.fraud_rate}%</p>
        </div>
      )}
    </div>
  )
}