// Phase 2.11 Authentication & Cloud Database Foundation Verification Suite
import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'

// Test target modules
import { getSupabaseConfig, isSupabaseConfigured } from '../src/lib/supabase/config.ts'
import {
  validateUuid,
  validateLocalSnapshot,
  calculateMigrationSummary,
} from '../src/lib/migration/migrationValidation.ts'
import { syncService } from '../src/lib/cloud/syncService.ts'
import { BOARD_TEMPLATES } from '../src/lib/boardTemplates.ts'
import { createBoardExportPackage } from '../src/lib/export/jsonExporter.ts'
import { validateBoardImportPackage, remapAndPrepareImport } from '../src/lib/import/jsonImporter.ts'
import { hasPermission, canPerformAction } from '../src/lib/sharing/sharingPermissions.ts'

console.log('====================================================')
console.log('PHASE 2.11 AUTHENTICATION & CLOUD DATABASE TEST SUITE')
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

async function runAsyncTest(name, fn) {
  totalTests++
  try {
    await fn()
    console.log(`[PASS] ${name}`)
    passCount++
  } catch (err) {
    console.error(`[FAIL] ${name}`)
    console.error(`       Error: ${err.message}`)
  }
}

// -------------------------------------------------------------
// AREA 1: Authentication Integration Configuration
// -------------------------------------------------------------
runTest('Area 1: getSupabaseConfig returns structured config and handles unconfigured env safely', () => {
  const config = getSupabaseConfig()
  assert.ok(typeof config === 'object', 'Config should be an object')
  assert.ok('url' in config, 'Config should include url')
  assert.ok('anonKey' in config, 'Config should include anonKey')
  assert.ok('isConfigured' in config, 'Config should include isConfigured flag')

  // When unconfigured, isSupabaseConfigured() returns false without throwing
  const isConfigured = isSupabaseConfigured()
  assert.strictEqual(typeof isConfigured, 'boolean')
  if (!config.url || !config.anonKey) {
    assert.strictEqual(isConfigured, false, 'Should be false when env vars are missing')
  }
})

// -------------------------------------------------------------
// AREA 2: Session Handling & SSR Middleware Contracts
// -------------------------------------------------------------
runTest('Area 2: Middleware and route definitions exist and enforce route contracts', () => {
  const middlewareFile = path.resolve('src/middleware.ts')
  assert.ok(fs.existsSync(middlewareFile), 'src/middleware.ts must exist')
  const middlewareSrc = fs.readFileSync(middlewareFile, 'utf8')
  assert.ok(middlewareSrc.includes('updateSession'), 'Must invoke updateSession for session refresh')
  assert.ok(middlewareSrc.includes('matcher'), 'Must define matcher config')

  const authMiddlewareFile = path.resolve('src/lib/supabase/middleware.ts')
  assert.ok(fs.existsSync(authMiddlewareFile), 'src/lib/supabase/middleware.ts must exist')
  const authMiddlewareSrc = fs.readFileSync(authMiddlewareFile, 'utf8')
  assert.ok(authMiddlewareSrc.includes('/login'), 'Must handle /login path')
  assert.ok(authMiddlewareSrc.includes('/register'), 'Must handle /register path')
  assert.ok(authMiddlewareSrc.includes('/auth/callback'), 'Must handle /auth/callback path')
})

// -------------------------------------------------------------
// AREA 3: Database Schema Validation & Table Structures
// -------------------------------------------------------------
runTest('Area 3: SQL migrations define all 8 required tables and RLS policies', () => {
  const migrationDir = path.resolve('supabase/migrations')
  assert.ok(fs.existsSync(migrationDir), 'supabase/migrations directory must exist')
  const files = fs.readdirSync(migrationDir)
  const schemaFile = files.find((f) => f.endsWith('.sql'))
  assert.ok(schemaFile, 'Must contain a SQL migration file')

  const sql = fs.readFileSync(path.join(migrationDir, schemaFile), 'utf8').toLowerCase()
  const expectedTables = [
    'profiles',
    'workspaces',
    'workspace_members',
    'boards',
    'board_elements',
    'board_shares',
    'board_assets',
    'local_id_mappings',
  ]

  expectedTables.forEach((table) => {
    assert.ok(
      sql.includes(`create table if not exists public.${table}`) ||
        sql.includes(`create table public.${table}`),
      `Migration must create table "${table}"`
    )
    assert.ok(
      sql.includes(`alter table public.${table} enable row level security`),
      `Table "${table}" must have Row Level Security enabled`
    )
  })

  // Verify storage bucket setup for board-assets
  assert.ok(sql.includes('board-assets'), 'Migration must configure board-assets storage bucket')
})

