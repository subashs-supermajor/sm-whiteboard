'use client'

import React, { useState, useEffect } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'
import { isSupabaseConfigured } from '@/lib/supabase/config'
import { AlertCircle, Lock, Mail, ArrowRight, Loader2, Info, Eye, EyeOff } from 'lucide-react'
import { GoogleIcon } from './GoogleIcon'
import Image from 'next/image'
import { DismissButton } from '@/components/common/DismissButton'

export function LoginForm() {
  const router = useRouter()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [isLoading, setIsLoading] = useState(false)
  const [isGoogleLoading, setIsGoogleLoading] = useState(false)
  const [errorMessage, setErrorMessage] = useState<string | null>(null)

  const isConfigured = isSupabaseConfigured()

  useEffect(() => {
    if (typeof window !== 'undefined') {
      const params = new URLSearchParams(window.location.search)
      const err = params.get('error')
      if (err) {
        setErrorMessage(err)
      }
    }
  }, [])

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault()
    setErrorMessage(null)

    if (!isConfigured) {
      setErrorMessage(
        'Supabase is not configured. Add NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY to .env.local to enable cloud authentication.'
      )
      return
    }

    if (!email || !password) {
      setErrorMessage('Please fill in both email and password.')
      return
    }

    setIsLoading(true)

    try {
      const supabase = createClient()
      if (!supabase) {
        throw new Error('Supabase client could not be initialized.')
      }

      const { data, error } = await supabase.auth.signInWithPassword({
        email: email.trim(),
        password,
      })

      if (error) {
        setErrorMessage(error.message)
        setIsLoading(false)
        return
      }

      if (data.session) {
        router.push(nextPath())
        router.refresh()
      }
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Login failed'
      setErrorMessage(message)
      setIsLoading(false)
    }
  }

  const handleGoogleSignIn = async () => {
    setErrorMessage(null)
    setIsGoogleLoading(true)

    try {
      const supabase = createClient()
      if (!supabase) {
        throw new Error('Supabase client could not be initialized.')
      }

      const origin = typeof window !== 'undefined' ? window.location.origin : ''
      const { data, error } = await supabase.auth.signInWithOAuth({
        provider: 'google',
        options: {
          redirectTo: `${origin}/auth/callback?next=${encodeURIComponent(nextPath())}`,
          skipBrowserRedirect: true,
          queryParams: {
            access_type: 'offline',
            prompt: 'consent',
          },
        },
      })

      if (error) {
        setErrorMessage(error.message)
        setIsGoogleLoading(false)
        return
      }

      if (data?.url) {
        // Pre-validate that Google OAuth provider is active in Supabase before navigating
        try {
          const checkRes = await fetch(data.url)
          if (!checkRes.ok && checkRes.status === 400) {
            const errData = await checkRes.json().catch(() => null)
            if (errData?.msg?.includes('not enabled')) {
              setErrorMessage(
                'Google (Gmail) sign-in is not yet enabled in your Supabase project. Please configure your Google Client ID & Secret in Supabase Auth Providers.'
              )
              setIsGoogleLoading(false)
              return
            }
          }
        } catch {
          // If pre-flight redirects to Google, proceed with standard navigation
        }

        window.location.href = data.url
      }
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Google sign-in failed'
      setErrorMessage(message)
      setIsGoogleLoading(false)
    }
  }

  return (
    <div className="w-full max-w-sm bg-white rounded-2xl shadow-dropdown border border-[#e0dad0] p-8 select-none">
      <div className="mb-6 text-center">
        <div className="flex justify-center mb-3">
          <Image src="/fav-icon.png" alt="SM Whiteboard" width={48} height={48} className="rounded-xl object-contain" priority />
        </div>
        <h1 className="text-xl font-bold text-[#151210] tracking-tight">
          Welcome back
        </h1>
        <p className="text-xs text-[#6e6863] mt-1">
          Log in to your SM Whiteboard visual workspace
        </p>
      </div>

      {!isConfigured && (
        <div className="mb-4 p-3 rounded-xl bg-amber-50 border border-amber-200/80 text-[11px] text-amber-800 leading-relaxed flex items-start space-x-2">
          <Info className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
          <div>
            <span className="font-semibold block">Supabase Not Configured</span>
            Add your Supabase project URL and anon key to <code className="bg-amber-100 px-1 py-0.5 rounded font-mono text-[10px]">.env.local</code> to activate cloud login.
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

      <form onSubmit={handleLogin} className="space-y-4">
        <div>
          <label className="block text-xs font-semibold text-[#151210] mb-1">
            Email address
          </label>
          <div className="relative">
            <Mail className="w-4 h-4 text-[#6e6863] absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="email"
              required
              autoFocus
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="Enter Your Mail ID"
              className="w-full pl-9 pr-3 py-2 text-xs bg-[#faf7f2] border border-[#e0dad0] rounded-lg outline-none focus:bg-white focus:border-[#e8400a] focus:ring-1 focus:ring-[#e8400a] transition-all text-[#151210]"
            />
          </div>
        </div>

        <div>
          <div className="flex items-center justify-between mb-1">
            <label className="block text-xs font-semibold text-[#151210]">
              Password
            </label>
            <Link
              href={email.trim() ? `/forgot-password?email=${encodeURIComponent(email.trim())}` : '/forgot-password'}
              prefetch={false}
              className="text-[11px] text-[#e8400a] hover:underline"
            >
              Forgot password?
            </Link>
          </div>
          <div className="relative">
            <Lock className="w-4 h-4 text-[#6e6863] absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type={showPassword ? 'text' : 'password'}
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••••••"
              className="w-full pl-9 pr-10 py-2 text-xs bg-[#faf7f2] border border-[#e0dad0] rounded-lg outline-none focus:bg-white focus:border-[#e8400a] focus:ring-1 focus:ring-[#e8400a] transition-all text-[#151210] font-mono"
            />
            <button
              type="button"
              onClick={() => setShowPassword(!showPassword)}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-[#6e6863] hover:text-[#151210] transition-colors cursor-pointer"
              title={showPassword ? 'Hide password' : 'Show password'}
            >
              {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
            </button>
          </div>
        </div>

        <button
          type="submit"
          disabled={isLoading || isGoogleLoading}
          className="w-full py-2.5 px-4 bg-[#e8400a] hover:bg-[#c93708] text-white rounded-lg text-xs font-semibold transition-all cursor-pointer shadow-xs flex items-center justify-center space-x-1.5 disabled:opacity-50"
        >
          {isLoading ? (
            <>
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
              <span>Signing in...</span>
            </>
          ) : (
            <>
              <span>Log in to Workspace</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </>
          )}
        </button>

        {/* <div className="relative my-3">
          <div className="absolute inset-0 flex items-center">
            <div className="w-full border-t border-gray-200" />
          </div>
          <div className="relative flex justify-center text-[10px] uppercase">
            <span className="bg-white px-2 text-milanote-muted font-medium">Or continue with</span>
          </div>
        </div> */}

        {/* <button
          type="button"
          onClick={handleGoogleSignIn}
          disabled={isLoading || isGoogleLoading}
          className="w-full py-2.5 px-4 bg-white hover:bg-gray-50 border border-milanote-border rounded-lg text-xs font-semibold text-milanote-dark transition-all cursor-pointer shadow-2xs flex items-center justify-center space-x-2 disabled:opacity-50"
        >
          {isGoogleLoading ? (
            <Loader2 className="w-4 h-4 animate-spin text-milanote-muted" />
          ) : (
            <GoogleIcon className="w-4 h-4" />
          )}
          <span>Continue with Google</span>
        </button> */}
      </form>

      <div className="mt-6 pt-4 border-t border-[#ede8df] text-center text-xs text-[#6e6863]">
        Don&apos;t have an account?{' '}
        <Link href="/register" prefetch={false} className="text-[#e8400a] font-semibold hover:underline">
          Create one now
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

/** Where to go after signing in: workspaces hub by default, or specific ?next= */
function nextPath(): string {
  if (typeof window === 'undefined') return '/workspaces'
  const next = new URLSearchParams(window.location.search).get('next')
  if (next && next.startsWith('/') && !next.startsWith('//') && !next.startsWith('/\\') && next !== '/') {
    return next
  }
  return '/workspaces'
}
