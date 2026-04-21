// ── REVIVAL COMMAND CENTER — SHARED COMPONENTS ───────────────────────────────

export const T = {
  bg:       '#07080A', surface:  '#0C0E11', surface2: '#111418',
  surface3: '#161B22', border:   'rgba(255,255,255,0.07)', borderL: 'rgba(255,255,255,0.12)',
  cyan:     '#00D4FF', cyanDim: 'rgba(0,212,255,0.1)',
  gold:     '#C8932A', goldL:   '#E8AF4A',
  teal:     '#00C49A', green:   '#4CAF72',
  red:      '#E05252', orange:  '#E07A22',
  yellow:   '#D4A017', purple:  '#9B72CF',
  blue:     '#4A7FA5',
  text:     '#ECEEF4', muted:  'rgba(255,255,255,0.45)', dim: 'rgba(255,255,255,0.2)',
  glow:     '0 0 20px rgba(0,212,255,0.35)',
  goldGlow: '0 0 20px rgba(200,147,42,0.35)',
}
export const MONO = "'IBM Plex Mono','Courier New',monospace"
export const COND = "'Barlow Condensed','Arial Narrow',sans-serif"
export const SANS = "'Barlow','Inter',sans-serif"

// Minimal global styles injected once
export const GlobalStyles = () => (
  <style>{`
    @import url('https://fonts.googleapis.com/css2?family=Barlow+Condensed:ital,wght@0,400;0,600;0,700;0,800;0,900;1,700&family=Barlow:wght@400;500;600;700&family=IBM+Plex+Mono:wght@400;500;600&display=swap');
    *, *::before, *::after { box-sizing: border-box; }
    html, body, #root { margin:0; padding:0; height:100%; overflow:hidden; background:${T.bg}; color:${T.text}; font-family:${SANS}; }
    ::-webkit-scrollbar { width:4px; height:4px; }
    ::-webkit-scrollbar-track { background:transparent; }
    ::-webkit-scrollbar-thumb { background:rgba(255,255,255,0.1); border-radius:2px; }
    ::-webkit-scrollbar-thumb:hover { background:rgba(255,255,255,0.2); }
    button { font-family:inherit; cursor:pointer; }
    input, select, textarea { font-family:inherit; }
    * { -webkit-tap-highlight-color: transparent; }
    .page-grid { background-image: linear-gradient(rgba(0,212,255,0.018) 1px, transparent 1px), linear-gradient(90deg, rgba(0,212,255,0.018) 1px, transparent 1px); background-size:48px 48px; }
    /* Responsive helpers */
    @media (max-width: 600px) {
      .hide-mobile { display: none !important; }
      .tabbar-scroll { overflow-x: auto; }
      .tabbar-scroll > div { flex-wrap: nowrap !important; }
    }
    @media (min-width: 601px) {
      .show-mobile-only { display: none !important; }
    }
  `}</style>
)

// ── MODAL ────────────────────────────────────────────────────────────────────
export function Modal({ open, onClose, title, children, width = 640 }) {
  if (!open) return null
  return (
    <div
      onClick={onClose}
      style={{ position:'fixed', inset:0, zIndex:1000, background:'rgba(0,0,0,0.75)', display:'flex', alignItems:'center', justifyContent:'center', backdropFilter:'blur(4px)' }}
    >
      <div
        onClick={e => e.stopPropagation()}
        style={{ background:T.surface, border:`1px solid ${T.borderL}`, borderRadius:16, width:'90%', maxWidth:width, maxHeight:'85vh', display:'flex', flexDirection:'column', boxShadow:'0 24px 80px rgba(0,0,0,0.6)' }}
      >
        {/* Header */}
        <div style={{ display:'flex', alignItems:'center', justifyContent:'space-between', padding:'16px 20px', borderBottom:`1px solid ${T.border}`, flexShrink:0 }}>
          <div style={{ fontFamily:COND, fontSize:16, fontWeight:800, letterSpacing:'0.06em', color:T.text }}>{title}</div>
          <button onClick={onClose} style={{ background:'none', border:`1px solid ${T.border}`, borderRadius:6, color:T.muted, width:28, height:28, display:'flex', alignItems:'center', justifyContent:'center', fontSize:14 }}>✕</button>
        </div>
        {/* Body */}
        <div style={{ overflow:'auto', flex:1, padding:'20px' }}>
          {children}
        </div>
      </div>
    </div>
  )
}

// ── BADGE ────────────────────────────────────────────────────────────────────
export function Badge({ label, color = T.cyan, size = 'sm' }) {
  const fs = size === 'sm' ? 9 : 11
  return (
    <span style={{ display:'inline-flex', alignItems:'center', padding:`2px ${size==='sm'?6:8}px`, borderRadius:4, background:`${color}18`, border:`1px solid ${color}40`, color, fontFamily:MONO, fontSize:fs, fontWeight:600, letterSpacing:'0.06em', whiteSpace:'nowrap' }}>
      {label}
    </span>
  )
}

