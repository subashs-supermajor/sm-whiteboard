'use client'

import React, { useState, useEffect } from 'react'
import {
  User,
  Shield,
  Key,
  Lock,
  Eye,
  EyeOff,
  CheckCircle2,
  AlertCircle,
  RefreshCw,
  Clock,
  Mail,
  ShieldCheck,
  Save,
} from 'lucide-react'
import { createClient } from '@/lib/supabase/client'
import { DismissButton } from '@/components/common/DismissButton'

export default function AdminProfilePage() {
  const [userEmail, setUserEmail] = useState<string>('')
  const [userId, setUserId] = useState<string>('')
  const [displayName, setDisplayName] = useState<string>('')
  const [role, setRole] = useState<string>('super_admin')
  const [createdAt, setCreatedAt] = useState<string>('')
  const [lastSignIn, setLastSignIn] = useState<string>('')
  const [isLoading, setIsLoading] = useState(true)

  // Password change state
  const [newPassword, setNewPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [showConfirmPassword, setShowConfirmPassword] = useState(false)
  const [isChangingPassword, setIsChangingPassword] = useState(false)
  const [passwordSuccess, setPasswordSuccess] = useState<string | null>(null)
  const [passwordError, setPasswordError] = useState<string | null>(null)

  // Display name update state
  const [isUpdatingName, setIsUpdatingName] = useState(false)
  const [nameSuccess, setNameSuccess] = useState<string | null>(null)
  const [nameError, setNameError] = useState<string | null>(null)

  useEffect(() => {
    async function loadProfile() {
      const supabase = createClient()
      if (!supabase) {
        setIsLoading(false)
        return
      }

      // Read local session immediately so UI renders without waiting on network
      const {
        data: { session },
      } = await supabase.auth.getSession()
      const user = session?.user ?? (await supabase.auth.getUser()).data.user
      if (user) {
        setUserEmail(user.email || '')
        setUserId(user.id)
        setCreatedAt(user.created_at || '')
        setLastSignIn(user.last_sign_in_at || '')
        setIsLoading(false)

        const { data: profile } = await supabase
          .from('profiles')
          .select('display_name, app_role')
          .eq('id', user.id)
          .single()

        if (profile) {
          setDisplayName(profile.display_name || '')
          setRole(profile.app_role || 'super_admin')
        }
      } else {
        setIsLoading(false)
      }
    }

    loadProfile()
  }, [])

  // Password rules validation
  const rules = {
    length: newPassword.length >= 8,
    uppercase: /[A-Z]/.test(newPassword),
    lowercase: /[a-z]/.test(newPassword),
    number: /[0-9]/.test(newPassword),
    special: /[^A-Za-z0-9]/.test(newPassword),
    match: newPassword.length > 0 && newPassword === confirmPassword,
  }
  const isPasswordValid =
    rules.length && rules.uppercase && rules.lowercase && rules.number && rules.special && rules.match

  const handlePasswordChange = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!isPasswordValid) return

    setIsChangingPassword(true)
    setPasswordSuccess(null)
    setPasswordError(null)

    try {
      const res = await fetch('/api/admin/auth/change-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          newPassword,
          confirmPassword,
        }),
      })

      const data = await res.json()
      if (!res.ok) {
        throw new Error(data.error || 'Failed to update password')
      }

      setPasswordSuccess('Password successfully updated and security audit logged.')
      setNewPassword('')
      setConfirmPassword('')
    } catch (err: any) {
      setPasswordError(err.message || 'Error updating password')
    } finally {
      setIsChangingPassword(false)
    }
  }

  const handleUpdateDisplayName = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!userId) return

    setIsUpdatingName(true)
    setNameSuccess(null)
    setNameError(null)

    try {
      const res = await fetch('/api/admin/users', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          userId,
          displayName,
        }),
      })

      const data = await res.json()
      if (!res.ok) {
        throw new Error(data.error || 'Failed to update display name')
      }

      setNameSuccess('Profile name updated successfully.')
    } catch (err: any) {
      setNameError(err.message || 'Error updating name')
    } finally {
      setIsUpdatingName(false)
    }
  }

  return (
    <div className="space-y-6 max-w-4xl">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold text-black flex items-center gap-2">
          <User className="w-7 h-7 text-indigo-400" />
          Admin Profile & Security
        </h1>
        <p className="text-sm text-[#64748b] mt-1">
          Review administrative credentials, security policies, and manage your administrator password.
        </p>
      </div>

      {isLoading ? (
        <div className="py-20 text-center text-[#64748b]">
          <RefreshCw className="w-8 h-8 animate-spin mx-auto mb-2 text-[#64748b]" />
          Loading profile...
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {/* Account Overview & Display Name */}
          <div className="space-y-6">
            <div className="bg-white border border-[#dfe1e2] rounded-xl p-6 space-y-4">
              <div className="flex items-center gap-3">
                <div className="w-12 h-12 rounded-full bg-gradient-to-tr from-[#5882f8] to-indigo-600 flex items-center justify-center font-bold text-lg text-white">
                  {userEmail ? userEmail[0].toUpperCase() : 'A'}
                </div>
                <div>
                  <h3 className="font-semibold text-[#1b2536] text-base truncate">{displayName || userEmail}</h3>
                  <div className="flex items-center gap-2 mt-0.5">
                    <span className="px-2 py-0.5 rounded bg-indigo-500/10 text-indigo-600 border border-indigo-500/20 text-xs font-medium">
                      {role}
                    </span>
                    <span className="px-2 py-0.5 rounded bg-emerald-500/10 text-emerald-600 border border-emerald-500/20 text-xs font-medium">
                      Active
                    </span>
                  </div>
                </div>
              </div>

              <div className="space-y-3 pt-3 border-t border-[#dfe1e2] text-xs">
                <div>
                  <span className="text-[#64748b] block">Email Address:</span>
                  <span className="text-[#1b2536] font-medium text-sm">{userEmail}</span>
                </div>
                <div>
                  <span className="text-[#64748b] block">User Identifier (UUID):</span>
                  <span className="text-[#64748b]">{userId}</span>
                </div>
                <div className="grid grid-cols-2 gap-2 pt-1">
                  <div>
                    <span className="text-[#64748b] block">Created On:</span>
                    <span className="text-[#334155]">
                      {createdAt ? new Date(createdAt).toLocaleDateString() : '—'}
                    </span>
                  </div>
                  <div>
                    <span className="text-[#64748b] block">Last Active:</span>
                    <span className="text-[#334155]">
                      {lastSignIn ? new Date(lastSignIn).toLocaleDateString() : 'Now'}
                    </span>
                  </div>
                </div>
              </div>
            </div>

            {/* Edit Display Name Form */}
            <form
              onSubmit={handleUpdateDisplayName}
              className="bg-white border border-[#dfe1e2] rounded-xl p-6 space-y-4"
            >
              <div className="flex items-center gap-2 text-[#1b2536] font-semibold text-sm">
                <User className="w-4 h-4 text-indigo-400" />
                Update Display Name
              </div>

              {nameSuccess && (
                <div className="p-3 bg-emerald-500/10 border border-emerald-500/30 rounded-lg text-emerald-400 text-xs flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 shrink-0" />
                  <span className="flex-1">{nameSuccess}</span>
                  <DismissButton onClick={() => setNameSuccess(null)} className="text-emerald-400 hover:bg-emerald-500/20 hover:text-emerald-200" />
                </div>
              )}
              {nameError && (
                <div className="p-3 bg-red-500/10 border border-red-500/30 rounded-lg text-red-400 text-xs flex items-center gap-2">
                  <AlertCircle className="w-4 h-4 shrink-0" />
                  <span className="flex-1">{nameError}</span>
                  <DismissButton onClick={() => setNameError(null)} className="text-red-400 hover:bg-red-500/20 hover:text-red-200" />
                </div>
              )}

              <div>
                <label className="text-xs font-medium text-[#64748b] block mb-1">Display Name</label>
                <input
                  type="text"
                  value={displayName}
                  onChange={(e) => setDisplayName(e.target.value)}
                  placeholder="e.g. Lead Administrator"
                  className="w-full bg-white border border-[#dfe1e2] rounded-lg px-3 py-2 text-sm text-[#1b2536] placeholder-[#94a3b8] focus:outline-none focus:border-neutral-600"
                />
              </div>

              <button
                type="submit"
                disabled={isUpdatingName}
                className="px-4 py-2 bg-[#f4f5f7] hover:bg-neutral-700 text-[#1b2536] rounded-lg text-xs font-medium transition flex items-center gap-2"
              >
                {isUpdatingName && <RefreshCw className="w-3.5 h-3.5 animate-spin" />}
                <Save className="w-3.5 h-3.5" />
                Save Display Name
              </button>
            </form>

            {/* Security Architecture Box */}
            <div className="bg-white border border-[#dfe1e2] rounded-xl p-6 space-y-3">
              <div className="flex items-center gap-2 text-[#1b2536] font-semibold text-sm">
                <ShieldCheck className="w-4 h-4 text-emerald-400" />
                Security Policies Enforced
              </div>
              <ul className="text-xs text-[#64748b] space-y-2">
                <li className="flex items-start gap-2">
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0 mt-0.5" />
                  <span>Server-side RLS policies safeguard all tenant and global database transactions.</span>
                </li>
                <li className="flex items-start gap-2">
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0 mt-0.5" />
                  <span>Database trigger prevents accidental self-demotion or self-suspension of the sole super admin.</span>
                </li>
                <li className="flex items-start gap-2">
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0 mt-0.5" />
                  <span>Every administrative action is appended to the immutable audit trail.</span>
                </li>
              </ul>
            </div>
          </div>

          {/* Change Password Form */}
          <div className="bg-white border border-[#dfe1e2] rounded-xl p-6 space-y-5">
            <div className="flex items-center gap-2 text-[#1b2536] font-semibold">
              <Key className="w-5 h-5 text-amber-400" />
              Change Administrator Password
            </div>
            <p className="text-xs text-[#64748b]">
              Update your Super Admin password. Changes take effect immediately across all active sessions.
            </p>

            {passwordSuccess && (
              <div className="p-3 bg-emerald-500/10 border border-emerald-500/30 rounded-lg text-emerald-400 text-sm flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 shrink-0" />
                <span className="flex-1">{passwordSuccess}</span>
                <DismissButton onClick={() => setPasswordSuccess(null)} className="text-emerald-400 hover:bg-emerald-500/20 hover:text-emerald-200" />
              </div>
            )}
            {passwordError && (
              <div className="p-3 bg-red-500/10 border border-red-500/30 rounded-lg text-red-400 text-sm flex items-center gap-2">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span className="flex-1">{passwordError}</span>
                <DismissButton onClick={() => setPasswordError(null)} className="text-red-400 hover:bg-red-500/20 hover:text-red-200" />
              </div>
            )}

            <form onSubmit={handlePasswordChange} className="space-y-4">
              <div>
                <label className="text-xs font-medium text-[#64748b] block mb-1">New Password</label>
                <div className="relative">
                  <input
                    type={showPassword ? 'text' : 'password'}
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    placeholder="Enter new password"
                    className="w-full bg-white border border-[#dfe1e2] rounded-lg px-3 py-2 text-sm text-[#1b2536] placeholder-[#94a3b8] focus:outline-none focus:border-neutral-600 pr-10"
                    required
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-[#64748b] hover:text-[#334155]"
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              <div>
                <label className="text-xs font-medium text-[#64748b] block mb-1">
                  Confirm New Password
                </label>
                <div className="relative">
                  <input
                    type={showConfirmPassword ? 'text' : 'password'}
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    placeholder="Confirm new password"
                    className="w-full bg-white border border-[#dfe1e2] rounded-lg px-3 py-2 text-sm text-[#1b2536] placeholder-[#94a3b8] focus:outline-none focus:border-neutral-600 pr-10"
                    required
                  />
                  <button
                    type="button"
                    onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-[#64748b] hover:text-[#334155]"
                    title={showConfirmPassword ? 'Hide password' : 'Show password'}
                  >
                    {showConfirmPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              {/* Password Requirements Checklist */}
              <div className="bg-white p-3 rounded-lg border border-[#dfe1e2] space-y-1.5 text-xs">
                <div className="font-medium text-[#64748b] mb-1">Password Requirements:</div>
                <div className={`flex items-center gap-2 ${rules.length ? 'text-emerald-400' : 'text-[#64748b]'}`}>
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  <span>At least 8 characters in length</span>
                </div>
                <div className={`flex items-center gap-2 ${rules.uppercase ? 'text-emerald-400' : 'text-[#64748b]'}`}>
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  <span>At least one uppercase letter (A-Z)</span>
                </div>
                <div className={`flex items-center gap-2 ${rules.lowercase ? 'text-emerald-400' : 'text-[#64748b]'}`}>
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  <span>At least one lowercase letter (a-z)</span>
                </div>
                <div className={`flex items-center gap-2 ${rules.number ? 'text-emerald-400' : 'text-[#64748b]'}`}>
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  <span>At least one number (0-9)</span>
                </div>
                <div className={`flex items-center gap-2 ${rules.special ? 'text-emerald-400' : 'text-[#64748b]'}`}>
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  <span>At least one special symbol (!@#$%^&*)</span>
                </div>
                <div className={`flex items-center gap-2 ${rules.match ? 'text-emerald-400' : 'text-[#64748b]'}`}>
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  <span>Passwords match</span>
                </div>
              </div>

              <button
                type="submit"
                disabled={!isPasswordValid || isChangingPassword}
                className="w-full px-4 py-2.5 bg-indigo-600 hover:bg-indigo-500 disabled:bg-[#f4f5f7] disabled:text-[#64748b] text-white rounded-lg text-sm font-medium transition flex items-center justify-center gap-2"
              >
                {isChangingPassword && <RefreshCw className="w-4 h-4 animate-spin" />}
                Update Password
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}
