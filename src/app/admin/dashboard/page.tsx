'use client'

import React, { useState, useEffect } from 'react'
import Link from 'next/link'
import {
  Users,
  FolderKanban,
  Layers,
  FileBox,
  UserCheck,
  UserX,
  Activity,
  ArrowUpRight,
  RefreshCw,
  HardDrive,
  Shield,
  Sparkles,
  Clock,
} from 'lucide-react'
import type { DashboardStats } from '@/types/admin'
import { DismissButton } from '@/components/common/DismissButton'

export default function AdminDashboardPage() {
  const [stats, setStats] = useState<DashboardStats | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const fetchStats = async () => {
    setIsLoading(true)
    setError(null)
    try {
      const res = await fetch('/api/admin/stats')
      if (!res.ok) {
        const data = await res.json()
        throw new Error(data.error || 'Failed to load administrative statistics')
      }
      const data = await res.json()
      setStats(data)
    } catch (err: any) {
      setError(err.message || 'Error loading dashboard')
    } finally {
      setIsLoading(false)
    }
  }

  useEffect(() => {
    fetchStats()
  }, [])

  const formatBytes = (bytes: number) => {
    if (!bytes || bytes === 0) return '0 B'
    const k = 1024
    const sizes = ['B', 'KB', 'MB', 'GB']
    const i = Math.floor(Math.log(bytes) / Math.log(k))
    return `${(bytes / Math.pow(k, i)).toFixed(1)} ${sizes[i]}`
  }

  const formatDate = (isoString?: string) => {
    if (!isoString) return 'Just now'
    return new Date(isoString).toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    })
  }

  return (
    <div className="space-y-6 max-w-7xl mx-auto">
      {/* Top Banner / Welcome */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 bg-white p-6 rounded-2xl text-[#1b2536] shadow-card border border-[#dfe1e2]">
        <div>
          <div className="inline-flex items-center space-x-2 px-2.5 py-0.5 rounded-full bg-blue-50 text-[#5882f8] border border-blue-100 text-[11px] font-semibold uppercase tracking-wider mb-2">
            <Shield className="w-3.5 h-3.5" />
            <span>Super Administrator Console</span>
          </div>
          <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-[#1b2536]">System Overview & Metrics</h1>
          <p className="text-xs sm:text-sm text-[#64748b] mt-1">
            Real-time multi-tenant monitoring across all users, workspaces, and canvas boards.
          </p>
        </div>

        <div className="flex items-center space-x-2.5">
          <button
            onClick={fetchStats}
            disabled={isLoading}
            className="flex items-center space-x-2 px-3.5 py-2 bg-[#f4f5f7] hover:bg-[#ebedee] text-[#1b2536] rounded-lg text-xs font-semibold transition-colors border border-[#dfe1e2] cursor-pointer disabled:opacity-50"
            title="Refresh Metrics"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${isLoading ? 'animate-spin' : ''}`} />
            <span>Refresh</span>
          </button>
        </div>
      </div>

      {error && (
        <div className="p-4 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs flex items-center justify-between">
          <span>{error}</span>
          <span className="flex items-center gap-2">
            <button onClick={fetchStats} className="font-semibold underline ml-2">
              Try again
            </button>
            <DismissButton onClick={() => setError(null)} className="text-rose-500 hover:bg-rose-100 hover:text-rose-800" />
          </span>
        </div>
      )}

      {/* 6 Key Metric Cards */}
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
        {/* Total Users */}
        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs flex flex-col justify-between">
          <div className="flex items-center justify-between text-slate-400 mb-2">
            <span className="text-xs font-medium">Total Users</span>
            <Users className="w-4 h-4 text-blue-600" />
          </div>
          <div className="text-2xl font-bold text-slate-900">
            {isLoading ? '...' : stats?.totalUsers || 0}
          </div>
          <div className="text-[11px] text-slate-500 mt-1">Registered accounts</div>
        </div>

        {/* Active Users */}
        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs flex flex-col justify-between">
          <div className="flex items-center justify-between text-slate-400 mb-2">
            <span className="text-xs font-medium">Active</span>
            <UserCheck className="w-4 h-4 text-emerald-600" />
          </div>
          <div className="text-2xl font-bold text-emerald-600">
            {isLoading ? '...' : stats?.activeUsers || 0}
          </div>
          <div className="text-[11px] text-slate-500 mt-1">In good standing</div>
        </div>

        {/* Suspended Users */}
        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs flex flex-col justify-between">
          <div className="flex items-center justify-between text-slate-400 mb-2">
            <span className="text-xs font-medium">Suspended</span>
            <UserX className="w-4 h-4 text-rose-600" />
          </div>
          <div className="text-2xl font-bold text-rose-600">
            {isLoading ? '...' : stats?.suspendedUsers || 0}
          </div>
          <div className="text-[11px] text-slate-500 mt-1">Access restricted</div>
        </div>

        {/* Total Workspaces */}
        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs flex flex-col justify-between">
          <div className="flex items-center justify-between text-slate-400 mb-2">
            <span className="text-xs font-medium">Workspaces</span>
            <FolderKanban className="w-4 h-4 text-indigo-600" />
          </div>
          <div className="text-2xl font-bold text-slate-900">
            {isLoading ? '...' : stats?.totalWorkspaces || 0}
          </div>
          <div className="text-[11px] text-slate-500 mt-1">Organization spaces</div>
        </div>

        {/* Total Boards */}
        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs flex flex-col justify-between">
          <div className="flex items-center justify-between text-slate-400 mb-2">
            <span className="text-xs font-medium">Total Boards</span>
            <Layers className="w-4 h-4 text-amber-600" />
          </div>
          <div className="text-2xl font-bold text-slate-900">
            {isLoading ? '...' : stats?.totalBoards || 0}
          </div>
          <div className="text-[11px] text-slate-500 mt-1">Root & nested boards</div>
        </div>

        {/* Cloud Assets & Storage */}
        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs flex flex-col justify-between">
          <div className="flex items-center justify-between text-slate-400 mb-2">
            <span className="text-xs font-medium">Cloud Files</span>
            <FileBox className="w-4 h-4 text-cyan-600" />
          </div>
          <div className="text-2xl font-bold text-slate-900">
            {isLoading ? '...' : stats?.totalAssets || 0}
          </div>
          <div className="text-[11px] text-slate-500 mt-1 truncate" title={formatBytes(stats?.totalStorageBytes || 0)}>
            {formatBytes(stats?.totalStorageBytes || 0)} used
          </div>
        </div>
      </div>

      {/* Main Grid: Recent Registrations & Recent Admin Activity */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Recent Registered Users */}
        <div className="bg-white rounded-2xl border border-slate-200 shadow-xs p-5 flex flex-col">
          <div className="flex items-center justify-between pb-3 mb-3 border-b border-slate-100">
            <div className="flex items-center space-x-2">
              <Users className="w-4 h-4 text-blue-600" />
              <h2 className="text-sm font-bold text-slate-900">Recent User Registrations</h2>
            </div>
            <Link
              href="/admin/users"
              prefetch={false}
              className="text-xs font-semibold text-blue-600 hover:text-blue-700 flex items-center space-x-1"
            >
              <span>View All</span>
              <ArrowUpRight className="w-3.5 h-3.5" />
            </Link>
          </div>

          <div className="flex-1 space-y-2.5">
            {isLoading ? (
              <div className="py-12 text-center text-xs text-slate-400">Loading user directory...</div>
            ) : !stats?.recentUsers?.length ? (
              <div className="py-12 text-center text-xs text-slate-400">No users registered yet.</div>
            ) : (
              stats.recentUsers.map((user) => (
                <div
                  key={user.id}
                  className="flex items-center justify-between p-2.5 rounded-lg hover:bg-slate-50 border border-slate-100 transition-colors"
                >
                  <div className="flex items-center space-x-3 min-w-0">
                    <div className="w-8 h-8 rounded-full bg-slate-100 border border-slate-200 flex items-center justify-center font-bold text-xs text-slate-700 shrink-0">
                      {(user.displayName || user.email).charAt(0).toUpperCase()}
                    </div>
                    <div className="min-w-0">
                      <div className="text-xs font-semibold text-slate-900 truncate flex items-center space-x-1.5">
                        <span>{user.displayName || 'Unnamed User'}</span>
                        {user.appRole === 'super_admin' && (
                          <span className="text-[9px] px-1.5 py-0.2 bg-blue-100 text-blue-800 rounded font-semibold">
                            Admin
                          </span>
                        )}
                        {user.isSuspended && (
                          <span className="text-[9px] px-1.5 py-0.2 bg-rose-100 text-rose-800 rounded font-semibold">
                            Suspended
                          </span>
                        )}
                      </div>
                      <div className="text-[11px] text-slate-400 truncate font-mono">{user.email}</div>
                    </div>
                  </div>

                  <div className="text-[11px] text-slate-400 shrink-0 text-right">
                    {formatDate(user.createdAt)}
                  </div>
                </div>
              ))
            )}
          </div>
        </div>

        {/* Recent Admin Audit Activity */}
        <div className="bg-white rounded-2xl border border-slate-200 shadow-xs p-5 flex flex-col">
          <div className="flex items-center justify-between pb-3 mb-3 border-b border-slate-100">
            <div className="flex items-center space-x-2">
              <Activity className="w-4 h-4 text-emerald-600" />
              <h2 className="text-sm font-bold text-slate-900">Recent Administrative Activity</h2>
            </div>
            <Link
              href="/admin/activity"
              prefetch={false}
              className="text-xs font-semibold text-blue-600 hover:text-blue-700 flex items-center space-x-1"
            >
              <span>View Audit Logs</span>
              <ArrowUpRight className="w-3.5 h-3.5" />
            </Link>
          </div>

          <div className="flex-1 space-y-2.5">
            {isLoading ? (
              <div className="py-12 text-center text-xs text-slate-400">Loading audit trail...</div>
            ) : !stats?.recentActivity?.length ? (
              <div className="py-12 text-center text-xs text-slate-400">
                No administrative actions logged yet.
              </div>
            ) : (
              stats.recentActivity.map((log) => (
                <div
                  key={log.id}
                  className="flex items-start justify-between p-2.5 rounded-lg hover:bg-slate-50 border border-slate-100 transition-colors text-xs"
                >
                  <div className="flex items-start space-x-2.5 min-w-0">
                    <span className="mt-0.5 w-2 h-2 rounded-full bg-blue-600 shrink-0" />
                    <div className="min-w-0">
                      <div className="font-semibold text-slate-900 capitalize truncate">
                        {log.action.replace(/_/g, ' ')}
                      </div>
                      <div className="text-[11px] text-slate-500 font-mono truncate">
                        by {log.actorEmail || 'System'} &bull; {log.targetType}
                      </div>
                    </div>
                  </div>

                  <div className="text-[11px] text-slate-400 shrink-0 ml-2">
                    {formatDate(log.createdAt)}
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  )
}
