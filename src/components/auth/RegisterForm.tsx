'use client'

import React, { useState, useEffect } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'
import { isSupabaseConfigured } from '@/lib/supabase/config'
import { AlertCircle, Lock, Mail, User, ArrowRight, Loader2, CheckCircle2, Info, Eye, EyeOff } from 'lucide-react'
import { GoogleIcon } from './GoogleIcon'
import Image from 'next/image'
import { DismissButton } from '@/components/common/DismissButton'

export function RegisterForm() {
  const router = useRouter()
  const [fullName, setFullName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [showConfirmPassword, setShowConfirmPassword] = useState(false)
  const [isLoading, setIsLoading] = useState(false)
  const [isGoogleLoading, setIsGoogleLoading] = useState(false)
  const [errorMessage, setErrorMessage] = useState<string | null>(null)
  const [successMessage, setSuccessMessage] = useState<string | null>(null)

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

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault()
    setErrorMessage(null)
    setSuccessMessage(null)

    if (!isConfigured) {
      setErrorMessage(
        'Supabase is not configured. Add NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY to .env.local to enable registration.'
      )
      return
    }

    if (!email || !password || !confirmPassword) {
      setErrorMessage('Please fill in all required fields.')
      return
    }

    if (password !== confirmPassword) {
      setErrorMessage('Passwords do not match.')
      return
    }

    if (password.length < 8) {
      setErrorMessage('Password must be at least 8 characters long.')
      return
    }

    setIsLoading(true)

    try {
      const supabase = createClient()
      if (!supabase) {
        throw new Error('Supabase client could not be initialized.')
      }

      const { data, error } = await supabase.auth.signUp({
        email: email.trim(),
        password,
        options: {
          data: {
            full_name: fullName.trim() || undefined,
          },
          emailRedirectTo: `${typeof window !== 'undefined' ? window.location.origin : ''}/auth/callback`,
        },
      })

      // If client signup failed due to SMTP rate limit or email delivery restriction,
      // seamlessly fall back to server-side registration endpoint
      if (error) {
        const isRateLimit =
          error.message?.toLowerCase().includes('rate limit') ||
          error.message?.toLowerCase().includes('too many') ||
          (error as any).status === 429

        if (isRateLimit) {
          const serverRes = await fetch('/api/auth/register', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              email: email.trim(),
              password,
              fullName: fullName.trim() || undefined,
            }),
          })

          const serverData = await serverRes.json()
          if (!serverRes.ok) {
            setErrorMessage(serverData.error || error.message)
            setIsLoading(false)
            return
          }

          // Immediately authenticate and start user session
          const { error: signInError } = await supabase.auth.signInWithPassword({
            email: email.trim(),
            password,
          })

          if (signInError) {
            setErrorMessage(signInError.message)
            setIsLoading(false)
            return
          }

          router.push(nextPath())
          router.refresh()
          return
        }

        setErrorMessage(error.message)
        setIsLoading(false)
        return
      }

      if (data.user && data.session) {
        // Immediate login session available (e.g. email confirmations turned off)
        router.push(nextPath())
        router.refresh()
      } else {
        // Confirmation email sent
        setSuccessMessage(
          `Confirmation email sent to ${email.trim()}. Please check your inbox to activate your account.`
        )
        setIsLoading(false)
      }
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Registration failed'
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
      const message = err instanceof Error ? err.message : 'Google sign-up failed'
      setErrorMessage(message)
      setIsGoogleLoading(false)
    }
  }

  if (successMessage) {
    return (
      <div className="w-full max-w-sm bg-white rounded-2xl shadow-dropdown border border-milanote-border p-8 select-none text-center">
        <div className="w-12 h-12 bg-emerald-50 text-emerald-600 rounded-full flex items-center justify-center mx-auto mb-4 border border-emerald-100">
          <CheckCircle2 className="w-6 h-6" />
        </div>
        <h2 className="text-lg font-bold text-milanote-dark">Check your email</h2>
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
        <div className="flex justify-center mb-3">
          <Image src="/fav-icon.png" alt="SM Whiteboard" width={48} height={48} className="rounded-xl object-contain" priority />
        </div>
        <h1 className="text-xl font-bold text-[#151210] tracking-tight">
          Create your account
        </h1>
        <p className="text-xs text-[#6e6863] mt-1">
          Start collaborating with cloud-backed workspaces
        </p>
      </div>

      {!isConfigured && (
        <div className="mb-4 p-3 rounded-xl bg-amber-50 border border-amber-200/80 text-[11px] text-amber-800 leading-relaxed flex items-start space-x-2">
          <Info className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
          <div>
            <span className="font-semibold block">Supabase Not Configured</span>
            Add your Supabase project URL and anon key to <code className="bg-amber-100 px-1 py-0.5 rounded font-mono text-[10px]">.env.local</code> to activate registration.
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

      <form onSubmit={handleRegister} className="space-y-3.5">
        <div>
          <label className="block text-xs font-semibold text-[#151210] mb-1">
            Full Name (Optional)
          </label>
          <div className="relative">
            <User className="w-4 h-4 text-[#6e6863] absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              autoFocus
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              placeholder="Enter Your Name"
              className="w-full pl-9 pr-3 py-2 text-xs bg-[#faf7f2] border border-[#e0dad0] rounded-lg outline-none focus:bg-white focus:border-[#e8400a] focus:ring-1 focus:ring-[#e8400a] transition-all text-[#151210]"
            />
          </div>
        </div>

        <div>
          <label className="block text-xs font-semibold text-[#151210] mb-1">
            Email address
          </label>
          <div className="relative">
            <Mail className="w-4 h-4 text-[#6e6863] absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="Enter Your Mail ID"
              className="w-full pl-9 pr-3 py-2 text-xs bg-[#faf7f2] border border-[#e0dad0] rounded-lg outline-none focus:bg-white focus:border-[#e8400a] focus:ring-1 focus:ring-[#e8400a] transition-all text-[#151210]"
            />
          </div>
        </div>

        <div>
          <label className="block text-xs font-semibold text-[#151210] mb-1">
            Password (Min. 8 characters)
          </label>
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

        <div>
          <label className="block text-xs font-semibold text-[#151210] mb-1">
            Confirm password
          </label>
          <div className="relative">
            <Lock className="w-4 h-4 text-[#6e6863] absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type={showConfirmPassword ? 'text' : 'password'}
              required
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              placeholder="••••••••••••"
              className="w-full pl-9 pr-10 py-2 text-xs bg-[#faf7f2] border border-[#e0dad0] rounded-lg outline-none focus:bg-white focus:border-[#e8400a] focus:ring-1 focus:ring-[#e8400a] transition-all text-[#151210] font-mono"
            />
            <button
              type="button"
              onClick={() => setShowConfirmPassword(!showConfirmPassword)}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-[#6e6863] hover:text-[#151210] transition-colors cursor-pointer"
              title={showConfirmPassword ? 'Hide password' : 'Show password'}
            >
              {showConfirmPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
            </button>
          </div>
        </div>

        <button
          type="submit"
          disabled={isLoading || isGoogleLoading}
          className="w-full mt-2 py-2.5 px-4 bg-[#e8400a] hover:bg-[#c93708] text-white rounded-lg text-xs font-semibold transition-all cursor-pointer shadow-xs flex items-center justify-center space-x-1.5 disabled:opacity-50"
        >
          {isLoading ? (
            <>
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
              <span>Creating account...</span>
            </>
          ) : (
            <>
              <span>Sign Up</span>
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
        Already have an account?{' '}
        <Link href="/login" prefetch={false} className="text-[#e8400a] font-semibold hover:underline">
          Log in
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
