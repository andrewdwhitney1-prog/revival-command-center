// ── REVIVAL COMMAND CENTER — MOCK DATA ───────────────────────────────────────
// All realistic sample data used across every page of the portal

// ── LIVE DATA FETCH ───────────────────────────────────────────────────────────
export async function fetchHealthData() {
  const res = await fetch('/health_data.json?_=' + Date.now())
  if (!res.ok) throw new Error('Failed to load health_data.json')
  return res.json()
}

export const OFFICES = ['Orem', 'Phoenix', 'Boise']

// ── OFFICE TARGETS ────────────────────────────────────────────────────────────
export const TARGETS = {
  Orem:    { monthlyRevenue: 850000, weeklyCloses: 12, setToClose: 25, pipelineTarget: 50, weeklyInterviews: 5 },
  Phoenix: { monthlyRevenue: 150000, weeklyCloses: 8,  setToClose: 25, pipelineTarget: 40, weeklyInterviews: 4 },
  Boise:   { monthlyRevenue: 300000, weeklyCloses: 14, setToClose: 25, pipelineTarget: 55, weeklyInterviews: 6 },
}

// ── OFFICE PERFORMANCE ────────────────────────────────────────────────────────
export const OFFICE_STATS = {
  Orem: {
    monthlyRevenue: 747832, weeklyCloses: 9,  setToClose: 22, activePipeline: 45, weeklyInterviews: 3,
    avgDeal: 20212, totalDeals: 37, cancelRate: 5,
    weeklyRevTrend: [6200, 7100, 8400, 5200, 9600, 7800, 6100, 7966],
    scoreTrend: [68, 71, 69, 74, 72, 70, 73, 74],
  },
  Phoenix: {
    monthlyRevenue: 64183, weeklyCloses: 1,  setToClose: 18, activePipeline: 28, weeklyInterviews: 2,
    avgDeal: 21394, totalDeals: 3, cancelRate: 12,
    weeklyRevTrend: [3200, 2100, 4800, 1200, 3100, 2800, 1900, 1802],
    scoreTrend: [55, 52, 49, 53, 51, 48, 50, 49],
  },
  Boise: {
    monthlyRevenue: 249416, weeklyCloses: 3,  setToClose: 29, activePipeline: 67, weeklyInterviews: 7,
    avgDeal: 20785, totalDeals: 12, cancelRate: 3,
    weeklyRevTrend: [9800, 11200, 13400, 10600, 14200, 12800, 14100, 13588],
    scoreTrend: [88, 91, 87, 93, 89, 92, 94, 97],
  },
}

// ── HEALTH SCORE CALCULATION ──────────────────────────────────────────────────
// Revival Team Health Score (0–100)
// Score = (Rev/Rep × 0.40) + (Ran/Rep × 0.20) + (DMs/Rep × 0.10) + (New Recruits × 0.30)
// Weekly targets: Rev/rep=$18k, Ran/rep=3, DMs/rep=175, New recruits=3
export const WEEKLY_TARGETS = {
  revPerRep:    18000,
  ranPerRep:    3,
  dmsPerRep:    175,
  newRecruits:  3,
}

export function calcHealthScore(metrics) {
  // metrics: { weeklyRev, weeklyRan, weeklyDMs, repCount, newRecruits }
  // falls back to 0 if data missing
  const cap = (v) => Math.min(100, Math.max(0, v))
  const reps = Math.max(metrics.repCount || 1, 1)
  const revScore     = cap(((metrics.weeklyRev  || 0) / reps / WEEKLY_TARGETS.revPerRep)   * 100)
  const ranScore     = cap(((metrics.weeklyRan  || 0) / reps / WEEKLY_TARGETS.ranPerRep)   * 100)
  const dmsScore     = cap(((metrics.weeklyDMs  || 0) / reps / WEEKLY_TARGETS.dmsPerRep)   * 100)
  const recruitScore = cap(((metrics.newRecruits || 0)        / WEEKLY_TARGETS.newRecruits) * 100)
  return Math.round(revScore * 0.40 + ranScore * 0.20 + dmsScore * 0.10 + recruitScore * 0.30)
}

// Grade bands — driven by Settings thresholds (green/yellow/orange), red is below orange
export function healthColor(score, thresholds = null) {
  const t = thresholds || { green: 80, yellow: 60, orange: 40 }
  if (score >= t.green)  return '#4CAF72'  // Healthy — green
  if (score >= t.yellow) return '#D4A017'  // At Risk — yellow
  if (score >= t.orange) return '#E07A22'  // Orange
  return '#E05252'                         // Critical — red
}
export function healthLabel(score, thresholds = null) {
  const t = thresholds || { green: 80, yellow: 60, orange: 40 }
  if (score >= t.green)  return 'HEALTHY'
  if (score >= t.yellow) return 'AT RISK'
  if (score >= t.orange) return 'ORANGE'
  return 'CRITICAL'
}

