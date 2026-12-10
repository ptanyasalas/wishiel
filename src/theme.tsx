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
import { Hct, TonalPalette, argbFromHex, hexFromArgb } from '@material/material-color-utilities'

export type ThemeMode = 'light' | 'dark' | 'system'
export type ResolvedMode = 'light' | 'dark'

export type AccentPreset = { id: string; name: string; color: string }

export const ACCENT_PRESETS: AccentPreset[] = [
  { id: 'blue', name: 'Blue', color: '#3B63D6' },
  { id: 'violet', name: 'Violet', color: '#7A4FD0' },
  { id: 'emerald', name: 'Emerald', color: '#0E7C5A' },
  { id: 'coral', name: 'Coral', color: '#D95F3D' },
  { id: 'amber', name: 'Amber', color: '#B67A0A' },
  { id: 'rose', name: 'Rose', color: '#C13F6E' },
  { id: 'teal', name: 'Teal', color: '#0F7A88' },
  { id: 'graphite', name: 'Graphite', color: '#4C5568' },
]

const DEFAULT_ACCENT = ACCENT_PRESETS[0].color
const ACCENT_KEY = 'wishiel.accent'
const MODE_KEY = 'wishiel.theme-mode'

/**
 * Surfaces use a cool, almost-neutral ramp instead of being tinted by the
 * accent. Warm accents (coral, amber) used to turn every panel brown in dark
 * mode; keeping neutrals still lets the accent stay saturated and clean.
 */
const NEUTRAL_HUE = 258
const NEUTRAL_CHROMA = 2
const NEUTRAL_VARIANT_CHROMA = 6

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

export type SchemePalettes = {
  primary: TonalPalette
  secondary: TonalPalette
  tertiary: TonalPalette
  neutral: TonalPalette
  neutralVariant: TonalPalette
  error: TonalPalette
}

export type BuiltScheme = {
  roles: Record<string, string>
  palettes: SchemePalettes
}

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

function primaryPalette(accent: string): TonalPalette {
  const source = Hct.fromInt(argbFromHex(normalizeHex(accent)))
  // Keep every accent generously saturated, but let deliberately grey seeds
  // (Graphite) stay grey instead of being pushed into a different hue.
  const chroma =
    source.chroma < 20
      ? Math.max(6, source.chroma)
      : Math.min(72, Math.max(48, source.chroma))
  return TonalPalette.fromHueAndChroma(source.hue, chroma)
}

function buildPalettes(accent: string): SchemePalettes {
  const source = Hct.fromInt(argbFromHex(normalizeHex(accent)))
  const primary = primaryPalette(accent)
  const secondaryChroma =
    source.chroma < 20 ? Math.max(4, source.chroma * 0.6) : Math.max(18, primary.chroma * 0.36)
  return {
    primary,
    secondary: TonalPalette.fromHueAndChroma(source.hue, secondaryChroma),
    // Tertiary stays on the accent hue on purpose: no off-hue greens or
    // oranges leaking into an otherwise monochromatic palette.
    tertiary: TonalPalette.fromHueAndChroma(source.hue, Math.max(10, primary.chroma * 0.6)),
    neutral: TonalPalette.fromHueAndChroma(NEUTRAL_HUE, NEUTRAL_CHROMA),
    neutralVariant: TonalPalette.fromHueAndChroma(NEUTRAL_HUE, NEUTRAL_VARIANT_CHROMA),
    error: TonalPalette.fromHueAndChroma(25, 84),
  }
}

function tone(palette: TonalPalette, value: number): string {
  return hexFromArgb(palette.tone(value))
}

/**
 * Builds a complete M3 role set from one accent.
 *
 * `primary`, `primary-container`, `secondary`, and `tertiary` all share the
 * seed hue and only differ in tone/chroma, which is what keeps a picked accent
 * reading as one clean colour family instead of a mixed palette.
 */