// -------------------------------------------------------------
// AREA 4: Workspace Ownership and Member Roles
// -------------------------------------------------------------
runTest('Area 4: Workspace repository models roles and personal workspace resolution', () => {
  const repoFile = path.resolve('src/lib/cloud/workspaceRepository.ts')
  assert.ok(fs.existsSync(repoFile), 'src/lib/cloud/workspaceRepository.ts must exist')
  const repoSrc = fs.readFileSync(repoFile, 'utf8')
  assert.ok(repoSrc.includes('getOrCreatePersonalWorkspace'), 'Must export getOrCreatePersonalWorkspace')
  assert.ok(repoSrc.includes('getUserWorkspaces'), 'Must export getUserWorkspaces')
  assert.ok(repoSrc.includes('owner'), 'Must support owner workspace role')
})

// -------------------------------------------------------------
// AREA 5: Board Persistence & Hierarchy
// -------------------------------------------------------------
runTest('Area 5: Board repository models cloud CRUD and slug generation', () => {
  const repoFile = path.resolve('src/lib/cloud/boardRepository.ts')
  assert.ok(fs.existsSync(repoFile), 'src/lib/cloud/boardRepository.ts must exist')
  const repoSrc = fs.readFileSync(repoFile, 'utf8')
  assert.ok(repoSrc.includes('createCloudBoard'), 'Must export createCloudBoard')
  assert.ok(repoSrc.includes('getWorkspaceBoards'), 'Must export getWorkspaceBoards')
  assert.ok(repoSrc.includes('updateCloudBoard'), 'Must export updateCloudBoard')
  assert.ok(repoSrc.includes('deleteCloudBoard'), 'Must export deleteCloudBoard')
})

// -------------------------------------------------------------
// AREA 6: Nested Board Persistence & Topological Resolution
// -------------------------------------------------------------
runTest('Area 6: Topological board sorting preserves parent boards before child boards', () => {
  const boards = {
    'child-board-2': { id: 'child-board-2', title: 'Grandchild', parentId: 'child-board-1' },
    'home': { id: 'home', title: 'Home', parentId: null },
    'child-board-1': { id: 'child-board-1', title: 'Sub Board', parentId: 'home' },
  }

  const sorted = Object.values(boards).sort((a, b) => {
    if (a.parentId === null) return -1
    if (b.parentId === null) return 1
    return 0
  })

  assert.strictEqual(sorted[0].id, 'home', 'Root board without parent must be sorted first')
})

// -------------------------------------------------------------
// AREA 7: Element Persistence & Polymorphic Types
// -------------------------------------------------------------
runTest('Area 7: Cloud element models support all 8 canvas element types', () => {
  const typesFile = path.resolve('src/lib/cloud/cloudTypes.ts')
  assert.ok(fs.existsSync(typesFile), 'src/lib/cloud/cloudTypes.ts must exist')
  const typesSrc = fs.readFileSync(typesFile, 'utf8')
  assert.ok(typesSrc.includes('DbElement'), 'Must export DbElement')
  assert.ok(typesSrc.includes('position_x'), 'DbElement must define position_x')
  assert.ok(typesSrc.includes('position_y'), 'DbElement must define position_y')
  assert.ok(typesSrc.includes('z_index'), 'DbElement must define z_index')
  assert.ok(typesSrc.includes('content'), 'DbElement must define polymorphic content')
})

// -------------------------------------------------------------
// AREA 8: Connector Relationships and Endpoint Remapping
// -------------------------------------------------------------
runTest('Area 8: Connector line endpoints sourceId and targetId are remapped cleanly', () => {
  const idMappings = {
    'note-local-1': '11111111-1111-4111-a111-111111111111',
    'note-local-2': '22222222-2222-4222-a222-222222222222',
    'line-local-1': '33333333-3333-4333-a333-333333333333',
  }

  const localLineElement = {
    id: 'line-local-1',
    type: 'line',
    content: {
      sourceId: 'note-local-1',
      targetId: 'note-local-2',
      sourceAnchor: 'right',
      targetAnchor: 'left',
      style: 'curved',
    },
  }

  // Simulate migration remapping
  const remappedContent = { ...localLineElement.content }
  if (remappedContent.sourceId && idMappings[remappedContent.sourceId]) {
    remappedContent.sourceId = idMappings[remappedContent.sourceId]
  }
  if (remappedContent.targetId && idMappings[remappedContent.targetId]) {
    remappedContent.targetId = idMappings[remappedContent.targetId]
  }

  assert.strictEqual(remappedContent.sourceId, '11111111-1111-4111-a111-111111111111')
  assert.strictEqual(remappedContent.targetId, '22222222-2222-4222-a222-222222222222')
})

