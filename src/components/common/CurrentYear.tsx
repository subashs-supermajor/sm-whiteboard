'use client'

/** This year, read in the browser so a cached page never shows an old year */
export function CurrentYear() {
  return <span suppressHydrationWarning>{new Date().getFullYear()}</span>
}
