import { useState } from 'react'
import { T, MONO, COND, SANS, StatusDot, Btn, Modal, Badge } from '../components/shared'
import { AUTOMATIONS, AUTO_EVENTS } from '../data/api'

function StatusBadge({ status }) {
  const map = { success:{ color:T.teal, label:'SUCCESS' }, warning:{ color:T.yellow, label:'WARNING' }, failed:{ color:T.red, label:'FAILED' } }
  const s = map[status] || map.success
  return (
    <span style={{ display:'inline-flex', alignItems:'center', gap:5, background:`${s.color}18`, border:`1px solid ${s.color}40`, borderRadius:4, padding:'3px 8px', fontFamily:MONO, fontSize:9, fontWeight:600, color:s.color, letterSpacing:'0.06em' }}>
      <StatusDot status={status} />{s.label}
    </span>
  )
}

function TriggerBtn({ label, color = T.cyan }) {
  const [running, setRunning] = useState(false)
  const [done, setDone] = useState(false)
  const run = () => {
    setRunning(true); setDone(false)
    setTimeout(() => { setRunning(false); setDone(true) }, 1800)
    setTimeout(() => setDone(false), 5000)
  }
  return (
    <button onClick={run} style={{
      padding:'8px 16px', borderRadius:8, border:`1px solid ${done?T.teal+'60':running?color+'40':color+'40'}`,
      background: done?`${T.teal}15`:running?`${color}25`:`${color}15`,
      color: done?T.teal:color, fontFamily:COND, fontSize:12, fontWeight:700, letterSpacing:'0.06em', cursor:'pointer', transition:'all 0.2s',
      display:'flex', alignItems:'center', gap:6,
    }}>
      {running ? <span style={{ display:'inline-block', animation:'spin 0.8s linear infinite', fontSize:12 }}>↻</span> : done ? '✓' : '▶'}
      {running ? 'RUNNING...' : done ? 'DONE' : label}
    </button>
  )
}

