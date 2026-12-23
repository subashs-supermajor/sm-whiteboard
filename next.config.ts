import type { NextConfig } from 'next'
import { PHASE_DEVELOPMENT_SERVER } from 'next/constants'

/**
 * `next dev` and `next build` write to different folders.
 *
 * When both used .next, running `npm run build` while the dev server was up
 * replaced the dev server's files and crashed it ("__webpack_modules__[moduleId]
 * is not a function", "ENOENT … .next/server/vendor-chunks/…"). Now:
 *   - npm run dev   -> .next-dev
 *   - npm run build -> .next (what `next start` and Vercel use)
 * NEXT_DIST_DIR still overrides both, e.g. for a second test server.
 */

/** Browser protections sent with every page */
const baseHeaders = [
  // Never guess a file's type from its content (stops a file posing as a script)
  { key: 'X-Content-Type-Options', value: 'nosniff' },
  // Other sites see only our domain, never full board or share addresses
  { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
  // Features the app never uses stay off; the microphone is kept for audio cards
  { key: 'Permissions-Policy', value: 'camera=(), geolocation=(), payment=(), usb=(), browsing-topics=()' },
  { key: 'X-DNS-Prefetch-Control', value: 'on' },
]

/** No other site may show the app inside a frame (clickjacking) */
const noFraming = [
  { key: 'X-Frame-Options', value: 'DENY' },
  { key: 'Content-Security-Policy', value: "frame-ancestors 'none'; object-src 'none'; base-uri 'self'" },
]

/** View-only share links can be embedded in other sites (the share "embed code") */
const embeddable = [{ key: 'Content-Security-Policy', value: "frame-ancestors *; object-src 'none'; base-uri 'self'" }]

/** Template example files (PDFs) open in the app's own file viewer, so only this site may frame them */
const sameOriginFraming = [
  { key: 'X-Frame-Options', value: 'SAMEORIGIN' },
  { key: 'Content-Security-Policy', value: "frame-ancestors 'self'; object-src 'none'; base-uri 'self'" },
]

export default function nextConfig(phase: string): NextConfig {
  return {
    reactStrictMode: true,
    poweredByHeader: false,
    distDir: process.env.NEXT_DIST_DIR || (phase === PHASE_DEVELOPMENT_SERVER ? '.next-dev' : '.next'),
    async headers() {
      return [
        { source: '/((?!share/v/|templates/files/).*)', headers: [...baseHeaders, ...noFraming] },
        { source: '/templates/files/:path*', headers: [...baseHeaders, ...sameOriginFraming] },
        { source: '/share/v/:path*', headers: [...baseHeaders, ...embeddable] },
      ]
    },
  }
}
