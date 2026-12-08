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
  ExternalLink,
  Heart,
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
  Settings,
  SlidersHorizontal,
  Sparkles,
  Sun,
  Trash2,
  Upload,
  X,
} from 'lucide-react'
import { DynamicIcon, iconNames, type IconName } from 'lucide-react/dynamic'
import {
  AppData,
  Achievement,
  defaults,
  durationLabel,
  today,
  daysBetween,
  dateLabel,
  targetLabel,
  Wish,
} from './model'
import { loadData, saveData } from './db'
import { downloadBackup, importZip } from './backup'
import { ACCENT_PRESETS, ThemeProvider, useTheme, type AccentPreset, type ThemeMode } from './theme'
import {
  BrandMark,
  Button,
  IconButton,
  Segmented,
  ThemedSelect,
  spring,
  springBouncy,
  springSoft,
  type AccentSwatchStyle,
} from './ui'

type Page = 'Wishlist' | 'History' | 'Statistics' | 'Achievements' | 'Settings'
type ViewMode = 'cards' | 'list'

const nav = [
  { name: 'Wishlist' as Page, icon: Heart },
  { name: 'History' as Page, icon: Archive },
  { name: 'Statistics' as Page, icon: SlidersHorizontal },
  { name: 'Achievements' as Page, icon: Award },
  { name: 'Settings' as Page, icon: Settings },
]

const popularCoverIcons: IconName[] = [
  'heart',
  'star',
  'sparkles',
  'book-open',
  'headphones',
  'gamepad-2',
  'camera',
  'coffee',
  'laptop',
  'music',
  'plane',
  'gift',
  'flower-2',
  'bike',
  'ticket',
  'watch',
]
const legacyCoverIcons: Record<string, IconName> = {
  book: 'book-open',
  game: 'gamepad-2',
  travel: 'plane',
  flower: 'flower-2',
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
  const slug = legacyCoverIcons[name || ''] || name || 'heart'
  return iconNames.includes(slug as IconName) ? (slug as IconName) : 'heart'
}

function iconLabel(name: string) {
  return name
    .split('-')
    .map(part => part.charAt(0).toUpperCase() + part.slice(1))
    .join(' ')
}

const shortDate = (value: string) =>
  new Intl.DateTimeFormat('en-US', { month: 'short', day: 'numeric' }).format(
    new Date(value + 'T12:00:00'),
  )

function formatDateField(iso?: string) {
  if (!iso) return ''
  const [year, month, day] = iso.split('-')
  return `${month}/${day}/${year}`
}

