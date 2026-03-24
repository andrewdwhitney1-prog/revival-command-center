import { useState } from 'react'
import { T, MONO, COND, SANS, TabBar, Modal, Btn, Badge } from '../components/shared'
import { CALENDAR_EVENTS, EVENT_COLORS } from '../data/api'

const DAYS = ['Sun','Mon','Tue','Wed','Thu','Fri','Sat']
const MONTHS = ['January','February','March','April','May','June','July','August','September','October','November','December']

function EventDot({ type }) {
  const c = EVENT_COLORS[type] || T.muted
  return <span style={{ width:6, height:6, borderRadius:'50%', background:c, display:'inline-block', flexShrink:0 }} />
}

function EventChip({ event, onClick }) {
  const c = EVENT_COLORS[event.type] || T.muted
  return (
    <div onClick={e => { e.stopPropagation(); onClick(event) }}
      style={{ background:`${c}18`, border:`1px solid ${c}40`, borderRadius:4, padding:'2px 5px', marginTop:2, cursor:'pointer', display:'flex', alignItems:'center', gap:4 }}
      onMouseEnter={e => e.currentTarget.style.background=`${c}30`}
      onMouseLeave={e => e.currentTarget.style.background=`${c}18`}
    >
      <span style={{ fontFamily:MONO, fontSize:9, color:c, fontWeight:600, lineHeight:1.2, overflow:'hidden', textOverflow:'ellipsis', whiteSpace:'nowrap' }}>{event.title}</span>
    </div>
  )
}

// ── MONTH VIEW ────────────────────────────────────────────────────────────────
function MonthView({ year, month, events, onEventClick, onDayClick }) {
  const firstDay = new Date(year, month, 1).getDay()
  const daysInMonth = new Date(year, month + 1, 0).getDate()
  const today = new Date('2026-03-03')
  const cells = []
  for (let i = 0; i < firstDay; i++) cells.push(null)
  for (let d = 1; d <= daysInMonth; d++) cells.push(d)

  const getEvents = (day) => {
    if (!day) return []
    const dateStr = `${year}-${String(month+1).padStart(2,'0')}-${String(day).padStart(2,'0')}`
    return events.filter(e => e.date === dateStr)
  }

  return (
    <div style={{ flex:1, display:'flex', flexDirection:'column', minHeight:0 }}>
      {/* Day headers */}
      <div style={{ display:'grid', gridTemplateColumns:'repeat(7,1fr)', gap:1, marginBottom:1 }}>
        {DAYS.map(d => (
          <div key={d} style={{ fontFamily:MONO, fontSize:9, color:T.muted, letterSpacing:'0.1em', textAlign:'center', padding:'8px 0' }}>{d}</div>
        ))}
      </div>
      {/* Grid */}
      <div style={{ display:'grid', gridTemplateColumns:'repeat(7,1fr)', gap:1, flex:1 }}>
        {cells.map((day, i) => {
          const dayEvents = getEvents(day)
          const isToday = day && today.getFullYear()===year && today.getMonth()===month && today.getDate()===day
          return (
            <div key={i}
              onClick={() => day && onDayClick(day)}
              style={{ background:day?T.surface2:'transparent', borderRadius:8, padding:'8px 8px 4px', border:`1px solid ${isToday?T.cyan+'60':T.border}`, minHeight:80, cursor:day?'pointer':'default', position:'relative', overflow:'hidden' }}
              onMouseEnter={e => { if(day) e.currentTarget.style.borderColor=T.cyan+'30' }}
              onMouseLeave={e => { if(day) e.currentTarget.style.borderColor=isToday?T.cyan+'60':T.border }}
            >
              {day && (
                <>
                  <div style={{ fontFamily:COND, fontSize:14, fontWeight:isToday?900:700, color:isToday?T.cyan:T.text, lineHeight:1, marginBottom:4,
                    ...(isToday ? { background:`${T.cyan}18`, borderRadius:6, width:22, height:22, display:'flex', alignItems:'center', justifyContent:'center', fontSize:12 } : {})
                  }}>{day}</div>
                  {dayEvents.slice(0,2).map(ev => <EventChip key={ev.id} event={ev} onClick={onEventClick} />)}
                  {dayEvents.length > 2 && <div style={{ fontFamily:MONO, fontSize:8, color:T.muted, marginTop:2 }}>+{dayEvents.length-2} more</div>}
                </>
              )}
            </div>
          )
        })}
      </div>
    </div>
  )
}

