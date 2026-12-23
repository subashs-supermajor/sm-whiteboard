import type { Metadata, Viewport } from 'next'
import { SpeedInsights } from '@vercel/speed-insights/next'
import './globals.css'
import { PreferencesEffects } from '@/components/settings/PreferencesEffects'

export const metadata: Metadata = {
  title: 'SM Whiteboard',
  description: 'Visual workspace for boards, notes, files and teams',
  icons: {
    icon: [
      { url: '/fav-icon.png', type: 'image/png' },
      { url: '/fav-icon.webp', type: 'image/webp' },
      { url: '/favicon.ico', sizes: 'any' },
    ],
    shortcut: '/fav-icon.png',
    apple: '/fav-icon.png',
  },
}

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  maximumScale: 1,
  userScalable: false,
  viewportFit: 'cover',
}

export default function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <html lang="en">
      <body className="antialiased overflow-hidden w-screen h-screen touch-none">
        <PreferencesEffects />
        {children}
        <SpeedInsights />
      </body>
    </html>
  )
}