// ── REPS ──────────────────────────────────────────────────────────────────────
export const REPS = [
  { id:1,  name:'Jake Morrison',   office:'Orem',    role:'Closer', status:'active', startDate:'Mar 15, 2025', phone:'(801) 555-0142', closes:12, revenue:51600, stc:28, prevWeekRev:8200,  prevWeekCloses:3, monthRevHistory:[8200,9100,11200,12400,10700] },
  { id:2,  name:'Connor Bell',     office:'Orem',    role:'Closer', status:'active', startDate:'Jun 2, 2025',  phone:'(801) 555-0188', closes:9,  revenue:38700, stc:24, prevWeekRev:5900,  prevWeekCloses:2, monthRevHistory:[5900,6800,8200,7100,9800] },
  { id:3,  name:'Tyler Cruz',      office:'Orem',    role:'Setter', status:'active', startDate:'Jan 10, 2026', phone:'(801) 555-0231', closes:0,  revenue:0,     stc:31, prevWeekRev:0,     prevWeekCloses:0, monthRevHistory:[0,0,0,0,0] },
  { id:4,  name:'Mia Santos',      office:'Orem',    role:'Closer', status:'active', startDate:'Aug 20, 2025', phone:'(801) 555-0319', closes:7,  revenue:29400, stc:21, prevWeekRev:4200,  prevWeekCloses:2, monthRevHistory:[4200,5100,6300,5800,7900] },
  { id:5,  name:'Hayden Park',     office:'Orem',    role:'Setter', status:'active', startDate:'Sep 1, 2025',  phone:'(801) 555-0445', closes:0,  revenue:0,     stc:19, prevWeekRev:0,     prevWeekCloses:0, monthRevHistory:[0,0,0,0,0] },
  { id:6,  name:'Marcus Webb',     office:'Phoenix', role:'Closer', status:'active', startDate:'Feb 1, 2026',  phone:'(602) 555-0193', closes:3,  revenue:9600,  stc:18, prevWeekRev:3200,  prevWeekCloses:1, monthRevHistory:[3200,2100,2800,1500,2800] },
  { id:7,  name:'Alexis Ruiz',     office:'Phoenix', role:'Closer', status:'active', startDate:'Nov 15, 2025', phone:'(602) 555-0244', closes:2,  revenue:7200,  stc:15, prevWeekRev:1800,  prevWeekCloses:1, monthRevHistory:[1800,2200,1900,2100,1400] },
  { id:8,  name:'Devon Nash',      office:'Phoenix', role:'Setter', status:'active', startDate:'Jan 20, 2026', phone:'(602) 555-0381', closes:0,  revenue:0,     stc:12, prevWeekRev:0,     prevWeekCloses:0, monthRevHistory:[0,0,0,0,0] },
  { id:9,  name:'Liam Foster',     office:'Boise',   role:'Closer', status:'active', startDate:'Apr 5, 2025',  phone:'(208) 555-0112', closes:22, revenue:92400, stc:31, prevWeekRev:15200, prevWeekCloses:4, monthRevHistory:[15200,17800,19200,21100,18900] },
  { id:10, name:'Nate Kimball',    office:'Boise',   role:'Closer', status:'active', startDate:'Jul 12, 2025', phone:'(208) 555-0178', closes:18, revenue:75600, stc:27, prevWeekRev:12400, prevWeekCloses:3, monthRevHistory:[12400,13900,15200,16800,14800] },
  { id:11, name:'Sam Okonkwo',     office:'Boise',   role:'Closer', status:'active', startDate:'May 20, 2025', phone:'(208) 555-0224', closes:15, revenue:63000, stc:25, prevWeekRev:10800, prevWeekCloses:3, monthRevHistory:[10800,11200,13400,14100,12100] },
  { id:12, name:'Brooklyn Lee',    office:'Boise',   role:'Setter', status:'active', startDate:'Aug 8, 2025',  phone:'(208) 555-0387', closes:0,  revenue:0,     stc:33, prevWeekRev:0,     prevWeekCloses:0, monthRevHistory:[0,0,0,0,0] },
  { id:13, name:'Ryan Vance',      office:'Boise',   role:'Closer', status:'active', startDate:'Oct 1, 2025',  phone:'(208) 555-0441', closes:11, revenue:46200, stc:22, prevWeekRev:8100,  prevWeekCloses:2, monthRevHistory:[8100,9400,10200,8800,11200] },
  { id:14, name:'Chase Morgan',    office:'Boise',   role:'Closer', status:'inactive',startDate:'Dec 3, 2024',  phone:'(208) 555-0512', closes:0,  revenue:0,     stc:0,  prevWeekRev:0,     prevWeekCloses:0, monthRevHistory:[0,0,0,0,0] },
  { id:15, name:'Garrett Shaw',    office:'Orem',    role:'Closer', status:'active', startDate:'Feb 14, 2026', phone:'(801) 555-0591', closes:5,  revenue:21000, stc:23, prevWeekRev:3600,  prevWeekCloses:1, monthRevHistory:[0,0,3600,6200,7800] },
  // Additional Orem reps
  { id:16, name:'Alex Thompson',   office:'Orem',    role:'Closer', status:'active', startDate:'Nov 1, 2025',  phone:'(801) 555-0612', closes:6,  revenue:25200, stc:22, prevWeekRev:4800,  prevWeekCloses:2, monthRevHistory:[3200,4100,5200,5800,6900] },
  { id:17, name:'Emily Watson',    office:'Orem',    role:'Setter', status:'active', startDate:'Jan 5, 2026',  phone:'(801) 555-0724', closes:0,  revenue:0,     stc:0,  prevWeekRev:0,     prevWeekCloses:0, monthRevHistory:[0,0,0,0,0] },
  { id:18, name:'Brad Nichols',    office:'Orem',    role:'Setter', status:'active', startDate:'Feb 1, 2026',  phone:'(801) 555-0835', closes:0,  revenue:0,     stc:0,  prevWeekRev:0,     prevWeekCloses:0, monthRevHistory:[0,0,0,0,0] },
  { id:19, name:'Sarah Chen',      office:'Orem',    role:'Setter', status:'active', startDate:'Dec 10, 2025', phone:'(801) 555-0946', closes:0,  revenue:0,     stc:0,  prevWeekRev:0,     prevWeekCloses:0, monthRevHistory:[0,0,0,0,0] },
  { id:20, name:'Kevin Mills',     office:'Orem',    role:'Setter', status:'active', startDate:'Jan 20, 2026', phone:'(801) 555-1057', closes:0,  revenue:0,     stc:0,  prevWeekRev:0,     prevWeekCloses:0, monthRevHistory:[0,0,0,0,0] },
  { id:21, name:'Zach Turner',     office:'Orem',    role:'Setter', status:'active', startDate:'Feb 3, 2026',  phone:'(801) 555-1168', closes:0,  revenue:0,     stc:0,  prevWeekRev:0,     prevWeekCloses:0, monthRevHistory:[0,0,0,0,0] },
  { id:22, name:'Ashley Scott',    office:'Orem',    role:'Setter', status:'active', startDate:'Jan 14, 2026', phone:'(801) 555-1279', closes:0,  revenue:0,     stc:0,  prevWeekRev:0,     prevWeekCloses:0, monthRevHistory:[0,0,0,0,0] },
  { id:23, name:'Marcus Jones',    office:'Orem',    role:'Setter', status:'active', startDate:'Feb 10, 2026', phone:'(801) 555-1380', closes:0,  revenue:0,     stc:0,  prevWeekRev:0,     prevWeekCloses:0, monthRevHistory:[0,0,0,0,0] },
  { id:24, name:'Cody Price',      office:'Orem',    role:'Setter', status:'active', startDate:'Dec 20, 2025', phone:'(801) 555-1491', closes:0,  revenue:0,     stc:0,  prevWeekRev:0,     prevWeekCloses:0, monthRevHistory:[0,0,0,0,0] },
  // Additional Boise reps
  { id:25, name:'Jordan Ellis',    office:'Boise',   role:'Setter', status:'active', startDate:'Nov 15, 2025', phone:'(208) 555-1502', closes:0,  revenue:0,     stc:0,  prevWeekRev:0,     prevWeekCloses:0, monthRevHistory:[0,0,0,0,0] },
  { id:26, name:'Mason Clark',     office:'Boise',   role:'Setter', status:'active', startDate:'Dec 8, 2025',  phone:'(208) 555-1613', closes:0,  revenue:0,     stc:0,  prevWeekRev:0,     prevWeekCloses:0, monthRevHistory:[0,0,0,0,0] },
  { id:27, name:'Kayla Wright',    office:'Boise',   role:'Setter', status:'active', startDate:'Jan 6, 2026',  phone:'(208) 555-1724', closes:0,  revenue:0,     stc:0,  prevWeekRev:0,     prevWeekCloses:0, monthRevHistory:[0,0,0,0,0] },
  { id:28, name:'Tanner Reed',     office:'Boise',   role:'Setter', status:'active', startDate:'Feb 2, 2026',  phone:'(208) 555-1835', closes:0,  revenue:0,     stc:0,  prevWeekRev:0,     prevWeekCloses:0, monthRevHistory:[0,0,0,0,0] },
  { id:29, name:'Brittany Cox',    office:'Boise',   role:'Setter', status:'active', startDate:'Jan 18, 2026', phone:'(208) 555-1946', closes:0,  revenue:0,     stc:0,  prevWeekRev:0,     prevWeekCloses:0, monthRevHistory:[0,0,0,0,0] },
  // Additional Phoenix reps
  { id:30, name:'Carlos Rivera',   office:'Phoenix', role:'Setter', status:'active', startDate:'Feb 5, 2026',  phone:'(602) 555-2057', closes:0,  revenue:0,     stc:0,  prevWeekRev:0,     prevWeekCloses:0, monthRevHistory:[0,0,0,0,0] },
  { id:31, name:'Stephanie Hall',  office:'Phoenix', role:'Setter', status:'active', startDate:'Jan 28, 2026', phone:'(602) 555-2168', closes:0,  revenue:0,     stc:0,  prevWeekRev:0,     prevWeekCloses:0, monthRevHistory:[0,0,0,0,0] },
]

