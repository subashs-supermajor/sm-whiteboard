/** The open template picker (board, panel, category, chosen template), so a reload brings it back */
export interface PickerMemory {
  boardId: string
  view: 'quick' | 'gallery'
  category: string | null
  templateId: string | null
}

const KEY = 'sm-template-picker'

export function readPickerMemory(): PickerMemory | null {
  try {
    const v = JSON.parse(sessionStorage.getItem(KEY) || 'null')
    return v && typeof v.boardId === 'string' ? (v as PickerMemory) : null
  } catch {
    return null
  }
}

export function writePickerMemory(m: PickerMemory) {
  try {
    sessionStorage.setItem(KEY, JSON.stringify(m))
  } catch {}
}

export function clearPickerMemory() {
  try {
    sessionStorage.removeItem(KEY)
  } catch {}
}
