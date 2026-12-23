'use client'

import React, { useEffect, useMemo, useRef, useState } from 'react'
import { Loader2, Search } from 'lucide-react'

export interface DirectoryUser {
  id: string
  name: string
  email: string
  avatarUrl: string | null
}

// Loaded once per page and shared by every invite box
let directoryCache: Promise<DirectoryUser[]> | null = null
export function loadDirectory(): Promise<DirectoryUser[]> {
  if (!directoryCache) {
    directoryCache = fetch('/api/user/directory', { cache: 'no-store' })
      .then(async (res) => (res.ok ? (((await res.json()) as { users?: DirectoryUser[] }).users ?? []) : []))
      .catch(() => [])
      .then((users) => {
        // An empty answer (e.g. a network blip) is asked again next time
        if (users.length === 0) directoryCache = null
        return users
      })
  }
  return directoryCache
}

interface Props {
  value: string
  onChange: (value: string) => void
  /** Enter pressed with no suggestion highlighted */
  onSubmit?: () => void
  /** Several comma-separated emails (true) or a single one */
  multiple?: boolean
  /** Emails that should not be suggested (already invited or members) */
  exclude?: string[]
  placeholder?: string
  disabled?: boolean
  inputRef?: React.Ref<HTMLInputElement>
  id?: string
  /** Classes for the <input> */
  className?: string
  /** Shows a search icon inside the input on the left */
  withIcon?: boolean
}

/** The part of the text being typed: everything after the last comma */
function currentToken(value: string, multiple: boolean) {
  if (!multiple) return value.trim()
  const parts = value.split(/[,;]/)
  return (parts[parts.length - 1] ?? '').trim()
}

function Avatar({ user }: { user: DirectoryUser }) {
  const [broken, setBroken] = useState(false)
  if (user.avatarUrl && !broken) {
    return (
      // eslint-disable-next-line @next/next/no-img-element
      <img
        src={user.avatarUrl}
        alt=""
        onError={() => setBroken(true)}
        className="w-7 h-7 rounded-full object-cover shrink-0"
      />
    )
  }
  const colors = ['bg-blue-100 text-blue-700', 'bg-purple-100 text-purple-700', 'bg-emerald-100 text-emerald-700', 'bg-amber-100 text-amber-700', 'bg-pink-100 text-pink-700']
  const color = colors[(user.name.charCodeAt(0) || 0) % colors.length]
  return (
    <span className={`w-7 h-7 rounded-full shrink-0 inline-flex items-center justify-center text-[11px] font-bold ${color}`}>
      {(user.name[0] || '?').toUpperCase()}
    </span>
  )
}

/**
 * An email box that suggests people who have an account: focus it to see
 * everyone, type to search by name or email, then click a person (or use
 * the arrow keys and Enter) to add their email.
 */
