import {
  useCallback,
  useEffect,
  useId,
  useLayoutEffect,
  useRef,
  useState,
  type ButtonHTMLAttributes,
  type ReactNode,
} from 'react'
import { createPortal } from 'react-dom'
import { AnimatePresence, motion, type HTMLMotionProps } from 'motion/react'
import { Check, ChevronDown, Icon } from './icons'

export const spring = { type: 'spring', stiffness: 520, damping: 34, mass: 0.7 } as const
export const springSoft = { type: 'spring', stiffness: 260, damping: 30, mass: 0.9 } as const
export const springBouncy = { type: 'spring', stiffness: 420, damping: 22, mass: 0.8 } as const

const cookieShape =
  'M 0.5000 0.1200 A 0.1161 0.1161 0 0 1 0.6900 0.1709 A 0.1161 0.1161 0 0 1 0.8291 0.3100 A 0.1161 0.1161 0 0 1 0.8800 0.5000 A 0.1161 0.1161 0 0 1 0.8291 0.6900 A 0.1161 0.1161 0 0 1 0.6900 0.8291 A 0.1161 0.1161 0 0 1 0.5000 0.8800 A 0.1161 0.1161 0 0 1 0.3100 0.8291 A 0.1161 0.1161 0 0 1 0.1709 0.6900 A 0.1161 0.1161 0 0 1 0.1200 0.5000 A 0.1161 0.1161 0 0 1 0.1709 0.3100 A 0.1161 0.1161 0 0 1 0.3100 0.1709 A 0.1161 0.1161 0 0 1 0.5000 0.1200 Z'

const burstShape =
  'M 0.5000 0.0200 C 0.5421 0.0200 0.5697 0.1717 0.6263 0.1951 C 0.6829 0.2186 0.8096 0.1308 0.8394 0.1606 C 0.8692 0.1904 0.7814 0.3171 0.8049 0.3737 C 0.8283 0.4303 0.9800 0.4579 0.9800 0.5000 C 0.9800 0.5421 0.8283 0.5697 0.8049 0.6263 C 0.7814 0.6829 0.8692 0.8096 0.8394 0.8394 C 0.8096 0.8692 0.6829 0.7814 0.6263 0.8049 C 0.5697 0.8283 0.5421 0.9800 0.5000 0.9800 C 0.4579 0.9800 0.4303 0.8283 0.3737 0.8049 C 0.3171 0.7814 0.1904 0.8692 0.1606 0.8394 C 0.1308 0.8096 0.2186 0.6829 0.1951 0.6263 C 0.1717 0.5697 0.0200 0.5421 0.0200 0.5000 C 0.0200 0.4579 0.1717 0.4303 0.1951 0.3737 C 0.2186 0.3171 0.1308 0.1904 0.1606 0.1606 C 0.1904 0.1308 0.3171 0.2186 0.3737 0.1951 C 0.4303 0.1717 0.4579 0.0200 0.5000 0.0200 Z'

const squircleShape =
  'M 0.5000 0.0000 C 0.8800 0.0000 1.0000 0.1200 1.0000 0.5000 C 1.0000 0.8800 0.8800 1.0000 0.5000 1.0000 C 0.1200 1.0000 0.0000 0.8800 0.0000 0.5000 C 0.0000 0.1200 0.1200 0.0000 0.5000 0.0000 Z'

/**
 * Inline SVG clip paths used for the M3 Expressive organic silhouettes.
 * `objectBoundingBox` units let one definition follow any element size.
 */
export function ShapeDefs() {
  return (
    <svg className="shape-defs" aria-hidden="true" focusable="false">
      <defs>
        <clipPath id="wishiel-shape-cookie" clipPathUnits="objectBoundingBox">
          <path d={cookieShape} />
        </clipPath>
        <clipPath id="wishiel-shape-burst" clipPathUnits="objectBoundingBox">
          <path d={burstShape} />
        </clipPath>
        <clipPath id="wishiel-shape-squircle" clipPathUnits="objectBoundingBox">
          <path d={squircleShape} />
        </clipPath>
      </defs>
    </svg>
  )
}

const wavyLine = `M 0 6 Q 2.5 0 5 6 ${Array.from(
  { length: 19 },
  (_, index) => `T ${(index + 2) * 5} 6`,
).join(' ')}`

