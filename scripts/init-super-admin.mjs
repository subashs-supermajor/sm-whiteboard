/**
 * Standalone Super Admin Initialization CLI Script
 * Phase 2.11 / Super Admin System
 *
 * Usage:
 *   node --experimental-strip-types scripts/init-super-admin.mjs
 */

import { initSuperAdminAccount } from '../src/lib/admin/adminAuth.ts'

console.log('====================================================')
console.log('MILANOTE CLONE — SUPER ADMIN INITIALIZATION')
console.log('====================================================\n')

const email = process.env.SUPER_ADMIN_EMAIL || 'admin@supermajor.in'
// No built-in default password: set SUPER_ADMIN_PASSWORD (only needed when
// the account does not exist yet; an existing account's password is never changed)
const password = process.env.SUPER_ADMIN_PASSWORD || ''

console.log(`Target Super Admin Email: ${email}`)
console.log('Checking database and initializing...')

try {
  const result = await initSuperAdminAccount({ email, password })

  if (result.success) {
    console.log('\n[SUCCESS] Super Admin account initialized successfully!')
    console.log(`- Account Status: Active`)
    console.log(`- Role: super_admin`)
    console.log(`- Was newly created: ${result.created}`)
    console.log(`- Force password change on first login: ${result.created}`)
    console.log('\nYou can now log in at: http://localhost:3000/admin/login')
    process.exit(0)
  } else {
    console.error('\n[FAILED] Could not initialize Super Admin account:')
    console.error(result.error)
    process.exit(1)
  }
} catch (err) {
  console.error('\n[ERROR] Unexpected failure:', err.message)
  process.exit(1)
}
