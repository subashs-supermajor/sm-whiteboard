/** What the Share dialog shows for one board (returned by /api/share/boards/[id]) */
export interface ShareState {
  boardId: string
  readOnly: {
    enabled: boolean
    token: string | null
    allowComments: boolean
    showDownloadLinks: boolean
    welcomeEnabled: boolean
    welcomeMessage: string
    passwordSet: boolean
    embedEnabled: boolean
    views: number
    viewers?: { name: string; email?: string; viewedAt: string }[]
  }
  editorLink: { enabled: boolean; token: string | null }
  notifyOnEdit: boolean
  invites: { email: string; role: 'editor' | 'viewer'; invitedAt: string; accepted: boolean }[]
}

/** Changes the dialog can send (PATCH) */
export interface ShareStatePatch {
  readOnlyEnabled?: boolean
  editorLinkEnabled?: boolean
  allowComments?: boolean
  showDownloadLinks?: boolean
  welcomeEnabled?: boolean
  welcomeMessage?: string
  /** A new password, or null to remove it */
  password?: string | null
  embedEnabled?: boolean
  notifyOnEdit?: boolean
}

export function shareLinkUrl(origin: string, token: string | null, kind: 'view' | 'edit'): string {
  return token ? `${origin}/share/${kind === 'view' ? 'v' : 'e'}/${token}` : ''
}

export function shareEmbedCode(url: string, title: string): string {
  const safe = title.replace(/[<>&"]/g, '')
  return `<iframe src="${url}?embed=1" title="${safe}" width="100%" height="600" style="border:0;border-radius:8px" allowfullscreen></iframe>`
}

/** Search → Shared with (GET /api/share/mine) */
export interface SharedBoardsList {
  sharedByMe: {
    boardId: string
    title: string
    people: { label: string; email?: string; joined: boolean }[]
    readOnlyLink: boolean
    editorLink: boolean
    /** Opens the board in this app */
    url: string
  }[]
  sharedWithMe: {
    boardId: string
    title: string
    ownerName: string
    /** The share link that opens it, or null when the owner turned the links off */
    url: string | null
  }[]
}
