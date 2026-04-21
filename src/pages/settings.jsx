import { useState, useEffect } from 'react'
import { T, MONO, COND, SANS, Btn, TabBar, OFFICE_COLORS, fmt$ } from '../components/shared'
import { DEFAULT_SETTINGS, OFFICES } from '../data/api'
import { useThresholds, updateThresholds } from '../data/supabase'

function SettingRow({ label, sub, children }) {
  return (
    <div style={{ display:'flex', alignItems:'center', justifyContent:'space-between', padding:'14px 0', borderBottom:`1px solid ${T.border}` }}>
      <div>
        <div style={{ fontFamily:SANS, fontSize:13, color:T.text, fontWeight:500 }}>{label}</div>
        {sub && <div style={{ fontFamily:MONO, fontSize:9, color:T.muted, marginTop:2, letterSpacing:'0.06em' }}>{sub}</div>}
      </div>
      <div style={{ flexShrink:0, marginLeft:24 }}>{children}</div>
    </div>
  )
}

function NumberInput({ value, onChange, min = 0, max = 9999, step = 1, prefix = '', suffix = '' }) {
  return (
    <div style={{ display:'flex', alignItems:'center', gap:4 }}>
      {prefix && <span style={{ fontFamily:MONO, fontSize:11, color:T.muted }}>{prefix}</span>}
      <input type="number" value={value} min={min} max={max} step={step}
        onChange={e => onChange(+e.target.value)}
        style={{ width:80, background:T.surface2, border:`1px solid ${T.border}`, borderRadius:6, padding:'6px 8px', color:T.text, fontFamily:MONO, fontSize:12, textAlign:'right', outline:'none' }}
        onFocus={e => e.target.style.borderColor=T.cyan+'60'}
        onBlur={e => e.target.style.borderColor=T.border}
      />
      {suffix && <span style={{ fontFamily:MONO, fontSize:11, color:T.muted }}>{suffix}</span>}
    </div>
  )
}

function Toggle({ value, onChange }) {
  return (
    <div onClick={() => onChange(!value)} style={{ width:40, height:22, borderRadius:11, background:value?T.cyan:`rgba(255,255,255,0.1)`, position:'relative', cursor:'pointer', transition:'background 0.2s', flexShrink:0 }}>
      <div style={{ position:'absolute', top:3, left:value?20:3, width:16, height:16, borderRadius:'50%', background:'white', transition:'left 0.2s', boxShadow:'0 1px 3px rgba(0,0,0,0.3)' }} />
    </div>
  )
}

// ── OFFICE TARGETS ────────────────────────────────────────────────────────────
const STORAGE_KEY = 'revival_cc_targets'
export function loadSavedTargets() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    return raw ? JSON.parse(raw) : null
  } catch { return null }
}

