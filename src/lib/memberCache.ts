/** Last loaded members of the open workspace; no imports, so templates can read it safely */
export interface WorkspaceMember {
  userId: string
  name: string
  avatarUrl: string | null
  role: string
  isOwner: boolean
}

export const memberCache: { workspaceId: string | null; members: WorkspaceMember[] } = {
  workspaceId: null,
  members: [],
}
