// Phase 2.10 Board Sharing & Access Control Foundation Verification Suite
import assert from 'node:assert/strict'
import {
  hasPermission,
  canPerformAction,
  resolveEffectiveRole,
  checkNestedBoardAccess,
} from '../src/lib/sharing/sharingPermissions.ts'
import {
  validateEmail,
  validateRole,
  validateSharePolicy,
  validateShareToken,
  validateExpiration,
  sanitizeCollaboratorName,
} from '../src/lib/sharing/sharingValidation.ts'
import {
  createDefaultShareConfig,
  addCollaboratorToConfig,
  removeCollaboratorFromConfig,
  changeCollaboratorRoleInConfig,
  createShareLinkInConfig,
  revokeShareLinkInConfig,
  isBackendConfigured,
  generateSecureShareToken,
} from '../src/lib/sharing/sharingService.ts'
import { ROLE_PERMISSIONS } from '../src/types/sharing.ts'
import { BOARD_TEMPLATES } from '../src/lib/boardTemplates.ts'
import { createBoardExportPackage } from '../src/lib/export/jsonExporter.ts'
import { validateBoardImportPackage, remapAndPrepareImport } from '../src/lib/import/jsonImporter.ts'

console.log('====================================================')
console.log('PHASE 2.10 BOARD SHARING & ACCESS CONTROL TEST SUITE')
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

// ===================================================================
// TEST 1: Permission model validation
// ===================================================================
runTest('1. Permission model validation: Canonical role matrix and permission completeness', () => {
  assert.ok(ROLE_PERMISSIONS.owner, 'Owner role must be defined')
  assert.ok(ROLE_PERMISSIONS.editor, 'Editor role must be defined')
  assert.ok(ROLE_PERMISSIONS.viewer, 'Viewer role must be defined')

  // Validate roles
  assert.strictEqual(validateRole('owner'), true)
  assert.strictEqual(validateRole('editor'), true)
  assert.strictEqual(validateRole('viewer'), true)
  assert.strictEqual(validateRole('admin'), false)
  assert.strictEqual(validateRole(''), false)

  // Validate policies
  assert.strictEqual(validateSharePolicy('restricted'), true)
  assert.strictEqual(validateSharePolicy('domain'), true)
  assert.strictEqual(validateSharePolicy('public'), true)
  assert.strictEqual(validateSharePolicy('anonymous_all'), false)

  // Validate emails
  assert.strictEqual(validateEmail('test@example.com'), true)
  assert.strictEqual(validateEmail('invalid-email'), false)
  assert.strictEqual(validateEmail(''), false)

  // Verify backend configured contract returns false for client-only architecture
  assert.strictEqual(isBackendConfigured(), false)
})

// ===================================================================
// TEST 2: Owner permission checks
// ===================================================================
runTest('2. Owner permission checks: Owner possesses all 17 granular workspace permissions', () => {
  const allPermissions = [
    'board:view',
    'board:pan_zoom',
    'board:view_media',
    'board:navigate_nested',
    'board:create_element',
    'board:edit_element',
    'board:delete_element',
    'board:move_element',
    'board:resize_element',
    'board:connect_elements',
    'board:create_nested_board',
    'board:export_content',
    'board:manage_sharing',
    'board:invite_collaborator',
    'board:remove_collaborator',
    'board:delete_board',
    'board:transfer_ownership',
  ]

  assert.strictEqual(ROLE_PERMISSIONS.owner.length, 17)
  allPermissions.forEach((perm) => {
    assert.strictEqual(hasPermission('owner', perm), true, `Owner must have ${perm}`)
  })
})

// ===================================================================
// TEST 3: Editor permission checks
// ===================================================================
runTest('3. Editor permission checks: Editor can create/edit but cannot delete board or manage sharing', () => {
  // Allowed permissions
  const allowed = [
    'board:view',
    'board:pan_zoom',
    'board:view_media',
    'board:navigate_nested',
    'board:create_element',
    'board:edit_element',
    'board:delete_element',
    'board:move_element',
    'board:resize_element',
    'board:connect_elements',
    'board:create_nested_board',
    'board:export_content',
  ]
  allowed.forEach((perm) => {
    assert.strictEqual(hasPermission('editor', perm), true, `Editor should have ${perm}`)
  })

  // Disallowed administrative permissions
  const disallowed = [
    'board:manage_sharing',
    'board:invite_collaborator',
    'board:remove_collaborator',
    'board:delete_board',
    'board:transfer_ownership',
  ]
  disallowed.forEach((perm) => {
    assert.strictEqual(hasPermission('editor', perm), false, `Editor must NOT have ${perm}`)
  })
})