function OfficeTargets() {
  const [targets, setTargets] = useState(() => loadSavedTargets() || DEFAULT_SETTINGS.targets)
  const [saved, setSaved] = useState(false)
  const set = (office, key, val) => setTargets(t => ({ ...t, [office]: { ...t[office], [key]: val } }))
  const save = () => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(targets))
    window.dispatchEvent(new Event('revival_targets_updated'))
    setSaved(true)
    setTimeout(() => setSaved(false), 2500)
  }

  return (
    <div style={{ display:'flex', flexDirection:'column', gap:16 }}>
      {OFFICES.map(office => {
        const oc = OFFICE_COLORS[office]
        const t  = targets[office]
        return (
          <div key={office} style={{ background:T.surface2, border:`1px solid ${oc}30`, borderRadius:14, padding:'18px 20px' }}>
            <div style={{ display:'flex', alignItems:'center', gap:8, marginBottom:14 }}>
              <div style={{ width:8, height:8, borderRadius:'50%', background:oc }} />
              <span style={{ fontFamily:COND, fontSize:17, fontWeight:800, letterSpacing:'0.06em', color:T.text }}>{office.toUpperCase()}</span>
            </div>
            <div style={{ display:'grid', gridTemplateColumns:'repeat(3,1fr)', gap:12 }}>
              {[
                { k:'monthlyRevenue',   l:'Monthly Revenue Goal',   prefix:'$', step:1000 },
                { k:'weeklyCloses',     l:'Weekly Closes Target',   suffix:'closes' },
                { k:'setToClose',       l:'Set:Close Target',       suffix:'%' },
                { k:'pipelineTarget',   l:'Pipeline Target',        suffix:'candidates' },
                { k:'weeklyInterviews', l:'Weekly Interviews',      suffix:'interviews' },
              ].map(f => (
                <div key={f.k} style={{ background:'rgba(255,255,255,0.03)', borderRadius:8, padding:'10px 12px' }}>
                  <div style={{ fontFamily:MONO, fontSize:8, color:T.muted, letterSpacing:'0.1em', marginBottom:6 }}>{f.l.toUpperCase()}</div>
                  <NumberInput value={t[f.k]} onChange={v => set(office, f.k, v)} step={f.step||1} prefix={f.prefix||''} suffix={f.suffix||''} />
                </div>
              ))}
              <div style={{ background:'rgba(255,255,255,0.03)', borderRadius:8, padding:'10px 12px' }}>
                <div style={{ fontFamily:MONO, fontSize:8, color:T.muted, letterSpacing:'0.1em', marginBottom:6 }}>OVERRIDE %</div>
                <NumberInput value={DEFAULT_SETTINGS.overrides[office]} onChange={() => {}} step={0.5} suffix="%" />
              </div>
            </div>
          </div>
        )
      })}
      <div style={{ display:'flex', justifyContent:'flex-end' }}>
        <Btn onClick={save} color={saved?T.teal:T.cyan} icon={saved?'✓':'💾'}>{saved?'SAVED!':'SAVE TARGETS'}</Btn>
      </div>
    </div>
  )
}

// ── HEALTH SCORE THRESHOLDS ───────────────────────────────────────────────────
function ThresholdSettings() {
  const { data: liveThresh, reload } = useThresholds()
  const [thresh, setThresh] = useState(DEFAULT_SETTINGS.thresholds)
  const [saving, setSaving] = useState(false)
  const [saved, setSaved] = useState(false)

  useEffect(() => {
    if (liveThresh) setThresh(liveThresh)
  }, [liveThresh])

  const set = (k,v) => setThresh(t => ({...t,[k]:v}))

  const save = async () => {
    if (thresh.green <= thresh.yellow || thresh.yellow <= thresh.orange) {
      alert('Invalid: green must be > yellow > orange')
      return
    }
    setSaving(true)
    try {
      await updateThresholds({
        green: Number(thresh.green),
        yellow: Number(thresh.yellow),
        orange: Number(thresh.orange),
      })
      window.dispatchEvent(new Event('revival_thresholds_updated'))
      await reload()
      setSaved(true)
      setTimeout(() => setSaved(false), 2500)
    } catch (e) {
      alert(`Save failed: ${e.message}`)
    } finally {
      setSaving(false)
    }
  }

  return (
    <div style={{ background:T.surface2, border:`1px solid ${T.border}`, borderRadius:14, padding:'20px 22px' }}>
      <div style={{ fontFamily:COND, fontSize:14, fontWeight:800, color:T.text, letterSpacing:'0.06em', marginBottom:16 }}>HEALTH SCORE COLOR THRESHOLDS</div>
      {[
        { k:'green',  label:'Green — Healthy',   color:T.teal,   desc:'Score ≥ this value = green' },
        { k:'yellow', label:'Yellow — Watch',    color:T.yellow, desc:'Score ≥ this value = yellow' },
        { k:'orange', label:'Orange — At Risk',  color:'#E07A22',desc:'Score ≥ this value = orange; below = red' },
      ].map(t => (
        <div key={t.k} style={{ display:'flex', alignItems:'center', justifyContent:'space-between', padding:'12px 0', borderBottom:`1px solid ${T.border}` }}>
          <div>
            <div style={{ display:'flex', alignItems:'center', gap:8 }}>
              <div style={{ width:10, height:10, borderRadius:'50%', background:t.color }} />
              <span style={{ fontFamily:SANS, fontSize:13, color:T.text }}>{t.label}</span>
            </div>
            <div style={{ fontFamily:MONO, fontSize:9, color:T.muted, marginTop:3 }}>{t.desc}</div>
          </div>
          <NumberInput value={thresh[t.k]} onChange={v => set(t.k,v)} min={0} max={100} suffix="pts" />
        </div>
      ))}
      {/* Preview */}
      <div style={{ marginTop:14, display:'flex', gap:8 }}>
        {[['HEALTHY',T.teal,thresh.green],['WATCH',T.yellow,`${thresh.yellow}–${thresh.green-1}`],['AT RISK','#E07A22',`${thresh.orange}–${thresh.yellow-1}`],['CRITICAL',T.red,`0–${thresh.orange-1}`]].map(([l,c,r]) => (
          <div key={l} style={{ flex:1, background:`${c}12`, border:`1px solid ${c}35`, borderRadius:8, padding:'8px', textAlign:'center' }}>
            <div style={{ fontFamily:MONO, fontSize:8, color:c, letterSpacing:'0.08em' }}>{l}</div>
            <div style={{ fontFamily:COND, fontSize:13, fontWeight:800, color:T.text, marginTop:2 }}>{r}</div>
          </div>
        ))}
      </div>
      <div style={{ display:'flex', justifyContent:'flex-end', marginTop:14 }}>
        <Btn onClick={save} color={saved?T.teal:T.cyan} icon={saving?'⏳':saved?'✓':'💾'} small disabled={saving}>
          {saving?'SAVING…':saved?'SAVED!':'SAVE THRESHOLDS'}
        </Btn>
      </div>
    </div>
  )
}

