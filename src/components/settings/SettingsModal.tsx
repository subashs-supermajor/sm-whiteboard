'use client'

import React, { useState, useEffect } from 'react'
import {
  X,
  Check,
  Bell,
  AlertTriangle,
  Globe,
  Trash2,
  Lock,
  Mail,
  User as UserIcon,
  Eye,
  EyeOff,
  Webhook,
  Send,
} from 'lucide-react'
import { getWebhookUrl, setWebhookUrl, triggerWebhook } from '@/lib/webhooks'
import { createClient } from '@/lib/supabase/client'
import {
  usePreferences,
  ALL_TOOLBAR_TOOLS,
  DEFAULT_TOOLBAR_TOOLS,
  type NotificationKey,
  type Preferences,
} from '@/lib/preferences'
import { useT } from '@/lib/i18n'
import { shrinkAvatar } from '@/lib/avatar'
import {
  NoteIcon,
  LinkIcon,
  TodoIcon,
  LineIcon,
  BoardIcon,
  ColumnIcon,
  CommentIcon,
  TableIcon,
  SketchIcon,
  ColorIcon,
  DocumentIcon,
  AudioIcon,
  MapIcon,
  VideoIcon,
  HeadingIcon,
  AddImageIcon,
  UploadIcon,
  DrawIcon,
} from '@/components/sidebar/ToolIcons'

interface SettingsModalProps {
  isOpen: boolean
  onClose: () => void
  initialTab?: string
}

type SettingsTab =
  | 'account'
  | 'emails'
  | 'appearance'
  | 'preferences'
  | 'localization'
  | 'toolbar'
  | 'privacy'
  | 'integrations'