// ── WEEK VIEW ─────────────────────────────────────────────────────────────────
function WeekView({ year, month, weekStart, events, onEventClick }) {
  const days = Array.from({length:7}, (_,i) => {
    const d = new Date(year, month, weekStart + i)
    return { date:d, label:DAYS[d.getDay()], day:d.getDate(), month:d.getMonth(), year:d.getFullYear() }
  })
  const today = new Date('2026-03-03')

  return (
    <div style={{ flex:1, display:'flex', flexDirection:'column', gap:1 }}>
      {/* Header */}
      <div style={{ display:'grid', gridTemplateColumns:'repeat(7,1fr)', gap:1, marginBottom:8 }}>
        {days.map((d,i) => {
          const isToday = d.date.toDateString() === today.toDateString()
          return (
            <div key={i} style={{ textAlign:'center', padding:'8px 4px' }}>
              <div style={{ fontFamily:MONO, fontSize:9, color:T.muted, letterSpacing:'0.1em' }}>{d.label}</div>
              <div style={{ fontFamily:COND, fontSize:22, fontWeight:900, color:isToday?T.cyan:T.text, lineHeight:1.2,
                ...(isToday?{textShadow:`0 0 12px ${T.cyan}60`}:{})
              }}>{d.day}</div>
            </div>
          )
        })}
      </div>
      {/* Events */}
      <div style={{ display:'grid', gridTemplateColumns:'repeat(7,1fr)', gap:1, flex:1 }}>
        {days.map((d,i) => {
          const dateStr = `${d.year}-${String(d.month+1).padStart(2,'0')}-${String(d.day).padStart(2,'0')}`
          const dayEvents = events.filter(e => e.date === dateStr)
          return (
            <div key={i} style={{ background:T.surface2, borderRadius:8, padding:'8px', border:`1px solid ${T.border}`, display:'flex', flexDirection:'column', gap:4, minHeight:120 }}>
              {dayEvents.map(ev => {
                const c = EVENT_COLORS[ev.type]||T.muted
                return (
                  <div key={ev.id} onClick={() => onEventClick(ev)}
                    style={{ background:`${c}18`, border:`1px solid ${c}40`, borderRadius:6, padding:'6px 8px', cursor:'pointer' }}
                    onMouseEnter={e => e.currentTarget.style.background=`${c}28`}
                    onMouseLeave={e => e.currentTarget.style.background=`${c}18`}
                  >
                    <div style={{ fontFamily:COND, fontSize:12, fontWeight:700, color:c, lineHeight:1.2 }}>{ev.title}</div>
                    <div style={{ fontFamily:MONO, fontSize:9, color:T.muted, marginTop:2 }}>{ev.time}</div>
                  </div>
                )
              })}
            </div>
          )
        })}
      </div>
    </div>
  )
}

// ── ADD EVENT FORM ────────────────────────────────────────────────────────────
function AddEventForm({ defaultDay, onAdd, onClose }) {
  const [form, setForm] = useState({
    title:'', type:'training', office:'All', time:'9:00 AM', notes:'', date: defaultDay || '2026-03-03'
  })
  const set = (k,v) => setForm(f => ({...f,[k]:v}))
  const field = (label, key, type='text', opts) => (
    <div style={{ display:'flex', flexDirection:'column', gap:4 }}>
      <label style={{ fontFamily:MONO, fontSize:9, color:T.muted, letterSpacing:'0.1em' }}>{label}</label>
      {opts ? (
        <select value={form[key]} onChange={e=>set(key,e.target.value)}
          style={{ background:T.surface2, border:`1px solid ${T.border}`, borderRadius:6, padding:'8px 10px', color:T.text, fontFamily:SANS, fontSize:12, outline:'none' }}>
          {opts.map(o => <option key={o.value||o} value={o.value||o}>{o.label||o}</option>)}
        </select>
      ) : (
        <input type={type} value={form[key]} onChange={e=>set(key,e.target.value)}
          style={{ background:T.surface2, border:`1px solid ${T.border}`, borderRadius:6, padding:'8px 10px', color:T.text, fontFamily:SANS, fontSize:12, outline:'none' }} />
      )}
    </div>
  )

  return (
    <div style={{ display:'flex', flexDirection:'column', gap:12 }}>
      {field('TITLE','title')}
      <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap:12 }}>
        {field('TYPE','type','text',[
          {value:'training',label:'Training'},
          {value:'recruiting',label:'Recruiting'},
          {value:'deadline',label:'Deadline'},
          {value:'team_event',label:'Team Event'},
        ])}
        {field('OFFICE','office','text',['All','Orem','Phoenix','Boise'].map(o=>({value:o,label:o})))}
      </div>
      <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap:12 }}>
        {field('DATE','date','date')}
        {field('TIME','time')}
      </div>
      {field('NOTES','notes')}
      <div style={{ display:'flex', gap:8, justifyContent:'flex-end', marginTop:4 }}>
        <Btn onClick={onClose} outline color={T.muted}>CANCEL</Btn>
        <Btn onClick={() => { onAdd({...form, id:Date.now()}); onClose() }} color={T.cyan} icon="＋">ADD EVENT</Btn>
      </div>
    </div>
  )
}

