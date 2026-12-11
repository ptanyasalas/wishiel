import type { Translate } from './i18n'

export type Status = 'active' | 'discarded' | 'achieved'
export type Language = 'en' | 'es' | 'ca'
export type DateFormat = 'dmy' | 'mdy' | 'ymd'
export type Currency = 'EUR' | 'USD' | 'GBP' | 'CHF' | 'JPY'

export type Wish = {
  id: string
  name: string
  category: string
  notes: string
  url: string
  targetDate: string
  price: string
  createdAt: string
  status: Status
  endedAt?: string
  image?: string
  imageName?: string
  coverIcon?: string
  coverColor?: string
}

export type PaletteName = 'paper' | 'slate' | 'sage' | 'lilac' | 'custom'
export type ColorSet = { background: string; text: string; highlight: string }
export type Preferences = {
  theme: 'light' | 'dark'
  palette: PaletteName
  customColors: { light: ColorSet; dark: ColorSet }
  sort: 'newest' | 'oldest' | 'name' | 'target'
  view: 'cards' | 'list'
  language: Language
  dateFormat: DateFormat
  currency: Currency
}
export type Achievement = {
  id: string
  wishId: string
  wishName: string
  milestone: 7 | 30 | 180 | 365
  unlockedAt: string
}
export type AppData = {
  wishes: Wish[]
  categories: string[]
  preferences: Preferences
  achievements: Achievement[]
}

export const defaults: AppData = {
  wishes: [],
  categories: ['Tech', 'Home', 'Books', 'Style', 'Experiences', 'Other'],
  preferences: {
    theme: 'light',
    palette: 'paper',
    customColors: {
      light: { background: '#f5f4f0', text: '#292822', highlight: '#c76b45' },
      dark: { background: '#191a18', text: '#eeefe9', highlight: '#e08a66' },
    },
    sort: 'newest',
    view: 'cards',
    language: 'en',
    dateFormat: 'dmy',
    currency: 'EUR',
  },
  achievements: [],
}

export const DATE_FORMAT_OPTIONS: ReadonlyArray<{ value: DateFormat; label: string }> = [
  { value: 'dmy', label: 'DD/MM/YYYY' },
  { value: 'mdy', label: 'MM/DD/YYYY' },
  { value: 'ymd', label: 'YYYY-MM-DD' },
]

export const CURRENCY_OPTIONS: ReadonlyArray<{ value: Currency; symbol: string; label: string }> = [
  { value: 'EUR', symbol: '€', label: 'Euro (€)' },
  { value: 'USD', symbol: '$', label: 'US dollar ($)' },
  { value: 'GBP', symbol: '£', label: 'British pound (£)' },
  { value: 'CHF', symbol: 'CHF', label: 'Swiss franc (CHF)' },
  { value: 'JPY', symbol: '¥', label: 'Japanese yen (¥)' },
]

export function currencySymbol(currency: Currency): string {
  return CURRENCY_OPTIONS.find(option => option.value === currency)?.symbol ?? '€'
}

const pad = (value: number) => String(value).padStart(2, '0')

export function today() {
  const date = new Date()
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`
}

export function daysBetween(start: string, end = today()) {
  const a = new Date(start + 'T12:00:00')
  const b = new Date(end + 'T12:00:00')
  return Math.max(0, Math.floor((b.getTime() - a.getTime()) / 86400000))
}

export function datePattern(format: DateFormat): string {
  return DATE_FORMAT_OPTIONS.find(option => option.value === format)?.label ?? 'DD/MM/YYYY'
}

/** ISO (YYYY-MM-DD) to the user's selected display format. */
export function formatDate(iso: string, format: DateFormat): string {
  if (!iso) return ''
  const [year, month, day] = iso.split('-')
  if (!year || !month || !day) return iso
  if (format === 'mdy') return `${month}/${day}/${year}`
  if (format === 'ymd') return `${year}-${month}-${day}`
  return `${day}/${month}/${year}`
}

/** Parses the user's typed date using the selected format and returns ISO. */
export function parseDate(value: string, format: DateFormat): string | undefined {
  const parts = value.trim().split(/[\/.-]/)
  if (parts.length !== 3) return
  let year: string
  let month: string
  let day: string
  if (format === 'ymd') {
    ;[year, month, day] = parts
  } else if (format === 'mdy') {
    ;[month, day, year] = parts
  } else {
    ;[day, month, year] = parts
  }
  if (!/^\d{4}$/.test(year) || !/^\d{1,2}$/.test(month) || !/^\d{1,2}$/.test(day)) return
  const date = new Date(Number(year), Number(month) - 1, Number(day), 12)
  if (
    date.getFullYear() !== Number(year) ||
    date.getMonth() !== Number(month) - 1 ||
    date.getDate() !== Number(day)
  ) {
    return
  }
  return `${year}-${pad(Number(month))}-${pad(Number(day))}`
}

export const dateLabel = (iso: string, format: DateFormat) => formatDate(iso, format)
export const shortDate = (iso: string, format: DateFormat) => formatDate(iso, format)

export function durationLabel(days: number, t: Translate) {
  if (days < 30) return t(days === 1 ? '{n} day' : '{n} days', { n: days })
  const months = Math.floor(days / 30)
  if (days < 365) return t(months === 1 ? '{n} month' : '{n} months', { n: months })
  const years = Math.floor(days / 365)
  const monthsLeft = Math.floor((days % 365) / 30)
  return (
    t(years === 1 ? '{n} year' : '{n} years', { n: years }) +
    (monthsLeft ? ` ${t('{n} mo', { n: monthsLeft })}` : '')
  )
}

export function targetLabel(iso: string, t: Translate) {
  const n = Math.round(
    (new Date(iso + 'T12:00:00').getTime() - new Date(today() + 'T12:00:00').getTime()) / 86400000,
  )
  if (n === 0) return t('Due today')
  return n > 0 ? t('{n} days remaining', { n }) : t('{n} days ago', { n: Math.abs(n) })
}

/** Price helpers keep only the amount so the currency always comes from settings. */
export function amountValue(price: string): string {
  if (!price) return ''
  return price.replace(/[^\d,.-]/g, '').trim()
}

export function priceNumber(price: string): number | undefined {
  let raw = amountValue(price).replace(/\s/g, '')
  if (!raw) return
  const comma = raw.lastIndexOf(',')
  const dot = raw.lastIndexOf('.')
  if (comma > -1 && dot > -1) {
    raw = comma > dot ? raw.replace(/\./g, '').replace(',', '.') : raw.replace(/,/g, '')
  } else if (comma > -1) {
    const parts = raw.split(',')
    raw = `${parts.length > 2 ? parts.slice(0, -1).join('') : parts[0]}.${parts[parts.length - 1]}`
  } else if (dot > -1) {
    const parts = raw.split('.')
    if (parts.length > 2) raw = `${parts.slice(0, -1).join('')}.${parts[parts.length - 1]}`
  }
  const value = Number(raw)
  return Number.isFinite(value) ? value : undefined
}

export function formatPrice(price: string, currency: Currency, locale: string): string {
  const value = priceNumber(price)
  if (value === undefined) return ''
  return new Intl.NumberFormat(locale, {
    style: 'currency',
    currency,
    currencyDisplay: 'narrowSymbol',
    maximumFractionDigits: Number.isInteger(value) ? 0 : 2,
  }).format(value)
}
