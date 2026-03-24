import { useState, useEffect } from 'react'
import { T, MONO, COND, SANS, ProgressBar, Sparkline, Badge, Btn, OFFICE_COLORS, fmt$ } from '../components/shared'
import { OFFICES, OFFICE_STATS, ALERTS, INCOMING_REPS, SETTER_LB, INSIGHTS, CALENDAR_EVENTS, EVENT_COLORS, fetchHealthData, getTargets, calcHealthScore, healthColor, healthLabel } from '../data/api'
import { useLiveOfficeStats, useRecruitingStats } from '../data/supabase'
import { AreaChart, Area, ResponsiveContainer, Tooltip } from 'recharts'

// ── STAT COLOR MAP ────────────────────────────────────────────────────────────
const SC = { red: '#E05252', yellow: '#D4A017', green: '#4CAF72' }

// ── SCORE RING ────────────────────────────────────────────────────────────────
function ScoreRing({ score, color, size = 88 }) {
  const sw = 7
  const r = (size - sw) / 2
  const circ = 2 * Math.PI * r
  const dash = Math.min(score / 100, 1) * circ
  const cx = size / 2, cy = size / 2
  const label = score >= 90 ? 'ELITE' : score >= 75 ? 'HEALTHY' : score >= 55 ? 'AT RISK' : 'CRITICAL'
  return (
    <svg width={size} height={size} style={{ overflow:'visible', flexShrink:0 }}>
      <circle cx={cx} cy={cy} r={r} fill="none" stroke="rgba(255,255,255,0.07)" strokeWidth={sw} />
      <circle cx={cx} cy={cy} r={r} fill="none" stroke={color} strokeWidth={sw}
        strokeDasharray={`${dash} ${circ}`} strokeLinecap="round"
        transform={`rotate(-90 ${cx} ${cy})`}
        style={{ filter:`drop-shadow(0 0 8px ${color}90)` }}
      />
      <text x={cx} y={cy - 5} textAnchor="middle" fill={color}
        style={{ fontFamily:'monospace', fontSize:21, fontWeight:900, letterSpacing:'-0.02em' }}>{score}</text>
      <text x={cx} y={cy + 10} textAnchor="middle" fill="rgba(255,255,255,0.3)"
        style={{ fontFamily:'monospace', fontSize:7, letterSpacing:'0.14em' }}>{label}</text>
    </svg>
  )
}

