/**
 * Custom Super Major workspace toolbar icons.
 * Clean, modern SaaS vector illustrations designed specifically for this project.
 */
import React from 'react'

type IconProps = { className?: string }

const W = 44
const H = 34

function Svg({ children, className, label }: { children: React.ReactNode; className?: string; label?: string }) {
  return (
    <svg
      viewBox={`0 0 ${W} ${H}`}
      width={W}
      height={H}
      className={className}
      aria-hidden={label ? undefined : true}
      role={label ? 'img' : undefined}
      fill="none"
    >
      {children}
    </svg>
  )
}

/** Modern rounded card base for tools */
function Card({ x = 4, y = 3, w = 36, h = 28, r = 5 }: { x?: number; y?: number; w?: number; h?: number; r?: number }) {
  return (
    <>
      <rect x={x} y={y + 1.5} width={w} height={h} rx={r} fill="#0f172a" opacity="0.06" />
      <rect x={x} y={y} width={w} height={h} rx={r} fill="#ffffff" stroke="#e2e8f0" strokeWidth="1.2" />
    </>
  )
}

// ---------------------------------------------------------------- Main Toolbar Tools

export function NoteIcon({ className }: IconProps) {
  return (
    <Svg className={className}>
      <Card />
      <rect x="9" y="8" width="14" height="2.5" rx="1.2" fill="#1e293b" />
      <rect x="9" y="14" width="26" height="2" rx="1" fill="#475569" />
      <rect x="9" y="19" width="22" height="2" rx="1" fill="#94a3b8" />
      <rect x="9" y="24" width="15" height="2" rx="1" fill="#cbd5e1" />
    </Svg>
  )
}

export function LinkIcon({ className }: IconProps) {
  return (
    <Svg className={className}>
      <Card />
      <g stroke="#1e293b" strokeWidth="2" strokeLinecap="round">
        <path d="M19 14.5L22 11.5A3.5 3.5 0 0 1 27 16.5L24 19.5A3.5 3.5 0 0 1 19 19.5" />
        <path d="M25 19.5L22 22.5A3.5 3.5 0 0 1 17 17.5L20 14.5A3.5 3.5 0 0 1 25 14.5" />
      </g>
    </Svg>
  )
}

export function TodoIcon({ className }: IconProps) {
  return (
    <Svg className={className}>
      <Card />
      <circle cx="12" cy="12" r="3.5" fill="#1e293b" fillOpacity="0.12" stroke="#1e293b" strokeWidth="1.2" />
      <path d="M10.5 12L11.8 13.3L14 11" stroke="#1e293b" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
      <rect x="18" y="11" width="17" height="2" rx="1" fill="#1e293b" />

      <circle cx="12" cy="22" r="3.5" stroke="#94a3b8" strokeWidth="1.2" />
      <rect x="18" y="21" width="14" height="2" rx="1" fill="#64748b" />
    </Svg>
  )
}

export function LineIcon({ className }: IconProps) {
  return (
    <Svg className={className}>
      <circle cx="10" cy="24" r="3" fill="#1e293b" />
      <path d="M12 22L30 10" stroke="#475569" strokeWidth="2.2" strokeLinecap="round" />
      <circle cx="32" cy="9" r="3.5" fill="#1e293b" stroke="#ffffff" strokeWidth="1.5" />
    </Svg>
  )
}

/** Moodboard tool icon: remains colorful and vibrant as requested */
export function BoardIcon({ className }: IconProps) {
  return (
    <Svg className={className}>
      <defs>
        <linearGradient id="boardGrad" x1="6" y1="2" x2="38" y2="32" gradientUnits="userSpaceOnUse">
          <stop stopColor="#3b82f6" />
          <stop offset="1" stopColor="#6366f1" />
        </linearGradient>
      </defs>
      <rect x="6" y="2" width="32" height="30" rx="8" fill="url(#boardGrad)" />
      <rect x="11" y="8" width="9" height="7" rx="2" fill="#ffffff" fillOpacity="0.9" />
      <rect x="23" y="8" width="9" height="10" rx="2" fill="#ffffff" fillOpacity="0.75" />
      <rect x="11" y="18" width="9" height="9" rx="2" fill="#ffffff" fillOpacity="0.75" />
      <rect x="23" y="21" width="9" height="6" rx="2" fill="#ffffff" fillOpacity="0.9" />
    </Svg>
  )
}

export function ColumnIcon({ className }: IconProps) {
  return (
    <Svg className={className}>
      <rect x="6" y="3" width="32" height="28" rx="5" fill="#f8fafc" stroke="#cbd5e1" strokeWidth="1.2" />
      <rect x="9" y="6" width="26" height="4" rx="2" fill="#e2e8f0" />
      <rect x="9" y="13" width="26" height="6" rx="2" fill="#ffffff" stroke="#e2e8f0" strokeWidth="1" />
      <rect x="9" y="21" width="26" height="7" rx="2" fill="#ffffff" stroke="#e2e8f0" strokeWidth="1" />
    </Svg>
  )
}

export function AddImageIcon({ className }: IconProps) {
  return (
    <Svg className={className}>
      <Card />
      <rect x="8" y="7" width="28" height="20" rx="3" fill="#f1f5f9" />
      <circle cx="14" cy="13" r="2.5" fill="#334155" />
      <path d="M9 24L18 15L25 21L30 17L35 23" stroke="#1e293b" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
    </Svg>
  )
}

