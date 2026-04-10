import { useState, useEffect } from 'react'
import { T, MONO, COND, SANS, OfficeBadge, OFFICE_COLORS, fmt$ } from '../components/shared'
import { DEALS, OFFICE_STATS, TARGETS, DEFAULT_SETTINGS } from '../data/api'
import { fetchLiveDeals, fetchLiveOfficeStats } from '../data/supabase'

// ── OFFICE SUMMARY TABLE ──────────────────────────────────────────────────────
function pctThruCurrentMonth() {
  const now = new Date()
  const daysInMonth = new Date(now.getFullYear(), now.getMonth() + 1, 0).getDate()
  return Math.round((now.getDate() / daysInMonth) * 100)
}

function OfficeSummaryTable({ officeFilter, liveOfficeStats }) {
  const offices = officeFilter === 'All' ? ['Orem', 'Boise', 'Phoenix'] : [officeFilter]
  const stats = liveOfficeStats || OFFICE_STATS

  return (
    <div style={{ overflowX:'auto', borderRadius:14 }}>
    <div style={{ background:T.surface, border:`1px solid ${T.border}`, borderRadius:14, overflow:'hidden', minWidth:600 }}>
      <table style={{ width:'100%', borderCollapse:'separate', borderSpacing:0 }}>
        <thead>
          <tr style={{ background:'rgba(255,255,255,0.04)' }}>
            {['OFFICE','CLOSES','MTD REVENUE','PACE','OVERRIDE %','OVERRIDE AMT'].map(h => (
              <th key={h} style={{ fontFamily:MONO, fontSize:9, color:T.muted, letterSpacing:'0.12em', padding:'10px 16px', textAlign: h==='OFFICE' ? 'left' : 'center', borderBottom:`1px solid ${T.border}`, whiteSpace:'nowrap' }}>{h}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {offices.map((office, i) => {
            const s = stats[office] || OFFICE_STATS[office]
            const t = TARGETS[office]
            const oc = OFFICE_COLORS[office]
            const totalDeals = s.monthlyCloses || s.totalDeals || 0
            const pct = Math.min(100, Math.round((s.monthlyRevenue / t.monthlyRevenue) * 100))
            const pctThruMonth = pctThruCurrentMonth()
            const paceDelta = pctThruMonth - pct
            const paceColor = paceDelta <= 0 ? T.teal : paceDelta <= 30 ? T.yellow : T.red
            const overridePct = DEFAULT_SETTINGS.overrides[office]
            const overrideAmt = Math.round(s.monthlyRevenue * overridePct / 100)

            return (
              <tr key={office} style={{ background: i%2===0 ? 'rgba(255,255,255,0.015)' : 'transparent' }}>
                {/* Office */}
                <td style={{ padding:'14px 16px' }}>
                  <div style={{ display:'flex', alignItems:'center', gap:8 }}>
                    <div style={{ width:8, height:8, borderRadius:'50%', background:oc, boxShadow:`0 0 6px ${oc}80`, flexShrink:0 }} />
                    <span style={{ fontFamily:COND, fontSize:16, fontWeight:800, letterSpacing:'0.06em', color:T.text }}>{office}</span>
                  </div>
                </td>
                {/* Closes */}
                <td style={{ padding:'14px 16px', textAlign:'center' }}>
                  <div style={{ fontFamily:COND, fontSize:22, fontWeight:900, color:T.text }}>{totalDeals}</div>
                  <div style={{ fontFamily:MONO, fontSize:9, color:T.muted, marginTop:2 }}>this month</div>
                </td>
                {/* MTD Revenue */}
                <td style={{ padding:'14px 16px', textAlign:'center' }}>
                  <div style={{ fontFamily:COND, fontSize:18, fontWeight:800, color:paceColor }}>{fmt$(s.monthlyRevenue)}</div>
                  <div style={{ fontFamily:MONO, fontSize:9, color:T.muted, marginTop:2, marginBottom:6 }}>goal {fmt$(t.monthlyRevenue)}</div>
                  <div style={{ height:4, background:'rgba(255,255,255,0.06)', borderRadius:2, overflow:'hidden', width:'100%' }}>
                    <div style={{ height:'100%', width:`${pct}%`, background:paceColor, borderRadius:2, boxShadow:`0 0 6px ${paceColor}60`, transition:'width 0.4s ease' }} />
                  </div>
                </td>
                {/* Pace */}
                <td style={{ padding:'14px 16px', textAlign:'center' }}>
                  <div style={{ display:'flex', alignItems:'baseline', justifyContent:'center', gap:4 }}>
                    <span style={{ fontFamily:COND, fontSize:22, fontWeight:900, color:paceColor, lineHeight:1 }}>{pct}%</span>
                    <span style={{ fontFamily:MONO, fontSize:9, color:T.muted }}>to goal</span>
                  </div>
                  <div style={{ fontFamily:MONO, fontSize:9, color:T.muted, marginTop:4 }}>{pctThruMonth}% thru month</div>
                </td>
                {/* Override % */}
                <td style={{ padding:'14px 16px', textAlign:'center' }}>
                  <div style={{ fontFamily:COND, fontSize:22, fontWeight:900, color:T.gold }}>{overridePct}%</div>
                </td>
                {/* Override Amount */}
                <td style={{ padding:'14px 16px', textAlign:'center' }}>
                  <div style={{ fontFamily:COND, fontSize:18, fontWeight:800, color:T.gold }}>{fmt$(overrideAmt)}</div>
                  <div style={{ fontFamily:MONO, fontSize:9, color:T.muted, marginTop:2 }}>of {fmt$(s.monthlyRevenue)}</div>
                </td>

              </tr>
            )
          })}
        </tbody>
        {officeFilter === 'All' && (() => {
          const allOffices = ['Orem', 'Boise', 'Phoenix']
          const totalRevenue  = allOffices.reduce((s, o) => s + (stats[o] || OFFICE_STATS[o]).monthlyRevenue, 0)
          const totalGoal     = allOffices.reduce((s, o) => s + TARGETS[o].monthlyRevenue, 0)
          const totalCloses   = allOffices.reduce((s, o) => {
            const o_stats = stats[o] || OFFICE_STATS[o]
            return s + (o_stats.monthlyCloses || o_stats.totalDeals || 0)
          }, 0)
          const totalOverride = allOffices.reduce((s, o) => s + Math.round((stats[o] || OFFICE_STATS[o]).monthlyRevenue * DEFAULT_SETTINGS.overrides[o] / 100), 0)
          const totalPct = Math.min(100, Math.round((totalRevenue / totalGoal) * 100))
          const pctThruMonth = pctThruCurrentMonth()
          const paceDelta = pctThruMonth - totalPct
          const paceColor = paceDelta <= 0 ? T.teal : paceDelta <= 30 ? T.yellow : T.red
          return (
            <tfoot key="totals">
              <tr style={{ background:'rgba(255,255,255,0.05)' }}>
                <td style={{ padding:'14px 16px', borderTop:`2px solid ${T.borderL}` }}>
                  <span style={{ fontFamily:COND, fontSize:13, fontWeight:900, letterSpacing:'0.12em', color:T.muted }}>REGION TOTALS</span>
                </td>
                <td style={{ padding:'14px 16px', textAlign:'center', borderTop:`2px solid ${T.borderL}` }}>
                  <div style={{ fontFamily:COND, fontSize:22, fontWeight:900, color:T.text }}>{totalCloses}</div>
                  <div style={{ fontFamily:MONO, fontSize:9, color:T.muted, marginTop:2 }}>this month</div>
                </td>
                <td style={{ padding:'14px 16px', textAlign:'center', borderTop:`2px solid ${T.borderL}` }}>
                  <div style={{ fontFamily:COND, fontSize:18, fontWeight:800, color:paceColor }}>{fmt$(totalRevenue)}</div>
                  <div style={{ fontFamily:MONO, fontSize:9, color:T.muted, marginTop:2, marginBottom:6 }}>goal {fmt$(totalGoal)}</div>
                  <div style={{ height:4, background:'rgba(255,255,255,0.06)', borderRadius:2, overflow:'hidden' }}>
                    <div style={{ height:'100%', width:`${totalPct}%`, background:paceColor, borderRadius:2, boxShadow:`0 0 6px ${paceColor}60`, transition:'width 0.4s ease' }} />
                  </div>
                </td>
                <td style={{ padding:'14px 16px', textAlign:'center', borderTop:`2px solid ${T.borderL}` }}>
                  <div style={{ display:'flex', alignItems:'baseline', justifyContent:'center', gap:4 }}>
                    <span style={{ fontFamily:COND, fontSize:22, fontWeight:900, color:paceColor, lineHeight:1 }}>{totalPct}%</span>
                    <span style={{ fontFamily:MONO, fontSize:9, color:T.muted }}>to goal</span>
                  </div>
                  <div style={{ fontFamily:MONO, fontSize:9, color:T.muted, marginTop:4 }}>{pctThruMonth}% thru month</div>
                </td>
                <td style={{ padding:'14px 16px', textAlign:'center', borderTop:`2px solid ${T.borderL}` }}>
                  <span style={{ fontFamily:MONO, fontSize:9, color:T.muted }}>—</span>
                </td>
                <td style={{ padding:'14px 16px', textAlign:'center', borderTop:`2px solid ${T.borderL}` }}>
                  <div style={{ fontFamily:COND, fontSize:18, fontWeight:800, color:T.gold }}>{fmt$(totalOverride)}</div>
                  <div style={{ fontFamily:MONO, fontSize:9, color:T.muted, marginTop:2 }}>total override</div>
                </td>
              </tr>
            </tfoot>
          )
        })()}
      </table>
    </div>
    </div>
  )
}

// ── DEAL LOG TABLE ────────────────────────────────────────────────────────────
const STATUS_META = {
  needs_measures:  { label:'NEEDS MEASURES',  color:'#4CAF72', active:true  },
  measured:        { label:'MEASURED',         color:'#4CAF72', active:true  },
  ordered:         { label:'ORDERED',          color:'#00C49A', active:true  },
  pending_cancel:  { label:'PENDING CANCEL',   color:'#E05252', active:false },
  cancelled:       { label:'CANCELLED',        color:'#E05252', active:false },
}

const selectStyle = { background:'#0C0E11', border:'1px solid #1A1F28', borderRadius:4, padding:'3px 6px', fontFamily:"'IBM Plex Mono','Courier New',monospace", fontSize:9, color:'#4E5668', outline:'none', cursor:'pointer', width:'100%', minWidth:120 }

function DealLogTable({ officeFilter }) {
  const [sortKey,     setSortKey]     = useState('date')
  const [sortDir,     setSortDir]     = useState('desc')
  const [filterCloser, setFilterCloser] = useState('all')
  const [filterSetter, setFilterSetter] = useState('all')
  const [filterStatus, setFilterStatus] = useState('all')
  const [search,       setSearch]       = useState('')
  const [liveDeals,    setLiveDeals]    = useState(null)

  useEffect(() => {
    fetchLiveDeals(60)
      .then(d => setLiveDeals(d))
      .catch(() => setLiveDeals(null))
  }, [])

  const source = liveDeals || DEALS

  const closers  = ['all', ...new Set(source.map(d => d.closer))]
  const setters  = ['all', ...new Set(source.map(d => d.setter))]
  const statuses = ['all', 'active', 'inactive']

  const toggleSort = key => { if (sortKey === key) setSortDir(d => d === 'asc' ? 'desc' : 'asc'); else { setSortKey(key); setSortDir('desc') } }

  const deals = source
    .filter(d =>
      (officeFilter === 'All' || d.office === officeFilter) &&
      (filterCloser === 'all' || d.closer === filterCloser) &&
      (filterSetter === 'all' || d.setter === filterSetter) &&
      (filterStatus === 'all' ||
       (filterStatus === 'active'   &&  STATUS_META[d.status]?.active) ||
       (filterStatus === 'inactive' && !STATUS_META[d.status]?.active)) &&
      (search === '' ||
        d.customer?.toLowerCase().includes(search.toLowerCase()) ||
        d.closer?.toLowerCase().includes(search.toLowerCase()) ||
        d.setter?.toLowerCase().includes(search.toLowerCase()))
    )
    .sort((a, b) => {
      let av = sortKey === 'revenue' ? a.value : a.date
      let bv = sortKey === 'revenue' ? b.value : b.date
      if (typeof av === 'string') return sortDir === 'asc' ? av.localeCompare(bv) : bv.localeCompare(av)
      return sortDir === 'asc' ? av - bv : bv - av
    })

  const totalValue = deals.reduce((s, d) => s + d.value, 0)

  const SortTh = ({ col, label, left }) => {
    const active = sortKey === col
    return (
      <th onClick={() => toggleSort(col)} style={{ fontFamily:MONO, fontSize:9, color: active ? T.cyan : T.muted, letterSpacing:'0.12em', padding:'10px 14px', textAlign: left ? 'left' : 'center', borderBottom:`1px solid ${T.border}`, whiteSpace:'nowrap', cursor:'pointer', userSelect:'none' }}>
        {label} {active ? (sortDir === 'asc' ? '↑' : '↓') : '↕'}
      </th>
    )
  }

  const FilterTh = ({ label, value, onChange, options }) => (
    <th style={{ fontFamily:MONO, fontSize:9, color:T.muted, letterSpacing:'0.12em', padding:'6px 10px', textAlign:'left', borderBottom:`1px solid ${T.border}`, minWidth:140 }}>
      <div style={{ fontFamily:MONO, fontSize:8, color: value !== 'all' ? T.cyan : T.muted, letterSpacing:'0.1em', marginBottom:3 }}>{label}{value !== 'all' ? ' ▸' : ''}</div>
      <select value={value} onChange={e => onChange(e.target.value)} style={selectStyle}>
        {options.map(o => <option key={o} value={o}>{o === 'all' ? `ALL ${label}S` : o}</option>)}
      </select>
    </th>
  )

  return (
    <div style={{ display:'flex', flexDirection:'column', gap:10 }}>
      {liveDeals && <div style={{ display:'flex', alignItems:'center', gap:8 }}>
        <span style={{ fontFamily:MONO, fontSize:9, color:T.cyan, letterSpacing:'0.08em' }}>● LIVE</span>
        <span style={{ fontFamily:MONO, fontSize:9, color:T.muted }}>{liveDeals.length} deals · last 60 days</span>
      </div>}
      {/* Quick filter + search */}
      <div style={{ display:'flex', alignItems:'center', gap:8, flexWrap:'wrap' }}>
        <input
          placeholder="Search customer, closer, setter…"
          value={search}
          onChange={e => setSearch(e.target.value)}
          style={{ background:T.surface2, border:`1px solid ${T.border}`, borderRadius:6, padding:'5px 10px', fontFamily:MONO, fontSize:10, color:T.text, outline:'none', width:240 }}
        />
        <div style={{ marginLeft:'auto', fontFamily:MONO, fontSize:10, color:T.muted, whiteSpace:'nowrap' }}>
          <span style={{ color:T.cyan, fontWeight:700 }}>{deals.length}</span> deals · <span style={{ color:T.gold, fontWeight:700 }}>{fmt$(totalValue)}</span>
        </div>
      </div>

      {/* Table */}
      <div style={{ overflowX:'auto', borderRadius:14 }}>
      <div style={{ background:T.surface, border:`1px solid ${T.border}`, borderRadius:14, overflow:'hidden', minWidth:640 }}>
        <table style={{ width:'100%', borderCollapse:'separate', borderSpacing:0 }}>
          <thead>
            <tr style={{ background:'rgba(255,255,255,0.04)' }}>
              <SortTh col="date"    label="DATE"    left />
              <th style={{ fontFamily:MONO, fontSize:9, color:T.muted, letterSpacing:'0.12em', padding:'10px 14px', textAlign:'left', borderBottom:`1px solid ${T.border}` }}>CUSTOMER</th>
              <FilterTh label="CLOSER" value={filterCloser} onChange={setFilterCloser} options={closers} />
              <FilterTh label="SETTER" value={filterSetter} onChange={setFilterSetter} options={setters} />
              <SortTh col="revenue" label="REVENUE" />
              <FilterTh label="STATUS" value={filterStatus} onChange={setFilterStatus} options={statuses} />
            </tr>
          </thead>
          <tbody>
            {deals.length === 0 ? (
              <tr><td colSpan={6} style={{ padding:'28px', textAlign:'center', fontFamily:MONO, fontSize:10, color:T.muted }}>NO DEALS MATCH FILTERS</td></tr>
            ) : deals.map((d, i) => {
              const sm = STATUS_META[d.status] || { label: d.status, color: T.muted }
              return (
                <tr key={d.id} style={{ background: i%2===0 ? 'rgba(255,255,255,0.015)' : 'transparent' }}>
                  <td style={{ padding:'10px 14px', fontFamily:MONO, fontSize:10, color:T.muted, whiteSpace:'nowrap' }}>{d.date}</td>
                  <td style={{ padding:'10px 14px', fontFamily:SANS, fontSize:13, fontWeight:600, color:T.text }}>{d.customer}</td>
                  <td style={{ padding:'10px 14px', fontFamily:SANS, fontSize:12, color:T.text }}>{d.closer}</td>
                  <td style={{ padding:'10px 14px', fontFamily:SANS, fontSize:12, color:T.muted }}>{d.setter}</td>
                  <td style={{ padding:'10px 14px', fontFamily:COND, fontSize:16, fontWeight:800, color:T.text, textAlign:'center' }}>{fmt$(d.value)}</td>
                  <td style={{ padding:'10px 14px', textAlign:'center' }}>
                    <span style={{ background:`${sm.color}15`, border:`1px solid ${sm.color}40`, color:sm.color, borderRadius:4, padding:'2px 8px', fontFamily:MONO, fontSize:9, letterSpacing:'0.06em', whiteSpace:'nowrap' }}>
                      {sm.label}
                    </span>
                  </td>
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>
      </div>
    </div>
  )
}

// ── REVENUE PAGE ──────────────────────────────────────────────────────────────
export default function Revenue() {
  const [officeFilter, setOfficeFilter] = useState('All')
  const [liveOfficeStats, setLiveOfficeStats] = useState(null)

  useEffect(() => {
    fetchLiveOfficeStats()
      .then(data => setLiveOfficeStats(data.offices))
      .catch(() => setLiveOfficeStats(null))
  }, [])

  return (
    <div className="page-grid" style={{ flex:1, overflow:'auto', padding:'16px', display:'flex', flexDirection:'column', gap:20 }}>

      {/* Header */}
      <div style={{ display:'flex', alignItems:'flex-start', justifyContent:'space-between', flexWrap:'wrap', gap:8 }}>
        <div>
          <div style={{ fontFamily:COND, fontSize:22, fontWeight:900, letterSpacing:'0.08em', color:T.text }}>REVENUE & DEALS</div>
          <div style={{ fontFamily:MONO, fontSize:10, color:T.muted, marginTop:2 }}>March 2026 · MTD</div>
        </div>
        <div style={{ display:'flex', gap:4, flexWrap:'wrap' }}>
          {['All','Orem','Boise','Phoenix'].map(o => {
            const oc = OFFICE_COLORS[o] || T.cyan
            const active = officeFilter === o
            return (
              <button key={o} onClick={() => setOfficeFilter(o)} style={{ padding:'6px 12px', minHeight:36, borderRadius:7, border:`1px solid ${active ? oc+'50' : T.border}`, background: active ? `${oc}15` : 'transparent', color: active ? oc : T.muted, fontFamily:COND, fontSize:12, fontWeight:700, letterSpacing:'0.06em', cursor:'pointer', transition:'all 0.15s' }}>
                {o.toUpperCase()}
              </button>
            )
          })}
        </div>
      </div>

      {/* Office Summary Table */}
      <div>
        <div style={{ fontFamily:MONO, fontSize:9, color:T.muted, letterSpacing:'0.12em', marginBottom:8 }}>OFFICE SUMMARY</div>
        <OfficeSummaryTable officeFilter={officeFilter} liveOfficeStats={liveOfficeStats} />
      </div>

      {/* Deal Log */}
      <div>
        <div style={{ fontFamily:MONO, fontSize:9, color:T.muted, letterSpacing:'0.12em', marginBottom:8 }}>DEAL LOG</div>
        <DealLogTable officeFilter={officeFilter} />
      </div>

    </div>
  )
}
