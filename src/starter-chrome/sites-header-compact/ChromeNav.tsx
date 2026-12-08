'use client'
import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import Link from 'next/link'
import gsap from 'gsap'
import { ChevronDownIcon as ChevronDownMini } from '@heroicons/react/20/solid'
import { BrandLogo, GuideLines, cn, useChromeLanguage } from './ChromeShared'
import SiteActions from './SiteActions'
import type { ChromeOptions } from './ChromeShared'
import { defaultLanguages } from './ChromeShared'
import './site-chrome.css'
/* ── Inlined navMegaClasses ── */
const navMegaNavRoot = 'fixed inset-x-0 top-0 z-[100]'
const navMegaNavBar =
  'relative z-[3] w-full rounded-none border-0 transition-[background-color,backdrop-filter] duration-300 ease-in-out ' +
  'bg-transparent dark:bg-transparent ' +
  // Match the /new page palette: light = #EAEAEA, dark = #1A1A1A (was pure white / rgb(32,29,29)).
  'group-data-[menu-open=true]:bg-surface dark:group-data-[menu-open=true]:bg-ink ' +
  'group-data-[menu-open=true]:backdrop-blur-none group-data-[menu-open=true]:[-webkit-backdrop-filter:none] ' +
  'group-data-[nav-scrolled=true]:bg-surface dark:group-data-[nav-scrolled=true]:bg-ink'
const navMegaNavBarStart =
  'relative flex w-full items-center justify-start max-[992px]:items-center max-[992px]:justify-between'
const navMegaNavBarLogo =
  'flex flex-none items-center gap-2 no-underline min-[992px]:me-12 ' +
  // Same color rules as navMegaNavBarLink so the wordmark follows the
  // inversion/scrolled/menu-open state instead of inheriting body foreground.
  // menu-open uses ! so it beats nav-inverted regardless of Tailwind class order.
  'text-[rgb(32,29,29)] dark:text-[#f4f4f4] ' +
  'group-data-[nav-inverted=true]:text-[var(--nav-ink)] ' +
  'group-data-[nav-scrolled=true]:text-[rgb(32,29,29)] dark:group-data-[nav-scrolled=true]:text-[#f4f4f4] ' +
  'group-data-[menu-open=true]:!text-[rgb(32,29,29)] dark:group-data-[menu-open=true]:!text-[#f4f4f4]'
// The desktop logo and the phone toolbar swap at 992px, the width the bar list and the
// menu script switch at. Swapped at 1024, the toolbar's burger sat in front of Menu up
// to 1023 and ran the phone menu over the desktop bar: one press stopped the page
// scrolling, a second left the bar with only the logo and the burger.
const navMegaNavBarLogoDesktopWordmark = 'hidden min-[992px]:inline-flex'
const navMegaNavBarList =
  'mb-0 flex list-none items-center justify-start gap-x-3 gap-y-3 pl-0 max-[992px]:w-full max-[992px]:flex-col max-[992px]:items-stretch max-[992px]:justify-start max-[992px]:gap-x-0 max-[992px]:gap-y-0'
const navMegaNavBarListActions =
  'is--actions ms-auto w-auto max-[992px]:ms-0 max-[992px]:mt-4 max-[992px]:w-full max-[992px]:flex-row max-[992px]:flex-wrap max-[992px]:items-center max-[992px]:justify-stretch max-[992px]:gap-x-4 max-[992px]:gap-y-4'
const navMegaNavBarLink =
  'flex cursor-pointer items-center justify-start rounded border-0 bg-transparent font-inherit no-underline ' +
  'min-[992px]:px-2.5 min-[992px]:py-1.5 ' +
  'text-[rgb(32,29,29)] dark:text-[#f4f4f4] ' +
  'group-data-[nav-inverted=true]:text-[var(--nav-ink)] ' +
  'group-data-[nav-scrolled=true]:text-[rgb(32,29,29)] dark:group-data-[nav-scrolled=true]:text-[#f4f4f4] ' +
  'group-data-[menu-open=true]:!text-[rgb(32,29,29)] dark:group-data-[menu-open=true]:!text-[#f4f4f4] ' +
  'max-[992px]:w-full max-[992px]:rounded-none max-[992px]:border-b max-[992px]:border-b-black/10 max-[992px]:min-h-[3rem] max-[992px]:px-2.5 max-[992px]:py-3 max-[992px]:text-xl ' +
  'dark:max-[992px]:border-b-white/10'
const navMegaNavBarLinkDropdown = 'max-[992px]:items-center max-[992px]:justify-between'
const navMegaNavBarLinkBack = 'nav-back-link max-[992px]:border-b-0 max-[992px]:text-base'
const navMegaNavBarLinkLabel =
  'font-[family-name:var(--font-display)] text-[16px] font-medium capitalize tracking-normal leading-none ' +
  'max-[992px]:text-[1.5rem] max-[992px]:font-bold max-[992px]:tracking-[-0.01em] max-[992px]:leading-[1.15] ' +
  'max-[480px]:text-[1.375rem]'
const navMegaNavBarLinkIcon =
  'w-5 transition-transform duration-300 ease-in-out max-[992px]:w-6 max-[480px]:w-[1.375em]'
const navMegaNavBarLinkIconDropdown = 'max-[992px]:-rotate-90'
const navMegaNavBarInner =
  'mb-0 flex w-full list-none items-center justify-start gap-x-3 gap-y-3 pl-0 ' +
  'min-[992px]:flex-row min-[992px]:items-center ' +
  'max-[992px]:fixed max-[992px]:inset-x-0 max-[992px]:bottom-0 max-[992px]:top-[3.25rem] max-[992px]:z-[1] max-[992px]:flex-col max-[992px]:items-stretch max-[992px]:gap-6 max-[992px]:overflow-auto max-[992px]:bg-surface max-[992px]:px-6 max-[992px]:py-8 max-[992px]:opacity-0 max-[992px]:invisible ' +
  'dark:max-[992px]:bg-ink'
