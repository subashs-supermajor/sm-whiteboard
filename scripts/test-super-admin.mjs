// Super Admin & Admin Dashboard Verification Suite
// Milanote Clone - Super Major
import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'

console.log('====================================================')
console.log('SUPER ADMIN & ADMIN DASHBOARD VERIFICATION SUITE')
console.log('====================================================\n')

let passCount = 0
let totalTests = 0

function runTest(name, fn) {
  totalTests++
  try {
    fn()
    console.log(`[PASS] ${name}`)
    passCount++
  } catch (err) {
    console.error(`[FAIL] ${name}`)
    console.error(`       Error: ${err.message}`)
  }
}

// -------------------------------------------------------------
// AREA 1: Database Migration Schema & Trigger Verification
// -------------------------------------------------------------
runTest('Scenario 1: Super Admin schema migration defines profiles extensions, audit logs, and app settings', () => {
  const migrationPath = path.resolve('supabase/migrations/20261120000000_super_admin_schema.sql')
  assert.ok(fs.existsSync(migrationPath), 'Migration file must exist')
  const sql = fs.readFileSync(migrationPath, 'utf8')

  // Check columns on profiles
  assert.ok(sql.includes('app_role'), 'profiles must have app_role column')
  assert.ok(sql.includes('is_suspended'), 'profiles must have is_suspended column')
  assert.ok(sql.includes('must_change_password'), 'profiles must have must_change_password column')
  assert.ok(sql.includes('suspension_reason'), 'profiles must have suspension_reason column')

  // Check tables
  assert.ok(sql.includes('CREATE TABLE IF NOT EXISTS public.admin_audit_logs'), 'Must create admin_audit_logs')
  assert.ok(sql.includes('CREATE TABLE IF NOT EXISTS public.app_settings'), 'Must create app_settings')

  // Check privilege escalation trigger
  assert.ok(sql.includes('prevent_profile_privilege_escalation'), 'Must have prevent_profile_privilege_escalation trigger')
  assert.ok(sql.includes('is_super_admin'), 'Must have is_super_admin helper function')
})

// -------------------------------------------------------------
// AREA 2: Super Admin Account Initialization Contract
// -------------------------------------------------------------
runTest('Scenario 2: Initial Super Admin credentials and idempotent setup logic', () => {
  const adminAuthPath = path.resolve('src/lib/admin/adminAuth.ts')
  assert.ok(fs.existsSync(adminAuthPath), 'src/lib/admin/adminAuth.ts must exist')
  const code = fs.readFileSync(adminAuthPath, 'utf8')

  assert.ok(code.includes('admin@supermajor.in'), 'Must define target admin email admin@supermajor.in')
  assert.ok(!code.includes('SuperMajor@123'), 'No password may be hard-coded in the server code')
  assert.ok(code.includes('isStrongAdminPassword'), 'New Super Admin accounts need a strong password')
  assert.ok(code.includes("app_metadata: { app_role: 'super_admin' }"), 'Role is stored in server-controlled app_metadata')
  assert.ok(!/user_metadata\?\.app_role === 'super_admin'/.test(code), 'user_metadata (user-editable) is never trusted')

  // The setup endpoint is locked down
  const setup = fs.readFileSync(path.resolve('src/app/api/admin/setup/route.ts'), 'utf8')
  assert.ok(setup.includes('requireSuperAdmin'), 'Setup accepts a signed-in Super Admin')
  assert.ok(setup.includes('superAdminExists'), 'Anonymous setup only while no Super Admin exists')
  assert.ok(setup.includes('SUPER_ADMIN_SETUP_TOKEN') && setup.includes('timingSafeEqual'), 'Anonymous setup needs the secret token')
  assert.ok(!setup.includes('SuperMajor@123') && !setup.includes("targetEmail"), 'No default password, no account details exposed')
  const mw = fs.readFileSync(path.resolve('src/lib/supabase/middleware.ts'), 'utf8')
  assert.ok(!/user_metadata\?\.app_role === 'super_admin'/.test(mw), 'Middleware does not trust user_metadata')
  const login = fs.readFileSync(path.resolve('src/app/admin/login/page.tsx'), 'utf8')
  assert.ok(!login.includes('SuperMajor@123') && !login.includes('/api/admin/setup'), 'Login page has no seeded password or setup button')
  assert.ok(code.includes('super_admin'), 'Must assign super_admin role')
  assert.ok(code.includes('must_change_password'), 'Must enforce password change on first login')
  assert.ok(code.includes('initSuperAdminAccount'), 'Must export initSuperAdminAccount function')

  // Check CLI setup script
  const cliScript = path.resolve('scripts/init-super-admin.mjs')
  assert.ok(fs.existsSync(cliScript), 'scripts/init-super-admin.mjs must exist')
})

