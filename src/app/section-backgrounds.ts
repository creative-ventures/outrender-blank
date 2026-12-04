export const sectionBackgrounds = ['white', 'black', 'primary', 'accent', 'surface', 'image'] as const
export type SectionBackground = (typeof sectionBackgrounds)[number]
