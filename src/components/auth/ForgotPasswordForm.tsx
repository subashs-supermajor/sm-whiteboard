'use client'

import React, { useEffect, useState } from 'react'
import Link from 'next/link'
import { createClient } from '@/lib/supabase/client'
import { isSupabaseConfigured } from '@/lib/supabase/config'
import { AlertCircle, Mail, ArrowRight, Loader2, CheckCircle2, Info } from 'lucide-react'
import { DismissButton } from '@/components/common/DismissButton'

export function ForgotPasswordForm() {
  const [email, setEmail] = useState('')
  const [isLoading, setIsLoading] = useState(false)
  const [errorMessage, setErrorMessage] = useState<string | null>(null)
  const [successMessage, setSuccessMessage] = useState<string | null>(null)

  const isConfigured = isSupabaseConfigured()

  // The email typed on the login page comes along in the address
  useEffect(() => {
    const params = new URLSearchParams(window.location.search)
    const fromLogin = params.get('email')
    if (fromLogin) setEmail(fromLogin)
    const err = params.get('error')
    if (err) setErrorMessage(err)
  }, [])

  const handleResetPassword = async (e: React.FormEvent) => {
    e.preventDefault()
    setErrorMessage(null)
    setSuccessMessage(null)

    if (!isConfigured) {
      setErrorMessage(
        'Supabase is not configured. Add NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY to .env.local to enable password reset.'
      )
      return
    }

    if (!email) {
      setErrorMessage('Please enter your email address.')
      return
    }

    setIsLoading(true)

    try {
      const supabase = createClient()
      if (!supabase) {
        throw new Error('Supabase client could not be initialized.')
      }

      const { error } = await supabase.auth.resetPasswordForEmail(email.trim(), {
        redirectTo: `${window.location.origin}/auth/callback?next=/reset-password`,
      })

      if (error) {
        setErrorMessage(error.message)
        setIsLoading(false)
        return
      }

      setSuccessMessage(
        `If an account exists for ${email.trim()}, you will receive password reset instructions.`
      )
      setIsLoading(false)
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Reset request failed'
      setErrorMessage(message)
      setIsLoading(false)
    }
  }

  if (successMessage) {
    return (
      <div className="w-full max-w-sm bg-white rounded-2xl shadow-dropdown border border-milanote-border p-8 select-none text-center">
        <div className="w-12 h-12 bg-emerald-50 text-emerald-600 rounded-full flex items-center justify-center mx-auto mb-4 border border-emerald-100">
          <CheckCircle2 className="w-6 h-6" />
        </div>
        <h2 className="text-lg font-bold text-milanote-dark">Check your inbox</h2>
        <p className="text-xs text-milanote-muted mt-2 leading-relaxed">
          {successMessage}
        </p>
        <div className="mt-6">
          <Link
            href="/login"
            className="inline-block w-full py-2.5 px-4 bg-milanote-blue hover:bg-blue-600 text-white rounded-lg text-xs font-semibold transition-all cursor-pointer shadow-xs"
          >
            Back to Login
          </Link>
        </div>
      </div>
    )
  }

  return (
    <div className="w-full max-w-sm bg-white rounded-2xl shadow-dropdown border border-milanote-border p-8 select-none">
      <div className="mb-6 text-center">
        <h1 className="text-xl font-bold text-milanote-dark tracking-tight">
          Reset password
        </h1>
        <p className="text-xs text-milanote-muted mt-1">
          Enter your email and we&apos;ll send you a recovery link
        </p>
      </div>

      {!isConfigured && (
        <div className="mb-4 p-3 rounded-xl bg-amber-50 border border-amber-200/80 text-[11px] text-amber-800 leading-relaxed flex items-start space-x-2">
          <Info className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
          <div>
            <span className="font-semibold block">Supabase Not Configured</span>
            Add your Supabase project URL and anon key to <code className="bg-amber-100 px-1 py-0.5 rounded font-mono text-[10px]">.env.local</code> to activate password reset.
          </div>
        </div>
      )}

      {errorMessage && (
        <div className="mb-4 p-3 rounded-xl bg-red-50 border border-red-200 text-xs text-red-600 flex items-start space-x-2">
          <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
          <span className="flex-1">{errorMessage}</span>
          <DismissButton onClick={() => setErrorMessage(null)} className="text-red-500 hover:bg-red-100 hover:text-red-700" />
        </div>
      )}

      <form onSubmit={handleResetPassword} className="space-y-4">
        <div>
          <label className="block text-xs font-semibold text-milanote-dark mb-1">
            Email address
          </label>
          <div className="relative">
            <Mail className="w-4 h-4 text-milanote-muted absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="email"
              required
              autoFocus
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="Enter Your Mail ID"
              className="w-full pl-9 pr-3 py-2 text-xs bg-gray-50/50 border border-milanote-border rounded-lg outline-none focus:bg-white focus:border-milanote-blue focus:ring-1 focus:ring-milanote-blue transition-all text-milanote-dark"
            />
          </div>
        </div>

        <button
          type="submit"
          disabled={isLoading}
          className="w-full py-2.5 px-4 bg-milanote-blue hover:bg-blue-600 text-white rounded-lg text-xs font-semibold transition-all cursor-pointer shadow-xs flex items-center justify-center space-x-1.5 disabled:opacity-50"
        >
          {isLoading ? (
            <>
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
              <span>Sending recovery link...</span>
            </>
          ) : (
            <>
              <span>Send Recovery Link</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </>
          )}
        </button>
      </form>

      <div className="mt-6 pt-4 border-t border-gray-100 text-center text-xs text-milanote-muted">
        Remember your password?{' '}
        <Link href="/login" prefetch={false} className="text-milanote-blue font-semibold hover:underline">
          Back to Login
        </Link>
      </div>

      {/* <div className="mt-4 text-center">
        <Link
          href="/"
          prefetch={false}
          className="text-[11px] text-milanote-muted hover:text-milanote-dark transition-colors"
        >
          &larr; Return to Local Workspace
        </Link>
      </div> */}
    </div>
  )
}
