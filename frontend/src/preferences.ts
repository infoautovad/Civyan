export type ThemeName = 'light' | 'dark'

export function readTheme(storage?: Pick<Storage, 'getItem'>): ThemeName {
  try {
    return (storage ?? window.localStorage).getItem('civyan.theme') === 'light' ? 'light' : 'dark'
  } catch {
    return 'dark'
  }
}

export function writeTheme(theme: ThemeName) {
  try {
    window.localStorage.setItem('civyan.theme', theme)
  } catch {
    /* preference is optional */
  }
}
