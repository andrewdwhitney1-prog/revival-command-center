import { useState, useEffect, useCallback } from 'react'
import { GlobalStyles, T, MONO, COND, SANS, OFFICE_COLORS } from './components/shared'
import { fetchHealthData } from './data/api'
import Home         from './pages/dashboard'
import Revenue      from './pages/revenue'
import RecruitingCRM from './pages/recruiting'
import Roster       from './pages/roster'
import CalendarPage from './pages/calendar'
import Heatmap      from './pages/heatmap'
import Presentations from './pages/presentations'
import Automations  from './pages/automations'
import Settings     from './pages/settings'

// ── NAV ITEMS ──────────────────────────────────────────────────────────────────
const NAV = [
  { id:'home',       label:'Command Center', icon:'⌘',  color:T.cyan,    group:'main' },
  { id:'revenue',    label:'Revenue & Deals',icon:'💰', color:'#4CAF72', group:'main' },
  { id:'pipeline',   label:'Recruiting CRM', icon:'◈',  color:T.gold,    group:'main' },
  { id:'roster',     label:'Org Chart',      icon:'👥', color:'#4A7FA5', group:'main' },
  { id:'dataday',    label:'Data Day',       icon:'⚡', color:T.cyan,    group:'tools' },
  { id:'presentations',label:'Presentations',icon:'📊', color:T.purple,  group:'tools' },
  { id:'calendar',   label:'Calendar',       icon:'📅', color:'#E07A22', group:'tools' },
  { id:'heatmap',    label:'Heatmap',        icon:'🗺', color:T.teal,    group:'tools' },
  { id:'automations',label:'Automations',    icon:'🤖', color:'#9B72CF', group:'system' },
  { id:'settings',   label:'Settings',       icon:'⚙',  color:T.muted,   group:'system' },
]

const GROUPS = [
  { id:'main',   label:'OPERATIONS'  },
  { id:'tools',  label:'TOOLS'       },
  { id:'system', label:'SYSTEM'      },
]

