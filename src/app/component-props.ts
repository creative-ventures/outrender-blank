import type { Locale } from '@/locales/registry'

/** Content for a placed component, keyed by its locale-independent page, instance and locale. */
const placements: Record<string, Record<string, Record<string, Record<string, unknown>>>> = {}

export function componentProps(page: string, instance: string, locale: Locale) {
  return placements[page]?.[instance]?.[locale]
}