export function buildScheme(accent: string, dark: boolean): BuiltScheme {
  const p = buildPalettes(accent)
  const roles: Record<string, string> = dark
    ? {
        primary: tone(p.primary, 80),
        'on-primary': tone(p.primary, 20),
        'primary-container': tone(p.primary, 30),
        'on-primary-container': tone(p.primary, 90),
        'primary-fixed': tone(p.primary, 90),
        'primary-fixed-dim': tone(p.primary, 80),
        'on-primary-fixed': tone(p.primary, 10),
        'on-primary-fixed-variant': tone(p.primary, 30),
        secondary: tone(p.secondary, 80),
        'on-secondary': tone(p.secondary, 20),
        'secondary-container': tone(p.secondary, 30),
        'on-secondary-container': tone(p.secondary, 90),
        'secondary-fixed': tone(p.secondary, 90),
        'secondary-fixed-dim': tone(p.secondary, 80),
        'on-secondary-fixed': tone(p.secondary, 10),
        'on-secondary-fixed-variant': tone(p.secondary, 30),
        tertiary: tone(p.tertiary, 80),
        'on-tertiary': tone(p.tertiary, 20),
        'tertiary-container': tone(p.tertiary, 30),
        'on-tertiary-container': tone(p.tertiary, 90),
        error: tone(p.error, 80),
        'on-error': tone(p.error, 20),
        'error-container': tone(p.error, 30),
        'on-error-container': tone(p.error, 90),
        background: tone(p.neutral, 6),
        'on-background': tone(p.neutral, 90),
        surface: tone(p.neutral, 6),
        'on-surface': tone(p.neutral, 90),
        'surface-variant': tone(p.neutralVariant, 30),
        'on-surface-variant': tone(p.neutralVariant, 80),
        'surface-dim': tone(p.neutral, 6),
        'surface-bright': tone(p.neutral, 24),
        'surface-container-lowest': tone(p.neutral, 4),
        'surface-container-low': tone(p.neutral, 10),
        'surface-container': tone(p.neutral, 12),
        'surface-container-high': tone(p.neutral, 17),
        'surface-container-highest': tone(p.neutral, 22),
        'inverse-surface': tone(p.neutral, 90),
        'inverse-on-surface': tone(p.neutral, 20),
        'inverse-primary': tone(p.primary, 40),
        outline: tone(p.neutralVariant, 60),
        'outline-variant': tone(p.neutralVariant, 30),
        shadow: '#000000',
        scrim: '#000000',
        'surface-tint': tone(p.primary, 80),
      }
    : {
        primary: tone(p.primary, 40),
        'on-primary': tone(p.primary, 100),
        'primary-container': tone(p.primary, 90),
        'on-primary-container': tone(p.primary, 10),
        'primary-fixed': tone(p.primary, 90),
        'primary-fixed-dim': tone(p.primary, 80),
        'on-primary-fixed': tone(p.primary, 10),
        'on-primary-fixed-variant': tone(p.primary, 30),
        secondary: tone(p.secondary, 40),
        'on-secondary': tone(p.secondary, 100),
        'secondary-container': tone(p.secondary, 90),
        'on-secondary-container': tone(p.secondary, 10),
        'secondary-fixed': tone(p.secondary, 90),
        'secondary-fixed-dim': tone(p.secondary, 80),
        'on-secondary-fixed': tone(p.secondary, 10),
        'on-secondary-fixed-variant': tone(p.secondary, 30),
        tertiary: tone(p.tertiary, 30),
        'on-tertiary': tone(p.tertiary, 100),
        'tertiary-container': tone(p.tertiary, 85),
        'on-tertiary-container': tone(p.tertiary, 10),
        error: tone(p.error, 40),
        'on-error': tone(p.error, 100),
        'error-container': tone(p.error, 90),
        'on-error-container': tone(p.error, 10),
        background: tone(p.neutral, 99),
        'on-background': tone(p.neutral, 10),
        surface: tone(p.neutral, 98),
        'on-surface': tone(p.neutral, 10),
        'surface-variant': tone(p.neutralVariant, 90),
        'on-surface-variant': tone(p.neutralVariant, 30),
        'surface-dim': tone(p.neutral, 87),
        'surface-bright': tone(p.neutral, 98),
        'surface-container-lowest': tone(p.neutral, 100),
        'surface-container-low': tone(p.neutral, 96),
        'surface-container': tone(p.neutral, 94),
        'surface-container-high': tone(p.neutral, 92),
        'surface-container-highest': tone(p.neutral, 90),
        'inverse-surface': tone(p.neutral, 20),
        'inverse-on-surface': tone(p.neutral, 95),
        'inverse-primary': tone(p.primary, 80),
        outline: tone(p.neutralVariant, 50),
        'outline-variant': tone(p.neutralVariant, 82),
        shadow: '#000000',
        scrim: '#000000',
        'surface-tint': tone(p.primary, 40),
      }

  return { roles, palettes: p }
}

/** Three preview tones (light, vivid, deep) with an identical hue. */
export function accentPreview(accent: string): { light: string; main: string; deep: string } {
  const palette = primaryPalette(accent)
  return {
    light: tone(palette, 82),
    main: tone(palette, 52),
    deep: tone(palette, 28),
  }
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

function applyTheme(accent: string, dark: boolean) {
  const root = document.documentElement
  const scheme = buildScheme(accent, dark)
  const style = root.style

  for (const [role, value] of Object.entries(scheme.roles)) {
    style.setProperty(`--md-sys-color-${role}`, value)
  }

  const palettes: Array<[string, TonalPalette]> = [
    ['primary', scheme.palettes.primary],
    ['secondary', scheme.palettes.secondary],
    ['tertiary', scheme.palettes.tertiary],
    ['neutral', scheme.palettes.neutral],
    ['neutral-variant', scheme.palettes.neutralVariant],
    ['error', scheme.palettes.error],
  ]
  const tones = [0, 5, 10, 20, 30, 40, 50, 60, 70, 80, 90, 95, 99, 100]
  for (const [name, palette] of palettes) {
    for (const value of tones) {
      style.setProperty(`--md-ref-palette-${name}-${value}`, tone(palette, value))
    }
  }

  root.dataset.theme = dark ? 'dark' : 'light'
  root.style.colorScheme = dark ? 'dark' : 'light'
  style.setProperty('--wishiel-accent-seed', normalizeHex(accent))
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', scheme.roles.surface)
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