// ── DEALS ──────────────────────────────────────────────────────────────────────
export const DEALS = [
  // Orem
  { id:1,  date:'Mar 8, 2026',  customer:'Brian & Kelli Sorensen',  closer:'Jake Morrison',  setter:'Tyler Cruz',    office:'Orem',    value:22400, status:'ordered' },
  { id:2,  date:'Mar 8, 2026',  customer:'Paul Hendricks',          closer:'Connor Bell',    setter:'Hayden Park',   office:'Orem',    value:18900, status:'measured' },
  { id:3,  date:'Mar 7, 2026',  customer:'Doug & Amy Farnsworth',   closer:'Jake Morrison',  setter:'Tyler Cruz',    office:'Orem',    value:21200, status:'ordered' },
  { id:4,  date:'Mar 6, 2026',  customer:'Shawn Olsen',             closer:'Mia Santos',     setter:'Hayden Park',   office:'Orem',    value:19800, status:'needs_measures' },
  { id:5,  date:'Mar 5, 2026',  customer:'Trent & Lisa Baird',      closer:'Garrett Shaw',   setter:'Tyler Cruz',    office:'Orem',    value:24100, status:'ordered' },
  { id:6,  date:'Mar 4, 2026',  customer:'Kent Allred',             closer:'Jake Morrison',  setter:'Hayden Park',   office:'Orem',    value:17600, status:'measured' },
  { id:7,  date:'Mar 3, 2026',  customer:'Wendy Christensen',       closer:'Connor Bell',    setter:'Tyler Cruz',    office:'Orem',    value:20500, status:'needs_measures' },
  { id:8,  date:'Mar 2, 2026',  customer:'Scott & Diane Murdock',   closer:'Mia Santos',     setter:'Hayden Park',   office:'Orem',    value:23800, status:'ordered' },
  { id:9,  date:'Mar 1, 2026',  customer:'Randy Ashworth',          closer:'Garrett Shaw',   setter:'Tyler Cruz',    office:'Orem',    value:16400, status:'cancelled' },
  { id:10, date:'Feb 28, 2026', customer:'Carol & Jim Esplin',      closer:'Jake Morrison',  setter:'Hayden Park',   office:'Orem',    value:22000, status:'ordered' },
  // Boise
  { id:11, date:'Mar 8, 2026',  customer:'Mike & Jenn Caldwell',    closer:'Liam Foster',    setter:'Brooklyn Lee',  office:'Boise',   value:25600, status:'ordered' },
  { id:12, date:'Mar 7, 2026',  customer:'Tom Harrington',          closer:'Nate Kimball',   setter:'Brooklyn Lee',  office:'Boise',   value:21400, status:'measured' },
  { id:13, date:'Mar 5, 2026',  customer:'Gary & Susan Petersen',   closer:'Ryan Vance',     setter:'Brooklyn Lee',  office:'Boise',   value:19200, status:'needs_measures' },
  { id:14, date:'Mar 3, 2026',  customer:'Rob Whitfield',           closer:'Liam Foster',    setter:'Brooklyn Lee',  office:'Boise',   value:28900, status:'ordered' },
  { id:15, date:'Mar 1, 2026',  customer:'Anne & Dale Burnett',     closer:'Sam Okonkwo',    setter:'Brooklyn Lee',  office:'Boise',   value:18700, status:'pending_cancel' },
  // Phoenix
  { id:16, date:'Mar 7, 2026',  customer:'Luis & Maria Delgado',    closer:'Marcus Webb',    setter:'Devon Nash',    office:'Phoenix', value:22600, status:'measured' },
  { id:17, date:'Mar 4, 2026',  customer:'Kevin Stanton',           closer:'Alexis Ruiz',    setter:'Devon Nash',    office:'Phoenix', value:19800, status:'ordered' },
  { id:18, date:'Mar 2, 2026',  customer:'Pam & Steve Guzman',      closer:'Marcus Webb',    setter:'Devon Nash',    office:'Phoenix', value:21700, status:'needs_measures' },
]

