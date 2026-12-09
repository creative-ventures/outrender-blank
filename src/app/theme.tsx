'use client'

import { useEffect, useState, type ReactNode } from 'react'
import { ThemeProvider, useTheme } from 'next-themes'
import { localizeHref, LOCALE_CODES, LOCALES, type Locale } from '@/locales/registry'
import type { CSSProperties } from 'react'
import type { ImageForeground, SectionBackground, SectionImage } from './section-backgrounds'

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

export function SectionAppearance({ tone = 'original', background, imageForeground, image, children }: {
  tone?: 'original' | 'light' | 'dark'
  background?: SectionBackground
  imageForeground?: ImageForeground
  image?: SectionImage
  children: ReactNode
}) {
  const { resolvedTheme } = useTheme()
  const [mounted, setMounted] = useState(false)
  useEffect(() => { setMounted(true) }, [])

  if (background === 'image' && image) {
    return <div data-section-background="image" data-section-image-foreground={imageForeground} data-section-image-layer="">
      <span data-section-image-media="" aria-hidden="true"
        style={{ backgroundImage: `url(${JSON.stringify(image.src)})`, opacity: image.opacity }} />
      {image.overlay && <span data-section-image-overlay="" aria-hidden="true" style={{ background: image.overlay } as CSSProperties} />}
      {children}
    </div>
  }
  if (background) return <div data-section-background={background} data-section-image-foreground={imageForeground}>{children}</div>
  // The saved page theme is available only in the browser. Keep the first render stable.
  const dark = tone === 'dark' || (tone === 'original' && mounted && resolvedTheme === 'dark')
  return <div data-section-tone={tone} data-section-image-foreground={imageForeground} className={dark ? 'dark' : undefined}>{children}</div>
}

export function Theme({ initial, locale, page, children, showControls }: {
  initial: string; locale: Locale; page: string; children: ReactNode; showControls: boolean
}) {
  return <ThemeProvider attribute="data-page-theme" defaultTheme={initial} enableSystem>
    {showControls && <Controls locale={locale} page={page} />}{children}
  </ThemeProvider>
}