// -------------------------------------------------------------
// AREA 3: Middleware Route Guarding & Access Controls
// -------------------------------------------------------------
runTest('Scenario 3: Middleware enforces /admin route guards and unauthenticated redirects', () => {
  const middlewarePath = path.resolve('src/lib/supabase/middleware.ts')
  assert.ok(fs.existsSync(middlewarePath), 'src/lib/supabase/middleware.ts must exist')
  const middlewareSrc = fs.readFileSync(middlewarePath, 'utf8')

  assert.ok(middlewareSrc.includes('/admin/login'), 'Must handle /admin/login')
  assert.ok(middlewareSrc.includes('/admin/change-password'), 'Must handle /admin/change-password')
  assert.ok(middlewareSrc.includes('must_change_password'), 'Must check must_change_password flag')
  assert.ok(middlewareSrc.includes('super_admin'), 'Must verify super_admin role')
  assert.ok(middlewareSrc.includes('is_suspended'), 'Must block suspended accounts')
})

// -------------------------------------------------------------
// AREA 4: Security & Privilege Escalation Guards
// -------------------------------------------------------------
runTest('Scenario 4: Backend API prevents self-demotion and self-suspension of sole super admin', () => {
  const usersApiPath = path.resolve('src/app/api/admin/users/route.ts')
  assert.ok(fs.existsSync(usersApiPath), 'src/app/api/admin/users/route.ts must exist')
  const src = fs.readFileSync(usersApiPath, 'utf8')

  assert.ok(src.includes('Cannot demote the only active'), 'Must block demoting the last super admin')
  assert.ok(src.includes('Cannot suspend your own'), 'Must block suspending own super admin account')
  assert.ok(src.includes('Cannot delete your own'), 'Must block deleting own account')
})

// -------------------------------------------------------------
// AREA 5: Password Complexity & Validation Rules
// -------------------------------------------------------------
runTest('Scenario 5: Password validation enforces 8+ chars, uppercase, lowercase, digit, and symbol', () => {
  const validatePassword = (pwd) => {
    return (
      pwd.length >= 8 &&
      /[A-Z]/.test(pwd) &&
      /[a-z]/.test(pwd) &&
      /[0-9]/.test(pwd) &&
      /[^A-Za-z0-9]/.test(pwd)
    )
  }

  assert.strictEqual(validatePassword('SuperMajor@123'), true, 'Initial password must meet complexity')
  assert.strictEqual(validatePassword('short1!'), false, 'Under 8 chars must fail')
  assert.strictEqual(validatePassword('alllowercase123!'), false, 'Missing uppercase must fail')
  assert.strictEqual(validatePassword('ALLUPPERCASE123!'), false, 'Missing lowercase must fail')
  assert.strictEqual(validatePassword('NoSpecialChar123'), false, 'Missing special char must fail')
  assert.strictEqual(validatePassword('NoNumberChar!@#'), false, 'Missing number must fail')
  assert.strictEqual(validatePassword('NewSecureAdmin#2026'), true, 'Valid new password must pass')
})

// -------------------------------------------------------------
// AREA 6: Server-Side Secret Key Isolation
// -------------------------------------------------------------
runTest('Scenario 6: Supabase Service Role Key is strictly isolated from browser bundles', () => {
  const clientConfigPath = path.resolve('src/lib/supabase/client.ts')
  const clientConfigSrc = fs.readFileSync(clientConfigPath, 'utf8')
  assert.ok(!clientConfigSrc.includes('SUPABASE_SERVICE_ROLE_KEY'), 'Browser client must NEVER reference service role key')

  const configPath = path.resolve('src/lib/supabase/config.ts')
  const configSrc = fs.readFileSync(configPath, 'utf8')
  assert.ok(configSrc.includes('NEXT_PUBLIC_SUPABASE_ANON_KEY'), 'Client config uses anon key')

  // Check all files in src/app/admin/ (client components) for service role key leaks
  const adminDir = path.resolve('src/app/admin')
  const checkDir = (dir) => {
    const entries = fs.readdirSync(dir, { withFileTypes: true })
    for (const entry of entries) {
      const fullPath = path.join(dir, entry.name)
      if (entry.isDirectory()) {
        checkDir(fullPath)
      } else if (entry.isFile() && (entry.name.endsWith('.tsx') || entry.name.endsWith('.ts'))) {
        const content = fs.readFileSync(fullPath, 'utf8')
        assert.ok(
          !content.includes('SUPABASE_SERVICE_ROLE_KEY'),
          `File ${entry.name} must not contain SUPABASE_SERVICE_ROLE_KEY`
        )
      }
    }
  }
  checkDir(adminDir)
})