// ── ALERTS / ATTENTION FEED ────────────────────────────────────────────────────
export const ALERTS = [
  { id:1, level:'warn',     office:'Phoenix', text:'Phoenix set-to-close ratio dropped to 18% (was 24% last week)', time:'2h ago' },
  { id:2, level:'critical', office:'Phoenix', text:'Phoenix has only 2 interviews scheduled this week (target: 4)', time:'8h ago' },
  { id:3, level:'warn',     office:'Orem',    text:'Orem is 69% to monthly revenue goal with 21 days remaining', time:'8h ago' },
  { id:4, level:'info',     office:'Boise',   text:'Boise exceeded weekly closes benchmark — 18 vs target of 14', time:'1d ago' },
  { id:5, level:'warn',     office:'Phoenix', text:'3 Phoenix reps haven\'t dropped pins in 5+ days', time:'1d ago' },
  { id:6, level:'info',     office:'Orem',    text:'New recruit "Garrett Shaw" advanced to 2nd Mtg Scheduled', time:'2d ago' },
]

// ── AUTOMATIONS ────────────────────────────────────────────────────────────────
export const AUTOMATIONS = [
  { id:1, name:'CRM Audit (Leadflow↔Zoho)',      schedule:'8AM, 12:30PM, 5:30PM daily', lastRun:'Today 8:00 AM',     status:'success', nextRun:'Today 12:30 PM',   note:'3 records checked, 0 discrepancies' },
  { id:2, name:'Stale Deal Alert',                schedule:'Daily 9:00 AM',              lastRun:'Today 9:00 AM',     status:'success', nextRun:'Tomorrow 9:00 AM', note:'1 deal flagged — Johnson in Needs Measures 4d' },
  { id:3, name:'Cancel/Pending Cancel Poll',      schedule:'Every 30min 8AM–7PM',        lastRun:'Today 11:30 AM',    status:'warning', nextRun:'Today 12:00 PM',   note:'Webhook missed — falling back to polling' },
  { id:4, name:'Revenue Dashboard Update',        schedule:'Daily 7:00 AM',              lastRun:'Today 7:00 AM',     status:'success', nextRun:'Tomorrow 7:00 AM', note:'3 offices updated' },
  { id:5, name:'Rep Goal Tracker Update',         schedule:'Daily 7:15 AM',              lastRun:'Today 7:15 AM',     status:'success', nextRun:'Tomorrow 7:15 AM', note:'15 reps updated' },
  { id:6, name:'Daily Motivational Texts',        schedule:'Daily 7:30 AM',              lastRun:'Today 7:30 AM',     status:'success', nextRun:'Tomorrow 7:30 AM', note:'12 reps texted' },
  { id:7, name:'LeadFlow → Sheets Sync',          schedule:'Daily 6:15 AM UTC',          lastRun:'Today 6:15 AM UTC', status:'success', nextRun:'Tomorrow 6:15 AM UTC', note:'8 deals written to Mar 2026 tab' },
  { id:8, name:'Weekly Leaderboard Post',         schedule:'Fridays 4:00 PM',            lastRun:'Feb 28, 4:00 PM',   status:'success', nextRun:'Mar 6, 4:00 PM',   note:'Posted to Pronto' },
  { id:9, name:'Inactive Rep Detection',          schedule:'Saturdays 10:00 AM',         lastRun:'Mar 1, 10:00 AM',   status:'success', nextRun:'Mar 8, 10:00 AM',  note:'No alerts triggered' },
  { id:10,name:'Monday Closer Meeting Reminder',  schedule:'Sundays 6:00 PM',            lastRun:'Mar 2, 6:00 PM',    status:'success', nextRun:'Mar 9, 6:00 PM',   note:'Posted to Pronto' },
]

