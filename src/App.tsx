import { useEffect, useMemo, useRef, useState, type CSSProperties, type Dispatch, type ReactNode, type SetStateAction } from 'react'
import { AnimatePresence, MotionConfig, motion } from 'motion/react'
import {
  Archive,
  Award,
  CalendarDays,
  Check,
  CircleHelp,
  Clock3,
  Download,
  DynamicIcon,
  ExternalLink,
  Heart,
  Icon,
  ImagePlus,
  LayoutGrid,
  List,
  Monitor,
  Moon,
  MoreHorizontal,
  PanelLeftClose,
  PanelLeftOpen,
  Plus,
  RotateCcw,
  Search,
  Sparkles,
  Sun,
  Trash2,
  Upload,
  X,
  iconNames,
  resolveSymbol,
  type IconName,
} from './icons'
import {
  AppData,
  Achievement,
  CURRENCY_OPTIONS,
  DATE_FORMAT_OPTIONS,
  amountValue,
  currencySymbol,
  datePattern,
  defaults,
  durationLabel,
  daysBetween,
  formatDate,
  formatPrice,
  targetLabel,
  today,
  Wish,
} from './model'
import { I18nProvider, LANGUAGE_OPTIONS, createTranslator, useI18n } from './i18n'
import { DatePicker } from './DatePicker'
import { loadData, saveData } from './db'
import { downloadBackup, importZip } from './backup'
import { ACCENT_PRESETS, ThemeProvider, accentPreview, useTheme, type AccentPreset, type ThemeMode } from './theme'
import {
  BrandMark,
  Button,
  ExtendedFab,
  IconButton,
  Segmented,
  ShapeDefs,
  ThemedSelect,
  WavyProgress,
  spring,
  springBouncy,
  springSoft,
} from './ui'

type Page = 'Wishlist' | 'History' | 'Statistics' | 'Achievements' | 'Settings'
type ViewMode = 'cards' | 'list'

const nav: Array<{ name: Page; symbol: string; short?: string }> = [
  { name: 'Wishlist', symbol: 'favorite' },
  { name: 'History', symbol: 'history' },
  { name: 'Statistics', symbol: 'monitoring' },
  { name: 'Achievements', symbol: 'workspace_premium', short: 'Awards' },
  { name: 'Settings', symbol: 'settings' },
]

const popularCoverIcons: IconName[] = [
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
]
const legacyCoverIcons: Record<string, IconName> = {
  heart: 'favorite',
  star: 'star',
  sparkles: 'auto_awesome',
  'book-open': 'menu_book',
  book: 'menu_book',
  game: 'sports_esports',
  'gamepad-2': 'sports_esports',
  travel: 'flight',
  plane: 'flight',
  flower: 'local_florist',
  'flower-2': 'local_florist',
  camera: 'photo_camera',
  coffee: 'local_cafe',
  laptop: 'laptop_mac',
  music: 'music_note',
  gift: 'card_giftcard',
  bike: 'pedal_bike',
  ticket: 'confirmation_number',
}
const milestones = [7, 30, 180, 365] as const
const themeOptions: Array<{ value: ThemeMode; label: string; icon: ReactNode }> = [
  { value: 'light', label: 'Light', icon: <Sun size={16} /> },
  { value: 'dark', label: 'Dark', icon: <Moon size={16} /> },
  { value: 'system', label: 'System', icon: <Monitor size={16} /> },
]
const viewOptions: Array<{ value: ViewMode; label: string; icon: ReactNode }> = [
  { value: 'cards', label: 'Cards', icon: <LayoutGrid size={16} /> },
  { value: 'list', label: 'List', icon: <List size={17} /> },
]

function normalizeCoverIcon(name?: string): IconName {
  return resolveSymbol(legacyCoverIcons[name || ''] || name)
}

function iconLabel(name: string) {
  return name
    .split(/[-_]/)
    .map(part => part.charAt(0).toUpperCase() + part.slice(1))
    .join(' ')
}

function App() {
  return (
    <ThemeProvider>
      <MotionConfig reducedMotion="user">
        <AppShell />
      </MotionConfig>
    </ThemeProvider>
  )
}