// ── SYNC SETTINGS ─────────────────────────────────────────────────────────────
function SyncSettings() {
  const [sync, setSync] = useState(DEFAULT_SETTINGS.sync)
  const [notifications, setNotifications] = useState({ email:true, sms:false, inApp:true })
  const set = (k,v) => setSync(s => ({...s,[k]:v}))

  return (
    <div style={{ display:'flex', flexDirection:'column', gap:16 }}>
      <div style={{ background:T.surface2, border:`1px solid ${T.border}`, borderRadius:14, padding:'20px 22px' }}>
        <div style={{ fontFamily:COND, fontSize:14, fontWeight:800, color:T.text, letterSpacing:'0.06em', marginBottom:4 }}>SYNC INTERVALS</div>
        <div style={{ fontFamily:MONO, fontSize:9, color:T.muted, marginBottom:16 }}>How often each data source is polled</div>
        {[
          { k:'revenue',    l:'Revenue & Deals',     sub:'SalesRabbit + Zoho CRM' },
          { k:'recruiting', l:'Recruiting Pipeline', sub:'Leadflow API' },
          { k:'roster',     l:'Roster Data',         sub:'SalesRabbit rep list' },
          { k:'openclaw',   l:'OpenClaw Status',     sub:'Gateway heartbeat' },
        ].map(s => (
          <SettingRow key={s.k} label={s.l} sub={s.sub}>
            <NumberInput value={sync[s.k]} onChange={v => set(s.k,v)} min={1} max={180} suffix="min" />
          </SettingRow>
        ))}
      </div>

      <div style={{ background:T.surface2, border:`1px solid ${T.border}`, borderRadius:14, padding:'20px 22px' }}>
        <div style={{ fontFamily:COND, fontSize:14, fontWeight:800, color:T.text, letterSpacing:'0.06em', marginBottom:4 }}>NOTIFICATIONS</div>
        <div style={{ fontFamily:MONO, fontSize:9, color:T.muted, marginBottom:16 }}>Where to send alerts when an office goes red</div>
        {[
          { k:'email',  l:'Email alerts',   sub:'To andrew@gorevivalwindows.com' },
          { k:'sms',    l:'SMS alerts',     sub:'Via Twilio to Andrew\'s number' },
          { k:'inApp',  l:'In-app alerts',  sub:'Attention feed on dashboard' },
        ].map(s => (
          <SettingRow key={s.k} label={s.l} sub={s.sub}>
            <Toggle value={notifications[s.k]} onChange={v => setNotifications(n => ({...n,[s.k]:v}))} />
          </SettingRow>
        ))}
      </div>
    </div>
  )
}

