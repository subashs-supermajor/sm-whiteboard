/**
 * Super Admin & Administration Domain Types
 * Super Major Milanote Clone
 */

export type AppRole = 'user' | 'super_admin'

export interface AdminUser {
  id: string
  email: string
  displayName: string | null
  avatarUrl: string | null
  appRole: AppRole
  isSuspended: boolean
  mustChangePassword: boolean
  suspendedAt: string | null
  suspensionReason: string | null
  createdAt: string
  lastSignInAt: string | null
  workspacesCount: number
  boardsCount: number
}

export interface AdminWorkspace {
  id: string
  name: string
  slug: string
  ownerId: string
  ownerEmail?: string
  ownerName?: string
  memberCount: number
  boardCount: number
  createdAt: string
  updatedAt: string
}

export interface AdminBoard {
  id: string
  workspaceId: string
  workspaceName?: string
  ownerId: string
  ownerEmail?: string
  parentId: string | null
  title: string
  slug: string
  templateId: string
  elementCount: number
  collaboratorCount: number
  isArchived?: boolean
  createdAt: string
  updatedAt: string
}

export interface AdminAsset {
  id: string
  boardId: string
  boardTitle?: string
  workspaceId?: string | null
  workspaceName?: string
  workspaceOwnerId?: string | null
  workspaceOwnerName?: string
  workspaceOwnerEmail?: string
  storagePath: string
  fileName: string
  fileSize: number
  mimeType: string
  uploadedBy: string
  uploaderName?: string
  uploaderEmail?: string
  signedUrl?: string | null
  createdAt: string
}

export interface AdminAuditLog {
  id: string
  actorId: string | null
  actorEmail: string | null
  action: string
  targetType: string
  targetId: string | null
  details: Record<string, any>
  ipAddress: string | null
  createdAt: string
  /** 'admin': admin actions (admin_audit_logs); 'user': what users do in the app */
  source?: 'admin' | 'user'
  /** Name of the board or item acted on, when known */
  targetTitle?: string | null
}

export interface AdminSettings {
  allow_registration: boolean
  maintenance_mode: boolean
  allowed_domains: string[]
  max_upload_size_mb: number
  session_timeout_hours: number
}

export interface DashboardStats {
  totalUsers: number
  activeUsers: number
  suspendedUsers: number
  totalWorkspaces: number
  totalBoards: number
  totalAssets: number
  totalStorageBytes: number
  recentUsers: AdminUser[]
  recentActivity: AdminAuditLog[]
}
