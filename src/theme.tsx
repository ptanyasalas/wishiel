import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useLayoutEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react'
import {
  Hct,
  MaterialDynamicColors,
  SchemeTonalSpot,
  argbFromHex,
  hexFromArgb,
  type DynamicColor,
} from '@material/material-color-utilities'

export type ThemeMode = 'light' | 'dark' | 'system'
export type ResolvedMode = 'light' | 'dark'

export type AccentPreset = { id: string; name: string; color: string }

export const ACCENT_PRESETS: AccentPreset[] = [
  { id: 'coral', name: 'Coral', color: '#C76B45' },
  { id: 'lavender', name: 'Lavender', color: '#7C5CBF' },
  { id: 'sage', name: 'Sage', color: '#527A5C' },
  { id: 'ocean', name: 'Ocean', color: '#2F6D8C' },
  { id: 'rose', name: 'Rose', color: '#B34B72' },
  { id: 'amber', name: 'Amber', color: '#A9771B' },
  { id: 'teal', name: 'Teal', color: '#187A74' },
  { id: 'graphite', name: 'Graphite', color: '#4C5568' },
]

const DEFAULT_ACCENT = ACCENT_PRESETS[0].color
const ACCENT_KEY = 'wishiel.accent'
const MODE_KEY = 'wishiel.theme-mode'

type ThemeContextValue = {
  accent: string
  setAccent: (value: string) => void
  mode: ThemeMode
  setMode: (value: ThemeMode) => void
  resolvedMode: ResolvedMode
  toggleMode: () => void
  isCustomAccent: boolean
  resetAccent: () => void
}

const ThemeContext = createContext<ThemeContextValue | null>(null)

const colors = new MaterialDynamicColors()

/** M3 color roles exposed as `--md-sys-color-*` custom properties. */
const COLOR_ROLES: Array<[string, DynamicColor]> = [
  ['primary', colors.primary()],
  ['on-primary', colors.onPrimary()],
  ['primary-container', colors.primaryContainer()],
  ['on-primary-container', colors.onPrimaryContainer()],
  ['primary-fixed', colors.primaryFixed()],
  ['primary-fixed-dim', colors.primaryFixedDim()],
  ['on-primary-fixed', colors.onPrimaryFixed()],
  ['on-primary-fixed-variant', colors.onPrimaryFixedVariant()],
  ['secondary', colors.secondary()],
  ['on-secondary', colors.onSecondary()],
  ['secondary-container', colors.secondaryContainer()],
  ['on-secondary-container', colors.onSecondaryContainer()],
  ['tertiary', colors.tertiary()],
  ['on-tertiary', colors.onTertiary()],
  ['tertiary-container', colors.tertiaryContainer()],
  ['on-tertiary-container', colors.onTertiaryContainer()],
  ['error', colors.error()],
  ['on-error', colors.onError()],
  ['error-container', colors.errorContainer()],
  ['on-error-container', colors.onErrorContainer()],
  ['background', colors.background()],
  ['on-background', colors.onBackground()],
  ['surface', colors.surface()],
  ['on-surface', colors.onSurface()],
  ['surface-variant', colors.surfaceVariant()],
  ['on-surface-variant', colors.onSurfaceVariant()],
  ['surface-dim', colors.surfaceDim()],
  ['surface-bright', colors.surfaceBright()],
  ['surface-container-lowest', colors.surfaceContainerLowest()],
  ['surface-container-low', colors.surfaceContainerLow()],
  ['surface-container', colors.surfaceContainer()],
  ['surface-container-high', colors.surfaceContainerHigh()],
  ['surface-container-highest', colors.surfaceContainerHighest()],
  ['inverse-surface', colors.inverseSurface()],
  ['inverse-on-surface', colors.inverseOnSurface()],
  ['inverse-primary', colors.inversePrimary()],
  ['outline', colors.outline()],
  ['outline-variant', colors.outlineVariant()],
  ['shadow', colors.shadow()],
  ['scrim', colors.scrim()],
  ['surface-tint', colors.surfaceTint()],
]

const TONES = [0, 5, 10, 20, 30, 40, 50, 60, 70, 80, 90, 95, 99, 100] as const

