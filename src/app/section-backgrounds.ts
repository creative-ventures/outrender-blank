export const sectionBackgrounds = ['white', 'black', 'primary', 'accent', 'surface', 'image'] as const
export type SectionBackground = (typeof sectionBackgrounds)[number]


export type ImageForeground = 'light' | 'dark'
export type SectionImage = { src: string; overlay?: string; opacity?: number }

export function imageForeground(value: unknown): ImageForeground | undefined {
  return value === 'light' || value === 'dark' ? value : undefined
}

export function sectionImage(value: unknown): SectionImage | undefined {
  if (typeof value !== 'object' || value === null || !('src' in value) ||
      typeof value.src !== 'string' || value.src.trim() === '') return
  const overlay = 'overlay' in value && typeof value.overlay === 'string' ? value.overlay : undefined
  const opacity = 'opacity' in value && typeof value.opacity === 'number' && Number.isFinite(value.opacity)
    ? Math.max(0, Math.min(1, value.opacity)) : undefined
  return { src: value.src, overlay, opacity }
}
