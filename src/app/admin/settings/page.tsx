'use client'

import React, { useState, useEffect } from 'react'
import {
  Settings,
  Shield,
  Save,
  RefreshCw,
  AlertTriangle,
  CheckCircle2,
  Lock,
  UploadCloud,
  Clock,
  Globe,
  Database,
  Info,
} from 'lucide-react'
import type { AdminSettings } from '@/types/admin'
import { DismissButton } from '@/components/common/DismissButton'

export default function AdminSettingsPage() {
  const [settings, setSettings] = useState<AdminSettings>({
    allow_registration: true,
    maintenance_mode: false,
    allowed_domains: [],
    max_upload_size_mb: 25,
    session_timeout_hours: 72,
  })
  const [domainsInput, setDomainsInput] = useState('')
  const [isLoading, setIsLoading] = useState(true)
  const [isSaving, setIsSaving] = useState(false)
  const [saveSuccess, setSaveSuccess] = useState<string | null>(null)
  const [saveError, setSaveError] = useState<string | null>(null)
  const [isDirty, setIsDirty] = useState(false)

  const fetchSettings = async () => {
    setIsLoading(true)
    setSaveError(null)
    try {
      const res = await fetch('/api/admin/settings')
      if (!res.ok) {
        const data = await res.json()
        throw new Error(data.error || 'Failed to fetch settings')
      }
      const data = await res.json()
      if (data.settings) {
        setSettings(data.settings)
        const domains = Array.isArray(data.settings.allowed_domains)
          ? data.settings.allowed_domains.join(', ')
          : ''
        setDomainsInput(domains)
      }
    } catch (err: any) {
      setSaveError(err.message || 'Error loading application settings')
    } finally {
      setIsLoading(false)
      setIsDirty(false)
    }
  }

  useEffect(() => {
    fetchSettings()
  }, [])

  const handleToggle = (key: 'allow_registration' | 'maintenance_mode') => {
    setSettings((prev) => ({
      ...prev,
      [key]: !prev[key],
    }))
    setIsDirty(true)
  }

  const handleNumberChange = (key: 'max_upload_size_mb' | 'session_timeout_hours', val: number) => {
    setSettings((prev) => ({
      ...prev,
      [key]: val,
    }))
    setIsDirty(true)
  }

  const handleDomainsChange = (val: string) => {
    setDomainsInput(val)
    const parsed = val
      .split(',')
      .map((d) => d.trim().toLowerCase())
      .filter((d) => d.length > 0)
    setSettings((prev) => ({
      ...prev,
      allowed_domains: parsed,
    }))
    setIsDirty(true)
  }

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault()
    setIsSaving(true)
    setSaveSuccess(null)
    setSaveError(null)

    try {
      const res = await fetch('/api/admin/settings', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ settings }),
      })

      const data = await res.json()
      if (!res.ok) {
        throw new Error(data.error || 'Failed to update settings')
      }

      setSaveSuccess('Application settings have been updated and persisted to the cloud database.')
      setIsDirty(false)
    } catch (err: any) {
      setSaveError(err.message || 'Error saving settings')
    } finally {
      setIsSaving(false)
    }
  }

  return (
    <div className="space-y-6 max-w-4xl">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-black flex items-center gap-2">
            <Settings className="w-7 h-7 text-cyan-400" />
            Application Settings
          </h1>
          <p className="text-sm text-[#64748b] mt-1">
            Global operational flags, user registration controls, security boundaries, and upload limits.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={fetchSettings}
            disabled={isLoading}
            className="px-3 py-2 bg-white hover:bg-[#f4f5f7] border border-[#dfe1e2] text-[#334155] rounded-lg text-sm flex items-center gap-2 transition"
          >
            <RefreshCw className={`w-4 h-4 ${isLoading ? 'animate-spin' : ''}`} />
            Reload
          </button>
          <button
            onClick={handleSave}
            disabled={isSaving || !isDirty}
            className="px-4 py-2 bg-indigo-600 hover:bg-indigo-500 disabled:bg-[#f4f5f7] disabled:text-[#64748b] text-white rounded-lg text-sm font-medium transition flex items-center gap-2"
          >
            {isSaving ? <RefreshCw className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
            Save Changes
          </button>
        </div>
      </div>

      {/* Notifications */}
      {saveSuccess && (
        <div className="p-3 bg-emerald-500/10 border border-emerald-500/30 rounded-lg text-emerald-400 text-sm flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span className="flex-1">{saveSuccess}</span>
          <DismissButton onClick={() => setSaveSuccess(null)} className="text-emerald-400 hover:bg-emerald-500/20 hover:text-emerald-200" />
        </div>
      )}
      {saveError && (
        <div className="p-3 bg-red-500/10 border border-red-500/30 rounded-lg text-red-400 text-sm flex items-center gap-2">
          <AlertTriangle className="w-4 h-4 shrink-0" />
          <span className="flex-1">{saveError}</span>
          <DismissButton onClick={() => setSaveError(null)} className="text-red-400 hover:bg-red-500/20 hover:text-red-200" />
        </div>
      )}

      {/* Form */}
      <form onSubmit={handleSave} className="space-y-6">
        {/* Availability & Mode */}
        <div className="bg-white border border-[#dfe1e2] rounded-xl p-6 space-y-5">
          <div className="flex items-center gap-2 text-[#1b2536] font-semibold">
            <Globe className="w-5 h-5 text-cyan-400" />
            System Availability & Access Controls
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {/* Allow Registration Toggle */}
            <div className="p-4 bg-white border border-[#dfe1e2] rounded-lg flex items-start justify-between">
              <div className="space-y-1 pr-4">
                <span className="font-medium text-[#1b2536] text-sm block">Allow New User Signups</span>
                <span className="text-xs text-[#64748b] block">
                  When enabled, public registration via /login is permitted. When disabled, only administrators can invite users.
                </span>
              </div>
              <button
                type="button"
                onClick={() => handleToggle('allow_registration')}
                className={`w-12 h-6 flex items-center rounded-full p-1 transition shrink-0 ${
                  settings.allow_registration ? 'bg-emerald-600 justify-end' : 'bg-[#f4f5f7] justify-start'
                }`}
              >
                <div className="bg-white w-4 h-4 rounded-full shadow-md" />
              </button>
            </div>

            {/* Maintenance Mode Toggle */}
            <div className="p-4 bg-white border border-[#dfe1e2] rounded-lg flex items-start justify-between">
              <div className="space-y-1 pr-4">
                <div className="flex items-center gap-2">
                  <span className="font-medium text-[#1b2536] text-sm block">Maintenance Mode</span>
                  {settings.maintenance_mode && (
                    <span className="px-1.5 py-0.5 rounded bg-amber-500/20 text-amber-400 text-[10px] font-mono uppercase">
                      Active
                    </span>
                  )}
                </div>
                <span className="text-xs text-[#64748b] block">
                  Blocks standard tenant traffic while preserving Super Admin management access.
                </span>
              </div>
              <button
                type="button"
                onClick={() => handleToggle('maintenance_mode')}
                className={`w-12 h-6 flex items-center rounded-full p-1 transition shrink-0 ${
                  settings.maintenance_mode ? 'bg-amber-600 justify-end' : 'bg-[#f4f5f7] justify-start'
                }`}
              >
                <div className="bg-white w-4 h-4 rounded-full shadow-md" />
              </button>
            </div>
          </div>
        </div>

        {/* Security & Domain Restrictions */}
        <div className="bg-white border border-[#dfe1e2] rounded-xl p-6 space-y-5">
          <div className="flex items-center gap-2 text-[#1b2536] font-semibold">
            <Lock className="w-5 h-5 text-indigo-400" />
            Security & Authentication Policies
          </div>

          <div className="space-y-4">
            <div>
              <label className="text-xs font-medium text-[#64748b] block mb-1">
                Allowed Email Domains
              </label>
              <input
                type="text"
                value={domainsInput}
                onChange={(e) => handleDomainsChange(e.target.value)}
                placeholder="e.g. supermajor.in, yourcompany.com (leave blank to allow all domains)"
                className="w-full bg-white border border-[#dfe1e2] rounded-lg px-3 py-2 text-sm text-[#1b2536] placeholder-[#94a3b8] focus:outline-none focus:border-neutral-600 font-mono"
              />
              <span className="text-xs text-[#64748b] mt-1 block">
                Comma-separated list of permitted email domains. If specified, users with other domains will be barred from registration.
              </span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2">
              <div>
                <label className="text-xs font-medium text-[#64748b] flex items-center gap-1.5 mb-1">
                  <Clock className="w-4 h-4 text-[#64748b]" />
                  Session Timeout Duration (Hours)
                </label>
                <input
                  type="number"
                  min="1"
                  max="720"
                  value={settings.session_timeout_hours}
                  onChange={(e) => handleNumberChange('session_timeout_hours', Number(e.target.value))}
                  className="w-full bg-white border border-[#dfe1e2] rounded-lg px-3 py-2 text-sm text-[#1b2536] focus:outline-none focus:border-neutral-600"
                />
                <span className="text-xs text-[#64748b] mt-1 block">
                  Default session validity window before requiring re-authentication (default: 72 hrs).
                </span>
              </div>

              <div>
                <label className="text-xs font-medium text-[#64748b] flex items-center gap-1.5 mb-1">
                  <UploadCloud className="w-4 h-4 text-[#64748b]" />
                  Maximum Upload Size per File (MB)
                </label>
                <input
                  type="number"
                  min="1"
                  max="500"
                  value={settings.max_upload_size_mb}
                  onChange={(e) => handleNumberChange('max_upload_size_mb', Number(e.target.value))}
                  className="w-full bg-white border border-[#dfe1e2] rounded-lg px-3 py-2 text-sm text-[#1b2536] focus:outline-none focus:border-neutral-600"
                />
                <span className="text-xs text-[#64748b] mt-1 block">
                  Upper payload cap enforced on image and asset uploads in the canvas editor.
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* Environment & Metadata */}
        <div className="bg-white border border-[#dfe1e2] rounded-xl p-6 space-y-4">
          <div className="flex items-center gap-2 text-[#1b2536] font-semibold">
            <Database className="w-5 h-5 text-emerald-400" />
            System Infrastructure & Environment
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs">
            <div className="p-3 bg-white border border-[#dfe1e2] rounded-lg">
              <span className="text-[#64748b] block">Application Platform</span>
              <span className="font-semibold text-[#1b2536] mt-1 block">Next.js 15 (App Router)</span>
            </div>
            <div className="p-3 bg-white border border-[#dfe1e2] rounded-lg">
              <span className="text-[#64748b] block">Database Engine</span>
              <span className="font-semibold text-emerald-400 mt-1 block">Supabase PostgreSQL 15+</span>
            </div>
            <div className="p-3 bg-white border border-[#dfe1e2] rounded-lg">
              <span className="text-[#64748b] block">Object Storage</span>
              <span className="font-semibold text-amber-400 mt-1 block">board-assets (S3 Compatible)</span>
            </div>
          </div>
        </div>

        {/* Sticky footer action */}
        {isDirty && (
          <div className="p-4 bg-indigo-950/40 border border-indigo-800/50 rounded-xl flex items-center justify-between">
            <div className="text-sm text-indigo-300 flex items-center gap-2">
              <Info className="w-4 h-4 shrink-0 text-indigo-400" />
              <span>You have unsaved changes to application settings.</span>
            </div>
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={fetchSettings}
                className="px-3 py-1.5 bg-[#f4f5f7] hover:bg-neutral-700 text-[#334155] rounded-lg text-sm transition"
              >
                Discard
              </button>
              <button
                type="submit"
                disabled={isSaving}
                className="px-4 py-1.5 bg-indigo-600 hover:bg-indigo-500 text-white rounded-lg text-sm font-medium transition flex items-center gap-2"
              >
                {isSaving && <RefreshCw className="w-4 h-4 animate-spin" />}
                Save Settings
              </button>
            </div>
          </div>
        )}
      </form>
    </div>
  )
}
