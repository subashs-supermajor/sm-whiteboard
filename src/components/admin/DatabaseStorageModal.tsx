'use client'

import React, { useEffect, useState } from 'react'
import {
  Database,
  HardDrive,
  AlertTriangle,
  CheckCircle,
  XCircle,
  FileImage,
  Video,
  Music,
  FileText,
  Layers,
  ExternalLink,
  RefreshCw,
  X,
  CreditCard,
} from 'lucide-react'
import {
  SUPABASE_PLANS,
  SUPABASE_PRICES_CHECKED,
  SUPABASE_PRICING_URL,
  type SupabasePlan,
  type SupabasePlanId,
} from '@/lib/supabasePlans'

const usd = (n: number) => (n === 0 ? '$0' : n < 1 ? `$${n.toFixed(2)}` : `$${n.toFixed(n % 1 ? 2 : 0)}`)
const perGb = (n: number | null) => (n === null ? 'Not possible: upgrade' : `$${n} per GB`)

interface StorageData {
  success: boolean
  planId: SupabasePlanId
  bucket: { maxFileBytes: number | null; allowedTypes: number | null; isPublic: boolean } | null
  billing: { baseUsd: number; extraUsd: number | null }
  status: 'normal' | 'warning' | 'exceeded'
  alertMessage: string | null
  isExceeded: boolean
  isNearLimit: boolean
  storage: {
    usedBytes: number
    limitBytes: number
    usedPercent: number
    isExceeded: boolean
    isNearLimit: boolean
    totalAssets: number
    breakdown: {
      images: { count: number; bytes: number }
      videos: { count: number; bytes: number }
      audio: { count: number; bytes: number }
      documents: { count: number; bytes: number }
      other: { count: number; bytes: number }
    }
  }
  database: {
    estimatedBytes: number
    limitBytes: number
    usedPercent: number
    isExceeded: boolean
    isNearLimit: boolean
    totalRows: number
    tables: {
      workspaces: number
      boards: number
      board_elements: number
      board_assets: number
      profiles: number
      activity_logs: number
      comments: number
    }
  }
}

function formatBytes(bytes: number): string {
  if (bytes === 0) return '0 B'
  const k = 1024
  const sizes = ['B', 'KB', 'MB', 'GB', 'TB']
  const i = Math.floor(Math.log(bytes) / Math.log(k))
  return `${(bytes / Math.pow(k, i)).toFixed(1)} ${sizes[i]}`
}

