'use client'

import React, { useState } from 'react'
import Link from 'next/link'
import { createClient } from '@/lib/supabase/client'
import {
  Shield,
  Mail,
  ArrowRight,
  Loader2,
  CheckCircle2,
  AlertCircle,
} from 'lucide-react'
import { DismissButton } from '@/components/common/DismissButton'

export default function AdminForgotPasswordPage() {
  const [email, setEmail] = useState('admin@supermajor.in')
  const [isLoading, setIsLoading] = useState(false)
  const [errorMessage, setErrorMessage] = useState<string | null>(null)
  const [successMessage, setSuccessMessage] = useState<string | null>(null)

  const handleReset = async (e: React.FormEvent) => {
    e.preventDefault()
    setErrorMessage(null)
    setSuccessMessage(null)

    if (!email) {
      setErrorMessage('Please enter your administrator email address.')
      return
    }

    setIsLoading(true)

    try {
      const supabase = createClient()
      if (!supabase) throw new Error('Supabase client unconfigured.')

      const { error } = await supabase.auth.resetPasswordForEmail(email.trim().toLowerCase(), {
        redirectTo: `${window.location.origin}/admin/change-password`,
      })

      if (error) throw error

      setSuccessMessage('Password recovery link sent! Check your administrator email inbox.')
    } catch (err: any) {
      setErrorMessage(err.message || 'Failed to send recovery email.')
    } finally {
      setIsLoading(false)
    }
  }

  return (
    <div className="w-full max-w-md bg-slate-950 border border-slate-800 rounded-2xl p-8 shadow-2xl text-slate-100">
      <div className="text-center mb-6">
        <div className="w-12 h-12 rounded-xl bg-blue-600/20 border border-blue-500/30 text-blue-400 mx-auto flex items-center justify-center mb-3">
          <Shield className="w-6 h-6" />
        </div>
        <h1 className="text-xl font-bold text-white tracking-tight">Admin Password Recovery</h1>
        <p className="text-xs text-slate-400 mt-1">
          Receive a secure recovery link to reset your administrator password
        </p>
      </div>

      {errorMessage && (
        <div className="mb-4 p-3 rounded-xl bg-rose-500/10 border border-rose-500/30 text-xs text-rose-300 flex items-start space-x-2">
          <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-rose-400" />
          <span className="flex-1">{errorMessage}</span>
          <DismissButton onClick={() => setErrorMessage(null)} className="text-rose-400 hover:bg-rose-500/20 hover:text-rose-200" />
        </div>
      )}

      {successMessage && (
        <div className="mb-4 p-3 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-xs text-emerald-300 flex items-start space-x-2">
          <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5 text-emerald-400" />
          <span className="flex-1">{successMessage}</span>
          <DismissButton onClick={() => setSuccessMessage(null)} className="text-emerald-400 hover:bg-emerald-500/20 hover:text-emerald-200" />
        </div>
      )}

      <form onSubmit={handleReset} className="space-y-4">
        <div>
          <label className="block text-xs font-medium text-slate-300 mb-1.5">
            Admin Email Address
          </label>
          <div className="relative">
            <Mail className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="admin@supermajor.in"
              className="w-full pl-9 pr-3 py-2.5 bg-slate-900 border border-slate-800 rounded-lg text-xs text-white placeholder-slate-400 focus:outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500 transition-all font-mono"
            />
          </div>
        </div>

        <button
          type="submit"
          disabled={isLoading}
          className="w-full py-2.5 px-4 bg-blue-600 hover:bg-blue-500 disabled:opacity-50 text-white rounded-lg text-xs font-semibold transition-all cursor-pointer shadow-lg shadow-blue-600/20 flex items-center justify-center space-x-2"
        >
          {isLoading ? (
            <>
              <Loader2 className="w-4 h-4 animate-spin" />
              <span>Sending Recovery Instructions...</span>
            </>
          ) : (
            <>
              <span>Send Recovery Link</span>
              <ArrowRight className="w-4 h-4" />
            </>
          )}
        </button>
      </form>

      <div className="mt-6 text-center">
        <Link
          href="/admin/login"
          prefetch={false}
          className="text-xs text-blue-400 hover:text-blue-300 transition-colors"
        >
          &larr; Back to Admin Login
        </Link>
      </div>
    </div>
  )
}