const navMegaNavBurger =
  'flex h-10 w-10 shrink-0 flex-col items-center justify-center gap-[3px] rounded-none border-0 bg-transparent p-0'
const navMegaNavBurgerLine =
  'relative z-[1] block h-0.5 w-5 flex-none rounded-sm p-0 ' +
  // Mirror the menu-link colour states so the burger follows nav state:
  // theme default → inverted (white over a dark hero) → scrolled/menu-open revert.
  'bg-[rgb(32,29,29)] dark:bg-[#f4f4f4] ' +
  'group-data-[nav-inverted=true]:bg-[var(--nav-ink)] ' +
  'group-data-[nav-scrolled=true]:bg-[rgb(32,29,29)] dark:group-data-[nav-scrolled=true]:bg-[#f4f4f4] ' +
  'group-data-[menu-open=true]:!bg-[rgb(32,29,29)] dark:group-data-[menu-open=true]:!bg-[#f4f4f4]'
const navMegaNavBack =
  'absolute left-0 right-0 z-[2] box-border opacity-0 invisible'
const navMegaNavBackdrop =
  'pointer-events-none fixed inset-0 z-0 opacity-0 invisible bg-black/25 max-[992px]:hidden'
const navMegaNavDropdownWrapper =
  'pointer-events-none absolute left-0 right-0 top-full z-[2] max-[992px]:fixed max-[992px]:bottom-0 max-[992px]:top-[3.25rem] max-[992px]:z-[4]'
const navMegaNavDropdownContainer = 'relative h-full overflow-hidden max-[992px]:overflow-auto'
const navMegaNavDropdownBg =
  // Match /new page palette (was bg-white / rgb(32,29,29))
  'absolute inset-0 bg-surface will-change-transform dark:bg-ink max-[992px]:hidden'
const navMegaNavDropdownPanel =
  'pointer-events-none absolute inset-x-0 bottom-0 top-auto overflow-hidden bg-surface opacity-0 invisible dark:bg-ink max-[992px]:bottom-0 max-[992px]:top-0 max-[992px]:overflow-auto'
const navMegaNavDropdownInner =
  'sc-container sc-dropdown-grid relative box-border w-full'
const navMegaNavPanelCol =
  'sc-category flex min-w-0 flex-col items-stretch gap-y-3 py-3 min-[992px]:py-12'
const navMegaNavPanelColColored =
  'bg-black/[0.04] text-ink dark:bg-white/[0.06] dark:text-surface'
const navMegaNavPanelColColoredLink =
  'text-ink dark:text-surface'
const navMegaNavPanelColColoredLabel = 'text-[rgba(26,26,26,0.55)] dark:text-[rgba(234,234,234,0.55)]'
const navMegaNavPanelLabel =
  // Eyebrow style — same as /new footer column labels: ( CONTACT ).
  // CSS-level parens via before/after pseudo so we don't have to wrap every i18n key.
  "self-start font-[family-name:var(--font-display)] text-[11px] uppercase leading-none tracking-[0.18em] text-ink/75 dark:text-surface/75 mb-8 -ml-[0.04em] before:content-['(_'] after:content-['_)']"
const navMegaNavPanelList =
  'mb-0 flex w-full list-none flex-col items-stretch justify-start gap-x-0 gap-y-1 p-0'
const navMegaNavPanelLink =
  'inline-flex flex-col items-start justify-start border-0 py-1 -ml-[0.04em] text-ink dark:text-surface ' +
  'font-[family-name:var(--font-display)] text-[clamp(1.25rem,1.75vw,1.75rem)] font-bold capitalize leading-[1.15] tracking-[-0.02em]'
const navMegaNavPanelLinkText = 'sc-text-link'
const navMegaNavPanelLinkDesc =
  'mt-1 font-[family-name:var(--font-display)] text-[11px] tracking-[0.18em] uppercase text-ink/75 dark:text-surface/75'
const navMegaNavBarAction = 'list-none max-[992px]:flex-1 max-[992px]:w-full'

/*
 * The phone layout as a media query: everything below 992px, where the desktop
 * rules begin, with no width left between the two. The menu script asks the
 * browser this rather than comparing window.innerWidth: that is a whole number,
 * so at a zoomed width such as 991.5px the script would decide on a rounded
 * figure while the stylesheet uses the real one.
 *
 * Written the way the production build writes the phone classes above, not in
 * the range syntax Tailwind emits: Safari before 16.4 cannot parse a range, so
 * there the query would never match and a phone would run the desktop script.
 */
const PHONE_QUERY = 'not all and (min-width: 992px)'
function DropdownGuides() {
  return (
    <div aria-hidden className="sc-dropdown-guides pointer-events-none absolute inset-y-0 hidden min-[992px]:block">
      <GuideLines />
    </div>
  )
}

function ChevronDownIcon() {
  // Unified caret: heroicons chevron-down everywhere (menu, footer, lang switcher).
  return <ChevronDownMini className={cn(navMegaNavBarLinkIcon, navMegaNavBarLinkIconDropdown)} />
}

function BackIcon() {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" width="100%" viewBox="0 0 20 20" fill="none" className={navMegaNavBarLinkIcon}>
      <path d="M11.6665 6.6665L8.33317 9.99984L11.6665 13.3332" stroke="currentColor" strokeWidth="1.25" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  )
}


