'use client'

import gsap from 'gsap'
import { useGSAP } from '@gsap/react'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { ChevronDownIcon } from '@heroicons/react/20/solid'
import { useTheme } from 'next-themes'
import Link from 'next/link'
import { useContext, useEffect, useRef, useState } from 'react'
import { cn, GuideLines, SectionAxis, BrandLogo, languageName, useChromeLanguage } from './ChromeShared'
import type { ChromeOptions } from './ChromeShared'
import { defaultLanguages } from './ChromeShared'
import { ChromeSiteName } from './ChromeSiteName'
import './site-chrome.css'
if (typeof window !== 'undefined') {
  gsap.registerPlugin(ScrollTrigger, useGSAP)
}

const CONTAINER = 'sc-container'

/* Vertical column guides — the page-wide ColumnGuides wrapper with one change:
 * z-[1] puts them above the footer's solid bg. The lines themselves come from
 * the shared primitive, so the footer rules the same columns as everything
 * above it, gap and all.
 */
function FooterGuides() {
  return (
    <div aria-hidden className="pointer-events-none absolute inset-0 z-[1]">
      <div className={cn('h-full', CONTAINER)}>
        <div className="relative h-full">
          <GuideLines />
        </div>
      </div>
    </div>
  )
}

function PreferenceSelect({ label, value, options, onChange }: {
  label: string
  value: string
  options: { value: string; label: string }[]
  onChange: (value: string) => void
}) {
  const selectedLabel = options.find(option => option.value === value)?.label
  return (
    <div className="relative inline-flex min-w-0 items-center">
      <select
        aria-label={label}
        value={value}
        onChange={event => onChange(event.target.value)}
        className="peer absolute inset-0 h-full w-full cursor-pointer opacity-0 [&_option]:text-black [&_option]:normal-case"
      >
        {options.map(option => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>
      <span aria-hidden="true" className="pointer-events-none min-w-[5.5ch] py-[0.375em] pr-[1.5em] font-[family-name:var(--font-display)] text-[14px] tracking-[0.18em] uppercase peer-focus-visible:underline peer-focus-visible:underline-offset-[.25em]">
        {selectedLabel}
      </span>
      <ChevronDownIcon aria-hidden="true" className="pointer-events-none absolute right-0 top-1/2 h-[1em] w-[1em] -translate-y-1/2 opacity-50" />
    </div>
  )
}

const madeWith: Record<string, string> = {
  en: 'Made with',
  ru: 'Сделано с',
  ar: 'صُنع باستخدام',
  zh: '使用',
}

type FooterOptions = ChromeOptions & {
  credit?: { brand: string; russianBrand?: string; href: string }
}

export default function ChromeFooter({ wordmark = true, languages = defaultLanguages, name, registered, links, columns, email, credit }: FooterOptions) {
  const previewBrand = useContext(ChromeSiteName)
  const wrapRef = useRef<HTMLDivElement>(null)
  const {theme, setTheme} = useTheme()
  const [mounted, setMounted] = useState(false)
  useEffect(() => { setMounted(true) }, [])
  const [previewTheme, setPreviewTheme] = useState<string>()
  function changeTheme(choice: string) {
    const preview = wrapRef.current?.closest('.component-preview')
    if (!preview) return setTheme(choice)
    const dark = choice === 'dark' || (choice === 'system' && matchMedia('(prefers-color-scheme: dark)').matches)
    setPreviewTheme(choice)
    document.body.dataset.previewTheme = dark ? 'dark' : 'light'
    preview.classList.toggle('dark',dark)
  }
  const {t: copy, locale, lh, handleLanguageChange} = useChromeLanguage(languages.locales,languages.defaultLocale)
  const language = locale.split('-')[0]
  const creditBrand = language === 'ru' ? credit?.russianBrand ?? credit?.brand : credit?.brand
  const t = copy.footer
  const company = name || previewBrand.name || t.company
  const showMark = (registered ?? previewBrand.registered) && !company.endsWith('®')
  const navColumns = columns ?? t.columns.map((column, index) => {
    if (index === 2 && links) return {...column, links}
    if (index === 0 && email) return {...column,links:[{label:email,href:'mailto:'+email}]}
    return column
  })
  useGSAP(() => {
    const el = wrapRef.current
    if (!el || document.documentElement.scrollHeight <= innerHeight) return
    const media = gsap.matchMedia()
    media.add('(prefers-reduced-motion: no-preference)', () => {
      const inner = el.querySelector('[data-footer-inner]')
      const overlay = el.querySelector('[data-footer-dark]')
      const mark = el.querySelector('[data-footer-wordmark]')
      const tl = gsap.timeline({scrollTrigger:{trigger:el,start:'clamp(top bottom)',end:'clamp(top top)',scrub:true,invalidateOnRefresh:true}})
      tl.fromTo(inner,{yPercent:-25},{yPercent:0,ease:'none'})
      tl.fromTo(overlay,{opacity:0.5},{opacity:0,ease:'none'},'<')
      if (mark) gsap.fromTo(mark,{filter:'blur(30px)',opacity:0},{filter:'blur(0px)',opacity:1,ease:'none',scrollTrigger:{trigger:mark,start:'clamp(top 95%)',end:'clamp(top 55%)',scrub:true,invalidateOnRefresh:true}})
    })
    return () => media.revert()
  }, { scope:wrapRef, dependencies:[wordmark],revertOnUpdate:true })
  return (
    <>
      <div ref={wrapRef} className="site-chrome sc-footer relative overflow-hidden">
      <footer
        data-footer-inner
        className="relative will-change-transform bg-surface dark:bg-ink text-ink dark:text-surface"
      >
        <FooterGuides />
        <div className={cn('relative z-[2]', CONTAINER)}>
          <SectionAxis />

          {/* 4-column link grid — relative + z-10 so links sit above the giant
              wordmark's ascender spill (leading-[0.82] makes glyphs overflow
              the wordmark's line box upward). */}
          <div className="relative z-10 sc-grid gap-y-12 lg:gap-y-0 pt-16 lg:pt-24 pb-20 lg:pb-28">
            {navColumns.map((col) => (
              <div key={col.eyebrow} className="sc-category">
                <p className="font-[family-name:var(--font-display)] text-[11px] tracking-[0.18em] uppercase text-ink/75 dark:text-surface/75 -ms-[0.04em]">
                  {col.eyebrow}
                </p>
                {/* A link whose href is empty is a document this project does
                    not have — see DOCUMENTS in src/config/site.ts. Dropping the
                    row is the correct rendering: a legal link that goes nowhere
                    is worse than an absent one. */}
                <ul className="mt-8 flex flex-col items-start gap-2">
                  {col.links.filter((l) => l.href).map((l) => (
                    <li key={l.label}>
                      <Link
                        href={lh(l.href)}
                        className="sc-text-link capitalize inline-block font-[family-name:var(--font-display)] text-[clamp(1.5rem,2.5vw,2.25rem)] font-bold leading-[1.15] tracking-[-0.01em] text-ink dark:text-surface -ms-[0.04em]"
                      >
                        {l.label}
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>

          {/* Giant wordmark — the drawn logotype, snapped to both column guides.
              The paths live in src/components/Wordmark.tsx. */}
          {wordmark && <div data-footer-wordmark className="relative z-0 pb-10 will-change-[filter,opacity]">
            <BrandLogo className="sc-giant" />
          </div>}

          {/* Bottom axis, then the legal line on the left and the controls on
              the right. Both strings come from the dictionary and both render
              nothing when empty: a site without a legal line is a supported
              state, a line invented for the client is not. */}
          <SectionAxis />
          <div className={cn('sc-grid gap-y-4 lg:gap-y-0 pt-8 items-center', wordmark ? 'pb-14 lg:pb-20' : 'pb-8')}>
            <p className="sc-legal font-[family-name:var(--font-display)] text-[11px] tracking-[0.18em] uppercase">
              <bdi dir="ltr">© {new Date().getFullYear()}</bdi>{' '}
              <bdi>{company.replace(/\.(?=®?$)/, '')}{showMark && '®'}</bdi>. {t.rights}
              {credit && (
                <>
                  {' '}
                  <bdi className="rtl:whitespace-nowrap">
                    {madeWith[language] ?? madeWith.en}{' '}
                    <a href={credit.href} target="_blank" rel="noopener noreferrer" dir="ltr" className="sc-text-link">
                      {creditBrand}®
                    </a>
                    {language === 'zh' && ' 制作'}
                  </bdi>
                </>
              )}
            </p>
            <div className="sc-preferences flex items-center gap-5 -ms-[0.04em]">
              <PreferenceSelect
                label={t.languageAria}
                value={locale}
                options={languages.locales.map(value => ({ value, label: languageName(value) }))}
                onChange={handleLanguageChange}
              />
              <PreferenceSelect
                label={t.themeAria}
                value={previewTheme ?? (mounted ? theme : undefined) ?? 'system'}
                options={[
                  { value: 'system', label: t.themeSystem },
                  { value: 'light', label: t.themeLight },
                  { value: 'dark', label: t.themeDark },
                ].map(option => ({ ...option, label: option.label.replace(/(^|[\s-])\p{L}/gu, part => part.toLocaleUpperCase(locale)) }))}
                onChange={changeTheme}
              />
            </div>
          </div>
        </div>
      </footer>

      {/* Dark overlay that fades out as the footer enters view */}
      <div
        data-footer-dark
        aria-hidden
        className="pointer-events-none absolute left-0 top-0 z-[2] h-full w-full bg-[#1F1D1D] opacity-0 will-change-[opacity]"
      />
      </div>
    </>
  )
}