export function UploadIcon({ className }: IconProps) {
  return (
    <Svg className={className}>
      <Card />
      <path d="M12 23H32" stroke="#64748b" strokeWidth="2" strokeLinecap="round" />
      <path d="M22 8V19M22 8L16 14M22 8L28 14" stroke="#1e293b" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
    </Svg>
  )
}

export function DrawIcon({ className }: IconProps) {
  return (
    <Svg className={className}>
      <Card />
      <path d="M12 24C16 20 18 22 22 18C26 14 28 16 31 11" stroke="#1e293b" strokeWidth="2.4" strokeLinecap="round" />
      <circle cx="12" cy="24" r="2" fill="#1e293b" />
    </Svg>
  )
}

// ---------------------------------------------------------------- More Tools

export function MoreIcon({ className }: IconProps) {
  return (
    <Svg className={className}>
      <circle cx="12" cy="17" r="2.5" fill="#475569" />
      <circle cx="22" cy="17" r="2.5" fill="#475569" />
      <circle cx="32" cy="17" r="2.5" fill="#475569" />
    </Svg>
  )
}

export function SketchIcon({ className }: IconProps) {
  return (
    <Svg className={className}>
      <Card />
      <path d="M28 8L30 10L17 23H15V21L28 8Z" fill="#f59e0b" stroke="#b45309" strokeWidth="1.2" strokeLinejoin="round" />
      <path d="M26 10L28 12" stroke="#fef3c7" strokeWidth="1.2" />
      <path d="M11 25C15 23 20 25 24 23" stroke="#3b82f6" strokeWidth="1.8" strokeLinecap="round" />
    </Svg>
  )
}

export function ColorIcon({ className }: IconProps) {
  return (
    <Svg className={className}>
      <Card />
      <circle cx="14" cy="14" r="4" fill="#ef4444" />
      <circle cx="24" cy="12" r="3.5" fill="#3b82f6" />
      <circle cx="18" cy="22" r="3.5" fill="#10b981" />
      <circle cx="27" cy="20" r="3" fill="#f59e0b" />
    </Svg>
  )
}

export function DocumentIcon({ className }: IconProps) {
  return (
    <Svg className={className}>
      <Card />
      <path d="M12 9H23L29 15V24C29 25.1 28.1 26 27 26H12C10.9 26 10 25.1 10 24V11C10 9.9 10.9 9 12 9Z" fill="#eff6ff" stroke="#2563eb" strokeWidth="1.4" />
      <path d="M23 9V15H29" fill="#bfdbfe" stroke="#2563eb" strokeWidth="1.4" strokeLinejoin="round" />
      <path d="M14 18H25M14 22H21" stroke="#3b82f6" strokeWidth="1.4" strokeLinecap="round" />
    </Svg>
  )
}

export function AudioIcon({ className }: IconProps) {
  return (
    <Svg className={className}>
      <Card />
      <path d="M10 17V17M14 14V20M18 11V23M22 8V26M26 13V21M30 15V19M34 17V17" stroke="#8b5cf6" strokeWidth="2.2" strokeLinecap="round" />
    </Svg>
  )
}

export function MapIcon({ className }: IconProps) {
  return (
    <Svg className={className}>
      <Card />
      <path d="M11 12L18 9L25 12L32 9V22L25 25L18 22L11 25V12Z" fill="#dcfce7" stroke="#16a34a" strokeWidth="1.2" strokeLinejoin="round" />
      <path d="M18 9V22M25 12V25" stroke="#16a34a" strokeWidth="1" opacity="0.5" />
      <circle cx="22" cy="15" r="2.6" fill="#ef4444" />
    </Svg>
  )
}

export function VideoIcon({ className }: IconProps) {
  return (
    <Svg className={className}>
      <Card />
      <rect x="8" y="8" width="28" height="18" rx="3" fill="#e11d48" />
      <path d="M19 13.5L26 17L19 20.5V13.5Z" fill="#ffffff" />
    </Svg>
  )
}

export function HeadingIcon({ className }: IconProps) {
  return (
    <Svg className={className}>
      <Card />
      <path d="M12 11H26M19 11V23M15 23H23" stroke="#4f46e5" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
    </Svg>
  )
}

export function TableIcon({ className }: IconProps) {
  return (
    <Svg className={className}>
      <Card />
      <rect x="8" y="8" width="28" height="6" rx="1.5" fill="#d1fae5" />
      <rect x="8" y="8" width="28" height="18" rx="2" fill="none" stroke="#10b981" strokeWidth="1.3" />
      <line x1="8" y1="14" x2="36" y2="14" stroke="#10b981" strokeWidth="1.1" />
      <line x1="8" y1="20" x2="36" y2="20" stroke="#6ee7b7" strokeWidth="1" />
      <line x1="17" y1="8" x2="17" y2="26" stroke="#6ee7b7" strokeWidth="1" />
      <line x1="26" y1="8" x2="26" y2="26" stroke="#6ee7b7" strokeWidth="1" />
    </Svg>
  )
}

export function CommentIcon({ className }: IconProps) {
  return (
    <Svg className={className}>
      <Card />
      <path d="M12 12C12 10.3 13.3 9 15 9H29C30.7 9 32 10.3 32 12V20C32 21.7 30.7 23 29 23H18L13 26V23H15C13.3 23 12 21.7 12 20V12Z" fill="#e0f2fe" stroke="#0284c7" strokeWidth="1.4" />
      <circle cx="18" cy="16" r="1.5" fill="#0284c7" />
      <circle cx="22" cy="16" r="1.5" fill="#0284c7" />
      <circle cx="26" cy="16" r="1.5" fill="#0284c7" />
    </Svg>
  )
}
