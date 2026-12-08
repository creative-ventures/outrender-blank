type LogoDesign = {
  logos?: { lockup?: string }
  wordmark?: { source: string; generate: boolean; registered: boolean } | null
}

export function showsRegisteredMark(design: LogoDesign, defaultLockup: string) {
  const options = design.wordmark
  const source = options?.source ?? (design.logos?.lockup || defaultLockup)
  return (options?.generate || source === defaultLockup) && (options?.registered ?? true)
}
