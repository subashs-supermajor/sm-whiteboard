import { NextRequest, NextResponse } from 'next/server'
import { timingSafeEqual } from 'node:crypto'
import { createAdminClient } from '@/lib/supabase/server'
import { initSuperAdminAccount, requireSuperAdmin, superAdminExists } from '@/lib/admin/adminAuth'

/**
 * Creates (or verifies) a Super Admin account. Locked down:
 *
 *  - A signed-in Super Admin may call it.
 *  - Otherwise it only works for the very first setup, while NO Super Admin
 *    exists yet, and only with the secret SUPER_ADMIN_SETUP_TOKEN (at least
 *    32 characters) sent in the x-setup-token header. Without that variable
 *    the endpoint cannot be used anonymously at all.
 *  - There is no default password; a new account needs a strong one.
 *
 * The usual way to create the first Super Admin is the server-side script:
 *   node --experimental-strip-types scripts/init-super-admin.mjs
 */

const MIN_TOKEN_LENGTH = 32

function tokenMatches(given: string | null, expected: string): boolean {
  if (!given) return false
  const a = Buffer.from(given)
  const b = Buffer.from(expected)
  return a.length === b.length && timingSafeEqual(a, b)
}

const deny = (status: number, error: string) => NextResponse.json({ error }, { status })

export async function POST(request: NextRequest) {
  try {
    let body: { email?: unknown; password?: unknown } = {}
    try {
      body = await request.json()
    } catch {
      // Empty body is acceptable
    }
    const email = typeof body.email === 'string' && body.email.trim() ? body.email : undefined
    const password = typeof body.password === 'string' ? body.password : undefined

    const session = await requireSuperAdmin(request)
    let actor = 'super_admin'

    if (!session.authorized) {
      // Anonymous bootstrap: only before any Super Admin exists, and only with the setup token
      const adminClient = createAdminClient()
      if (!adminClient) return deny(503, 'Server database is unconfigured.')

      if (await superAdminExists(adminClient)) {
        return deny(403, 'Setup is closed: a Super Admin already exists. Sign in as a Super Admin to manage administrators.')
      }
      const expected = process.env.SUPER_ADMIN_SETUP_TOKEN || ''
      if (expected.length < MIN_TOKEN_LENGTH) {
        return deny(403, 'Setup through this endpoint is disabled. Run scripts/init-super-admin.mjs on the server instead.')
      }
      if (!tokenMatches(request.headers.get('x-setup-token'), expected)) {
        return deny(403, 'Invalid setup token.')
      }
      actor = 'setup_token'
    }

    const result = await initSuperAdminAccount({ email, password })
    if (!result.success) {
      return NextResponse.json({ error: result.error || 'Failed to initialize super admin' }, { status: 400 })
    }

    return NextResponse.json({
      success: true,
      created: result.created,
      authorizedBy: actor,
      message: result.created
        ? 'Super Admin account created. A password change is required at first sign-in.'
        : 'Super Admin account already exists; role verified. Its password was not changed.',
    })
  } catch (err: any) {
    return NextResponse.json({ error: err.message || 'Setup error' }, { status: 500 })
  }
}

// Health check only: no account details
export async function GET() {
  return NextResponse.json({ status: 'ready' })
}
