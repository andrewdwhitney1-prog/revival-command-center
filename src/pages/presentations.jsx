import { useState } from 'react'
import { T, MONO, COND, SANS, TabBar, Btn, ProgressBar, StatCard, fmt$ } from '../components/shared'
import { OFFICE_STATS, REPS } from '../data/api'
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, Cell, RadarChart, Radar, PolarGrid, PolarAngleAxis, PieChart, Pie } from 'recharts'
import { OFFICE_COLORS } from '../components/shared'

// ── COMMISSION COMPARISON CALCULATOR ─────────────────────────────────────────
function CommissionCalc() {
  const [deals, setDeals] = useState(8)
  const [avgDeal, setAvgDeal] = useState(4200)
  const [workYears, setWorkYears] = useState(1)
  const [role, setRole] = useState('closer')

  // Revival Windows closer structure (simplified)
  const revivalPay = (() => {
    const totalRev = deals * avgDeal
    const basePct  = role === 'closer' ? 0.12 : 0.045
    const monthly  = totalRev * basePct
    const annual   = monthly * 12 // 12 months
    return { monthly, annual, totalRev }
  })()

  // Solar comparison
  const solarPay = (() => {
    const dealsPerMonth = deals
    const avgSolar = 14000
    const perDeal  = 350
    const monthly  = dealsPerMonth * perDeal
    const annual   = monthly * 12
    return { monthly, annual }
  })()

  // Traditional job
  const tradPay = (() => {
    const hourly = 20
    const monthly = hourly * 160
    const annual = monthly * 12
    return { monthly, annual }
  })()

  const barData = [
    { name:'Revival Windows', monthly: Math.round(revivalPay.monthly), color:T.cyan },
    { name:'Solar',           monthly: Math.round(solarPay.monthly),   color:'#F59E0B' },
    { name:'W2 / Hourly',    monthly: Math.round(tradPay.monthly),     color:'#6B7280' },
  ]

  const Slider = ({ label, value, min, max, step, onChange, format }) => (
    <div style={{ marginBottom:14 }}>
      <div style={{ display:'flex', justifyContent:'space-between', marginBottom:5 }}>
        <span style={{ fontFamily:MONO, fontSize:10, color:T.muted }}>{label}</span>
        <span style={{ fontFamily:COND, fontSize:16, fontWeight:800, color:T.cyan }}>{format ? format(value) : value}</span>
      </div>
      <input type="range" min={min} max={max} step={step} value={value} onChange={e=>onChange(+e.target.value)}
        style={{ width:'100%', accentColor:T.cyan, height:4 }} />
    </div>
  )

  return (
    <div style={{ display:'flex', gap:20 }}>
      {/* Controls */}
      <div style={{ width:300, background:T.surface2, border:`1px solid ${T.border}`, borderRadius:14, padding:'22px 22px 20px', flexShrink:0 }}>
        <div style={{ fontFamily:COND, fontSize:15, fontWeight:800, color:T.text, letterSpacing:'0.06em', marginBottom:18 }}>YOUR NUMBERS</div>

        {/* Role */}
        <div style={{ marginBottom:16 }}>
          <div style={{ fontFamily:MONO, fontSize:9, color:T.muted, letterSpacing:'0.1em', marginBottom:6 }}>ROLE</div>
          <div style={{ display:'flex', gap:2, background:'rgba(255,255,255,0.05)', borderRadius:8, padding:2 }}>
            {[['closer','Closer'],['setter','Setter']].map(([k,l]) => (
              <button key={k} onClick={() => setRole(k)}
                style={{ flex:1, padding:'7px', borderRadius:6, border:'none', background:role===k?`${T.cyan}20`:'transparent', color:role===k?T.cyan:T.muted, fontFamily:COND, fontSize:13, fontWeight:700, cursor:'pointer' }}>
                {l}
              </button>
            ))}
          </div>
        </div>

        <Slider label="DEALS PER MONTH" value={deals} min={1} max={25} step={1} onChange={setDeals} />
        <Slider label="AVG DEAL SIZE" value={avgDeal} min={2000} max={10000} step={100} onChange={setAvgDeal} format={v=>`$${v.toLocaleString()}`} />
        <Slider label="YEARS IN INDUSTRY" value={workYears} min={0} max={5} step={0.5} onChange={setWorkYears} />

        <div style={{ background:`${T.cyan}10`, border:`1px solid ${T.cyan}30`, borderRadius:10, padding:'12px 14px', marginTop:8, textAlign:'center' }}>
          <div style={{ fontFamily:MONO, fontSize:9, color:T.muted }}>PROJECTED MONTHLY</div>
          <div style={{ fontFamily:COND, fontSize:36, fontWeight:900, color:T.cyan, textShadow:`0 0 20px ${T.cyan}60` }}>{fmt$(Math.round(revivalPay.monthly))}</div>
          <div style={{ fontFamily:MONO, fontSize:9, color:T.muted }}>/ {fmt$(Math.round(revivalPay.annual))} annually</div>
        </div>
      </div>

      {/* Chart + comparison */}
      <div style={{ flex:1, display:'flex', flexDirection:'column', gap:16 }}>
        {/* Bar chart comparison */}
        <div style={{ background:T.surface2, border:`1px solid ${T.border}`, borderRadius:14, padding:'18px 20px' }}>
          <div style={{ fontFamily:COND, fontSize:14, fontWeight:800, color:T.text, letterSpacing:'0.06em', marginBottom:16 }}>MONTHLY INCOME COMPARISON</div>
          <div style={{ height:200 }}>
            <ResponsiveContainer>
              <BarChart data={barData} margin={{ top:0, right:0, bottom:0, left:-10 }}>
                <XAxis dataKey="name" tick={{ fill:T.muted, fontSize:11, fontFamily:MONO }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fill:T.muted, fontSize:10, fontFamily:MONO }} axisLine={false} tickLine={false} tickFormatter={v=>`$${(v/1000).toFixed(0)}k`} />
                <Tooltip contentStyle={{ background:T.surface3, border:`1px solid ${T.borderL}`, borderRadius:8, fontFamily:MONO, fontSize:11 }} formatter={v=>[`$${v.toLocaleString()}`,'Monthly Income']} />
                <Bar dataKey="monthly" radius={[6,6,0,0]}>
                  {barData.map((entry,i) => <Cell key={i} fill={entry.color} fillOpacity={0.9} />)}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Comparison cards */}
        <div style={{ display:'grid', gridTemplateColumns:'repeat(3,1fr)', gap:12 }}>
          {[
            { label:'Revival Windows', monthly:revivalPay.monthly, color:T.cyan, note:`${deals} deals × ${fmt$(avgDeal)} avg` },
            { label:'Solar Industry',  monthly:solarPay.monthly,   color:'#F59E0B', note:`${deals} deals × $350 flat` },
            { label:'W2 / Hourly',    monthly:tradPay.monthly,     color:'#6B7280', note:'$20/hr · 40hrs/wk' },
          ].map(c => (
            <div key={c.label} style={{ background:`${c.color}10`, border:`1px solid ${c.color}30`, borderRadius:12, padding:'14px 16px', textAlign:'center' }}>
              <div style={{ fontFamily:COND, fontSize:12, fontWeight:700, color:c.color, letterSpacing:'0.06em', marginBottom:6 }}>{c.label}</div>
              <div style={{ fontFamily:COND, fontSize:26, fontWeight:900, color:c.color }}>{fmt$(Math.round(c.monthly))}<span style={{ fontSize:13, fontWeight:400 }}>/mo</span></div>
              <div style={{ fontFamily:MONO, fontSize:9, color:T.muted, marginTop:4 }}>{c.note}</div>
              <div style={{ fontFamily:COND, fontSize:14, fontWeight:700, color:T.muted, marginTop:6 }}>{fmt$(Math.round(c.monthly*10))}/yr</div>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}

// ── SALES DATA VISUALIZER ─────────────────────────────────────────────────────
function SalesDataViz() {
  const [officeFilter, setOfficeFilter] = useState('All')
  const offices = officeFilter === 'All' ? ['Orem','Phoenix','Boise'] : [officeFilter]

  const repData = REPS
    .filter(r => r.role==='Closer' && r.status==='active' && (officeFilter==='All'||r.office===officeFilter))
    .sort((a,b) => b.revenue-a.revenue)
    .map(r => ({ name:r.name.split(' ')[0], rev:r.revenue, closes:r.closes, stc:r.stc, oc:OFFICE_COLORS[r.office] }))

  // Funnel data
  const allSets = 120, allCloses = 32, allInstalls = 28
  const funnelData = [
    { stage:'DOOR KNOCKS', value:1200 },
    { stage:'APPOINTMENTS SET', value:allSets },
    { stage:'CLOSES', value:allCloses },
    { stage:'INSTALLED', value:allInstalls },
  ]

  return (
    <div style={{ display:'flex', flexDirection:'column', gap:16 }}>
      {/* Filter */}
      <div style={{ display:'flex', gap:8 }}>
        {['All','Orem','Phoenix','Boise'].map(o => {
          const oc = OFFICE_COLORS[o]
          return (
            <button key={o} onClick={() => setOfficeFilter(o)}
              style={{ padding:'5px 14px', borderRadius:7, border:`1px solid ${officeFilter===o?(oc||T.cyan)+'50':T.border}`, background:officeFilter===o?`${oc||T.cyan}15`:'transparent', color:officeFilter===o?(oc||T.cyan):T.muted, fontFamily:COND, fontSize:12, fontWeight:700, cursor:'pointer' }}>
              {o}
            </button>
          )
        })}
      </div>

      <div style={{ display:'grid', gridTemplateColumns:'1fr 280px', gap:16 }}>
        {/* Rep performance bar */}
        <div style={{ background:T.surface2, border:`1px solid ${T.border}`, borderRadius:14, padding:'18px 20px' }}>
          <div style={{ fontFamily:COND, fontSize:14, fontWeight:800, color:T.text, letterSpacing:'0.06em', marginBottom:14 }}>REP REVENUE — MTD</div>
          <div style={{ height:220 }}>
            <ResponsiveContainer>
              <BarChart data={repData} layout="vertical" margin={{ top:0, right:60, bottom:0, left:0 }}>
                <XAxis type="number" tick={{ fill:T.muted, fontSize:9, fontFamily:MONO }} axisLine={false} tickLine={false} tickFormatter={v=>`$${(v/1000).toFixed(0)}k`} />
                <YAxis type="category" dataKey="name" tick={{ fill:T.text, fontSize:11, fontFamily:SANS }} axisLine={false} tickLine={false} width={80} />
                <Tooltip contentStyle={{ background:T.surface3, border:`1px solid ${T.borderL}`, borderRadius:8, fontFamily:MONO, fontSize:11 }} formatter={v=>[`$${v.toLocaleString()}`,'Revenue']} />
                <Bar dataKey="rev" radius={[0,4,4,0]}>
                  {repData.map((r,i) => <Cell key={i} fill={r.oc} fillOpacity={0.85} />)}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Conversion funnel */}
        <div style={{ background:T.surface2, border:`1px solid ${T.border}`, borderRadius:14, padding:'18px 20px' }}>
          <div style={{ fontFamily:COND, fontSize:14, fontWeight:800, color:T.text, letterSpacing:'0.06em', marginBottom:14 }}>CONVERSION FUNNEL</div>
          <div style={{ display:'flex', flexDirection:'column', gap:8 }}>
            {funnelData.map((f, i) => {
              const pct = Math.round((f.value / funnelData[0].value) * 100)
              const colors = [T.cyan, T.gold, T.teal, '#4CAF72']
              return (
                <div key={f.stage}>
                  <div style={{ display:'flex', justifyContent:'space-between', marginBottom:3 }}>
                    <span style={{ fontFamily:MONO, fontSize:9, color:T.muted }}>{f.stage}</span>
                    <span style={{ fontFamily:COND, fontSize:14, fontWeight:800, color:colors[i] }}>{f.value}</span>
                  </div>
                  <div style={{ height:24, background:'rgba(255,255,255,0.05)', borderRadius:6, overflow:'hidden' }}>
                    <div style={{ height:'100%', width:`${pct}%`, background:`linear-gradient(90deg,${colors[i]}80,${colors[i]})`, borderRadius:6, display:'flex', alignItems:'center', paddingLeft:6 }}>
                      <span style={{ fontFamily:MONO, fontSize:9, color:'white', fontWeight:600 }}>{pct}%</span>
                    </div>
                  </div>
                </div>
              )
            })}
          </div>

          <div style={{ marginTop:16, padding:'10px', background:`${T.teal}10`, border:`1px solid ${T.teal}30`, borderRadius:8, textAlign:'center' }}>
            <div style={{ fontFamily:MONO, fontSize:9, color:T.muted }}>SET-TO-CLOSE RATE</div>
            <div style={{ fontFamily:COND, fontSize:28, fontWeight:900, color:T.teal }}>{Math.round((allCloses/allSets)*100)}%</div>
          </div>
        </div>
      </div>
    </div>
  )
}

// ── RECRUITING DATA VIZ ───────────────────────────────────────────────────────
function RecruitingViz() {
  const stageData = [
    { stage:'Lead',         Orem:22, Phoenix:10, Boise:28 },
    { stage:'Contacted',    Orem:12, Phoenix:7,  Boise:16 },
    { stage:'1st Mtg Sched',Orem:6,  Phoenix:4,  Boise:10 },
    { stage:'1st Mtg Done', Orem:4,  Phoenix:2,  Boise:6 },
    { stage:'2nd Mtg',      Orem:3,  Phoenix:2,  Boise:5 },
    { stage:'Start Date',   Orem:1,  Phoenix:1,  Boise:2 },
    { stage:'Active',       Orem:8,  Phoenix:3,  Boise:12 },
  ]
  const sourceData = [
    { name:'Referral',       value:32, color:T.cyan  },
    { name:'Network',        value:28, color:T.gold  },
    { name:'Social Media',   value:22, color:T.purple },
    { name:'Shoulder Tap',   value:14, color:T.teal  },
    { name:'Other',          value:4,  color:T.muted },
  ]

  return (
    <div style={{ display:'flex', flexDirection:'column', gap:16 }}>
      <div style={{ display:'grid', gridTemplateColumns:'1fr 260px', gap:16 }}>
        {/* Stage breakdown stacked bar */}
        <div style={{ background:T.surface2, border:`1px solid ${T.border}`, borderRadius:14, padding:'18px 20px' }}>
          <div style={{ fontFamily:COND, fontSize:14, fontWeight:800, color:T.text, letterSpacing:'0.06em', marginBottom:14 }}>PIPELINE BY STAGE — ALL OFFICES</div>
          <div style={{ height:220 }}>
            <ResponsiveContainer>
              <BarChart data={stageData} margin={{ top:0, right:0, bottom:20, left:-20 }}>
                <XAxis dataKey="stage" tick={{ fill:T.muted, fontSize:9, fontFamily:MONO }} axisLine={false} tickLine={false} angle={-25} textAnchor="end" />
                <YAxis tick={{ fill:T.muted, fontSize:9, fontFamily:MONO }} axisLine={false} tickLine={false} />
                <Tooltip contentStyle={{ background:T.surface3, border:`1px solid ${T.borderL}`, borderRadius:8, fontFamily:MONO, fontSize:11 }} />
                <Bar dataKey="Orem"    stackId="a" fill={OFFICE_COLORS.Orem}    fillOpacity={0.85} radius={[0,0,0,0]} />
                <Bar dataKey="Phoenix" stackId="a" fill={OFFICE_COLORS.Phoenix} fillOpacity={0.85} />
                <Bar dataKey="Boise"   stackId="a" fill={OFFICE_COLORS.Boise}   fillOpacity={0.85} radius={[4,4,0,0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
          {/* Legend */}
          <div style={{ display:'flex', gap:14, justifyContent:'center' }}>
            {['Orem','Phoenix','Boise'].map(o => (
              <div key={o} style={{ display:'flex', alignItems:'center', gap:4 }}>
                <div style={{ width:10, height:10, borderRadius:2, background:OFFICE_COLORS[o] }} />
                <span style={{ fontFamily:MONO, fontSize:9, color:T.muted }}>{o}</span>
              </div>
            ))}
          </div>
        </div>

        {/* Source breakdown */}
        <div style={{ background:T.surface2, border:`1px solid ${T.border}`, borderRadius:14, padding:'18px 20px' }}>
          <div style={{ fontFamily:COND, fontSize:14, fontWeight:800, color:T.text, letterSpacing:'0.06em', marginBottom:14 }}>CANDIDATE SOURCE</div>
          <div style={{ height:140, display:'flex', alignItems:'center', justifyContent:'center' }}>
            <ResponsiveContainer>
              <PieChart>
                <Pie data={sourceData} dataKey="value" cx="50%" cy="50%" outerRadius={55} innerRadius={30}>
                  {sourceData.map((e,i) => <Cell key={i} fill={e.color} fillOpacity={0.85} />)}
                </Pie>
                <Tooltip contentStyle={{ background:T.surface3, border:`1px solid ${T.borderL}`, borderRadius:8, fontFamily:MONO, fontSize:11 }} />
              </PieChart>
            </ResponsiveContainer>
          </div>
          <div style={{ display:'flex', flexDirection:'column', gap:4, marginTop:4 }}>
            {sourceData.map(s => (
              <div key={s.name} style={{ display:'flex', alignItems:'center', justifyContent:'space-between' }}>
                <div style={{ display:'flex', alignItems:'center', gap:6 }}>
                  <div style={{ width:8, height:8, borderRadius:'50%', background:s.color, flexShrink:0 }} />
                  <span style={{ fontFamily:MONO, fontSize:9, color:T.muted }}>{s.name}</span>
                </div>
                <span style={{ fontFamily:COND, fontSize:13, fontWeight:700, color:s.color }}>{s.value}%</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  )
}

// ── PRESENTATIONS PAGE ────────────────────────────────────────────────────────
export default function Presentations() {
  const [tab, setTab] = useState('commission')
  const tabs = [
    { id:'commission', label:'Commission Calculator', icon:'💰' },
    { id:'sales',      label:'Sales Data Viz',        icon:'📊' },
    { id:'recruiting', label:'Recruiting Viz',         icon:'◈' },
  ]
  return (
    <div className="page-grid" style={{ flex:1, overflow:'auto', padding:'16px', display:'flex', flexDirection:'column', gap:16 }}>
      <div style={{ display:'flex', alignItems:'center', justifyContent:'space-between' }}>
        <div>
          <div style={{ fontFamily:COND, fontSize:22, fontWeight:900, letterSpacing:'0.08em', color:T.text }}>PRESENTATIONS</div>
          <div style={{ fontFamily:MONO, fontSize:10, color:T.muted }}>Sales tools · Recruiting tools · Live calculators</div>
        </div>
        <Btn icon="⤢" color={T.cyan} small>FULLSCREEN</Btn>
      </div>
      <TabBar tabs={tabs} active={tab} onChange={setTab} color={T.cyan} />
      <div style={{ flex:1 }}>
        {tab === 'commission' && <CommissionCalc />}
        {tab === 'sales'      && <SalesDataViz />}
        {tab === 'recruiting' && <RecruitingViz />}
      </div>
    </div>
  )
}