export const AUTO_EVENTS = [
  { time:'Today 11:30 AM', agent:'Cancel/Pending Poll',    status:'warning', msg:'Zoho webhook failed — switched to polling fallback' },
  { time:'Today 9:01 AM',  agent:'Stale Deal Alert',       status:'success', msg:'Johnson deal in Needs Measures 4 days — SMS sent to closer' },
  { time:'Today 8:00 AM',  agent:'CRM Audit',              status:'success', msg:'3 records cross-referenced — 0 discrepancies found' },
  { time:'Today 7:32 AM',  agent:'Daily Motivational Texts',status:'success',msg:'12 texts sent (5 GREEN, 7 YELLOW/RED)' },
  { time:'Today 7:15 AM',  agent:'Rep Goal Tracker',       status:'success', msg:'Sheets updated — 3 reps RED, 5 YELLOW, 7 GREEN' },
  { time:'Today 7:00 AM',  agent:'Revenue Dashboard',      status:'success', msg:'Orem $34,466 | Phoenix $9,602 | Boise $75,288' },
  { time:'Today 6:15 AM',  agent:'LeadFlow Sync',          status:'success', msg:'8 deals written to Google Sheets (Mar 2026 tab)' },
  { time:'Yesterday 5:30 PM', agent:'CRM Audit',           status:'success', msg:'3 records cross-referenced — 0 discrepancies' },
  { time:'Yesterday 12:30 PM',agent:'CRM Audit',           status:'success', msg:'3 records cross-referenced — 0 discrepancies' },
  { time:'Yesterday 9:01 AM', agent:'Stale Deal Alert',    status:'success', msg:'No stale deals found' },
]