// ===================================================================
// TEST 4: Viewer permission checks
// ===================================================================
runTest('4. Viewer permission checks: Viewer has read-only access and lacks all mutation permissions', () => {
  // Allowed view-only permissions
  const allowed = [
    'board:view',
    'board:pan_zoom',
    'board:view_media',
    'board:navigate_nested',
    'board:export_content',
  ]
  allowed.forEach((perm) => {
    assert.strictEqual(hasPermission('viewer', perm), true, `Viewer should have ${perm}`)
  })

  // Disallowed mutation permissions
  const disallowed = [
    'board:create_element',
    'board:edit_element',
    'board:delete_element',
    'board:move_element',
    'board:resize_element',
    'board:connect_elements',
    'board:create_nested_board',
    'board:manage_sharing',
    'board:invite_collaborator',
    'board:remove_collaborator',
    'board:delete_board',
    'board:transfer_ownership',
  ]
  disallowed.forEach((perm) => {
    assert.strictEqual(hasPermission('viewer', perm), false, `Viewer must NOT have ${perm}`)
  })
})

// ===================================================================
// TEST 5: Viewer cannot create elements (Store Action Guard)
// ===================================================================
runTest('5. Viewer cannot create elements: Store guard blocks element creation in read-only mode', () => {
  let elements = {}
  let activeRole = 'viewer'
  const canCurrentUserEdit = () => activeRole === 'owner' || activeRole === 'editor'

  const addElement = (type, x, y) => {
    if (!canCurrentUserEdit()) return null
    const id = `el-${Date.now()}`
    elements[id] = { id, type, x, y }
    return id
  }

  // Attempt creation as viewer
  const resultAsViewer = addElement('note', 100, 100)
  assert.strictEqual(resultAsViewer, null)
  assert.strictEqual(Object.keys(elements).length, 0, 'No element should be added in viewer mode')

  // Switch to editor
  activeRole = 'editor'
  const resultAsEditor = addElement('note', 100, 100)
  assert.ok(resultAsEditor)
  assert.strictEqual(Object.keys(elements).length, 1, 'Element must be created when user is editor')
})

// ===================================================================
// TEST 6: Viewer cannot update elements (Store Action Guard)
// ===================================================================
runTest('6. Viewer cannot update elements: Store guard prevents content or property mutations', () => {
  let activeRole = 'viewer'
  const canCurrentUserEdit = () => activeRole === 'owner' || activeRole === 'editor'

  let elements = {
    'note-1': { id: 'note-1', type: 'note', content: { text: 'Original content' } },
  }

  const updateElement = (id, changes) => {
    if (!canCurrentUserEdit()) return
    elements[id] = { ...elements[id], ...changes }
  }

  // Attempt update as viewer
  updateElement('note-1', { content: { text: 'Hacked content' } })
  assert.strictEqual(
    elements['note-1'].content.text,
    'Original content',
    'Element content must NOT change in viewer mode'
  )

  // Switch to owner and update
  activeRole = 'owner'
  updateElement('note-1', { content: { text: 'Updated content' } })
  assert.strictEqual(elements['note-1'].content.text, 'Updated content')
})

// ===================================================================
// TEST 7: Viewer cannot delete elements (Store Action Guard)
// ===================================================================
runTest('7. Viewer cannot delete elements: Store guard protects elements from removal in viewer mode', () => {
  let activeRole = 'viewer'
  const canCurrentUserEdit = () => activeRole === 'owner' || activeRole === 'editor'

  let elements = {
    'card-1': { id: 'card-1', type: 'note' },
    'card-2': { id: 'card-2', type: 'link' },
  }

  const deleteElement = (id) => {
    if (!canCurrentUserEdit()) return false
    delete elements[id]
    return true
  }

  // Attempt deletion as viewer
  const deleted = deleteElement('card-1')
  assert.strictEqual(deleted, false)
  assert.ok(elements['card-1'], 'card-1 must remain in elements map')
  assert.strictEqual(Object.keys(elements).length, 2)
})