export default function Automations() {
  const [selectedJob, setSelectedJob] = useState(null)

  return (
    <div className="page-grid" style={{ flex:1, overflow:'auto', padding:'16px', display:'flex', flexDirection:'column', gap:16 }}>
      {/* Header */}
      <div style={{ display:'flex', alignItems:'flex-start', justifyContent:'space-between', flexWrap:'wrap', gap:8 }}>
        <div>
          <div style={{ fontFamily:COND, fontSize:20, fontWeight:900, letterSpacing:'0.08em', color:T.text }}>🤖 OPENCLAW AUTOMATIONS</div>
          <div style={{ fontFamily:MONO, fontSize:10, color:T.muted }}>10 active jobs · Last heartbeat 2 min ago</div>
        </div>
        <div style={{ display:'flex', gap:6, alignItems:'center', flexWrap:'wrap' }}>
          <div style={{ display:'flex', alignItems:'center', gap:6, background:T.surface2, border:`1px solid ${T.teal}30`, borderRadius:8, padding:'6px 10px' }}>
            <span style={{ width:7, height:7, borderRadius:'50%', background:T.teal, boxShadow:`0 0 8px ${T.teal}80`, flexShrink:0 }} />
            <span style={{ fontFamily:MONO, fontSize:9, color:T.teal, letterSpacing:'0.08em', whiteSpace:'nowrap' }}>GATEWAY ONLINE</span>
          </div>
          <Btn icon="↻" color={T.cyan} small>REFRESH</Btn>
        </div>
      </div>

      {/* Quick health summary — 2×2 on mobile, 4×1 on wide */}
      <div style={{ display:'grid', gridTemplateColumns:'repeat(2,1fr)', gap:10 }}>
        {[
          { l:'Total Jobs',    v:AUTOMATIONS.length,                                              color:T.cyan },
          { l:'Healthy',       v:AUTOMATIONS.filter(a=>a.status==='success').length,               color:T.teal },
          { l:'Warnings',      v:AUTOMATIONS.filter(a=>a.status==='warning').length,               color:T.yellow },
          { l:'Failed',        v:AUTOMATIONS.filter(a=>a.status==='failed').length,                color:T.red },
        ].map(s => (
          <div key={s.l} style={{ background:T.surface2, border:`1px solid ${s.color}25`, borderRadius:12, padding:'12px 14px', display:'flex', alignItems:'center', gap:10 }}>
            <div style={{ width:32, height:32, borderRadius:8, background:`${s.color}15`, border:`1px solid ${s.color}30`, display:'flex', alignItems:'center', justifyContent:'center', fontFamily:COND, fontSize:18, fontWeight:900, color:s.color, flexShrink:0 }}>{s.v}</div>
            <span style={{ fontFamily:MONO, fontSize:9, color:T.muted, letterSpacing:'0.1em' }}>{s.l}</span>
          </div>
        ))}
      </div>

      {/* Jobs + Activity — stack on mobile */}
      <div style={{ display:'flex', flexDirection:'column', gap:16 }}>
        {/* Jobs table */}
        <div style={{ display:'flex', flexDirection:'column', gap:12 }}>
          <div style={{ fontFamily:COND, fontSize:14, fontWeight:800, color:T.text, letterSpacing:'0.06em' }}>SCHEDULED JOBS</div>
          <div style={{ overflowX:'auto', borderRadius:14 }}>
          <div style={{ background:T.surface, border:`1px solid ${T.border}`, borderRadius:14, overflow:'hidden', minWidth:480 }}>
            <table style={{ width:'100%', borderCollapse:'separate', borderSpacing:0 }}>
              <thead>
                <tr style={{ background:'rgba(255,255,255,0.04)' }}>
                  {['AGENT','SCHEDULE','LAST RUN','STATUS','NEXT RUN'].map(h => (
                    <th key={h} style={{ fontFamily:MONO, fontSize:8, color:T.muted, letterSpacing:'0.12em', padding:'10px 12px', textAlign:'left', borderBottom:`1px solid ${T.border}`, whiteSpace:'nowrap' }}>{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {AUTOMATIONS.map((job, i) => (
                  <tr key={job.id} style={{ cursor:'pointer', background:i%2===0?'rgba(255,255,255,0.015)':'transparent' }}
                    onClick={() => setSelectedJob(job)}
                    onMouseEnter={e => e.currentTarget.style.background='rgba(255,255,255,0.04)'}
                    onMouseLeave={e => e.currentTarget.style.background=i%2===0?'rgba(255,255,255,0.015)':'transparent'}
                  >
                    <td style={{ padding:'10px 12px' }}>
                      <div style={{ fontFamily:SANS, fontSize:12, fontWeight:600, color:T.text }}>{job.name}</div>
                      <div style={{ fontFamily:MONO, fontSize:9, color:T.muted, marginTop:2 }}>{job.note}</div>
                    </td>
                    <td style={{ padding:'10px 12px', fontFamily:MONO, fontSize:9, color:T.muted, whiteSpace:'nowrap' }}>{job.schedule}</td>
                    <td style={{ padding:'10px 12px', fontFamily:MONO, fontSize:9, color:T.muted, whiteSpace:'nowrap' }}>{job.lastRun}</td>
                    <td style={{ padding:'10px 12px' }}><StatusBadge status={job.status} /></td>
                    <td style={{ padding:'10px 12px', fontFamily:MONO, fontSize:9, color:T.muted, whiteSpace:'nowrap' }}>{job.nextRun}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          </div>

          {/* Manual triggers */}
          <div style={{ background:T.surface2, border:`1px solid ${T.border}`, borderRadius:14, padding:'18px 20px' }}>
            <div style={{ fontFamily:COND, fontSize:13, fontWeight:800, color:T.text, letterSpacing:'0.06em', marginBottom:14 }}>MANUAL TRIGGERS</div>
            <div style={{ display:'flex', flexWrap:'wrap', gap:8 }}>
              <TriggerBtn label="RUN CRM AUDIT NOW" color={T.cyan} />
              <TriggerBtn label="REFRESH REVENUE DATA" color={T.gold} />
              <TriggerBtn label="SYNC LEADFLOW → SHEETS" color={T.teal} />
              <TriggerBtn label="SEND WEEKLY REPORT" color={T.purple} />
              <TriggerBtn label="INACTIVE REP CHECK" color={T.yellow} />
            </div>
            <style>{`@keyframes spin { to { transform: rotate(360deg); } }`}</style>
          </div>
        </div>

        {/* Activity feed */}
        <div style={{ display:'flex', flexDirection:'column', gap:12 }}>
          <div style={{ fontFamily:COND, fontSize:14, fontWeight:800, color:T.text, letterSpacing:'0.06em' }}>RECENT ACTIVITY</div>
          <div style={{ background:T.surface, border:`1px solid ${T.border}`, borderRadius:14, overflow:'hidden' }}>
            {AUTO_EVENTS.map((ev, i) => (
              <div key={i} style={{ padding:'12px 14px', borderBottom:`1px solid ${T.border}`, display:'flex', gap:10 }}>
                <StatusDot status={ev.status} />
                <div style={{ flex:1, minWidth:0 }}>
                  <div style={{ display:'flex', alignItems:'center', justifyContent:'space-between', marginBottom:3 }}>
                    <span style={{ fontFamily:COND, fontSize:12, fontWeight:700, color:T.text }}>{ev.agent}</span>
                    <span style={{ fontFamily:MONO, fontSize:8, color:T.muted, whiteSpace:'nowrap', marginLeft:8 }}>{ev.time}</span>
                  </div>
                  <div style={{ fontFamily:MONO, fontSize:9, color:T.muted, lineHeight:1.5, wordBreak:'break-word' }}>{ev.msg}</div>
                </div>
              </div>
            ))}
          </div>

          {/* Error log */}
          <div style={{ background:`${T.yellow}08`, border:`1px solid ${T.yellow}30`, borderRadius:14, padding:'14px 16px' }}>
            <div style={{ fontFamily:COND, fontSize:12, fontWeight:800, color:T.yellow, letterSpacing:'0.06em', marginBottom:10 }}>⚠ ERROR LOG</div>
            <div style={{ padding:'10px 12px', background:`${T.yellow}10`, borderRadius:8, border:`1px solid ${T.yellow}20` }}>
              <div style={{ fontFamily:COND, fontSize:11, fontWeight:700, color:T.yellow }}>Cancel/Pending Poll</div>
              <div style={{ fontFamily:MONO, fontSize:9, color:T.muted, marginTop:3 }}>Zoho webhook returned 502 — falling back to polling mode. Will retry next cycle.</div>
              <div style={{ fontFamily:MONO, fontSize:8, color:T.muted, marginTop:4 }}>Today 11:30 AM</div>
            </div>
          </div>
        </div>
      </div>

      {/* Job detail modal */}
      <Modal open={!!selectedJob} onClose={() => setSelectedJob(null)} title={selectedJob?.name||''} width={500}>
        {selectedJob && (
          <div style={{ display:'flex', flexDirection:'column', gap:14 }}>
            <StatusBadge status={selectedJob.status} />
            {[
              { l:'Schedule',  v:selectedJob.schedule  },
              { l:'Last Run',  v:selectedJob.lastRun   },
              { l:'Next Run',  v:selectedJob.nextRun   },
              { l:'Last Note', v:selectedJob.note      },
            ].map(r => (
              <div key={r.l} style={{ background:T.surface2, borderRadius:8, padding:'10px 12px' }}>
                <div style={{ fontFamily:MONO, fontSize:8, color:T.muted, letterSpacing:'0.1em', marginBottom:4 }}>{r.l}</div>
                <div style={{ fontFamily:SANS, fontSize:13, color:T.text }}>{r.v}</div>
              </div>
            ))}
            <div style={{ display:'flex', gap:8 }}>
              <TriggerBtn label="RUN NOW" color={T.cyan} />
              <Btn outline color={T.red} small>DISABLE JOB</Btn>
            </div>
          </div>
        )}
      </Modal>
    </div>
  )
}
