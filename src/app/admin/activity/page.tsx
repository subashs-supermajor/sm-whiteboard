'use client'

import React, { useState, useEffect } from 'react'
import {
  Activity,
  Search,
  Filter,
  RefreshCw,
  Clock,
  User,
  Shield,
  Download,
  Code,
  X,
  AlertTriangle,
  CheckCircle,
  Layers,
  HardDrive,
  Settings,
} from 'lucide-react'
import type { AdminAuditLog } from '@/types/admin'
import { DismissButton } from '@/components/common/DismissButton'

function getActionBadge(action: string) {
  if (action.includes('delete') || action.includes('suspend')) {
    return 'bg-red-500/10 text-red-400 border-red-500/20'
  }
  if (action.includes('reactivate') || action.includes('create') || action.includes('setup')) {
    return 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20'
  }
  if (action.includes('password') || action.includes('role')) {
    return 'bg-amber-500/10 text-amber-400 border-amber-500/20'
  }
  return 'bg-indigo-500/10 text-indigo-400 border-indigo-500/20'
}

function getTargetIcon(targetType: string) {
  switch (targetType.toLowerCase()) {
    case 'user':
      return <User className="w-3.5 h-3.5 text-blue-400" />
    case 'workspace':
      return <Layers className="w-3.5 h-3.5 text-purple-400" />
    case 'board':
      return <Layers className="w-3.5 h-3.5 text-emerald-400" />
    case 'asset':
      return <HardDrive className="w-3.5 h-3.5 text-amber-400" />
    case 'app_settings':
      return <Settings className="w-3.5 h-3.5 text-cyan-400" />
    default:
      return <Shield className="w-3.5 h-3.5 text-[#64748b]" />
  }
}

