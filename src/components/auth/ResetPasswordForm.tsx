'use client'

import React, { useEffect, useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import Image from 'next/image'
import { createClient } from '@/lib/supabase/client'
import { AlertCircle, Lock, ArrowRight, Loader2, CheckCircle2, Eye, EyeOff } from 'lucide-react'
import { DismissButton } from '@/components/common/DismissButton'

/** Opened from the password-reset email: the person is signed in and picks a new password */
export function ResetPasswordForm() {
  const router = useRouter()
  const [email, setEmail] = useState<string | null>(null)
  const [checking, setChecking] = useState(true)
  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [isSaving, setIsSaving] = useState(false)
  const [errorMessage, setErrorMessage] = useState<string | null>(null)
  const [done, setDone] = useState(false)

  useEffect(() => {
    const supabase = createClient()
    if (!supabase) {
      setChecking(false)
      return
    }
    supabase.auth
      .getUser()
      .then(({ data }: { data: { user: { email?: string } | null } }) => setEmail(data.user?.email ?? null))
      .catch(() => setEmail(null))
      .finally(() => setChecking(false))
  }, [])

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setErrorMessage(null)
    if (password.length < 8) {
      setErrorMessage('Password must be at least 8 characters long.')
      return
    }
    if (password !== confirmPassword) {
      setErrorMessage('Passwords do not match.')
      return
    }
    const supabase = createClient()
    if (!supabase) {
      setErrorMessage('Password reset is not available right now.')
      return
    }
    setIsSaving(true)
    const { error } = await supabase.auth.updateUser({ password })
    setIsSaving(false)
    if (error) {
      setErrorMessage(error.message)
      return
    }
    setDone(true)
  }

  const card = 'w-full max-w-sm bg-white rounded-2xl shadow-dropdown border border-milanote-border p-8 select-none'
  const logo = (
    <div className="flex justify-center mb-3">
      <Image src="/fav-icon.png" alt="SM Whiteboard" width={48} height={48} className="rounded-xl object-contain" priority />
    </div>
  )

  if (checking) {
    return (
      <div className={`${card} flex flex-col items-center py-12`}>
        <Loader2 className="w-5 h-5 animate-spin text-milanote-blue" />
        <p className="text-xs text-milanote-muted mt-3">Checking your reset link…</p>
      </div>
    )
  }

  if (!email) {
    return (
      <div className={`${card} text-center`}>
        {logo}
        <h1 className="text-lg font-bold text-milanote-dark">This reset link has expired</h1>
        <p className="text-xs text-milanote-muted mt-2 leading-relaxed">
          Reset links work once and only for a short time. Ask for a new one and open it from the latest email.
        </p>
        <Link
          href="/forgot-password"
          prefetch={false}
          className="mt-6 inline-block w-full py-2.5 px-4 bg-milanote-blue hover:bg-blue-600 text-white rounded-lg text-xs font-semibold transition-all shadow-xs"
        >
          Send a new reset link
        </Link>
      </div>
    )
  }

  if (done) {
    return (
      <div className={`${card} text-center`}>
        <div className="w-12 h-12 bg-emerald-50 text-emerald-600 rounded-full flex items-center justify-center mx-auto mb-4 border border-emerald-100">
          <CheckCircle2 className="w-6 h-6" />
        </div>
        <h2 className="text-lg font-bold text-milanote-dark">Password updated</h2>
        <p className="text-xs text-milanote-muted mt-2">Use your new password the next time you log in.</p>
        <button
          type="button"
          onClick={() => router.replace('/workspaces')}
          className="mt-6 w-full py-2.5 px-4 bg-milanote-blue hover:bg-blue-600 text-white rounded-lg text-xs font-semibold transition-all cursor-pointer shadow-xs flex items-center justify-center space-x-1.5"
        >
          <span>Continue to your workspaces</span>
          <ArrowRight className="w-3.5 h-3.5" />
        </button>
      </div>
    )
  }

  const inputClass =
    'w-full pl-9 pr-9 py-2 text-xs bg-gray-50/50 border border-milanote-border rounded-lg outline-none focus:bg-white focus:border-milanote-blue focus:ring-1 focus:ring-milanote-blue transition-all text-milanote-dark'

  return (
    <div className={card}>
      <div className="mb-6 text-center">
        {logo}
        <h1 className="text-xl font-bold text-milanote-dark tracking-tight">Choose a new password</h1>
        <p className="text-xs text-milanote-muted mt-1 truncate">For {email}</p>
      </div>

      {errorMessage && (
        <div className="mb-4 p-3 rounded-xl bg-red-50 border border-red-200 text-xs text-red-600 flex items-start space-x-2">
          <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
          <span className="flex-1">{errorMessage}</span>
          <DismissButton onClick={() => setErrorMessage(null)} className="text-red-500 hover:bg-red-100 hover:text-red-700" />
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label className="block text-xs font-semibold text-milanote-dark mb-1">New password</label>
          <div className="relative">
            <Lock className="w-4 h-4 text-milanote-muted absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type={showPassword ? 'text' : 'password'}
              required
              autoFocus
              autoComplete="new-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="At least 8 characters"
              className={inputClass}
            />
            <button
              type="button"
              onClick={() => setShowPassword((v) => !v)}
              title={showPassword ? 'Hide password' : 'Show password'}
              className="absolute right-2.5 top-1/2 -translate-y-1/2 p-0.5 text-milanote-muted hover:text-milanote-dark cursor-pointer"
            >
              {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
            </button>
          </div>
        </div>

        <div>
          <label className="block text-xs font-semibold text-milanote-dark mb-1">Confirm new password</label>
          <div className="relative">
            <Lock className="w-4 h-4 text-milanote-muted absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type={showPassword ? 'text' : 'password'}
              required
              autoComplete="new-password"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              placeholder="Type it again"
              className={inputClass}
            />
          </div>
        </div>

        <button
          type="submit"
          disabled={isSaving}
          className="w-full py-2.5 px-4 bg-milanote-blue hover:bg-blue-600 text-white rounded-lg text-xs font-semibold transition-all cursor-pointer shadow-xs flex items-center justify-center space-x-1.5 disabled:opacity-50"
        >
          {isSaving ? (
            <>
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
              <span>Saving…</span>
            </>
          ) : (
            <>
              <span>Update password</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </>
          )}
        </button>
      </form>
    </div>
  )
}
