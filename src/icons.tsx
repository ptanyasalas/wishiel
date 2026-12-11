import type { CSSProperties, ReactNode } from 'react'

export type IconName = string

type IconProps = {
  name: string
  size?: number
  className?: string
  filled?: boolean
  title?: string
  style?: CSSProperties
  'aria-hidden'?: boolean
}

/**
 * Material Symbols Rounded. The variable font exposes the FILL axis, so the
 * same glyph is used for idle (FILL 0) and active (FILL 1) navigation states.
 */
export function Icon({ name, size = 20, className = '', filled = false, title, style }: IconProps) {
  return (
    <span
      className={`material-symbols-rounded m3-icon ${filled ? 'is-filled' : ''} ${className}`.trim()}
      style={{
        fontSize: size,
        width: size,
        height: size,
        fontVariationSettings: `'FILL' ${filled ? 1 : 0}, 'wght' 500, 'GRAD' 0, 'opsz' 24`,
        ...style,
      }}
      aria-hidden={title ? undefined : true}
      aria-label={title}
      role={title ? 'img' : undefined}
      title={title}
    >
      {name}
    </span>
  )
}

type SymbolProps = {
  size?: number
  className?: string
  filled?: boolean
  strokeWidth?: number
  title?: string
}

function symbol(name: string, displayName: string) {
  const Component = ({ size, className, filled, title }: SymbolProps) => (
    <Icon name={name} size={size} className={className} filled={filled} title={title} />
  )
  Component.displayName = displayName
  return Component
}

/* Compatibility wrappers: the app was written against Lucide, these map each
   name onto the equivalent official Material Symbol. */
export const Archive = symbol('archive', 'Archive')
export const Award = symbol('workspace_premium', 'Award')
export const CalendarDays = symbol('calendar_month', 'CalendarDays')
export const Check = symbol('check', 'Check')
export const CircleHelp = symbol('help', 'CircleHelp')
export const Clock3 = symbol('schedule', 'Clock3')
export const Download = symbol('download', 'Download')
export const ExternalLink = symbol('open_in_new', 'ExternalLink')
export const Heart = symbol('favorite', 'Heart')
export const ImagePlus = symbol('add_photo_alternate', 'ImagePlus')
export const LayoutGrid = symbol('grid_view', 'LayoutGrid')
export const List = symbol('view_list', 'List')
export const Monitor = symbol('desktop_windows', 'Monitor')
export const Moon = symbol('dark_mode', 'Moon')
export const MoreHorizontal = symbol('more_horiz', 'MoreHorizontal')
export const PanelLeftClose = symbol('left_panel_close', 'PanelLeftClose')
export const PanelLeftOpen = symbol('left_panel_open', 'PanelLeftOpen')
export const Plus = symbol('add', 'Plus')
export const RotateCcw = symbol('restart_alt', 'RotateCcw')
export const Search = symbol('search', 'Search')
export const Settings = symbol('settings', 'Settings')
export const SlidersHorizontal = symbol('tune', 'SlidersHorizontal')
export const Sparkles = symbol('auto_awesome', 'Sparkles')
export const Sun = symbol('light_mode', 'Sun')
export const Trash2 = symbol('delete', 'Trash2')
export const Upload = symbol('upload', 'Upload')
export const X = symbol('close', 'X')
export const CheckCircle = symbol('check_circle', 'CheckCircle')
export const ChevronDown = symbol('keyboard_arrow_down', 'ChevronDown')
export const ChevronLeft = symbol('chevron_left', 'ChevronLeft')
export const ChevronRight = symbol('chevron_right', 'ChevronRight')

const coverAliases: Record<string, string> = {
  heart: 'favorite',
  star: 'star',
  sparkles: 'auto_awesome',
  'book-open': 'menu_book',
  book: 'menu_book',
  headphones: 'headphones',
  'gamepad-2': 'sports_esports',
  game: 'sports_esports',
  camera: 'photo_camera',
  coffee: 'local_cafe',
  laptop: 'laptop_mac',
  music: 'music_note',
  plane: 'flight',
  travel: 'flight',
  gift: 'card_giftcard',
  'flower-2': 'local_florist',
  flower: 'local_florist',
  bike: 'pedal_bike',
  ticket: 'confirmation_number',
  watch: 'watch',
  sofa: 'chair',
  armchair: 'chair',
  smartphone: 'smartphone',
  tv: 'tv',
  shirt: 'checkroom',
  dog: 'pets',
  cat: 'pets',
  home: 'home',
  dumbbell: 'fitness_center',
  utensils: 'restaurant',
  'shopping-bag': 'shopping_bag',
  'shopping-cart': 'shopping_cart',
  gem: 'diamond',
  palette: 'palette',
  'graduation-cap': 'school',
  briefcase: 'work',
  'piggy-bank': 'savings',
  banknote: 'payments',
  wallet: 'account_balance_wallet',
  car: 'directions_car',
  baby: 'child_care',
  'paw-print': 'pets',
  'tree-pine': 'park',
  mountain: 'landscape',
}

/** Curated picker set; every entry is a valid Material Symbols name. */
export const iconNames: IconName[] = [
  'favorite',
  'star',
  'auto_awesome',
  'menu_book',
  'headphones',
  'sports_esports',
  'photo_camera',
  'local_cafe',
  'laptop_mac',
  'music_note',
  'flight',
  'card_giftcard',
  'local_florist',
  'pedal_bike',
  'confirmation_number',
  'watch',
  'chair',
  'smartphone',
  'tv',
  'checkroom',
  'pets',
  'home',
  'fitness_center',
  'restaurant',
  'shopping_bag',
  'shopping_cart',
  'diamond',
  'palette',
  'school',
  'work',
  'savings',
  'payments',
  'account_balance_wallet',
  'flight_takeoff',
  'train',
  'directions_car',
  'child_care',
  'park',
  'landscape',
  'coffee_maker',
  'cake',
  'icecream',
  'ramen_dining',
  'wine_bar',
  'beach_access',
  'sailing',
  'hiking',
  'camping',
  'sports_tennis',
  'sports_basketball',
  'sports_soccer',
  'skateboarding',
  'surfing',
  'snowboarding',
  'pool',
  'spa',
  'self_improvement',
  'psychology',
  'science',
  'biotech',
  'rocket_launch',
  'public',
  'lightbulb',
  'bolt',
  'recycling',
  'build',
  'handyman',
  'photo_library',
  'videocam',
  'speaker',
  'keyboard',
  'mouse',
  'tablet_mac',
  'print',
  'bookmark',
  'sticky_note_2',
  'edit_note',
  'celebration',
  'redeem',
  'storefront',
  'sell',
  'loyalty',
  'travel_explore',
  'map',
  'explore',
  'museum',
  'theater_comedy',
  'sports_bar',
  'nightlife',
]

const coverSet = new Set(iconNames)

export function resolveSymbol(name?: string): string {
  if (!name) return 'favorite'
  const slug = name.trim().toLowerCase()
  if (coverSet.has(slug)) return slug
  if (coverAliases[slug]) return coverAliases[slug]
  const underscored = slug.replace(/-/g, '_')
  if (coverSet.has(underscored)) return underscored
  return 'favorite'
}

type DynamicIconProps = {
  name?: string
  size?: number
  strokeWidth?: number
  filled?: boolean
  fallback?: () => ReactNode
}

export function DynamicIcon({ name, size = 24, filled = true }: DynamicIconProps) {
  return <Icon name={resolveSymbol(name)} size={size} filled={filled} />
}
