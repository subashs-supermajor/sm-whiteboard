'use client'

import { useEffect, useState } from 'react'
import { usePreferences, INTERFACE_SCALE, nextInterfaceSize } from '@/lib/preferences'

/**
 * Applies Appearance settings to the page: interface size, dark mode
 * (or the system theme), the heading font and the page language, plus the
 * shortcuts Ctrl+Shift+< / > (interface size) and Ctrl+Shift+D (dark mode).
 */
export function PreferencesEffects() {
  const prefs = usePreferences((s) => s.prefs)
  const [systemDark, setSystemDark] = useState(false)

  useEffect(() => {
    if (!prefs.matchSystemTheme || typeof window.matchMedia !== 'function') return
    const mq = window.matchMedia('(prefers-color-scheme: dark)')
    const update = () => setSystemDark(mq.matches)
    update()
    mq.addEventListener('change', update)
    return () => mq.removeEventListener('change', update)
  }, [prefs.matchSystemTheme])

  const dark = prefs.matchSystemTheme ? systemDark : prefs.colorScheme === 'dark'

  useEffect(() => {
    const root = document.documentElement
    root.style.setProperty('--ui-scale', String(INTERFACE_SCALE[prefs.interfaceSize]))
    root.classList.toggle('theme-dark', dark)
    root.classList.toggle('plain-headings', !prefs.brandHeadings)
    root.lang = prefs.language
  }, [prefs.interfaceSize, prefs.brandHeadings, prefs.language, dark])

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (!(e.ctrlKey || e.metaKey) || !e.shiftKey) return
      const { prefs: p, set } = usePreferences.getState()
      if (e.code === 'Comma' || e.key === '<') {
        e.preventDefault()
        set({ interfaceSize: nextInterfaceSize(p.interfaceSize, -1) })
      } else if (e.code === 'Period' || e.key === '>') {
        e.preventDefault()
        set({ interfaceSize: nextInterfaceSize(p.interfaceSize, 1) })
      } else if (e.code === 'KeyD') {
        e.preventDefault()
        set({ colorScheme: p.colorScheme === 'dark' ? 'light' : 'dark', matchSystemTheme: false })
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])

  return null
}