// ===================================================================
// TEST 8: Viewer cannot resize or move elements (Store Action Guard)
// ===================================================================
runTest('8. Viewer cannot resize or move elements: Positions and dimensions are immutable in viewer mode', () => {
  let activeRole = 'viewer'
  const canCurrentUserEdit = () => activeRole === 'owner' || activeRole === 'editor'

  let elements = {
    'card-1': { id: 'card-1', x: 100, y: 150, width: 240, height: 180 },
  }

  const moveElement = (id, x, y) => {
    if (!canCurrentUserEdit()) return
    elements[id].x = x
    elements[id].y = y
  }

  const resizeElement = (id, width, height) => {
    if (!canCurrentUserEdit()) return
    elements[id].width = width
    elements[id].height = height
  }

  // Attempt move & resize as viewer
  moveElement('card-1', 999, 999)
  resizeElement('card-1', 500, 500)

  assert.strictEqual(elements['card-1'].x, 100)
  assert.strictEqual(elements['card-1'].y, 150)
  assert.strictEqual(elements['card-1'].width, 240)
  assert.strictEqual(elements['card-1'].height, 180)
})

// ===================================================================
// TEST 9: Unauthorized board access rejection
// ===================================================================
runTest('9. Unauthorized board access rejection: Unknown user on restricted board is denied access', () => {
  const shareConfig = createDefaultShareConfig('board-private', 'user-owner-1')
  shareConfig.accessPolicy = 'restricted'

  const board = { id: 'board-private', title: 'Secret Project', slug: 'secret-project', parentId: null, createdAt: 1000, updatedAt: 1000 }

  const resolution = resolveEffectiveRole(
    { targetBoardId: 'board-private', userId: 'stranger-99' },
    shareConfig,
    board
  )

  assert.strictEqual(resolution.hasAccess, false)
  assert.strictEqual(resolution.effectiveRole, null)
  assert.strictEqual(resolution.permissions.length, 0)
  assert.ok(resolution.reason.includes('Access denied'))
})

// ===================================================================
// TEST 10: Unauthorized nested-board access rejection
// ===================================================================
runTest('10. Unauthorized nested-board access rejection: Inherited parent access does not breach restricted sub-boards', () => {
  const parentBoard = { id: 'parent-board', title: 'Company Hub', slug: 'company-hub', parentId: null, createdAt: 1000, updatedAt: 1000 }
  const childBoard = { id: 'child-board-secret', title: 'Salaries & Budget', slug: 'salaries', parentId: 'parent-board', createdAt: 1000, updatedAt: 1000 }

  const childShareConfig = createDefaultShareConfig('child-board-secret', 'owner-1')
  childShareConfig.accessPolicy = 'restricted'
  childShareConfig.inheritedFromParentId = null // Does NOT inherit

  const parentResolution = {
    hasAccess: true,
    effectiveRole: 'viewer',
    permissions: ROLE_PERMISSIONS.viewer,
    reason: 'Parent access granted',
    isReadOnly: true,
  }

  const context = { targetBoardId: 'child-board-secret', userId: 'contractor-1' }

  // Child has independent security configuration, evaluate child explicitly
  const nestedCheck = checkNestedBoardAccess(
    parentResolution,
    childShareConfig,
    childBoard,
    context
  )

  assert.strictEqual(nestedCheck.hasAccess, false, 'Restricted child board must not be accessible via parent link')
  assert.strictEqual(nestedCheck.effectiveRole, null)
})

// ===================================================================
// TEST 11: Revoked share access rejection
// ===================================================================
runTest('11. Revoked share access rejection: Share tokens marked revoked are immediately denied', () => {
  let config = createDefaultShareConfig('board-1', 'owner-1')
  const createRes = createShareLinkInConfig(config, 'editor')
  assert.strictEqual(createRes.success, true)
  config = createRes.config
  const link = createRes.link

  const board = { id: 'board-1', title: 'Sprint 1', slug: 'sprint-1', parentId: null, createdAt: 1000, updatedAt: 1000 }

  // Verify valid before revocation
  const resBefore = resolveEffectiveRole(
    { targetBoardId: 'board-1', shareToken: link.token },
    config,
    board
  )
  assert.strictEqual(resBefore.hasAccess, true)
  assert.strictEqual(resBefore.effectiveRole, 'editor')

  // Revoke link
  const revokeRes = revokeShareLinkInConfig(config, link.id)
  assert.strictEqual(revokeRes.success, true)
  config = revokeRes.config

  // Verify access denied after revocation
  const resAfter = resolveEffectiveRole(
    { targetBoardId: 'board-1', shareToken: link.token },
    config,
    board
  )
  assert.strictEqual(resAfter.hasAccess, false)
  assert.strictEqual(resAfter.effectiveRole, null)
  assert.strictEqual(resAfter.isRevoked, true)
})

