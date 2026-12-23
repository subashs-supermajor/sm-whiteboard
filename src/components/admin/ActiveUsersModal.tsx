'use client'

import React, { useEffect, useState } from 'react'
import { Users, Radio, RefreshCw, X, Shield, Activity, Clock } from 'lucide-react'

interface ActiveUser {
  id: string
  email: string
  displayName: string
  avatarUrl: string | null
  appRole: string
  isSuspended: boolean
  lastActiveAt: string | null
  lastAction: string
  status: 'online' | 'active_today' | 'offline'
  relativeTime: string
}

interface ActiveUsersData {
  success: boolean
  onlineCount: number
  activeTodayCount: number
  totalUsers: number
  users: ActiveUser[]
}

export function ActiveUsersModal({
  isOpen,
  onClose,
}: {
  isOpen: boolean
  onClose: () => void
}) {
  const [data, setData] = useState<ActiveUsersData | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const fetchData = async () => {
    setLoading(true)
    setError(null)
    try {
      const res = await fetch('/api/admin/active-users')
      const json = await res.json()
      if (!res.ok || !json.success) {
        throw new Error(json.error || 'Failed to fetch active users')
      }
      setData(json)
    } catch (err: any) {
      setError(err.message || 'Could not load active users')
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
      <div className="bg-white rounded-2xl shadow-2xl border border-gray-200 w-full max-w-xl max-h-[85vh] flex flex-col overflow-hidden animate-in zoom-in-95 duration-150">
        {/* Header */}
        <div className="px-6 py-4 border-b border-gray-100 flex items-center justify-between bg-gray-50/70">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-emerald-50 border border-emerald-200 flex items-center justify-center text-emerald-600">
              <Users className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="font-bold text-[16px] text-milanote-dark">Active Workspace Users</h3>
                {data && (
                  <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800">
                    <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
                    {data.onlineCount} Online
                  </span>
                )}
              </div>
              <p className="text-[12px] text-milanote-muted">Live activity status across SM Whiteboard workspaces</p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={fetchData}
              disabled={loading}
              className="p-1.5 rounded-lg text-gray-500 hover:text-gray-700 hover:bg-gray-200 transition-colors cursor-pointer"
              title="Refresh users"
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

        {/* Stats Row */}
        {data && (
          <div className="grid grid-cols-3 gap-2 px-6 py-3 bg-gray-50/40 border-b border-gray-100 text-center">
            <div className="py-1">
              <div className="text-[16px] font-bold text-emerald-600">{data.onlineCount}</div>
              <div className="text-[11px] text-gray-500 font-medium">Online Now</div>
            </div>
            <div className="py-1 border-x border-gray-200">
              <div className="text-[16px] font-bold text-blue-600">{data.activeTodayCount}</div>
              <div className="text-[11px] text-gray-500 font-medium">Active Today</div>
            </div>
            <div className="py-1">
              <div className="text-[16px] font-bold text-gray-700">{data.totalUsers}</div>
              <div className="text-[11px] text-gray-500 font-medium">Total Registered</div>
            </div>
          </div>
        )}

        {/* User list */}
        <div className="p-6 overflow-y-auto space-y-2 text-milanote-dark flex-1">
          {loading && !data ? (
            <div className="py-12 flex flex-col items-center justify-center gap-3 text-milanote-muted">
              <RefreshCw className="w-6 h-6 animate-spin text-emerald-600" />
              <span className="text-sm">Checking active user sessions...</span>
            </div>
          ) : error ? (
            <div className="p-4 bg-red-50 border border-red-200 rounded-xl text-red-700 text-sm">
              <p className="font-semibold">Failed to load active users</p>
              <p className="text-xs mt-0.5">{error}</p>
            </div>
          ) : data?.users.length === 0 ? (
            <div className="py-12 text-center text-gray-400 text-sm">No active users recorded.</div>
          ) : (
            data?.users.map((u) => {
              const isOnline = u.status === 'online'
              const initial = (u.displayName || u.email || 'U').charAt(0).toUpperCase()
              return (
                <div
                  key={u.id}
                  className="flex items-center justify-between p-3 rounded-xl border border-gray-100 hover:border-gray-200 hover:bg-gray-50/60 transition-colors"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    {/* Avatar with status indicator */}
                    <div className="relative shrink-0">
                      {u.avatarUrl ? (
                        <img
                          src={u.avatarUrl}
                          alt={u.displayName}
                          className="w-10 h-10 rounded-full object-cover border border-gray-200"
                        />
                      ) : (
                        <div className="w-10 h-10 rounded-full bg-gradient-to-tr from-blue-600 to-indigo-600 text-white font-bold flex items-center justify-center text-sm shadow-xs">
                          {initial}
                        </div>
                      )}
                      <span
                        className={`absolute bottom-0 right-0 w-3 h-3 rounded-full ring-2 ring-white ${
                          isOnline
                            ? 'bg-emerald-500 animate-pulse'
                            : u.status === 'active_today'
                            ? 'bg-blue-500'
                            : 'bg-gray-300'
                        }`}
                        title={isOnline ? 'Online now' : u.status === 'active_today' ? 'Active today' : 'Offline'}
                      />
                    </div>

                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="font-semibold text-[13.5px] text-milanote-dark truncate">
                          {u.displayName}
                        </span>
                        {u.appRole === 'super_admin' && (
                          <span className="inline-flex items-center gap-0.5 text-[9.5px] font-bold px-1.5 py-0.5 rounded bg-purple-100 text-purple-700">
                            <Shield className="w-2.5 h-2.5" />
                            Admin
                          </span>
                        )}
                      </div>
                      <div className="text-[11.5px] text-milanote-muted truncate">{u.email}</div>
                    </div>
                  </div>

                  <div className="text-right shrink-0 ml-3">
                    <div className="flex items-center justify-end gap-1 text-[11.5px] font-medium text-gray-700">
                      <Activity className="w-3 h-3 text-emerald-500" />
                      <span>{u.lastAction}</span>
                    </div>
                    <div className="flex items-center justify-end gap-1 text-[11px] text-gray-400 mt-0.5">
                      <Clock className="w-3 h-3" />
                      <span>{u.relativeTime}</span>
                    </div>
                  </div>
                </div>
              )
            })
          )}
        </div>

        {/* Footer */}
        <div className="px-6 py-3.5 border-t border-gray-100 bg-gray-50 flex items-center justify-between">
          <div className="text-[11.5px] text-milanote-muted">
            Viewing permissions for <span className="font-semibold text-gray-700">admin@supermajor.in</span> &amp; <span className="font-semibold text-gray-700">sasi@supermajor.in</span>
          </div>
          <button
            onClick={onClose}
            className="px-4 py-1.5 text-xs font-semibold rounded-lg bg-milanote-dark text-white hover:bg-black transition-colors cursor-pointer"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  )
}