// ── CALENDAR EVENTS ───────────────────────────────────────────────────────────
export const CALENDAR_EVENTS = [
  { id:1,  date:'2026-03-02', title:'Mindset Monday',         type:'training',   office:'All',     time:'9:00 AM', notes:'Weekly kickoff call' },
  { id:2,  date:'2026-03-03', title:'KPI Tuesday Review',     type:'training',   office:'Orem',    time:'9:30 AM', notes:'Review last week numbers' },
  { id:3,  date:'2026-03-04', title:'Closer Meeting',         type:'training',   office:'All',     time:'9:30 AM', notes:'Wed closer meeting' },
  { id:3.1,date:'2026-03-04', title:'Bootcamp',              type:'training',   office:'All',     time:'11:00 AM', notes:'New hire pipeline check-in' },
  { id:3.2,date:'2026-03-04', title:'Objection Handling Training', type:'training', office:'All', time:'12:00 PM', notes:'Focus: price objections & financing pivots', expanded:true,
    outline:[
      { step:'1', title:'Warm-Up Role Play',        detail:'Pairs rotate through 3 common openers — time yourself, 90 sec max per rep' },
      { step:'2', title:'"It\'s Too Expensive"',    detail:'The 3-step reframe: validate → contextualize → pivot to payment. Demo by Tyler Cruz.' },
      { step:'3', title:'Financing Pivot Script',   detail:'Practice the GreenSky bridge: "Most of our customers do X…" — nail the transition' },
      { step:'4', title:'Live Objection Hot Seat',  detail:'One rep on the spot, rest of the room throws curveballs. No notes.' },
      { step:'5', title:'Debrief + Takeaways',      detail:'What stuck? What breaks down in the field? Each rep names one thing they\'re taking to doors.' },
    ]
  },
  { id:4,  date:'2026-03-05', title:'Boise Interview Day',    type:'recruiting', office:'Boise',   time:'2:00 PM', notes:'6 candidates scheduled' },
  { id:5,  date:'2026-03-06', title:'Fun Friday',             type:'team_event', office:'All',     time:'5:00 PM', notes:'Team dinner — Orem office' },
  { id:6,  date:'2026-03-08', title:'Goal Check-In — Orem',  type:'deadline',   office:'Orem',    time:'10:00 AM',notes:'Monthly goal review' },
  { id:7,  date:'2026-03-09', title:'Mindset Monday',         type:'training',   office:'All',     time:'9:00 AM', notes:'Weekly kickoff call' },
  { id:8,  date:'2026-03-10', title:'Phoenix Rep Training',   type:'training',   office:'Phoenix', time:'11:00 AM',notes:'Product knowledge refresh' },
  { id:9,  date:'2026-03-11', title:'Closer Meeting',         type:'training',   office:'All',     time:'9:30 AM', notes:'Wed closer meeting' },
  { id:10, date:'2026-03-12', title:'Orem Interview Day',     type:'recruiting', office:'Orem',    time:'1:00 PM', notes:'4 candidates — Garrett, Brody + 2 new' },
  { id:11, date:'2026-03-14', title:'Commission Comparison Training',type:'training',office:'All', time:'10:00 AM',notes:'New hire pitch training' },
  { id:12, date:'2026-03-15', title:'Monthly Check-In — All',type:'deadline',   office:'All',     time:'9:00 AM', notes:'All-office revenue review' },
  { id:13, date:'2026-03-16', title:'Mindset Monday',         type:'training',   office:'All',     time:'9:00 AM', notes:'Weekly kickoff call' },
  { id:14, date:'2026-03-17', title:'Closer Meeting',         type:'training',   office:'All',     time:'9:30 AM', notes:'Wed closer meeting' },
  { id:15, date:'2026-03-19', title:'Topgolf Recruiting Event',type:'recruiting',office:'Orem',   time:'6:00 PM', notes:'Topgolf Invite List — 12 prospects' },
  { id:16, date:'2026-03-20', title:'End of Week Report Due', type:'deadline',   office:'All',     time:'5:00 PM', notes:'Andrew to review' },
  { id:17, date:'2026-03-23', title:'Mindset Monday',         type:'training',   office:'All',     time:'9:00 AM', notes:'Weekly kickoff call' },
  { id:18, date:'2026-03-24', title:'Closer Meeting',         type:'training',   office:'All',     time:'9:30 AM', notes:'Wed closer meeting' },
  { id:19, date:'2026-03-28', title:'Q1 Review — All Offices',type:'deadline',  office:'All',     time:'9:00 AM', notes:'Q1 wrap-up and Q2 planning' },
  { id:20, date:'2026-03-30', title:'Mindset Monday',         type:'training',   office:'All',     time:'9:00 AM', notes:'Final March kickoff' },
  { id:21, date:'2026-03-31', title:'March Goal Deadline',    type:'deadline',   office:'All',     time:'11:59 PM',notes:'Final day of March' },
]

