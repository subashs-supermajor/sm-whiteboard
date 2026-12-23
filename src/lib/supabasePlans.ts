/**
 * Supabase plans: what each includes and what extra usage costs.
 * Source: https://supabase.com/pricing (checked 2026-11-26). Update the
 * numbers here when Supabase changes its prices.
 *
 * Which plan this project is on is set with SUPABASE_PLAN in .env.local
 * (free, pro or team); the app cannot read the plan from Supabase itself.
 */

export type SupabasePlanId = 'free' | 'pro' | 'team'

const MB = 1024 * 1024
const GB = 1024 * MB

export interface SupabasePlan {
  id: SupabasePlanId
  name: string
  /** USD per month, per organization */
  monthlyUsd: number
  databaseBytes: number
  fileStorageBytes: number
  egressBytes: number
  /** Largest single upload the plan allows */
  maxFileBytes: number
  /** USD per GB per month beyond the included amount; null = cannot go over (must upgrade) */
  extraDatabasePerGb: number | null
  extraStoragePerGb: number | null
  extraEgressPerGb: number | null
  notes: string[]
}

export const SUPABASE_PRICING_URL = 'https://supabase.com/pricing'
export const SUPABASE_PRICES_CHECKED = '26 Nov 2026'

export const SUPABASE_PLANS: Record<SupabasePlanId, SupabasePlan> = {
  free: {
    id: 'free',
    name: 'Free',
    monthlyUsd: 0,
    databaseBytes: 500 * MB,
    fileStorageBytes: 1 * GB,
    egressBytes: 5 * GB,
    maxFileBytes: 50 * MB,
    extraDatabasePerGb: null,
    extraStoragePerGb: null,
    extraEgressPerGb: null,
    notes: ['Pauses after 1 week without activity', 'No backups', 'Hard limits: upgrade to go past them'],
  },
  pro: {
    id: 'pro',
    name: 'Pro',
    monthlyUsd: 25,
    databaseBytes: 8 * GB,
    fileStorageBytes: 100 * GB,
    egressBytes: 250 * GB,
    maxFileBytes: 500 * GB,
    extraDatabasePerGb: 0.125,
    extraStoragePerGb: 0.021,
    extraEgressPerGb: 0.09,
    notes: ['Never pauses', 'Daily backups kept 7 days', 'Spend cap on by default', 'Includes $10/month compute credit'],
  },
  team: {
    id: 'team',
    name: 'Team',
    monthlyUsd: 599,
    databaseBytes: 8 * GB,
    fileStorageBytes: 100 * GB,
    egressBytes: 250 * GB,
    maxFileBytes: 500 * GB,
    extraDatabasePerGb: 0.125,
    extraStoragePerGb: 0.021,
    extraEgressPerGb: 0.09,
    notes: ['Backups kept 14 days', 'SOC 2, SSO for the dashboard', 'Priority support'],
  },
}

export function planFromEnv(value: string | undefined): SupabasePlan {
  const id = (value || 'free').trim().toLowerCase()
  return SUPABASE_PLANS[(id in SUPABASE_PLANS ? id : 'free') as SupabasePlanId]
}

/** Extra monthly cost for usage beyond what the plan includes (null = plan cannot go over) */
export function extraCostUsd(plan: SupabasePlan, storageBytes: number, databaseBytes: number): number | null {
  const over = (used: number, included: number) => Math.max(0, used - included) / GB
  const storageOver = over(storageBytes, plan.fileStorageBytes)
  const dbOver = over(databaseBytes, plan.databaseBytes)
  if (plan.extraStoragePerGb === null || plan.extraDatabasePerGb === null) {
    return storageOver > 0 || dbOver > 0 ? null : 0
  }
  return storageOver * plan.extraStoragePerGb + dbOver * plan.extraDatabasePerGb
}