/** M3 Expressive wavy progress indicator with the classic determinate draw-in. */
export function WavyProgress({ value, label }: { value: number; label?: string }) {
  const clamped = Math.min(100, Math.max(0, value))
  return (
    <div
      className="wavy-progress"
      role="progressbar"
      aria-label={label}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={Math.round(clamped)}
    >
      <svg viewBox="0 0 100 12" preserveAspectRatio="none" aria-hidden="true">
        <path className="wavy-progress__track" d={wavyLine} />
      </svg>
      <motion.svg
        viewBox="0 0 100 12"
        preserveAspectRatio="none"
        aria-hidden="true"
        initial={{ clipPath: 'inset(0 100% 0 0)' }}
        animate={{ clipPath: `inset(0 ${100 - clamped}% 0 0)` }}
        transition={{ duration: 0.9, ease: [0.2, 0, 0, 1] }}
      >
        <path className="wavy-progress__fill-path" d={wavyLine} />
      </motion.svg>
    </div>
  )
}

type ButtonVariant = 'filled' | 'tonal' | 'elevated' | 'outlined' | 'text' | 'danger' | 'danger-quiet'
type ButtonSize = 'sm' | 'md' | 'lg'

type ButtonProps = Omit<HTMLMotionProps<'button'>, 'children'> & {
  variant?: ButtonVariant
  size?: ButtonSize
  children?: ReactNode
}

export function Button({ variant = 'tonal', size = 'md', className = '', children, ...props }: ButtonProps) {
  return (
    <motion.button
      type="button"
      className={`m3-button m3-button--${variant} m3-button--${size} ${className}`.trim()}
      whileHover={{ y: -1 }}
      whileTap={{ scale: 0.955 }}
      transition={spring}
      {...props}
    >
      {children}
    </motion.button>
  )
}

type FabProps = {
  label: string
  onClick?: () => void
  icon?: string
  className?: string
}

/** M3 Extended FAB with tonal elevation and a spring press. */
export function ExtendedFab({ label, onClick, icon = 'add', className = '' }: FabProps) {
  return (
    <motion.button
      type="button"
      className={`m3-extended-fab ${className}`.trim()}
      onClick={onClick}
      whileHover={{ y: -2 }}
      whileTap={{ scale: 0.955 }}
      transition={springBouncy}
    >
      <Icon name={icon} size={24} />
      <span>{label}</span>
    </motion.button>
  )
}

type IconButtonProps = Omit<HTMLMotionProps<'button'>, 'children'> & {
  label: string
  size?: 'sm' | 'md'
  selected?: boolean
  children: ReactNode
}

export function IconButton({ label, size = 'md', selected, className = '', children, ...props }: IconButtonProps) {
  return (
    <motion.button
      type="button"
      aria-label={label}
      title={label}
      className={`m3-icon-button m3-icon-button--${size} ${selected ? 'selected' : ''} ${className}`.trim()}
      whileTap={{ scale: 0.9 }}
      transition={spring}
      {...props}
    >
      {children}
    </motion.button>
  )
}

export function BrandMark({ size = 30 }: { size?: number }) {
  return (
    <span className="brand-mark shape-squircle" style={{ width: size, height: size }} aria-hidden="true">
      <svg viewBox="0 0 100 100" focusable="false">
        <path
          fill="currentColor"
          fillRule="evenodd"
          d="M48.5 25c1-3 3-3 4 0l5.5 18 18 5.5c3 1 3 3 0 4L58 58l-5.5 18c-1 3-3 3-4 0L43 58l-18-5.5c-3-1-3-3 0-4L43 43Z"
        />
      </svg>
    </span>
  )
}

type SegmentedOption<T extends string> = {
  value: T
  label: string
  icon?: ReactNode
  ariaLabel?: string
  badge?: ReactNode
}

type SegmentedProps<T extends string> = {
  value: T
  options: Array<SegmentedOption<T>>
  onChange: (value: T) => void
  ariaLabel: string
  layoutId?: string
  variant?: 'pill' | 'connected'
  className?: string
}

export function Segmented<T extends string>({
  value,
  options,
  onChange,
  ariaLabel,
  layoutId,
  variant = 'pill',
  className = '',
}: SegmentedProps<T>) {
  const generatedId = useId()
  const indicatorId = layoutId ?? `segmented-${generatedId}`
  return (
    <div
      className={`m3-segmented m3-segmented--${variant} ${className}`.trim()}
      role="radiogroup"
      aria-label={ariaLabel}
    >
      {options.map(option => {
        const selected = option.value === value
        return (
          <button
            key={option.value}
            type="button"
            role="radio"
            aria-checked={selected}
            aria-label={option.ariaLabel ?? option.label}
            className={`m3-segmented__item ${selected ? 'is-selected' : ''}`}
            onClick={() => onChange(option.value)}
          >
            {selected && (
              <motion.span
                layoutId={indicatorId}
                className="m3-segmented__indicator"
                transition={spring}
              />
            )}
            <span className="m3-segmented__content">
              {option.icon}
              <span className={option.icon ? 'm3-segmented__label' : undefined}>{option.label}</span>
              {option.badge !== undefined && (
                <span className="m3-segmented__badge">{option.badge}</span>
              )}
            </span>
          </button>
        )
      })}
    </div>
  )
}