export const EVENT_COLORS = {
  training:   '#4A7FA5',
  recruiting: '#9B72CF',
  deadline:   '#E07A22',
  team_event: '#4CAF72',
}

// ── PRESENTATIONS DATA ────────────────────────────────────────────────────────
export const COMMISSION_DATA = {
  solarBase: 350,
  solarAvgDeal: 14000,
  windowsBase: 0,
  windowsAvgDeal: 4200,
  windowsOverride: 0.10,
}

// ── HEATMAP DATA (Orem area Utah) ─────────────────────────────────────────────
export const HEATMAP_PINS = [
  // Orem/Provo area
  { id:1,  lat:40.297, lng:-111.694, rep:'Jake Morrison',  status:'closed',  value:6400,  office:'Orem' },
  { id:2,  lat:40.298, lng:-111.693, rep:'Connor Bell',    status:'closed',  value:5200,  office:'Orem' },
  { id:3,  lat:40.312, lng:-111.689, rep:'Mia Santos',     status:'closed',  value:4200,  office:'Orem' },
  { id:4,  lat:40.289, lng:-111.701, rep:'Jake Morrison',  status:'set',     value:0,     office:'Orem' },
  { id:5,  lat:40.301, lng:-111.688, rep:'Tyler Cruz',     status:'set',     value:0,     office:'Orem' },
  { id:6,  lat:40.315, lng:-111.695, rep:'Hayden Park',    status:'set',     value:0,     office:'Orem' },
  { id:7,  lat:40.277, lng:-111.712, rep:'Connor Bell',    status:'set',     value:0,     office:'Orem' },
  { id:8,  lat:40.307, lng:-111.701, rep:'Garrett Shaw',   status:'closed',  value:4800,  office:'Orem' },
  // Boise area
  { id:9,  lat:43.615, lng:-116.202, rep:'Liam Foster',    status:'closed',  value:7800,  office:'Boise' },
  { id:10, lat:43.621, lng:-116.198, rep:'Nate Kimball',   status:'closed',  value:6200,  office:'Boise' },
  { id:11, lat:43.608, lng:-116.211, rep:'Sam Okonkwo',    status:'closed',  value:5600,  office:'Boise' },
  { id:12, lat:43.629, lng:-116.195, rep:'Ryan Vance',     status:'closed',  value:4900,  office:'Boise' },
  { id:13, lat:43.601, lng:-116.219, rep:'Liam Foster',    status:'set',     value:0,     office:'Boise' },
  { id:14, lat:43.617, lng:-116.208, rep:'Brooklyn Lee',   status:'set',     value:0,     office:'Boise' },
  // Phoenix area
  { id:15, lat:33.449, lng:-112.077, rep:'Marcus Webb',    status:'closed',  value:3200,  office:'Phoenix' },
  { id:16, lat:33.458, lng:-112.071, rep:'Alexis Ruiz',    status:'closed',  value:3800,  office:'Phoenix' },
  { id:17, lat:33.441, lng:-112.084, rep:'Devon Nash',     status:'set',     value:0,     office:'Phoenix' },
  { id:18, lat:33.466, lng:-112.068, rep:'Marcus Webb',    status:'set',     value:0,     office:'Phoenix' },
]

// ── INCOMING REPS (Bootcamp / Onboarding) ────────────────────────────────────
export const INCOMING_REPS = [
  { id:1, name:'Brody Hansen',   office:'Orem',    startDate:'Mar 17, 2026', source:'Walk-In',     pitchPassedOff:true,  onboardingComplete:false },
  { id:2, name:'Kyle Merritt',   office:'Orem',    startDate:'Mar 17, 2026', source:'Referral',    pitchPassedOff:false, onboardingComplete:false },
  { id:3, name:'Dalton Price',   office:'Boise',   startDate:'Mar 10, 2026', source:'Instagram',   pitchPassedOff:true,  onboardingComplete:true  },
  { id:4, name:'Paige Wright',   office:'Phoenix', startDate:'Mar 12, 2026', source:'Indeed',      pitchPassedOff:false, onboardingComplete:false },
  { id:5, name:'Elijah Torres',  office:'Boise',   startDate:'Mar 14, 2026', source:'Referral',    pitchPassedOff:true,  onboardingComplete:false },
  { id:6, name:'Avery Stone',    office:'Orem',    startDate:'Mar 19, 2026', source:'Walk-In',     pitchPassedOff:false, onboardingComplete:false },
  { id:7, name:'Carter James',   office:'Boise',   startDate:'Mar 17, 2026', source:'Cold Reach',  pitchPassedOff:true,  onboardingComplete:true  },
]