// ── API CREDENTIALS ───────────────────────────────────────────────────────────
function ApiSettings() {
  const apis = [
    { label:'SalesRabbit API',  key:'salesrabbit', status:'connected',    hint:'Used for closes, sets, rep activity' },
    { label:'Leadflow API',     key:'leadflow',    status:'connected',    hint:'Used for recruiting pipeline data' },
    { label:'Zoho CRM',         key:'zoho',        status:'browser_auth', hint:'Using Playwright browser automation' },
    { label:'Google Sheets',    key:'sheets',      status:'connected',    hint:'Service account: caesar-ai@revival-cesar-ai.iam.gserviceaccount.com' },
    { label:'Twilio SMS',       key:'twilio',      status:'not_set',      hint:'For rep texts and cancel alerts' },
    { label:'OpenAI API',       key:'openai',      status:'connected',    hint:'Fallback model provider' },
    { label:'xAI / Grok',       key:'grok',        status:'connected',    hint:'Fallback model provider' },
    { label:'Gemini API',       key:'gemini',      status:'connected',    hint:'Fallback model provider' },
  ]
  const statusStyle = (s) => ({
    connected:    { color:T.teal,   label:'CONNECTED' },
    browser_auth: { color:T.yellow, label:'BROWSER AUTH' },
    not_set:      { color:T.red,    label:'NOT SET' },
  }[s] || { color:T.muted, label:s.toUpperCase() })

  return (
    <div style={{ background:T.surface2, border:`1px solid ${T.border}`, borderRadius:14, padding:'20px 22px' }}>
      <div style={{ fontFamily:COND, fontSize:14, fontWeight:800, color:T.text, letterSpacing:'0.06em', marginBottom:16 }}>API CREDENTIALS</div>
      {apis.map(api => {
        const st = statusStyle(api.status)
        return (
          <div key={api.key} style={{ display:'flex', alignItems:'center', justifyContent:'space-between', padding:'12px 0', borderBottom:`1px solid ${T.border}` }}>
            <div>
              <div style={{ fontFamily:SANS, fontSize:13, color:T.text, fontWeight:500 }}>{api.label}</div>
              <div style={{ fontFamily:MONO, fontSize:9, color:T.muted, marginTop:2 }}>{api.hint}</div>
            </div>
            <div style={{ display:'flex', alignItems:'center', gap:10 }}>
              <span style={{ display:'inline-flex', alignItems:'center', gap:5, background:`${st.color}15`, border:`1px solid ${st.color}35`, borderRadius:4, padding:'3px 8px', fontFamily:MONO, fontSize:9, color:st.color, letterSpacing:'0.06em' }}>
                <span style={{ width:5, height:5, borderRadius:'50%', background:st.color, display:'inline-block' }} />
                {st.label}
              </span>
              <Btn outline color={T.muted} small>EDIT</Btn>
            </div>
          </div>
        )
      })}
    </div>
  )
}

// ── SETTINGS PAGE ─────────────────────────────────────────────────────────────
export default function Settings() {
  const [tab, setTab] = useState('targets')
  const tabs = [
    { id:'targets',    label:'Office Targets', icon:'🎯' },
    { id:'thresholds', label:'Health Score',   icon:'💚' },
    { id:'sync',       label:'Sync & Alerts',  icon:'🔔' },
    { id:'api',        label:'API Keys',       icon:'🔑' },
  ]
  return (
    <div className="page-grid" style={{ flex:1, overflow:'auto', padding:'16px', display:'flex', flexDirection:'column', gap:16 }}>
      <div>
        <div style={{ fontFamily:COND, fontSize:22, fontWeight:900, letterSpacing:'0.08em', color:T.text }}>⚙️ SETTINGS</div>
        <div style={{ fontFamily:MONO, fontSize:10, color:T.muted }}>Configure targets, thresholds, sync intervals, and API connections</div>
      </div>
      <TabBar tabs={tabs} active={tab} onChange={setTab} color={T.cyan} />
      <div style={{ flex:1 }}>
        {tab === 'targets'    && <OfficeTargets />}
        {tab === 'thresholds' && <ThresholdSettings />}
        {tab === 'sync'       && <SyncSettings />}
        {tab === 'api'        && <ApiSettings />}
      </div>
    </div>
  )
}