// ── UPCOMING SIDEBAR ──────────────────────────────────────────────────────────
function UpcomingSidebar({ events, onEventClick }) {
  const today = new Date('2026-03-03')
  const upcoming = events
    .filter(e => new Date(e.date) >= today)
    .sort((a,b) => new Date(a.date) - new Date(b.date))
    .slice(0, 8)

  return (
    <div style={{ width:240, background:T.surface, border:`1px solid ${T.border}`, borderRadius:14, padding:'16px', display:'flex', flexDirection:'column', gap:2, flexShrink:0 }}>
      <div style={{ fontFamily:COND, fontSize:13, fontWeight:800, letterSpacing:'0.08em', color:T.text, marginBottom:10 }}>UPCOMING EVENTS</div>
      {upcoming.map(ev => {
        const c = EVENT_COLORS[ev.type]||T.muted
        const d = new Date(ev.date)
        return (
          <div key={ev.id} onClick={() => onEventClick(ev)}
            style={{ padding:'8px 10px', borderRadius:8, cursor:'pointer', border:`1px solid transparent` }}
            onMouseEnter={e => { e.currentTarget.style.background=T.surface2; e.currentTarget.style.borderColor=T.border }}
            onMouseLeave={e => { e.currentTarget.style.background='transparent'; e.currentTarget.style.borderColor='transparent' }}
          >
            <div style={{ display:'flex', alignItems:'center', gap:6, marginBottom:3 }}>
              <EventDot type={ev.type} />
              <span style={{ fontFamily:COND, fontSize:12, fontWeight:700, color:T.text, lineHeight:1.2 }}>{ev.title}</span>
            </div>
            <div style={{ fontFamily:MONO, fontSize:9, color:T.muted, paddingLeft:12 }}>
              {MONTHS[d.getMonth()].slice(0,3)} {d.getDate()} · {ev.time}
            </div>
          </div>
        )
      })}
    </div>
  )
}