export default function ChromeNav({ dropdown = false, languages = defaultLanguages, links, columns, home = '#', name = 'Home', email, primary, secondary }: ChromeOptions) {
  const navRef = useRef<HTMLElement>(null)
  const { t, locale, lh, pathname, handleLanguageChange, names } = useChromeLanguage(languages.locales, languages.defaultLocale)
  const menuColumns: NonNullable<ChromeOptions['columns']> = columns ?? t.nav.columns
  const [scrolled, setScrolled] = useState(false)
  const [field, setField] = useState('original')
  useLayoutEffect(() => {
    const nav = navRef.current
    function sync() {
      const opening = Array.from(document.querySelectorAll('main section, [data-section-background] > section, .component-preview > section')).find(el => !nav?.contains(el))
      const surface = opening?.closest('[data-section-background], [data-section-tone]') ?? nav?.closest('[data-section-background], [data-section-tone]')
      if (opening && nav) {
        // The opening section already resolves the project's theme, background and foreground.
        nav.style.setProperty('--opening-ink', getComputedStyle(opening).color)
      } else {
        nav?.style.removeProperty('--opening-ink')
      }
      setField(surface?.getAttribute('data-section-background') || (opening?.classList.contains('dark') ? 'dark' : surface?.getAttribute('data-section-tone')) || 'original')
    }
    sync()
    const observer = new MutationObserver(sync)
    observer.observe(document.body,{subtree:true,childList:true,attributes:true,attributeFilter:['data-section-background','data-section-tone','data-page-theme','data-preview-theme','class']})
    return () => observer.disconnect()
  }, [pathname])
  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 10)
    onScroll()
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])

  useEffect(() => {
    const nav = navRef.current
    if (!nav) return

    const DUR = {
      bgMorph: 0.4,
      contentIn: 0.3,
      contentOut: 0.2,
      stagger: 0.25,
      backdropIn: 0.3,
      backdropOut: 0.2,
      openScale: 0.35,
      closeScale: 0.25,
    }
    const HOVER_ENTER = 120
    const HOVER_LEAVE = 150
    const phone = window.matchMedia(PHONE_QUERY)

    const menuWrap: HTMLElement = nav.querySelector<HTMLElement>('[data-menu-wrap]') || nav
    const _navList = nav.querySelector<HTMLElement>('[data-nav-list]')
    const _dropWrapper = nav.querySelector<HTMLElement>('[data-dropdown-wrapper]')
    const _dropContainer = nav.querySelector<HTMLElement>('[data-dropdown-container]')
    const _backdrop = nav.querySelector<HTMLElement>('[data-menu-backdrop]')
    const _burger = nav.querySelector<HTMLElement>('[data-burger-toggle]')
    const _backBtn = nav.querySelector<HTMLElement>('[data-mobile-back]')
    const _logos = nav.querySelectorAll<HTMLElement>('[data-menu-logo]')

    if (!_navList || !_dropWrapper || !_dropContainer || !_backdrop || !_burger || !_backBtn || _logos.length === 0)
      return

    const navList = _navList
    const dropWrapper = _dropWrapper
    const dropContainer = _dropContainer
    const backdrop = _backdrop
    const burger = _burger
    const backBtn = _backBtn
    const logos = Array.from(_logos)
    const toggles = Array.from(nav.querySelectorAll<HTMLElement>('[data-dropdown-toggle]'))
    const panels = Array.from(nav.querySelectorAll<HTMLElement>('[data-nav-content]'))
    const [lineTop,lineMid,lineBot] = ['top','mid','bot'].map(
      (id) => nav.querySelector<HTMLElement>(`[data-burger-line='${id}']`)
    )

    const state = {
      isOpen: false,
      activePanel: null as string | null,
      activePanelIndex: -1,
      isMobile: phone.matches,
      mobileMenuOpen: false,
      mobilePanelActive: null as string | null,
      hoverTimer: null as ReturnType<typeof setTimeout> | null,
      leaveTimer: null as ReturnType<typeof setTimeout> | null,
      tl: null as gsap.core.Timeline | null,
      mobileTl: null as gsap.core.Timeline | null,
      mobilePanelTl: null as gsap.core.Timeline | null,
    }

    const getPanel = (name: string) => nav.querySelector<HTMLElement>(`[data-nav-content="${name}"]`)
    const getToggle = (name: string) => nav.querySelector<HTMLElement>(`[data-dropdown-toggle="${name}"]`)
    const getFade = (el: Element) => el.querySelectorAll<HTMLElement>('[data-menu-fade]')
    const getNavItems = () => navList.querySelectorAll<HTMLElement>('[data-nav-list-item]')
    const getIndex = (name: string) => toggles.indexOf(getToggle(name)!)
    const stagger = (n: number) => (n <= 1 ? 0 : { amount: DUR.stagger })

    function clearTimers() {
      if (state.hoverTimer) clearTimeout(state.hoverTimer)
      if (state.leaveTimer) clearTimeout(state.leaveTimer)
      state.hoverTimer = state.leaveTimer = null
    }

    function killTl(key: 'tl' | 'mobileTl' | 'mobilePanelTl') {
      if (state[key]) { (state[key] as gsap.core.Timeline).kill(); state[key] = null }
    }

    function killDropdown() {
      killTl('tl')
      gsap.killTweensOf(dropContainer)
      gsap.killTweensOf(backdrop)
      panels.forEach((p) => { gsap.killTweensOf(p); gsap.killTweensOf(getFade(p)) })
    }

    function killMobile() {
      killTl('mobileTl')
      gsap.killTweensOf([navList,lineTop,lineMid,lineBot])
    }

    function killMobilePanel() {
      killTl('mobilePanelTl')
      gsap.killTweensOf(getNavItems())
      gsap.killTweensOf([backBtn,...logos])
      panels.forEach((p) => { gsap.killTweensOf(p); gsap.killTweensOf(getFade(p)) })
    }

    function resetToggles() {
      toggles.forEach((t) => t.setAttribute('aria-expanded', 'false'))
    }

    function resetDesktop() {
      panels.forEach((p) => {
        gsap.set(p, { visibility: 'hidden', opacity: 0, pointerEvents: 'none', xPercent: 0 })
        gsap.set(getFade(p), { autoAlpha: 0, x: 0, y: 0 })
      })
      gsap.set(dropContainer, { height: 0 })
      gsap.set(backdrop, { autoAlpha: 0 })
      menuWrap.setAttribute('data-menu-open', 'false')
      resetToggles()
    }

    function setupMobile() {
      panels.forEach((p) => {
        gsap.set(p, { autoAlpha: 0, xPercent: 0, visibility: 'visible', pointerEvents: 'none' })
        gsap.set(getFade(p), { xPercent: 20, autoAlpha: 0 })
      })
      gsap.set(getNavItems(), { xPercent: 0, y: 0, autoAlpha: 1 })
      gsap.set(navList, { autoAlpha: 0, x: 0 })
      gsap.set(backBtn, { autoAlpha: 0 })
      gsap.set(logos, { autoAlpha: 1, pointerEvents: 'auto' })
      gsap.set(dropContainer, { clearProps: 'height' })
      gsap.set(backdrop, { autoAlpha: 0 })
    }

    function measurePanel(name: string) {
      const el = getPanel(name)
      if (!el) return 0
      const s = el.style
      const prev = [s.visibility,s.opacity,s.pointerEvents]
      Object.assign(s, { visibility: 'visible', opacity: '0', pointerEvents: 'none' })
      const h = el.getBoundingClientRect().height
      ;[s.visibility,s.opacity,s.pointerEvents] = prev
      return h
    }

    function openDropdown(panelName: string) {
      if (state.isOpen && state.activePanel === panelName) return
      if (state.isOpen) return switchPanel(state.activePanel!, panelName)

      const height = measurePanel(panelName)
      if (!height) return

      killDropdown()
      resetDesktop()

      const el = getPanel(panelName)
      const fade = getFade(el!)
      const toggle = getToggle(panelName)

      state.isOpen = true
      state.activePanel = panelName
      state.activePanelIndex = getIndex(panelName)
      menuWrap.setAttribute('data-menu-open', 'true')
      if (toggle) toggle.setAttribute('aria-expanded', 'true')

      gsap.set(dropContainer, { height: 0 })

      const tl = gsap.timeline()
      state.tl = tl
      tl.to(backdrop, { autoAlpha: 1, duration: DUR.backdropIn, ease: 'power2.out' }, 0)
      tl.to(dropContainer, { height, duration: DUR.openScale, ease: 'power3.out' }, 0)
      tl.set(el!, { visibility: 'visible', opacity: 1, pointerEvents: 'auto' }, 0.05)
      if (fade.length) {
        tl.fromTo(fade,
          { autoAlpha: 0, y: 8 },
          { autoAlpha: 1, y: 0, duration: DUR.contentIn, stagger: stagger(fade.length), ease: 'power3.out' },
          0.1
        )
      }
    }

    function closeDropdown() {
      if (!state.isOpen) return
      const el = getPanel(state.activePanel!)
      const fade = el ? getFade(el) : []

      killDropdown()

      const tl = gsap.timeline({
        onComplete() {
          state.isOpen = false
          state.activePanel = null
          state.activePanelIndex = -1
          state.tl = null
          resetDesktop()
        },
      })
      state.tl = tl
      if (fade.length) tl.to(fade, { autoAlpha: 0, y: -4, duration: DUR.contentOut * 0.7, ease: 'power2.in' }, 0)
      tl.to(dropContainer, { height: 0, duration: DUR.closeScale, ease: 'power2.in' }, 0.05)
      tl.to(backdrop, { autoAlpha: 0, duration: DUR.backdropOut, ease: 'power2.out' }, 0)
      if (el) tl.set(el, { visibility: 'hidden', opacity: 0, pointerEvents: 'none' })
    }

    function switchPanel(fromName: string, toName: string) {
      const dir = getIndex(toName) > getIndex(fromName) ? 1 : -1
      const fromEl = getPanel(fromName)
      const toEl = getPanel(toName)
      if (!fromEl || !toEl) return

      const fromFade = getFade(fromEl)
      const toFade = getFade(toEl)
      const toHeight = measurePanel(toName)
      if (!toHeight) return

      killDropdown()

      panels.forEach((p) => {
        gsap.set(p, { visibility: 'hidden', opacity: 0, pointerEvents: 'none', xPercent: 0 })
        gsap.set(getFade(p), { autoAlpha: 0, x: 0, y: 0 })
      })
      gsap.set(fromEl, { visibility: 'visible', opacity: 1, pointerEvents: 'auto', x: 0 })
      if (fromFade.length) gsap.set(fromFade, { autoAlpha: 1, x: 0, y: 0 })
      gsap.set(backdrop, { autoAlpha: 1 })

      const toToggle = getToggle(toName)
      state.activePanel = toName
      state.activePanelIndex = getIndex(toName)
      resetToggles()
      if (toToggle) toToggle.setAttribute('aria-expanded', 'true')

      const xOut = dir * -30
      const xIn = dir * 30
      const tl = gsap.timeline()
      state.tl = tl

      if (fromFade.length) tl.to(fromFade, { autoAlpha: 0, x: xOut, duration: DUR.contentOut, ease: 'power2.in' }, 0)
      tl.set(fromEl, { visibility: 'hidden', opacity: 0, pointerEvents: 'none', xPercent: 0 }, DUR.contentOut)
      if (fromFade.length) tl.set(fromFade, { x: 0 }, DUR.contentOut)
      tl.to(dropContainer, { height: toHeight, duration: DUR.bgMorph, ease: 'power3.out' }, 0.05)
      tl.set(toEl, { visibility: 'visible', opacity: 1, pointerEvents: 'auto', xPercent: 0 }, DUR.contentOut * 0.5)
      if (toFade.length) {
        tl.fromTo(toFade,
          { autoAlpha: 0, x: xIn },
          { autoAlpha: 1, x: 0, duration: DUR.contentIn, stagger: stagger(toFade.length), ease: 'power3.out' },
          DUR.contentOut * 0.6
        )
      }
    }

    function handleToggleEnter(e: MouseEvent) {
      if (state.isMobile) return
      const name = (e.currentTarget as HTMLElement).getAttribute('data-dropdown-toggle')
      if (!name) return
      if (state.leaveTimer) { clearTimeout(state.leaveTimer); state.leaveTimer = null }
      if (state.hoverTimer) clearTimeout(state.hoverTimer)
      state.hoverTimer = setTimeout(() => openDropdown(name), state.isOpen ? 0 : HOVER_ENTER)
    }

    function handleToggleLeave() {
      if (state.isMobile) return
      if (state.hoverTimer) { clearTimeout(state.hoverTimer); state.hoverTimer = null }
      state.leaveTimer = setTimeout(closeDropdown, HOVER_LEAVE)
    }

    function handleWrapperEnter() {
      if (state.isMobile) return
      if (state.leaveTimer) { clearTimeout(state.leaveTimer); state.leaveTimer = null }
    }

    function handleWrapperLeave() {
      if (state.isMobile) return
      state.leaveTimer = setTimeout(closeDropdown, HOVER_LEAVE)
    }

    function handleEscape(e: KeyboardEvent) {
      if (e.key !== 'Escape') return
      if (state.isMobile) {
        state.mobilePanelActive ? closeMobilePanel() : state.mobileMenuOpen && closeMobileMenu()
        return
      }
      if (state.isOpen) {
        const t = getToggle(state.activePanel!)
        closeDropdown()
        if (t) t.focus()
      }
    }

    function handleDocClick(e: MouseEvent) {
      if (state.isMobile || !state.isOpen) return
      if (!(e.target as HTMLElement).closest('[data-menu-wrap]')) closeDropdown()
    }

    /**
     * A link inside the panel closes it.
     *
     * Without this the dropdown was dismissed by three things — a click
     * outside, Escape, and the cursor leaving — and following a link was none
     * of them: the page scrolled to the anchor while the panel stayed open on
     * top of it until the reader moved the mouse. On a same-page anchor, which
     * is what this menu is mostly made of, that is every time.
     *
     * Closing does not interfere with the navigation. The anchor is followed by
     * the browser (and by Lenis, where it runs) on the same click; this only
     * animates the panel out of the way of what the reader just asked to see.
     */
    function handlePanelClick(e: MouseEvent) {
      if (!(e.target as HTMLElement).closest('a')) return
      if (state.isMobile) closeMobileMenu()
      else if (state.isOpen) closeDropdown()
    }

    function focusFirstLink(panelName: string) {
      setTimeout(() => {
        const el = getPanel(panelName)
        if (!el) return
        const link = el.querySelector<HTMLElement>('a')
        if (!link) return
        gsap.set(link, { visibility: 'visible' })
        link.focus()
      }, 80)
    }

    function handleKeydownOnToggle(e: KeyboardEvent) {
      if (state.isMobile) return
      const name = (e.currentTarget as HTMLElement).getAttribute('data-dropdown-toggle')!

      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault()
        if (state.isOpen && state.activePanel === name) closeDropdown()
        else { openDropdown(name); focusFirstLink(name) }
        return
      }
      if (e.key === 'ArrowDown') {
        e.preventDefault()
        if (!state.isOpen || state.activePanel !== name) openDropdown(name)
        focusFirstLink(name)
      }
      if (e.key === 'Tab' && !e.shiftKey && state.isOpen && state.activePanel === name) {
        e.preventDefault()
        const link = getPanel(name)?.querySelector<HTMLElement>('a')
        if (link) link.focus()
      }
    }

    function handleKeydownInPanel(e: KeyboardEvent) {
      if (state.isMobile || !state.isOpen) return
      const el = getPanel(state.activePanel!)
      if (!el) return

      const links = Array.from(el.querySelectorAll<HTMLElement>('a'))
      const idx = links.indexOf(document.activeElement as HTMLElement)

      if (e.key === 'ArrowDown') {
        e.preventDefault()
        links[(idx + 1) % links.length].focus()
      }
      if (e.key === 'ArrowUp') {
        e.preventDefault()
        if (idx <= 0) { const t = getToggle(state.activePanel!); if (t) t.focus() }
        else links[idx - 1].focus()
      }
      if (e.key === 'Tab' && !e.shiftKey && idx === links.length - 1) {
        e.preventDefault()
        const curIdx = toggles.indexOf(getToggle(state.activePanel!)!)
        const next = curIdx < toggles.length - 1 ? toggles[curIdx + 1] : null
        closeDropdown()
        if (next) next.focus()
      }
      if (e.key === 'Tab' && e.shiftKey && idx === 0) {
        e.preventDefault()
        const t = getToggle(state.activePanel!)
        if (t) t.focus()
      }
    }

    function animateBurger(toX: boolean) {
      const tl = gsap.timeline({ defaults: { ease: 'power2.inOut' } })
      if (toX) {
        tl.to(lineTop, { y: '0.3125em', duration: 0.15 }, 0)
        tl.to(lineBot, { y: '-0.3125em', duration: 0.15 }, 0)
        tl.to(lineMid, { autoAlpha: 0, duration: 0.1 }, 0.1)
        tl.to(lineTop, { rotation: 45, duration: 0.2 }, 0.15)
        tl.to(lineBot, { rotation: -45, duration: 0.2 }, 0.15)
      } else {
        tl.to(lineTop, { rotation: 0, duration: 0.2 }, 0)
        tl.to(lineBot, { rotation: 0, duration: 0.2 }, 0)
        tl.to(lineTop, { y: 0, duration: 0.15 }, 0.15)
        tl.to(lineBot, { y: 0, duration: 0.15 }, 0.15)
        tl.to(lineMid, { autoAlpha: 1, duration: 0.1 }, 0.15)
      }
      return tl
    }

    function openMobileMenu() {
      killMobile()
      state.mobileMenuOpen = true
      menuWrap.setAttribute('data-menu-open', 'true')
      burger.setAttribute('aria-expanded', 'true')
      document.body.style.overflow = 'hidden'

      const items = getNavItems()
      const tl = gsap.timeline()
      state.mobileTl = tl
      tl.add(animateBurger(true), 0)
      tl.to(navList, { autoAlpha: 1, duration: 0.3, ease: 'power2.out' }, 0)
      if (items.length) {
        tl.fromTo(items,
          { autoAlpha: 0, y: 12 },
          { autoAlpha: 1, y: 0, duration: 0.3, stagger: 0.04, ease: 'power3.out' },
          0.15
        )
      }
    }

    function closeMobileMenu() {
      const hadPanel = state.mobilePanelActive
      const panelEl = hadPanel ? getPanel(hadPanel) : null

      killMobile()
      killMobilePanel()

      menuWrap.setAttribute('data-menu-open', 'false')
      state.mobileMenuOpen = false
      state.mobilePanelActive = null
      burger.setAttribute('aria-expanded', 'false')

      const tl = gsap.timeline({
        onComplete() {
          document.body.style.overflow = ''
          state.mobileTl = null
          setupMobile()
        },
      })
      state.mobileTl = tl

      tl.add(animateBurger(false), 0)
      if (hadPanel && panelEl) {
        tl.to(panelEl, { autoAlpha: 0, duration: 0.3, ease: 'power2.inOut' }, 0.05)
        tl.to(backBtn, { autoAlpha: 0, duration: 0.2, ease: 'power2.in' }, 0.05)
      }
      tl.to(navList, { autoAlpha: 0, duration: 0.3, ease: 'power2.inOut' }, 0.05)
    }

    function openMobilePanel(panelName: string) {
      const el = getPanel(panelName)
      if (!el) return
      killMobilePanel()
      state.mobilePanelActive = panelName

      const navItems = getNavItems()
      const panelFade = getFade(el)

      const tl = gsap.timeline()
      state.mobilePanelTl = tl

      // Hide the full mobile brand immediately so it never stacks under the absolute Back control
      tl.set(logos, { autoAlpha: 0, pointerEvents: 'none' }, 0)

      if (navItems.length) {
        tl.to(navItems, {
          xPercent: -10, autoAlpha: 0,
          duration: 0.35, stagger: 0.03, ease: 'power2.in',
        }, 0)
      }

      tl.to(backBtn, { autoAlpha: 1, duration: 0.22, ease: 'power2.out' }, 0.02)

      tl.set(el, { autoAlpha: 1, xPercent: 0, pointerEvents: 'auto' }, 0.2)
      if (panelFade.length) {
        tl.fromTo(panelFade,
          { xPercent: 8, autoAlpha: 0 },
          { xPercent: 0, autoAlpha: 1, duration: 0.3, stagger: stagger(panelFade.length), ease: 'power3.out' },
          0.25
        )
      }
    }

    function closeMobilePanel() {
      if (!state.mobilePanelActive) return
      const el = getPanel(state.mobilePanelActive)
      if (!el) return
      killMobilePanel()

      const navItems = getNavItems()
      const panelFade = getFade(el)

      const tl = gsap.timeline({
        onComplete() { state.mobilePanelActive = null; state.mobilePanelTl = null },
      })
      state.mobilePanelTl = tl

      if (panelFade.length) {
        tl.to(el, {
          xPercent: 20, autoAlpha: 0,
          duration: 0.3, stagger: 0.02, ease: 'power2.in',
        }, 0)
      }

      tl.set(el, { autoAlpha: 0, pointerEvents: 'none' }, 0.25)

      tl.to(backBtn, { autoAlpha: 0, duration: 0.18, ease: 'power2.in' }, 0)
      tl.to(logos, { autoAlpha: 1, pointerEvents: 'auto', duration: 0.22, ease: 'power2.out' }, 0.12)

      if (navItems.length) {
        tl.fromTo(navItems,
          { xPercent: -20, autoAlpha: 0 },
          { xPercent: 0, autoAlpha: 1, duration: 0.35, stagger: 0.03, ease: 'power3.out' },
          0.25
        )
      }
    }

    function handleToggleClick(e: MouseEvent) {
      if (!state.isMobile || !state.mobileMenuOpen) return
      const name = (e.currentTarget as HTMLElement).getAttribute('data-dropdown-toggle')
      if (name) { e.preventDefault(); openMobilePanel(name) }
    }

    let resizeTimer: ReturnType<typeof setTimeout> | null = null
    let lastWidth = window.innerWidth
    function handleResize() {
      const w = window.innerWidth
      if (w === lastWidth) return
      lastWidth = w
      if (resizeTimer) clearTimeout(resizeTimer)
      resizeTimer = setTimeout(() => {
        const was = state.isMobile
        state.isMobile = phone.matches

        if (was && !state.isMobile) {
          killMobile(); killMobilePanel()
          gsap.set(navList, { clearProps: 'all' })
          gsap.set(getNavItems(), { clearProps: 'all' })
          gsap.set(backBtn, { autoAlpha: 0 })
          gsap.set(logos, { clearProps: 'all' })
          gsap.set([lineTop,lineMid,lineBot], { rotation: 0, y: 0, autoAlpha: 1 })
          burger.setAttribute('aria-expanded', 'false')
          state.mobileMenuOpen = false
          state.mobilePanelActive = null
          document.body.style.overflow = ''
          resetDesktop()
        }
        if (!was && state.isMobile) {
          killDropdown()
          state.isOpen = false; state.activePanel = null; state.activePanelIndex = -1
          clearTimers()
          menuWrap.setAttribute('data-menu-open', 'false')
          resetToggles()
          setupMobile()
        }
      }, 150)
    }

    // Bind events
    toggles.forEach((btn) => {
      btn.addEventListener('mouseenter', handleToggleEnter)
      btn.addEventListener('mouseleave', handleToggleLeave)
      btn.addEventListener('keydown', handleKeydownOnToggle as EventListener)
      btn.addEventListener('click', handleToggleClick as EventListener)
    })
    dropWrapper.addEventListener('mouseenter', handleWrapperEnter)
    dropWrapper.addEventListener('mouseleave', handleWrapperLeave)
    panels.forEach((p) => {
      p.addEventListener('keydown', handleKeydownInPanel as EventListener)
      p.addEventListener('click', handlePanelClick as EventListener)
    })
    backdrop.addEventListener('click', closeDropdown)
    document.addEventListener('keydown', handleEscape)
    document.addEventListener('click', handleDocClick as EventListener)
    burger.addEventListener('click', () => state.mobileMenuOpen ? closeMobileMenu() : openMobileMenu())
    backBtn.addEventListener('click', closeMobilePanel)
    window.addEventListener('resize', handleResize)

    // Init
    state.isMobile ? setupMobile() : resetDesktop()

    // Cleanup
    return () => {
      clearTimers()
      killDropdown()
      killMobile()
      killMobilePanel()
      if (resizeTimer) clearTimeout(resizeTimer)

      toggles.forEach((btn) => {
        btn.removeEventListener('mouseenter', handleToggleEnter)
        btn.removeEventListener('mouseleave', handleToggleLeave)
        btn.removeEventListener('keydown', handleKeydownOnToggle as EventListener)
        btn.removeEventListener('click', handleToggleClick as EventListener)
      })
      dropWrapper.removeEventListener('mouseenter', handleWrapperEnter)
      dropWrapper.removeEventListener('mouseleave', handleWrapperLeave)
      panels.forEach((p) => {
        p.removeEventListener('keydown', handleKeydownInPanel as EventListener)
        p.removeEventListener('click', handlePanelClick as EventListener)
      })
      backdrop.removeEventListener('click', closeDropdown)
      document.removeEventListener('keydown', handleEscape)
      document.removeEventListener('click', handleDocClick as EventListener)
      window.removeEventListener('resize', handleResize)
      document.body.style.overflow = ''
    }
  }, [])

  // Close mobile menu on route change
  useEffect(() => {
    const nav = navRef.current
    if (!nav) return
    const burger = nav.querySelector<HTMLElement>('[data-burger-toggle]')
    if (burger?.getAttribute('aria-expanded') === 'true') {
      burger.click()
    }
  }, [pathname])

  return (
    <nav ref={navRef} aria-label={t.nav.primaryAria} data-menu-wrap="" data-menu-open="false" data-nav-inverted="true" data-nav-field={field === 'light' ? undefined : field} data-nav-scrolled={scrolled ? 'true' : undefined} className={cn('mega-nav group', navMegaNavRoot)}>
      <div className={cn(navMegaNavBar, 'box-border w-full')}>
        <div className="mega-nav__container sc-container box-border flex h-[3.25rem] w-full shrink-0 items-center justify-between py-[0.5em]">
          <div className={cn('sc-bar', navMegaNavBarStart)}>
            {/*
              Mobile (below 992px): same order as BrandLogo — mark first, then sentence-case wordmark; burger on the right.
              Whole home link has data-menu-logo so GSAP hides the entire cluster when Back is shown (no overlap).
            */}
            <div className="mega-nav__bar-mobile-toolbar flex w-full min-w-0 items-center justify-between gap-3 min-[992px]:hidden">
              <Link
                href={lh(home)}
                data-menu-logo=""
                className={cn(navMegaNavBarLogo, 'mega-nav__bar-logo--mobile-toolbar inline-flex min-w-0 max-w-[min(100%,calc(100vw-5rem))] flex-1 items-center gap-2 text-[rgb(32,29,29)] no-underline dark:text-[#f4f4f4]')}
                aria-label={name}
              >
                <BrandLogo className="min-w-0 shrink" />
              </Link>
              <button
                type="button"
                data-burger-toggle=""
                aria-label={t.nav.toggleMenu}
                aria-expanded="false"
                className={cn(navMegaNavBurger, 'shrink-0')}
              >
                <span data-burger-line="top" className={navMegaNavBurgerLine} />
                <span data-burger-line="mid" className={navMegaNavBurgerLine} />
                <span data-burger-line="bot" className={navMegaNavBurgerLine} />
              </button>
            </div>

            <Link
              href={lh(home)}
              aria-label={name} className={cn(navMegaNavBarLogo, navMegaNavBarLogoDesktopWordmark)}
            >
              <BrandLogo />
            </Link>

            <div data-nav-list="" data-mobile-nav="" className={navMegaNavBarInner}>
              <ul className={navMegaNavBarList}>
                {dropdown && <li data-nav-list-item="">
                  <button data-dropdown-toggle="catalogue" aria-expanded="false" aria-haspopup="true" className={cn(navMegaNavBarLink, navMegaNavBarLinkDropdown)}>
                    <span className={navMegaNavBarLinkLabel}>{t.nav.menuLabel}</span>
                    <ChevronDownIcon />
                  </button>
                </li>}
                {(links ?? t.nav.items).map((item) => (
                  <li key={item.label} data-nav-list-item="">
                    <Link href={lh(item.href)} className={navMegaNavBarLink}>
                      <span className={cn(navMegaNavBarLinkLabel, 'sc-text-link')}>{item.label}</span>
                    </Link>
                  </li>
                ))}
              </ul>

              <ul data-nav-list-item="" className={cn(navMegaNavBarList, navMegaNavBarListActions)}>
                <li className={navMegaNavBarAction}>
                  <SiteActions primary={primary ?? {label:t.nav.primaryCta,href:email ? 'mailto:'+email : '#'}} secondary={secondary ?? {label:t.nav.secondaryCta,href:email ? 'mailto:'+email : '#'}} />
                </li>
                <li className={cn(navMegaNavBarAction, 'min-[992px]:ms-4 max-[992px]:basis-full max-[992px]:flex-none')}>
                  <div className="relative inline-flex items-center">
                    {/* Collapsed display: the locale's own short label + caret.
                        Same color + nav-state behavior as the main menu links. */}
                    <span
                      aria-hidden
                      className={cn(
                        'pointer-events-none inline-flex items-center gap-[0.4em] font-[family-name:var(--font-display)] text-[14px] tracking-[0.12em] uppercase',
                        'text-[rgb(32,29,29)] dark:text-[#f4f4f4] group-data-[nav-inverted=true]:text-[var(--nav-ink)] group-data-[nav-scrolled=true]:text-[rgb(32,29,29)] dark:group-data-[nav-scrolled=true]:text-[#f4f4f4] group-data-[menu-open=true]:!text-[rgb(32,29,29)] dark:group-data-[menu-open=true]:!text-[#f4f4f4]',
                      )}
                    >
                      {locale}
                      <ChevronDownMini className="h-[1em] w-[1em]" />
                    </span>
                    {/* Transparent native select on top — its dropdown lists the FULL
                        language names (like the footer); only the collapsed label is short. */}
                    <select
                      aria-label={t.nav.languageAria}
                      value={locale}
                      onChange={(e) => handleLanguageChange(e.target.value)}
                      className="absolute inset-0 h-full w-full cursor-pointer opacity-0 [&_option]:text-black [&_option]:normal-case"
                    >
                      {languages.locales.map((code) => (
                        <option key={code} value={code}>
                          {(names.of(code) ?? code).toLocaleLowerCase(locale)}
                        </option>
                      ))}
                    </select>
                  </div>
                </li>
              </ul>
            </div>

            <div data-mobile-back="" className={navMegaNavBack}>
              <button aria-label={t.nav.backToMenu} className={cn(navMegaNavBarLink, navMegaNavBarLinkBack)}>
                <BackIcon />
                <span className={navMegaNavBarLinkLabel}>{t.nav.back}</span>
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Dropdown panels */}
      <div data-dropdown-wrapper="" className={navMegaNavDropdownWrapper}>
        <div data-dropdown-container="" className={navMegaNavDropdownContainer}>
          <div data-dropdown-bg="" className={navMegaNavDropdownBg} />

          {/*
            The mega-menu panel. Columns come straight from the locale
            dictionary (`nav.columns`), so adding, reordering or renaming one is
            a data edit — four columns fill the guide grid exactly.
          */}
          <div data-panel-state="" data-nav-content="catalogue" role="region" aria-label={t.nav.menuAria} className={navMegaNavDropdownPanel}>
            <div className={navMegaNavDropdownInner}>
              <DropdownGuides />
              {/*
                Keyed by index, not by eyebrow/href: this is a template, so two
                columns may legitimately share a heading and two links may point
                at the same placeholder page. The list is static, so index keys
                are stable.
              */}
              {menuColumns.map((col, colIndex) => (
                <div key={colIndex} className={cn(navMegaNavPanelCol, col.tinted && navMegaNavPanelColColored)}>
                  <span data-menu-fade="" className={cn(navMegaNavPanelLabel, col.tinted && navMegaNavPanelColColoredLabel)}>
                    {col.eyebrow}
                  </span>
                  <ul className={navMegaNavPanelList}>
                    {col.links.map((link, linkIndex) => (
                      <li key={linkIndex} data-menu-fade="">
                        <Link
                          href={lh(link.href)}
                          className={cn(navMegaNavPanelLink, col.tinted && navMegaNavPanelColColoredLink)}
                        >
                          <span className={navMegaNavPanelLinkText}>{link.label}</span>
                          {link.note && <span className={navMegaNavPanelLinkDesc}>{link.note}</span>}
                        </Link>
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
          </div>

        </div>
      </div>

      <div data-menu-backdrop="" className={navMegaNavBackdrop} />

    </nav>
  )
}