/** The plan this project is on, what it costs, whether to buy more, and the plans side by side */
function PlanAndPricing({ data }: { data: StorageData }) {
  const plan = SUPABASE_PLANS[data.planId]
  const pro = SUPABASE_PLANS.pro
  const highest = Math.max(data.storage.usedPercent, data.database.usedPercent)
  const total = data.billing.extraUsd === null ? null : data.billing.baseUsd + data.billing.extraUsd

  let advice: { tone: 'ok' | 'warn' | 'over'; title: string; text: string }
  if (plan.id === 'free') {
    advice =
      data.isExceeded
        ? {
            tone: 'over',
            title: 'Buy Pro now',
            text: `The Free plan's hard limit is reached, so new uploads or saves can fail. Pro costs $${pro.monthlyUsd}/month and includes ${formatBytes(pro.fileStorageBytes)} of file storage and ${formatBytes(pro.databaseBytes)} of database.`,
          }
        : highest >= 80
          ? {
              tone: 'warn',
              title: 'Plan to buy Pro soon',
              text: `You are using ${highest}% of a Free plan limit. Pro ($${pro.monthlyUsd}/month) gives ${formatBytes(pro.fileStorageBytes)} of file storage and ${formatBytes(pro.databaseBytes)} of database.`,
            }
          : {
              tone: 'ok',
              title: 'No purchase needed yet',
              text: `You are using ${data.storage.usedPercent}% of file storage and ${data.database.usedPercent}% of the database on the Free plan. Consider Pro ($${pro.monthlyUsd}/month) when either passes 80%, or if you need files larger than ${formatBytes(plan.maxFileBytes)}, backups, or a project that never pauses.`,
            }
  } else {
    advice =
      (data.billing.extraUsd ?? 0) > 0
        ? {
            tone: 'warn',
            title: `Extra usage: about ${usd(data.billing.extraUsd ?? 0)} this month`,
            text: `You are past what the ${plan.name} plan includes; the extra is billed at the rates below (if the spend cap is off in Supabase).`,
          }
        : {
            tone: 'ok',
            title: 'Within your plan',
            text: `Everything fits in what the ${plan.name} plan includes, so nothing extra is billed for storage.`,
          }
  }

  const tone =
    advice.tone === 'over'
      ? 'bg-red-50 border-red-200 text-red-800'
      : advice.tone === 'warn'
        ? 'bg-amber-50 border-amber-200 text-amber-900'
        : 'bg-emerald-50 border-emerald-200 text-emerald-900'

  const rows: [string, (p: SupabasePlan) => string][] = [
    ['Price', (p) => `${usd(p.monthlyUsd)} / month`],
    ['Database', (p) => formatBytes(p.databaseBytes)],
    ['File storage', (p) => formatBytes(p.fileStorageBytes)],
    ['Bandwidth (egress)', (p) => `${formatBytes(p.egressBytes)} / month`],
    ['Largest file', (p) => formatBytes(p.maxFileBytes)],
    ['Extra file storage', (p) => perGb(p.extraStoragePerGb)],
    ['Extra database', (p) => perGb(p.extraDatabasePerGb)],
    ['Extra bandwidth', (p) => perGb(p.extraEgressPerGb)],
  ]
  const plans = [SUPABASE_PLANS.free, SUPABASE_PLANS.pro, SUPABASE_PLANS.team]

  return (
    <div className="space-y-3">
      <h4 className="text-[12px] font-bold text-gray-500 uppercase tracking-wider">Plan &amp; Pricing</h4>

      {/* Current plan and bill */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
        <div className="p-3 bg-white border border-gray-200 rounded-xl">
          <div className="flex items-center gap-2 text-blue-600 mb-1">
            <CreditCard className="w-4 h-4" />
            <span className="text-xs font-semibold">Your plan</span>
          </div>
          <div className="text-[14px] font-bold">{plan.name}</div>
          <div className="text-[11px] text-gray-500">{usd(plan.monthlyUsd)} per month</div>
        </div>
        <div className="p-3 bg-white border border-gray-200 rounded-xl">
          <div className="text-xs font-semibold text-gray-600 mb-1">Estimated storage bill</div>
          <div className="text-[14px] font-bold">{total === null ? 'Over the limit' : `${usd(total)} / month`}</div>
          <div className="text-[11px] text-gray-500">
            {total === null ? 'Free plan cannot go over: upgrade' : `Plan ${usd(data.billing.baseUsd)} + extra ${usd(data.billing.extraUsd ?? 0)}`}
          </div>
        </div>
        <div className="p-3 bg-white border border-gray-200 rounded-xl">
          <div className="text-xs font-semibold text-gray-600 mb-1">Set in Supabase</div>
          {data.bucket ? (
            <>
              <div className="text-[14px] font-bold">
                {data.bucket.maxFileBytes ? `${formatBytes(data.bucket.maxFileBytes)} per file` : 'No file limit'}
              </div>
              <div className="text-[11px] text-gray-500">
                {data.bucket.allowedTypes ? `${data.bucket.allowedTypes} file types allowed` : 'Any file type'} ·{' '}
                {data.bucket.isPublic ? 'public' : 'private'} bucket
              </div>
            </>
          ) : (
            <div className="text-[11px] text-gray-500">Bucket settings unavailable</div>
          )}
        </div>
      </div>

      {/* Do we need to buy? */}
      <div className={`p-3.5 rounded-xl border ${tone}`}>
        <p className="font-bold text-[13px]">{advice.title}</p>
        <p className="text-[12px] mt-0.5 leading-relaxed">{advice.text}</p>
      </div>

      {/* Plans side by side */}
      <div className="border border-gray-200 rounded-xl overflow-x-auto">
        <table className="w-full text-[11.5px]">
          <thead>
            <tr className="bg-gray-50 text-gray-600">
              <th className="text-left font-semibold px-3 py-2">Supabase plan</th>
              {plans.map((p) => (
                <th
                  key={p.id}
                  className={`text-left font-semibold px-3 py-2 ${p.id === plan.id ? 'text-blue-700 bg-blue-50' : ''}`}
                >
                  {p.name}
                  {p.id === plan.id && <span className="ml-1 text-[10px] font-medium">(current)</span>}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map(([label, value]) => (
              <tr key={label} className="border-t border-gray-100">
                <td className="px-3 py-1.5 text-gray-500">{label}</td>
                {plans.map((p) => (
                  <td key={p.id} className={`px-3 py-1.5 text-milanote-dark ${p.id === plan.id ? 'bg-blue-50/60 font-semibold' : ''}`}>
                    {value(p)}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <p className="text-[10.5px] text-gray-400 leading-relaxed">
        Prices in USD from{' '}
        <a href={SUPABASE_PRICING_URL} target="_blank" rel="noreferrer" className="underline hover:text-gray-600">
          supabase.com/pricing
        </a>{' '}
        (checked {SUPABASE_PRICES_CHECKED}), excluding tax. Paid plans may add compute costs above the included $10 credit.
        Bandwidth use is not measured here: see Usage in the Supabase dashboard. The plan shown comes from SUPABASE_PLAN in
        .env.local.
      </p>
    </div>
  )
}

export function DatabaseStorageModal({
  isOpen,
  onClose,
}: {
  isOpen: boolean
  onClose: () => void
}) {
  const [data, setData] = useState<StorageData | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const fetchData = async () => {
    setLoading(true)
    setError(null)
    try {
      const res = await fetch('/api/admin/database-storage')
      const json = await res.json()
      if (!res.ok || !json.success) {
        throw new Error(json.error || 'Failed to fetch storage data')
      }
      setData(json)
    } catch (err: any) {
      setError(err.message || 'Could not load storage details')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    if (isOpen) {
      void fetchData()
    }
  }, [isOpen])

  if (!isOpen) return null

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-xs p-4 animate-in fade-in duration-150">
      <div className="bg-white rounded-2xl shadow-2xl border border-gray-200 w-full max-w-2xl max-h-[90vh] flex flex-col overflow-hidden animate-in zoom-in-95 duration-150">
        {/* Header */}
        <div className="px-6 py-4 border-b border-gray-100 flex items-center justify-between bg-gray-50/70">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-blue-50 border border-blue-200 flex items-center justify-center text-blue-600">
              <Database className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="font-bold text-[16px] text-milanote-dark">Supabase Database & Storage</h3>
                {data && (
                  <span
                    className={`inline-flex items-center gap-1 text-[11px] font-semibold px-2 py-0.5 rounded-full ${
                      data.status === 'exceeded'
                        ? 'bg-red-100 text-red-700'
                        : data.status === 'warning'
                        ? 'bg-amber-100 text-amber-800'
                        : 'bg-green-100 text-green-700'
                    }`}
                  >
                    {data.status === 'exceeded' && <XCircle className="w-3 h-3" />}
                    {data.status === 'warning' && <AlertTriangle className="w-3 h-3" />}
                    {data.status === 'normal' && <CheckCircle className="w-3 h-3" />}
                    {data.status === 'exceeded' ? 'Limit Exceeded' : data.status === 'warning' ? 'Storage Warning' : 'Normal'}
                  </span>
                )}
              </div>
              <p className="text-[12px] text-milanote-muted">Live database and storage metrics for administrators</p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={fetchData}
              disabled={loading}
              className="p-1.5 rounded-lg text-gray-500 hover:text-gray-700 hover:bg-gray-200 transition-colors cursor-pointer"
              title="Refresh metrics"
            >
              <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
            </button>
            <button
              onClick={onClose}
              className="p-1.5 rounded-lg text-gray-400 hover:text-gray-600 hover:bg-gray-100 transition-colors cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Content */}
        <div className="p-6 overflow-y-auto space-y-5 text-milanote-dark">
          {loading && !data ? (
            <div className="py-12 flex flex-col items-center justify-center gap-3 text-milanote-muted">
              <RefreshCw className="w-6 h-6 animate-spin text-blue-600" />
              <span className="text-sm">Calculating database and asset storage...</span>
            </div>
          ) : error ? (
            <div className="p-4 bg-red-50 border border-red-200 rounded-xl text-red-700 text-sm flex items-start gap-3">
              <AlertTriangle className="w-5 h-5 shrink-0 mt-0.5 text-red-600" />
              <div>
                <p className="font-semibold">Failed to load storage status</p>
                <p className="text-xs mt-0.5">{error}</p>
              </div>
            </div>
          ) : data ? (
            <>
              {/* Alert Notification if Exceeded or Warning */}
              {data.alertMessage && (
                <div
                  className={`p-4 rounded-xl border flex items-start gap-3 ${
                    data.isExceeded
                      ? 'bg-red-50 border-red-200 text-red-800'
                      : 'bg-amber-50 border-amber-200 text-amber-900'
                  }`}
                >
                  <AlertTriangle
                    className={`w-5 h-5 shrink-0 mt-0.5 ${
                      data.isExceeded ? 'text-red-600' : 'text-amber-600'
                    }`}
                  />
                  <div>
                    <h4 className="font-bold text-[13.5px]">
                      {data.isExceeded ? 'Storage Limit Alert' : 'Storage Capacity Notice'}
                    </h4>
                    <p className="text-[12px] mt-0.5 leading-relaxed">{data.alertMessage}</p>
                  </div>
                </div>
              )}

              {/* File Storage Usage Progress */}
              <div className="bg-gray-50 border border-gray-200 rounded-xl p-4 space-y-3">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <HardDrive className="w-4 h-4 text-blue-600" />
                    <span className="font-bold text-[13.5px] text-milanote-dark">
                      File Assets Bucket (`board-assets`)
                    </span>
                  </div>
                  <span className="text-[12px] font-semibold text-gray-700">
                    {formatBytes(data.storage.usedBytes)} / {formatBytes(data.storage.limitBytes)} ({data.storage.usedPercent}%)
                  </span>
                </div>

                {/* Progress bar */}
                <div className="w-full bg-gray-200 rounded-full h-3 overflow-hidden">
                  <div
                    className={`h-full rounded-full transition-all duration-500 ${
                      data.storage.isExceeded
                        ? 'bg-red-600'
                        : data.storage.isNearLimit
                        ? 'bg-amber-500'
                        : 'bg-blue-600'
                    }`}
                    style={{ width: `${Math.min(100, Math.max(2, data.storage.usedPercent))}%` }}
                  />
                </div>

                <div className="flex items-center justify-between text-[11px] text-milanote-muted pt-1">
                  <span>Total uploaded assets: <strong>{data.storage.totalAssets}</strong></span>
                  <span>
                    {SUPABASE_PLANS[data.planId].name} plan quota: {formatBytes(data.storage.limitBytes)}
                  </span>
                </div>
              </div>

              {/* Media Breakdown Grid */}
              <div>
                <h4 className="text-[12px] font-bold text-gray-500 uppercase tracking-wider mb-2.5">
                  Assets by Media Type
                </h4>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                  <div className="p-3 bg-white border border-gray-200 rounded-xl">
                    <div className="flex items-center gap-2 text-blue-600 mb-1">
                      <FileImage className="w-4 h-4" />
                      <span className="text-xs font-semibold">Images</span>
                    </div>
                    <div className="text-[14px] font-bold">{formatBytes(data.storage.breakdown.images.bytes)}</div>
                    <div className="text-[11px] text-gray-500">{data.storage.breakdown.images.count} files</div>
                  </div>

                  <div className="p-3 bg-white border border-gray-200 rounded-xl">
                    <div className="flex items-center gap-2 text-purple-600 mb-1">
                      <Video className="w-4 h-4" />
                      <span className="text-xs font-semibold">Videos</span>
                    </div>
                    <div className="text-[14px] font-bold">{formatBytes(data.storage.breakdown.videos.bytes)}</div>
                    <div className="text-[11px] text-gray-500">{data.storage.breakdown.videos.count} files</div>
                  </div>

                  <div className="p-3 bg-white border border-gray-200 rounded-xl">
                    <div className="flex items-center gap-2 text-emerald-600 mb-1">
                      <Music className="w-4 h-4" />
                      <span className="text-xs font-semibold">Audio</span>
                    </div>
                    <div className="text-[14px] font-bold">{formatBytes(data.storage.breakdown.audio.bytes)}</div>
                    <div className="text-[11px] text-gray-500">{data.storage.breakdown.audio.count} files</div>
                  </div>

                  <div className="p-3 bg-white border border-gray-200 rounded-xl">
                    <div className="flex items-center gap-2 text-amber-600 mb-1">
                      <FileText className="w-4 h-4" />
                      <span className="text-xs font-semibold">Documents</span>
                    </div>
                    <div className="text-[14px] font-bold">{formatBytes(data.storage.breakdown.documents.bytes)}</div>
                    <div className="text-[11px] text-gray-500">{data.storage.breakdown.documents.count} files</div>
                  </div>
                </div>
              </div>

              {/* Database Table Rows */}
              <div>
                <h4 className="text-[12px] font-bold text-gray-500 uppercase tracking-wider mb-2.5">
                  Database Tables Record Counts
                </h4>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 text-xs">
                  <div className="p-2.5 bg-gray-50 border border-gray-100 rounded-lg flex justify-between items-center">
                    <span className="text-gray-600">board_elements</span>
                    <strong className="text-milanote-dark">{data.database.tables.board_elements}</strong>
                  </div>
                  <div className="p-2.5 bg-gray-50 border border-gray-100 rounded-lg flex justify-between items-center">
                    <span className="text-gray-600">boards</span>
                    <strong className="text-milanote-dark">{data.database.tables.boards}</strong>
                  </div>
                  <div className="p-2.5 bg-gray-50 border border-gray-100 rounded-lg flex justify-between items-center">
                    <span className="text-gray-600">workspaces</span>
                    <strong className="text-milanote-dark">{data.database.tables.workspaces}</strong>
                  </div>
                  <div className="p-2.5 bg-gray-50 border border-gray-100 rounded-lg flex justify-between items-center">
                    <span className="text-gray-600">profiles</span>
                    <strong className="text-milanote-dark">{data.database.tables.profiles}</strong>
                  </div>
                  <div className="p-2.5 bg-gray-50 border border-gray-100 rounded-lg flex justify-between items-center">
                    <span className="text-gray-600">comments</span>
                    <strong className="text-milanote-dark">{data.database.tables.comments}</strong>
                  </div>
                  <div className="p-2.5 bg-gray-50 border border-gray-100 rounded-lg flex justify-between items-center">
                    <span className="text-gray-600">activity_logs</span>
                    <strong className="text-milanote-dark">{data.database.tables.activity_logs}</strong>
                  </div>
                </div>
                <div className="mt-2 text-[11px] text-milanote-muted flex items-center justify-between">
                  <span>Total database rows: <strong>{data.database.totalRows}</strong></span>
                  <span>
                    Est. DB size: <strong>{formatBytes(data.database.estimatedBytes)}</strong> /{' '}
                    {formatBytes(data.database.limitBytes)}
                  </span>
                </div>
              </div>

              <PlanAndPricing data={data} />
            </>
          ) : null}
        </div>

        {/* Footer */}
        <div className="px-6 py-3.5 border-t border-gray-100 bg-gray-50 flex items-center justify-between">
          <div className="text-[11.5px] text-milanote-muted">
            Monitored for <span className="font-semibold text-gray-700">admin@supermajor.in</span> &amp; <span className="font-semibold text-gray-700">sasi@supermajor.in</span>
          </div>
          <div className="flex items-center gap-2">
            <a
              href="/admin/assets"
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg bg-gray-200 hover:bg-gray-300 text-gray-800 transition-colors"
            >
              <ExternalLink className="w-3.5 h-3.5" />
              Manage Assets
            </a>
            <button
              onClick={onClose}
              className="px-4 py-1.5 text-xs font-semibold rounded-lg bg-milanote-dark text-white hover:bg-black transition-colors cursor-pointer"
            >
              Done
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}