// ── CALENDAR PAGE ─────────────────────────────────────────────────────────────
export default function CalendarPage() {
  const [view, setView] = useState('month')
  const [year, setYear] = useState(2026)
  const [month, setMonth] = useState(2) // March = 2
  const [weekStart, setWeekStart] = useState(1)
  const [events, setEvents] = useState(CALENDAR_EVENTS)
  const [selectedEvent, setSelectedEvent] = useState(null)
  const [addModal, setAddModal] = useState(false)
  const [addDay, setAddDay] = useState(null)

  const views = [
    { id:'month', label:'Month' },
    { id:'week',  label:'Week'  },
  ]

  const prevMonth = () => { if(month===0){setMonth(11);setYear(y=>y-1)}else setMonth(m=>m-1) }
  const nextMonth = () => { if(month===11){setMonth(0);setYear(y=>y+1)}else setMonth(m=>m+1) }

  const handleEventClick = (ev) => setSelectedEvent(ev)
  const handleDayClick = (day) => { setAddDay(`${year}-${String(month+1).padStart(2,'0')}-${String(day).padStart(2,'0')}`); setAddModal(true) }
  const handleAddEvent = (ev) => setEvents(e => [...e, ev])

  const evColor = selectedEvent ? EVENT_COLORS[selectedEvent.type]||T.muted : T.cyan

  return (
    <div className="page-grid" style={{ flex:1, display:'flex', flexDirection:'column', padding:'16px', gap:12, minHeight:0, overflow:'hidden' }}>
      {/* Header */}
      <div style={{ display:'flex', alignItems:'flex-start', justifyContent:'space-between', flexShrink:0, flexWrap:'wrap', gap:8 }}>
        <div style={{ minWidth:0 }}>
          <div style={{ fontFamily:COND, fontSize:18, fontWeight:900, letterSpacing:'0.08em', color:T.text }}>TRAINING & MASTER CALENDAR</div>
          <div style={{ display:'flex', gap:8, marginTop:6, flexWrap:'wrap' }}>
            {Object.entries(EVENT_COLORS).map(([k,c]) => (
              <div key={k} style={{ display:'flex', alignItems:'center', gap:4 }}>
                <div style={{ width:7, height:7, borderRadius:'50%', background:c, flexShrink:0 }} />
                <span style={{ fontFamily:MONO, fontSize:8, color:T.muted, letterSpacing:'0.06em', whiteSpace:'nowrap' }}>{k.replace('_',' ').toUpperCase()}</span>
              </div>
            ))}
          </div>
        </div>
        <div style={{ display:'flex', gap:6, alignItems:'center', flexWrap:'wrap', flexShrink:0 }}>
          <TabBar tabs={views} active={view} onChange={setView} color={T.cyan} />
          <Btn onClick={() => setAddModal(true)} color={T.cyan} icon="＋" small>ADD EVENT</Btn>
        </div>
      </div>

      {/* Month nav */}
      <div style={{ display:'flex', alignItems:'center', gap:12, flexShrink:0 }}>
        <button onClick={prevMonth} aria-label="Previous month" style={{ background:T.surface2, border:`1px solid ${T.border}`, borderRadius:8, width:44, height:44, color:T.text, fontSize:16, cursor:'pointer' }}>‹</button>
        <div style={{ fontFamily:COND, fontSize:20, fontWeight:900, color:T.text, letterSpacing:'0.06em', minWidth:200, textAlign:'center' }}>
          {MONTHS[month]} {year}
        </div>
        <button onClick={nextMonth} aria-label="Next month" style={{ background:T.surface2, border:`1px solid ${T.border}`, borderRadius:8, width:44, height:44, color:T.text, fontSize:16, cursor:'pointer' }}>›</button>
      </div>

      {/* Main content + sidebar — sidebar hidden on mobile/tablet portrait */}
      <div style={{ flex:1, display:'flex', gap:12, minHeight:0, overflow:'hidden' }}>
        <div style={{ flex:1, overflow:'hidden', display:'flex', flexDirection:'column', minWidth:0 }}>
          {view === 'month' && <MonthView year={year} month={month} events={events} onEventClick={handleEventClick} onDayClick={handleDayClick} />}
          {view === 'week'  && <WeekView  year={year} month={month} weekStart={weekStart} events={events} onEventClick={handleEventClick} />}
        </div>
        {/* Sidebar hidden on narrow viewports */}
        <div className="hide-mobile" style={{ flexShrink:0, display:'flex', flexDirection:'column' }}>
          <UpcomingSidebar events={events} onEventClick={handleEventClick} />
        </div>
      </div>

      {/* Event detail modal */}
      <Modal open={!!selectedEvent} onClose={() => setSelectedEvent(null)} title={selectedEvent?.title||''} width={440}>
        {selectedEvent && (
          <div style={{ display:'flex', flexDirection:'column', gap:12 }}>
            <div style={{ display:'flex', gap:8 }}>
              <span style={{ background:`${evColor}18`, border:`1px solid ${evColor}40`, color:evColor, borderRadius:4, padding:'3px 10px', fontFamily:MONO, fontSize:10 }}>
                {selectedEvent.type.replace('_',' ').toUpperCase()}
              </span>
              <span style={{ background:`rgba(255,255,255,0.05)`, border:`1px solid ${T.border}`, color:T.muted, borderRadius:4, padding:'3px 10px', fontFamily:MONO, fontSize:10 }}>
                {selectedEvent.office}
              </span>
            </div>
            {[
              { icon:'🗓', label:'Date', value:selectedEvent.date },
              { icon:'🕐', label:'Time', value:selectedEvent.time },
              { icon:'📝', label:'Notes', value:selectedEvent.notes || '—' },
            ].map(r => (
              <div key={r.label} style={{ display:'flex', gap:12, alignItems:'flex-start', padding:'10px 12px', background:T.surface2, borderRadius:8 }}>
                <span style={{ fontSize:16 }}>{r.icon}</span>
                <div>
                  <div style={{ fontFamily:MONO, fontSize:9, color:T.muted, marginBottom:3 }}>{r.label}</div>
                  <div style={{ fontFamily:SANS, fontSize:13, color:T.text }}>{r.value}</div>
                </div>
              </div>
            ))}
          </div>
        )}
      </Modal>

      {/* Add event modal */}
      <Modal open={addModal} onClose={() => setAddModal(false)} title="ADD NEW EVENT" width={480}>
        <AddEventForm defaultDay={addDay} onAdd={handleAddEvent} onClose={() => setAddModal(false)} />
      </Modal>
    </div>
  )
}
