import { Hct, TonalPalette, argbFromHex, hexFromArgb } from '@material/material-color-utilities'

const presets = [
  ['Blue', '#3B63D6'],
  ['Violet', '#7A4FD0'],
  ['Emerald', '#0E7C5A'],
  ['Coral', '#D95F3D'],
  ['Amber', '#B67A0A'],
  ['Rose', '#C13F6E'],
  ['Teal', '#0F7A88'],
  ['Graphite', '#4C5568'],
]

const tone = (p, t) => hexFromArgb(p.tone(t))

function palettes(seed) {
  const source = Hct.fromInt(argbFromHex(seed))
  const chroma =
    source.chroma < 20 ? Math.max(6, source.chroma) : Math.min(72, Math.max(48, source.chroma))
  const primary = TonalPalette.fromHueAndChroma(source.hue, chroma)
  const secondaryChroma =
    source.chroma < 20 ? Math.max(4, source.chroma * 0.6) : Math.max(18, chroma * 0.36)
  return {
    hue: source.hue,
    chroma,
    primary,
    secondary: TonalPalette.fromHueAndChroma(source.hue, secondaryChroma),
    tertiary: TonalPalette.fromHueAndChroma(source.hue, Math.max(10, chroma * 0.6)),
    neutral: TonalPalette.fromHueAndChroma(258, 2),
    neutralVariant: TonalPalette.fromHueAndChroma(258, 6),
    error: TonalPalette.fromHueAndChroma(25, 84),
  }
}

function roles(seed, dark) {
  const p = palettes(seed)
  if (dark) {
    return {
      surface: tone(p.neutral, 6),
      onSurface: tone(p.neutral, 90),
      surfaceHigh: tone(p.neutral, 17),
      surfaceHighest: tone(p.neutral, 22),
      surfaceLow: tone(p.neutral, 10),
      onSurfaceVariant: tone(p.neutralVariant, 80),
      primary: tone(p.primary, 80),
      onPrimary: tone(p.primary, 20),
      primaryContainer: tone(p.primary, 30),
      onPrimaryContainer: tone(p.primary, 90),
      secondaryContainer: tone(p.secondary, 30),
      onSecondaryContainer: tone(p.secondary, 90),
      tertiaryContainer: tone(p.tertiary, 30),
      onTertiaryContainer: tone(p.tertiary, 90),
      error: tone(p.error, 80),
      onError: tone(p.error, 20),
      errorContainer: tone(p.error, 30),
      onErrorContainer: tone(p.error, 90),
    }
  }
  return {
    surface: tone(p.neutral, 98),
    onSurface: tone(p.neutral, 10),
    surfaceHigh: tone(p.neutral, 92),
    surfaceHighest: tone(p.neutral, 90),
    surfaceLow: tone(p.neutral, 96),
    onSurfaceVariant: tone(p.neutralVariant, 30),
    primary: tone(p.primary, 40),
    onPrimary: tone(p.primary, 100),
    primaryContainer: tone(p.primary, 90),
    onPrimaryContainer: tone(p.primary, 10),
    secondaryContainer: tone(p.secondary, 90),
    onSecondaryContainer: tone(p.secondary, 10),
    tertiaryContainer: tone(p.tertiary, 85),
    onTertiaryContainer: tone(p.tertiary, 10),
    error: tone(p.error, 40),
    onError: tone(p.error, 100),
    errorContainer: tone(p.error, 90),
    onErrorContainer: tone(p.error, 10),
  }
}

function luminance(hex) {
  const raw = hex.replace('#', '')
  const channels = [0, 2, 4].map(i => parseInt(raw.slice(i, i + 2), 16) / 255)
  const linear = channels.map(c => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4))
  return 0.2126 * linear[0] + 0.7152 * linear[1] + 0.0722 * linear[2]
}

function ratio(a, b) {
  const l1 = luminance(a)
  const l2 = luminance(b)
  const [hi, lo] = l1 > l2 ? [l1, l2] : [l2, l1]
  return (hi + 0.05) / (lo + 0.05)
}

const checks = [
  ['primary', 'onPrimary', 4.5],
  ['primaryContainer', 'onPrimaryContainer', 4.5],
  ['secondaryContainer', 'onSecondaryContainer', 4.5],
  ['tertiaryContainer', 'onTertiaryContainer', 4.5],
  ['errorContainer', 'onErrorContainer', 4.5],
  ['surface', 'onSurface', 4.5],
  ['surfaceHigh', 'onSurface', 4.5],
  ['surfaceHigh', 'onSurfaceVariant', 4.5],
  ['surfaceHighest', 'onSurface', 4.5],
  ['surfaceLow', 'onSurface', 4.5],
]

let failures = 0
for (const [name, seed] of presets) {
  for (const dark of [false, true]) {
    const r = roles(seed, dark)
    const bad = checks.filter(([bg, fg, min]) => ratio(r[bg], r[fg]) < min)
    const primaryOnSurface = ratio(r.primary, r.surface)
    console.log(
      `${name.padEnd(9)} ${dark ? 'dark ' : 'light'} hue=${palettes(seed).hue.toFixed(0).padStart(3)} ` +
        `primary=${r.primary} surface=${r.surface} primary/surface=${primaryOnSurface.toFixed(2)}` +
        (bad.length ? ` FAIL: ${bad.map(([bg, fg]) => `${bg}/${fg} ${ratio(r[bg], r[fg]).toFixed(2)}`).join(', ')}` : ' ok'),
    )
    failures += bad.length
  }
}
console.log(failures ? `\n${failures} failures` : '\nAll contrast checks passed')