export default function AdminActivityPage() {
  const [logs, setLogs] = useState<AdminAuditLog[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [actionFilter, setActionFilter] = useState('all')
  const [targetFilter, setTargetFilter] = useState('all')
  const [searchQuery, setSearchQuery] = useState('')
  const [limit, setLimit] = useState(100)
  const [sourceFilter, setSourceFilter] = useState<'all' | 'user' | 'admin'>('all')
  const [userLogAvailable, setUserLogAvailable] = useState(true)
  const [selectedLog, setSelectedLog] = useState<AdminAuditLog | null>(null)
  const [error, setError] = useState<string | null>(null)

  const fetchLogs = async () => {
    setIsLoading(true)
    setError(null)
    try {
      const params = new URLSearchParams()
      if (actionFilter !== 'all') params.set('action', actionFilter)
      if (targetFilter !== 'all') params.set('targetType', targetFilter)
      params.set('limit', limit.toString())
      params.set('source', sourceFilter)

      const res = await fetch(`/api/admin/activity?${params.toString()}`)
      if (!res.ok) {
        const data = await res.json()
        throw new Error(data.error || 'Failed to fetch audit activity')
      }
      const data = await res.json()
      setLogs(data.logs || [])
      setUserLogAvailable(data.userLogAvailable !== false)
    } catch (err: any) {
      setError(err.message || 'Error loading logs')
    } finally {
      setIsLoading(false)
    }
  }

  useEffect(() => {
    fetchLogs()
  }, [actionFilter, targetFilter, limit, sourceFilter])

  const filteredLogs = logs.filter((log) => {
    if (!searchQuery) return true
    const q = searchQuery.toLowerCase()
    return (
      log.action.toLowerCase().includes(q) ||
      (log.actorEmail && log.actorEmail.toLowerCase().includes(q)) ||
      log.targetType.toLowerCase().includes(q) ||
      (log.targetId && log.targetId.toLowerCase().includes(q)) ||
      (log.targetTitle && log.targetTitle.toLowerCase().includes(q)) ||
      JSON.stringify(log.details).toLowerCase().includes(q)
    )
  })

  const exportToJson = () => {
    const dataStr = 'data:text/json;charset=utf-8,' + encodeURIComponent(JSON.stringify(filteredLogs, null, 2))
    const downloadAnchor = document.createElement('a')
    downloadAnchor.setAttribute('href', dataStr)
    downloadAnchor.setAttribute('download', `admin-audit-logs-${new Date().toISOString().split('T')[0]}.json`)
    document.body.appendChild(downloadAnchor)
    downloadAnchor.click()
    downloadAnchor.remove()
  }

  const exportToCsv = () => {
    const headers = ['Timestamp', 'Action', 'Actor Email', 'Target Type', 'Target ID', 'IP Address', 'Details']
    const rows = filteredLogs.map((l) => [
      `"${l.createdAt}"`,
      `"${l.action}"`,
      `"${l.actorEmail || ''}"`,
      `"${l.targetType}"`,
      `"${l.targetId || ''}"`,
      `"${l.ipAddress || ''}"`,
      `"${JSON.stringify(l.details).replace(/"/g, '""')}"`,
    ])
    const csvContent = 'data:text/csv;charset=utf-8,' + [headers.join(','), ...rows.map((e) => e.join(','))].join('\n')
    const encodedUri = encodeURI(csvContent)
    const link = document.createElement('a')
    link.setAttribute('href', encodedUri)
    link.setAttribute('download', `admin-audit-logs-${new Date().toISOString().split('T')[0]}.csv`)
    document.body.appendChild(link)
    link.click()
    link.remove()
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-[#1b2536] flex items-center gap-2">
            <Activity className="w-7 h-7 text-indigo-400" />
            Audit Trail & Activity
          </h1>
          <p className="text-sm text-[#64748b] mt-1">
            What every user does in the app, plus administrative and security actions. Records cannot be edited or deleted.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={exportToJson}
            disabled={filteredLogs.length === 0}
            className="px-3 py-2 bg-white hover:bg-[#f4f5f7] border border-[#dfe1e2] text-[#334155] rounded-lg text-sm flex items-center gap-1.5 transition"
            title="Export as JSON"
          >
            <Download className="w-4 h-4 text-emerald-400" />
            JSON
          </button>
          <button
            onClick={exportToCsv}
            disabled={filteredLogs.length === 0}
            className="px-3 py-2 bg-white hover:bg-[#f4f5f7] border border-[#dfe1e2] text-[#334155] rounded-lg text-sm flex items-center gap-1.5 transition"
            title="Export as CSV"
          >
            <Download className="w-4 h-4 text-blue-400" />
            CSV
          </button>
          <button
            onClick={fetchLogs}
            disabled={isLoading}
            className="px-3 py-2 bg-white hover:bg-[#f4f5f7] border border-[#dfe1e2] text-[#334155] rounded-lg text-sm flex items-center gap-2 transition"
          >
            <RefreshCw className={`w-4 h-4 ${isLoading ? 'animate-spin' : ''}`} />
            Refresh
          </button>
        </div>
      </div>

      {/* Filter and Search Bar */}
      <div className="bg-white border border-[#dfe1e2] rounded-xl p-4 space-y-3">
        <div className="flex flex-col md:flex-row gap-3">
          <div className="relative flex-1">
            <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-[#64748b]" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search by action, actor, target ID, or keyword in details..."
              className="w-full bg-white border border-[#dfe1e2] rounded-lg pl-9 pr-4 py-2 text-sm text-[#1b2536] placeholder-[#94a3b8] focus:outline-none focus:border-neutral-600"
            />
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <select
              value={sourceFilter}
              onChange={(e) => setSourceFilter(e.target.value as 'all' | 'user' | 'admin')}
              aria-label="Activity source"
              className="bg-white border border-[#dfe1e2] rounded-lg px-3 py-2 text-sm text-[#334155] focus:outline-none focus:border-neutral-600"
            >
              <option value="all">All activity</option>
              <option value="user">User activity</option>
              <option value="admin">Admin actions</option>
            </select>
            <select
              value={actionFilter}
              onChange={(e) => setActionFilter(e.target.value)}
              className="bg-white border border-[#dfe1e2] rounded-lg px-3 py-2 text-sm text-[#334155] focus:outline-none focus:border-neutral-600"
            >
              <option value="all">All Actions</option>
              <optgroup label="User activity">
                <option value="signed_in">signed_in</option>
                <option value="board_created">board_created</option>
                <option value="board_renamed">board_renamed</option>
                <option value="board_deleted">board_deleted</option>
                <option value="board_duplicated">board_duplicated</option>
                <option value="template_applied">template_applied</option>
                <option value="card_added">card_added</option>
                <option value="card_deleted">card_deleted</option>
                <option value="board_imported">board_imported</option>
                <option value="workspace_imported">workspace_imported</option>
                <option value="board_exported">board_exported</option>
                <option value="workspace_exported">workspace_exported</option>
              </optgroup>
              <optgroup label="Admin actions">
              <option value="super_admin_initialized">super_admin_initialized</option>
              <option value="user_suspended">user_suspended</option>
              <option value="user_reactivated">user_reactivated</option>
              <option value="user_role_updated">user_role_updated</option>
              <option value="user_deleted">user_deleted</option>
              <option value="workspace_updated">workspace_updated</option>
              <option value="workspace_deleted">workspace_deleted</option>
              <option value="board_updated">board_updated</option>
              <option value="board_deleted">board_deleted</option>
              <option value="asset_deleted">asset_deleted</option>
              <option value="app_settings_updated">app_settings_updated</option>
              <option value="admin_password_changed">admin_password_changed</option>
              </optgroup>
            </select>
            <select
              value={targetFilter}
              onChange={(e) => setTargetFilter(e.target.value)}
              className="bg-white border border-[#dfe1e2] rounded-lg px-3 py-2 text-sm text-[#334155] focus:outline-none focus:border-neutral-600"
            >
              <option value="all">All Targets</option>
              <option value="user">User</option>
              <option value="workspace">Workspace</option>
              <option value="board">Board</option>
              <option value="asset">Asset</option>
              <option value="app_settings">App Settings</option>
              <option value="auth">Auth</option>
            </select>
            <select
              value={limit}
              onChange={(e) => setLimit(Number(e.target.value))}
              className="bg-white border border-[#dfe1e2] rounded-lg px-3 py-2 text-sm text-[#334155] focus:outline-none focus:border-neutral-600"
            >
              <option value={50}>50 logs</option>
              <option value={100}>100 logs</option>
              <option value={250}>250 logs</option>
              <option value={500}>500 logs</option>
            </select>
          </div>
        </div>
      </div>

      {!userLogAvailable && (
        <div className="p-4 bg-amber-500/10 border border-amber-500/30 rounded-lg text-amber-300 text-sm">
          User activity is not being recorded yet: the database table is missing. Run the migration
          <span className="font-mono"> 20261125000000_user_activity_logs.sql </span>
          in the Supabase SQL Editor.
        </div>
      )}

      {/* Logs Table */}
      {error && (
        <div className="p-4 bg-red-500/10 border border-red-500/30 rounded-lg text-red-400 text-sm flex items-center gap-2">
          <span className="flex-1">{error}</span>
          <DismissButton onClick={() => setError(null)} className="text-red-400 hover:bg-red-500/20 hover:text-red-200" />
        </div>
      )}

      {isLoading ? (
        <div className="py-20 text-center text-[#64748b]">
          <RefreshCw className="w-8 h-8 animate-spin mx-auto mb-2 text-[#64748b]" />
          Loading audit trail...
        </div>
      ) : filteredLogs.length === 0 ? (
        <div className="py-20 text-center bg-[#f8fafc] border border-[#dfe1e2] rounded-xl">
          <Activity className="w-12 h-12 text-[#94a3b8] mx-auto mb-3" />
          <p className="text-[#64748b] font-medium">No audit records found</p>
          <p className="text-xs text-[#94a3b8] mt-1">
            {searchQuery || actionFilter !== 'all' || targetFilter !== 'all'
              ? 'Try widening your filters'
              : 'Audit events will appear as administrative actions occur'}
          </p>
        </div>
      ) : (
        <div className="bg-white border border-[#dfe1e2] rounded-xl overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm text-[#334155]">
              <thead className="bg-white/90 text-xs uppercase text-[#64748b] border-b border-[#dfe1e2]">
                <tr>
                  <th className="py-3 px-4">Timestamp</th>
                  <th className="py-3 px-4">Action</th>
                  <th className="py-3 px-4">Actor</th>
                  <th className="py-3 px-4">Target</th>
                  <th className="py-3 px-4">IP Address</th>
                  <th className="py-3 px-4 text-right">Details</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#dfe1e2]">
                {filteredLogs.map((log) => (
                  <tr key={log.id} className="hover:bg-[#f8fafc] transition">
                    <td className="py-3 px-4 text-xs text-[#64748b] whitespace-nowrap">
                      <div className="flex items-center gap-1.5">
                        <Clock className="w-3.5 h-3.5 text-[#64748b]" />
                        <span>{new Date(log.createdAt).toLocaleString()}</span>
                      </div>
                    </td>
                    <td className="py-3 px-4">
                      <span
                        className={`inline-block px-2 py-0.5 rounded text-xs font-mono font-medium border ${getActionBadge(
                          log.action
                        )}`}
                      >
                        {log.action}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-xs">
                      <div className="flex items-center gap-1.5">
                        <span
                          className={`px-1.5 py-px rounded text-[10px] font-semibold uppercase tracking-wide ${
                            log.source === 'user' ? 'bg-sky-500/10 text-sky-300' : 'bg-violet-500/10 text-violet-300'
                          }`}
                        >
                          {log.source === 'user' ? 'User' : 'Admin'}
                        </span>
                        <span className="text-[#1b2536] font-medium" title={log.actorId || undefined}>
                          {log.actorEmail || 'System'}
                        </span>
                      </div>
                    </td>
                    <td className="py-3 px-4 text-xs">
                      <div className="flex items-center gap-1.5">
                        {getTargetIcon(log.targetType)}
                        <span className="capitalize text-[#334155] font-medium">{log.targetType}</span>
                        {log.targetTitle && (
                          <span className="text-[#64748b] truncate max-w-[180px]" title={log.targetTitle}>
                            “{log.targetTitle}”
                          </span>
                        )}
                        {log.targetId && (
                          <span className="font-mono text-[#64748b] text-[11px] truncate max-w-[120px]">
                            #{log.targetId.slice(0, 8)}
                          </span>
                        )}
                      </div>
                    </td>
                    <td className="py-3 px-4 text-xs font-mono text-[#64748b]">
                      {log.ipAddress || '—'}
                    </td>
                    <td className="py-3 px-4 text-right">
                      <button
                        onClick={() => setSelectedLog(log)}
                        className="px-2.5 py-1 bg-[#f4f5f7] hover:bg-neutral-700 text-[#334155] hover:text-[#1b2536] rounded text-xs font-mono inline-flex items-center gap-1 transition"
                      >
                        <Code className="w-3 h-3 text-indigo-400" />
                        Payload
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* JSON Payload Detail Modal */}
      {selectedLog && (
        <div className="fixed inset-0 z-50 bg-black/80 flex items-center justify-center p-4">
          <div className="bg-white border border-[#dfe1e2] rounded-xl max-w-2xl w-full max-h-[85vh] flex flex-col overflow-hidden">
            <div className="p-4 border-b border-[#dfe1e2] flex items-center justify-between">
              <div>
                <h3 className="font-semibold text-[#1b2536] flex items-center gap-2">
                  <Activity className="w-4 h-4 text-indigo-400" />
                  Audit Record: {selectedLog.action}
                </h3>
                <p className="text-xs text-[#64748b] mt-0.5">
                  ID: <span className="font-mono">{selectedLog.id}</span>
                </p>
              </div>
              <button
                onClick={() => setSelectedLog(null)}
                className="p-1 text-[#64748b] hover:text-[#1b2536]"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="p-4 overflow-auto flex-1 space-y-4">
              <div className="grid grid-cols-2 gap-3 text-xs bg-white p-3 rounded-lg border border-[#dfe1e2]">
                <div>
                  <span className="text-[#64748b] block">Actor:</span>
                  <span className="text-[#1b2536] font-mono">{selectedLog.actorEmail}</span>
                </div>
                <div>
                  <span className="text-[#64748b] block">Timestamp:</span>
                  <span className="text-[#1b2536]">{new Date(selectedLog.createdAt).toISOString()}</span>
                </div>
                <div>
                  <span className="text-[#64748b] block">Target Type:</span>
                  <span className="text-[#1b2536] capitalize">{selectedLog.targetType}</span>
                </div>
                <div>
                  <span className="text-[#64748b] block">Target ID:</span>
                  <span className="text-[#1b2536] font-mono">{selectedLog.targetId || 'N/A'}</span>
                </div>
                <div>
                  <span className="text-[#64748b] block">IP Address:</span>
                  <span className="text-[#1b2536] font-mono">{selectedLog.ipAddress || 'Internal/Server'}</span>
                </div>
              </div>

              <div>
                <div className="text-xs font-semibold text-[#64748b] mb-1 flex items-center gap-1.5">
                  <Code className="w-3.5 h-3.5 text-indigo-400" />
                  Details Payload (JSON)
                </div>
                <pre className="p-4 bg-white border border-[#dfe1e2] rounded-lg text-xs font-mono text-emerald-400 overflow-x-auto max-h-64">
                  {JSON.stringify(selectedLog.details, null, 2)}
                </pre>
              </div>
            </div>
            <div className="p-3 border-t border-[#dfe1e2] flex justify-end">
              <button
                onClick={() => setSelectedLog(null)}
                className="px-4 py-1.5 bg-[#f4f5f7] hover:bg-neutral-700 text-[#334155] rounded-lg text-sm transition"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