function AppShell() {
  const [data, setData] = useState<AppData>(() => structuredClone(defaults))
  const [ready, setReady] = useState(false)
  const [calendarDay, setCalendarDay] = useState(today())
  const [page, setPage] = useState<Page>('Wishlist')
  const [collapsed, setCollapsed] = useState(false)
  const [query, setQuery] = useState('')
  const [modal, setModal] = useState<'form' | 'detail' | null>(null)
  const [selected, setSelected] = useState<Wish | null>(null)
  const [toast, setToast] = useState<{ id: number; message: string } | null>(null)
  const [filter, setFilter] = useState('All')
  const toastTimer = useRef<number | undefined>(undefined)

  const t = createTranslator(data.preferences.language)

  useEffect(() => {
    loadData().then(loaded => {
      setData(loaded)
      setReady(true)
    })
  }, [])

  useEffect(() => {
    if (!ready) return
    saveData(data).catch(() => notify(t('Could not save changes locally.')))
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [data, ready])

  useEffect(() => {
    const timer = window.setInterval(() => setCalendarDay(today()), 60_000)
    return () => window.clearInterval(timer)
  }, [])

  useEffect(() => {
    if (!ready) return
    const activeWishes = data.wishes.filter(wish => wish.status === 'active')
    const found = new Set(
      data.achievements.map(achievement => `${achievement.wishId}:${achievement.milestone}`),
    )
    const next: Achievement[] = []
    activeWishes.forEach(wish =>
      milestones.forEach(milestone => {
        if (
          daysBetween(wish.createdAt) >= milestone &&
          !found.has(`${wish.id}:${milestone}`)
        ) {
          next.push({
            id: `${wish.id}-${milestone}`,
            wishId: wish.id,
            wishName: wish.name,
            milestone,
            unlockedAt: today(),
          })
        }
      }),
    )
    if (next.length) setData(current => ({ ...current, achievements: [...current.achievements, ...next] }))
  }, [ready, data.wishes, data.achievements, calendarDay])

  const notify = (message: string) => {
    const id = Date.now()
    setToast({ id, message })
    if (toastTimer.current) window.clearTimeout(toastTimer.current)
    toastTimer.current = window.setTimeout(() => {
      setToast(current => (current?.id === id ? null : current))
    }, 3200)
  }

  const activeWishes = useMemo(
    () => data.wishes.filter(wish => wish.status === 'active'),
    [data.wishes],
  )
  const historyWishes = useMemo(
    () =>
      data.wishes
        .filter(wish => wish.status !== 'active')
        .sort((a, b) => (b.endedAt || '').localeCompare(a.endedAt || '')),
    [data.wishes],
  )

  const filteredWishes = useMemo(() => {
    let result = page === 'History' ? historyWishes : activeWishes
    if (page === 'History' && filter !== 'All') {
      result = result.filter(wish => wish.status.toLowerCase() === filter.toLowerCase())
    } else if (page !== 'History' && filter !== 'All') {
      result = result.filter(wish => wish.category === filter)
    }
    if (query) {
      const normalized = query.toLowerCase()
      result = result.filter(wish =>
        `${wish.name} ${wish.category} ${wish.notes}`.toLowerCase().includes(normalized),
      )
    }
    return [...result].sort((a, b) =>
      data.preferences.sort === 'oldest'
        ? a.createdAt.localeCompare(b.createdAt)
        : data.preferences.sort === 'name'
          ? a.name.localeCompare(b.name)
          : data.preferences.sort === 'target'
            ? (a.targetDate || '9999').localeCompare(b.targetDate || '9999')
            : b.createdAt.localeCompare(a.createdAt),
    )
  }, [page, historyWishes, activeWishes, filter, query, data.preferences.sort])

  function navigate(next: Page) {
    setPage(next)
    setQuery('')
    setFilter('All')
  }

  function patchWish(wish: Wish) {
    const isNew = !wish.id
    const saved = isNew ? { ...wish, id: crypto.randomUUID(), createdAt: today() } : wish
    setData(current => ({
      ...current,
      wishes: current.wishes.some(item => item.id === saved.id)
        ? current.wishes.map(item => (item.id === saved.id ? saved : item))
        : [saved, ...current.wishes],
    }))
    setModal(null)
    notify(t(isNew ? 'Added to your wishlist' : 'Wish updated'))
  }

  function statusWish(status: 'discarded' | 'achieved', date = today()) {
    if (!selected) return
    setData(current => ({
      ...current,
      wishes: current.wishes.map(wish =>
        wish.id === selected.id ? { ...wish, status, endedAt: date } : wish,
      ),
    }))
    setModal(null)
    notify(t(status === 'achieved' ? 'Marked as achieved' : 'Moved to history'))
  }

  function removeWish(wish: Wish) {
    if (!window.confirm(t('Permanently delete “{name}”? This cannot be undone.', { name: wish.name })))
      return
    setData(current => ({
      ...current,
      wishes: current.wishes.filter(item => item.id !== wish.id),
      achievements: current.achievements.filter(item => item.wishId !== wish.id),
    }))
    setModal(null)
    notify(t('Wish permanently deleted'))
  }

  function openForm(wish?: Wish) {
    setSelected(
      wish || {
        id: '',
        name: '',
        category: data.categories[0] || 'Other',
        notes: '',
        url: '',
        targetDate: '',
        price: '',
        createdAt: today(),
        status: 'active',
      },
    )
    setModal('form')
  }

  async function restore(file: File) {
    try {
      if (!file.name.toLowerCase().endsWith('.zip')) throw Error(t('Choose a Wishiel ZIP backup.'))
      const loaded = importZip(new Uint8Array(await file.arrayBuffer()))
      if (!window.confirm(t('Replace your current Wishiel data with this backup?'))) return
      setData(loaded)
      setPage('Wishlist')
      notify(t('Backup restored successfully'))
    } catch (error) {
      notify(error instanceof Error ? error.message : t('Could not read this backup'))
    }
  }

  function exportData() {
    try {
      downloadBackup(data)
      notify(t('Backup downloaded'))
    } catch {
      notify(t('Could not create backup'))
    }
  }

  if (!ready) {
    return (
      <main className="boot">
        <motion.div
          initial={{ scale: 0.8, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          transition={springBouncy}
          className="boot-mark"
        >
          <BrandMark size={48} />
        </motion.div>
        <span>Wishiel</span>
      </main>
    )
  }

  return (
    <I18nProvider
      language={data.preferences.language}
      dateFormat={data.preferences.dateFormat}
      currency={data.preferences.currency}
    >
      <div className="app-shell">
        <ShapeDefs />
        <Sidebar
          page={page}
          collapsed={collapsed}
          onCollapse={() => setCollapsed(value => !value)}
          onNavigate={navigate}
          activeCount={activeWishes.length}
        />

        <main className="main">
          <Topbar page={page} />
          <div className="page-content">
            <AnimatePresence mode="wait" initial={false}>
              <motion.div
                key={page}
                className="page-view"
                initial={{ opacity: 0, y: 14 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -8 }}
                transition={springSoft}
              >
                {page === 'Wishlist' && (
                  <WishlistPage
                    activeCount={activeWishes.length}
                    wishes={filteredWishes}
                    categories={data.categories}
                    view={data.preferences.view}
                    filter={filter}
                    query={query}
                    onFilter={setFilter}
                    onQuery={setQuery}
                    onView={view =>
                      setData(current => ({ ...current, preferences: { ...current.preferences, view } }))
                    }
                    onAdd={() => openForm()}
                    onOpen={wish => {
                      setSelected(wish)
                      setModal('detail')
                    }}
                  />
                )}
                {page === 'History' && (
                  <HistoryPage
                    history={historyWishes}
                    wishes={filteredWishes}
                    filter={filter}
                    query={query}
                    onFilter={setFilter}
                    onQuery={setQuery}
                    onOpen={wish => {
                      setSelected(wish)
                      setModal('detail')
                    }}
                  />
                )}
                {page === 'Statistics' && <StatisticsPage wishes={data.wishes} />}
                {page === 'Achievements' && (
                  <AchievementsPage wishes={data.wishes} achievements={data.achievements} />
                )}
                {page === 'Settings' && (
                  <SettingsPage
                    data={data}
                    setData={setData}
                    exportData={exportData}
                    restore={restore}
                    notify={notify}
                  />
                )}
              </motion.div>
            </AnimatePresence>
          </div>
          <footer className="footer">
            <span>
              Wishiel <span className="footer-dot">·</span>{' '}
              {t('Made for the things you’re waiting for')}
            </span>
            <span>{t('Nothing leaves this device.')}</span>
          </footer>
        </main>

        <AnimatePresence>
          {modal && selected && (
            <WishModal
              key={`${modal}-${selected.id || 'new'}`}
              wish={selected}
              mode={modal}
              categories={data.categories}
              onClose={() => setModal(null)}
              onEdit={() => setModal('form')}
              onSave={patchWish}
              onStatus={statusWish}
              onDelete={removeWish}
            />
          )}
        </AnimatePresence>

        <AnimatePresence>
          {toast && (
            <motion.div
              key={toast.id}
              className="toast"
              role="status"
              initial={{ opacity: 0, y: 26, scale: 0.94 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 16, scale: 0.96 }}
              transition={spring}
            >
              <span className="toast-check">
                <Check size={15} />
              </span>
              {toast.message}
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </I18nProvider>
  )
}

function Sidebar({
  page,
  collapsed,
  activeCount,
  onCollapse,
  onNavigate,
}: {
  page: Page
  collapsed: boolean
  activeCount: number
  onCollapse: () => void
  onNavigate: (page: Page) => void
}) {
  const { t } = useI18n()
  return (
    <aside className={`sidebar ${collapsed ? 'collapsed' : ''}`}>
      <div className="brand">
        <BrandMark size={34} />
        {!collapsed && (
          <div className="brand-text">
            <span className="brand-name">Wishiel</span>
            <span className="local-label">{t('PERSONAL')}</span>
          </div>
        )}
      </div>

      <div className="side-caption">{!collapsed && t('YOUR SPACE')}</div>

      <nav aria-label="Main navigation">
        {nav
          .filter(({ name }) => name !== 'Settings')
          .map(({ name, symbol, short }) => (
            <NavButton
              key={name}
              active={page === name}
              label={t(name)}
              shortLabel={short ? t(short) : undefined}
              symbol={symbol}
              count={name === 'Wishlist' ? activeCount : undefined}
              collapsed={collapsed}
              onClick={() => onNavigate(name)}
            />
          ))}
      </nav>

      <div className="side-bottom">
        <NavButton
          active={page === 'Settings'}
          label={t('Settings')}
          symbol="settings"
          collapsed={collapsed}
          className="bottom-settings"
          onClick={() => onNavigate('Settings')}
        />
        <button
          type="button"
          className="collapse-button"
          onClick={onCollapse}
          aria-label={collapsed ? t('Expand sidebar') : t('Collapse sidebar')}
          title={collapsed ? t('Expand sidebar') : t('Collapse sidebar')}
        >
          {collapsed ? <PanelLeftOpen size={18} /> : <PanelLeftClose size={18} />}
        </button>
      </div>
    </aside>
  )
}

function NavButton({
  active,
  label,
  shortLabel,
  symbol,
  count,
  collapsed,
  className = '',
  onClick,
}: {
  active: boolean
  label: string
  shortLabel?: string
  symbol: string
  count?: number
  collapsed: boolean
  className?: string
  onClick: () => void
}) {
  return (
    <motion.button
      type="button"
      className={`nav-item ${active ? 'selected' : ''} ${className}`.trim()}
      title={collapsed ? label : undefined}
      aria-current={active ? 'page' : undefined}
      onClick={onClick}
      whileTap={{ scale: 0.96 }}
      transition={spring}
    >
      {active && (
        <motion.span
          layoutId="nav-active-indicator"
          className="nav-indicator"
          transition={spring}
        />
      )}
      <span className="nav-icon">
        <Icon name={symbol} size={22} filled={active} />
      </span>
      <span className="nav-label">
        <span className={shortLabel ? 'nav-label__full' : undefined}>{label}</span>
        {shortLabel && <span className="nav-label__short">{shortLabel}</span>}
      </span>
      {count !== undefined && <span className="nav-count">{count}</span>}
    </motion.button>
  )
}

function Topbar({ page }: { page: Page }) {
  const { t } = useI18n()
  const { resolvedMode, toggleMode } = useTheme()
  return (
    <header className="topbar">
      <div className="breadcrumb">
        <span>{t('Personal space')}</span>
        <span className="crumb-sep">/</span>
        <b>{t(page)}</b>
      </div>
      <div className="top-actions">
        <IconButton
          label={
            resolvedMode === 'dark' ? t('Switch to light theme') : t('Switch to dark theme')
          }
          onClick={toggleMode}
        >
          {resolvedMode === 'dark' ? <Sun size={20} /> : <Moon size={20} />}
        </IconButton>
      </div>
    </header>
  )
}

function PageHeading({ title, children }: { title: string; children?: ReactNode }) {
  return (
    <div className="page-heading">
      <div className="page-heading__text">
        <h1>{title}</h1>
      </div>
      {children && <div className="page-heading__actions">{children}</div>}
    </div>
  )
}

function WishlistPage({
  activeCount,
  wishes,
  categories,
  view,
  filter,
  query,
  onFilter,
  onQuery,
  onView,
  onAdd,
  onOpen,
}: {
  activeCount: number
  wishes: Wish[]
  categories: string[]
  view: ViewMode
  filter: string
  query: string
  onFilter: (value: string) => void
  onQuery: (value: string) => void
  onView: (value: ViewMode) => void
  onAdd: () => void
  onOpen: (wish: Wish) => void
}) {
  const { t } = useI18n()
  return (
    <>
      <PageHeading title={t('Wishlist')}>
        <ExtendedFab label={t('Add a wish')} onClick={onAdd} />
      </PageHeading>

      <div className="toolbar">
        <div className="search-box">
          <Search size={19} />
          <input
            aria-label={t('Search wishes')}
            placeholder={t('Search your wishes')}
            value={query}
            onChange={event => onQuery(event.target.value)}
          />
          {query && (
            <button
              type="button"
              className="bare"
              aria-label={t('Clear search')}
              onClick={() => onQuery('')}
            >
              <X size={16} />
            </button>
          )}
        </div>

        <div className="toolbar-right">
          <div className="category-filter">
            <Segmented
              ariaLabel={t('Filter by category')}
              value={filter}
              options={['All', ...categories].map(category => ({
                value: category,
                label: category === 'All' ? t('All') : category,
              }))}
              onChange={onFilter}
              layoutId="category-segmented"
              variant="connected"
              className="filter-segmented"
            />
          </div>
          <Segmented
            ariaLabel={t('Wishlist view')}
            value={view}
            options={viewOptions.map(option => ({ ...option, label: t(option.label) }))}
            onChange={onView}
            layoutId="view-segmented"
            variant="connected"
            className="view-segmented"
          />
        </div>
      </div>

      {activeCount === 0 ? (
        <section className="empty-state">
          <div className="empty-art" aria-hidden="true">
            <div className="empty-orbit orbit-one" />
            <div className="empty-orbit orbit-two" />
            <div className="empty-heart">
              <Heart size={30} />
            </div>
            <span className="spark spark-one">✳</span>
            <span className="spark spark-two">✦</span>
          </div>
          <div className="empty-copy">
            <h2>{t('Your list starts here')}</h2>
          </div>
          <Button variant="filled" onClick={onAdd}>
            <Plus size={18} />
            {t('Add your first wish')}
          </Button>
        </section>
      ) : wishes.length === 0 ? (
        <div className="no-results">
          <Search size={22} />
          <span>{t('No wishes match this search.')}</span>
        </div>
      ) : (
        <div className={view === 'cards' ? 'wish-grid' : 'wish-list'}>
          {wishes.map(wish => (
            <WishCard key={wish.id} wish={wish} view={view} onOpen={() => onOpen(wish)} />
          ))}
        </div>
      )}
    </>
  )
}

function WishCard({ wish, view, onOpen }: { wish: Wish; view: ViewMode; onOpen: () => void }) {
  const { t, locale, dateFormat, currency } = useI18n()
  const days = daysBetween(wish.createdAt)
  const price = formatPrice(wish.price, currency, locale)
  return (
    <motion.button
      type="button"
      className={`wish-card ${view === 'list' ? 'list-card' : ''}`}
      onClick={onOpen}
      whileHover={view === 'cards' ? { y: -4 } : undefined}
      whileTap={{ scale: 0.985 }}
      transition={springSoft}
    >
      <div className="wish-image">
        {wish.image ? (
          <img src={wish.image} alt="" />
        ) : wish.coverIcon ? (
          <WishIconCover wish={wish} />
        ) : (
          <div className="image-placeholder">
            <span className="placeholder-circle">
              <Heart size={20} />
            </span>
            <span>{t('Something to look forward to')}</span>
          </div>
        )}
        <span className="category-tag">{wish.category}</span>
      </div>

      <div className="wish-card-body">
        <div className="wish-card-head">
          <h3>{wish.name}</h3>
          <span className="list-category">{wish.category}</span>
          <span className="more-button" aria-hidden="true">
            <MoreHorizontal size={18} />
          </span>
        </div>
        {wish.notes && <p className="wish-notes">{wish.notes}</p>}
        <div className="wait-stat">
          <Clock3 size={16} />
          <span>{t('Waiting')}</span>
          <b>{durationLabel(days, t)}</b>
        </div>
        <div className="card-footer">
          <div className="date-stat">
            <span>{t('Since {date}', { date: formatDate(wish.createdAt, dateFormat) })}</span>
            {wish.targetDate && (
              <span className="target-info">
                <CalendarDays size={13} />
                {formatDate(wish.targetDate, dateFormat)} <i>·</i>{' '}
                {targetLabel(wish.targetDate, t)}
              </span>
            )}
          </div>
          {price && <div className="price-stat">≈ {price}</div>}
        </div>
      </div>
    </motion.button>
  )
}

function WishIconCover({ wish, size = 30 }: { wish: Wish; size?: number }) {
  return (
    <div
      className="wish-icon-cover"
      style={{ '--cover-color': wish.coverColor || 'var(--md-sys-color-primary)' } as CSSProperties}
    >
      <DynamicIcon
        name={normalizeCoverIcon(wish.coverIcon)}
        size={size}
        strokeWidth={1.7}
        fallback={() => <Heart size={size} />}
      />
    </div>
  )
}

function HistoryPage({
  history,
  wishes,
  filter,
  query,
  onFilter,
  onQuery,
  onOpen,
}: {
  history: Wish[]
  wishes: Wish[]
  filter: string
  query: string
  onFilter: (value: string) => void
  onQuery: (value: string) => void
  onOpen: (wish: Wish) => void
}) {
  const { t, dateFormat } = useI18n()
  const achieved = history.filter(wish => wish.status === 'achieved').length
  const discarded = history.filter(wish => wish.status === 'discarded').length
  const tabs = [
    { value: 'All', label: t('All'), count: history.length },
    { value: 'Achieved', label: t('Achieved'), count: achieved },
    { value: 'Discarded', label: t('Discarded'), count: discarded },
  ]

  return (
    <>
      <PageHeading title={t('History')} />

      <div className="toolbar">
        <Segmented
          ariaLabel={t('History filters')}
          value={filter}
          options={tabs.map(tab => ({
            value: tab.value,
            label: tab.label,
            badge: tab.count,
          }))}
          onChange={onFilter}
          layoutId="history-segmented"
          variant="connected"
          className="history-tabs"
        />
        <div className="search-box">
          <Search size={19} />
          <input
            aria-label={t('Search history')}
            placeholder={t('Search history')}
            value={query}
            onChange={event => onQuery(event.target.value)}
          />
        </div>
      </div>

      {history.length === 0 ? (
        <EmptySimple icon={<Archive />} title={t('Nothing in history yet')} />
      ) : wishes.length === 0 ? (
        <EmptySimple icon={<Search />} title={t('No matches found')} />
      ) : (
        <div className="history-list">
          {wishes.map(wish => (
            <motion.button
              type="button"
              className="history-row"
              key={wish.id}
              onClick={() => onOpen(wish)}
              whileTap={{ scale: 0.992 }}
              transition={spring}
            >
              <div className="history-thumb">
                {wish.image ? (
                  <img src={wish.image} alt="" />
                ) : wish.coverIcon ? (
                  <WishIconCover wish={wish} size={20} />
                ) : (
                  <Heart size={20} />
                )}
              </div>
              <div className="history-title">
                <strong>{wish.name}</strong>
                <span>
                  {t('{category} · Added {date}', {
                    category: wish.category,
                    date: formatDate(wish.createdAt, dateFormat),
                  })}
                </span>
              </div>
              <div className={`status-pill ${wish.status}`}>
                {wish.status === 'achieved' ? <Check size={14} /> : <X size={14} />}
                {wish.status === 'achieved' ? t('Achieved') : t('Discarded')}
              </div>
              <div className="history-meta">
                <span>{t('Waited')}</span>
                <b>{durationLabel(daysBetween(wish.createdAt, wish.endedAt), t)}</b>
              </div>
              <div className="history-date">
                {wish.endedAt
                  ? t(wish.status === 'achieved' ? 'Achieved {date}' : 'Let go {date}', {
                      date: formatDate(wish.endedAt, dateFormat),
                    })
                  : ''}
              </div>
              <MoreHorizontal size={18} className="muted-icon" />
            </motion.button>
          ))}
        </div>
      )}
    </>
  )
}

function StatisticsPage({ wishes }: { wishes: Wish[] }) {
  const { t } = useI18n()
  const active = wishes.filter(wish => wish.status === 'active')
  const discarded = wishes.filter(wish => wish.status === 'discarded')
  const record = wishes.reduce(
    (max, wish) => Math.max(max, daysBetween(wish.createdAt, wish.endedAt || today())),
    0,
  )

  return (
    <>
      <PageHeading title={t('Statistics')} />
      <div className="stat-grid">
        <div className="stat-card">
          <div className="stat-top">
            <span>{t('Active wishes')}</span>
            <Heart size={20} />
          </div>
          <div className="stat-number">{active.length}</div>
          <WavyProgress
            value={active.length ? 42 : 5}
            label={t('{n} active wishes', { n: active.length })}
          />
        </div>
        <div className="stat-card">
          <div className="stat-top">
            <span>{t('Personal waiting record')}</span>
            <Clock3 size={20} />
          </div>
          <div className="stat-number">{durationLabel(record, t)}</div>
          <WavyProgress
            value={record ? Math.min(100, (record / 365) * 100) : 5}
            label={t('{duration} personal waiting record', { duration: durationLabel(record, t) })}
          />
        </div>
        <div className="stat-card">
          <div className="stat-top">
            <span>{t('Wishes discarded')}</span>
            <Archive size={20} />
          </div>
          <div className="stat-number">{discarded.length}</div>
          <WavyProgress
            value={discarded.length ? 28 : 5}
            label={t('{n} discarded wishes', { n: discarded.length })}
          />
        </div>
      </div>
    </>
  )
}

function AchievementsPage({
  wishes,
  achievements,
}: {
  wishes: Wish[]
  achievements: Achievement[]
}) {
  const { t, dateFormat } = useI18n()
  const active = wishes.filter(wish => wish.status === 'active')
  const count = achievements.length
  return (
    <>
      <PageHeading title={t('Achievements')}>
        <span className="achievement-count">
          <Award size={18} />
          <span>{t('{n} unlocked', { n: count })}</span>
        </span>
      </PageHeading>

      <section className="milestone-panel">
        <div className="panel-heading">
          <div>
            <h2>{t('Waiting milestones')}</h2>
          </div>
          <span className="panel-decoration" aria-hidden="true">
            <Sparkles size={24} />
          </span>
        </div>
        <div className="milestone-list">
          {milestones.map(milestone => {
            const unlocked = achievements.filter(item => item.milestone === milestone)
            const qualified = active.filter(wish => daysBetween(wish.createdAt) >= milestone)
            return (
              <div
                className={`milestone-row ${unlocked.length ? 'unlocked' : ''}`}
                key={milestone}
              >
                <div className="milestone-icon">
                  {unlocked.length ? <Check size={19} /> : <Clock3 size={19} />}
                </div>
                <div className="milestone-info">
                  <strong>{t('{n} days of patience', { n: milestone })}</strong>
                  <span>
                    {unlocked.length
                      ? t(
                          unlocked.length === 1
                            ? '{n} wish reached this milestone'
                            : '{n} wishes reached this milestone',
                          { n: unlocked.length },
                        )
                      : qualified.length
                        ? t(
                            qualified.length === 1
                              ? '{n} active wish ready to unlock'
                              : '{n} active wishes ready to unlock',
                            { n: qualified.length },
                          )
                        : t('Keep a wish active to reach this milestone')}
                  </span>
                </div>
                <div className="milestone-date">
                  {unlocked.length
                    ? t('Unlocked {date}', {
                        date: formatDate(unlocked[unlocked.length - 1].unlockedAt, dateFormat),
                      })
                    : t('{n} days', { n: milestone })}
                </div>
              </div>
            )
          })}
        </div>
      </section>

      {achievements.length > 0 ? (
        <section className="achievement-history">
          <div className="section-head">
            <div>
              <h2>{t('Your waiting story')}</h2>
            </div>
          </div>
          <div className="earned-list">
            {[...achievements]
              .sort((a, b) => b.unlockedAt.localeCompare(a.unlockedAt))
              .map(achievement => (
                <div className="earned-row" key={achievement.id}>
                  <span className="earned-star" aria-hidden="true">
                    ✳
                  </span>
                  <div>
                    <b>{t('{n} days', { n: achievement.milestone })}</b>
                    <span>{achievement.wishName}</span>
                  </div>
                  <time>{formatDate(achievement.unlockedAt, dateFormat)}</time>
                </div>
              ))}
          </div>
        </section>
      ) : (
        <div className="achievement-note">
          <CircleHelp size={18} />{' '}
          {t('Milestones unlock automatically as you wait with an active wish.')}
        </div>
      )}
    </>
  )
}

function SettingsPage({
  data,
  setData,
  exportData,
  restore,
  notify,
}: {
  data: AppData
  setData: Dispatch<SetStateAction<AppData>>
  exportData: () => void
  restore: (file: File) => void
  notify: (message: string) => void
}) {
  const { t } = useI18n()
  const [category, setCategory] = useState('')
  const { accent, setAccent, mode, setMode, isCustomAccent, resetAccent } = useTheme()

  const setPreference = <K extends keyof AppData['preferences']>(
    key: K,
    value: AppData['preferences'][K],
  ) =>
    setData(current => ({
      ...current,
      preferences: { ...current.preferences, [key]: value },
    }))

  return (
    <>
      <PageHeading title={t('Settings')} />

      <div className="settings-layout">
        <section className="settings-section">
          <div className="settings-title">
            <h2>{t('Appearance')}</h2>
          </div>
          <div className="settings-content appearance-content">
            <div className="settings-row">
              <div>
                <b>{t('Theme')}</b>
              </div>
              <Segmented
                ariaLabel={t('Color theme')}
                value={mode}
                options={themeOptions.map(option => ({ ...option, label: t(option.label) }))}
                onChange={setMode}
                layoutId="theme-segmented"
                className="theme-segmented"
              />
            </div>

            <div className="settings-block">
              <div className="settings-block__head">
                <div>
                  <b>{t('Accent color')}</b>
                </div>
                <span className="accent-preview" aria-hidden="true">
                  {(() => {
                    const preview = accentPreview(accent)
                    return (
                      <>
                        <i style={{ background: preview.light }} />
                        <i style={{ background: preview.main }} />
                        <i style={{ background: preview.deep }} />
                      </>
                    )
                  })()}
                </span>
              </div>

              <div className="accent-grid" role="group" aria-label={t('Accent color presets')}>
                {ACCENT_PRESETS.map((preset: AccentPreset) => {
                  const selected = preset.color.toUpperCase() === accent.toUpperCase()
                  const preview = accentPreview(preset.color)
                  return (
                    <button
                      key={preset.id}
                      type="button"
                      className={`accent-option ${selected ? 'selected' : ''}`}
                      aria-pressed={selected}
                      onClick={() => setAccent(preset.color)}
                    >
                      <span className="accent-swatch-stack" aria-hidden="true">
                        <i style={{ background: preview.deep }} />
                        <i style={{ background: preview.main }} />
                        <i style={{ background: preview.light }} />
                      </span>
                      <span className="accent-option__name">{t(preset.name)}</span>
                      <span className="accent-option__check">{selected && <Check size={15} />}</span>
                    </button>
                  )
                })}
              </div>

              <div className="accent-custom">
                <label className="accent-custom__picker">
                  <span>{t('Custom accent')}</span>
                  <input
                    type="color"
                    aria-label={t('Custom accent color')}
                    value={accent}
                    onChange={event => setAccent(event.target.value)}
                  />
                </label>
                <code>{accent}</code>
                {(isCustomAccent || accent !== ACCENT_PRESETS[0].color) && (
                  <Button variant="text" size="sm" onClick={resetAccent}>
                    <RotateCcw size={15} />
                    {t('Reset')}
                  </Button>
                )}
              </div>
            </div>
          </div>
        </section>

        <section className="settings-section">
          <div className="settings-title">
            <h2>{t('Preferences')}</h2>
          </div>
          <div className="settings-content preference-content">
            <div className="settings-row">
              <div>
                <b>{t('Default display')}</b>
              </div>
              <ThemedSelect
                ariaLabel={t('Default display')}
                value={data.preferences.view}
                options={['cards', 'list']}
                labels={{ cards: t('Cards'), list: t('Compact list') }}
                onChange={value => setPreference('view', value as ViewMode)}
              />
            </div>
            <div className="settings-row">
              <div>
                <b>{t('Default sorting')}</b>
              </div>
              <ThemedSelect
                ariaLabel={t('Default sorting')}
                value={data.preferences.sort}
                options={['newest', 'oldest', 'name', 'target']}
                labels={{
                  newest: t('Newest first'),
                  oldest: t('Oldest first'),
                  name: t('Name'),
                  target: t('Target date'),
                }}
                onChange={value => setPreference('sort', value as AppData['preferences']['sort'])}
              />
            </div>
          </div>
        </section>

        <section className="settings-section">
          <div className="settings-title">
            <h2>{t('Language & region')}</h2>
          </div>
          <div className="settings-content preference-content">
            <div className="settings-row">
              <div>
                <b>{t('Date format')}</b>
              </div>
              <ThemedSelect
                ariaLabel={t('Date format')}
                value={data.preferences.dateFormat}
                options={DATE_FORMAT_OPTIONS.map(option => option.value)}
                labels={Object.fromEntries(
                  DATE_FORMAT_OPTIONS.map(option => [option.value, option.label]),
                )}
                onChange={value =>
                  setPreference('dateFormat', value as AppData['preferences']['dateFormat'])
                }
              />
            </div>
            <div className="settings-row">
              <div>
                <b>{t('Currency')}</b>
              </div>
              <ThemedSelect
                ariaLabel={t('Currency')}
                value={data.preferences.currency}
                options={CURRENCY_OPTIONS.map(option => option.value)}
                labels={Object.fromEntries(
                  CURRENCY_OPTIONS.map(option => [option.value, t(option.label)]),
                )}
                onChange={value =>
                  setPreference('currency', value as AppData['preferences']['currency'])
                }
              />
            </div>
            <div className="settings-row">
              <div>
                <b>{t('App language')}</b>
              </div>
              <ThemedSelect
                ariaLabel={t('App language')}
                value={data.preferences.language}
                options={LANGUAGE_OPTIONS.map(option => option.value)}
                labels={Object.fromEntries(
                  LANGUAGE_OPTIONS.map(option => [option.value, option.label]),
                )}
                onChange={value =>
                  setPreference('language', value as AppData['preferences']['language'])
                }
              />
            </div>
          </div>
        </section>

        <section className="settings-section">
          <div className="settings-title">
            <h2>{t('Your categories')}</h2>
          </div>
          <div className="settings-content">
            <div className="category-cloud">
              {data.categories.map(categoryName => (
                <span className="category-chip" key={categoryName}>
                  {categoryName}
                  {!['Tech', 'Home', 'Books', 'Style', 'Experiences', 'Other'].includes(categoryName) && (
                    <button
                      type="button"
                      aria-label={t('Remove {category}', { category: categoryName })}
                      onClick={() => {
                        if (data.wishes.some(wish => wish.category === categoryName)) {
                          notify(t('Move wishes in this category before removing it.'))
                          return
                        }
                        setData(current => ({
                          ...current,
                          categories: current.categories.filter(name => name !== categoryName),
                        }))
                      }}
                    >
                      <X size={14} />
                    </button>
                  )}
                </span>
              ))}
            </div>
            <form
              className="add-category"
              onSubmit={event => {
                event.preventDefault()
                const value = category.trim()
                if (!value) return
                if (data.categories.some(name => name.toLowerCase() === value.toLowerCase())) {
                  notify(t('That category already exists.'))
                  return
                }
                setData(current => ({ ...current, categories: [...current.categories, value] }))
                setCategory('')
                notify(t('Category added'))
              }}
            >
              <input
                aria-label={t('New category')}
                placeholder={t('Create a category')}
                value={category}
                onChange={event => setCategory(event.target.value)}
                maxLength={24}
              />
              <Button variant="tonal" size="sm" type="submit">
                <Plus size={16} />
                {t('Add')}
              </Button>
            </form>
          </div>
        </section>

        <section className="settings-section">
          <div className="settings-title">
            <h2>{t('Backup & restore')}</h2>
          </div>
          <div className="settings-content">
            <div className="settings-row">
              <div>
                <b>{t('Export a backup')}</b>
              </div>
              <Button variant="outlined" size="sm" onClick={exportData}>
                <Download size={16} />
                {t('Export ZIP')}
              </Button>
            </div>
            <div className="settings-row">
              <div>
                <b>{t('Restore from backup')}</b>
              </div>
              <label className="m3-button m3-button--outlined m3-button--sm upload-label">
                <Upload size={16} />
                {t('Choose ZIP')}
                <input
                  type="file"
                  accept=".zip,application/zip"
                  onChange={event => {
                    const file = event.target.files?.[0]
                    if (file) restore(file)
                    event.currentTarget.value = ''
                  }}
                />
              </label>
            </div>
          </div>
        </section>

        <section className="settings-section">
          <div className="settings-title">
            <h2>{t('About Wishiel')}</h2>
          </div>
          <div className="settings-content about-box">
            <div className="about-mark">
              <BrandMark size={38} />
            </div>
            <div>
              <b>
                Wishiel{' '}
                <span>{t('Version {version}', { version: '1.0' })}</span>
              </b>
            </div>
            <span className="local-badge">{t('LOCAL BY DESIGN')}</span>
          </div>
        </section>
      </div>
    </>
  )
}

function WishModal({
  wish,
  mode,
  categories,
  onClose,
  onEdit,
  onSave,
  onStatus,
  onDelete,
}: {
  wish: Wish
  mode: 'form' | 'detail'
  categories: string[]
  onClose: () => void
  onEdit: () => void
  onSave: (wish: Wish) => void
  onStatus: (status: 'discarded' | 'achieved', date?: string) => void
  onDelete: (wish: Wish) => void
}) {
  const { t, locale, dateFormat, currency } = useI18n()
  const { accent } = useTheme()
  const [form, setForm] = useState({
    ...wish,
    price: amountValue(wish.price),
    targetDate: wish.targetDate,
  })
  const [imageMode, setImageMode] = useState<'upload' | 'url' | 'icon'>(
    wish.coverIcon ? 'icon' : wish.image?.startsWith('data:') ? 'upload' : wish.image ? 'url' : 'upload',
  )
  const [achievedDate, setAchievedDate] = useState(today())
  const [nameError, setNameError] = useState('')
  const [urlError, setUrlError] = useState('')
  const [showAchieve, setShowAchieve] = useState(false)
  const [showDatePicker, setShowDatePicker] = useState(false)
  const [showAchievedPicker, setShowAchievedPicker] = useState(false)
  const [iconSearch, setIconSearch] = useState('')
  const nameRef = useRef<HTMLInputElement>(null)
  const urlRef = useRef<HTMLInputElement>(null)

  const iconResults = useMemo(() => {
    const normalized = iconSearch.trim().toLowerCase().replace(/[\s_-]+/g, '')
    const matches = normalized
      ? (iconNames as IconName[]).filter(name =>
          name.replace(/[_]/g, '').includes(normalized),
        )
      : popularCoverIcons
    return { total: matches.length, names: matches.slice(0, 48) }
  }, [iconSearch])

  useEffect(() => {
    setForm({
      ...wish,
      price: amountValue(wish.price),
      targetDate: wish.targetDate,
    })
    setNameError('')
    setUrlError('')
    setAchievedDate(today())
    setIconSearch('')
    setShowAchieve(false)
    setShowDatePicker(false)
    setShowAchievedPicker(false)
    setImageMode(
      wish.coverIcon ? 'icon' : wish.image?.startsWith('data:') ? 'upload' : wish.image ? 'url' : 'upload',
    )
  }, [wish, mode])

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        if (document.querySelector('.date-dialog')) return
        onClose()
      }
    }
    window.addEventListener('keydown', onKeyDown)
    const previousOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      window.removeEventListener('keydown', onKeyDown)
      document.body.style.overflow = previousOverflow
    }
  }, [onClose])

  function change<K extends keyof Wish>(key: K, value: Wish[K]) {
    setForm(current => ({ ...current, [key]: value }))
  }

  function selectCoverMode(next: 'upload' | 'url' | 'icon') {
    setImageMode(next)
    if (next === 'icon') {
      change('image', '')
      change('imageName', '')
      change('coverIcon', form.coverIcon || 'heart')
      change('coverColor', form.coverColor || accent)
    } else {
      change('coverIcon', undefined)
      change('coverColor', undefined)
    }
  }

  const editing = mode === 'form'
  const days = daysBetween(wish.createdAt, wish.endedAt || today())
  const price = formatPrice(wish.price, currency, locale)

  return (
    <motion.div
      className="modal-backdrop"
      onMouseDown={event => {
        if (event.target === event.currentTarget) onClose()
      }}
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.2 }}
    >
      <motion.section
        className={`wish-modal ${editing ? 'form-modal' : ''}`}
        role="dialog"
        aria-modal="true"
        aria-labelledby="modal-title"
        initial={{ opacity: 0, scale: 0.9, y: 28 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.94, y: 20 }}
        transition={springBouncy}
      >
        <IconButton label={t('Close')} className="modal-close" onClick={onClose}>
          <X size={21} />
        </IconButton>

        {editing ? (
          <>
            <h2 id="modal-title" className="modal-title">
              {wish.id ? t('Edit your wish') : t('Add a wish')}
            </h2>

            <form
              className="wish-form"
              noValidate
              onSubmit={event => {
                event.preventDefault()
                const name = form.name.trim()
                if (!name) {
                  setNameError(t('Give this wish a name.'))
                  nameRef.current?.focus()
                  return
                }
                setNameError('')
                const url = form.url.trim()
                if (url) {
                  try {
                    const parsed = new URL(url)
                    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') throw new Error()
                  } catch {
                    setUrlError(t('Enter a valid URL, such as https://example.com.'))
                    urlRef.current?.focus()
                    return
                  }
                }
                setUrlError('')
                onSave({
                  ...form,
                  targetDate: form.targetDate || '',
                  price: amountValue(form.price),
                  name,
                  url,
                })
              }}
            >
              <label className="field">
                <span>
                  {t('Name')} <i>{t('Required')}</i>
                </span>
                <input
                  ref={nameRef}
                  autoFocus
                  required
                  aria-required="true"
                  aria-invalid={!!nameError}
                  aria-describedby={nameError ? 'wish-name-error' : undefined}
                  maxLength={100}
                  placeholder={t('What are you wishing for?')}
                  value={form.name}
                  onChange={event => {
                    setNameError('')
                    change('name', event.target.value)
                  }}
                />
                {nameError && (
                  <small className="field-error" id="wish-name-error">
                    {nameError}
                  </small>
                )}
              </label>

              <div className="field">
                <span>
                  {t('Image')} <i>{t('Optional')}</i>
                </span>
                <div className="image-source" role="group" aria-label={t('Image source')}>
                  <button
                    type="button"
                    className={imageMode === 'upload' ? 'selected' : ''}
                    onClick={() => selectCoverMode('upload')}
                  >
                    <ImagePlus size={16} /> {t('Upload image')}
                  </button>
                  <button
                    type="button"
                    className={imageMode === 'url' ? 'selected' : ''}
                    onClick={() => selectCoverMode('url')}
                  >
                    <ExternalLink size={16} /> {t('Image URL')}
                  </button>
                  <button
                    type="button"
                    className={imageMode === 'icon' ? 'selected' : ''}
                    onClick={() => selectCoverMode('icon')}
                  >
                    <Sparkles size={16} /> {t('Icon cover')}
                  </button>
                </div>

                {imageMode === 'upload' ? (
                  <label className="file-drop">
                    {form.image ? (
                      <img src={form.image} alt={t('Cover preview')} />
                    ) : (
                      <>
                        <ImagePlus size={22} />
                        <span>{t('Choose an image from your computer')}</span>
                        <small>{t('JPG, PNG, GIF or WebP · up to 5 MB')}</small>
                      </>
                    )}
                    <input
                      type="file"
                      accept="image/png,image/jpeg,image/webp,image/gif"
                      onChange={event => {
                        const file = event.target.files?.[0]
                        if (!file) return
                        if (file.size > 5 * 1024 * 1024) {
                          alert(t('Choose an image smaller than 5 MB.'))
                          return
                        }
                        const reader = new FileReader()
                        reader.onload = () => {
                          change('image', String(reader.result))
                          change('imageName', file.name)
                        }
                        reader.readAsDataURL(file)
                      }}
                    />
                    {form.image && (
                      <button
                        className="remove-image"
                        type="button"
                        onClick={event => {
                          event.preventDefault()
                          change('image', '')
                          change('imageName', '')
                        }}
                      >
                        {t('Remove image')}
                      </button>
                    )}
                  </label>
                ) : imageMode === 'url' ? (
                  <div className="url-image-field">
                    <input
                      placeholder="https://example.com/image.jpg"
                      value={form.image?.startsWith('data:') ? '' : form.image || ''}
                      onChange={event => change('image', event.target.value)}
                    />
                    {form.image && !form.image.startsWith('data:') && (
                      <img
                        src={form.image}
                        alt=""
                        onError={event => {
                          event.currentTarget.style.display = 'none'
                        }}
                      />
                    )}
                  </div>
                ) : (
                  <div className="icon-cover-controls">
                    <div className="cover-preview">
                      <WishIconCover wish={form} size={28} />
                      <span>{t('Cover preview')}</span>
                    </div>
                    <div className="cover-icon-picker">
                      <label className="cover-icon-search">
                        <Search size={17} />
                        <input
                          aria-label={t('Search all Material Symbols')}
                          placeholder={t('Search all Material Symbols')}
                          value={iconSearch}
                          onChange={event => setIconSearch(event.target.value)}
                        />
                        <span>{iconResults.total.toLocaleString(locale)}</span>
                      </label>
                      <div className="cover-icon-grid" role="group" aria-label={t('Cover icon')}>
                        {iconResults.total > 48 && (
                          <div className="cover-icon-empty cover-icon-count">
                            {t('Showing 48 of {n} matches. Refine your search.', {
                              n: iconResults.total.toLocaleString(locale),
                            })}
                          </div>
                        )}
                        {iconResults.names.length ? (
                          iconResults.names.map(name => (
                            <button
                              type="button"
                              key={name}
                              title={iconLabel(name)}
                              aria-label={`${iconLabel(name)} ${t('Cover icon')}`}
                              aria-pressed={normalizeCoverIcon(form.coverIcon) === name}
                              className={
                                normalizeCoverIcon(form.coverIcon) === name ? 'selected' : ''
                              }
                              onClick={() => change('coverIcon', name)}
                            >
                              <DynamicIcon
                                name={name}
                                size={19}
                                fallback={() => <Heart size={19} />}
                              />
                            </button>
                          ))
                        ) : (
                          <div className="cover-icon-empty">{t('No matching icons.')}</div>
                        )}
                      </div>
                    </div>
                    <div className="cover-color-field">
                      <span>{t('Cover color')}</span>
                      <div>
                        <input
                          type="color"
                          aria-label={t('Cover color')}
                          value={form.coverColor || accent}
                          onChange={event => change('coverColor', event.target.value)}
                        />
                        <code>{form.coverColor || accent}</code>
                      </div>
                    </div>
                  </div>
                )}
              </div>

              <label className="field">
                <span>
                  {t('Notes')} <i>{t('Optional')}</i>
                </span>
                <textarea
                  rows={3}
                  placeholder={t('A little more about it…')}
                  value={form.notes}
                  onChange={event => change('notes', event.target.value)}
                  maxLength={500}
                />
              </label>

              <div className="form-two">
                <label className="field">
                  <span>
                    {t('Category')} <i>{t('Required')}</i>
                  </span>
                  <ThemedSelect
                    ariaLabel={t('Category')}
                    value={form.category || categories[0]}
                    options={categories}
                    onChange={value => change('category', value)}
                  />
                </label>
                <label className="field">
                  <span>
                    {t('Approx. price')} <i>{t('Optional')}</i>
                  </span>
                  <div className="price-field">
                    <span aria-hidden="true">{currencySymbol(currency)}</span>
                    <input
                      inputMode="decimal"
                      placeholder="0"
                      value={form.price}
                      onChange={event => change('price', event.target.value)}
                      onBlur={() => change('price', amountValue(form.price))}
                      maxLength={24}
                    />
                  </div>
                </label>
              </div>

              <label className="field">
                <span>
                  {t('Product link')} <i>{t('Optional')}</i>
                </span>
                <input
                  ref={urlRef}
                  type="url"
                  inputMode="url"
                  aria-invalid={!!urlError}
                  aria-describedby={urlError ? 'wish-url-error' : undefined}
                  placeholder="https://"
                  value={form.url}
                  onChange={event => {
                    setUrlError('')
                    change('url', event.target.value)
                  }}
                />
                {urlError && (
                  <small className="field-error" id="wish-url-error">
                    {urlError}
                  </small>
                )}
              </label>

              <div className="field">
                <span>
                  {t('Target date')} <i>{t('Optional')}</i>
                </span>
                <button
                  type="button"
                  className={`date-field ${form.targetDate ? '' : 'is-empty'}`}
                  aria-label={t('Choose a date')}
                  onClick={() => setShowDatePicker(true)}
                >
                  <CalendarDays size={17} />
                  <span>
                    {form.targetDate
                      ? formatDate(form.targetDate, dateFormat)
                      : datePattern(dateFormat)}
                  </span>
                </button>
              </div>

              <div className="form-footer">
                <div>
                  <Button variant="text" onClick={onClose}>
                    {t('Cancel')}
                  </Button>
                  <Button variant="filled" type="submit">
                    <Check size={17} />
                    {wish.id ? t('Save changes') : t('Add to wishlist')}
                  </Button>
                </div>
              </div>
            </form>
          </>
        ) : (
          <>
            <div className="detail-image">
              {wish.image ? (
                <img src={wish.image} alt={wish.name} />
              ) : wish.coverIcon ? (
                <WishIconCover wish={wish} size={46} />
              ) : (
                <div className="detail-placeholder">
                  <Heart size={30} />
                </div>
              )}
              <span className="category-tag">{wish.category}</span>
            </div>

            <div className="detail-head">
              <div>
                <h2 id="modal-title" className="modal-title detail-title">
                  {wish.name}
                </h2>
              </div>
              <Button variant="tonal" size="sm" onClick={onEdit}>
                {t('Edit wish')}
              </Button>
            </div>

            {wish.notes && <p className="detail-notes">{wish.notes}</p>}

            <div className="detail-stats">
              <div>
                <span>{t('Waiting for')}</span>
                <b>{durationLabel(days, t)}</b>
              </div>
              <div>
                <span>{t('Added')}</span>
                <b>{formatDate(wish.createdAt, dateFormat)}</b>
              </div>
              {wish.targetDate && (
                <div>
                  <span>{t('Target date')}</span>
                  <b>
                    {formatDate(wish.targetDate, dateFormat)}{' '}
                    <small>· {targetLabel(wish.targetDate, t)}</small>
                  </b>
                </div>
              )}
              {price && (
                <div>
                  <span>{t('Approx. price')}</span>
                  <b>{price}</b>
                </div>
              )}
              {wish.endedAt && (
                <div>
                  <span>{t(wish.status === 'achieved' ? 'Achieved' : 'Discarded')}</span>
                  <b>{formatDate(wish.endedAt, dateFormat)}</b>
                </div>
              )}
            </div>

            {wish.url && (
              <a className="product-link" href={wish.url} target="_blank" rel="noreferrer">
                <ExternalLink size={16} /> {t('Open product link')}
              </a>
            )}

            {wish.status === 'active' ? (
              <div className="detail-actions">
                <Button variant="text" onClick={() => onStatus('discarded')}>
                  {t('Let this one go')}
                </Button>
                <div className="active-detail-actions">
                  <Button variant="danger-quiet" onClick={() => onDelete(wish)}>
                    <Trash2 size={16} /> {t('Delete')}
                  </Button>
                  <Button variant="filled" onClick={() => setShowAchieve(value => !value)}>
                    <Check size={17} /> {t('I got this')}
                  </Button>
                </div>
                {showAchieve && (
                  <div className="achieve-date">
                    <div>
                      <span>{t('Achievement date')}</span>
                      <button
                        type="button"
                        className="date-field"
                        onClick={() => setShowAchievedPicker(true)}
                      >
                        <CalendarDays size={16} />
                        <span>{formatDate(achievedDate, dateFormat)}</span>
                      </button>
                    </div>
                    <Button
                      variant="filled"
                      size="sm"
                      disabled={!achievedDate || achievedDate > today()}
                      onClick={() => {
                        if (achievedDate) onStatus('achieved', achievedDate)
                      }}
                    >
                      {t('Confirm')}
                    </Button>
                  </div>
                )}
              </div>
            ) : (
              <div className="detail-actions">
                <span className={`status-pill ${wish.status}`}>
                  {wish.status === 'achieved' ? <Check size={14} /> : <X size={14} />}{' '}
                  {wish.status === 'achieved' ? t('Achieved') : t('Discarded')}
                </span>
                <Button variant="danger-quiet" onClick={() => onDelete(wish)}>
                  <Trash2 size={16} /> {t('Delete permanently')}
                </Button>
              </div>
            )}
          </>
        )}
      </motion.section>

      {showDatePicker && (
        <DatePicker
          value={form.targetDate}
          onSelect={iso => change('targetDate', iso)}
          onClose={() => setShowDatePicker(false)}
        />
      )}
      {showAchievedPicker && (
        <DatePicker
          value={achievedDate}
          max={today()}
          onSelect={setAchievedDate}
          onClose={() => setShowAchievedPicker(false)}
        />
      )}
    </motion.div>
  )
}

function EmptySimple({ icon, title, text }: { icon: ReactNode; title: string; text?: string }) {
  return (
    <section className="empty-simple">
      <div>{icon}</div>
      <h2>{title}</h2>
      {text && <p>{text}</p>}
    </section>
  )
}

export default App
