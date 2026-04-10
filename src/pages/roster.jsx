import { useState, useEffect } from 'react'
import { T, MONO, COND, SANS, Badge, Modal, StatCard, OfficeBadge, OFFICE_COLORS, fmt$ } from '../components/shared'
import { REPS } from '../data/api'
import { fetchLiveReps, fetchCurrentWeek, fetchHistory, fetchMTDFunnel } from '../data/supabase'
import { LineChart, Line, ResponsiveContainer, Tooltip } from 'recharts'

// ── ORG TREE DATA ─────────────────────────────────────────────────────────────
// Build the downline tree from REPS data
const repById   = id => REPS.find(r => r.id === id)

const ORG_TREE = {
  id: 'andrew',
  name: 'Andrew Whitney',
  title: 'Regional',
  role: 'Regional',
  office: null,
  color: '#C8932A',
  children: [
    {
      id: 'orem',
      name: 'Orem',
      title: 'Office',
      role: 'Office',
      office: 'Orem',
      color: OFFICE_COLORS['Orem'],
      stat: '$747,832 MTD',
      children: [
        // Jake — 3 setters, Tyler has his own recruit (4 levels deep)
        { ...repById(1), children: [
          { ...repById(3),  children: [ { ...repById(23), children: [] } ] }, // Tyler → Marcus Jones
          { ...repById(17), children: [] }, // Emily
          { ...repById(18), children: [] }, // Brad
        ]},
        // Connor — 2 setters, Hayden has a recruit
        { ...repById(2), children: [
          { ...repById(5),  children: [ { ...repById(24), children: [] } ] }, // Hayden → Cody
          { ...repById(19), children: [] }, // Sarah
        ]},
        // Mia — 1 setter
        { ...repById(4), children: [
          { ...repById(20), children: [] }, // Kevin
        ]},
        // Garrett — brand new, no setters yet
        { ...repById(15), children: [] },
        // Alex — 2 setters
        { ...repById(16), children: [
          { ...repById(21), children: [] }, // Zach
          { ...repById(22), children: [] }, // Ashley
        ]},
      ],
    },
    {
      id: 'boise',
      name: 'Boise',
      title: 'Office',
      role: 'Office',
      office: 'Boise',
      color: OFFICE_COLORS['Boise'],
      stat: '$249,416 MTD',
      children: [
        // Liam — 2 setters, Brooklyn has her own recruit (deep line)
        { ...repById(9), children: [
          { ...repById(12), children: [ { ...repById(25), children: [] } ] }, // Brooklyn → Jordan
          { ...repById(26), children: [] }, // Mason
        ]},
        // Nate — 1 setter
        { ...repById(10), children: [
          { ...repById(27), children: [] }, // Kayla
        ]},
        // Sam — no setters yet
        { ...repById(11), children: [] },
        // Ryan — 2 setters
        { ...repById(13), children: [
          { ...repById(28), children: [] }, // Tanner
          { ...repById(29), children: [] }, // Brittany
        ]},
      ],
    },
    {
      id: 'phoenix',
      name: 'Phoenix',
      title: 'Office',
      role: 'Office',
      office: 'Phoenix',
      color: OFFICE_COLORS['Phoenix'],
      stat: '$64,183 MTD',
      children: [
        // Marcus — 1 setter who has a recruit
        { ...repById(6), children: [
          { ...repById(8),  children: [ { ...repById(30), children: [] } ] }, // Devon → Carlos
        ]},
        // Alexis — 1 setter
        { ...repById(7), children: [
          { ...repById(31), children: [] }, // Stephanie
        ]},
      ],
    },
  ],
}

