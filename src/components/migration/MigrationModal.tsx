'use client'

import React, { useState, useEffect } from 'react'
import {
  X,
  UploadCloud,
  CheckCircle2,
  AlertCircle,
  Loader2,
  FileText,
  LayoutGrid,
  Image as ImageIcon,
  HardDrive,
  ArrowRight,
  RefreshCw,
  Info,
} from 'lucide-react'
import {
  inspectLocalWorkspace,
  executeMigration,
} from '@/lib/migration/localMigration'
import {
  MigrationSummary,
  MigrationProgress,
  MigrationResult,
} from '@/lib/migration/migrationTypes'
import { createClient } from '@/lib/supabase/client'
import { isSupabaseConfigured } from '@/lib/supabase/config'
import { DismissButton } from '@/components/common/DismissButton'

interface MigrationModalProps {
  isOpen: boolean
  onClose: () => void
}

export function MigrationModal({ isOpen, onClose }: MigrationModalProps) {
  const [summary, setSummary] = useState<MigrationSummary | null>(null)
  const [isInspecting, setIsInspecting] = useState(false)
  const [isMigrating, setIsMigrating] = useState(false)
  const [progress, setProgress] = useState<MigrationProgress | null>(null)
  const [result, setResult] = useState<MigrationResult | null>(null)
  const [errorMessage, setErrorMessage] = useState<string | null>(null)

  const isConfigured = isSupabaseConfigured()

  useEffect(() => {
    if (isOpen) {
      setIsInspecting(true)
      setResult(null)
      setProgress(null)
      setErrorMessage(null)

      inspectLocalWorkspace()
        .then(({ summary }) => {
          setSummary(summary)
          setIsInspecting(false)
        })
        .catch((err) => {
          console.error('[MigrationModal] Inspection failed:', err)
          setIsInspecting(false)
        })
    }
  }, [isOpen])

  if (!isOpen) return null

  const handleStartMigration = async () => {
    if (!isConfigured) {
      setErrorMessage(
        'Supabase is not configured. Add NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY to .env.local to migrate to cloud.'
      )
      return
    }

    setIsMigrating(true)
    setErrorMessage(null)

    try {
      const supabase = createClient()
      if (!supabase) {
        throw new Error('Supabase client could not be initialized.')
      }

      const { data: { user } } = await supabase.auth.getUser()
      if (!user) {
        setErrorMessage('You must be logged in to a cloud account to migrate your workspace.')
        setIsMigrating(false)
        return
      }

      const migResult = await executeMigration(
        user.id,
        user.email || undefined,
        (prog) => setProgress(prog)
      )

      setResult(migResult)
      setIsMigrating(false)
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Migration failed'
      setErrorMessage(message)
      setIsMigrating(false)
    }
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="migration-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-xs p-4 animate-in fade-in duration-150 select-none text-xs"
      onClick={onClose}
    >
      <div
        className="w-full max-w-lg bg-white rounded-2xl shadow-dropdown border border-milanote-border overflow-hidden flex flex-col max-h-[90vh] animate-in zoom-in-95 duration-150"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="px-6 py-4 border-b border-milanote-border flex items-center justify-between bg-gray-50/50">
          <div className="flex items-center space-x-2.5">
            <div className="w-8 h-8 rounded-lg bg-blue-50 text-milanote-blue flex items-center justify-center">
              <UploadCloud className="w-4 h-4" />
            </div>
            <div>
              <h2
                id="migration-modal-title"
                className="text-sm font-semibold text-milanote-dark"
              >
                Migrate Local Workspace to Cloud
              </h2>
              <p className="text-[11px] text-milanote-muted">
                Transfer browser-local boards and images to your cloud database
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="w-7 h-7 rounded-lg flex items-center justify-center text-milanote-muted hover:text-milanote-dark hover:bg-gray-200/60 transition-colors cursor-pointer"
            title="Close"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Body */}
        <div className="p-6 space-y-5 overflow-y-auto">
          {!isConfigured && (
            <div className="p-3.5 rounded-xl bg-amber-50 border border-amber-200 text-[11px] text-amber-800 flex items-start space-x-2">
              <Info className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
              <div>
                <span className="font-semibold block">Supabase Connection Required</span>
                Cloud migration requires an active Supabase project. Add your URL and anon key to <code className="bg-amber-100 px-1 py-0.5 rounded font-mono text-[10px]">.env.local</code>.
              </div>
            </div>
          )}

          {errorMessage && (
            <div className="p-3.5 rounded-xl bg-red-50 border border-red-200 text-xs text-red-600 flex items-start space-x-2">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span className="flex-1">{errorMessage}</span>
              <DismissButton onClick={() => setErrorMessage(null)} className="text-red-500 hover:bg-red-100 hover:text-red-700" />
            </div>
          )}

          {/* Migration Summary Cards */}
          {isInspecting ? (
            <div className="py-8 flex flex-col items-center justify-center space-y-2 text-milanote-muted">
              <Loader2 className="w-5 h-5 animate-spin text-milanote-blue" />
              <span>Scanning local storage and IndexedDB...</span>
            </div>
          ) : summary ? (
            <div className="space-y-3">
              <div className="text-xs font-semibold text-milanote-dark">
                Local Workspace Inventory
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div className="p-3 bg-gray-50 rounded-xl border border-milanote-border flex flex-col items-center justify-center text-center">
                  <LayoutGrid className="w-4 h-4 text-milanote-blue mb-1" />
                  <span className="text-lg font-bold text-milanote-dark">
                    {summary.boardCount}
                  </span>
                  <span className="text-[10px] text-milanote-muted font-medium">Boards</span>
                </div>

                <div className="p-3 bg-gray-50 rounded-xl border border-milanote-border flex flex-col items-center justify-center text-center">
                  <FileText className="w-4 h-4 text-emerald-600 mb-1" />
                  <span className="text-lg font-bold text-milanote-dark">
                    {summary.elementCount}
                  </span>
                  <span className="text-[10px] text-milanote-muted font-medium">Cards & Elements</span>
                </div>

                <div className="p-3 bg-gray-50 rounded-xl border border-milanote-border flex flex-col items-center justify-center text-center">
                  <ImageIcon className="w-4 h-4 text-purple-600 mb-1" />
                  <span className="text-lg font-bold text-milanote-dark">
                    {summary.assetCount}
                  </span>
                  <span className="text-[10px] text-milanote-muted font-medium">
                    Images ({summary.estimatedSizeMb} MB)
                  </span>
                </div>
              </div>

              <div className="rounded-xl border border-blue-100 bg-blue-50/50 p-3 text-[11px] text-blue-900 leading-relaxed">
                <strong>Non-Destructive Guarantee:</strong> Your browser-local workspace will NOT be deleted or altered. All elements, columns, and relationship connectors will be cloned to the cloud with unique UUIDs.
              </div>
            </div>
          ) : null}

          {/* Progress Indicator */}
          {isMigrating && progress && (
            <div className="space-y-2 pt-2">
              <div className="flex items-center justify-between text-xs font-medium text-milanote-dark">
                <span>{progress.message}</span>
                <span className="font-mono text-milanote-blue">{progress.percent}%</span>
              </div>
              <div className="w-full h-2 bg-gray-100 rounded-full overflow-hidden">
                <div
                  style={{ width: `${progress.percent}%` }}
                  className="h-full bg-milanote-blue transition-all duration-300 rounded-full"
                />
              </div>
            </div>
          )}

          {/* Result Outcome */}
          {result && (
            <div
              className={`p-4 rounded-xl border ${
                result.success
                  ? 'bg-emerald-50/70 border-emerald-200 text-emerald-900'
                  : 'bg-red-50 border-red-200 text-red-900'
              } space-y-2`}
            >
              <div className="flex items-center space-x-2 font-semibold text-xs">
                {result.success ? (
                  <>
                    <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                    <span>Workspace Migrated Successfully</span>
                  </>
                ) : (
                  <>
                    <AlertCircle className="w-4 h-4 text-red-600" />
                    <span>Migration Encountered Errors</span>
                  </>
                )}
              </div>
              <p className="text-[11px] leading-relaxed">
                {result.success
                  ? `Successfully uploaded ${result.migratedBoards} boards, ${result.migratedElements} canvas elements, and ${result.migratedAssets} media assets to your cloud account.`
                  : result.error}
              </p>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="px-6 py-3.5 border-t border-milanote-border bg-gray-50 flex items-center justify-between">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-1.5 rounded-lg text-xs font-medium text-milanote-dark hover:bg-gray-200/60 transition-colors cursor-pointer"
          >
            {result?.success ? 'Close' : 'Cancel'}
          </button>

          {!result?.success && (
            <button
              type="button"
              disabled={isMigrating || isInspecting || !summary?.hasDataToMigrate}
              onClick={handleStartMigration}
              className="flex items-center space-x-1.5 px-4 py-1.5 bg-milanote-blue hover:bg-blue-600 text-white rounded-lg text-xs font-semibold transition-all cursor-pointer shadow-xs disabled:opacity-50"
            >
              {isMigrating ? (
                <>
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  <span>Migrating...</span>
                </>
              ) : (
                <>
                  <span>Begin Cloud Migration</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </>
              )}
            </button>
          )}
        </div>
      </div>
    </div>
  )
}
