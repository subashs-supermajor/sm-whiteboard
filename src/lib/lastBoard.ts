/** The board each workspace was last on, so a reload or a later visit opens it again */
const key = (workspaceId: string) => `sm-last-board:${workspaceId}`

export function rememberLastBoard(workspaceId: string, boardId: string) {
  try {
    localStorage.setItem(key(workspaceId), boardId)
  } catch {
    // storage unavailable: the workspace opens on Home
  }
}

export function lastBoardFor(workspaceId: string): string | null {
  try {
    return localStorage.getItem(key(workspaceId))
  } catch {
    return null
  }
}