// ── REP PROFILE MODAL ─────────────────────────────────────────────────────────
function RepProfile({ rep, onClose }) {
  if (!rep) return null
  const oc = OFFICE_COLORS[rep.office] || T.muted
  const tenure = (() => {
    const start = new Date(rep.startDate)
    const now = new Date()
    const months = Math.round((now - start) / (1000 * 60 * 60 * 24 * 30))
    return months < 12 ? `${months}mo` : `${(months/12).toFixed(1)}yr`
  })()

  return (
    <div style={{ display:'flex', flexDirection:'column', gap:16 }}>
      <div style={{ display:'flex', alignItems:'center', gap:16 }}>
        <div style={{ width:56, height:56, borderRadius:12, background:`${oc}20`, border:`2px solid ${oc}50`, display:'flex', alignItems:'center', justifyContent:'center', fontFamily:COND, fontSize:22, fontWeight:900, color:oc }}>
          {rep.name.split(' ').map(n=>n[0]).join('')}
        </div>
        <div>
          <div style={{ fontFamily:COND, fontSize:18, fontWeight:800, color:T.text }}>{rep.name}</div>
          <div style={{ display:'flex', gap:8, marginTop:4 }}>
            <OfficeBadge office={rep.office} />
            <Badge label={rep.role.toUpperCase()} color={rep.role==='Closer'?T.gold:T.cyan} />
            <Badge label={(rep.status||'active').toUpperCase()} color={rep.status==='active'?T.teal:T.red} />
          </div>
        </div>
      </div>
      {rep.role === 'Closer' && (
        <div style={{ display:'grid', gridTemplateColumns:'repeat(3,1fr)', gap:10 }}>
          <StatCard label="MTD Revenue" value={fmt$(rep.revenue)} color={oc} />
          <StatCard label="Closes" value={rep.closes} color={T.cyan} />
          <StatCard label="Set:Close" value={`${rep.stc}%`} color={rep.stc>=25?T.teal:T.yellow} />
        </div>
      )}
      {rep.role === 'Closer' && rep.monthRevHistory?.some(v => v > 0) && (
        <div style={{ background:T.surface2, borderRadius:10, padding:'14px 16px' }}>
          <div style={{ fontFamily:MONO, fontSize:9, color:T.muted, letterSpacing:'0.1em', marginBottom:10 }}>MONTHLY REVENUE HISTORY</div>
          <div style={{ height:80 }}>
            <ResponsiveContainer>
              <LineChart data={rep.monthRevHistory.map((v,i) => ({ m:`M-${4-i}`, v }))}>
                <Line type="monotone" dataKey="v" stroke={oc} strokeWidth={2} dot={{ r:3, fill:oc }} />
                <Tooltip contentStyle={{ background:'#111418', border:`1px solid #232A35`, borderRadius:6, fontFamily:MONO, fontSize:10 }} formatter={v=>[`$${v.toLocaleString()}`]} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>
      )}
      <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap:8 }}>
        {[
          { l:'Phone', v:rep.phone },
          { l:'Start Date', v:rep.startDate },
          { l:'Tenure', v:tenure },
          { l:'Last Week', v:rep.role==='Closer'?`${fmt$(rep.prevWeekRev)} / ${rep.prevWeekCloses} closes`:'—' },
        ].map(s => (
          <div key={s.l} style={{ background:T.surface2, borderRadius:8, padding:'10px 12px' }}>
            <div style={{ fontFamily:MONO, fontSize:8, color:T.muted, letterSpacing:'0.1em', marginBottom:3 }}>{s.l}</div>
            <div style={{ fontFamily:SANS, fontSize:12, color:T.text }}>{s.v}</div>
          </div>
        ))}
      </div>
    </div>
  )
}

