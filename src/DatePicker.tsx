import { useEffect, useMemo, useState } from 'react'
import { createPortal } from 'react-dom'
import { motion } from 'motion/react'
import { ChevronLeft, ChevronRight } from './icons'
import { today } from './model'
import { useI18n } from './i18n'
import { spring, springSoft } from './ui'

const pad = (value: number) => String(value).padStart(2, '0')
const isoOf = (date: Date) =>
  `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`

function monthStart(iso?: string) {
  if (iso) {
    const [year, month] = iso.split('-').map(Number)
    if (year && month) return new Date(year, month - 1, 1, 12)
  }
  const now = new Date()
  return new Date(now.getFullYear(), now.getMonth(), 1, 12)
}

export function DatePicker({
  value,
  max,
  onSelect,
  onClose,
}: {
  value: string
  max?: string
  onSelect: (iso: string) => void
  onClose: () => void
}) {
  const { t, locale } = useI18n()
  const [view, setView] = useState(() => monthStart(value))
  const current = today()

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [onClose])

  const monthLabel = useMemo(
    () =>
      new Intl.DateTimeFormat(locale, { month: 'long', year: 'numeric' }).format(
        new Date(view.getFullYear(), view.getMonth(), 1, 12),
      ),
    [locale, view],
  )

  const weekdays = useMemo(() => {
    return Array.from({ length: 7 }, (_, index) =>
      new Intl.DateTimeFormat(locale, { weekday: 'narrow' }).format(
        new Date(2024, 0, 1 + index, 12),
      ),
    )
  }, [locale])

  const cells = useMemo(() => {
    const first = new Date(view.getFullYear(), view.getMonth(), 1, 12)
    const offset = (first.getDay() + 6) % 7
    const start = new Date(view.getFullYear(), view.getMonth(), 1 - offset, 12)
    return Array.from({ length: 42 }, (_, index) => {
      const date = new Date(
        start.getFullYear(),
        start.getMonth(),
        start.getDate() + index,
        12,
      )
      return {
        date,
        iso: isoOf(date),
        inMonth: date.getMonth() === view.getMonth(),
      }
    })
  }, [view])

  const shift = (amount: number) => {
    setView(new Date(view.getFullYear(), view.getMonth() + amount, 1, 12))
  }

  const fullLabel = (date: Date) =>
    new Intl.DateTimeFormat(locale, { dateStyle: 'full' }).format(date)

  const pick = (iso: string) => {
    onSelect(iso)
    onClose()
  }

  return createPortal(
    <motion.div
      className="date-backdrop"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.16 }}
      onMouseDown={event => {
        if (event.target === event.currentTarget) onClose()
      }}
    >
      <motion.section
        className="date-dialog"
        role="dialog"
        aria-modal="true"
        aria-label={t('Select date')}
        initial={{ opacity: 0, scale: 0.92, y: 18 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.96, y: 12 }}
        transition={springSoft}
      >
        <div className="date-dialog__title">{t('Select date')}</div>

        <div className="date-dialog__nav">
          <button
            type="button"
            className="date-nav-button"
            aria-label={t('Previous month')}
            onClick={() => shift(-1)}
          >
            <ChevronLeft size={22} />
          </button>
          <span className="date-dialog__month">{monthLabel}</span>
          <button
            type="button"
            className="date-nav-button"
            aria-label={t('Next month')}
            onClick={() => shift(1)}
          >
            <ChevronRight size={22} />
          </button>
        </div>

        <div className="date-weekdays" aria-hidden="true">
          {weekdays.map((day, index) => (
            <span key={index}>{day}</span>
          ))}
        </div>

        <div className="date-grid">
          {cells.map(cell => {
            const selected = cell.iso === value
            const isToday = cell.iso === current
            const disabled = !!max && cell.iso > max
            return (
              <button
                type="button"
                key={cell.iso}
                disabled={disabled}
                aria-label={fullLabel(cell.date)}
                aria-pressed={selected}
                className={[
                  'date-cell',
                  cell.inMonth ? '' : 'is-outside',
                  isToday ? 'is-today' : '',
                  selected ? 'is-selected' : '',
                ]
                  .filter(Boolean)
                  .join(' ')}
                onClick={() => pick(cell.iso)}
              >
                {cell.date.getDate()}
              </button>
            )
          })}
        </div>

        <div className="date-dialog__actions">
          <button type="button" className="date-action" onClick={() => pick('')}>
            {t('Clear')}
          </button>
          <div>
            <button type="button" className="date-action" onClick={onClose}>
              {t('Cancel')}
            </button>
            <motion.button
              type="button"
              className="date-action date-action--filled"
              whileTap={{ scale: 0.96 }}
              transition={spring}
              onClick={() => pick(current)}
            >
              {t('Today')}
            </motion.button>
          </div>
        </div>
      </motion.section>
    </motion.div>,
    document.body,
  )
}
