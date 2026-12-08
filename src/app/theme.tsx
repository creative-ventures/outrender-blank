'use client'

import { useEffect, useState, type ReactNode } from 'react'
import { ThemeProvider, useTheme } from 'next-themes'
import { localizeHref, LOCALE_CODES, LOCALES, type Locale } from '@/locales/registry'
import type { SectionBackground } from './section-backgrounds'

export type { SectionBackground } from './section-backgrounds'

function Controls({ locale, page }: { locale: Locale; page: string }) {
  const { resolvedTheme, setTheme } = useTheme()
  return <nav aria-label={locale === 'ru' ? 'Настройки' : 'Preferences'}>
    {LOCALE_CODES.length > 1 && LOCALE_CODES.map(code => <a key={code} href={localizeHref(page, code)}
      lang={LOCALES[code].htmlLang} aria-current={code === locale ? 'page' : undefined}>{LOCALES[code].short}</a>)}
    <button onClick={() => setTheme(resolvedTheme === 'dark' ? 'light' : 'dark')}>
      {locale === 'ru' ? 'Сменить тему' : 'Switch theme'}
    </button>
  </nav>
}

export function SectionAppearance({ tone = 'original', background, children }: {
  tone?: 'original' | 'light' | 'dark'; background?: SectionBackground; children: ReactNode
}) {
  const { resolvedTheme } = useTheme()
  const [mounted, setMounted] = useState(false)
  useEffect(() => { setMounted(true) }, [])

  if (background) return <div data-section-background={background}>{children}</div>
  // The saved page theme is available only in the browser. Keep the first render stable.
  const dark = tone === 'dark' || (tone === 'original' && mounted && resolvedTheme === 'dark')
  return <div data-section-tone={tone} className={dark ? 'dark' : undefined}>{children}</div>
}

export function Theme({ initial, locale, page, children, showControls }: {
  initial: string; locale: Locale; page: string; children: ReactNode; showControls: boolean
}) {
  return <ThemeProvider attribute="data-page-theme" defaultTheme={initial} enableSystem>
    {showControls && <Controls locale={locale} page={page} />}{children}
  </ThemeProvider>
}