function normalizeHex(value: string): string {
  const raw = value.trim().replace(/^#/, '')
  if (/^[0-9a-fA-F]{3}$/.test(raw)) {
    return `#${raw
      .split('')
      .map(char => char + char)
      .join('')
      .toUpperCase()}`
  }
  if (/^[0-9a-fA-F]{6}$/.test(raw)) return `#${raw.toUpperCase()}`
  return DEFAULT_ACCENT
}

function readStoredAccent(): string {
  try {
    const value = window.localStorage.getItem(ACCENT_KEY)
    return value ? normalizeHex(value) : DEFAULT_ACCENT
  } catch {
    return DEFAULT_ACCENT
  }
}

function readStoredMode(): ThemeMode {
  try {
    const value = window.localStorage.getItem(MODE_KEY)
    return value === 'light' || value === 'dark' || value === 'system' ? value : 'system'
  } catch {
    return 'system'
  }
}

function prefersDark(): boolean {
  return typeof window !== 'undefined' && window.matchMedia('(prefers-color-scheme: dark)').matches
}

/**
 * Generates a complete M3 tonal scheme for one accent and one brightness.
 *
 * `SchemeTonalSpot` keeps the primary ramp on the accent's own hue, so the
 * colour people pick is the colour they see. (`SchemeExpressive` rotates the
 * primary hue by 240°, which made a coral accent render as lavender.)
 */
export function buildScheme(accent: string, dark: boolean) {
  const source = Hct.fromInt(argbFromHex(normalizeHex(accent)))
  return new SchemeTonalSpot(source, dark, 0)
}

function applyTheme(accent: string, dark: boolean) {
  const root = document.documentElement
  const scheme = buildScheme(accent, dark)
  const style = root.style

  for (const [role, color] of COLOR_ROLES) {
    style.setProperty(`--md-sys-color-${role}`, hexFromArgb(color.getArgb(scheme)))
  }

  const palettes: Array<[string, typeof scheme.primaryPalette]> = [
    ['primary', scheme.primaryPalette],
    ['secondary', scheme.secondaryPalette],
    ['tertiary', scheme.tertiaryPalette],
    ['neutral', scheme.neutralPalette],
    ['neutral-variant', scheme.neutralVariantPalette],
    ['error', scheme.errorPalette],
  ]
  for (const [name, palette] of palettes) {
    for (const tone of TONES) {
      style.setProperty(`--md-ref-palette-${name}-${tone}`, hexFromArgb(palette.tone(tone)))
    }
  }

  const surface = hexFromArgb(scheme.surface)
  root.dataset.theme = dark ? 'dark' : 'light'
  root.style.colorScheme = dark ? 'dark' : 'light'
  style.setProperty('--wishiel-accent-seed', normalizeHex(accent))
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', surface)
}

export function ThemeProvider({ children }: { children: ReactNode }) {
  const [accent, setAccentState] = useState(readStoredAccent)
  const [mode, setModeState] = useState<ThemeMode>(readStoredMode)
  const [systemDark, setSystemDark] = useState(prefersDark)

  useEffect(() => {
    const media = window.matchMedia('(prefers-color-scheme: dark)')
    const listener = (event: MediaQueryListEvent) => setSystemDark(event.matches)
    media.addEventListener('change', listener)
    return () => media.removeEventListener('change', listener)
  }, [])

  const resolvedMode: ResolvedMode = mode === 'system' ? (systemDark ? 'dark' : 'light') : mode

  useLayoutEffect(() => {
    applyTheme(accent, resolvedMode === 'dark')
  }, [accent, resolvedMode])

  const setAccent = useCallback((value: string) => {
    const next = normalizeHex(value)
    setAccentState(next)
    try {
      window.localStorage.setItem(ACCENT_KEY, next)
    } catch {
      /* Storage can be unavailable in private mode; the theme still applies. */
    }
  }, [])

  const setMode = useCallback((value: ThemeMode) => {
    setModeState(value)
    try {
      window.localStorage.setItem(MODE_KEY, value)
    } catch {
      /* no-op */
    }
  }, [])

  const resetAccent = useCallback(() => setAccent(DEFAULT_ACCENT), [setAccent])
  const toggleMode = useCallback(
    () => setMode(resolvedMode === 'dark' ? 'light' : 'dark'),
    [resolvedMode, setMode],
  )

  const value = useMemo<ThemeContextValue>(
    () => ({
      accent,
      setAccent,
      mode,
      setMode,
      resolvedMode,
      toggleMode,
      isCustomAccent: !ACCENT_PRESETS.some(preset => preset.color.toUpperCase() === accent),
      resetAccent,
    }),
    [accent, mode, resetAccent, resolvedMode, setAccent, setMode, toggleMode],
  )

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>
}

export function useTheme(): ThemeContextValue {
  const context = useContext(ThemeContext)
  if (!context) throw new Error('useTheme must be used inside ThemeProvider')
  return context
}
