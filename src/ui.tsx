import {
  useCallback,
  useEffect,
  useId,
  useLayoutEffect,
  useRef,
  useState,
  type ButtonHTMLAttributes,
  type CSSProperties,
  type ReactNode,
} from 'react'
import { createPortal } from 'react-dom'
import { AnimatePresence, motion, type HTMLMotionProps } from 'motion/react'
import { Check, ChevronDown } from 'lucide-react'

export const spring = { type: 'spring', stiffness: 520, damping: 34, mass: 0.7 } as const
export const springSoft = { type: 'spring', stiffness: 260, damping: 30, mass: 0.9 } as const
export const springBouncy = { type: 'spring', stiffness: 420, damping: 22, mass: 0.8 } as const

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
      whileTap={{ scale: 0.965 }}
      transition={spring}
      {...props}
    >
      {children}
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
    <span className="brand-mark" style={{ width: size, height: size }} aria-hidden="true">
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
}

type SegmentedProps<T extends string> = {
  value: T
  options: Array<SegmentedOption<T>>
  onChange: (value: T) => void
  ariaLabel: string
  layoutId?: string
  className?: string
}

export function Segmented<T extends string>({
  value,
  options,
  onChange,
  ariaLabel,
  layoutId,
  className = '',
}: SegmentedProps<T>) {
  const generatedId = useId()
  const indicatorId = layoutId ?? `segmented-${generatedId}`
  return (
    <div className={`m3-segmented ${className}`.trim()} role="radiogroup" aria-label={ariaLabel}>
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
                {selected && <Check size={17} />}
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
        <ChevronDown size={16} className={open ? 'chevron open' : 'chevron'} />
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

export type AccentSwatchStyle = CSSProperties & { '--swatch-color': string }