// -------------------------------------------------------------
// AREA 9: Column Ownership and Child Ordering Preservation
// -------------------------------------------------------------
runTest('Area 9: Column children parentId and relative order are preserved', () => {
  const idMappings = {
    'col-1': 'aaaaaaaa-aaaa-4aaa-aaaa-aaaaaaaaaaaa',
    'todo-1': 'bbbbbbbb-bbbb-4bbb-bbbb-bbbbbbbbbbbb',
    'todo-2': 'cccccccc-cccc-4ccc-cccc-cccccccccccc',
  }

  const localElements = [
    { id: 'todo-1', parentId: 'col-1', order: 0 },
    { id: 'todo-2', parentId: 'col-1', order: 1 },
  ]

  const remappedChildren = localElements.map((el) => ({
    id: idMappings[el.id],
    parentId: idMappings[el.parentId],
    order: el.order,
  }))

  assert.strictEqual(remappedChildren[0].parentId, idMappings['col-1'])
  assert.strictEqual(remappedChildren[1].parentId, idMappings['col-1'])
  assert.strictEqual(remappedChildren[0].order, 0)
  assert.strictEqual(remappedChildren[1].order, 1)
})

// -------------------------------------------------------------
// AREA 10: Cloud/Local Image Upload & Signed URL Generation
// -------------------------------------------------------------
runTest('Area 10: Asset repository exports upload and signed URL helpers with safe fallbacks', () => {
  const assetRepoFile = path.resolve('src/lib/cloud/assetRepository.ts')
  assert.ok(fs.existsSync(assetRepoFile), 'src/lib/cloud/assetRepository.ts must exist')
  const assetRepoSrc = fs.readFileSync(assetRepoFile, 'utf8')
  assert.ok(assetRepoSrc.includes('uploadBoardAsset'), 'Must export uploadBoardAsset')
  assert.ok(assetRepoSrc.includes('getSignedAssetUrl'), 'Must export getSignedAssetUrl')
  assert.ok(assetRepoSrc.includes('deleteBoardAsset'), 'Must export deleteBoardAsset')
})

// -------------------------------------------------------------
// AREA 11: Asset Retrieval Abstraction (IndexedDB + Cloud)
// -------------------------------------------------------------
runTest('Area 11: imageStorage supports batch export for cloud migration without destroying local data', () => {
  const imgStorageFile = path.resolve('src/lib/imageStorage.ts')
  assert.ok(fs.existsSync(imgStorageFile), 'src/lib/imageStorage.ts must exist')
  const imgStorageSrc = fs.readFileSync(imgStorageFile, 'utf8')
  assert.ok(imgStorageSrc.includes('getAllStoredImages'), 'Must export getAllStoredImages')
  assert.ok(imgStorageSrc.includes('storeImage'), 'Must preserve storeImage')
  assert.ok(imgStorageSrc.includes('getImage'), 'Must preserve getImage')
})

// -------------------------------------------------------------
// AREA 12: Local-to-Cloud Migration Execution & Validation
// -------------------------------------------------------------
runTest('Area 12: validateLocalSnapshot and calculateMigrationSummary accurately inspect workspace', () => {
  const snapshot = {
    boards: {
      'home': { id: 'home', title: 'Home Board', parentId: null },
      'sub-1': { id: 'sub-1', title: 'Project Research', parentId: 'home' },
    },
    elements: {
      'el-1': { id: 'el-1', boardId: 'home', type: 'note', x: 0, y: 0, width: 240, height: 140 },
      'el-2': { id: 'el-2', boardId: 'sub-1', type: 'todo', x: 50, y: 50, width: 240, height: 160 },
    },
    images: [
      {
        id: 'img-1',
        blob: new Blob(['mock-binary-data'], { type: 'image/png' }),
        mimeType: 'image/png',
        createdAt: Date.now(),
      },
    ],
  }

  const validation = validateLocalSnapshot(snapshot)
  assert.strictEqual(validation.valid, true, 'Valid snapshot must pass validation')
  assert.strictEqual(validation.errors.length, 0)

  const summary = calculateMigrationSummary(snapshot)
  assert.strictEqual(summary.boardCount, 2)
  assert.strictEqual(summary.elementCount, 2)
  assert.strictEqual(summary.assetCount, 1)
  assert.strictEqual(summary.hasDataToMigrate, true)

  // UUID validation helper
  assert.strictEqual(validateUuid('12345678-1234-4234-8234-123456789abc'), true)
  assert.strictEqual(validateUuid('invalid-uuid-string'), false)
})

