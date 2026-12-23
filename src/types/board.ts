export interface Board {
  id: string
  title: string
  slug: string
  parentId: string | null // null for root 'home'
  createdAt: number
  updatedAt: number
}

export interface BoardViewportState {
  panX: number
  panY: number
  zoom: number
}
