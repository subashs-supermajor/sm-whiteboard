'use client'

import React, { useState, useEffect } from 'react'
import {
  Shield,
  ShieldCheck,
  ShieldAlert,
  Users,
  Check,
  X,
  AlertTriangle,
  Info,
  CheckCircle2,
  RefreshCw,
  Search,
  UserCheck,
} from 'lucide-react'
import type { AdminUser, AppRole } from '@/types/admin'
import { DismissButton } from '@/components/common/DismissButton'

interface PermissionRow {
  capability: string
  superAdmin: boolean
  standardUser: boolean
  category: 'System' | 'Workspaces' | 'Boards' | 'Security'
}

const GLOBAL_PERMISSIONS_MATRIX: PermissionRow[] = [
  { capability: 'Access /admin dashboard & routes', superAdmin: true, standardUser: false, category: 'System' },
  { capability: 'Manage global application settings & maintenance mode', superAdmin: true, standardUser: false, category: 'System' },
  { capability: 'View & export immutable system audit logs', superAdmin: true, standardUser: false, category: 'Security' },
  { capability: 'Suspend or reactivate user accounts', superAdmin: true, standardUser: false, category: 'Security' },
  { capability: 'Promote / demote global super admin accounts', superAdmin: true, standardUser: false, category: 'Security' },
  { capability: 'Hard delete users and purge all associated data', superAdmin: true, standardUser: false, category: 'Security' },
  { capability: 'View & manage all workspaces cross-tenant', superAdmin: true, standardUser: false, category: 'Workspaces' },
  { capability: 'Create & manage personal workspaces', superAdmin: true, standardUser: true, category: 'Workspaces' },
  { capability: 'View & moderate any board across any workspace', superAdmin: true, standardUser: false, category: 'Boards' },
  { capability: 'Create, edit & share personal boards', superAdmin: true, standardUser: true, category: 'Boards' },
  { capability: 'Purge storage assets & files directly from S3 bucket', superAdmin: true, standardUser: false, category: 'System' },
  { capability: 'Upload images & files up to configured size limit', superAdmin: true, standardUser: true, category: 'System' },
]

const WORKSPACE_ROLES = [
  {
    role: 'Owner',
    badge: 'bg-purple-500/10 text-purple-400 border-purple-500/20',
    description: 'Full workspace authority, billing, deletion, and ownership transfer.',
    can: ['Delete workspace', 'Transfer ownership', 'Manage members & billing', 'Create/edit/delete all boards'],
  },
  {
    role: 'Admin',
    badge: 'bg-blue-500/10 text-blue-400 border-blue-500/20',
    description: 'Workspace configuration and member management (except owner operations).',
    can: ['Invite & remove members', 'Change member roles', 'Create & organize boards', 'Export workspace data'],
  },
  {
    role: 'Member',
    badge: 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20',
    description: 'Collaborative contributor who creates and edits boards.',
    can: ['Create new boards', 'Edit assigned workspace boards', 'Upload assets', 'Participate in team boards'],
  },
  {
    role: 'Viewer',
    badge: 'bg-[#f4f5f7] text-[#64748b] border-[#dfe1e2]',
    description: 'Read-only access across workspace boards.',
    can: ['View boards and elements', 'Search boards', 'Export to PDF / PNG', 'No editing privileges'],
  },
]

const BOARD_PERMISSIONS = [
  {
    level: 'Edit (Full Access)',
    badge: 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20',
    desc: 'Can add, reposition, and edit notes, links, tasks, columns, connectors, and uploaded media.',
  },
  {
    level: 'Comment (Reviewer)',
    badge: 'bg-amber-500/10 text-amber-400 border-amber-500/20',
    desc: 'Can view board elements, post feedback, leave annotations, but cannot alter canvas layout.',
  },
  {
    level: 'View (Read-Only)',
    badge: 'bg-[#f4f5f7] text-[#64748b] border-[#dfe1e2]',
    desc: 'Can pan/zoom the canvas, inspect content, and trigger exports without making modifications.',
  },
]