// ── STAT CARD ────────────────────────────────────────────────────────────────
export function StatCard({ label, value, sub, color = T.cyan, icon, onClick }) {
  return (
    <div
      onClick={onClick}
      style={{ background:T.surface2, border:`1px solid ${T.border}`, borderRadius:12, padding:'16px 18px', cursor:onClick?'pointer':'default', transition:'all 0.15s' }}
      onMouseEnter={e => { if(onClick) { e.currentTarget.style.borderColor=`${color}40`; e.currentTarget.style.background=T.surface3 } }}
      onMouseLeave={e => { if(onClick) { e.currentTarget.style.borderColor=T.border; e.currentTarget.style.background=T.surface2 } }}
    >
      <div style={{ display:'flex', alignItems:'center', gap:8, marginBottom:8 }}>
        {icon && <span style={{ fontSize:16 }}>{icon}</span>}
        <div style={{ fontFamily:MONO, fontSize:9, color:T.muted, letterSpacing:'0.12em', textTransform:'uppercase' }}>{label}</div>
      </div>
      <div style={{ fontFamily:COND, fontSize:28, fontWeight:800, color, lineHeight:1 }}>{value}</div>
      {sub && <div style={{ fontFamily:MONO, fontSize:10, color:T.muted, marginTop:4 }}>{sub}</div>}
    </div>
  )
}

// ── PROGRESS BAR ─────────────────────────────────────────────────────────────
export function ProgressBar({ value, max = 100, color = T.cyan, height = 6, label, showPct = true }) {
  const pct = Math.min(100, (value / max) * 100)
  return (
    <div>
      {(label || showPct) && (
        <div style={{ display:'flex', justifyContent:'space-between', marginBottom:4 }}>
          {label && <span style={{ fontFamily:MONO, fontSize:9, color:T.muted, letterSpacing:'0.08em' }}>{label}</span>}
          {showPct && <span style={{ fontFamily:MONO, fontSize:9, color, fontWeight:600 }}>{Math.round(pct)}%</span>}
        </div>
      )}
      <div style={{ height, background:'rgba(255,255,255,0.07)', borderRadius:height, overflow:'hidden' }}>
        <div style={{ height:'100%', width:`${pct}%`, background:`linear-gradient(90deg, ${color}CC, ${color})`, borderRadius:height, transition:'width 0.6s ease', boxShadow:`0 0 8px ${color}60` }} />
      </div>
    </div>
  )
}

// ── SECTION HEADER ────────────────────────────────────────────────────────────
export function SectionHeader({ title, sub, color = T.cyan, action }) {
  return (
    <div style={{ display:'flex', alignItems:'center', justifyContent:'space-between', marginBottom:20 }}>
      <div>
        <div style={{ fontFamily:COND, fontSize:20, fontWeight:800, color, letterSpacing:'0.06em' }}>{title}</div>
        {sub && <div style={{ fontFamily:MONO, fontSize:10, color:T.muted, marginTop:2 }}>{sub}</div>}
      </div>
      {action}
    </div>
  )
}

// ── TAB BAR ───────────────────────────────────────────────────────────────────
export function TabBar({ tabs, active, onChange, color = T.cyan }) {
  return (
    <div style={{ display:'flex', gap:2, background:'rgba(255,255,255,0.04)', borderRadius:10, padding:3, flexShrink:0, overflowX:'auto', maxWidth:'100%' }}>
      {tabs.map(t => {
        const sel = (t.id || t) === active
        return (
          <button
            key={t.id || t}
            onClick={() => onChange(t.id || t)}
            style={{ padding:'6px 16px', borderRadius:7, border:'none', background:sel?`${color}18`:'transparent', color:sel?color:T.muted, fontFamily:COND, fontSize:12, fontWeight:700, letterSpacing:'0.08em', transition:'all 0.15s', display:'flex', alignItems:'center', gap:6, whiteSpace:'nowrap' }}
          >
            {t.icon && <span>{t.icon}</span>}
            {(t.label || t).toUpperCase()}
          </button>
        )
      })}
    </div>
  )
}

