import React from 'react'
import Image from 'next/image'

export function Logo({ className = "w-7 h-7" }: { className?: string }) {
  return (
    <div className={`relative flex items-center justify-center shrink-0 ${className}`}>
      <Image
        src="/fav-icon.png"
        alt="SM Whiteboard"
        width={32}
        height={32}
        className="w-full h-full object-contain"
        priority
      />
    </div>
  )
}