function parseDateField(value: string): string | undefined {
  const match = value.match(/^(\d{2})\/(\d{2})\/(\d{4})$/)
  if (!match) return
  const [, month, day, year] = match
  const date = new Date(Number(year), Number(month) - 1, Number(day))
  if (
    date.getFullYear() !== Number(year) ||
    date.getMonth() !== Number(month) - 1 ||
    date.getDate() !== Number(day)
  ) {
    return
  }
  return `${year}-${month}-${day}`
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

  useEffect(() => {
    loadData().then(loaded => {
      setData(loaded)
      setReady(true)
    })
  }, [])

  useEffect(() => {
    if (!ready) return
    saveData(data).catch(() => notify('Could not save changes locally.'))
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
    notify(isNew ? 'Added to your wishlist' : 'Wish updated')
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
    notify(status === 'achieved' ? 'Marked as achieved' : 'Moved to history')
  }

  function removeWish(wish: Wish) {
    if (!window.confirm(`Permanently delete “${wish.name}”? This cannot be undone.`)) return
    setData(current => ({
      ...current,
      wishes: current.wishes.filter(item => item.id !== wish.id),
      achievements: current.achievements.filter(item => item.wishId !== wish.id),
    }))
    setModal(null)
    notify('Wish permanently deleted')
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
      if (!file.name.toLowerCase().endsWith('.zip')) throw Error('Choose a Wishiel ZIP backup.')
      const loaded = importZip(new Uint8Array(await file.arrayBuffer()))
      if (!window.confirm('Replace your current Wishiel data with this backup?')) return
      setData(loaded)
      setPage('Wishlist')
      notify('Backup restored successfully')
    } catch (error) {
      notify(error instanceof Error ? error.message : 'Could not read this backup')
    }
  }

  function exportData() {
    try {
      downloadBackup(data)
      notify('Backup downloaded')
    } catch {
      notify('Could not create backup')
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
    <div className="app-shell">
      <Sidebar
        page={page}
        collapsed={collapsed}
        onCollapse={() => setCollapsed(value => !value)}
        onNavigate={navigate}
        activeCount={activeWishes.length}
      />

      <main className="main">
        <Topbar page={page} onNavigate={navigate} />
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
            Wishiel <span className="footer-dot">·</span> Made for the things you’re waiting for
          </span>
          <span>Nothing leaves this device.</span>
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
  return (
    <aside className={`sidebar ${collapsed ? 'collapsed' : ''}`}>
      <div className="brand">
        <BrandMark size={34} />
        {!collapsed && (
          <div className="brand-text">
            <span className="brand-name">Wishiel</span>
            <span className="local-label">PERSONAL</span>
          </div>
        )}
      </div>

      <div className="side-caption">{!collapsed && 'YOUR SPACE'}</div>

      <nav aria-label="Main navigation">
        {nav
          .filter(({ name }) => name !== 'Settings')
          .map(({ name, icon: Icon }) => (
            <NavButton
              key={name}
              active={page === name}
              label={name}
              icon={<Icon size={21} />}
              count={name === 'Wishlist' ? activeCount : undefined}
              collapsed={collapsed}
              onClick={() => onNavigate(name)}
            />
          ))}
      </nav>

      <div className="side-bottom">
        <NavButton
          active={page === 'Settings'}
          label="Settings"
          icon={<Settings size={21} />}
          collapsed={collapsed}
          className="bottom-settings"
          onClick={() => onNavigate('Settings')}
        />
        {!collapsed && (
          <div className="side-note">
            <span className="note-dot" />
            <span>Your wishes stay on this device</span>
          </div>
        )}
        <button
          type="button"
          className="collapse-button"
          onClick={onCollapse}
          aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
          title={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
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
  icon,
  count,
  collapsed,
  className = '',
  onClick,
}: {
  active: boolean
  label: string
  icon: ReactNode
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
      <span className="nav-icon">{icon}</span>
      <span className="nav-label">{label}</span>
      {count !== undefined && <span className="nav-count">{count}</span>}
    </motion.button>
  )
}

function Topbar({ page, onNavigate }: { page: Page; onNavigate: (page: Page) => void }) {
  const { resolvedMode, toggleMode } = useTheme()
  return (
    <header className="topbar">
      <div className="breadcrumb">
        <span>Personal space</span>
        <span className="crumb-sep">/</span>
        <b>{page}</b>
      </div>
      <div className="top-actions">
        <span className="private-pill">
          <span />
          Local only
        </span>
        <IconButton
          label={resolvedMode === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'}
          onClick={toggleMode}
        >
          {resolvedMode === 'dark' ? <Sun size={20} /> : <Moon size={20} />}
        </IconButton>
        <IconButton label="Change accent color" onClick={() => onNavigate('Settings')}>
          <span className="accent-dot" />
        </IconButton>
        <div className="avatar" aria-hidden="true">
          W
        </div>
      </div>
    </header>
  )
}

function PageHeading({
  title,
  subtitle,
  accent,
  children,
}: {
  title: string
  subtitle?: string
  accent?: string
  children?: ReactNode
}) {
  return (
    <div className="page-heading">
      <div className="page-heading__text">
        <h1>
          {title}
          {accent && <span className="heading-accent">{accent}</span>}
        </h1>
        {subtitle && <p className="subheading">{subtitle}</p>}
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
  return (
    <>
      <PageHeading
        title="Wishlist"
        accent="."
        subtitle="A quiet place to keep the things you are waiting for."
      >
        <Button variant="filled" onClick={onAdd}>
          <Plus size={18} />
          <span className="button-label">Add a wish</span>
        </Button>
      </PageHeading>

      <div className="toolbar">
        <div className="search-box">
          <Search size={19} />
          <input
            aria-label="Search wishes"
            placeholder="Search your wishes"
            value={query}
            onChange={event => onQuery(event.target.value)}
          />
          {query && (
            <button type="button" className="bare" aria-label="Clear search" onClick={() => onQuery('')}>
              <X size={16} />
            </button>
          )}
        </div>

        <div className="toolbar-right">
          <div className="category-filter">
            <SlidersHorizontal size={17} />
            <ThemedSelect
              ariaLabel="Filter by category"
              value={filter}
              options={['All', ...categories]}
              onChange={onFilter}
            />
          </div>
          <Segmented
            ariaLabel="Wishlist view"
            value={view}
            options={viewOptions}
            onChange={onView}
            layoutId="view-segmented"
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
            <h2>Your list starts here.</h2>
            <p>Save the things you are looking forward to, at your own pace.</p>
          </div>
          <Button variant="filled" onClick={onAdd}>
            <Plus size={18} />
            Add your first wish
          </Button>
        </section>
      ) : wishes.length === 0 ? (
        <div className="no-results">
          <Search size={22} />
          <span>No wishes match this search.</span>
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
  const days = daysBetween(wish.createdAt)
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
            <span>Something to look forward to</span>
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
          <span>Waiting</span>
          <b>{durationLabel(days)}</b>
        </div>
        <div className="card-footer">
          <div className="date-stat">
            <span>Since {shortDate(wish.createdAt)}</span>
            {wish.targetDate && (
              <span className="target-info">
                <CalendarDays size={13} />
                {shortDate(wish.targetDate)} <i>·</i> {targetLabel(wish.targetDate)}
              </span>
            )}
          </div>
          {wish.price && <div className="price-stat">≈ {wish.price}</div>}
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
  const achieved = history.filter(wish => wish.status === 'achieved').length
  const discarded = history.filter(wish => wish.status === 'discarded').length
  const tabs = [
    { value: 'All', label: 'All', count: history.length },
    { value: 'Achieved', label: 'Achieved', count: achieved },
    { value: 'Discarded', label: 'Discarded', count: discarded },
  ]

  return (
    <>
      <PageHeading
        title="History"
        accent="."
        subtitle="Wishes you achieved or chose to let go, kept with care."
      />

      <div className="toolbar">
        <div className="history-tabs" role="tablist" aria-label="History filters">
          {tabs.map(tab => (
            <button
              key={tab.value}
              type="button"
              role="tab"
              aria-selected={filter === tab.value}
              className={filter === tab.value ? 'active' : ''}
              onClick={() => onFilter(tab.value)}
            >
              {tab.label}
              <span>{tab.count}</span>
            </button>
          ))}
        </div>
        <div className="search-box">
          <Search size={19} />
          <input
            aria-label="Search history"
            placeholder="Search history"
            value={query}
            onChange={event => onQuery(event.target.value)}
          />
        </div>
      </div>

      {history.length === 0 ? (
        <EmptySimple
          icon={<Archive />}
          title="Nothing in history yet."
          text="Wishes you achieve or let go of will find a home here."
        />
      ) : wishes.length === 0 ? (
        <EmptySimple
          icon={<Search />}
          title="No matches found."
          text="Try another search or status filter."
        />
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
                  {wish.category} · Added {shortDate(wish.createdAt)}
                </span>
              </div>
              <div className={`status-pill ${wish.status}`}>
                {wish.status === 'achieved' ? <Check size={14} /> : <X size={14} />}
                {wish.status}
              </div>
              <div className="history-meta">
                <span>Waited</span>
                <b>{durationLabel(daysBetween(wish.createdAt, wish.endedAt))}</b>
              </div>
              <div className="history-date">
                {wish.status === 'achieved' ? 'Achieved' : 'Let go'}{' '}
                {wish.endedAt ? shortDate(wish.endedAt) : ''}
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
  const active = wishes.filter(wish => wish.status === 'active')
  const discarded = wishes.filter(wish => wish.status === 'discarded')
  const record = wishes.reduce(
    (max, wish) => Math.max(max, daysBetween(wish.createdAt, wish.endedAt || today())),
    0,
  )

  return (
    <>
      <PageHeading
        title="Statistics"
        accent="."
        subtitle="A gentle look at the time you have spent waiting."
      />
      <div className="stat-grid">
        <div className="stat-card">
          <div className="stat-top">
            <span>Active wishes</span>
            <Heart size={20} />
          </div>
          <div className="stat-number">{active.length}</div>
          <div className="stat-foot">Currently on your list</div>
          <div className="stat-rule">
            <span style={{ width: active.length ? '42%' : '5%' }} />
          </div>
        </div>
        <div className="stat-card">
          <div className="stat-top">
            <span>Personal waiting record</span>
            <Clock3 size={20} />
          </div>
          <div className="stat-number">{durationLabel(record)}</div>
          <div className="stat-foot">The longest you’ve waited for a wish</div>
          <div className="stat-rule">
            <span style={{ width: record ? `${Math.min(100, (record / 365) * 100)}%` : '5%' }} />
          </div>
        </div>
        <div className="stat-card">
          <div className="stat-top">
            <span>Wishes discarded</span>
            <Archive size={20} />
          </div>
          <div className="stat-number">{discarded.length}</div>
          <div className="stat-foot">Things you chose to let go</div>
          <div className="stat-rule">
            <span style={{ width: discarded.length ? '28%' : '5%' }} />
          </div>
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
  const active = wishes.filter(wish => wish.status === 'active')
  const count = achievements.length
  return (
    <>
      <PageHeading
        title="Achievements"
        accent="."
        subtitle="Small rewards for the patience you practice."
      >
        <span className="achievement-count">
          <Award size={18} />
          <span>{count} unlocked</span>
        </span>
      </PageHeading>

      <section className="milestone-panel">
        <div className="panel-heading">
          <div>
            <h2>Waiting milestones</h2>
            <p>Unlocked while a wish is active. Always yours to keep.</p>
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
                  <strong>{milestone} days of patience</strong>
                  <span>
                    {unlocked.length
                      ? `${unlocked.length} wish${unlocked.length === 1 ? '' : 'es'} reached this milestone`
                      : qualified.length
                        ? `${qualified.length} active wish${qualified.length === 1 ? '' : 'es'} ready to unlock`
                        : 'Keep a wish active to reach this milestone'}
                  </span>
                </div>
                <div className="milestone-date">
                  {unlocked.length
                    ? `Unlocked ${dateLabel(unlocked[unlocked.length - 1].unlockedAt)}`
                    : `${milestone} days`}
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
              <h2>Your waiting story</h2>
              <p>Milestones earned along the way.</p>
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
                    <b>{achievement.milestone} days</b>
                    <span>{achievement.wishName}</span>
                  </div>
                  <time>{dateLabel(achievement.unlockedAt)}</time>
                </div>
              ))}
          </div>
        </section>
      ) : (
        <div className="achievement-note">
          <CircleHelp size={18} /> Milestones unlock automatically as you wait with an active wish.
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
  const [category, setCategory] = useState('')
  const { accent, setAccent, mode, setMode, isCustomAccent, resetAccent } = useTheme()

  return (
    <>
      <PageHeading
        title="Settings"
        accent="."
        subtitle="Make Wishiel feel like your own space."
      />

      <div className="settings-layout">
        <section className="settings-section">
          <div className="settings-title">
            <h2>Appearance</h2>
            <p>Pick a theme and one accent color. Every surface adapts to both.</p>
          </div>
          <div className="settings-content appearance-content">
            <div className="settings-row">
              <div>
                <b>Theme</b>
                <span>Independent from your accent color</span>
              </div>
              <Segmented
                ariaLabel="Color theme"
                value={mode}
                options={themeOptions}
                onChange={setMode}
                layoutId="theme-segmented"
                className="theme-segmented"
              />
            </div>

            <div className="settings-block">
              <div className="settings-block__head">
                <div>
                  <b>Accent color</b>
                  <span>Generates a full M3 tonal palette for light and dark.</span>
                </div>
                <span className="accent-preview" aria-hidden="true">
                  <i className="accent-preview__primary" />
                  <i className="accent-preview__container" />
                  <i className="accent-preview__tertiary" />
                </span>
              </div>

              <div className="accent-grid" role="group" aria-label="Accent color presets">
                {ACCENT_PRESETS.map((preset: AccentPreset) => {
                  const selected = preset.color.toUpperCase() === accent.toUpperCase()
                  return (
                    <button
                      key={preset.id}
                      type="button"
                      className={`accent-option ${selected ? 'selected' : ''}`}
                      style={{ '--swatch-color': preset.color } as AccentSwatchStyle}
                      aria-pressed={selected}
                      onClick={() => setAccent(preset.color)}
                    >
                      <span className="accent-swatch" />
                      <span className="accent-option__name">{preset.name}</span>
                      <span className="accent-option__check">{selected && <Check size={15} />}</span>
                    </button>
                  )
                })}
              </div>

              <div className="accent-custom">
                <label className="accent-custom__picker">
                  <span>Custom accent</span>
                  <input
                    type="color"
                    aria-label="Custom accent color"
                    value={accent}
                    onChange={event => setAccent(event.target.value)}
                  />
                </label>
                <code>{accent}</code>
                {(isCustomAccent || accent !== ACCENT_PRESETS[0].color) && (
                  <Button variant="text" size="sm" onClick={resetAccent}>
                    <RotateCcw size={15} />
                    Reset
                  </Button>
                )}
              </div>
            </div>
          </div>
        </section>

        <section className="settings-section">
          <div className="settings-title">
            <h2>Preferences</h2>
            <p>Choose how your wishes appear and are sorted.</p>
          </div>
          <div className="settings-content preference-content">
            <div className="settings-row">
              <div>
                <b>Default display</b>
                <span>How wishes appear in your list</span>
              </div>
              <ThemedSelect
                ariaLabel="Default display"
                value={data.preferences.view}
                options={['cards', 'list']}
                labels={{ cards: 'Cards', list: 'Compact list' }}
                onChange={value =>
                  setData(current => ({
                    ...current,
                    preferences: { ...current.preferences, view: value as ViewMode },
                  }))
                }
              />
            </div>
            <div className="settings-row">
              <div>
                <b>Default sorting</b>
                <span>Order wishes in your list</span>
              </div>
              <ThemedSelect
                ariaLabel="Default sorting"
                value={data.preferences.sort}
                options={['newest', 'oldest', 'name', 'target']}
                labels={{
                  newest: 'Newest first',
                  oldest: 'Oldest first',
                  name: 'Name',
                  target: 'Target date',
                }}
                onChange={value =>
                  setData(current => ({
                    ...current,
                    preferences: {
                      ...current.preferences,
                      sort: value as AppData['preferences']['sort'],
                    },
                  }))
                }
              />
            </div>
          </div>
        </section>

        <section className="settings-section">
          <div className="settings-title">
            <h2>Your categories</h2>
            <p>Keep your wishes organized.</p>
          </div>
          <div className="settings-content">
            <div className="category-cloud">
              {data.categories.map(categoryName => (
                <span className="category-chip" key={categoryName}>
                  {categoryName}
                  {!['Tech', 'Home', 'Books', 'Style', 'Experiences', 'Other'].includes(categoryName) && (
                    <button
                      type="button"
                      aria-label={`Remove ${categoryName}`}
                      onClick={() => {
                        if (data.wishes.some(wish => wish.category === categoryName)) {
                          notify('Move wishes in this category before removing it.')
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
                  notify('That category already exists.')
                  return
                }
                setData(current => ({ ...current, categories: [...current.categories, value] }))
                setCategory('')
                notify('Category added')
              }}
            >
              <input
                aria-label="New category"
                placeholder="Create a category"
                value={category}
                onChange={event => setCategory(event.target.value)}
                maxLength={24}
              />
              <Button variant="tonal" size="sm" type="submit">
                <Plus size={16} />
                Add
              </Button>
            </form>
          </div>
        </section>

        <section className="settings-section">
          <div className="settings-title">
            <h2>Backup &amp; restore</h2>
            <p>Your data stays on this device.</p>
          </div>
          <div className="settings-content">
            <div className="settings-row">
              <div>
                <b>Export a backup</b>
                <span>Save wishes and uploaded images as a ZIP</span>
              </div>
              <Button variant="outlined" size="sm" onClick={exportData}>
                <Download size={16} />
                Export ZIP
              </Button>
            </div>
            <div className="settings-row">
              <div>
                <b>Restore from backup</b>
                <span>Replace this device’s data with a backup</span>
              </div>
              <label className="m3-button m3-button--outlined m3-button--sm upload-label">
                <Upload size={16} />
                Choose ZIP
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
            <h2>About Wishiel</h2>
            <p>A personal wishlist, stored locally.</p>
          </div>
          <div className="settings-content about-box">
            <div className="about-mark">
              <BrandMark size={38} />
            </div>
            <div>
              <b>
                Wishiel <span>Version 1.0</span>
              </b>
              <p>Your wishes stay in this browser. No account or cloud sync.</p>
            </div>
            <span className="local-badge">LOCAL BY DESIGN</span>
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
  const { accent } = useTheme()
  const [form, setForm] = useState({ ...wish, targetDate: formatDateField(wish.targetDate) })
  const [imageMode, setImageMode] = useState<'upload' | 'url' | 'icon'>(
    wish.coverIcon ? 'icon' : wish.image?.startsWith('data:') ? 'upload' : wish.image ? 'url' : 'upload',
  )
  const [achievedDate, setAchievedDate] = useState(formatDateField(today()))
  const [dateError, setDateError] = useState('')
  const [nameError, setNameError] = useState('')
  const [urlError, setUrlError] = useState('')
  const [showAchieve, setShowAchieve] = useState(false)
  const [iconSearch, setIconSearch] = useState('')
  const nameRef = useRef<HTMLInputElement>(null)
  const urlRef = useRef<HTMLInputElement>(null)

  const iconResults = useMemo(() => {
    const normalized = iconSearch.trim().toLowerCase().replace(/[\s-]+/g, '')
    const matches = normalized
      ? (iconNames as IconName[]).filter(name => name.replace(/-/g, '').includes(normalized))
      : popularCoverIcons
    return { total: matches.length, names: matches.slice(0, 48) }
  }, [iconSearch])

  useEffect(() => {
    setForm({ ...wish, targetDate: formatDateField(wish.targetDate) })
    setDateError('')
    setNameError('')
    setUrlError('')
    setAchievedDate(formatDateField(today()))
    setIconSearch('')
    setShowAchieve(false)
    setImageMode(
      wish.coverIcon ? 'icon' : wish.image?.startsWith('data:') ? 'upload' : wish.image ? 'url' : 'upload',
    )
  }, [wish, mode])

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose()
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
        <IconButton label="Close" className="modal-close" onClick={onClose}>
          <X size={21} />
        </IconButton>

        {editing ? (
          <>
            <div className="modal-kicker">
              {wish.id ? 'MAKE AN UPDATE' : 'A NEW THING TO LOOK FORWARD TO'}
            </div>
            <h2 id="modal-title" className="modal-title">
              {wish.id ? 'Edit your wish' : 'Add a wish'}
              <span>.</span>
            </h2>
            <p className="modal-description">
              {wish.id
                ? 'Your waiting story stays right where it began.'
                : 'Save the things you’re looking forward to, at your own pace.'}
            </p>

            <form
              className="wish-form"
              noValidate
              onSubmit={event => {
                event.preventDefault()
                const name = form.name.trim()
                if (!name) {
                  setNameError('Give this wish a name.')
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
                    setUrlError('Enter a valid URL, such as https://example.com.')
                    urlRef.current?.focus()
                    return
                  }
                }
                setUrlError('')
                const targetDate = form.targetDate ? parseDateField(form.targetDate) : ''
                if (form.targetDate && !targetDate) {
                  setDateError('Enter a valid date as MM/DD/YYYY.')
                  return
                }
                setDateError('')
                onSave({ ...form, targetDate: targetDate || '', name, url })
              }}
            >
              <label className="field">
                <span>
                  Name <i>Required</i>
                </span>
                <input
                  ref={nameRef}
                  autoFocus
                  required
                  aria-required="true"
                  aria-invalid={!!nameError}
                  aria-describedby={nameError ? 'wish-name-error' : undefined}
                  maxLength={100}
                  placeholder="What are you wishing for?"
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
                  Image <i>Optional</i>
                </span>
                <div className="image-source" role="group" aria-label="Image source">
                  <button
                    type="button"
                    className={imageMode === 'upload' ? 'selected' : ''}
                    onClick={() => selectCoverMode('upload')}
                  >
                    <ImagePlus size={16} /> Upload image
                  </button>
                  <button
                    type="button"
                    className={imageMode === 'url' ? 'selected' : ''}
                    onClick={() => selectCoverMode('url')}
                  >
                    <ExternalLink size={16} /> Image URL
                  </button>
                  <button
                    type="button"
                    className={imageMode === 'icon' ? 'selected' : ''}
                    onClick={() => selectCoverMode('icon')}
                  >
                    <Sparkles size={16} /> Icon cover
                  </button>
                </div>

                {imageMode === 'upload' ? (
                  <label className="file-drop">
                    {form.image ? (
                      <img src={form.image} alt="Image preview" />
                    ) : (
                      <>
                        <ImagePlus size={22} />
                        <span>Choose an image from your computer</span>
                        <small>JPG, PNG, GIF or WebP · up to 5 MB</small>
                      </>
                    )}
                    <input
                      type="file"
                      accept="image/png,image/jpeg,image/webp,image/gif"
                      onChange={event => {
                        const file = event.target.files?.[0]
                        if (!file) return
                        if (file.size > 5 * 1024 * 1024) {
                          alert('Choose an image smaller than 5 MB.')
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
                        Remove image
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
                      <span>Cover preview</span>
                    </div>
                    <div className="cover-icon-picker">
                      <label className="cover-icon-search">
                        <Search size={17} />
                        <input
                          aria-label="Search Lucide icons"
                          placeholder="Search all Lucide icons"
                          value={iconSearch}
                          onChange={event => setIconSearch(event.target.value)}
                        />
                        <span>{iconResults.total.toLocaleString()}</span>
                      </label>
                      <div className="cover-icon-grid" role="group" aria-label="Cover icon">
                        {iconResults.total > 48 && (
                          <div className="cover-icon-empty cover-icon-count">
                            Showing 48 of {iconResults.total.toLocaleString()} matches. Refine your
                            search.
                          </div>
                        )}
                        {iconResults.names.length ? (
                          iconResults.names.map(name => (
                            <button
                              type="button"
                              key={name}
                              title={iconLabel(name)}
                              aria-label={`${iconLabel(name)} cover icon`}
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
                          <div className="cover-icon-empty">No matching icons.</div>
                        )}
                      </div>
                    </div>
                    <label className="cover-color-field">
                      <span>Cover color</span>
                      <div>
                        <input
                          type="color"
                          aria-label="Cover color"
                          value={form.coverColor || accent}
                          onChange={event => change('coverColor', event.target.value)}
                        />
                        <code>{form.coverColor || accent}</code>
                      </div>
                    </label>
                  </div>
                )}
              </div>

              <label className="field">
                <span>
                  Notes <i>Optional</i>
                </span>
                <textarea
                  rows={3}
                  placeholder="A little more about it…"
                  value={form.notes}
                  onChange={event => change('notes', event.target.value)}
                  maxLength={500}
                />
              </label>

              <div className="form-two">
                <label className="field">
                  <span>
                    Category <i>Required</i>
                  </span>
                  <ThemedSelect
                    ariaLabel="Category"
                    value={form.category || categories[0]}
                    options={categories}
                    onChange={value => change('category', value)}
                  />
                </label>
                <label className="field">
                  <span>
                    Approx. price <i>Optional</i>
                  </span>
                  <input
                    placeholder="e.g. $45"
                    value={form.price}
                    onChange={event => change('price', event.target.value)}
                    maxLength={30}
                  />
                </label>
              </div>

              <label className="field">
                <span>
                  Product link <i>Optional</i>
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

              <label className="field">
                <span>
                  Target date <i>Optional</i>
                </span>
                <input
                  type="text"
                  inputMode="numeric"
                  placeholder="MM/DD/YYYY"
                  maxLength={10}
                  value={form.targetDate || ''}
                  aria-invalid={!!dateError}
                  onChange={event => {
                    change('targetDate', event.target.value)
                    setDateError('')
                  }}
                />
                {dateError && <small className="field-error">{dateError}</small>}
              </label>

              <div className="form-footer">
                <span>
                  {wish.id
                    ? `Added ${dateLabel(wish.createdAt)} · date stays unchanged`
                    : 'Your waiting time starts today.'}
                </span>
                <div>
                  <Button variant="text" onClick={onClose}>
                    Cancel
                  </Button>
                  <Button variant="filled" type="submit">
                    <Check size={17} />
                    {wish.id ? 'Save changes' : 'Add to wishlist'}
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
                  <span>A wish worth waiting for</span>
                </div>
              )}
              <span className="category-tag">{wish.category}</span>
            </div>

            <div className="detail-head">
              <div>
                <span className="modal-kicker">
                  {wish.status === 'active'
                    ? 'ON YOUR WISHLIST'
                    : wish.status === 'achieved'
                      ? 'A WISH FULFILLED'
                      : 'LET GO, WITH CARE'}
                </span>
                <h2 id="modal-title" className="modal-title detail-title">
                  {wish.name}
                  <span>.</span>
                </h2>
              </div>
              <Button variant="tonal" size="sm" onClick={onEdit}>
                Edit wish
              </Button>
            </div>

            {wish.notes && <p className="detail-notes">{wish.notes}</p>}

            <div className="detail-stats">
              <div>
                <span>Waiting for</span>
                <b>{durationLabel(days)}</b>
              </div>
              <div>
                <span>Added</span>
                <b>{dateLabel(wish.createdAt)}</b>
              </div>
              {wish.targetDate && (
                <div>
                  <span>Target date</span>
                  <b>
                    {dateLabel(wish.targetDate)} <small>· {targetLabel(wish.targetDate)}</small>
                  </b>
                </div>
              )}
              {wish.price && (
                <div>
                  <span>Approx. price</span>
                  <b>{wish.price}</b>
                </div>
              )}
              {wish.endedAt && (
                <div>
                  <span>{wish.status === 'achieved' ? 'Achieved' : 'Discarded'}</span>
                  <b>{dateLabel(wish.endedAt)}</b>
                </div>
              )}
            </div>

            {wish.url && (
              <a className="product-link" href={wish.url} target="_blank" rel="noreferrer">
                <ExternalLink size={16} /> Open product link
              </a>
            )}

            {wish.status === 'active' ? (
              <div className="detail-actions">
                <Button variant="text" onClick={() => onStatus('discarded')}>
                  Let this one go
                </Button>
                <div className="active-detail-actions">
                  <Button variant="danger-quiet" onClick={() => onDelete(wish)}>
                    <Trash2 size={16} /> Delete
                  </Button>
                  <Button variant="filled" onClick={() => setShowAchieve(value => !value)}>
                    <Check size={17} /> I got this
                  </Button>
                </div>
                {showAchieve && (
                  <div className="achieve-date">
                    <label>
                      Achievement date
                      <input
                        type="text"
                        inputMode="numeric"
                        placeholder="MM/DD/YYYY"
                        maxLength={10}
                        value={achievedDate}
                        onChange={event => setAchievedDate(event.target.value)}
                      />
                    </label>
                    <Button
                      variant="filled"
                      size="sm"
                      disabled={!parseDateField(achievedDate) || parseDateField(achievedDate)! > today()}
                      onClick={() => {
                        const date = parseDateField(achievedDate)
                        if (date) onStatus('achieved', date)
                      }}
                    >
                      Confirm
                    </Button>
                  </div>
                )}
              </div>
            ) : (
              <div className="detail-actions">
                <span className={`status-pill ${wish.status}`}>
                  {wish.status === 'achieved' ? <Check size={14} /> : <X size={14} />} {wish.status}
                </span>
                <Button variant="danger-quiet" onClick={() => onDelete(wish)}>
                  <Trash2 size={16} /> Delete permanently
                </Button>
              </div>
            )}
          </>
        )}
      </motion.section>
    </motion.div>
  )
}

function EmptySimple({ icon, title, text }: { icon: ReactNode; title: string; text: string }) {
  return (
    <section className="empty-simple">
      <div>{icon}</div>
      <h2>{title}</h2>
      <p>{text}</p>
    </section>
  )
}

export default App