// ── HEALTH CARD ───────────────────────────────────────────────────────────────
function HealthCard({ office, data, targets, setPage }) {
  const [hov, setHov] = useState(false)
  const oc = OFFICE_COLORS[office]

  // If live data has a monthly revenue + goal, use it; else fall back to static
  const monthlyRevenue = data.monthlyRevenue ?? 0
  const revenueGoal    = targets?.monthlyRevenue ?? data.revenueGoal ?? 1
  const pctToGoal      = Math.round((monthlyRevenue / revenueGoal) * 100)
  const paceStatus     = pctToGoal >= 80 ? 'green' : pctToGoal >= 55 ? 'yellow' : 'red'
  const revColor       = SC[paceStatus]
  // Compute health score live from weekly metrics using the real formula
  const healthScore = calcHealthScore({
    weeklyRev:    data.weeklyRev    ?? data.weeklyRevenue ?? 0,
    weeklyRan:    data.weeklyRan    ?? data.trailingRanAppts ?? 0,
    weeklyDMs:    data.weeklyDMs    ?? 0,
    repCount:     data.repCount     ?? data.activeSetters ?? 1,
    newRecruits:  data.newRecruits  ?? 0,
  })
  const scoreColor  = healthColor(healthScore)

  const revPerRepWk = data.revPerRepWk || 0
  const revColor2 = revPerRepWk >= 16000 ? SC.green : revPerRepWk >= 12000 ? SC.yellow : SC.red

  const topStats = [
    { label: 'SETTERS',     value: data.activeSetters, color: T.text },
    { label: 'CLOSERS',     value: data.activeClosers, color: T.text },
    { label: 'BOOTCAMP',    value: data.repsBootcamp,  color: SC[data.bootcampColor] },
    { label: 'START DATES', value: data.repsStartDate, color: SC[data.startDateColor] },
  ]
  const botStats = [
    { label: 'DMs/REP/WK', value: (data.trailingDmsPerSetter ?? 0).toFixed(1), color: SC[data.dmsColor] },
    { label: 'RAN/WK',     value: (data.trailingRanAppts ?? 0).toFixed(1),     color: SC[data.apptsColor] },
    { label: 'REV/REP/WK', value: fmt$(revPerRepWk),                    color: revColor2 },
  ]

  return (
    <div
      onMouseEnter={() => setHov(true)}
      onMouseLeave={() => setHov(false)}
      onClick={() => setPage('revenue')}
      style={{ flex:'1 1 260px', background:T.surface2, border:`1px solid ${hov ? oc+'60' : T.border}`, borderRadius:16, overflow:'hidden', transition:'all 0.2s', cursor:'pointer', boxShadow:hov?`0 16px 48px ${oc}25`:'none' }}
    >
      {/* ── Colorful header strip ── */}
      <div style={{ height:52, background:`linear-gradient(135deg, ${oc}35 0%, ${oc}10 60%, transparent 100%)`, borderBottom:`1px solid ${oc}30`, position:'relative', overflow:'hidden', display:'flex', alignItems:'center', padding:'0 18px', gap:10 }}>
        {/* Diagonal accent lines */}
        <svg style={{ position:'absolute', right:0, top:0, opacity:0.18 }} width={140} height={52}>
          {[0,1,2,3,4,5,6].map(i => (
            <line key={i} x1={60 + i*14} y1={0} x2={0 + i*14} y2={52} stroke={oc} strokeWidth={1.5} />
          ))}
        </svg>
        {/* Glowing dot + office name */}
        <div style={{ width:12, height:12, borderRadius:'50%', background:oc, boxShadow:`0 0 14px ${oc}, 0 0 28px ${oc}60`, flexShrink:0 }} />
        <span style={{ fontFamily:COND, fontSize:20, fontWeight:900, letterSpacing:'0.1em', color:T.text, position:'relative' }}>{office.toUpperCase()}</span>

      </div>

      <div style={{ padding:'18px 18px 16px' }}>
        {/* ── Score ring + Revenue ── */}
        <div style={{ display:'flex', alignItems:'center', gap:16, marginBottom:14 }}>
          <ScoreRing score={healthScore} color={scoreColor} />
          <div style={{ flex:1, minWidth:0 }}>
            <div style={{ fontFamily:COND, fontSize:32, fontWeight:900, color:revColor, lineHeight:1, textShadow:`0 0 18px ${revColor}50` }}>
              {fmt$(monthlyRevenue)}
            </div>
            <div style={{ fontFamily:MONO, fontSize:9, color:'rgba(255,255,255,0.22)', marginTop:4, letterSpacing:'0.06em' }}>
              GOAL {fmt$(revenueGoal)}
            </div>
            <div style={{ marginTop:8, height:4, background:'rgba(255,255,255,0.06)', borderRadius:2, overflow:'hidden' }}>
              <div style={{ height:'100%', width:`${Math.min(pctToGoal, 100)}%`, background:revColor, borderRadius:2, boxShadow:`0 0 8px ${revColor}80`, transition:'width 0.6s ease' }} />
            </div>
            <div style={{ fontFamily:MONO, fontSize:8, color:revColor, marginTop:3 }}>{pctToGoal.toFixed(0)}% TO GOAL</div>
          </div>
        </div>

        {/* ── 6-week sparkline ── */}
        <div style={{ marginBottom:14 }}>
          <div style={{ fontFamily:MONO, fontSize:8, color:T.muted, letterSpacing:'0.12em', marginBottom:5 }}>6-WEEK HEALTH TREND</div>
          <div style={{ width:'100%' }}><Sparkline data={data.healthTrend ?? data.scoreTrend} color={scoreColor} width={220} height={32} /></div>
        </div>

        {/* ── Stat tiles ── */}
        <div style={{ display:'flex', flexDirection:'column', gap:5 }}>
          {/* Row 1: Setters, Closers, Bootcamp, Start Dates */}
          <div style={{ display:'grid', gridTemplateColumns:'repeat(4,1fr)', gap:5 }}>
            {topStats.map(s => (
              <div key={s.label} style={{ background:'rgba(255,255,255,0.04)', borderRadius:8, padding:'7px 6px 5px', textAlign:'center' }}>
                <div style={{ fontFamily:COND, fontSize:19, fontWeight:900, color:s.color, lineHeight:1, textShadow:s.color!==T.text?`0 0 10px ${s.color}60`:undefined }}>{s.value}</div>
                <div style={{ fontFamily:MONO, fontSize:7, color:T.muted, marginTop:3, letterSpacing:'0.06em' }}>{s.label}</div>
              </div>
            ))}
          </div>
          {/* Row 2: DMs/rep/wk, Ran/wk, Rev/rep/wk */}
          <div style={{ display:'grid', gridTemplateColumns:'repeat(3,1fr)', gap:5 }}>
            {botStats.map(s => (
              <div key={s.label} style={{ background:'rgba(255,255,255,0.04)', borderRadius:8, padding:'7px 6px 5px', textAlign:'center' }}>
                <div style={{ fontFamily:COND, fontSize:16, fontWeight:900, color:s.color, lineHeight:1, textShadow:`0 0 10px ${s.color}60` }}>{s.value}</div>
                <div style={{ fontFamily:MONO, fontSize:7, color:T.muted, marginTop:3, letterSpacing:'0.06em' }}>{s.label}</div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  )
}

// ── ALERT ITEM ────────────────────────────────────────────────────────────────
function AlertItem({ alert }) {
  const colors = { warn:'#D4A017', critical:'#E05252', info:T.cyan }
  const icons  = { warn:'⚠', critical:'🔴', info:'ℹ' }
  const c = colors[alert.level] || T.muted
  return (
    <div style={{ display:'flex', gap:12, padding:'10px 0', borderBottom:`1px solid ${T.border}` }}>
      <span style={{ fontSize:14, flexShrink:0 }}>{icons[alert.level]}</span>
      <div style={{ flex:1 }}>
        <div style={{ fontFamily:SANS, fontSize:13, color:T.text, lineHeight:1.4 }}>{alert.text}</div>
        <div style={{ display:'flex', gap:8, marginTop:4, alignItems:'center' }}>
          <span style={{ fontFamily:MONO, fontSize:9, color:T.muted }}>{alert.time}</span>
          <span style={{ width:4, height:4, borderRadius:'50%', background:c, display:'inline-block' }} />
          <span style={{ fontFamily:MONO, fontSize:9, color:c, letterSpacing:'0.06em' }}>{alert.office}</span>
        </div>
      </div>
    </div>
  )
}

// ── WEEKLY SNAPSHOT TABLE ─────────────────────────────────────────────────────
function WeeklySnapshot() {
  const cols = ['METRIC', 'OREM', 'PHOENIX', 'BOISE']
  const rows = [
    ['Revenue MTD',     fmt$(34466),  fmt$(9602),  fmt$(75288)],
    ['Revenue Goal',    fmt$(50000),  fmt$(30000), fmt$(60000)],
    ['% to Goal',       '69%',        '32%',       '100%+'],
    ['Closes / Week',   '8',          '3',         '18'],
    ['Closes Target',   '12',         '8',         '14'],
    ['Set:Close Ratio', '22%',        '18%',       '29%'],
    ['Active Pipeline', '45',         '28',        '67'],
    ['Interviews / Wk', '3',          '2',         '7'],
  ]
  const oc = [null, OFFICE_COLORS.Orem, OFFICE_COLORS.Phoenix, OFFICE_COLORS.Boise]
  return (
    <div style={{ overflowX:'auto' }}>
      <table style={{ width:'100%', borderCollapse:'separate', borderSpacing:'0 2px' }}>
        <thead>
          <tr>
            {cols.map((c,i) => (
              <th key={c} style={{ fontFamily:MONO, fontSize:9, color:oc[i]||T.muted, letterSpacing:'0.12em', padding:'8px 12px', textAlign:i===0?'left':'center', borderBottom:`1px solid ${T.border}` }}>{c}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((row, ri) => (
            <tr key={ri} style={{ background: ri%2===0 ? 'rgba(255,255,255,0.02)' : 'transparent' }}>
              {row.map((cell, ci) => (
                <td key={ci} style={{ fontFamily:ci===0?MONO:COND, fontSize:ci===0?10:14, fontWeight:ci===0?400:700, color:ci===0?T.muted:T.text, padding:'8px 12px', textAlign:ci===0?'left':'center' }}>{cell}</td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

// ── REV CHART ─────────────────────────────────────────────────────────────────
function RevTrendChart() {
  const weeks = ['Wk-7','Wk-6','Wk-5','Wk-4','Wk-3','Wk-2','Wk-1','This Wk']
  const data = weeks.map((w, i) => ({
    week: w,
    Orem:    OFFICE_STATS.Orem.weeklyRevTrend[i],
    Phoenix: OFFICE_STATS.Phoenix.weeklyRevTrend[i],
    Boise:   OFFICE_STATS.Boise.weeklyRevTrend[i],
  }))
  return (
    <div style={{ height: 160 }}>
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart data={data} margin={{ top:8, right:8, bottom:0, left:-20 }}>
          <defs>
            {[['Orem',OFFICE_COLORS.Orem],['Phoenix',OFFICE_COLORS.Phoenix],['Boise',OFFICE_COLORS.Boise]].map(([k,c]) => (
              <linearGradient key={k} id={`grad-${k}`} x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%"  stopColor={c} stopOpacity={0.25}/>
                <stop offset="95%" stopColor={c} stopOpacity={0}/>
              </linearGradient>
            ))}
          </defs>
          <Tooltip
            contentStyle={{ background:T.surface3, border:`1px solid ${T.borderL}`, borderRadius:8, fontFamily:MONO, fontSize:11 }}
            formatter={(v, n) => [`$${v.toLocaleString()}`, n]}
          />
          {[['Orem',OFFICE_COLORS.Orem],['Phoenix',OFFICE_COLORS.Phoenix],['Boise',OFFICE_COLORS.Boise]].map(([k,c]) => (
            <Area key={k} type="monotone" dataKey={k} stroke={c} strokeWidth={2} fill={`url(#grad-${k})`} dot={false} />
          ))}
        </AreaChart>
      </ResponsiveContainer>
      <div style={{ display:'flex', gap:16, justifyContent:'center', marginTop:6 }}>
        {[['Orem',OFFICE_COLORS.Orem],['Phoenix',OFFICE_COLORS.Phoenix],['Boise',OFFICE_COLORS.Boise]].map(([k,c]) => (
          <div key={k} style={{ display:'flex', alignItems:'center', gap:4 }}>
            <div style={{ width:12, height:2, background:c, borderRadius:1 }}/>
            <span style={{ fontFamily:MONO, fontSize:9, color:T.muted }}>{k}</span>
          </div>
        ))}
      </div>
    </div>
  )
}

// ── INCOMING REPS TABLE ───────────────────────────────────────────────────────
function IncomingRepsTable() {
  const [reps, setReps] = useState(INCOMING_REPS)
  const toggle = (id, field) => setReps(prev => prev.map(r => r.id === id ? { ...r, [field]: !r[field] } : r))

  return (
    <div>
      <div style={{ overflowX:'auto' }}>
        <table style={{ width:'100%', borderCollapse:'separate', borderSpacing:'0 3px' }}>
          <thead>
            <tr>
              {['NAME', 'OFFICE', 'START DATE', 'SOURCE', 'PITCH ✓', 'ONBOARDING ✓'].map((col, i) => (
                <th key={col} style={{ fontFamily:MONO, fontSize:9, color:T.muted, letterSpacing:'0.1em', padding:'6px 10px', textAlign: i >= 4 ? 'center' : 'left', borderBottom:`1px solid ${T.border}`, whiteSpace:'nowrap' }}>{col}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {reps.map((rep, ri) => {
              const oc = OFFICE_COLORS[rep.office] || T.muted
              const bothDone = rep.pitchPassedOff && rep.onboardingComplete
              return (
                <tr key={rep.id} style={{ background: ri%2===0 ? 'rgba(255,255,255,0.025)' : 'transparent', transition:'background 0.15s' }}>
                  <td style={{ padding:'9px 10px', fontFamily:COND, fontSize:14, fontWeight:700, color: bothDone ? T.muted : T.text, textDecoration: bothDone ? 'line-through' : 'none' }}>{rep.name}</td>
                  <td style={{ padding:'9px 10px' }}>
                    <span style={{ fontFamily:MONO, fontSize:9, color:oc, background:`${oc}20`, borderRadius:4, padding:'2px 6px', letterSpacing:'0.08em' }}>{rep.office.toUpperCase()}</span>
                  </td>
                  <td style={{ padding:'9px 10px', fontFamily:MONO, fontSize:10, color:T.muted, whiteSpace:'nowrap' }}>{rep.startDate}</td>
                  <td style={{ padding:'9px 10px', fontFamily:SANS, fontSize:12, color:T.text }}>{rep.source}</td>
                  <td style={{ padding:'9px 10px', textAlign:'center' }}>
                    <button
                      onClick={() => toggle(rep.id, 'pitchPassedOff')}
                      aria-label={`Pitch passed off: ${rep.pitchPassedOff ? 'yes' : 'no'}`}
                      style={{ width:22, height:22, borderRadius:5, border:`2px solid ${rep.pitchPassedOff ? T.cyan : T.border}`, background: rep.pitchPassedOff ? T.cyan : 'transparent', cursor:'pointer', display:'flex', alignItems:'center', justifyContent:'center', margin:'0 auto', transition:'all 0.15s' }}
                    >
                      {rep.pitchPassedOff && <span style={{ color:'#07080A', fontSize:12, fontWeight:900, lineHeight:1 }}>✓</span>}
                    </button>
                  </td>
                  <td style={{ padding:'9px 10px', textAlign:'center' }}>
                    <button
                      onClick={() => toggle(rep.id, 'onboardingComplete')}
                      aria-label={`Onboarding complete: ${rep.onboardingComplete ? 'yes' : 'no'}`}
                      style={{ width:22, height:22, borderRadius:5, border:`2px solid ${rep.onboardingComplete ? '#4CAF72' : T.border}`, background: rep.onboardingComplete ? '#4CAF72' : 'transparent', cursor:'pointer', display:'flex', alignItems:'center', justifyContent:'center', margin:'0 auto', transition:'all 0.15s' }}
                    >
                      {rep.onboardingComplete && <span style={{ color:'#07080A', fontSize:12, fontWeight:900, lineHeight:1 }}>✓</span>}
                    </button>
                  </td>
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>
      <div style={{ marginTop:10, display:'flex', gap:16 }}>
        <div style={{ display:'flex', alignItems:'center', gap:6 }}>
          <div style={{ width:10, height:10, borderRadius:2, background:T.cyan }} />
          <span style={{ fontFamily:MONO, fontSize:9, color:T.muted }}>PITCH PASSED OFF</span>
        </div>
        <div style={{ display:'flex', alignItems:'center', gap:6 }}>
          <div style={{ width:10, height:10, borderRadius:2, background:'#4CAF72' }} />
          <span style={{ fontFamily:MONO, fontSize:9, color:T.muted }}>ONBOARDING COMPLETE</span>
        </div>
        <div style={{ marginLeft:'auto', fontFamily:MONO, fontSize:9, color:T.muted }}>
          {reps.filter(r => r.pitchPassedOff && r.onboardingComplete).length}/{reps.length} COMPLETE
        </div>
      </div>
    </div>
  )
}

// ── SETTER LEADERBOARD ────────────────────────────────────────────────────────
const DM_COLOR  = (v) => v >= 200 ? '#4CAF72' : v >= 150 ? '#D4A017' : '#E05252'
const RUN_COLOR = (v) => v >= 3 ? '#4CAF72' : v >= 2 ? '#D4A017' : '#E05252'
const RANK_COLORS = ['#C8932A', '#8C9299', '#CD7F32']
const floorStatus = (run, dms) => {
  if (run >= 3 && dms >= 150) return { key:'green',  color:'#00FF88', bg:'rgba(0,255,136,0.07)',  label:'Green Floor' }
  if (run >= 3 && dms < 150)  return { key:'yellow', color:'#FFD700', bg:'rgba(255,215,0,0.07)',  label:'Low DMs' }
  if (run < 3  && dms >= 200) return { key:'yellow', color:'#FFD700', bg:'rgba(255,215,0,0.07)',  label:'Low Runs' }
  return                             { key:'red',    color:'#FF3B3B', bg:'rgba(255,59,59,0.07)',  label:'Below Floor' }
}

function SetterLeaderboard() {
  const [officeFilter, setOfficeFilter] = useState('All')
  const [sortKey, setSortKey] = useState('dms')

  const filtered = SETTER_LB
    .filter(r => officeFilter === 'All' || r.office === officeFilter)
    .sort((a, b) => b[sortKey] - a[sortKey])
    .map((r, i) => ({ ...r, rank: i + 1 }))

  const cols = [
    { key:'rank',  label:'#',    sortable:false },
    { key:'name',  label:'NAME', sortable:false },
    { key:'dms',   label:'DMs',  sortable:true  },
    { key:'set',   label:'Set',  sortable:true  },
    { key:'run',   label:'Run',  sortable:true  },
    { key:'close', label:'Close',sortable:true  },
    { key:'rev',   label:'Rev',  sortable:true  },
  ]

  return (
    <div>
      {/* Office filters */}
      <div style={{ display:'flex', gap:6, marginBottom:12, flexWrap:'wrap' }}>
        {['All', 'Orem', 'Boise', 'Phoenix'].map(o => {
          const active = officeFilter === o
          const oc = o === 'All' ? T.cyan : OFFICE_COLORS[o]
          return (
            <button key={o} onClick={() => setOfficeFilter(o)} style={{ fontFamily:MONO, fontSize:9, letterSpacing:'0.1em', padding:'4px 10px', borderRadius:4, border:`1px solid ${active ? oc : T.border}`, background: active ? `${oc}22` : 'transparent', color: active ? oc : T.muted, cursor:'pointer', transition:'all 0.15s' }}>
              {o.toUpperCase()}
            </button>
          )
        })}
        <span style={{ fontFamily:MONO, fontSize:9, color:T.muted, marginLeft:'auto', alignSelf:'center' }}>THIS WEEK</span>
      </div>

      {/* Table */}
      <div style={{ overflowX:'auto' }}>
        <table style={{ width:'100%', borderCollapse:'separate', borderSpacing:'0 2px' }}>
          <thead>
            <tr style={{ background:'rgba(255,255,255,0.03)' }}>
              {cols.map(col => (
                <th
                  key={col.key}
                  onClick={() => col.sortable && setSortKey(col.key)}
                  style={{
                    fontFamily:MONO, fontSize:9, letterSpacing:'0.12em', padding:'8px 10px',
                    textAlign: col.key === 'name' ? 'left' : 'center',
                    color: sortKey === col.key ? T.cyan : T.muted,
                    borderBottom: sortKey === col.key ? `2px solid ${T.cyan}` : `1px solid ${T.border}`,
                    cursor: col.sortable ? 'pointer' : 'default',
                    userSelect:'none',
                    transition:'all 0.15s',
                  }}
                >
                  {col.label}{col.sortable && sortKey === col.key ? ' ▾' : ''}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {filtered.map((rep, i) => {
              const rankColor = i < 3 ? RANK_COLORS[i] : T.muted
              const oc = OFFICE_COLORS[rep.office] || T.muted
              const floor = floorStatus(rep.run, rep.dms)
              return (
                <tr key={rep.name} style={{ background: floor.bg, borderLeft: `3px solid ${floor.color}`, transition:'background 0.15s' }}>
                  <td style={{ padding:'8px 10px', textAlign:'center' }}>
                    <span style={{ fontFamily:MONO, fontSize:11, fontWeight:700, color:rankColor }}>
                      {i === 0 ? '🥇' : i === 1 ? '🥈' : i === 2 ? '🥉' : rep.rank}
                    </span>
                  </td>
                  <td style={{ padding:'8px 10px', fontFamily:COND, fontSize:14, fontWeight:700, color:T.text, whiteSpace:'nowrap' }}>
                    {rep.name}
                    <span style={{ marginLeft:6, fontFamily:MONO, fontSize:8, color:oc, background:`${oc}20`, padding:'1px 5px', borderRadius:3 }}>{rep.office.slice(0,3).toUpperCase()}</span>
                  </td>
                  <td style={{ padding:'8px 10px', textAlign:'center', fontFamily:MONO, fontSize:12, fontWeight:700, color:DM_COLOR(rep.dms) }}>{rep.dms}</td>
                  <td style={{ padding:'8px 10px', textAlign:'center', fontFamily:COND, fontSize:14, fontWeight:700, color:T.text }}>{rep.set}</td>
                  <td style={{ padding:'8px 10px', textAlign:'center', fontFamily:MONO, fontSize:12, fontWeight:700, color:RUN_COLOR(rep.run) }}>{rep.run}</td>
                  <td style={{ padding:'8px 10px', textAlign:'center', fontFamily:COND, fontSize:14, fontWeight:700, color:T.text }}>{rep.close}</td>
                  <td style={{ padding:'8px 10px', textAlign:'center', fontFamily:MONO, fontSize:11, fontWeight:700, color:'#C8932A' }}>{fmt$(rep.rev)}</td>
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>

      {/* Floor status legend */}
      <div style={{ marginTop:8, display:'flex', gap:14, flexWrap:'wrap' }}>
        {[['Green Floor','#00FF88'],['Low DMs / Low Runs','#FFD700'],['Below Floor','#FF3B3B']].map(([l,c]) => (
          <div key={l} style={{ display:'flex', alignItems:'center', gap:5 }}>
            <div style={{ width:3, height:14, borderRadius:2, background:c }} />
            <span style={{ fontFamily:MONO, fontSize:8, color:T.muted }}>{l}</span>
          </div>
        ))}
      </div>
    </div>
  )
}

// ── BOTTOM LEFT PANEL (toggle: incoming reps / setter leaderboard) ─────────────
function BottomLeftPanel() {
  const [view, setView] = useState('incoming')
  return (
    <div style={{ background:T.surface, border:`1px solid ${T.border}`, borderRadius:14, padding:'18px 18px 14px', display:'flex', flexDirection:'column', gap:0, flex:1 }}>
      {/* Panel header + toggle */}
      <div style={{ display:'flex', alignItems:'center', justifyContent:'space-between', marginBottom:14, flexWrap:'wrap', gap:8 }}>
        <div style={{ fontFamily:COND, fontSize:14, fontWeight:800, letterSpacing:'0.08em', color:T.text }}>
          {view === 'incoming' ? '🆕 INCOMING REPS' : '📊 SETTER LEADERBOARD'}
        </div>
        <div style={{ display:'flex', background:'rgba(255,255,255,0.05)', borderRadius:6, padding:2, gap:2 }}>
          {[['incoming','INCOMING REPS'],['leaderboard','LEADERBOARD']].map(([key, label]) => (
            <button
              key={key}
              onClick={() => setView(key)}
              style={{
                fontFamily:MONO, fontSize:9, letterSpacing:'0.08em', padding:'5px 12px', borderRadius:4,
                border:'none', cursor:'pointer', transition:'all 0.15s',
                background: view === key ? T.cyan : 'transparent',
                color:       view === key ? '#07080A' : T.muted,
                fontWeight:  view === key ? 700 : 400,
              }}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      {view === 'incoming' ? <IncomingRepsTable /> : <SetterLeaderboard />}
    </div>
  )
}

// ── SMART INSIGHTS CARD ───────────────────────────────────────────────────────
const TYPE_STYLES = {
  above_avg:   { border:'#4CAF7240', glow:'#4CAF7215', badge:'#4CAF72', badgeLabel:'ABOVE AVG' },
  pr:          { border:'#C8932A40', glow:'#C8932A15', badge:'#C8932A', badgeLabel:'NEW PR' },
  below_floor: { border:'#E0525240', glow:'#E0525215', badge:'#E05252', badgeLabel:'BELOW FLOOR' },
}

function InsightCard({ insight }) {
  const [draftIdx, setDraftIdx] = useState(0)
  const [showDraft, setShowDraft] = useState(false)
  const [copied, setCopied] = useState(false)
  const style = TYPE_STYLES[insight.type] || TYPE_STYLES.above_avg
  const oc = OFFICE_COLORS[insight.office] || T.muted

  const nextDraft = () => setDraftIdx(i => (i + 1) % insight.drafts.length)
  const copyText = () => {
    navigator.clipboard.writeText(insight.drafts[draftIdx]).then(() => {
      setCopied(true)
      setTimeout(() => setCopied(false), 1500)
    })
  }

  return (
    <div style={{ background:`rgba(255,255,255,0.03)`, border:`1px solid ${style.border}`, borderRadius:10, padding:'14px 14px 12px', boxShadow:`inset 0 0 20px ${style.glow}`, transition:'all 0.2s' }}>
      {/* Header row */}
      <div style={{ display:'flex', alignItems:'flex-start', justifyContent:'space-between', gap:8, marginBottom:8 }}>
        <div style={{ display:'flex', alignItems:'center', gap:8, flex:1, minWidth:0 }}>
          <span style={{ fontSize:18, flexShrink:0 }}>{insight.icon}</span>
          <span style={{ fontFamily:COND, fontSize:13, fontWeight:800, color:T.text, letterSpacing:'0.04em', lineHeight:1.3 }}>{insight.headline}</span>
        </div>
        <span style={{ fontFamily:MONO, fontSize:8, color:style.badge, background:`${style.badge}22`, padding:'2px 6px', borderRadius:3, letterSpacing:'0.1em', flexShrink:0 }}>{style.badgeLabel}</span>
      </div>

      {/* Detail */}
      <div style={{ fontFamily:SANS, fontSize:11, color:T.muted, lineHeight:1.5, marginBottom:10, paddingLeft:26 }}>
        <span style={{ color:oc, fontWeight:600 }}>{insight.rep}</span> · {insight.office} · {insight.detail}
      </div>

      {/* Draft text (when open) */}
      {showDraft && (
        <div style={{ background:'rgba(0,0,0,0.3)', borderRadius:6, padding:'10px 12px', marginBottom:8, border:`1px solid ${T.border}` }}>
          <div style={{ fontFamily:SANS, fontSize:12, color:T.text, lineHeight:1.6, fontStyle:'italic' }}>
            "{insight.drafts[draftIdx]}"
          </div>
          <div style={{ display:'flex', gap:8, marginTop:8, alignItems:'center' }}>
            <button onClick={nextDraft} style={{ fontFamily:MONO, fontSize:9, color:T.cyan, background:'transparent', border:`1px solid ${T.cyan}40`, borderRadius:4, padding:'3px 8px', cursor:'pointer' }}>↻ REGENERATE</button>
            <button onClick={copyText} style={{ fontFamily:MONO, fontSize:9, color: copied ? '#4CAF72' : T.muted, background:'transparent', border:`1px solid ${T.border}`, borderRadius:4, padding:'3px 8px', cursor:'pointer' }}>
              {copied ? '✓ COPIED' : '⧉ COPY'}
            </button>
            <span style={{ fontFamily:MONO, fontSize:8, color:T.muted, marginLeft:'auto' }}>{draftIdx+1}/{insight.drafts.length}</span>
          </div>
        </div>
      )}

      {/* Action buttons */}
      <div style={{ display:'flex', gap:6 }}>
        <button
          onClick={() => setShowDraft(v => !v)}
          style={{ flex:1, fontFamily:MONO, fontSize:9, letterSpacing:'0.08em', padding:'6px 10px', borderRadius:5, border:`1px solid ${showDraft ? T.cyan : T.border}`, background: showDraft ? `${T.cyan}15` : 'transparent', color: showDraft ? T.cyan : T.muted, cursor:'pointer', transition:'all 0.15s' }}
        >
          {showDraft ? '▲ HIDE DRAFT' : '✍ AI DRAFT TEXT'}
        </button>
      </div>
    </div>
  )
}

// ── SMART INSIGHTS PANEL ──────────────────────────────────────────────────────
// ── DAY VIEW ──────────────────────────────────────────────────────────────────
const TYPE_ICONS = { training:'📋', recruiting:'🎯', deadline:'⏰', team_event:'🎉' }
const TYPE_LABELS = { training:'TRAINING', recruiting:'RECRUITING', deadline:'DEADLINE', team_event:'TEAM' }

function DayView() {
  const parseTime = t => { const [hm, ap] = t.split(' '); let [h, m] = hm.split(':').map(Number); if (ap==='PM' && h!==12) h+=12; if (ap==='AM' && h===12) h=0; return h*60+m }
  const today = new Date().toLocaleDateString('en-CA') // 'en-CA' = YYYY-MM-DD in local timezone
  const events = CALENDAR_EVENTS
    .filter(e => e.date === today)
    .sort((a, b) => parseTime(a.time) - parseTime(b.time))

  if (events.length === 0) return (
    <div style={{ flex:1, display:'flex', flexDirection:'column', alignItems:'center', justifyContent:'center', gap:8, padding:'32px 0' }}>
      <span style={{ fontSize:28 }}>📭</span>
      <span style={{ fontFamily:MONO, fontSize:10, color:T.muted, letterSpacing:'0.08em' }}>NO EVENTS TODAY</span>
    </div>
  )

  return (
    <div style={{ display:'flex', flexDirection:'column', gap:8, overflowY:'auto', maxHeight:520 }}>
      {events.map(ev => {
        const c = EVENT_COLORS[ev.type] || T.muted
        if (ev.expanded && ev.outline) {
          // ── Expanded training block ──────────────────────────────────────────
          return (
            <div key={ev.id} style={{ background:`${c}0D`, border:`1px solid ${c}40`, borderLeft:`3px solid ${c}`, borderRadius:10, padding:'14px 14px 12px', flex:'0 0 auto' }}>
              {/* Header row */}
              <div style={{ display:'flex', alignItems:'center', gap:10, marginBottom:10 }}>
                <div style={{ textAlign:'right', minWidth:52, flexShrink:0 }}>
                  <div style={{ fontFamily:MONO, fontSize:10, fontWeight:700, color:c }}>{ev.time}</div>
                </div>
                <div>
                  <div style={{ display:'flex', alignItems:'center', gap:6 }}>
                    <span style={{ fontSize:13 }}>{TYPE_ICONS[ev.type]}</span>
                    <span style={{ fontFamily:COND, fontSize:14, fontWeight:900, color:T.text, letterSpacing:'0.05em' }}>{ev.title}</span>
                  </div>
                  <div style={{ display:'flex', alignItems:'center', gap:6, marginTop:3 }}>
                    <span style={{ fontFamily:MONO, fontSize:8, color:c, background:`${c}25`, padding:'1px 5px', borderRadius:3, letterSpacing:'0.08em' }}>{TYPE_LABELS[ev.type]}</span>
                    <span style={{ fontFamily:SANS, fontSize:10, color:T.muted }}>{ev.notes}</span>
                  </div>
                </div>
              </div>
              {/* Lesson outline */}
              <div style={{ borderTop:`1px solid ${c}25`, paddingTop:10, display:'flex', flexDirection:'column', gap:7 }}>
                <div style={{ fontFamily:MONO, fontSize:8, color:c, letterSpacing:'0.12em', marginBottom:2 }}>LESSON OUTLINE</div>
                {ev.outline.map(item => (
                  <div key={item.step} style={{ display:'flex', gap:10, alignItems:'flex-start' }}>
                    <div style={{ width:20, height:20, borderRadius:4, background:`${c}25`, border:`1px solid ${c}50`, display:'flex', alignItems:'center', justifyContent:'center', flexShrink:0, marginTop:1 }}>
                      <span style={{ fontFamily:MONO, fontSize:9, fontWeight:700, color:c }}>{item.step}</span>
                    </div>
                    <div>
                      <div style={{ fontFamily:COND, fontSize:12, fontWeight:700, color:T.text, letterSpacing:'0.03em' }}>{item.title}</div>
                      <div style={{ fontFamily:SANS, fontSize:10, color:T.muted, marginTop:2, lineHeight:1.4 }}>{item.detail}</div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )
        }
        // ── Standard compact event ─────────────────────────────────────────────
        return (
          <div key={ev.id} style={{ display:'flex', gap:12, alignItems:'flex-start', background:`${c}0D`, border:`1px solid ${c}30`, borderLeft:`3px solid ${c}`, borderRadius:8, padding:'10px 12px' }}>
            <div style={{ minWidth:52, textAlign:'right', flexShrink:0 }}>
              <div style={{ fontFamily:MONO, fontSize:10, fontWeight:700, color:c }}>{ev.time}</div>
            </div>
            <div style={{ flex:1, minWidth:0 }}>
              <div style={{ display:'flex', alignItems:'center', gap:6, marginBottom:3 }}>
                <span style={{ fontSize:12 }}>{TYPE_ICONS[ev.type]}</span>
                <span style={{ fontFamily:COND, fontSize:13, fontWeight:800, color:T.text, letterSpacing:'0.04em' }}>{ev.title}</span>
              </div>
              <div style={{ display:'flex', alignItems:'center', gap:6 }}>
                <span style={{ fontFamily:MONO, fontSize:8, color:c, background:`${c}20`, padding:'1px 5px', borderRadius:3, letterSpacing:'0.08em' }}>{TYPE_LABELS[ev.type]}</span>
                {ev.office !== 'All' && <span style={{ fontFamily:MONO, fontSize:8, color:T.muted }}>{ev.office.toUpperCase()}</span>}
              </div>
              {ev.notes && <div style={{ fontFamily:SANS, fontSize:11, color:T.muted, marginTop:4 }}>{ev.notes}</div>}
            </div>
          </div>
        )
      })}
    </div>
  )
}

function SmartInsightsPanel() {
  const [panelView, setPanelView] = useState('insights')
  const [filter, setFilter] = useState('all')
  const filtered = filter === 'all' ? INSIGHTS : INSIGHTS.filter(i => i.type === filter)
  const todayLabel = new Date().toLocaleDateString('en-US', { weekday:'short', month:'short', day:'numeric' }).toUpperCase()

  return (
    <div style={{ background:T.surface, border:`1px solid ${T.border}`, borderRadius:14, padding:'18px 18px 14px', display:'flex', flexDirection:'column', gap:0, flex:1 }}>
      {/* Header */}
      <div style={{ display:'flex', alignItems:'center', justifyContent:'space-between', marginBottom:10, flexWrap:'wrap', gap:6 }}>
        <div style={{ fontFamily:COND, fontSize:14, fontWeight:800, letterSpacing:'0.08em', color:T.text }}>
          {panelView === 'insights' ? '🤖 SMART INSIGHTS' : `📅 TODAY — ${todayLabel}`}
        </div>
        {/* Toggle */}
        <div style={{ display:'flex', background:'rgba(255,255,255,0.05)', borderRadius:6, padding:2, gap:2 }}>
          {[['insights','INSIGHTS'],['today','TODAY']].map(([key, label]) => (
            <button key={key} onClick={() => setPanelView(key)} style={{ fontFamily:MONO, fontSize:8, letterSpacing:'0.08em', padding:'4px 10px', borderRadius:4, border:'none', background: panelView===key ? T.cyan : 'transparent', color: panelView===key ? '#07080A' : T.muted, cursor:'pointer', fontWeight: panelView===key ? 700 : 400, transition:'all 0.15s' }}>
              {label}
            </button>
          ))}
        </div>
      </div>

      {panelView === 'insights' ? (
        <>
          {/* Filter chips */}
          <div style={{ display:'flex', gap:5, marginBottom:12, flexWrap:'wrap' }}>
            {[['all','ALL'],['above_avg','ABOVE AVG'],['pr','NEW PRs'],['below_floor','BELOW FLOOR']].map(([key,label]) => (
              <button
                key={key}
                onClick={() => setFilter(key)}
                style={{ fontFamily:MONO, fontSize:8, letterSpacing:'0.08em', padding:'3px 8px', borderRadius:4, border:`1px solid ${filter===key ? T.cyan : T.border}`, background: filter===key ? `${T.cyan}15` : 'transparent', color: filter===key ? T.cyan : T.muted, cursor:'pointer', transition:'all 0.15s' }}
              >
                {label}
              </button>
            ))}
          </div>

          {/* Cards */}
          <div style={{ display:'flex', flexDirection:'column', gap:10, overflowY:'auto', maxHeight:480 }}>
            {filtered.map(insight => <InsightCard key={insight.id} insight={insight} />)}
            {filtered.length === 0 && (
              <div style={{ fontFamily:MONO, fontSize:10, color:T.muted, textAlign:'center', padding:'20px 0' }}>NO INSIGHTS FOR THIS FILTER</div>
            )}
          </div>

          {/* Footer */}
          <div style={{ marginTop:10, paddingTop:8, borderTop:`1px solid ${T.border}`, display:'flex', alignItems:'center', gap:6 }}>
            <span style={{ width:6, height:6, borderRadius:'50%', background:'#4CAF72', display:'inline-block' }} />
            <span style={{ fontFamily:MONO, fontSize:8, color:T.muted }}>POWERED BY CLAUDE · UPDATED 11:30 AM</span>
            <button style={{ marginLeft:'auto', fontFamily:MONO, fontSize:8, color:T.cyan, background:'transparent', border:`1px solid ${T.cyan}40`, borderRadius:4, padding:'3px 8px', cursor:'pointer' }}>↻ REFRESH ALL</button>
          </div>
        </>
      ) : (
        <DayView />
      )}
    </div>
  )
}

// ── MERGE: live Supabase data on top of static/health_data fallback ────────────
function mergeOfficeData(office, healthData, liveData, recruitingData) {
  const staticBase = healthData?.[office] ?? OFFICE_STATS[office] ?? {}
  const live = liveData?.[office] ?? {}
  const rec  = recruitingData?.[office] ?? {}
  if (!Object.keys(live).length && !Object.keys(rec).length) return staticBase
  return {
    ...staticBase,
    // Revenue
    monthlyRevenue:       live.monthlyRevenue   ?? staticBase.monthlyRevenue,
    weeklyRevenue:        live.weeklyRevenue     ?? staticBase.weeklyRevenue,
    weeklyRev:            live.weeklyRevenue     ?? staticBase.weeklyRev,
    weeklyCloses:         live.weeklyCloses      ?? staticBase.weeklyCloses,
    monthlyCloses:        live.monthlyCloses     ?? staticBase.monthlyCloses,
    avgDeal:              live.avgDeal           || staticBase.avgDeal,
    // People (proxy via appointments)
    activeSetters:        live.activeSetters     ?? staticBase.activeSetters,
    activeClosers:        live.activeClosers     ?? staticBase.activeClosers,
    repCount:             live.activeSetters     ?? staticBase.activeSetters,
    // Activity
    trailingRanAppts:     live.weeklyRan         ?? staticBase.trailingRanAppts,
    weeklyRan:            live.weeklyRan         ?? staticBase.weeklyRan,
    weeklyDMs:            live.weeklyDMs            ?? live.trailingDmsPerSetter ?? 0,
    trailingDmsPerSetter: live.trailingDmsPerSetter  ?? live.weeklyDMs           ?? 0,
    newRecruits:          staticBase.newRecruits ?? 0,
    // Computed
    revPerRepWk:          live.revPerRepWk       ?? staticBase.revPerRepWk,
    // Colors (live-computed where possible)
    apptsColor:           live.apptsColor        || staticBase.apptsColor,
    dmsColor:             live.dmsColor          || staticBase.dmsColor || 'yellow',
    revColor2:            live.revColor2         || staticBase.revColor2,
    // Recruiting (live from CRM)
    repsBootcamp:         rec.repsBootcamp       ?? staticBase.repsBootcamp   ?? 0,
    repsStartDate:        rec.repsStartDate      ?? staticBase.repsStartDate  ?? 0,
    bootcampColor:        rec.bootcampColor      || staticBase.bootcampColor  || 'yellow',
    startDateColor:       rec.startDateColor     || staticBase.startDateColor || 'yellow',
  }
}

// ── HOME PAGE ─────────────────────────────────────────────────────────────────
export default function Home({ setPage }) {
  const [healthData, setHealthData] = useState(null)
  const [healthMeta, setHealthMeta] = useState({ month: 'March 2026', generatedAt: null })
  const [targets, setTargets] = useState(() => getTargets())

  const { data: liveData, loading: liveLoading, lastSync: supabaseSync, refresh: refreshLive } = useLiveOfficeStats()
  const { data: recruitingData, refresh: refreshRecruiting } = useRecruitingStats()

  // Reload targets whenever settings page saves them
  useEffect(() => {
    const handler = () => setTargets(getTargets())
    window.addEventListener('revival_targets_updated', handler)
    return () => window.removeEventListener('revival_targets_updated', handler)
  }, [])

  useEffect(() => {
    fetchHealthData()
      .then(d => {
        setHealthData(d.offices)
        setHealthMeta({ month: d.month, generatedAt: d.generatedAt })
      })
      .catch(() => {}) // fine — Supabase data takes priority anyway
  }, [])

  const handleRefresh = () => {
    refreshLive()
    refreshRecruiting()
    fetchHealthData()
      .then(d => { setHealthData(d.offices); setHealthMeta({ month: d.month, generatedAt: d.generatedAt }) })
      .catch(() => {})
  }

  // Format last sync time from Supabase (more reliable than health_data.json)
  const lastSync = supabaseSync
    ? (() => {
        const d = new Date(supabaseSync)
        const now = new Date()
        const diffH = Math.round((now - d) / 36e5)
        if (diffH < 1) return 'less than 1h ago'
        if (diffH < 24) return `${diffH}h ago`
        return `${Math.round(diffH / 24)}d ago`
      })()
    : healthMeta.generatedAt
      ? new Date(healthMeta.generatedAt).toLocaleTimeString('en-US', { hour:'2-digit', minute:'2-digit' })
      : '—'

  const cardsReady = liveData || healthData

  return (
    <div className="page-grid" style={{ flex:1, overflow:'auto', padding:'16px', display:'flex', flexDirection:'column', gap:16 }}>

      {/* HEADER */}
      <div style={{ display:'flex', alignItems:'center', justifyContent:'space-between', flexWrap:'wrap', gap:8 }}>
        <div>
          <div style={{ fontFamily:COND, fontSize:20, fontWeight:900, letterSpacing:'0.08em', color:T.text }}>OFFICE HEALTH OVERVIEW</div>
          <div style={{ display:'flex', alignItems:'center', gap:8, marginTop:2 }}>
            <div style={{ fontFamily:MONO, fontSize:10, color:T.muted }}>{healthMeta.month} · Data synced {lastSync}</div>
            {liveLoading && <span style={{ fontFamily:MONO, fontSize:9, color:T.cyan, letterSpacing:'0.06em' }}>● LIVE</span>}
            {liveData && !liveLoading && <span style={{ fontFamily:MONO, fontSize:9, color:'#4CAF72', letterSpacing:'0.06em' }}>✓ LIVE</span>}
          </div>
        </div>
        <Btn icon="↻" color={T.cyan} small onClick={handleRefresh}>REFRESH</Btn>
      </div>

      {/* HEALTH CARDS */}
      <div style={{ display:'flex', gap:12, flexWrap:'wrap', flexShrink:0 }}>
        {cardsReady
          ? OFFICES.map(o => {
              const merged = mergeOfficeData(o, healthData, liveData, recruitingData)
              return <HealthCard key={o} office={o} data={merged} targets={targets[o] ?? {}} setPage={setPage} />
            })
          : OFFICES.map(o => (
              <div key={o} style={{ flex:'1 1 220px', background:T.surface2, border:`1px solid ${T.border}`, borderRadius:16, padding:'22px', minHeight:280, display:'flex', alignItems:'center', justifyContent:'center' }}>
                <span style={{ fontFamily:MONO, fontSize:10, color:T.muted, letterSpacing:'0.1em' }}>LOADING…</span>
              </div>
            ))
        }
      </div>

      {/* BOTTOM ROW: Incoming Reps / Setter LB + Smart Insights */}
      <div style={{ display:'flex', gap:16, flexWrap:'wrap', alignItems:'stretch' }}>
        {/* Left panel — 60% */}
        <div style={{ flex:'3 1 320px', minWidth:0, display:'flex', flexDirection:'column' }}>
          <BottomLeftPanel />
        </div>
        {/* Right panel — 40% */}
        <div style={{ flex:'2 1 280px', minWidth:0, display:'flex', flexDirection:'column' }}>
          <SmartInsightsPanel />
        </div>
      </div>

    </div>
  )
}
