import React from 'react'
import { CurrentYear } from '@/components/common/CurrentYear'

export default function AuthLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <div className="min-h-screen w-full bg-[#f4f0ea] text-[#151210] flex flex-col justify-between items-center p-6">
      {/* Same height as the footer, so the form stays centred */}
      <div aria-hidden className="h-[42px] shrink-0" />

      {/* Main Auth Form Container */}
      <main className="w-full flex items-center justify-center py-8">
        {children}
      </main>

      {/* Footer */}
      <footer className="w-full text-center py-3 text-[11px] text-[#6e6863]">
        &copy; <CurrentYear /> Super Major
      </footer>
    </div>
  )
}
