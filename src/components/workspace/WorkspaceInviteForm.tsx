'use client'

import React, { useEffect, useState } from 'react'
import Image from 'next/image'
import Link from 'next/link'
import { useRouter, useSearchParams } from 'next/navigation'
import { Loader2, CheckCircle2, AlertCircle, ArrowRight } from 'lucide-react'

type State = 'loading' | 'success' | 'error' | 'need_login'

export function WorkspaceInviteForm() {
  const router = useRouter()
  const params = useSearchParams()
  const token = params.get('token') ?? ''

  const [state, setState] = useState<State>('loading')
  const [message, setMessage] = useState('')
  const [workspaceName, setWorkspaceName] = useState('')
  const [workspaceId, setWorkspaceId] = useState('')

  useEffect(() => {
    if (!token) {
      setState('error')
      setMessage('No invite token found in this link.')
      return
    }

    fetch(`/api/workspace-invite?token=${encodeURIComponent(token)}`)
      .then(async (res) => {
        const data = (await res.json()) as {
          ok?: boolean
          error?: string
          workspaceId?: string
          workspaceName?: string
        }
        if (data.ok) {
          setState('success')
          setWorkspaceName(data.workspaceName ?? 'the workspace')
          setWorkspaceId(data.workspaceId ?? '')
        } else if (res.status === 401) {
          setState('need_login')
        } else if (res.status === 409 && data.workspaceId) {
          // Already a member
          setState('success')
          setWorkspaceName('the workspace')
          setWorkspaceId(data.workspaceId)
          setMessage('You are already a member of this workspace.')
        } else {
          setState('error')
          setMessage(data.error ?? 'Something went wrong with this invite link.')
        }
      })
      .catch(() => {
        setState('error')
        setMessage('Failed to process the invite. Please try again.')
      })
  }, [token])

  const card = 'w-full max-w-sm bg-white rounded-2xl shadow-dropdown border border-milanote-border p-8 select-none text-center'
  const logo = (
    <div className="flex justify-center mb-4">
      <Image src="/fav-icon.png" alt="SM Whiteboard" width={48} height={48} className="rounded-xl object-contain" priority />
    </div>
  )

  if (state === 'loading') {
    return (
      <div className={`${card} flex flex-col items-center py-12`}>
        {logo}
        <Loader2 className="w-5 h-5 animate-spin text-milanote-blue mb-3" />
        <p className="text-xs text-milanote-muted">Accepting invite…</p>
      </div>
    )
  }

  if (state === 'need_login') {
    return (
      <div className={card}>
        {logo}
        <h1 className="text-lg font-bold text-milanote-dark mb-2">Sign in to accept the invite</h1>
        <p className="text-xs text-milanote-muted leading-relaxed mb-6">
          You need to be signed in to join this workspace.
        </p>
        <Link
          href={`/login?next=${encodeURIComponent(`/workspace-invite?token=${token}`)}`}
          className="inline-block w-full py-2.5 px-4 bg-milanote-blue hover:bg-blue-600 text-white rounded-lg text-xs font-semibold transition-all shadow-xs"
        >
          Sign in
        </Link>
        <p className="mt-3 text-xs text-milanote-muted">
          No account?{' '}
          <Link href={`/register?next=${encodeURIComponent(`/workspace-invite?token=${token}`)}`} className="text-milanote-blue hover:underline font-medium">
            Create one
          </Link>
        </p>
      </div>
    )
  }

  if (state === 'error') {
    return (
      <div className={card}>
        {logo}
        <div className="w-12 h-12 bg-red-50 text-red-500 rounded-full flex items-center justify-center mx-auto mb-4 border border-red-100">
          <AlertCircle className="w-6 h-6" />
        </div>
        <h1 className="text-lg font-bold text-milanote-dark mb-2">Invite not valid</h1>
        <p className="text-xs text-milanote-muted leading-relaxed mb-6">{message}</p>
        <Link
          href="/workspaces"
          className="inline-block w-full py-2.5 px-4 bg-milanote-blue hover:bg-blue-600 text-white rounded-lg text-xs font-semibold transition-all shadow-xs"
        >
          Go to your workspaces
        </Link>
      </div>
    )
  }

  // success
  return (
    <div className={card}>
      {logo}
      <div className="w-12 h-12 bg-emerald-50 text-emerald-600 rounded-full flex items-center justify-center mx-auto mb-4 border border-emerald-100">
        <CheckCircle2 className="w-6 h-6" />
      </div>
      <h1 className="text-lg font-bold text-milanote-dark mb-2">You&apos;re in!</h1>
      <p className="text-xs text-milanote-muted leading-relaxed mb-6">
        {message || `You have joined ${workspaceName}. You can now open it from your workspace list.`}
      </p>
      <button
        type="button"
        onClick={() => {
          if (workspaceId) {
            if (typeof window !== 'undefined') localStorage.setItem('milanote_active_workspace', workspaceId)
          }
          router.replace('/workspaces')
        }}
        className="w-full py-2.5 px-4 bg-milanote-blue hover:bg-blue-600 text-white rounded-lg text-xs font-semibold transition-all cursor-pointer shadow-xs flex items-center justify-center space-x-1.5"
      >
        <span>Open workspace</span>
        <ArrowRight className="w-3.5 h-3.5" />
      </button>
    </div>
  )
}