export function PeopleSearchInput({
  value,
  onChange,
  onSubmit,
  multiple = false,
  exclude = [],
  placeholder,
  disabled,
  inputRef,
  id,
  className = '',
  withIcon = false,
}: Props) {
  const [users, setUsers] = useState<DirectoryUser[] | null>(null)
  const [open, setOpen] = useState(false)
  const [active, setActive] = useState(0)
  const wrapRef = useRef<HTMLDivElement>(null)
  const listRef = useRef<HTMLUListElement>(null)

  useEffect(() => {
    if (!open || users) return
    let cancelled = false
    void loadDirectory().then((u) => {
      if (!cancelled) setUsers(u)
    })
    return () => {
      cancelled = true
    }
  }, [open, users])

  // Close when clicking elsewhere
  useEffect(() => {
    if (!open) return
    const onDown = (e: MouseEvent) => {
      if (wrapRef.current && !wrapRef.current.contains(e.target as Node)) setOpen(false)
    }
    document.addEventListener('mousedown', onDown)
    return () => document.removeEventListener('mousedown', onDown)
  }, [open])

  const token = currentToken(value, multiple).toLowerCase()
  const excluded = useMemo(() => {
    const typed = multiple
      ? value
          .split(/[,;]/)
          .slice(0, -1)
          .map((s) => s.trim().toLowerCase())
      : []
    return new Set([...exclude.map((e) => e.toLowerCase()), ...typed])
  }, [exclude, value, multiple])

  const matches = useMemo(() => {
    if (!users) return []
    return users
      .filter((u) => !excluded.has(u.email))
      .filter((u) => !token || u.name.toLowerCase().includes(token) || u.email.includes(token))
      .slice(0, 50)
  }, [users, excluded, token])

  useEffect(() => setActive(0), [token])

  // Keep the highlighted row visible while using the arrow keys
  useEffect(() => {
    listRef.current?.querySelector<HTMLElement>(`[data-index="${active}"]`)?.scrollIntoView({ block: 'nearest' })
  }, [active])

  const pick = (u: DirectoryUser) => {
    if (multiple) {
      const parts = value.split(/[,;]/).map((s) => s.trim()).filter(Boolean)
      if (token) parts.pop()
      onChange([...parts, u.email].join(', ') + ', ')
    } else {
      onChange(u.email)
      setOpen(false)
    }
    setActive(0)
  }

  const showList = open && !disabled

  return (
    <div ref={wrapRef} className="relative flex-1 min-w-0">
      {withIcon && (
        <Search className="w-3.5 h-3.5 text-milanote-muted absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
      )}
      <input
        id={id}
        ref={inputRef}
        type="text"
        autoComplete="off"
        role="combobox"
        aria-expanded={showList}
        aria-autocomplete="list"
        value={value}
        disabled={disabled}
        placeholder={placeholder}
        onFocus={() => setOpen(true)}
        onClick={() => setOpen(true)}
        onChange={(e) => {
          onChange(e.target.value)
          setOpen(true)
        }}
        onKeyDown={(e) => {
          if (showList && matches.length > 0) {
            if (e.key === 'ArrowDown') {
              e.preventDefault()
              setActive((i) => (i + 1) % matches.length)
              return
            }
            if (e.key === 'ArrowUp') {
              e.preventDefault()
              setActive((i) => (i - 1 + matches.length) % matches.length)
              return
            }
            // Enter adds the highlighted person while a name is being typed
            if (e.key === 'Enter' && token) {
              e.preventDefault()
              pick(matches[active] ?? matches[0])
              return
            }
          }
          if (e.key === 'Escape' && showList) {
            e.stopPropagation()
            setOpen(false)
            return
          }
          if (e.key === 'Enter') {
            e.preventDefault()
            setOpen(false)
            onSubmit?.()
          }
        }}
        className={`w-full ${withIcon ? 'pl-8' : ''} ${className}`}
      />

      {showList && (
        <div className="absolute left-0 right-0 top-full mt-1 z-[100] bg-white rounded-lg border border-milanote-border shadow-xl overflow-hidden text-left">
          {!users ? (
            <div className="flex items-center gap-2 px-3 py-3 text-[12px] text-milanote-muted">
              <Loader2 className="w-3.5 h-3.5 animate-spin" /> Loading people…
            </div>
          ) : matches.length === 0 ? (
            <div className="px-3 py-3 text-[12px] text-milanote-muted">
              {token ? 'No one with an account matches. You can still type the full email.' : 'Everyone with an account is already added.'}
            </div>
          ) : (
            <>
              <div className="px-3 pt-2 pb-1 text-[10px] font-semibold uppercase tracking-wide text-milanote-muted">
                {token ? `${matches.length} match${matches.length === 1 ? '' : 'es'}` : 'People with an account'}
              </div>
              <ul ref={listRef} role="listbox" className="max-h-60 overflow-y-auto pb-1">
                {matches.map((u, i) => (
                  <li key={u.id} role="option" aria-selected={i === active} data-index={i}>
                    <button
                      type="button"
                      // Keep the focus in the input so typing can continue
                      onMouseDown={(e) => e.preventDefault()}
                      onClick={() => pick(u)}
                      onMouseEnter={() => setActive(i)}
                      className={`w-full flex items-center gap-2.5 px-3 py-1.5 cursor-pointer ${i === active ? 'bg-gray-100' : ''}`}
                    >
                      <Avatar user={u} />
                      <span className="min-w-0 flex-1 text-left">
                        <span className="block text-[12.5px] font-semibold text-milanote-dark truncate">{u.name}</span>
                        <span className="block text-[11px] text-milanote-muted truncate">{u.email}</span>
                      </span>
                    </button>
                  </li>
                ))}
              </ul>
            </>
          )}
        </div>
      )}
    </div>
  )
}