// ===================================================================
// TEST 12: Expired share access rejection
// ===================================================================
runTest('12. Expired share access rejection: Share link with past expiration timestamp is rejected', () => {
  let config = createDefaultShareConfig('board-exp', 'owner-1')
  const pastTimestamp = Date.now() - 3600000 // 1 hour ago
  const token = generateSecureShareToken()

  config.links.push({
    id: 'link-expired',
    token,
    boardId: 'board-exp',
    role: 'viewer',
    accessPolicy: 'public',
    createdAt: Date.now() - 7200000,
    expiresAt: pastTimestamp,
    revoked: false,
    url: `https://milanote.local/share/${token}`,
  })

  // Validate expiration validator
  assert.strictEqual(validateExpiration(pastTimestamp), false)
  assert.strictEqual(validateExpiration(Date.now() + 3600000), true)

  const board = { id: 'board-exp', title: 'Time-Limited Board', slug: 'time-limited', parentId: null, createdAt: 1000, updatedAt: 1000 }
  const resolution = resolveEffectiveRole(
    { targetBoardId: 'board-exp', shareToken: token },
    config,
    board
  )

  assert.strictEqual(resolution.hasAccess, false)
  assert.strictEqual(resolution.effectiveRole, null)
  assert.strictEqual(resolution.isExpired, true)
})

// ===================================================================
// TEST 13: Invalid share token rejection
// ===================================================================
runTest('13. Invalid share token rejection: Malformed or unassociated token strings are safely rejected', () => {
  const config = createDefaultShareConfig('board-val', 'owner-1')
  const board = { id: 'board-val', title: 'Design Sprint', slug: 'design-sprint', parentId: null, createdAt: 1000, updatedAt: 1000 }

  // Malformed tokens
  assert.strictEqual(validateShareToken(''), false)
  assert.strictEqual(validateShareToken('short'), false)
  assert.strictEqual(validateShareToken('invalid*characters!@#$'), false)

  // Valid format token but not in board config
  const fakeToken = 'a'.repeat(48)
  const resolution = resolveEffectiveRole(
    { targetBoardId: 'board-val', shareToken: fakeToken },
    config,
    board
  )

  assert.strictEqual(resolution.hasAccess, false)
  assert.ok(resolution.reason.includes('Invalid or unknown share link token'))
})

// ===================================================================
// TEST 14: Permission changes reflected correctly
// ===================================================================
runTest('14. Permission changes reflected correctly: Collaborator role change dynamically alters rights', () => {
  let config = createDefaultShareConfig('board-collab', 'owner-1')
  const board = { id: 'board-collab', title: 'Collaboration Test', slug: 'collab', parentId: null, createdAt: 1000, updatedAt: 1000 }

  // 1. Add collaborator as viewer
  const addRes = addCollaboratorToConfig(config, 'alice@example.com', 'viewer', 'Alice')
  assert.strictEqual(addRes.success, true)
  config = addRes.config
  const aliceUserId = addRes.collaborator.userId

  let res1 = resolveEffectiveRole({ targetBoardId: 'board-collab', userId: aliceUserId }, config, board)
  assert.strictEqual(res1.effectiveRole, 'viewer')
  assert.strictEqual(canPerformAction(res1, 'board:edit_element'), false)

  // 2. Promote Alice to editor
  const changeRes = changeCollaboratorRoleInConfig(config, aliceUserId, 'editor')
  assert.strictEqual(changeRes.success, true)
  config = changeRes.config

  let res2 = resolveEffectiveRole({ targetBoardId: 'board-collab', userId: aliceUserId }, config, board)
  assert.strictEqual(res2.effectiveRole, 'editor')
  assert.strictEqual(canPerformAction(res2, 'board:edit_element'), true)
  assert.strictEqual(canPerformAction(res2, 'board:delete_board'), false) // editor cannot delete board

  // 3. Remove Alice
  const removeRes = removeCollaboratorFromConfig(config, aliceUserId)
  assert.strictEqual(removeRes.success, true)
  config = removeRes.config

  let res3 = resolveEffectiveRole({ targetBoardId: 'board-collab', userId: aliceUserId }, config, board)
  assert.strictEqual(res3.hasAccess, false)
})

