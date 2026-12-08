'use client'

import './site-actions.css'

function rollLabel(event) {
  const button = event.currentTarget
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return
  const labels = button.querySelectorAll('.arc-label')
  labels.forEach((label, index) => {
    label.getAnimations().forEach(animation => animation.cancel())
    label.animate([
      { transform: index ? 'rotate(-20deg)' : 'rotate(0deg)' },
      { transform: index ? 'rotate(0deg)' : 'rotate(20deg)' },
    ], {
      duration: 500,
      delay: index * 75,
      easing: 'cubic-bezier(.625,.05,0,1)',
      fill: 'both',
    })
  })
}

function ArcAction({ label, href, rank }) {
  const pivot = Math.min(10000, 460 + label.length * 180)
  return (
    <a className={'site-arc ' + rank} href={href} style={{ '--arc-pivot': pivot + '%' }}
      onPointerEnter={event => { if (event.pointerType !== 'touch') rollLabel(event) }}
      onFocus={event => { if (event.currentTarget.matches(':focus-visible')) rollLabel(event) }}>
      <span className="arc-window">
        <span className="arc-label">{label}</span>
        <span className="arc-label" aria-hidden="true">{label}</span>
      </span>
    </a>
  )
}

function BubbleArrow() {
  return <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
    <path d="M18 8v10H8m10 0L5 5" />
  </svg>
}

function QuietAction({ href, label }) {
  return <a className="site-quiet magnetic-link" href={href} data-magnetic-cursor-target="">
    <span className="magnetic-link__inner"><span className="sc-action-label">{label}</span>
      <svg aria-hidden="true" viewBox="0 0 12 12" fill="none" stroke="currentColor"><path d="m4 2 4 4-4 4" /></svg>
    </span>
    <span className="site-quiet-fill" data-magnetic-cursor-bg="" />
  </a>
}

function BubbleAction({ href, label }) {
  return <a className="site-bubble" href={href}>
    <i aria-hidden="true"><BubbleArrow /></i><strong>{label}</strong><i aria-hidden="true"><BubbleArrow /></i>
  </a>
}

function ActionPair({ primary, secondary, mobile = false }) {
  const primaryLabel = mobile ? primary.mobileLabel ?? primary.label : primary.label
  const secondaryLabel = mobile ? secondary?.mobileLabel ?? secondary?.label : secondary?.label
  const primaryBubble = <BubbleAction href={primary.href} label={primaryLabel} />
  const secondaryBubble = secondary && <QuietAction href={secondary.href} label={secondaryLabel} />
  const primaryArc = <ArcAction href={primary.href} label={primaryLabel} rank="primary" />
  const secondaryArc = secondary && <ArcAction href={secondary.href} label={secondaryLabel} rank="secondary" />

  return <div className={mobile ? 'site-actions site-actions--mobile' : 'site-actions site-actions--desktop'}>
    <div className="site-bubble-actions">
      {mobile ? <>{primaryBubble}{secondaryBubble}</> : <>{secondaryBubble}{primaryBubble}</>}
    </div>
    <div className="site-arc-actions">
      {mobile ? <>{primaryArc}{secondaryArc}</> : <>{secondaryArc}{primaryArc}</>}
    </div>
  </div>
}

export default function SiteActions({ primary, secondary }) {
  return <>
    <ActionPair primary={primary} secondary={secondary} />
    <ActionPair primary={primary} secondary={secondary} mobile />
  </>
}