// ── ORG NODE CARD ─────────────────────────────────────────────────────────────
function OrgNodeCard({ node, onClick }) {
  const [hov, setHov] = useState(false)
  const isOwner  = node.role === 'Regional'
  const isOffice = node.role === 'Office'
  const isCloser = node.role === 'Closer'
  const isSetter = node.role === 'Setter'
  const oc = node.color || (node.office ? OFFICE_COLORS[node.office] : T.muted)
  const initials = node.name.split(' ').map(n => n[0]).join('')

  return (
    <div
      onClick={() => !isOwner && !isOffice && onClick(node)}
      onMouseEnter={() => setHov(true)}
      onMouseLeave={() => setHov(false)}
      style={{
        position:'relative',
        background: isOwner ? `linear-gradient(135deg,${oc}25,${oc}10)` : isOffice ? `${oc}12` : T.surface2,
        border: `1px solid ${hov && !isOwner && !isOffice ? oc+'80' : oc+'35'}`,
        borderRadius: isOwner ? 14 : isOffice ? 12 : 10,
        padding: isOwner ? '14px 20px' : isOffice ? '10px 16px' : '10px 12px',
        cursor: isOwner || isOffice ? 'default' : 'pointer',
        transition: 'all 0.15s',
        boxShadow: hov && !isOwner && !isOffice ? `0 8px 24px ${oc}25` : isOwner ? `0 0 40px ${oc}15` : 'none',
        minWidth: isOwner ? 200 : isOffice ? 160 : isSetter ? 130 : 150,
        maxWidth: isOwner ? 240 : isOffice ? 180 : 180,
        textAlign: 'center',
      }}
    >
      {/* Avatar */}
      {!isOffice && (
        <div style={{ width: isOwner?52:isCloser?44:36, height: isOwner?52:isCloser?44:36, borderRadius: isOwner?12:9, background:`${oc}20`, border:`2px solid ${oc}50`, display:'flex', alignItems:'center', justifyContent:'center', fontFamily:COND, fontSize: isOwner?18:isCloser?15:12, fontWeight:900, color:oc, margin:'0 auto 10px' }}>
          {initials}
        </div>
      )}
      {/* Name */}
      <div style={{ fontFamily:COND, fontSize: isOwner?17:isOffice?20:isCloser?15:13, fontWeight:900, color:T.text, letterSpacing:'0.04em', lineHeight:1.2 }}>
        {isOffice ? node.name.toUpperCase() : node.name}
      </div>
      {/* Role / title badge */}
      <div style={{ fontFamily:MONO, fontSize:9, color:oc, marginTop:4, letterSpacing:'0.1em' }}>
        {isOwner ? 'REGIONAL' : isOffice ? node.stat : node.role.toUpperCase()}
      </div>
      {/* Revenue for closers */}
      {isCloser && node.revenue > 0 && (
        <div style={{ fontFamily:COND, fontSize:15, fontWeight:800, color:oc, marginTop:5, textShadow:`0 0 10px ${oc}60` }}>
          {fmt$(node.revenue)}
        </div>
      )}
      {/* Glowing dot for regional */}
      {isOwner && (
        <div style={{ position:'absolute', top:10, right:10, width:8, height:8, borderRadius:'50%', background:oc, boxShadow:`0 0 10px ${oc}` }} />
      )}
    </div>
  )
}

// ── CONNECTOR STYLES ──────────────────────────────────────────────────────────
const LINE = '#1A1F28'

// ── ORG BRANCH (recursive) ────────────────────────────────────────────────────
function OrgBranch({ node, onClick, depth = 0 }) {
  const children = node.children || []

  return (
    <div style={{ display:'flex', flexDirection:'column', alignItems:'center', position:'relative' }}>
      {/* Node card */}
      <OrgNodeCard node={node} onClick={onClick} />

      {children.length > 0 && (
        <>
          {/* Stem down from parent */}
          <div style={{ width:2, height:20, background:LINE, flexShrink:0 }} />

          {/* Crossbar + children */}
          <div style={{ position:'relative', display:'flex', alignItems:'flex-start', gap: depth === 0 ? 32 : depth === 1 ? 20 : 14 }}>
            {/* Top crossbar line spanning all children */}
            {children.length > 1 && (
              <div style={{
                position:'absolute',
                top:0,
                left:'50%',
                width:'100%',
                transform:'translateX(-50%)',
                height:2,
                background:LINE,
                pointerEvents:'none',
              }} />
            )}

            {children.map((child, i) => (
              <div key={child.id ?? child.name} style={{ display:'flex', flexDirection:'column', alignItems:'center' }}>
                {/* Vertical stem up to crossbar */}
                <div style={{ width:2, height:20, background:LINE, flexShrink:0 }} />
                <OrgBranch node={child} onClick={onClick} depth={depth + 1} />
              </div>
            ))}
          </div>
        </>
      )}
    </div>
  )
}