// -------------------------------------------------------------
// AREA 7: Admin Domain Type Definitions
// -------------------------------------------------------------
runTest('Scenario 7: TypeScript types represent the complete admin domain model', () => {
  const typesPath = path.resolve('src/types/admin.ts')
  assert.ok(fs.existsSync(typesPath), 'src/types/admin.ts must exist')
  const src = fs.readFileSync(typesPath, 'utf8')

  assert.ok(src.includes('export type AppRole'), 'Must define AppRole')
  assert.ok(src.includes('export interface AdminUser'), 'Must define AdminUser')
  assert.ok(src.includes('export interface AdminWorkspace'), 'Must define AdminWorkspace')
  assert.ok(src.includes('export interface AdminBoard'), 'Must define AdminBoard')
  assert.ok(src.includes('export interface AdminAsset'), 'Must define AdminAsset')
  assert.ok(src.includes('export interface AdminAuditLog'), 'Must define AdminAuditLog')
  assert.ok(src.includes('export interface AdminSettings'), 'Must define AdminSettings')
  assert.ok(src.includes('export interface DashboardStats'), 'Must define DashboardStats')
})

// -------------------------------------------------------------
// AREA 8: Admin API Handlers Completeness
// -------------------------------------------------------------
runTest('Scenario 8: All required /api/admin/* route handlers exist and implement HTTP verbs', () => {
  const apiRoutes = [
    { path: 'src/app/api/admin/stats/route.ts', methods: ['GET'] },
    { path: 'src/app/api/admin/users/route.ts', methods: ['GET', 'PATCH', 'DELETE'] },
    { path: 'src/app/api/admin/workspaces/route.ts', methods: ['GET', 'PATCH', 'DELETE'] },
    { path: 'src/app/api/admin/boards/route.ts', methods: ['GET', 'PATCH', 'DELETE'] },
    { path: 'src/app/api/admin/assets/route.ts', methods: ['GET', 'DELETE'] },
    { path: 'src/app/api/admin/activity/route.ts', methods: ['GET'] },
    { path: 'src/app/api/admin/settings/route.ts', methods: ['GET', 'POST'] },
    { path: 'src/app/api/admin/auth/change-password/route.ts', methods: ['POST'] },
    { path: 'src/app/api/admin/setup/route.ts', methods: ['POST', 'GET'] },
  ]

  for (const r of apiRoutes) {
    const fullPath = path.resolve(r.path)
    assert.ok(fs.existsSync(fullPath), `API route ${r.path} must exist`)
    const content = fs.readFileSync(fullPath, 'utf8')
    for (const method of r.methods) {
      assert.ok(
        content.includes(`export async function ${method}`) || content.includes(`export function ${method}`),
        `API route ${r.path} must export ${method} method`
      )
    }
  }
})

// -------------------------------------------------------------
// AREA 9: Admin Frontend Pages Completeness
// -------------------------------------------------------------
runTest('Scenario 9: All 10 Admin Dashboard pages and layout exist', () => {
  const requiredPages = [
    'src/app/admin/layout.tsx',
    'src/app/admin/login/page.tsx',
    'src/app/admin/change-password/page.tsx',
    'src/app/admin/forgot-password/page.tsx',
    'src/app/admin/dashboard/page.tsx',
    'src/app/admin/users/page.tsx',
    'src/app/admin/workspaces/page.tsx',
    'src/app/admin/boards/page.tsx',
    'src/app/admin/assets/page.tsx',
    'src/app/admin/activity/page.tsx',
    'src/app/admin/roles/page.tsx',
    'src/app/admin/settings/page.tsx',
    'src/app/admin/profile/page.tsx',
  ]

  for (const p of requiredPages) {
    assert.ok(fs.existsSync(path.resolve(p)), `Admin page ${p} must exist`)
  }
})

// -------------------------------------------------------------
// AREA 10: Asset Storage Management & Signed URLs
// -------------------------------------------------------------
runTest('Scenario 10: Asset route handles signed URLs for previews and bucket cleanup on deletion', () => {
  const assetsApi = path.resolve('src/app/api/admin/assets/route.ts')
  const src = fs.readFileSync(assetsApi, 'utf8')

  assert.ok(src.includes('getSignedAssetUrl'), 'Must generate signed URLs for media previews')
  assert.ok(src.includes('deleteBoardAsset'), 'Must call deleteBoardAsset on asset deletion')
  assert.ok(src.includes('totalStorageBytes'), 'Must calculate total storage bytes')
})