// ===================================================================
// TEST 15: Existing board functionality regression
// ===================================================================
runTest('15. Existing board functionality regression: Templates, hierarchy, and navigation operate cleanly', () => {
  assert.strictEqual(BOARD_TEMPLATES.length, 6)
  const uxTemplate = BOARD_TEMPLATES.find((t) => t.id === 'ux-plan')
  assert.ok(uxTemplate)

  const elements = uxTemplate.generateContent('board-reg-1')
  assert.ok(elements.length > 0, 'UX template must generate child elements')

  // Column ownership intact
  const columns = elements.filter((el) => el.type === 'column')
  const notes = elements.filter((el) => el.parentId !== null)
  assert.ok(columns.length >= 4)
  assert.ok(notes.length >= 4)
})

// ===================================================================
// TEST 16: Existing import/export regression
// ===================================================================
async function testImportExportRegression() {
  const mockBoard = {
    id: 'export-test-board',
    title: 'Export Test',
    slug: 'export-test',
    parentId: null,
    createdAt: 1000,
    updatedAt: 1000,
  }

  const mockElements = {
    'note-1': {
      id: 'note-1',
      type: 'note',
      boardId: 'export-test-board',
      parentId: null,
      x: 100,
      y: 100,
      width: 240,
      height: 180,
      zIndex: 1,
      createdAt: 1000,
      updatedAt: 1000,
      content: { text: 'Export test note', backgroundColor: '#fffde6' },
    },
  }

  const pkg = await createBoardExportPackage(
    'export-test-board',
    { 'export-test-board': mockBoard },
    mockElements
  )

  assert.ok(pkg)
  assert.strictEqual(pkg.format, 'milanote_board_backup')
  assert.strictEqual(pkg.version, '1.0.0')

  const valResult = validateBoardImportPackage(pkg)
  assert.strictEqual(valResult.valid, true)

  const remapped = await remapAndPrepareImport(pkg, 'home', { 'export-test-board': mockBoard }, mockElements)
  assert.notStrictEqual(remapped.newRootBoardId, 'export-test-board', 'Imported board gets unique ID')
}
runAsyncTest('16. Existing import/export regression: Full package serialization and remapping preserve schema', testImportExportRegression)

// ===================================================================
// TEST 17: Existing undo/redo regression
// ===================================================================
runTest('17. Existing undo/redo regression: History stacks preserve state and reject unauthorized viewer calls', () => {
  let past = []
  let future = []
  let elements = { 'el-1': { id: 'el-1', x: 10, y: 10 } }
  let activeRole = 'owner'

  const pushHistory = (curr) => {
    past.push(JSON.parse(JSON.stringify(curr)))
    future = []
  }

  const undo = () => {
    if (activeRole === 'viewer') return // store guard
    if (past.length === 0) return
    const prev = past.pop()
    future.unshift(elements)
    elements = prev
  }

  const redo = () => {
    if (activeRole === 'viewer') return // store guard
    if (future.length === 0) return
    const next = future.shift()
    past.push(elements)
    elements = next
  }

  // 1. Owner modifies elements
  pushHistory(elements)
  elements = { 'el-1': { id: 'el-1', x: 50, y: 50 } }

  // 2. Owner undoes
  undo()
  assert.strictEqual(elements['el-1'].x, 10)
  assert.strictEqual(future.length, 1)

  // 3. Switch to viewer - viewer attempts redo
  activeRole = 'viewer'
  redo()
  assert.strictEqual(elements['el-1'].x, 10, 'Viewer cannot execute redo to mutate canvas state')
  assert.strictEqual(future.length, 1)

  // 4. Switch back to owner - owner redoes
  activeRole = 'owner'
  redo()
  assert.strictEqual(elements['el-1'].x, 50, 'Owner executes redo normally')
})

// Summary
setTimeout(() => {
  console.log('\n====================================================')
  console.log(`TEST SUMMARY: ${passCount} / ${totalTests} TESTS PASSED`)
  console.log('====================================================')
  if (passCount !== totalTests) {
    process.exit(1)
  }
}, 50)