// ── PRIMARY BUTTON ────────────────────────────────────────────────────────────
export function Btn({ children, onClick, color = T.cyan, small, icon, outline, disabled }) {
  const bg = outline ? 'transparent' : `${color}18`
  const border = outline ? `1px solid ${T.border}` : `1px solid ${color}40`
  return (
    <button
      onClick={onClick}
      disabled={disabled}
      style={{ display:'inline-flex', alignItems:'center', gap:6, padding:small?'5px 12px':'8px 18px', borderRadius:8, background:bg, border, color:disabled?T.dim:color, fontFamily:COND, fontSize:small?11:13, fontWeight:700, letterSpacing:'0.08em', opacity:disabled?0.5:1, transition:'all 0.15s' }}
      onMouseEnter={e => { if(!disabled) { e.currentTarget.style.background=`${color}25`; e.currentTarget.style.borderColor=`${color}60` } }}
      onMouseLeave={e => { if(!disabled) { e.currentTarget.style.background=bg; e.currentTarget.style.borderColor=border.split(' ').pop() } }}
    >
      {icon && <span style={{ fontSize:13 }}>{icon}</span>}{children}
    </button>
  )
}

// ── SPARKLINE (SVG inline chart) ──────────────────────────────────────────────
// Band colors for health-score Sparkline segment coloring (matches Settings thresholds)
const BAND_COLORS = { green: '#4CAF72', yellow: '#D4A017', orange: '#E07A22', red: '#E05252' }
function bandColorFor(value, bands) {
  if (!bands) return null
  if (value >= bands.green)  return BAND_COLORS.green
  if (value >= bands.yellow) return BAND_COLORS.yellow
  if (bands.orange != null && value >= bands.orange) return BAND_COLORS.orange
  return BAND_COLORS.red
}

export function Sparkline({ data, color = '#00D4FF', width = 80, height = 28, bands = null }) {
  if (!data || data.length < 2) return null
  const min = Math.min(...data), max = Math.max(...data)
  const range = max - min || 1
  const coords = data.map((v, i) => {
    const x = (i / (data.length - 1)) * width
    const y = height - ((v - min) / range) * (height - 4) - 2
    return { x, y, v }
  })
  const pts = coords.map(c => `${c.x},${c.y}`).join(' ')

  // Banded mode: render each segment in its band color, fill uses neutral color
  if (bands) {
    const fillColor = color
    return (
      <svg width={width} height={height} style={{ overflow:'visible' }}>
        <defs>
          <linearGradient id={`sg-${fillColor.replace('#','')}`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={fillColor} stopOpacity="0.18" />
            <stop offset="100%" stopColor={fillColor} stopOpacity="0.0" />
          </linearGradient>
        </defs>
        <polygon points={`0,${height} ${pts} ${width},${height}`} fill={`url(#sg-${fillColor.replace('#','')})`} />
        {coords.slice(0, -1).map((c, i) => {
          const next = coords[i+1]
          const avg = (c.v + next.v) / 2
          const segColor = bandColorFor(avg, bands)
          return (
            <line
              key={i}
              x1={c.x} y1={c.y} x2={next.x} y2={next.y}
              stroke={segColor} strokeWidth="1.5"
              strokeLinecap="round" strokeLinejoin="round"
            />
          )
        })}
      </svg>
    )
  }

  return (
    <svg width={width} height={height} style={{ overflow:'visible' }}>
      <defs>
        <linearGradient id={`sg-${color.replace('#','')}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={color} stopOpacity="0.3" />
          <stop offset="100%" stopColor={color} stopOpacity="0.0" />
        </linearGradient>
      </defs>
      <polyline points={pts} fill="none" stroke={color} strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
      <polygon points={`0,${height} ${pts} ${width},${height}`} fill={`url(#sg-${color.replace('#','')})`} />
    </svg>
  )
}

// ── STATUS DOT ────────────────────────────────────────────────────────────────
export function StatusDot({ status }) {
  const map = { success:'#4CAF72', warning:'#D4A017', failed:'#E05252', info:T.cyan }
  const c = map[status] || T.muted
  return <span style={{ width:7, height:7, borderRadius:'50%', background:c, display:'inline-block', boxShadow:`0 0 6px ${c}80`, flexShrink:0 }} />
}

// ── EMPTY STATE ───────────────────────────────────────────────────────────────
export function EmptyState({ icon = '◈', text }) {
  return (
    <div style={{ display:'flex', flexDirection:'column', alignItems:'center', justifyContent:'center', padding:'48px 24px', color:T.dim, gap:12 }}>
      <div style={{ fontSize:32, opacity:0.4 }}>{icon}</div>
      <div style={{ fontFamily:MONO, fontSize:11, letterSpacing:'0.1em' }}>{text}</div>
    </div>
  )
}

// ── OFFICE BADGE ──────────────────────────────────────────────────────────────
export const OFFICE_COLORS = { Orem: '#4A7FA5', Phoenix: '#E07A22', Boise: '#4CAF72' }
export function OfficeBadge({ office }) {
  const c = OFFICE_COLORS[office] || T.muted
  return <Badge label={office?.toUpperCase()} color={c} />
}

// ── FORMAT HELPERS ────────────────────────────────────────────────────────────
export const fmt$ = (v) => `$${(v||0).toLocaleString()}`
export const fmtPct = (v) => `${v}%`