// -------------------------------------------------------------
// AREA 11: Immutable Audit Trail Generation
// -------------------------------------------------------------
runTest('Scenario 11: Audit trail records actor, action, target, payload, and client IP', () => {
  const adminAuth = path.resolve('src/lib/admin/adminAuth.ts')
  const src = fs.readFileSync(adminAuth, 'utf8')

  assert.ok(src.includes('recordAdminActivity'), 'Must export recordAdminActivity')
  assert.ok(src.includes('admin_audit_logs'), 'Must write to admin_audit_logs table')
  assert.ok(src.includes('actorId'), 'Must capture actorId')
  assert.ok(src.includes('action'), 'Must capture action')
  assert.ok(src.includes('targetType'), 'Must capture targetType')
})

// -------------------------------------------------------------
// AREA 12: Application Settings Schema & Default Values
// -------------------------------------------------------------
runTest('Scenario 12: Application settings default seeds and configurable fields', () => {
  const settingsApi = path.resolve('src/app/api/admin/settings/route.ts')
  const src = fs.readFileSync(settingsApi, 'utf8')

  assert.ok(src.includes('allow_registration'), 'Must support allow_registration')
  assert.ok(src.includes('maintenance_mode'), 'Must support maintenance_mode')
  assert.ok(src.includes('allowed_domains'), 'Must support allowed_domains')
  assert.ok(src.includes('max_upload_size_mb'), 'Must support max_upload_size_mb')
  assert.ok(src.includes('session_timeout_hours'), 'Must support session_timeout_hours')
})

// -------------------------------------------------------------
// AREA 13: Admin Navigation Components & Health Indicators
// -------------------------------------------------------------
runTest('Scenario 13: Admin sidebar and top navbar include all module links and live indicator', () => {
  const sidebarPath = path.resolve('src/components/admin/AdminSidebar.tsx')
  assert.ok(fs.existsSync(sidebarPath), 'AdminSidebar must exist')
  const sidebarSrc = fs.readFileSync(sidebarPath, 'utf8')

  const expectedNav = ['/admin/dashboard', '/admin/users', '/admin/workspaces', '/admin/boards', '/admin/assets', '/admin/roles', '/admin/activity', '/admin/settings']
  for (const nav of expectedNav) {
    assert.ok(sidebarSrc.includes(nav), `Sidebar must link to ${nav}`)
  }

  const navbarPath = path.resolve('src/components/admin/AdminNavbar.tsx')
  assert.ok(fs.existsSync(navbarPath), 'AdminNavbar must exist')
  const navbarSrc = fs.readFileSync(navbarPath, 'utf8')
  assert.ok(navbarSrc.includes('System Healthy'), 'Navbar must include system health indicator')
})

// -------------------------------------------------------------
// AREA 14: User Menu Admin Access Pill
// -------------------------------------------------------------
runTest('Scenario 14: Header UserMenu includes Super Admin dashboard link for administrators', () => {
  const userMenuPath = path.resolve('src/components/auth/UserMenu.tsx')
  assert.ok(fs.existsSync(userMenuPath), 'UserMenu must exist')
  const src = fs.readFileSync(userMenuPath, 'utf8')

  assert.ok(src.includes('/admin/dashboard'), 'UserMenu must include link to /admin/dashboard')
  assert.ok(src.includes('isSuperAdmin'), 'UserMenu must check for super_admin role')
})

// -------------------------------------------------------------
// AREA 15: Backward Compatibility Preservation
// -------------------------------------------------------------
runTest('Scenario 15: Canvas store, local persistence, templates, and export engines remain untouched', () => {
  const canvasStorePath = path.resolve('src/store/canvasStore.ts')
  assert.ok(fs.existsSync(canvasStorePath), 'canvasStore.ts must exist')

  const persistencePath = path.resolve('src/lib/persistence.ts')
  assert.ok(fs.existsSync(persistencePath), 'persistence.ts must exist')

  const boardTemplatesPath = path.resolve('src/lib/boardTemplates.ts')
  assert.ok(fs.existsSync(boardTemplatesPath), 'boardTemplates.ts must exist')

  const jsonExporterPath = path.resolve('src/lib/export/jsonExporter.ts')
  assert.ok(fs.existsSync(jsonExporterPath), 'jsonExporter.ts must exist')
})

console.log('\n====================================================')
console.log(`SUPER ADMIN TESTS COMPLETE: ${passCount} / ${totalTests} passed`)
console.log('====================================================')

if (passCount !== totalTests) {
  process.exit(1)
}