export function SettingsModal({ isOpen, onClose, initialTab = 'account' }: SettingsModalProps) {
  const [activeTab, setActiveTab] = useState<SettingsTab>(initialTab as SettingsTab)

  // Account State
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [avatarUrl, setAvatarUrlState] = useState<string | null>(null)
  const [isSavingAvatar, setIsSavingAvatar] = useState(false)
  // A new or removed photo is saved straight away, without "Save changes"
  const saveAvatar = async (url: string | null) => {
    const previous = avatarUrl
    setAvatarUrlState(url)
    setIsSavingAvatar(true)
    setAccountStatusMsg(null)
    try {
      const res = await fetch('/api/user/account', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ avatarUrl: url }),
      })
      const data = await res.json().catch(() => ({}))
      if (!res.ok) throw new Error(data.error || 'The photo could not be saved.')
      window.dispatchEvent(new CustomEvent('user_profile_updated'))
      setAccountStatusMsg({ type: 'success', text: url ? 'Profile photo updated.' : 'Profile photo removed.' })
    } catch (err) {
      setAvatarUrlState(previous)
      setAccountStatusMsg({ type: 'error', text: err instanceof Error ? err.message : 'The photo could not be saved.' })
    } finally {
      setIsSavingAvatar(false)
    }
  }
  const avatarFileInputRef = React.useRef<HTMLInputElement>(null)
  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [accountStatusMsg, setAccountStatusMsg] = useState<{ type: 'success' | 'error'; text: string } | null>(null)
  const [isSavingAccount, setIsSavingAccount] = useState(false)
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false)
  const [deleteConfirmationInput, setDeleteConfirmationInput] = useState('')

  // Everything below Account is saved as you change it (lib/preferences)
  const prefs = usePreferences((st) => st.prefs)

  // Webhook / Zapier state
  const [webhookUrlInput, setWebhookUrlInput] = useState('')
  const [webhookStatus, setWebhookStatus] = useState<string | null>(null)
  const [isTestingWebhook, setIsTestingWebhook] = useState(false)

  useEffect(() => {
    setWebhookUrlInput(getWebhookUrl())
  }, [])
  const setPrefs = usePreferences((st) => st.set)
  const resetPrefs = usePreferences((st) => st.reset)
  const t = useT()
  const pref = <K extends keyof Preferences>(key: K) => (value: Preferences[K]) => setPrefs({ [key]: value } as Partial<Preferences>)
  const [desktopPermission, setDesktopPermission] = useState<string>('default')
  useEffect(() => {
    if (isOpen && typeof Notification !== 'undefined') setDesktopPermission(Notification.permission)
  }, [isOpen])
  const askDesktopPermission = async () => {
    if (typeof Notification === 'undefined') {
      setDesktopPermission('unsupported')
      return
    }
    try {
      setDesktopPermission(await Notification.requestPermission())
    } catch {
      setDesktopPermission(Notification.permission)
    }
  }
  const notif = (key: NotificationKey) => ({
    desktop: prefs.notifications[key].desktop,
    email: prefs.notifications[key].email,
    onDesktopChange: (v: boolean) => {
      setPrefs({ notifications: { ...prefs.notifications, [key]: { ...prefs.notifications[key], desktop: v } } })
      if (v) void askDesktopPermission()
    },
    onEmailChange: (v: boolean) =>
      setPrefs({ notifications: { ...prefs.notifications, [key]: { ...prefs.notifications[key], email: v } } }),
  })
  const [showCookieInfo, setShowCookieInfo] = useState(false)

  // Load User Information
  useEffect(() => {
    if (!isOpen) return
    const supabase = createClient()
    if (!supabase) return

    supabase.auth.getUser().then((res: any) => {
      const u = res.data?.user
      if (u) {
        const uName =
          u.user_metadata?.full_name ||
          u.user_metadata?.name ||
          u.user_metadata?.display_name ||
          u.email?.split('@')[0] ||
          ''
        setName(uName)
        setEmail(u.email || '')
        setAvatarUrlState(u.user_metadata?.avatar_url || u.user_metadata?.picture || null)
      }
    }).catch(() => {})
    // The saved photo and name live in the profile
    fetch('/api/user/account')
      .then((r) => r.json())
      .then((d) => {
        if (!d?.authenticated) return
        if (d.user?.avatarUrl) setAvatarUrlState(d.user.avatarUrl)
        if (d.user?.displayName) setName(d.user.displayName)
      })
      .catch(() => {})
  }, [isOpen])

  if (!isOpen) return null
  const localeOrUndefined = prefs.numberLocale === 'auto' ? undefined : prefs.numberLocale

  const handleAvatarSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return

    e.target.value = ''
    if (!file.type.startsWith('image/')) {
      setAccountStatusMsg({ type: 'error', text: 'Choose a JPG, PNG or GIF image.' })
      return
    }
    // Stored as a small square picture so it loads instantly everywhere
    void shrinkAvatar(file)
      .then(saveAvatar)
      .catch(() => setAccountStatusMsg({ type: 'error', text: 'That image could not be read.' }))
  }

  // Account update handler
  const handleUpdateAccount = async (e: React.FormEvent) => {
    e.preventDefault()
    setIsSavingAccount(true)
    setAccountStatusMsg(null)

    if (password && password.length < 8) {
      setAccountStatusMsg({ type: 'error', text: 'Password must be at least 8 characters long.' })
      setIsSavingAccount(false)
      return
    }

    if (password && password !== confirmPassword) {
      setAccountStatusMsg({ type: 'error', text: 'Passwords do not match.' })
      setIsSavingAccount(false)
      return
    }

    try {
      const res = await fetch('/api/user/account', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          displayName: name,
          email: email.trim(),
          password: password || undefined,
        }),
      })

      const data = await res.json()
      if (!res.ok) {
        throw new Error(data.error || 'Failed to update account')
      }

      window.dispatchEvent(new CustomEvent('user_profile_updated'))
      setAccountStatusMsg({
        type: 'success',
        text: data.emailChangePending
          ? `Saved. To finish changing your email, open the confirmation link sent to ${email.trim()}.`
          : 'Account settings updated successfully.',
      })
      setPassword('')
      setConfirmPassword('')
    } catch (err: any) {
      setAccountStatusMsg({ type: 'error', text: err.message || 'Error updating account.' })
    } finally {
      setIsSavingAccount(false)
    }
  }

  // Delete account handler
  const handleDeleteAccount = async () => {
    try {
      const res = await fetch('/api/user/account', {
        method: 'DELETE',
      })
      if (res.ok) {
        window.location.href = '/login'
      } else {
        const data = await res.json()
        alert(data.error || 'Failed to delete account')
      }
    } catch (err: any) {
      alert(err.message || 'Error deleting account')
    }
  }

  const tabs: { id: SettingsTab; label: string }[] = [
    { id: 'account', label: t('Account settings') },
    { id: 'emails', label: t('Emails & notifications') },
    { id: 'appearance', label: t('Appearance') },
    { id: 'preferences', label: t('Preferences') },
    { id: 'localization', label: t('Localization') },
    { id: 'toolbar', label: t('Toolbar options') },
    { id: 'privacy', label: t('Privacy') },
    { id: 'integrations', label: 'Integrations & Webhooks' },
  ]

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="settings-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-xs p-4 animate-in fade-in duration-150 select-none"
      onClick={onClose}
    >
      <div
        className="ui-chrome w-full max-w-[840px] h-[580px] max-h-[92vh] bg-white rounded-xl shadow-2xl flex overflow-hidden border border-gray-200"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Left Navigation Sidebar */}
        <aside className="w-[210px] bg-[#f8f9fa] border-r border-gray-200 flex flex-col p-4 shrink-0">
          <nav className="space-y-1">
            {tabs.map((tab) => {
              const isActive = activeTab === tab.id
              return (
                <button
                  key={tab.id}
                  onClick={() => setActiveTab(tab.id)}
                  className={`w-full text-left px-3 py-2 rounded-lg text-[13.5px] transition-colors cursor-pointer ${
                    isActive
                      ? 'bg-gray-200/80 font-semibold text-gray-900 shadow-2xs'
                      : 'text-gray-600 hover:text-gray-900 hover:bg-gray-100/70 font-normal'
                  }`}
                >
                  {tab.label}
                </button>
              )
            })}
          </nav>
        </aside>

        {/* Right Content Area */}
        <main className="flex-1 flex flex-col min-w-0 bg-white relative">
          {/* Close button in top-right */}
          <button
            onClick={onClose}
            aria-label="Close settings"
            className="absolute top-4 right-4 p-1.5 rounded-lg text-gray-400 hover:text-gray-700 hover:bg-gray-100 transition-colors cursor-pointer z-10"
          >
            <X className="w-5 h-5" />
          </button>

          <div className="flex-1 overflow-y-auto p-8 pr-10">
            {/* ---------------- 1. Account Settings ---------------- */}
            {activeTab === 'account' && (
              <div>
                <h2 id="settings-title" className="text-xl font-bold text-gray-900 mb-1">
                  Account settings
                </h2>
                <p className="text-xs text-gray-500 mb-6">
                  Manage your personal details, email address, password, and account deletion.
                </p>

                {accountStatusMsg && (
                  <div
                    className={`mb-5 p-3 rounded-lg text-xs font-medium flex items-center space-x-2 ${
                      accountStatusMsg.type === 'success'
                        ? 'bg-green-50 text-green-800 border border-green-200'
                        : 'bg-red-50 text-red-800 border border-red-200'
                    }`}
                  >
                    {accountStatusMsg.type === 'success' ? (
                      <Check className="w-4 h-4 text-green-600 shrink-0" />
                    ) : (
                      <AlertTriangle className="w-4 h-4 text-red-600 shrink-0" />
                    )}
                    <span className="flex-1">{accountStatusMsg.text}</span>
                    <button
                      type="button"
                      onClick={() => setAccountStatusMsg(null)}
                      aria-label="Dismiss message"
                      title="Dismiss"
                      className={`p-0.5 rounded shrink-0 cursor-pointer transition-colors ${
                        accountStatusMsg.type === 'success'
                          ? 'text-green-600 hover:bg-green-100 hover:text-green-800'
                          : 'text-red-500 hover:bg-red-100 hover:text-red-700'
                      }`}
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </div>
                )}

                <form onSubmit={handleUpdateAccount} className="space-y-5">
                  {/* Profile Photo / Avatar Editor */}
                  <div className="p-4 rounded-xl bg-gray-50/80 border border-gray-200/90 flex items-center space-x-4 max-w-md">
                    <div className="relative w-16 h-16 rounded-full overflow-hidden bg-gradient-to-tr from-milanote-blue to-purple-400 text-white font-bold text-xl flex items-center justify-center shrink-0 shadow-xs ring-2 ring-white">
                      {avatarUrl ? (
                        <img src={avatarUrl} alt={name || 'Avatar'} className="w-full h-full object-cover" />
                      ) : (
                        <span>{(name.charAt(0) || email.charAt(0) || 'U').toUpperCase()}</span>
                      )}
                      {isSavingAvatar && (
                        <div className="absolute inset-0 bg-black/40 flex items-center justify-center" aria-label="Saving photo">
                          <span className="w-5 h-5 rounded-full border-2 border-white/40 border-t-white animate-spin" />
                        </div>
                      )}
                    </div>

                    <div className="flex-1 min-w-0">
                      <div className="text-xs font-semibold text-gray-900 mb-1">Profile photo</div>
                      <div className="flex items-center space-x-2.5">
                        <input
                          ref={avatarFileInputRef}
                          type="file"
                          accept="image/*"
                          onChange={handleAvatarSelect}
                          className="hidden"
                        />
                        <button
                          type="button"
                          onClick={() => avatarFileInputRef.current?.click()}
                          disabled={isSavingAvatar}
                          className="disabled:opacity-60 disabled:cursor-default px-3 py-1.5 rounded-lg bg-white border border-gray-300 hover:border-gray-400 text-xs font-semibold text-gray-700 shadow-2xs transition-colors cursor-pointer"
                        >
                          {isSavingAvatar ? 'Saving…' : 'Change photo'}
                        </button>
                        {avatarUrl && (
                          <button
                            type="button"
                            onClick={() => void saveAvatar(null)}
                            disabled={isSavingAvatar}
                            className="px-2 py-1.5 text-xs text-red-600 hover:underline cursor-pointer"
                          >
                            Remove
                          </button>
                        )}
                      </div>
                      <span className="text-[11px] text-gray-400 mt-1 block">
                        Upload a JPG, PNG, or GIF. It is saved straight away.
                      </span>
                    </div>
                  </div>

                  {/* Name field */}
                  <div>
                    <label className="block text-xs font-semibold text-gray-700 mb-1.5">
                      Name
                    </label>
                    <div className="relative">
                      <input
                        type="text"
                        value={name}
                        onChange={(e) => setName(e.target.value)}
                        placeholder="Your full name"
                        className="w-full max-w-md h-10 px-3 pl-9 rounded-lg border border-gray-300 focus:border-[#ff4f28] focus:ring-1 focus:ring-[#ff4f28] text-sm text-gray-900 outline-none transition-all"
                      />
                      <UserIcon className="w-4 h-4 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                    </div>
                  </div>

                  {/* Email field */}
                  <div>
                    <label className="block text-xs font-semibold text-gray-700 mb-1.5">
                      Email address
                    </label>
                    <div className="relative">
                      <input
                        type="email"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        placeholder="name@example.com"
                        className="w-full max-w-md h-10 px-3 pl-9 rounded-lg border border-gray-300 focus:border-[#ff4f28] focus:ring-1 focus:ring-[#ff4f28] text-sm text-gray-900 outline-none transition-all"
                      />
                      <Mail className="w-4 h-4 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                    </div>
                    <span className="text-[11px] text-gray-400 mt-1 block">
                      Used for logging in and receiving workspace updates.
                    </span>
                  </div>

                  {/* Password fields */}
                  <div className="pt-2 border-t border-gray-100">
                    <label className="block text-xs font-semibold text-gray-700 mb-1.5">
                      Change password
                    </label>
                    <div className="space-y-2.5 max-w-md">
                      <div className="relative">
                        <input
                          type={showPassword ? 'text' : 'password'}
                          value={password}
                          onChange={(e) => setPassword(e.target.value)}
                          placeholder="New password (min 8 characters)"
                          className="w-full h-10 px-3 pl-9 pr-10 rounded-lg border border-gray-300 focus:border-[#ff4f28] focus:ring-1 focus:ring-[#ff4f28] text-sm text-gray-900 outline-none transition-all"
                        />
                        <Lock className="w-4 h-4 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                        <button
                          type="button"
                          onClick={() => setShowPassword(!showPassword)}
                          className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 cursor-pointer"
                        >
                          {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                        </button>
                      </div>

                      {password && (
                        <div className="relative animate-in fade-in duration-100">
                          <input
                            type={showPassword ? 'text' : 'password'}
                            value={confirmPassword}
                            onChange={(e) => setConfirmPassword(e.target.value)}
                            placeholder="Confirm new password"
                            className="w-full h-10 px-3 pl-9 rounded-lg border border-gray-300 focus:border-[#ff4f28] focus:ring-1 focus:ring-[#ff4f28] text-sm text-gray-900 outline-none transition-all"
                          />
                          <Lock className="w-4 h-4 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Save button */}
                  <div className="pt-2">
                    <button
                      type="submit"
                      disabled={isSavingAccount}
                      className="px-5 py-2 bg-[#ff4f28] hover:bg-[#e0431f] text-white text-xs font-semibold rounded-lg shadow-xs transition-colors cursor-pointer disabled:opacity-50"
                    >
                      {isSavingAccount ? 'Saving...' : 'Save changes'}
                    </button>
                  </div>
                </form>

                {/* Delete Account Danger Zone */}
                <div className="mt-10 pt-6 border-t border-gray-200">
                  <h3 className="text-sm font-bold text-red-600 mb-1">Delete your account</h3>
                  <p className="text-xs text-gray-500 mb-3">
                    Once you delete your account, all your boards, uploaded assets, and documents will be permanently removed. This action cannot be undone.
                  </p>

                  {!showDeleteConfirm ? (
                    <button
                      type="button"
                      onClick={() => setShowDeleteConfirm(true)}
                      className="px-3.5 py-1.5 border border-red-300 hover:border-red-500 text-red-600 hover:bg-red-50 text-xs font-semibold rounded-lg transition-colors cursor-pointer flex items-center space-x-1.5"
                    >
                      <Trash2 className="w-3.5 h-3.5 text-red-500" />
                      <span>Delete your account</span>
                    </button>
                  ) : (
                    <div className="p-4 bg-red-50 border border-red-200 rounded-lg max-w-md animate-in fade-in duration-100">
                      <p className="text-xs font-semibold text-red-800 mb-2">
                        Are you absolutely sure you want to delete your account?
                      </p>
                      <p className="text-[11px] text-red-700 mb-3">
                        Type <strong className="font-mono">DELETE</strong> below to confirm:
                      </p>
                      <input
                        type="text"
                        value={deleteConfirmationInput}
                        onChange={(e) => setDeleteConfirmationInput(e.target.value)}
                        placeholder="Type DELETE"
                        className="w-full h-9 px-2.5 rounded bg-white border border-red-300 text-xs text-red-900 outline-none mb-3 font-mono"
                      />
                      <div className="flex items-center space-x-2">
                        <button
                          type="button"
                          disabled={deleteConfirmationInput !== 'DELETE'}
                          onClick={handleDeleteAccount}
                          className="px-4 py-1.5 bg-red-600 hover:bg-red-700 text-white text-xs font-bold rounded shadow-xs transition-colors cursor-pointer disabled:opacity-40"
                        >
                          I understand, delete my account
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setShowDeleteConfirm(false)
                            setDeleteConfirmationInput('')
                          }}
                          className="px-3 py-1.5 text-xs text-gray-600 hover:text-gray-900 cursor-pointer"
                        >
                          Cancel
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* ---------------- 2. Emails & notifications ---------------- */}
            {activeTab === 'emails' && (
              <div>
                <h2 className="text-xl font-bold text-gray-900 mb-6">Emails & notifications</h2>

                {/* Section 1 */}
                <div className="mb-6">
                  <div className="flex items-center justify-between pb-2">
                    <span className="text-sm font-semibold text-gray-800">We'll notify you when someone...</span>
                    <div className="flex items-center space-x-7 text-xs font-semibold text-gray-500 pr-2">
                      <span>Desktop</span>
                      <span>Email</span>
                    </div>
                  </div>

                  <div className="divide-y divide-gray-100">
                    <NotificationRow title="Invites you to a new board" {...notif('invites')} />
                    <NotificationRow title="Mentions you by name" {...notif('mentions')} />
                    <NotificationRow title="Assigns a task to you" {...notif('assigns')} />
                    <NotificationRow title="Adds a comment to a board you share" {...notif('comments')} />
                  </div>
                </div>

                <hr className="my-6 border-gray-200" />

                {/* Section 2 */}
                <div className="mb-6">
                  <div className="flex items-center justify-between pb-2">
                    <span className="text-sm font-semibold text-gray-800">We'll send you...</span>
                    <div className="flex items-center space-x-7 text-xs font-semibold text-gray-500 pr-2">
                      <span>Desktop</span>
                      <span>Email</span>
                    </div>
                  </div>

                  <div className="divide-y divide-gray-100">
                    <NotificationRow title="Reminders for tasks" {...notif('reminders')} />
                    <NotificationRow title="A daily summary of changes in boards you share" {...notif('dailySummary')} />
                    <NotificationRow title="Feature announcements, tips & product news" {...notif('announcements')} />
                  </div>
                </div>

                {/* Desktop notification permission */}
                {desktopPermission !== 'granted' && (
                <div className="mt-8 p-4 rounded-xl bg-gray-50 border border-gray-200 flex items-center space-x-4">
                  <div className="w-9 h-9 rounded-lg bg-white border border-gray-200 flex items-center justify-center relative shadow-xs">
                    <Bell className="w-5 h-5 text-gray-500" />
                    <span className="absolute -top-1 -right-1 w-3.5 h-3.5 rounded-full bg-amber-500 text-white text-[9px] font-bold flex items-center justify-center">
                      !
                    </span>
                  </div>
                  <div>
                    <h4 className="text-xs font-bold text-gray-900">Desktop notifications are disabled</h4>
                    {desktopPermission === 'denied' ? (
                      <p className="text-[11px] text-gray-500">
                        Notifications are blocked for this site. Allow them in your browser&apos;s site settings (the icon left of the address).
                      </p>
                    ) : desktopPermission === 'unsupported' ? (
                      <p className="text-[11px] text-gray-500">This browser does not support desktop notifications.</p>
                    ) : (
                      <button
                        type="button"
                        onClick={() => void askDesktopPermission()}
                        className="text-xs text-[#ff4f28] hover:underline font-medium cursor-pointer"
                      >
                        Enable desktop notifications
                      </button>
                    )}
                  </div>
                </div>
                )}
                <p className="mt-4 text-[11px] text-gray-400">
                  Your choices are saved to your account. Sending these emails needs an email service connected to this workspace.
                </p>
              </div>
            )}

            {/* ---------------- 3. Appearance ---------------- */}
            {activeTab === 'appearance' && (
              <div>
                <h2 className="text-xl font-bold text-gray-900 mb-6">Appearance</h2>

                {/* Interface sizing */}
                <div className="mb-7">
                  <div className="flex items-center justify-between mb-3">
                    <span className="text-sm font-semibold text-gray-800">Interface</span>
                    <span className="text-[11px] font-mono text-gray-400 bg-gray-100 px-1.5 py-0.5 rounded border border-gray-200">
                      Ctrl Shift &lt; or &gt;
                    </span>
                  </div>

                  <div className="grid grid-cols-3 gap-3">
                    {[
                      { id: 'small', label: 'Small', sample: 'text-xs' },
                      { id: 'medium', label: 'Medium (Recommended)', sample: 'text-sm' },
                      { id: 'large', label: 'Large', sample: 'text-base' },
                    ].map((sz) => {
                      const isSelected = prefs.interfaceSize === sz.id
                      return (
                        <div
                          key={sz.id}
                          onClick={() => setPrefs({ interfaceSize: sz.id as Preferences['interfaceSize'] })}
                          className={`p-3.5 rounded-xl border transition-all cursor-pointer relative ${
                            isSelected
                              ? 'border-gray-900 bg-white ring-2 ring-gray-900 shadow-sm'
                              : 'border-gray-200 hover:border-gray-300 bg-gray-50/50'
                          }`}
                        >
                          {isSelected && (
                            <span className="absolute top-2.5 right-2.5 w-4 h-4 rounded-full bg-[#34c759] text-white flex items-center justify-center shadow-xs">
                              <Check className="w-2.5 h-2.5" strokeWidth={3} />
                            </span>
                          )}
                          <div className={`font-serif font-bold text-gray-900 ${sz.sample}`}>
                            Dieter Rams
                          </div>
                          <p className="text-[11px] text-gray-500 mt-1 line-clamp-2 leading-tight">
                            Good design emphasizes the usefulness of a product while disregarding anything that could detract from it.
                          </p>
                          <div className="text-[11px] font-medium text-gray-500 mt-3 pt-2 border-t border-gray-100">
                            {sz.label}
                          </div>
                        </div>
                      )
                    })}
                  </div>

                  <div className="mt-5 flex items-center justify-between">
                    <div>
                      <div className="text-xs font-semibold text-gray-800">Display headings in the SM Whiteboard font</div>
                      <div className="text-[11px] text-gray-500">Disabling this will make SM Whiteboard work better in some languages</div>
                    </div>
                    <GreenSwitch checked={prefs.brandHeadings} onChange={pref('brandHeadings')} />
                  </div>
                </div>

                <hr className="my-6 border-gray-200" />

                {/* Color scheme */}
                <div>
                  <div className="flex items-center justify-between mb-3">
                    <span className="text-sm font-semibold text-gray-800">Color scheme</span>
                    <span className="text-[11px] font-mono text-gray-400 bg-gray-100 px-1.5 py-0.5 rounded border border-gray-200">
                      Ctrl Shift D
                    </span>
                  </div>

                  <div className="grid grid-cols-2 gap-4 max-w-md">
                    {/* Light Mode */}
                    <div
                      onClick={() => setPrefs({ colorScheme: 'light', matchSystemTheme: false })}
                      className={`p-3 rounded-xl border transition-all cursor-pointer ${
                        prefs.colorScheme === 'light' && !prefs.matchSystemTheme
                          ? 'border-gray-900 bg-white ring-2 ring-gray-900 shadow-sm'
                          : 'border-gray-200 hover:border-gray-300 bg-gray-50'
                      }`}
                    >
                      <div className="h-20 rounded-lg bg-[#ebedee] p-2 flex flex-col justify-between border border-gray-200">
                        <div className="w-12 h-1.5 bg-gray-300 rounded" />
                        <div className="flex items-center space-x-1.5">
                          <div className="w-14 h-9 bg-white rounded border border-gray-200" />
                          <div className="w-10 h-9 bg-orange-100 rounded" />
                        </div>
                      </div>
                      <div className="flex items-center justify-between mt-2.5">
                        <span className="text-xs font-semibold text-gray-800">Light mode</span>
                        {prefs.colorScheme === 'light' && !prefs.matchSystemTheme && (
                          <span className="w-3.5 h-3.5 rounded-full bg-[#34c759] text-white flex items-center justify-center">
                            <Check className="w-2.5 h-2.5" strokeWidth={3} />
                          </span>
                        )}
                      </div>
                    </div>

                    {/* Dark Mode */}
                    <div
                      onClick={() => setPrefs({ colorScheme: 'dark', matchSystemTheme: false })}
                      className={`p-3 rounded-xl border transition-all cursor-pointer ${
                        prefs.colorScheme === 'dark' && !prefs.matchSystemTheme
                          ? 'border-gray-900 bg-white ring-2 ring-gray-900 shadow-sm'
                          : 'border-gray-200 hover:border-gray-300 bg-gray-50'
                      }`}
                    >
                      <div className="h-20 rounded-lg bg-[#1f242d] p-2 flex flex-col justify-between border border-gray-800">
                        <div className="w-12 h-1.5 bg-gray-600 rounded" />
                        <div className="flex items-center space-x-1.5">
                          <div className="w-14 h-9 bg-[#2b323e] rounded border border-gray-700" />
                          <div className="w-10 h-9 bg-orange-950/60 rounded" />
                        </div>
                      </div>
                      <div className="flex items-center justify-between mt-2.5">
                        <span className="text-xs font-semibold text-gray-800">Dark mode</span>
                        {prefs.colorScheme === 'dark' && !prefs.matchSystemTheme && (
                          <span className="w-3.5 h-3.5 rounded-full bg-[#34c759] text-white flex items-center justify-center">
                            <Check className="w-2.5 h-2.5" strokeWidth={3} />
                          </span>
                        )}
                      </div>
                    </div>
                  </div>

                  <div className="mt-5 flex items-center justify-between max-w-md">
                    <div>
                      <div className="text-xs font-semibold text-gray-800">Match system theme</div>
                      <div className="text-[11px] text-gray-500">SM Whiteboard will choose the theme that matches your operating system</div>
                    </div>
                    <GreenSwitch checked={prefs.matchSystemTheme} onChange={pref('matchSystemTheme')} />
                  </div>
                </div>
              </div>
            )}

            {/* ---------------- 4. Preferences ---------------- */}
            {activeTab === 'preferences' && (
              <div>
                <h2 className="text-xl font-bold text-gray-900 mb-6">Preferences</h2>

                <div className="space-y-5">
                  <PreferenceToggle
                    title="Prevent cards from overlapping"
                    description="Automatically move nearby cards when editing causes a card to grow"
                    checked={prefs.preventOverlap}
                    onChange={pref('preventOverlap')}
                  />

                  <PreferenceToggle
                    title="Enable 3D effects when dragging"
                    description="Disabling will improve performance on older devices"
                    checked={prefs.dragEffects3d}
                    onChange={pref('dragEffects3d')}
                  />

                  <PreferenceToggle
                    title="Show grid by default"
                    description="Shows the dot grid on the board background"
                    checked={prefs.showGrid}
                    onChange={pref('showGrid')}
                  />

                  <PreferenceToggle
                    title="Show template suggestions"
                    description="Recommended templates will be shown every time you create a board"
                    checked={prefs.showTemplateSuggestions}
                    onChange={pref('showTemplateSuggestions')}
                  />

                  {/* Show helpers sub-options */}
                  <div className="pt-2 border-t border-gray-100">
                    <div className="text-xs font-semibold text-gray-900 mb-3">Show "helpers" on cards</div>
                    <div className="space-y-3 pl-3 border-l-2 border-gray-100">
                      <PreferenceToggle
                        title="When a note becomes too long, ask 'Convert to a document?'"
                        checked={prefs.helperConvertToDocument}
                        onChange={pref('helperConvertToDocument')}
                      />
                      <PreferenceToggle
                        title="When you create multiple to-do items, ask 'Add a title to this list?'"
                        checked={prefs.helperAddListTitle}
                        onChange={pref('helperAddListTitle')}
                      />
                      <PreferenceToggle
                        title="When items are checked off a to-do list, ask 'Delete completed tasks?'"
                        checked={prefs.helperDeleteCompleted}
                        onChange={pref('helperDeleteCompleted')}
                      />
                    </div>
                  </div>

                  <PreferenceToggle
                    title="Enable ink effect when drawing"
                    description="Speed and pressure will affect the line thickness when you draw"
                    checked={prefs.inkEffect}
                    onChange={pref('inkEffect')}
                  />

                  <PreferenceToggle
                    title="Double click/tap to create new notes"
                    description="Double click an empty spot on the board to add a note there"
                    checked={prefs.doubleClickNewNote}
                    onChange={pref('doubleClickNewNote')}
                  />

                  <PreferenceToggle
                    title="Show undo/redo arrows"
                    description="A visual alternative to the standard ctrl+Z keyboard shortcut"
                    checked={prefs.showUndoRedo}
                    onChange={pref('showUndoRedo')}
                  />
                </div>
              </div>
            )}

            {/* ---------------- 5. Localization ---------------- */}
            {activeTab === 'localization' && (
              <div>
                <h2 className="text-xl font-bold text-gray-900 mb-6">Localization</h2>

                <div className="space-y-5 max-w-md">
                  <div>
                    <label className="block text-xs font-semibold text-gray-700 mb-1.5">Language</label>
                    <div className="relative">
                      <select
                        value={prefs.language}
                        onChange={(e) => setPrefs({ language: e.target.value as Preferences['language'] })}
                        className="w-full h-10 px-3 pl-9 rounded-lg border border-gray-300 bg-white text-xs font-medium text-gray-800 outline-none focus:border-gray-500 appearance-none cursor-pointer"
                      >
                        <option value="en">English</option>
                        <option value="es">Español</option>
                        <option value="fr">Français</option>
                        <option value="de">Deutsch</option>
                        <option value="ja">日本語</option>
                      </select>
                      <Globe className="w-4 h-4 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-gray-700 mb-1.5">Numbers & dates (in tables)</label>
                    <select
                      value={prefs.numberLocale}
                      onChange={(e) => setPrefs({ numberLocale: e.target.value })}
                      className="w-full h-10 px-3 rounded-lg border border-gray-300 bg-white text-xs font-medium text-gray-800 outline-none focus:border-gray-500 cursor-pointer"
                    >
                      <option value="auto">Use browser language ({typeof navigator !== 'undefined' ? navigator.language : 'en-US'})</option>
                      <option value="en-US">United States (en-US)</option>
                      <option value="en-GB">United Kingdom (en-GB)</option>
                      <option value="en-AU">Australia (en-AU)</option>
                      <option value="en-IN">India (en-IN)</option>
                      <option value="de-DE">Deutschland (de-DE)</option>
                      <option value="fr-FR">France (fr-FR)</option>
                      <option value="es-ES">España (es-ES)</option>
                      <option value="ja-JP">日本 (ja-JP)</option>
                    </select>
                    <span className="text-[11px] text-gray-400 mt-1 block">
                      Example: {new Intl.NumberFormat(localeOrUndefined).format(1234567.89)} ·{' '}
                      {new Intl.DateTimeFormat(localeOrUndefined, { dateStyle: 'long' }).format(new Date(2027, 6, 8))}
                    </span>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-gray-700 mb-1.5">Currency</label>
                    <select
                      value={prefs.currency}
                      onChange={(e) => setPrefs({ currency: e.target.value })}
                      className="w-full h-10 px-3 rounded-lg border border-gray-300 bg-white text-xs font-medium text-gray-800 outline-none focus:border-gray-500 cursor-pointer"
                    >
                      <option value="USD">US Dollar USD</option>
                      <option value="EUR">Euro EUR</option>
                      <option value="GBP">British Pound GBP</option>
                      <option value="INR">Indian Rupee INR</option>
                      <option value="AUD">Australian Dollar AUD</option>
                      <option value="JPY">Japanese Yen JPY</option>
                      <option value="CAD">Canadian Dollar CAD</option>
                    </select>
                    <span className="text-[11px] text-gray-400 mt-1 block">
                      Table cells such as $1200 or 1200 USD are shown as{' '}
                      {new Intl.NumberFormat(localeOrUndefined, { style: 'currency', currency: prefs.currency }).format(1200)}
                    </span>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-gray-700 mb-1.5">Time</label>
                    <select
                      value={prefs.timeFormat}
                      onChange={(e) => setPrefs({ timeFormat: e.target.value as Preferences['timeFormat'] })}
                      className="w-full h-10 px-3 rounded-lg border border-gray-300 bg-white text-xs font-medium text-gray-800 outline-none focus:border-gray-500 cursor-pointer"
                    >
                      <option value="12h">12 hour e.g. 10:10pm</option>
                      <option value="24h">24 hour e.g. 22:10</option>
                    </select>
                  </div>
                </div>
              </div>
            )}

            {/* ---------------- 6. Toolbar options ---------------- */}
            {activeTab === 'toolbar' && (
              <div>
                <h2 className="text-xl font-bold text-gray-900 mb-2">Toolbar options</h2>
                <p className="text-xs text-gray-500 mb-6">
                  Show these items in the main toolbar (if there's enough room)
                </p>

                <div className="grid grid-cols-6 gap-3 max-w-xl">
                  {ALL_TOOLBAR_TOOLS.map((type) => {
                    const tool = TOOLBAR_TILES[type]
                    if (!tool) return null
                    const Icon = tool.icon
                    const on = prefs.toolbarTools.includes(type)
                    return (
                      <button
                        type="button"
                        key={type}
                        aria-pressed={on}
                        onClick={() =>
                          setPrefs({
                            toolbarTools: on
                              ? prefs.toolbarTools.filter((x) => x !== type)
                              : ALL_TOOLBAR_TOOLS.filter((x) => x === type || prefs.toolbarTools.includes(x)),
                          })
                        }
                        title={on ? 'Shown in the toolbar (click to move it to More)' : 'In the More menu (click to show it in the toolbar)'}
                        className={`relative flex flex-col items-center justify-center p-2 rounded-xl border transition-colors cursor-pointer group ${
                          on ? 'border-gray-900 ring-1 ring-gray-900 bg-white' : 'border-gray-200 bg-gray-50/60 opacity-60 hover:opacity-100'
                        }`}
                      >
                        {on && (
                          <span className="absolute top-1 right-1 w-3.5 h-3.5 rounded-full bg-[#34c759] text-white flex items-center justify-center">
                            <Check className="w-2.5 h-2.5" strokeWidth={3} />
                          </span>
                        )}
                        <div className="w-10 h-8 flex items-center justify-center">
                          <Icon className="w-8 h-8" />
                        </div>
                        <span className="text-[10.5px] font-medium text-gray-600 group-hover:text-gray-900 mt-1">{t(tool.label)}</span>
                      </button>
                    )
                  })}
                </div>
                <p className="mt-4 text-[11px] text-gray-500">
                  Ticked tools appear in the left toolbar. The others stay in the More (•••) menu.
                </p>

                <div className="mt-6">
                  <button
                    type="button"
                    disabled={JSON.stringify(prefs.toolbarTools) === JSON.stringify(DEFAULT_TOOLBAR_TOOLS)}
                    onClick={() => resetPrefs(['toolbarTools'])}
                    className="text-xs font-semibold text-[#ff4f28] hover:underline cursor-pointer disabled:text-gray-300 disabled:no-underline disabled:cursor-default"
                  >
                    Reset to default toolbar
                  </button>
                </div>
              </div>
            )}

            {/* ---------------- 7. Privacy ---------------- */}
            {activeTab === 'privacy' && (
              <div>
                <h2 className="text-xl font-bold text-gray-900 mb-6">Privacy</h2>

                <div className="space-y-6 max-w-lg">
                  <PreferenceToggle
                    title="Save viewing history"
                    description="When you open someone's shared board link, count your visit in the views they see"
                    checked={prefs.saveViewingHistory}
                    onChange={pref('saveViewingHistory')}
                  />

                  <hr className="border-gray-200" />

                  <div>
                    <button
                      type="button"
                      onClick={() => setShowCookieInfo((v) => !v)}
                      aria-expanded={showCookieInfo}
                      className="text-xs font-semibold text-[#ff4f28] hover:underline cursor-pointer"
                    >
                      Modify my cookies
                    </button>
                    {showCookieInfo && (
                      <div className="mt-3 rounded-lg border border-gray-200 bg-gray-50 p-3 text-[11.5px] leading-relaxed text-gray-600 space-y-2">
                        <p>
                          <span className="font-semibold text-gray-800">Essential (always on):</span> the sign-in cookie that keeps you
                          logged in. Without it you would be signed out on every page.
                        </p>
                        <p>
                          <span className="font-semibold text-gray-800">Stored on this device:</span> your boards (until they are synced),
                          uploaded files and these settings. They stay in this browser and are never shared.
                        </p>
                        <p>This app uses no advertising or analytics cookies, so there is nothing else to switch off.</p>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            )}

            {/* ---------------- 8. Integrations & Webhooks ---------------- */}
            {activeTab === 'integrations' && (
              <div className="space-y-6">
                <div>
                  <h2 className="text-xl font-bold text-gray-900 mb-1">Integrations & Webhooks</h2>
                  <p className="text-xs text-gray-500">
                    Connect your workspace to Zapier, Make, Slack, or any custom automation endpoint.
                  </p>
                </div>

                <div className="bg-white rounded-xl border border-gray-200 p-5 shadow-xs space-y-4">
                  <div className="flex items-start gap-3">
                    <div className="w-10 h-10 rounded-lg bg-orange-50 border border-orange-200 flex items-center justify-center text-orange-600 shrink-0">
                      <Webhook className="w-5 h-5" />
                    </div>
                    <div>
                      <h3 className="text-sm font-semibold text-gray-900">Outgoing Webhook Endpoint</h3>
                      <p className="text-xs text-gray-500 leading-relaxed mt-0.5">
                        Whenever a card is added, modified, or deleted on your board, an HTTP POST payload is dispatched to this address.
                      </p>
                    </div>
                  </div>

                  <div className="space-y-2">
                    <label className="block text-xs font-medium text-gray-700">Webhook URL</label>
                    <div className="flex gap-2">
                      <input
                        type="url"
                        value={webhookUrlInput}
                        onChange={(e) => setWebhookUrlInput(e.target.value)}
                        placeholder="https://hooks.zapier.com/hooks/catch/..."
                        className="flex-1 px-3 py-2 text-xs border border-gray-300 rounded-lg outline-none focus:border-milanote-blue"
                      />
                      <button
                        type="button"
                        onClick={() => {
                          setWebhookUrl(webhookUrlInput)
                          setWebhookStatus('Saved webhook URL!')
                          setTimeout(() => setWebhookStatus(null), 2500)
                        }}
                        className="px-4 py-2 bg-milanote-dark text-white text-xs font-semibold rounded-lg hover:bg-gray-800 transition-colors cursor-pointer"
                      >
                        Save
                      </button>
                    </div>
                  </div>

                  <div className="pt-2 flex items-center gap-3">
                    <button
                      type="button"
                      disabled={isTestingWebhook || !webhookUrlInput.trim()}
                      onClick={async () => {
                        setIsTestingWebhook(true)
                        setWebhookStatus('Sending test payload...')
                        const ok = await triggerWebhook('test', { message: 'SM Whiteboard Webhook Test Successful!' })
                        setWebhookStatus(ok ? 'Test webhook received (200 OK)!' : 'Webhook failed. Check URL or endpoint.')
                        setIsTestingWebhook(false)
                        setTimeout(() => setWebhookStatus(null), 4000)
                      }}
                      className="px-3 py-1.5 border border-gray-300 hover:bg-gray-50 text-gray-700 text-xs font-medium rounded-lg flex items-center gap-1.5 disabled:opacity-40 cursor-pointer transition-colors"
                    >
                      <Send className="w-3.5 h-3.5" />
                      <span>{isTestingWebhook ? 'Testing...' : 'Send Test Payload'}</span>
                    </button>
                    {webhookStatus && (
                      <span className="text-xs font-medium text-milanote-blue animate-in fade-in">
                        {webhookStatus}
                      </span>
                    )}
                  </div>
                </div>
              </div>
            )}
          </div>
        </main>
      </div>
    </div>
  )
}

// ---------------------------------------------------------------------------
// Helpers & Subcomponents
// ---------------------------------------------------------------------------

const TOOLBAR_TILES: Record<string, { label: string; icon: React.ComponentType<{ className?: string }> }> = {
  note: { label: 'Note', icon: NoteIcon },
  link: { label: 'Link', icon: LinkIcon },
  todo: { label: 'To-do', icon: TodoIcon },
  line: { label: 'Line', icon: LineIcon },
  board: { label: 'Board', icon: BoardIcon },
  column: { label: 'Column', icon: ColumnIcon },
  comment: { label: 'Comment', icon: CommentIcon },
  table: { label: 'Table', icon: TableIcon },
  sketch: { label: 'Sketch', icon: SketchIcon },
  color: { label: 'Color', icon: ColorIcon },
  document: { label: 'Document', icon: DocumentIcon },
  audio: { label: 'Audio', icon: AudioIcon },
  map: { label: 'Map', icon: MapIcon },
  video: { label: 'Video', icon: VideoIcon },
  heading: { label: 'Heading', icon: HeadingIcon },
  image: { label: 'Add image', icon: AddImageIcon },
  upload: { label: 'Upload', icon: UploadIcon },
  draw: { label: 'Draw', icon: DrawIcon },
}


function GreenSwitch({ checked, onChange }: { checked: boolean; onChange: (v: boolean) => void }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      onClick={() => onChange(!checked)}
      className={`w-11 h-6 flex items-center rounded-full p-0.5 transition-colors duration-200 cursor-pointer shrink-0 ${
        checked ? 'bg-[#34c759]' : 'bg-gray-200'
      }`}
    >
      <div
        className={`bg-white w-5 h-5 rounded-full shadow-sm transform transition-transform duration-200 ${
          checked ? 'translate-x-5' : 'translate-x-0'
        }`}
      />
    </button>
  )
}

function NotificationRow({
  title,
  desktop,
  email,
  onDesktopChange,
  onEmailChange,
}: {
  title: string
  desktop: boolean
  email: boolean
  onDesktopChange: (v: boolean) => void
  onEmailChange: (v: boolean) => void
}) {
  return (
    <div className="py-2.5 flex items-center justify-between">
      <span className="text-xs text-gray-700 pr-4">{title}</span>
      <div className="flex items-center space-x-7 shrink-0 pr-1">
        <GreenSwitch checked={desktop} onChange={onDesktopChange} />
        <GreenSwitch checked={email} onChange={onEmailChange} />
      </div>
    </div>
  )
}

function PreferenceToggle({
  title,
  description,
  checked,
  onChange,
}: {
  title: string
  description?: string
  checked: boolean
  onChange: (v: boolean) => void
}) {
  return (
    <div className="flex items-start justify-between py-1">
      <div className="pr-4">
        <div className="text-xs font-semibold text-gray-800">{title}</div>
        {description && <div className="text-[11px] text-gray-500 mt-0.5 leading-tight">{description}</div>}
      </div>
      <GreenSwitch checked={checked} onChange={onChange} />
    </div>
  )
}