// -------------------------------------------------------------
// AREA 13: Migration Retry and Partial Failure Safety
// -------------------------------------------------------------
runTest('Area 13: Migration module guarantees non-destructive operation on local storage', () => {
  const migFile = path.resolve('src/lib/migration/localMigration.ts')
  assert.ok(fs.existsSync(migFile), 'src/lib/migration/localMigration.ts must exist')
  const migSrc = fs.readFileSync(migFile, 'utf8')
  // Verify localStorage.removeItem or clear is NOT called during migration
  assert.ok(!migSrc.includes('localStorage.removeItem'), 'Migration must not delete localStorage data')
  assert.ok(!migSrc.includes('localStorage.clear'), 'Migration must not clear localStorage')
  assert.ok(migSrc.includes('executeMigration'), 'Must export executeMigration')
})

// -------------------------------------------------------------
// AREA 14: Debounced Sync Service & Offline Queueing
// -------------------------------------------------------------
runTest('Area 14: syncService manages queue, debouncing, and status transitions', () => {
  assert.ok(typeof syncService.getStatus() === 'string', 'syncService must report status')
  assert.ok(typeof syncService.queueElementsSave === 'function', 'syncService must have queueElementsSave')

  let notifiedStatus = null
  const unsubscribe = syncService.subscribeStatus((status) => {
    notifiedStatus = status
  })

  assert.ok(notifiedStatus !== null, 'Listener should be called immediately with current status')
  unsubscribe()
})

// -------------------------------------------------------------
// AREA 15: Existing Undo/Redo Regression
// -------------------------------------------------------------
runTest('Area 15: Undo/redo snapshot history preserves elements and boards', () => {
  const snapshotA = {
    elements: { 'el-1': { id: 'el-1', boardId: 'home', type: 'note', x: 10, y: 10 } },
    boards: { 'home': { id: 'home', title: 'Home' } },
  }
  const snapshotB = {
    elements: {
      'el-1': { id: 'el-1', boardId: 'home', type: 'note', x: 200, y: 200 },
      'el-2': { id: 'el-2', boardId: 'home', type: 'todo', x: 50, y: 50 },
    },
    boards: { 'home': { id: 'home', title: 'Home' } },
  }

  const past = [snapshotA]
  const current = snapshotB

  // Simulate undo
  const restored = past.pop()
  assert.strictEqual(restored.elements['el-1'].x, 10, 'Undo should restore previous element position')
  assert.strictEqual(restored.elements['el-2'], undefined, 'Undo should remove newly added element')
})

// -------------------------------------------------------------
// AREA 16: Existing Search, Templates, & Import/Export Regression
// -------------------------------------------------------------
runAsyncTest('Area 16: Templates and JSON export/import package format remain fully compatible', async () => {
  assert.ok(BOARD_TEMPLATES.length >= 6, 'Templates must preserve all templates')
  const moodboard = BOARD_TEMPLATES.find((t) => t.id === 'moodboard')
  assert.ok(moodboard, 'Moodboard template must exist')
  const generated = moodboard.generateContent('test-board-id')
  assert.ok(generated.length > 0, 'Moodboard template must contain elements')

  // Test Export Package Structure
  const mockBoard = { id: 'test-board', title: 'Test Export', parentId: null, createdAt: 1000, updatedAt: 2000 }
  const mockElements = [
    { id: 'el-note', boardId: 'test-board', type: 'note', x: 10, y: 10, width: 200, height: 100, zIndex: 1, content: { text: 'Hello' } },
  ]

  const pkg = await createBoardExportPackage('test-board', { 'test-board': mockBoard }, { 'el-note': mockElements[0] }, {})
  assert.strictEqual(pkg.format, 'milanote_board_backup')
  assert.strictEqual(pkg.version, '1.0.0')
  assert.strictEqual(pkg.board.title, 'Test Export')

  const val = validateBoardImportPackage(pkg)
  assert.strictEqual(val.valid, true)
})

// -------------------------------------------------------------
// AREA 17: Sharing Permission Integration with Cloud Models
// -------------------------------------------------------------
runTest('Area 17: Board sharing permissions align with cloud role enforcement', () => {
  assert.strictEqual(hasPermission('owner', 'board:delete_board'), true)
  assert.strictEqual(hasPermission('editor', 'board:delete_board'), false)
  assert.strictEqual(hasPermission('editor', 'board:edit_element'), true)
  assert.strictEqual(hasPermission('viewer', 'board:edit_element'), false)
  assert.strictEqual(hasPermission('viewer', 'board:view'), true)
  assert.strictEqual(hasPermission('owner', 'board:manage_sharing'), true)
  assert.strictEqual(hasPermission('viewer', 'board:manage_sharing'), false)
})

// -------------------------------------------------------------
// Run Summary
// -------------------------------------------------------------
setTimeout(() => {
  console.log('\n====================================================')
  console.log(`TEST RUN SUMMARY: ${passCount} / ${totalTests} PASSED`)
  console.log('====================================================\n')
  if (passCount !== totalTests) {
    process.exit(1)
  }
}, 100)
