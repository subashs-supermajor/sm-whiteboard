import React from 'react'
import { X } from 'lucide-react'

/** The X that closes an error or status message; `className` sets its colours */
export function DismissButton({ onClick, className = '' }: { onClick: () => void; className?: string }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label="Dismiss message"
      title="Dismiss"
      className={`ml-auto shrink-0 p-0.5 rounded cursor-pointer transition-colors ${className}`}
    >
      <X className="w-3.5 h-3.5" />
    </button>
  )
}