export default function AdminRolesPage() {
  const [users, setUsers] = useState<AdminUser[]>([])
  const [isLoadingUsers, setIsLoadingUsers] = useState(true)
  const [selectedUserId, setSelectedUserId] = useState<string>('')
  const [selectedUserRole, setSelectedUserRole] = useState<AppRole>('user')
  const [isUpdating, setIsUpdating] = useState(false)
  const [feedbackSuccess, setFeedbackSuccess] = useState<string | null>(null)
  const [feedbackError, setFeedbackError] = useState<string | null>(null)
  const [showWarningModal, setShowWarningModal] = useState(false)

  const fetchUsers = async () => {
    setIsLoadingUsers(true)
    try {
      const res = await fetch('/api/admin/users')
      if (res.ok) {
        const data = await res.json()
        setUsers(data.users || [])
      }
    } catch {
      // ignore
    } finally {
      setIsLoadingUsers(false)
    }
  }

  useEffect(() => {
    fetchUsers()
  }, [])

  const selectedUser = users.find((u) => u.id === selectedUserId)

  const handleSelectUser = (userId: string) => {
    setSelectedUserId(userId)
    setFeedbackSuccess(null)
    setFeedbackError(null)
    const u = users.find((item) => item.id === userId)
    if (u) {
      setSelectedUserRole(u.appRole)
    }
  }

  const handleRoleChangeIntent = (newRole: AppRole) => {
    setSelectedUserRole(newRole)
    if (newRole === 'super_admin' && selectedUser?.appRole !== 'super_admin') {
      setShowWarningModal(true)
    }
  }

  const executeRoleUpdate = async () => {
    if (!selectedUserId) return
    setIsUpdating(true)
    setFeedbackSuccess(null)
    setFeedbackError(null)
    setShowWarningModal(false)

    try {
      const res = await fetch('/api/admin/users', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          userId: selectedUserId,
          appRole: selectedUserRole,
        }),
      })

      const data = await res.json()
      if (!res.ok) {
        throw new Error(data.error || 'Failed to update role')
      }

      setFeedbackSuccess(
        `User ${selectedUser?.email} role updated to "${selectedUserRole}" successfully.`
      )
      fetchUsers()
    } catch (err: any) {
      setFeedbackError(err.message || 'Error updating user role')
    } finally {
      setIsUpdating(false)
    }
  }

  return (
    <div className="space-y-8">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold text-black flex items-center gap-2">
          <Shield className="w-7 h-7 text-amber-400" />
          Roles & Permissions Matrix
        </h1>
        <p className="text-sm text-[#64748b] mt-1">
          Review global privilege levels, tenant workspace boundaries, and manage administrative role assignments.
        </p>
      </div>

      {/* Role Assignment Tool */}
      <div className="bg-white border border-[#dfe1e2] rounded-xl p-6 space-y-4">
        <div className="flex items-center gap-2 text-[#1b2536] font-semibold text-lg">
          <UserCheck className="w-5 h-5 text-indigo-400" />
          Global Role Assignment
        </div>
        <p className="text-sm text-[#64748b]">
          Assign or revoke global <code className="text-amber-400 font-mono">super_admin</code> status. Self-demotion of the sole active Super Admin is permanently blocked.
        </p>

        {feedbackSuccess && (
          <div className="p-3 bg-emerald-500/10 border border-emerald-500/30 rounded-lg text-emerald-400 text-sm flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            <span className="flex-1">{feedbackSuccess}</span>
            <DismissButton onClick={() => setFeedbackSuccess(null)} className="text-emerald-400 hover:bg-emerald-500/20 hover:text-emerald-200" />
          </div>
        )}
        {feedbackError && (
          <div className="p-3 bg-red-500/10 border border-red-500/30 rounded-lg text-red-400 text-sm flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 shrink-0" />
            <span className="flex-1">{feedbackError}</span>
            <DismissButton onClick={() => setFeedbackError(null)} className="text-red-400 hover:bg-red-500/20 hover:text-red-200" />
          </div>
        )}

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 items-end pt-2">
          <div className="space-y-1">
            <label className="text-xs font-medium text-[#64748b]">Select User</label>
            <select
              value={selectedUserId}
              onChange={(e) => handleSelectUser(e.target.value)}
              className="w-full bg-white border border-[#dfe1e2] rounded-lg px-3 py-2 text-sm text-[#1b2536] focus:outline-none focus:border-neutral-600"
            >
              <option value="">-- Choose a user --</option>
              {users.map((u) => (
                <option key={u.id} value={u.id}>
                  {u.email} ({u.appRole})
                </option>
              ))}
            </select>
          </div>

          <div className="space-y-1">
            <label className="text-xs font-medium text-[#64748b]">Target Role</label>
            <select
              value={selectedUserRole}
              onChange={(e) => handleRoleChangeIntent(e.target.value as AppRole)}
              disabled={!selectedUserId}
              className="w-full bg-white border border-[#dfe1e2] rounded-lg px-3 py-2 text-sm text-[#1b2536] focus:outline-none focus:border-neutral-600 disabled:opacity-50"
            >
              <option value="user">User (Standard tenant account)</option>
              <option value="super_admin">Super Admin (Global application administrator)</option>
            </select>
          </div>

          <div>
            <button
              onClick={() => {
                if (selectedUserRole === 'super_admin' && selectedUser?.appRole !== 'super_admin') {
                  setShowWarningModal(true)
                } else {
                  executeRoleUpdate()
                }
              }}
              disabled={!selectedUserId || isUpdating || selectedUser?.appRole === selectedUserRole}
              className="w-full px-4 py-2 bg-indigo-600 hover:bg-indigo-500 disabled:bg-[#f4f5f7] disabled:text-[#64748b] text-white rounded-lg text-sm font-medium transition flex items-center justify-center gap-2"
            >
              {isUpdating && <RefreshCw className="w-4 h-4 animate-spin" />}
              Save Role Assignment
            </button>
          </div>
        </div>
      </div>

      {/* Global Roles Matrix */}
      <div className="space-y-4">
        <h2 className="text-lg font-semibold text-[#1b2536] flex items-center gap-2">
          <ShieldAlert className="w-5 h-5 text-amber-400" />
          Global Roles Matrix (Application-Wide)
        </h2>
        <div className="bg-white border border-[#dfe1e2] rounded-xl overflow-hidden">
          <table className="w-full text-left text-sm text-[#334155]">
            <thead className="bg-white/90 text-xs uppercase text-[#64748b] border-b border-[#dfe1e2]">
              <tr>
                <th className="py-3 px-4">Capability / Scope</th>
                <th className="py-3 px-4">Category</th>
                <th className="py-3 px-4 text-center">Super Admin</th>
                <th className="py-3 px-4 text-center">Standard User</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#dfe1e2]">
              {GLOBAL_PERMISSIONS_MATRIX.map((row, idx) => (
                <tr key={idx} className="hover:bg-[#f8fafc] transition">
                  <td className="py-3 px-4 font-medium text-[#1b2536]">{row.capability}</td>
                  <td className="py-3 px-4 text-xs">
                    <span className="px-2 py-0.5 rounded bg-[#f4f5f7] text-[#64748b] border border-[#dfe1e2] font-mono">
                      {row.category}
                    </span>
                  </td>
                  <td className="py-3 px-4 text-center">
                    {row.superAdmin ? (
                      <span className="inline-flex items-center justify-center w-6 h-6 rounded-full bg-emerald-500/20 text-emerald-400">
                        <Check className="w-3.5 h-3.5" />
                      </span>
                    ) : (
                      <span className="inline-flex items-center justify-center w-6 h-6 rounded-full bg-[#f4f5f7] text-[#64748b]">
                        <X className="w-3.5 h-3.5" />
                      </span>
                    )}
                  </td>
                  <td className="py-3 px-4 text-center">
                    {row.standardUser ? (
                      <span className="inline-flex items-center justify-center w-6 h-6 rounded-full bg-emerald-500/20 text-emerald-400">
                        <Check className="w-3.5 h-3.5" />
                      </span>
                    ) : (
                      <span className="inline-flex items-center justify-center w-6 h-6 rounded-full bg-[#f4f5f7] text-[#64748b]">
                        <X className="w-3.5 h-3.5" />
                      </span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Workspace Roles Section */}
      <div className="space-y-4">
        <h2 className="text-lg font-semibold text-[#1b2536] flex items-center gap-2">
          <Users className="w-5 h-5 text-blue-400" />
          Workspace Roles & Boundaries
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {WORKSPACE_ROLES.map((wsRole) => (
            <div
              key={wsRole.role}
              className="bg-white border border-[#dfe1e2] rounded-xl p-5 flex flex-col justify-between"
            >
              <div>
                <div className="flex items-center justify-between">
                  <h3 className="font-semibold text-[#1b2536]">{wsRole.role}</h3>
                  <span className={`text-xs px-2 py-0.5 rounded border font-mono ${wsRole.badge}`}>
                    Workspace
                  </span>
                </div>
                <p className="text-xs text-[#64748b] mt-2">{wsRole.description}</p>
                <div className="mt-4 space-y-1.5">
                  {wsRole.can.map((c, i) => (
                    <div key={i} className="text-xs text-[#334155] flex items-start gap-1.5">
                      <Check className="w-3.5 h-3.5 text-emerald-400 shrink-0 mt-0.5" />
                      <span>{c}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Board Permission Levels */}
      <div className="space-y-4">
        <h2 className="text-lg font-semibold text-[#1b2536] flex items-center gap-2">
          <Info className="w-5 h-5 text-emerald-400" />
          Board Sharing & Collaborator Permission Levels
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {BOARD_PERMISSIONS.map((perm) => (
            <div
              key={perm.level}
              className="bg-white border border-[#dfe1e2] rounded-xl p-5 space-y-2"
            >
              <div className="flex items-center justify-between">
                <span className={`text-xs px-2.5 py-1 rounded border font-medium ${perm.badge}`}>
                  {perm.level}
                </span>
              </div>
              <p className="text-xs text-[#64748b] pt-1">{perm.desc}</p>
            </div>
          ))}
        </div>
      </div>

      {/* Privilege Escalation Confirmation Modal */}
      {showWarningModal && (
        <div className="fixed inset-0 z-50 bg-black/80 flex items-center justify-center p-4">
          <div className="bg-white border border-[#dfe1e2] rounded-xl max-w-md w-full p-6 space-y-4">
            <div className="flex items-center gap-3 text-amber-400">
              <ShieldAlert className="w-7 h-7 shrink-0" />
              <h3 className="text-lg font-semibold text-[#1b2536]">Privilege Escalation Warning</h3>
            </div>
            <p className="text-sm text-[#334155]">
              You are about to promote <span className="font-semibold text-[#1b2536]">{selectedUser?.email}</span> to{' '}
              <span className="text-amber-400 font-semibold font-mono">super_admin</span>.
            </p>
            <div className="p-3 bg-amber-500/10 border border-amber-500/20 rounded-lg text-xs text-amber-300 space-y-1">
              <p className="font-semibold">Super Admins possess full authority to:</p>
              <ul className="list-disc pl-4 space-y-0.5 text-[#334155]">
                <li>Access the Admin Dashboard and all tenant workspaces.</li>
                <li>Delete boards, purge storage files, and edit global system settings.</li>
                <li>Suspend or modify other administrator accounts.</li>
              </ul>
            </div>
            <p className="text-xs text-[#64748b]">
              Are you sure you wish to grant global administrative privileges to this account?
            </p>
            <div className="flex items-center justify-end gap-3 pt-2">
              <button
                onClick={() => {
                  setShowWarningModal(false)
                  if (selectedUser) setSelectedUserRole(selectedUser.appRole)
                }}
                className="px-4 py-2 bg-[#f4f5f7] hover:bg-neutral-700 text-[#334155] rounded-lg text-sm transition"
              >
                Cancel
              </button>
              <button
                onClick={executeRoleUpdate}
                disabled={isUpdating}
                className="px-4 py-2 bg-amber-600 hover:bg-amber-500 text-[#1b2536] rounded-lg text-sm font-medium transition flex items-center gap-2"
              >
                {isUpdating && <RefreshCw className="w-4 h-4 animate-spin" />}
                Confirm Escalation
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