// ── TOP BAR ───────────────────────────────────────────────────────────────────
function TopBar({ page, officeFilter, setOfficeFilter, sidebarOpen, setSidebarOpen, lastSync, isMobile }) {
  const navItem = NAV.find(n => n.id === page)
  const [time, setTime] = useState(new Date())
  useEffect(() => { const t = setInterval(() => setTime(new Date()), 1000); return () => clearInterval(t) }, [])

  return (
    <div style={{
      height: 52, flexShrink: 0, borderBottom: `1px solid ${T.border}`,
      background: 'rgba(7,8,10,0.98)', display: 'flex', alignItems: 'center',
      padding: '0 12px', gap: 8, position: 'relative', zIndex: 100,
      backdropFilter: 'blur(16px)',
    }}>
      {/* Hamburger / logo */}
      <button
        onClick={() => setSidebarOpen(o => !o)}
        aria-label={sidebarOpen ? 'Close navigation menu' : 'Open navigation menu'}
        style={{ background: 'none', border: `1px solid ${T.border}`, borderRadius: 8, width: 44, height: 44, color: T.muted, cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 16, flexShrink: 0 }}
      >☰</button>

      {/* Page title */}
      <div style={{ display: 'flex', alignItems: 'center', gap: 6, minWidth: 0, flex: 1 }}>
        <span style={{ fontSize: 15, flexShrink: 0 }}>{navItem?.icon}</span>
        <span style={{ fontFamily: COND, fontSize: isMobile ? 13 : 16, fontWeight: 800, letterSpacing: '0.06em', color: navItem?.color || T.text, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
          {navItem?.label?.toUpperCase()}
        </span>
      </div>

      {/* Right: live clock + sync */}
      <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexShrink: 0 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 4, background: `${T.teal}10`, border: `1px solid ${T.teal}30`, borderRadius: 7, padding: '4px 8px' }}>
          <span style={{ width: 5, height: 5, borderRadius: '50%', background: T.teal, boxShadow: `0 0 6px ${T.teal}`, flexShrink: 0 }} />
          <span style={{ fontFamily: MONO, fontSize: 9, color: T.teal, letterSpacing: '0.08em' }}>LIVE</span>
        </div>
        {!isMobile && (
          <div style={{ fontFamily: MONO, fontSize: 11, color: T.muted, whiteSpace: 'nowrap' }}>
            {time.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', second: '2-digit' })}
          </div>
        )}
        {!isMobile && lastSync && (
          <div style={{ fontFamily: MONO, fontSize: 9, color: 'rgba(255,255,255,0.2)', whiteSpace: 'nowrap' }}>
            LAST SYNC {new Date(lastSync).toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' })}
          </div>
        )}
      </div>
    </div>
  )
}

// ── SIDEBAR NAV ───────────────────────────────────────────────────────────────
function Sidebar({ page, setPage, open, isMobile, onClose }) {
  // On mobile, sidebar is a fixed overlay. On desktop, it's a flex item.
  const sidebarStyle = isMobile
    ? {
        position: 'fixed', top: 52, left: 0, bottom: 0,
        width: open ? 220 : 0, overflow: 'hidden',
        background: T.surface, borderRight: `1px solid ${T.border}`,
        transition: 'width 0.22s ease', display: 'flex', flexDirection: 'column',
        zIndex: 200,
        boxShadow: open ? '4px 0 24px rgba(0,0,0,0.6)' : 'none',
      }
    : {
        width: open ? 220 : 0, flexShrink: 0, overflow: 'hidden',
        background: T.surface, borderRight: `1px solid ${T.border}`,
        transition: 'width 0.2s ease', display: 'flex', flexDirection: 'column',
        zIndex: 102,
      }

  return (
    <>
      {/* Mobile backdrop — tap to close */}
      {isMobile && open && (
        <div
          onClick={onClose}
          style={{ position: 'fixed', inset: 0, top: 52, background: 'rgba(0,0,0,0.55)', zIndex: 199, backdropFilter: 'blur(2px)' }}
        />
      )}
      <div style={sidebarStyle}>
        <div style={{ width: 220, padding: '12px 8px', flex: 1, overflow: 'auto' }}>
          {/* Logo */}
          <div style={{ padding: '12px 12px 16px', marginBottom: 4 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              <div style={{ width: 32, height: 32, borderRadius: 8, background: `linear-gradient(135deg,${T.cyan}25,${T.gold}15)`, border: `1px solid ${T.cyan}35`, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 14, boxShadow: `0 0 12px ${T.cyan}40` }}>⚡</div>
              <div>
                <div style={{ fontFamily: COND, fontSize: 13, fontWeight: 900, color: T.text, letterSpacing: '0.08em', lineHeight: 1 }}>REVIVAL</div>
                <div style={{ fontFamily: MONO, fontSize: 8, color: T.muted, letterSpacing: '0.15em' }}>COMMAND CENTER</div>
              </div>
            </div>
          </div>

          {/* Nav groups */}
          {GROUPS.map(group => {
            const items = NAV.filter(n => n.group === group.id)
            return (
              <div key={group.id} style={{ marginBottom: 16 }}>
                <div style={{ fontFamily: MONO, fontSize: 8, color: 'rgba(255,255,255,0.2)', letterSpacing: '0.2em', padding: '4px 12px 6px', textTransform: 'uppercase' }}>{group.label}</div>
                {items.map(item => {
                  const active = page === item.id
                  return (
                    <button key={item.id} onClick={() => { setPage(item.id); if (isMobile) onClose() }}
                      style={{ width: '100%', display: 'flex', alignItems: 'center', gap: 10, padding: '11px 12px', borderRadius: 9, border: `1px solid ${active ? item.color+'40' : 'transparent'}`, background: active ? `${item.color}15` : 'transparent', color: active ? item.color : T.muted, fontFamily: COND, fontSize: 13, fontWeight: 700, letterSpacing: '0.04em', cursor: 'pointer', textAlign: 'left', transition: 'all 0.15s', marginBottom: 2 }}
                      onMouseEnter={e => { if (!active) { e.currentTarget.style.background = 'rgba(255,255,255,0.04)'; e.currentTarget.style.color = T.text } }}
                      onMouseLeave={e => { if (!active) { e.currentTarget.style.background = 'transparent'; e.currentTarget.style.color = T.muted } }}
                    >
                      <span style={{ fontSize: 16, width: 20, textAlign: 'center', flexShrink: 0 }}>{item.icon}</span>
                      <span style={{ whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{item.label}</span>
                      {active && <div style={{ marginLeft: 'auto', width: 4, height: 4, borderRadius: '50%', background: item.color, flexShrink: 0 }} />}
                    </button>
                  )
                })}
              </div>
            )
          })}

          {/* Bottom: version */}
          <div style={{ padding: '12px', marginTop: 'auto', borderTop: `1px solid ${T.border}`, paddingTop: 12 }}>
            <div style={{ fontFamily: MONO, fontSize: 8, color: 'rgba(255,255,255,0.15)', letterSpacing: '0.12em' }}>
              POWERED BY CAESAR AI<br />
              OpenClaw 2026.3.2 · claude-sonnet-4
            </div>
          </div>
        </div>
      </div>
    </>
  )
}

// ── DATA DAY IFRAME ───────────────────────────────────────────────────────────
function DataDay() {
  return (
    <iframe
      src="/dataday/"
      style={{ flex: 1, width: '100%', height: '100%', border: 'none', display: 'block' }}
      title="Data Day Dashboard"
    />
  )
}

// ── APP SHELL ─────────────────────────────────────────────────────────────────
export default function App() {
  const [page, setPage]               = useState('home')
  const [officeFilter, setOfficeFilter] = useState('All')
  const [isMobile, setIsMobile]       = useState(() => window.innerWidth < 768)
  const [sidebarOpen, setSidebarOpen] = useState(() => window.innerWidth >= 768)
  const [lastSync, setLastSync]       = useState(null)

  // Track viewport size — auto-open sidebar on desktop, auto-close on mobile
  useEffect(() => {
    let wasMobile = window.innerWidth < 768
    function onResize() {
      const mobile = window.innerWidth < 768
      setIsMobile(mobile)
      if (!mobile && wasMobile) setSidebarOpen(true)   // desktop: open
      if (mobile && !wasMobile) setSidebarOpen(false)  // mobile: close
      wasMobile = mobile
    }
    window.addEventListener('resize', onResize)
    return () => window.removeEventListener('resize', onResize)
  }, [])

  const closeSidebar = useCallback(() => setSidebarOpen(false), [])

  // Fetch health data to get last sync time for the topbar
  useEffect(() => {
    fetchHealthData().then(d => {
      if (d?.generated_at) setLastSync(d.generated_at)
    }).catch(() => {})
  }, [])

  return (
    <div style={{ position: 'fixed', inset: 0, display: 'flex', flexDirection: 'column', background: T.bg, overflow: 'hidden', fontFamily: COND }}>
      <GlobalStyles />

      {/* Top bar */}
      <TopBar page={page} officeFilter={officeFilter} setOfficeFilter={setOfficeFilter} sidebarOpen={sidebarOpen} setSidebarOpen={setSidebarOpen} lastSync={lastSync} isMobile={isMobile} />

      {/* Body */}
      <div style={{ flex: 1, display: 'flex', overflow: 'hidden', minHeight: 0 }}>
        <Sidebar page={page} setPage={setPage} open={sidebarOpen} isMobile={isMobile} onClose={closeSidebar} />

        {/* Page content */}
        <div style={{ flex: 1, display: 'flex', flexDirection: 'column', overflow: 'hidden', minHeight: 0 }}>
          {page === 'home'          && <Home setPage={setPage} />}
          {page === 'revenue'       && <Revenue />}
          {page === 'pipeline'      && <RecruitingCRM />}
          {page === 'roster'        && <Roster />}
          {page === 'dataday'       && <DataDay />}
          {page === 'presentations' && <Presentations />}
          {page === 'calendar'      && <CalendarPage />}
          {page === 'heatmap'       && <Heatmap />}
          {page === 'automations'   && <Automations />}
          {page === 'settings'      && <Settings />}
        </div>
      </div>
    </div>
  )
}
