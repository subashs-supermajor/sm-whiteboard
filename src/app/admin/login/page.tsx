'use client'

import React, { useState, useEffect } from 'react'
import Link from 'next/link'
import { useRouter, useSearchParams } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'
import { isSupabaseConfigured } from '@/lib/supabase/config'
import {
  Shield,
  Lock,
  Mail,
  Eye,
  EyeOff,
  ArrowRight,
  Loader2,
  AlertCircle,
  CheckCircle2,
} from 'lucide-react'
import { DismissButton } from '@/components/common/DismissButton'

function AdminLoginContent() {
  const router = useRouter()
  const searchParams = useSearchParams()

  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [rememberSession, setRememberSession] = useState(true)
  const [isLoading, setIsLoading] = useState(false)
  const [errorMessage, setErrorMessage] = useState<string | null>(null)
  const [successMessage, setSuccessMessage] = useState<string | null>(null)

  const isConfigured = isSupabaseConfigured()

  useEffect(() => {
    const errorParam = searchParams.get('error')
    if (errorParam === 'suspended') {
      setErrorMessage('Your administrator account has been suspended. Contact system support.')
    } else if (errorParam === 'unauthorized_admin') {
      setErrorMessage('Access denied: Super Administrator privileges are required to enter.')
    }
  }, [searchParams])

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault()
    setErrorMessage(null)
    setSuccessMessage(null)

    if (!isConfigured) {
      setErrorMessage('Supabase is not configured. Please add your project credentials to .env.local.')
      return
    }

    if (!email || !password) {
      setErrorMessage('Please enter both administrative email and password.')
      return
    }

    setIsLoading(true)

    try {
      const supabase = createClient()
      if (!supabase) throw new Error('Supabase client could not be loaded.')

      // 1. Authenticate with Supabase Auth
      const { data: authData, error: authError } = await supabase.auth.signInWithPassword({
        email: email.trim().toLowerCase(),
        password,
      })

      if (authError || !authData.user) {
        setErrorMessage(authError?.message || 'Invalid administrative credentials.')
        setIsLoading(false)
        return
      }

      // 2. Query profile to verify super_admin role and suspension status
      const { data: profile, error: profileError } = await supabase
        .from('profiles')
        .select('app_role, is_suspended, must_change_password')
        .eq('id', authData.user.id)
        .single()

      let adminRole = profile?.app_role
      let isSuspended = profile?.is_suspended || false
      let mustChange = profile?.must_change_password || false

      if (profileError || !profile) {
        // Fallback for bootstrap: check if this is the designated Super Admin
        // (The server re-checks this; user_metadata is not trusted anywhere)
        const isSuperAdminEmail = authData.user.email?.toLowerCase() === 'admin@supermajor.in'
        const hasSuperAdminMeta = authData.user.app_metadata?.app_role === 'super_admin'

        if (isSuperAdminEmail || hasSuperAdminMeta) {
          adminRole = 'super_admin'
          isSuspended = false
          mustChange = false
        } else {
          await supabase.auth.signOut()
          setErrorMessage('Could not verify administrator profile. Please run the database migration.')
          setIsLoading(false)
          return
        }
      }

      if (isSuspended) {
        await supabase.auth.signOut()
        setErrorMessage('This administrator account has been suspended.')
        setIsLoading(false)
        return
      }

      if (adminRole !== 'super_admin') {
        await supabase.auth.signOut()
        setErrorMessage('Access denied: You do not possess Super Administrator privileges.')
        setIsLoading(false)
        return
      }

      // 3. Handle First-login forced password change
      if (mustChange) {
        setSuccessMessage('Credentials accepted. Redirecting to first-login password update...')
        router.push('/admin/change-password')
        router.refresh()
        return
      }

      // 4. Successful login
      setSuccessMessage('Authentication verified. Loading Admin Dashboard...')
      const nextUrl = searchParams.get('next') || '/admin/dashboard'
      router.push(nextUrl)
      router.refresh()
    } catch (err: any) {
      setErrorMessage(err.message || 'Login failed unexpectedly.')
      setIsLoading(false)
    }
  }

  return (
    <div className="w-full max-w-md bg-white border border-[#e0dad0] rounded-2xl p-8 shadow-card text-[#151210]">
      <div className="text-center mb-6">
        <div className="w-12 h-12 rounded-xl bg-[#e8400a]/10 border border-[#e8400a]/20 text-[#e8400a] mx-auto flex items-center justify-center mb-3">
          <Shield className="w-6 h-6" />
        </div>
        <h1 className="text-xl font-bold text-[#151210] tracking-tight">Super Admin Portal</h1>
        <p className="text-xs text-[#6e6863] mt-1">
          Restricted administrative access for SM Whiteboard
        </p>
      </div>

      {errorMessage && (
        <div className="mb-4 p-3 rounded-xl bg-rose-50 border border-rose-200 text-xs text-rose-700 flex items-start space-x-2">
          <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-rose-500" />
          <span className="flex-1">{errorMessage}</span>
          <DismissButton onClick={() => setErrorMessage(null)} className="text-rose-500 hover:bg-rose-100 hover:text-rose-800" />
        </div>
      )}

      {successMessage && (
        <div className="mb-4 p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-xs text-emerald-700 flex items-start space-x-2">
          <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5 text-emerald-500" />
          <span className="flex-1">{successMessage}</span>
          <DismissButton onClick={() => setSuccessMessage(null)} className="text-emerald-500 hover:bg-emerald-100 hover:text-emerald-800" />
        </div>
      )}

      <form onSubmit={handleLogin} className="space-y-4">
        <div>
          <label className="block text-xs font-semibold text-[#334155] mb-1.5">
            Admin Email Address
          </label>
          <div className="relative">
            <Mail className="w-4 h-4 text-[#94a3b8] absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="admin@supermajor.in"
              className="w-full pl-9 pr-3 py-2.5 bg-[#faf7f2] border border-[#e0dad0] rounded-lg text-xs text-[#151210] placeholder-[#8a8480] focus:outline-none focus:bg-white focus:border-[#e8400a] focus:ring-1 focus:ring-[#e8400a] transition-all"
            />
          </div>
        </div>

        <div>
          <div className="flex items-center justify-between mb-1.5">
            <label className="block text-xs font-semibold text-[#151210]">
              Admin Password
            </label>
            <Link
              href="/admin/forgot-password"
              prefetch={false}
              className="text-[11px] text-[#e8400a] hover:text-[#c93708] font-medium transition-colors"
            >
              Forgot password?
            </Link>
          </div>
          <div className="relative">
            <Lock className="w-4 h-4 text-[#8a8480] absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type={showPassword ? 'text' : 'password'}
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••••••"
              className="w-full pl-9 pr-10 py-2.5 bg-[#faf7f2] border border-[#e0dad0] rounded-lg text-xs text-[#151210] placeholder-[#8a8480] focus:outline-none focus:bg-white focus:border-[#e8400a] focus:ring-1 focus:ring-[#e8400a] transition-all"
            />
            <button
              type="button"
              onClick={() => setShowPassword(!showPassword)}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-[#8a8480] hover:text-[#151210] transition-colors cursor-pointer"
            >
              {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
            </button>
          </div>
        </div>

        <div className="flex items-center justify-between text-xs pt-1">
          <label className="flex items-center space-x-2 text-[#6e6863] cursor-pointer select-none">
            <input
              type="checkbox"
              checked={rememberSession}
              onChange={(e) => setRememberSession(e.target.checked)}
              className="w-3.5 h-3.5 rounded border-[#cfc8be] text-[#e8400a] focus:ring-[#e8400a] cursor-pointer"
            />
            <span>Remember admin session</span>
          </label>
        </div>

        <button
          type="submit"
          disabled={isLoading}
          className="w-full py-2.5 px-4 bg-[#e8400a] hover:bg-[#c93708] disabled:opacity-50 text-white rounded-lg text-xs font-semibold transition-all cursor-pointer shadow-xs flex items-center justify-center space-x-2"
        >
          {isLoading ? (
            <>
              <Loader2 className="w-4 h-4 animate-spin" />
              <span>Verifying Admin Credentials...</span>
            </>
          ) : (
            <>
              <span>Authenticate as Super Admin</span>
              <ArrowRight className="w-4 h-4" />
            </>
          )}
        </button>
      </form>

      <div className="mt-5 text-center">
        <Link
          href="/"
          prefetch={false}
          className="text-[11px] text-[#64748b] hover:text-[#1b2536] transition-colors font-medium"
        >
          &larr; Return to Workspace Canvas
        </Link>
      </div>
    </div>
  )
}

export default function AdminLoginPage() {
  return (
    <React.Suspense fallback={<div className="py-20 text-center text-slate-400">Loading admin portal...</div>}>
      <AdminLoginContent />
    </React.Suspense>
  )
}
