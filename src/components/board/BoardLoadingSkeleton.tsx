'use client'

import React, { useEffect, useState } from 'react'
import Image from 'next/image'

interface BoardLoadingSkeletonProps {
  message?: string
  workspaceName?: string
}

export function BoardLoadingSkeleton({ message, workspaceName }: BoardLoadingSkeletonProps = {}) {
  const [progress, setProgress] = useState(8)
  const [dots, setDots] = useState('')

  useEffect(() => {
    const steps = [
      { target: 30, delay: 150 },
      { target: 60, delay: 700 },
      { target: 82, delay: 1500 },
      { target: 94, delay: 2200 },
      { target: 99, delay: 2700 },
    ]
    const timers: ReturnType<typeof setTimeout>[] = []
    steps.forEach(({ target, delay }) => {
      timers.push(setTimeout(() => setProgress(target), delay))
    })
    return () => timers.forEach(clearTimeout)
  }, [])

  // Animated ellipsis
  useEffect(() => {
    let i = 0
    const id = setInterval(() => {
      i = (i + 1) % 4
      setDots('.'.repeat(i))
    }, 420)
    return () => clearInterval(id)
  }, [])

  return (
    <div
      className="fixed inset-0 z-[9999] flex items-center justify-center select-none overflow-hidden"
      style={{
        background: 'rgba(247, 247, 248, 0.72)',
        backdropFilter: 'blur(18px)',
        WebkitBackdropFilter: 'blur(18px)',
      }}
    >
      {/* Subtle radial glow behind the card */}
      <div
        className="absolute inset-0 pointer-events-none"
        style={{
          background: 'radial-gradient(ellipse 60% 50% at 50% 50%, rgba(244,81,30,0.07) 0%, transparent 70%)',
        }}
      />

      {/* Center card */}
      <div className="relative flex flex-col items-center gap-5 px-12 py-10 rounded-2xl bg-white/80 shadow-[0_8px_40px_rgba(0,0,0,0.10)] border border-white/60">
        {/* Logo */}
        <div className="relative">
          <div className="absolute inset-0 rounded-2xl bg-[#f4511e]/15 blur-xl scale-110" />
          <Image
            src="/fav-icon.png"
            alt="SM Whiteboard"
            width={72}
            height={72}
            className="relative rounded-2xl object-contain drop-shadow-md"
            priority
          />
        </div>

        {/* Name */}
        <div className="text-center">
          <div className="text-[22px] font-bold text-[#181f2c] tracking-tight leading-tight">
            SM Whiteboard
          </div>
          <div className="text-[14px] text-gray-500 mt-1 font-medium min-w-[140px] px-2 truncate max-w-[280px]">
            {workspaceName ? `${workspaceName} is switching${dots}` : message ? `${message}${dots}` : `Loading${dots}`}
          </div>
        </div>

        {/* Progress bar */}
        <div className="w-48 h-[3px] bg-gray-100 rounded-full overflow-hidden">
          <div
            className="h-full rounded-full transition-all duration-700 ease-out"
            style={{
              width: `${progress}%`,
              background: 'linear-gradient(90deg, #f4511e, #ff8a65)',
            }}
          />
        </div>
      </div>
    </div>
  )
}
