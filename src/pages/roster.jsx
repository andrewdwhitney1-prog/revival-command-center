import { useState } from 'react'
import { T, MONO, COND, SANS, Badge, Modal, StatCard, OfficeBadge, OFFICE_COLORS, fmt$ } from '../components/shared'
import { REPS } from '../data/api'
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
    const now = new Date('2026-03-04')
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

// ── ROSTER PAGE ───────────────────────────────────────────────────────────────
export default function Roster() {
  const [selected, setSelected] = useState(null)
  const [zoom, setZoom] = useState(1)
  const ZOOM_STEP = 0.15
  const ZOOM_MIN  = 0.3
  const ZOOM_MAX  = 1.5

  return (
    <div style={{ flex:1, overflow:'auto', padding:'16px', display:'flex', flexDirection:'column', gap:16 }}>

      {/* Header */}
      <div style={{ display:'flex', alignItems:'center', justifyContent:'space-between' }}>
        <div>
          <div style={{ fontFamily:COND, fontSize:22, fontWeight:900, letterSpacing:'0.08em', color:T.text }}>REP DOWNLINE</div>
          <div style={{ fontFamily:MONO, fontSize:10, color:T.muted, marginTop:2 }}>
            {REPS.filter(r => r.status === 'active').length} active reps · 3 offices
          </div>
        </div>
        <div style={{ display:'flex', alignItems:'center', gap:20 }}>
          {/* Legend */}
          <div style={{ display:'flex', gap:14 }}>
            {[['Regional','#C8932A'],['Office','#4E5668'],['Closer',T.gold],['Setter',T.cyan]].map(([l,c]) => (
              <div key={l} style={{ display:'flex', alignItems:'center', gap:5 }}>
                <div style={{ width:8, height:8, borderRadius:2, background:c }} />
                <span style={{ fontFamily:MONO, fontSize:8, color:T.muted }}>{l}</span>
              </div>
            ))}
          </div>
          {/* Zoom controls */}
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
        </div>
      </div>

      {/* Org chart */}
      <div style={{ display:'flex', justifyContent:'center', overflowX:'auto', overflowY:'auto', paddingBottom:24 }}>
        <div style={{ display:'inline-block', transform:`scale(${zoom})`, transformOrigin:'top center', transition:'transform 0.2s ease' }}>
          <OrgBranch node={ORG_TREE} onClick={setSelected} depth={0} />
        </div>
      </div>

      {/* Rep detail modal */}
      <Modal open={!!selected} onClose={() => setSelected(null)} title={selected?.name || ''} width={520}>
        <RepProfile rep={selected} onClose={() => setSelected(null)} />
      </Modal>
    </div>
  )
}