type ThemedSelectProps = {
  value: string
  options: string[]
  onChange: (value: string) => void
  labels?: Record<string, string>
  ariaLabel: string
  className?: string
}

type MenuPosition = { top?: number; bottom?: number; left: number; minWidth: number; maxWidth: number }

export function ThemedSelect({ value, options, onChange, labels = {}, ariaLabel, className = '' }: ThemedSelectProps) {
  const [open, setOpen] = useState(false)
  const [position, setPosition] = useState<MenuPosition>({ left: 0, minWidth: 180, maxWidth: 280 })
  const rootRef = useRef<HTMLDivElement>(null)
  const triggerRef = useRef<HTMLButtonElement>(null)
  const menuRef = useRef<HTMLDivElement>(null)
  const listboxId = useId()

  const updatePosition = useCallback(() => {
    const trigger = triggerRef.current
    if (!trigger) return
    const rect = trigger.getBoundingClientRect()
    const viewportWidth = window.innerWidth
    const viewportHeight = window.innerHeight
    const minWidth = Math.max(rect.width, 160)
    const maxWidth = Math.max(minWidth, Math.min(300, viewportWidth - 24))
    const left = Math.min(Math.max(12, rect.left), Math.max(12, viewportWidth - maxWidth - 12))
    const estimated = Math.min(288, options.length * 44 + 16)
    const openUp = rect.bottom + estimated + 12 > viewportHeight && rect.top > estimated + 12
    setPosition({
      top: openUp ? undefined : rect.bottom + 6,
      bottom: openUp ? viewportHeight - rect.top + 6 : undefined,
      left,
      minWidth: Math.min(minWidth, maxWidth),
      maxWidth,
    })
  }, [options.length])

  const close = useCallback(() => setOpen(false), [])

  useLayoutEffect(() => {
    if (open) updatePosition()
  }, [open, updatePosition])

  useEffect(() => {
    if (!open) return
    const onPointerDown = (event: MouseEvent) => {
      const target = event.target as Node
      if (rootRef.current?.contains(target) || menuRef.current?.contains(target)) return
      close()
    }
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') close()
    }
    window.addEventListener('mousedown', onPointerDown)
    window.addEventListener('keydown', onKeyDown)
    window.addEventListener('resize', updatePosition)
    window.addEventListener('scroll', updatePosition, true)
    return () => {
      window.removeEventListener('mousedown', onPointerDown)
      window.removeEventListener('keydown', onKeyDown)
      window.removeEventListener('resize', updatePosition)
      window.removeEventListener('scroll', updatePosition, true)
    }
  }, [close, open, updatePosition])

  const menu = (
    <AnimatePresence>
      {open && (
        <motion.div
          ref={menuRef}
          id={listboxId}
          role="listbox"
          aria-label={ariaLabel}
          className="m3-menu"
          style={{
            position: 'fixed',
            top: position.top,
            bottom: position.bottom,
            left: position.left,
            minWidth: position.minWidth,
            maxWidth: position.maxWidth,
          }}
          initial={{ opacity: 0, scale: 0.94, y: position.bottom ? 8 : -6 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.96, y: position.bottom ? 6 : -4 }}
          transition={spring}
        >
          {options.map(option => {
            const selected = value === option
            return (
              <button
                key={option}
                type="button"
                role="option"
                aria-selected={selected}
                className={`m3-menu__option ${selected ? 'chosen' : ''}`}
                onClick={() => {
                  onChange(option)
                  close()
                }}
              >
                <span>{labels[option] ?? option}</span>
                {selected && <Check size={18} filled />}
              </button>
            )
          })}
        </motion.div>
      )}
    </AnimatePresence>
  )

  return (
    <div ref={rootRef} className={`themed-select ${className}`.trim()}>
      <button
        ref={triggerRef}
        type="button"
        className="themed-select-trigger"
        aria-label={ariaLabel}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={open ? listboxId : undefined}
        onClick={() => setOpen(previous => !previous)}
      >
        <span className="themed-select__value">{labels[value] ?? value}</span>
        <ChevronDown size={18} className={open ? 'chevron open' : 'chevron'} />
      </button>
      {typeof document !== 'undefined' && createPortal(menu, document.body)}
    </div>
  )
}

type ChevronButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & { label: string }

/** Small helper for buttons that only show an icon but still expose a label. */
export function IconOnlyButton({ label, className = '', children, ...props }: ChevronButtonProps) {
  return (
    <button type="button" aria-label={label} title={label} className={`bare ${className}`.trim()} {...props}>
      {children}
    </button>
  )
}