// ── SETTER LEADERBOARD (current week) ─────────────────────────────────────────
export const SETTER_LB = [
  // 🟢 Green Floor: run >= 3 AND dms >= 150
  { rank:1,  name:'Brooklyn Lee',  office:'Boise',   dms:248, set:12, run:5,  close:4, rev:16800 },
  { rank:2,  name:'Liam Foster',   office:'Boise',   dms:212, set:11, run:4,  close:3, rev:12600 },
  { rank:3,  name:'Tyler Cruz',    office:'Orem',    dms:221, set:10, run:4,  close:3, rev:12600 },
  // 🟡 Yellow: run >= 3 but dms < 150, OR dms >= 200 but run < 3
  { rank:4,  name:'Hayden Park',   office:'Orem',    dms:138, set:9,  run:4,  close:2, rev:8400  },
  { rank:5,  name:'Jake Morrison', office:'Orem',    dms:141, set:8,  run:3,  close:2, rev:8400  },
  { rank:6,  name:'Nate Kimball',  office:'Boise',   dms:207, set:7,  run:2,  close:2, rev:8400  },
  // 🔴 Red: run < 3 AND dms < 200
  { rank:7,  name:'Sam Okonkwo',   office:'Orem',    dms:122, set:5,  run:2,  close:1, rev:4200  },
  { rank:8,  name:'Connor Bell',   office:'Orem',    dms:98,  set:4,  run:1,  close:1, rev:4200  },
  { rank:9,  name:'Devon Nash',    office:'Phoenix', dms:109, set:3,  run:2,  close:0, rev:0     },
  { rank:10, name:'Marcus Webb',   office:'Phoenix', dms:87,  set:2,  run:1,  close:0, rev:0     },
]

// ── SMART INSIGHTS ─────────────────────────────────────────────────────────────
export const INSIGHTS = [
  {
    id:1, type:'above_avg', rep:'Liam Foster', office:'Boise', icon:'🔥',
    headline:'Liam Foster is on fire — 142% of rep revenue target',
    detail:'$22,400 MTD vs $15,750 office avg. Set a weekly record: $15,200 last week.',
    drafts:[
      "Liam! You're absolutely crushing it — $22,400 MTD and a new weekly record. That's the standard. Keep going, we're watching 🔥",
      "Yo Liam — 142% to target with the month not over? You're in a different league. Push through strong.",
      "Liam, this is what a top producer looks like. $15,200 in a single week is elite. Close out March the same way you started.",
    ],
  },
  {
    id:2, type:'pr', rep:'Brooklyn Lee', office:'Boise', icon:'🏆',
    headline:'Brooklyn Lee set a new DM personal record — 248 this week',
    detail:'Previous best was 211. Top of the leaderboard and trending up for 3 straight weeks.',
    drafts:[
      "Brooklyn!! 248 doors this week — a new personal record! 3 weeks climbing the board. This is YOUR moment. Don't stop now.",
      "Brooklyn, 248 DMs?! That's not just a PR — that's top of the entire company. The work you're putting in is insane 🙌",
      "Hey Brooklyn — 248 DMs, 3 weeks trending up. You're building something real. I'm proud of the work ethic you're showing.",
    ],
  },
  {
    id:3, type:'below_floor', rep:'Devon Nash', office:'Phoenix', icon:'⚠️',
    headline:'Devon Nash at 156 DMs — below the 175 floor',
    detail:'Down from 189 last week. Phoenix is already at risk. This needs attention today.',
    drafts:[
      "Devon, I need to talk to you today. 156 DMs when we need 175+. I know you can do more — what's getting in the way? Let's fix it.",
      "Hey Devon — numbers dipped below floor at 156. Phoenix needs you right now. What do you need to get back on track?",
      "Devon, I'm not going to sugarcoat it — 156 DMs isn't where we need you. Let's talk and get you back on track.",
    ],
  },
  {
    id:4, type:'above_avg', rep:'Jake Morrison', office:'Orem', icon:'⭐',
    headline:'Jake Morrison leading Orem — $51,600 MTD revenue',
    detail:'Top closer in the office at 142% of rep target. Consistent 3+ closes every week.',
    drafts:[
      "Jake — you're carrying Orem right now and the whole team sees it. $51,600 MTD. What does a $60k month look like? I think you can get there.",
      "Jake, 142% to target with the month not over? You're in a different league. Stay hungry, let's finish March strong 🔥",
      "Hey Jake — I just looked at the numbers. Top closer in Orem and it's not close. Keep that energy all the way to the end.",
    ],
  },
]

// ── SETTINGS DEFAULTS ──────────────────────────────────────────────────────────
export const DEFAULT_SETTINGS = {
  targets: { ...TARGETS },
  thresholds: { green: 80, yellow: 60, orange: 40 },
  sync: { revenue: 15, recruiting: 30, roster: 60, openclaw: 5 },
  overrides: { Orem: 6, Phoenix: 1, Boise: 1 },
}

// Read targets from localStorage if saved, else fall back to defaults
export function getTargets() {
  try {
    const raw = localStorage.getItem('revival_cc_targets')
    return raw ? JSON.parse(raw) : TARGETS
  } catch { return TARGETS }
}