// ── OFFICE COLOR MAP (extended with Denver/Kaysville) ─────────────────────────
const ALL_OFFICE_COLORS = { ...OFFICE_COLORS, Denver: '#C8932A', Kaysville: '#7C4DFF' }

// ── CANONICAL OFFICE NAME ─────────────────────────────────────────────────────
function canonOffice(raw) {
  if (!raw) return 'Unknown'
  const l = raw.toLowerCase()
  if (l.includes('orem'))      return 'Orem'
  if (l.includes('boise'))     return 'Boise'
  if (l.includes('phoenix'))   return 'Phoenix'
  if (l.includes('denver'))    return 'Denver'
  if (l.includes('kaysville')) return 'Kaysville'
  return raw
}

// ── REP STATS TABLE (live) ────────────────────────────────────────────────────
function RepStatsTable() {
  const [rows, setRows] = useState([])
  const [loading, setLoading] = useState(true)
  const [live, setLive] = useState(false)
  const [officeFilter, setOfficeFilter] = useState('All')
  const [sortCol, setSortCol] = useState('dms')
  const [sortAsc, setSortAsc] = useState(false)
  const [mode, setMode] = useState('week')

  useEffect(() => {
    Promise.all([fetchLiveReps(), fetchCurrentWeek(), fetchHistory()])
      .then(([reps, current, history]) => {
        const cwRows = current?.rows || []
        const cwMap = {}
        cwRows.forEach(r => { cwMap[r.rep] = r })

        const weeks = history?.weeks || []
        const thisMonday = (() => {
          const d = new Date(); d.setDate(d.getDate() - ((d.getDay() + 6) % 7)); d.setHours(0,0,0,0); return d.toISOString().slice(0,10)
        })()
        const completedWeeks = weeks.filter(w => w.monday < thisMonday).sort((a,b) => b.monday.localeCompare(a.monday))
        const lastWeek = completedWeeks[0]
        const last4 = completedWeeks.slice(0, 4)

        const lwMap = {}
        if (lastWeek) (lastWeek.rows || []).forEach(r => { lwMap[r.rep] = r })

        const avg4Map = {}
        if (last4.length > 0) {
          const accum = {}
          last4.forEach(w => (w.rows || []).forEach(r => {
            if (!accum[r.rep]) accum[r.rep] = { dms:0, sets:0, ran:0, closed:0, rev:0, n:0 }
            const a = accum[r.rep]
            a.dms += r.dms||0; a.sets += r.sets||0; a.ran += r.ran||0; a.closed += r.closed||0; a.rev += r.rev||0; a.n++
          }))
          Object.entries(accum).forEach(([name, a]) => {
            avg4Map[name] = { dms: Math.round(a.dms/a.n), sets: Math.round(a.sets/a.n), ran: Math.round(a.ran/a.n), closed: Math.round(a.closed/a.n), rev: Math.round(a.rev/a.n) }
          })
        }

        const merged = reps.map(rep => {
          const cw = cwMap[rep.user_name] || {}
          const lw = lwMap[rep.user_name] || {}
          const avg = avg4Map[rep.user_name] || {}
          return {
            name: rep.user_name, office: canonOffice(rep.office),
            dms: cw.dms||0, sets: cw.sets||0, ran: cw.ran||0, closed: cw.closed||0, rev: cw.rev||0,
            dmsDelta: (cw.dms||0) - (lw.dms||0),
            avgDms: avg.dms||0, avgSets: avg.sets||0, avgRan: avg.ran||0, avgClosed: avg.closed||0, avgRev: avg.rev||0,
            vsAvgDms: (cw.dms||0) - (avg.dms||0),
          }
        })
        setRows(merged)
        setLive(true)
        setLoading(false)
      })
      .catch(() => setLoading(false))
  }, [])

  const offices = ['All', ...Array.from(new Set(rows.map(r => r.office))).sort()]
  const filtered = officeFilter === 'All' ? rows : rows.filter(r => r.office === officeFilter)

  const sorted = [...filtered].sort((a, b) => {
    const key = mode === 'avg4' ? { dms:'avgDms', sets:'avgSets', ran:'avgRan', closed:'avgClosed', rev:'avgRev', dmsDelta:'vsAvgDms' }[sortCol] || sortCol : sortCol
    const va = a[key] ?? 0, vb = b[key] ?? 0
    if (typeof va === 'string') return sortAsc ? va.localeCompare(vb) : vb.localeCompare(va)
    return sortAsc ? va - vb : vb - va
  })

  const handleSort = col => { setSortCol(col); setSortAsc(sortCol === col ? !sortAsc : false) }
  const dmsColor = v => v >= 175 ? T.teal : v >= 100 ? T.yellow : v > 0 ? T.red : T.muted
  const deltaColor = v => v > 0 ? T.teal : v < 0 ? T.red : T.muted
  const deltaLabel = v => v > 0 ? `↑${v}` : v < 0 ? `↓${Math.abs(v)}` : '—'

  const cols = mode === 'week'
    ? [{ k:'name',l:'NAME' },{ k:'office',l:'OFFICE' },{ k:'dms',l:'DMs' },{ k:'dmsDelta',l:'ΔDMs' },{ k:'sets',l:'SETS' },{ k:'ran',l:'RAN' },{ k:'closed',l:'CLOSED' },{ k:'rev',l:'REV' }]
    : [{ k:'name',l:'NAME' },{ k:'office',l:'OFFICE' },{ k:'dms',l:'AVG DMs' },{ k:'dmsDelta',l:'vs AVG' },{ k:'sets',l:'AVG SETS' },{ k:'ran',l:'AVG RAN' },{ k:'closed',l:'AVG CL' },{ k:'rev',l:'AVG REV' }]

  if (loading) return <div style={{ fontFamily:MONO, fontSize:11, color:T.muted, padding:40, textAlign:'center' }}>Loading rep data…</div>

  return (
    <div style={{ background:T.surface, border:`1px solid ${T.borderL}`, borderRadius:12, overflow:'hidden' }}>
      <div style={{ display:'flex', alignItems:'center', justifyContent:'space-between', padding:'12px 16px', borderBottom:`1px solid ${T.borderL}` }}>
        <div style={{ display:'flex', alignItems:'center', gap:10 }}>
          <span style={{ fontFamily:COND, fontSize:14, fontWeight:800, color:T.text, letterSpacing:'0.06em' }}>REP STATS</span>
          {live && <span style={{ fontFamily:MONO, fontSize:8, color:T.teal }}>● LIVE</span>}
          <span style={{ fontFamily:MONO, fontSize:9, color:T.muted }}>{filtered.length} reps</span>
        </div>
        <div style={{ display:'flex', alignItems:'center', gap:8 }}>
          {['week','avg4'].map(m => (
            <button key={m} onClick={() => setMode(m)} style={{
              background: mode===m ? T.cyan+'25' : 'transparent', border:`1px solid ${mode===m ? T.cyan+'60' : T.borderL}`,
              borderRadius:6, padding:'3px 10px', cursor:'pointer', fontFamily:MONO, fontSize:9,
              color: mode===m ? T.cyan : T.muted, letterSpacing:'0.08em',
            }}>{m==='week' ? 'THIS WEEK' : '4-WK AVG'}</button>
          ))}
          {offices.map(o => (
            <button key={o} onClick={() => setOfficeFilter(o)} style={{
              background: officeFilter===o ? (ALL_OFFICE_COLORS[o]||T.cyan)+'25' : 'transparent',
              border:`1px solid ${officeFilter===o ? (ALL_OFFICE_COLORS[o]||T.cyan)+'60' : T.borderL}`,
              borderRadius:6, padding:'3px 8px', cursor:'pointer', fontFamily:MONO, fontSize:9,
              color: officeFilter===o ? (ALL_OFFICE_COLORS[o]||T.cyan) : T.muted,
            }}>{o}</button>
          ))}
        </div>
      </div>
      <div style={{ overflowX:'auto' }}>
        <table style={{ width:'100%', borderCollapse:'collapse', fontFamily:MONO, fontSize:11 }}>
          <thead><tr>
            {cols.map(c => (
              <th key={c.k} onClick={() => handleSort(c.k)} style={{
                padding:'8px 12px', textAlign:c.k==='name'?'left':'right', cursor:'pointer',
                color:sortCol===c.k?T.cyan:T.muted, fontSize:9, letterSpacing:'0.1em',
                borderBottom:`1px solid ${T.borderL}`, userSelect:'none',
              }}>{c.l} {sortCol===c.k?(sortAsc?'▲':'▼'):''}</th>
            ))}
          </tr></thead>
          <tbody>
            {sorted.map(r => {
              const dms = mode==='week' ? r.dms : r.avgDms
              const delta = mode==='week' ? r.dmsDelta : r.vsAvgDms
              const sets = mode==='week' ? r.sets : r.avgSets
              const ran = mode==='week' ? r.ran : r.avgRan
              const closed = mode==='week' ? r.closed : r.avgClosed
              const rev = mode==='week' ? r.rev : r.avgRev
              return (
                <tr key={r.name} style={{ borderBottom:`1px solid ${T.borderL}22` }}>
                  <td style={{ padding:'6px 12px', color:T.text, fontFamily:SANS, fontSize:12 }}>{r.name}</td>
                  <td style={{ padding:'6px 12px', textAlign:'right', color:ALL_OFFICE_COLORS[r.office]||T.muted, fontSize:10 }}>{r.office}</td>
                  <td style={{ padding:'6px 12px', textAlign:'right', color:dmsColor(dms), fontWeight:700 }}>{dms}</td>
                  <td style={{ padding:'6px 12px', textAlign:'right', color:deltaColor(delta), fontSize:10 }}>{deltaLabel(delta)}</td>
                  <td style={{ padding:'6px 12px', textAlign:'right', color:T.text }}>{sets}</td>
                  <td style={{ padding:'6px 12px', textAlign:'right', color:T.text }}>{ran}</td>
                  <td style={{ padding:'6px 12px', textAlign:'right', color:closed>0?T.teal:T.muted }}>{closed}</td>
                  <td style={{ padding:'6px 12px', textAlign:'right', color:rev>0?T.gold:T.muted, fontWeight:rev>0?700:400 }}>{rev>0?fmt$(rev):'—'}</td>
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>
    </div>
  )
}

// ── ROSTER PAGE ───────────────────────────────────────────────────────────────
export default function Roster() {
  const [selected, setSelected] = useState(null)
  const [zoom, setZoom] = useState(1)
  const [view, setView] = useState('org')
  const [liveTree, setLiveTree] = useState(ORG_TREE)
  const ZOOM_STEP = 0.15
  const ZOOM_MIN  = 0.3
  const ZOOM_MAX  = 1.5

  useEffect(() => {
    fetchMTDFunnel().then(f => {
      if (!f.byOffice) return
      const patchTree = node => {
        if (node.role === 'Office' && node.name && f.byOffice[node.name]) {
          const rev = f.byOffice[node.name].rev || 0
          return { ...node, stat: `$${(rev/1000).toFixed(0)}K MTD`, children: (node.children || []).map(patchTree) }
        }
        return { ...node, children: (node.children || []).map(patchTree) }
      }
      setLiveTree(patchTree(ORG_TREE))
    }).catch(() => {})
  }, [])

  return (
    <div style={{ flex:1, overflow:'auto', padding:'16px', display:'flex', flexDirection:'column', gap:16 }}>
      {/* Header */}
      <div style={{ display:'flex', alignItems:'center', justifyContent:'space-between' }}>
        <div>
          <div style={{ fontFamily:COND, fontSize:22, fontWeight:900, letterSpacing:'0.08em', color:T.text }}>REP DOWNLINE</div>
          <div style={{ fontFamily:MONO, fontSize:10, color:T.muted, marginTop:2 }}>
            {REPS.filter(r => r.status === 'active').length} active reps · 5 offices
          </div>
        </div>
        <div style={{ display:'flex', alignItems:'center', gap:20 }}>
          {/* View toggle */}
          <div style={{ display:'flex', gap:6 }}>
            {[['org','🌳 ORG CHART'],['stats','📊 REP STATS']].map(([v,l]) => (
              <button key={v} onClick={() => setView(v)} style={{
                background: view===v ? T.cyan+'20' : 'transparent',
                border:`1px solid ${view===v ? T.cyan+'50' : T.borderL}`,
                borderRadius:8, padding:'5px 12px', cursor:'pointer',
                fontFamily:MONO, fontSize:10, color: view===v ? T.cyan : T.muted, letterSpacing:'0.05em',
              }}>{l}</button>
            ))}
          </div>
          {view === 'org' && (
            <>
              <div style={{ display:'flex', gap:14 }}>
                {[['Regional','#C8932A'],['Office','#4E5668'],['Closer',T.gold],['Setter',T.cyan]].map(([l,c]) => (
                  <div key={l} style={{ display:'flex', alignItems:'center', gap:5 }}>
                    <div style={{ width:8, height:8, borderRadius:2, background:c }} />
                    <span style={{ fontFamily:MONO, fontSize:8, color:T.muted }}>{l}</span>
                  </div>
                ))}
              </div>
              <div style={{ display:'flex', alignItems:'center', gap:6, background:T.surface2, border:`1px solid ${T.borderL}`, borderRadius:8, padding:'4px 8px' }}>
                <button onClick={() => setZoom(z => Math.max(ZOOM_MIN, +(z - ZOOM_STEP).toFixed(2)))}
                  style={{ background:'none', border:'none', color:T.text, fontFamily:MONO, fontSize:16, cursor:'pointer', lineHeight:1, padding:'0 4px' }}>−</button>
                <span style={{ fontFamily:MONO, fontSize:10, color:T.muted, minWidth:36, textAlign:'center' }}>{Math.round(zoom*100)}%</span>
                <button onClick={() => setZoom(z => Math.min(ZOOM_MAX, +(z + ZOOM_STEP).toFixed(2)))}
                  style={{ background:'none', border:'none', color:T.text, fontFamily:MONO, fontSize:16, cursor:'pointer', lineHeight:1, padding:'0 4px' }}>+</button>
                <div style={{ width:1, height:16, background:T.borderL, margin:'0 2px' }} />
                <button onClick={() => setZoom(1)}
                  style={{ background:'none', border:'none', color:T.muted, fontFamily:MONO, fontSize:9, cursor:'pointer', padding:'0 2px', letterSpacing:'0.05em' }}>RESET</button>
              </div>
            </>
          )}
        </div>
      </div>

      {view === 'org' && (
        <div style={{ display:'flex', justifyContent:'center', overflowX:'auto', overflowY:'auto', paddingBottom:24 }}>
          <div style={{ display:'inline-block', transform:`scale(${zoom})`, transformOrigin:'top center', transition:'transform 0.2s ease' }}>
            <OrgBranch node={liveTree} onClick={setSelected} depth={0} />
          </div>
        </div>
      )}
      {view === 'stats' && <RepStatsTable />}

      <Modal open={!!selected} onClose={() => setSelected(null)} title={selected?.name || ''} width={520}>
        <RepProfile rep={selected} onClose={() => setSelected(null)} />
      </Modal>
    </div>
  )
}
