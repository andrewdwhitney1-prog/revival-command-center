// ── SUPABASE LIVE DATA ────────────────────────────────────────────────────────
// Fetches real-time office stats from Supabase (Revival Command Center project)
// Uses the anon key + PostgREST RPC — safe for frontend use

import { useState, useEffect, useCallback } from 'react'

const SUPABASE_URL = 'https://kynxelnyenwydkcxqwsm.supabase.co'
const SUPABASE_ANON_KEY =
  'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Imt5bnhlbG55ZW53eWRrY3hxd3NtIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzI3NzY0MjUsImV4cCI6MjA4ODM1MjQyNX0.pMppUX2B0GKbkWkLkjFdFWcrTE3VWznAP-CA1ZRgiqk'

// ── Raw fetch ─────────────────────────────────────────────────────────────────
export async function fetchLiveOfficeStats() {
  const res = await fetch(`${SUPABASE_URL}/rest/v1/rpc/get_office_stats`, {
    method: 'POST',
    headers: {
      apikey: SUPABASE_ANON_KEY,
      Authorization: `Bearer ${SUPABASE_ANON_KEY}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({}),
  })
  if (!res.ok) throw new Error(`Supabase RPC failed: ${res.status}`)
  const rows = await res.json()

  const result = {}
  let latestSync = null

  for (const row of rows) {
    const activeSetters  = Math.max(Number(row.active_setters) || 1, 1)
    const weeklyRevenue  = Number(row.weekly_revenue)  || 0
    const weeklyRan      = Number(row.weekly_ran)      || 0
    const monthlyRevenue = Number(row.monthly_revenue) || 0

    // 3-week weighted rolling averages (computed by SQL function)
    const ranPerRepWk = Number(row.ran_per_rep_wk) || 0
    const revPerRepWk = Number(row.rev_per_rep_wk) || 0
    const dmsPerRepWk = Number(row.dms_per_rep_wk) || 0

    // Colors based on rolling averages
    const apptsColor = ranPerRepWk >= 3 ? 'green' : ranPerRepWk >= 1.5 ? 'yellow' : 'red'
    const revColor2  = revPerRepWk >= 16000 ? 'green' : revPerRepWk >= 12000 ? 'yellow' : 'red'
    const dmsColor   = dmsPerRepWk >= 175 ? 'green' : dmsPerRepWk >= 125 ? 'yellow' : dmsPerRepWk > 0 ? 'red' : 'yellow'

    result[row.office] = {
      // Revenue
      monthlyRevenue,
      weeklyRevenue,
      weeklyRev:     weeklyRevenue, // alias used by calcHealthScore
      weeklyCloses:  Number(row.weekly_closes)  || 0,
      monthlyCloses: Number(row.monthly_closes) || 0,

      // People (proxy via appointments)
      activeSetters,
      activeClosers: Number(row.active_closers) || 0,

      // Activity
      weeklyRan,
      trailingRanAppts:     ranPerRepWk,  // rolling avg — what HealthCard displays as RAN/WK
      trailingDmsPerSetter: dmsPerRepWk,  // rolling avg — 0 until SR user sync runs
      weeklyDMs:            dmsPerRepWk,

      // Computed (3-week weighted rolling)
      revPerRepWk,
      ranPerRepWk,
      avgDeal: monthlyRevenue / Math.max(Number(row.monthly_closes) || 1, 1),

      // Colors
      apptsColor,
      revColor2,
      dmsColor,

      // Meta
      lastSyncedAt: row.last_synced_at,
    }

    if (row.last_synced_at) {
      if (!latestSync || row.last_synced_at > latestSync) latestSync = row.last_synced_at
    }
  }

  return { offices: result, lastSyncedAt: latestSync }
}

// ── Deal Log — live closed deals from cc_leadflow_appointments ───────────────
// Fetches deals with contract_amount > 0 from last 60 days, joins email → name via cc_sr_users
export async function fetchLiveDeals(daysBack = 60) {
  const since = new Date(Date.now() - daysBack * 86400000).toISOString().slice(0, 10)
  const headers = {
    apikey: SUPABASE_ANON_KEY,
    Authorization: `Bearer ${SUPABASE_ANON_KEY}`,
  }

  const [dealsRes, usersRes] = await Promise.all([
    fetch(
      `${SUPABASE_URL}/rest/v1/cc_leadflow_appointments?select=id,first_name,last_name,office,contract_amount,is_cancelled,set_date,setter_email,closer_email&contract_amount=gt.0&set_date=gte.${since}&order=set_date.desc&limit=200`,
      { headers }
    ),
    fetch(`${SUPABASE_URL}/rest/v1/cc_sr_users?select=email,user_name`, { headers }),
  ])

  if (!dealsRes.ok) throw new Error(`Deals fetch failed: ${dealsRes.status}`)
  if (!usersRes.ok) throw new Error(`Users fetch failed: ${usersRes.status}`)

  const deals = await dealsRes.json()
  const users = await usersRes.json()

  // Build email → name map
  const emailToName = {}
  for (const u of users) if (u.email) emailToName[u.email.toLowerCase()] = u.user_name

  const nameOf = email => {
    if (!email) return '—'
    const n = emailToName[email.toLowerCase()]
    if (n) return n
    // Fallback: capitalise the local part before the @
    const local = email.split('@')[0]
    return local.charAt(0).toUpperCase() + local.slice(1)
  }

  const fmtDate = iso => {
    const d = new Date(iso)
    return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })
  }

  return deals.map(d => ({
    id:       d.id,
    date:     fmtDate(d.set_date),
    customer: `${d.first_name || ''} ${d.last_name || ''}`.trim() || '—',
    closer:   nameOf(d.closer_email),
    setter:   nameOf(d.setter_email),
    office:   d.office || '—',
    value:    d.contract_amount || 0,
    status:   d.is_cancelled ? 'cancelled' : 'ordered',
  }))
}

// ── Recruiting Pipeline — from Recruiting Supabase (ofykujtcvwdcjqfcaaoi) ─────
// Uses RECRUITING_URL + RECRUITING_ANON_KEY defined below in the file

// Stage ordering + display labels for the pipeline funnel
const STAGE_ORDER = [
  { key:'lead',        label:'Lead' },
  { key:'contacted',   label:'Contacted' },
  { key:'followup',    label:'Follow-Up' },
  { key:'mtg1_sched',  label:'1st Mtg Sched' },
  { key:'mtg1_done',   label:'1st Mtg Done' },
  { key:'mtg2_sched',  label:'2nd Mtg Sched' },
  { key:'mtg2_done',   label:'2nd Mtg Done' },
  { key:'start_date',  label:'Start Date' },
  { key:'bootcamp_in', label:'Bootcamp' },
  { key:'active',      label:'Active' },
]

export async function fetchRecruitingPipeline() {
  // RECRUITING_URL and RECRUITING_ANON_KEY are declared later in this file (used here hoisted)
  const _url = 'https://ofykujtcvwdcjqfcaaoi.supabase.co'
  const _key = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Im9meWt1anRjdndkY2pxZmNhYW9pIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzI3NzAxNDIsImV4cCI6MjA4ODM0NjE0Mn0.KWrEG0qqGlhL5NqvNZn6A24PAF9EgtBjznSzUoacmBA'
  const res = await fetch(
    `${_url}/rest/v1/candidates?select=stage,source,location&limit=2000`,
    { headers: { apikey: _key, Authorization: `Bearer ${_key}` } }
  )
  if (!res.ok) throw new Error('Recruiting fetch failed')
  const rows = await res.json()

  // Active candidates only (exclude 'lost')
  const active = rows.filter(r => r.stage && r.stage !== 'lost')

  // Stage counts for funnel
  const stageCounts = {}
  for (const r of active) stageCounts[r.stage] = (stageCounts[r.stage] || 0) + 1

  const pipeline = STAGE_ORDER.map(s => ({
    key: s.key,
    stage: s.label,
    count: stageCounts[s.key] || 0,
  })).filter(s => s.count > 0)

  // Source breakdown
  const srcCounts = {}
  for (const r of active) {
    const src = r.source || 'Other'
    srcCounts[src] = (srcCounts[src] || 0) + 1
  }
  const total = Object.values(srcCounts).reduce((a, b) => a + b, 0) || 1
  const sourceBreakdown = Object.entries(srcCounts)
    .sort((a, b) => b[1] - a[1])
    .map(([name, cnt]) => ({ name, pct: Math.round(cnt / total * 100), count: cnt }))

  return { pipeline, sourceBreakdown, total: active.length }
}

// ── Top Closers MTD — from cc_leadflow_appointments + cc_sr_users ─────────────
// Returns top closers sorted by MTD revenue, with name resolved from cc_sr_users
export async function fetchTopClosersMTD(limit = 12) {
  const now = new Date()
  const monthStart = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-01`
  const headers = { apikey: SUPABASE_ANON_KEY, Authorization: `Bearer ${SUPABASE_ANON_KEY}` }

  const [apptRes, usersRes] = await Promise.all([
    fetch(
      `${SUPABASE_URL}/rest/v1/cc_leadflow_appointments?select=closer_email,office,contract_amount&contract_amount=gt.0&is_cancelled=eq.false&set_date=gte.${monthStart}&limit=2000`,
      { headers }
    ),
    fetch(`${SUPABASE_URL}/rest/v1/cc_sr_users?select=email,user_name,office`, { headers }),
  ])
  if (!apptRes.ok || !usersRes.ok) throw new Error('Closer fetch failed')

  const appts = await apptRes.json()
  const users = await usersRes.json()

  // email → { name, office }
  const emailMap = {}
  for (const u of users) if (u.email) emailMap[u.email.toLowerCase()] = { name: u.user_name, office: u.office }

  // Aggregate by closer email
  const byCloser = {}
  for (const a of appts) {
    const key = (a.closer_email || '').toLowerCase()
    if (!key) continue
    const info = emailMap[key] || { name: key.split('@')[0], office: a.office }
    if (!byCloser[key]) byCloser[key] = { name: info.name, office: a.office || info.office, closes: 0, revenue: 0 }
    byCloser[key].closes++
    byCloser[key].revenue += a.contract_amount || 0
  }

  return Object.values(byCloser)
    .sort((a, b) => b.revenue - a.revenue)
    .slice(0, limit)
}

// ── MTD Funnel — aggregate sets/ran/closes/rev from cc_leadflow_appointments ──
export async function fetchMTDFunnel() {
  const now = new Date()
  const monthStart = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-01`
  const headers = { apikey: SUPABASE_ANON_KEY, Authorization: `Bearer ${SUPABASE_ANON_KEY}` }

  const res = await fetch(
    `${SUPABASE_URL}/rest/v1/cc_leadflow_appointments?select=office,contract_amount,is_cancelled,closer_email&set_date=gte.${monthStart}&limit=2000`,
    { headers }
  )
  if (!res.ok) throw new Error('MTD funnel fetch failed')
  const rows = await res.json()

  const total = rows.length
  const cancelled = rows.filter(r => r.is_cancelled).length
  const active = rows.filter(r => !r.is_cancelled)
  const ran = active.filter(r => r.contract_amount !== null).length
  const closed = active.filter(r => (r.contract_amount || 0) > 0).length
  const rev = active.reduce((s, r) => s + (r.contract_amount > 0 ? r.contract_amount : 0), 0)

  // By office
  const byOffice = {}
  for (const r of rows) {
    const o = r.office || 'Unknown'
    if (!byOffice[o]) byOffice[o] = { sets: 0, cancelled: 0, ran: 0, closed: 0, rev: 0 }
    byOffice[o].sets++
    if (r.is_cancelled) { byOffice[o].cancelled++; continue }
    if (r.contract_amount !== null) byOffice[o].ran++
    if ((r.contract_amount || 0) > 0) { byOffice[o].closed++; byOffice[o].rev += r.contract_amount }
  }

  return { total, cancelled, ran, closed, rev, byOffice, monthLabel: now.toLocaleDateString('en-US', { month: 'long', year: 'numeric' }) }
}

// ── Daily Runs & Closes — last N days from cc_leadflow_appointments ─────────
// Returns [{ date, label, scheduled, ran, closed, rev }] ordered by date asc
// Uses Management API SQL for aggregation (amplify_activities is stale)
export async function fetchDailyRunsAndCloses(days = 21) {
  const res = await fetch(CC_MGMT_URL, {
    method: 'POST',
    headers: { Authorization: `Bearer ${CC_MGMT_KEY}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ query: `
      SELECT set_date::date AS day,
        COUNT(*) FILTER (WHERE NOT is_cancelled) AS scheduled,
        COUNT(*) FILTER (WHERE outcome IS NOT NULL AND NOT is_cancelled) AS ran,
        COUNT(*) FILTER (WHERE contract_amount > 0 AND NOT is_cancelled) AS closed,
        COALESCE(SUM(contract_amount) FILTER (WHERE contract_amount > 0 AND NOT is_cancelled), 0)::int AS rev
      FROM cc_leadflow_appointments
      WHERE set_date >= CURRENT_DATE - ${days} AND set_date <= CURRENT_DATE
      GROUP BY 1 ORDER BY 1
    ` }),
  })
  if (!res.ok) throw new Error(`daily runs fetch failed: ${res.status}`)
  const rows = await res.json()
  return rows.map(r => ({
    date: r.day,
    label: new Date(r.day + 'T12:00:00').toLocaleDateString('en-US', { month: 'short', day: 'numeric' }),
    scheduled: Number(r.scheduled) || 0,
    ran:       Number(r.ran)       || 0,
    closed:    Number(r.closed)    || 0,
    rev:       Number(r.rev)       || 0,
  }))
}

// ── Daily DM Activity — last N days from amplify_activities ──────────────────
// Returns [{ date, dms, reps }] ordered by date asc
export async function fetchDailyDMActivity(days = 14) {
  const since = new Date(Date.now() - days * 86400000).toISOString().slice(0, 10)
  const headers = { apikey: SUPABASE_ANON_KEY, Authorization: `Bearer ${SUPABASE_ANON_KEY}` }
  const res = await fetch(
    `${SUPABASE_URL}/rest/v1/amplify_activities?select=activity_date,user_id,quantity&activity_date=gte.${since}&order=activity_date.asc&limit=5000`,
    { headers }
  )
  if (!res.ok) throw new Error(`DM activity fetch failed: ${res.status}`)
  const rows = await res.json()
  // Aggregate by date — sum quantity (each activity may represent >1 DM)
  const byDate = {}
  for (const r of rows) {
    const d = r.activity_date
    if (!d) continue
    if (!byDate[d]) byDate[d] = { dms: 0, repSet: new Set() }
    byDate[d].dms += r.quantity || 1
    byDate[d].repSet.add(r.user_id)
  }
  return Object.entries(byDate)
    .sort((a, b) => a[0].localeCompare(b[0]))
    .map(([date, v]) => ({
      date,
      label: new Date(date + 'T12:00:00').toLocaleDateString('en-US', { month: 'short', day: 'numeric' }),
      dms: v.dms,
      reps: v.repSet.size,
    }))
}

// ── Zoho 12-month Revenue Trend ───────────────────────────────────────────────
// Returns last 12 calendar months of closed deal revenue from cc_zoho_deals
export async function fetchZohoTrend(months = 12) {
  // Uses cc_leadflow_appointments as authoritative revenue source
  // (cc_zoho_deals only has ~1500 records and is massively incomplete)
  const since = new Date()
  since.setMonth(since.getMonth() - months + 1)
  since.setDate(1)
  const sinceStr = since.toISOString().slice(0, 10)
  const headers = { apikey: SUPABASE_ANON_KEY, Authorization: `Bearer ${SUPABASE_ANON_KEY}` }
  // Fetch all non-cancelled appointments with revenue in the window
  // PostgREST limit=5000 covers ~12 months easily (avg ~200 closes/mo)
  const res = await fetch(
    `${SUPABASE_URL}/rest/v1/cc_leadflow_appointments?select=set_date,contract_amount&contract_amount=gt.0&is_cancelled=eq.false&set_date=gte.${sinceStr}&order=set_date.asc&limit=5000`,
    { headers }
  )
  if (!res.ok) throw new Error(`Revenue trend fetch failed: ${res.status}`)
  const rows = await res.json()
  // Aggregate by month
  const byMonth = {}
  for (const r of rows) {
    if (!r.set_date) continue
    const mo = r.set_date.slice(0, 7) // 'YYYY-MM'
    byMonth[mo] = (byMonth[mo] || 0) + (r.contract_amount || 0)
  }
  // Build ordered array with display label
  return Object.entries(byMonth)
    .sort((a, b) => a[0].localeCompare(b[0]))
    .map(([mo, rev]) => {
      const [y, m] = mo.split('-')
      const label = new Date(+y, +m - 1, 1).toLocaleDateString('en-US', { month: 'short', year: '2-digit' })
      return { month: mo, label, rev: Math.round(rev) }
    })
}

// ── Active Pipeline — unrun appointments from cc_leadflow_appointments ────────
// Counts non-cancelled appointments with no outcome set, grouped by office (last 30 days)
export async function fetchActivePipeline(daysBack = 30) {
  const since = new Date(Date.now() - daysBack * 86400000).toISOString().slice(0, 10)
  const headers = { apikey: SUPABASE_ANON_KEY, Authorization: `Bearer ${SUPABASE_ANON_KEY}` }
  const res = await fetch(
    `${SUPABASE_URL}/rest/v1/cc_leadflow_appointments?select=office&is_cancelled=eq.false&outcome=is.null&set_date=gte.${since}&limit=2000`,
    { headers }
  )
  if (!res.ok) throw new Error(`Pipeline fetch failed: ${res.status}`)
  const rows = await res.json()
  // Group by canonical office (Orem, Boise, Phoenix — merge retail into parent)
  const counts = {}
  for (const r of rows) {
    const raw = r.office || ''
    const office = raw.includes('Orem') ? 'Orem' : raw.includes('Boise') ? 'Boise' : raw.includes('Phoenix') ? 'Phoenix' : raw
    counts[office] = (counts[office] || 0) + 1
  }
  return counts  // e.g. { Orem: 180, Boise: 52, Phoenix: 23, Denver: 78, Kaysville: 159 }
}

// ── Recruiting CRM ───────────────────────────────────────────────────────────
const RECRUITING_URL = 'https://ofykujtcvwdcjqfcaaoi.supabase.co'
const RECRUITING_ANON_KEY =
  'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Im9meWt1anRjdndkY2pxZmNhYW9pIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzI3NzAxNDIsImV4cCI6MjA4ODM0NjE0Mn0.KWrEG0qqGlhL5NqvNZn6A24PAF9EgtBjznSzUoacmBA'

export async function fetchRecruitingStats() {
  const res = await fetch(`${RECRUITING_URL}/rest/v1/rpc/get_recruiting_stats`, {
    method: 'POST',
    headers: {
      apikey: RECRUITING_ANON_KEY,
      Authorization: `Bearer ${RECRUITING_ANON_KEY}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({}),
  })
  if (!res.ok) throw new Error(`Recruiting RPC failed: ${res.status}`)
  const rows = await res.json()

  const result = {}
  for (const row of rows) {
    const bootcamp = Number(row.in_bootcamp) || 0
    const startDate = Number(row.start_date) || 0
    result[row.office] = {
      repsBootcamp:    bootcamp,
      repsStartDate:   startDate,
      bootcampColor:   bootcamp >= 3 ? 'green' : bootcamp >= 1 ? 'yellow' : 'red',
      startDateColor:  startDate >= 2 ? 'green' : startDate >= 1 ? 'yellow' : 'red',
    }
  }
  return result
}

export function useRecruitingStats() {
  const [data, setData]       = useState(null)
  const [loading, setLoading] = useState(true)

  const refresh = useCallback(async () => {
    setLoading(true)
    try {
      const result = await fetchRecruitingStats()
      setData(result)
    } catch (e) {
      console.error('Recruiting stats fetch failed:', e)
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => { refresh() }, [refresh])

  return { data, loading, refresh }
}

// ── React hook ────────────────────────────────────────────────────────────────
export function useLiveOfficeStats() {
  const [data, setData]       = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError]     = useState(null)
  const [lastSync, setLastSync] = useState(null)

  const refresh = useCallback(async () => {
    setLoading(true)
    try {
      const result = await fetchLiveOfficeStats()
      setData(result.offices)
      setLastSync(result.lastSyncedAt)
      setError(null)
    } catch (e) {
      console.error('Live office stats fetch failed:', e)
      setError(e.message)
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => { refresh() }, [refresh])

  return { data, loading, error, lastSync, refresh }
}

// ── CURRENT WEEK / HISTORY JSON (Supabase Storage) ──────────────────────────
const STORAGE_BASE = 'https://ofykujtcvwdcjqfcaaoi.supabase.co/storage/v1/object/public/dataday'

export async function fetchCurrentWeek() {
  const res = await fetch(`${STORAGE_BASE}/current.json?_=${Date.now()}`)
  if (!res.ok) throw new Error('Failed to fetch current.json')
  return res.json()
}

export async function fetchHistory() {
  const res = await fetch(`${STORAGE_BASE}/history.json?_=${Date.now()}`)
  if (!res.ok) throw new Error('Failed to fetch history.json')
  return res.json()
}

// ── LIVE SMART INSIGHTS ──────────────────────────────────────────────────────
// Generates insights from current.json + history.json — top performers, biggest jumps, below floor
export async function generateLiveInsights() {
  const [current, historyData] = await Promise.all([fetchCurrentWeek(), fetchHistory()])
  const rows = current.rows || []
  if (rows.length === 0) return []

  // Build last-week lookup from history
  const weeks = historyData.weeks || historyData || []
  const lastWeek = weeks.length > 0 ? weeks[weeks.length - 1] : null
  const lastWeekByRep = {}
  if (lastWeek?.rows) {
    for (const r of lastWeek.rows) lastWeekByRep[r.rep] = r
  }

  const insights = []
  let id = 1

  // Compute office averages for revenue
  const officeRevs = {}
  for (const r of rows) {
    if (!r.office || r.rev <= 0) continue
    if (!officeRevs[r.office]) officeRevs[r.office] = { sum: 0, count: 0 }
    officeRevs[r.office].sum += r.rev
    officeRevs[r.office].count++
  }

  // 1. Top performers — reps with rev > 150% of office avg
  for (const r of rows.filter(x => x.rev > 0).sort((a, b) => b.rev - a.rev).slice(0, 3)) {
    const avg = officeRevs[r.office] ? officeRevs[r.office].sum / officeRevs[r.office].count : 0
    const pctOfAvg = avg > 0 ? Math.round((r.rev / avg) * 100) : 0
    if (pctOfAvg < 120) continue
    const revK = `$${(r.rev / 1000).toFixed(1)}K`
    const avgK = `$${(avg / 1000).toFixed(1)}K`
    insights.push({
      id: id++, type: 'above_avg', rep: r.rep, office: r.office, icon: '🔥',
      headline: `${r.rep} leading ${r.office} — ${revK} this week`,
      detail: `${pctOfAvg}% of office avg (${avgK}). ${r.closed || 0} closes, ${r.sets || 0} sets.`,
      drafts: [
        `${r.rep.split(' ')[0]}! ${revK} this week — that's ${pctOfAvg}% of the office average. You're setting the pace. Keep going 🔥`,
        `${r.rep.split(' ')[0]}, the numbers don't lie — ${revK} and ${r.closed || 0} closes. Top of ${r.office}. Finish the week strong.`,
        `Hey ${r.rep.split(' ')[0]} — ${pctOfAvg}% to avg? That's elite. Keep that energy all the way through.`,
      ],
    })
  }

  // 2. Biggest week-over-week revenue jumps
  for (const r of rows) {
    const prev = lastWeekByRep[r.rep]
    if (!prev || prev.rev <= 0 || r.rev <= 0) continue
    const delta = r.rev - prev.rev
    const pctJump = Math.round((delta / prev.rev) * 100)
    if (pctJump < 50 || delta < 5000) continue
    const revK = `$${(r.rev / 1000).toFixed(1)}K`
    const prevK = `$${(prev.rev / 1000).toFixed(1)}K`
    insights.push({
      id: id++, type: 'pr', rep: r.rep, office: r.office, icon: '🏆',
      headline: `${r.rep} up ${pctJump}% week-over-week — ${revK}`,
      detail: `Was ${prevK} last week, now ${revK}. Momentum building in ${r.office}.`,
      drafts: [
        `${r.rep.split(' ')[0]}!! ${revK} this week vs ${prevK} last week — that's a ${pctJump}% jump. You're on a different level right now 🙌`,
        `${r.rep.split(' ')[0]}, the growth is real — from ${prevK} to ${revK} in one week. That trajectory is what we want to see.`,
        `Hey ${r.rep.split(' ')[0]} — ${pctJump}% revenue jump week over week. The work is paying off. Don't slow down.`,
      ],
    })
  }

  // 3. Below floor — had sets last week but zero this week (if DMs not available)
  for (const r of rows) {
    const prev = lastWeekByRep[r.rep]
    if (!prev) continue
    // Rep was active last week (had sets/ran) but has 0 everything this week
    if ((prev.sets > 0 || prev.ran > 0) && r.sets === 0 && r.ran === 0 && (r.dms || 0) === 0) {
      insights.push({
        id: id++, type: 'below_floor', rep: r.rep, office: r.office, icon: '⚠️',
        headline: `${r.rep} — zero activity this week`,
        detail: `Had ${prev.sets} sets and ${prev.ran || 0} ran last week in ${r.office}. Nothing yet this week.`,
        drafts: [
          `${r.rep.split(' ')[0]}, I noticed zero activity so far this week. Last week you had ${prev.sets} sets. What's going on? Let's talk.`,
          `Hey ${r.rep.split(' ')[0]} — you were at ${prev.sets} sets last week but nothing this week. ${r.office} needs you. What do you need to get going?`,
          `${r.rep.split(' ')[0]}, just checking in — I'm seeing 0 activity this week after ${prev.sets} sets last week. Let's figure this out.`,
        ],
      })
    }
  }

  // Sort: below_floor first (urgent), then pr, then above_avg
  const typeOrder = { below_floor: 0, pr: 1, above_avg: 2 }
  insights.sort((a, b) => (typeOrder[a.type] ?? 3) - (typeOrder[b.type] ?? 3))

  return insights.slice(0, 8)
}

// ── LIVE REP ROSTER ───────────────────────────────────────────────────────────
// Fetches active reps with an office from cc_sr_users
export async function fetchLiveReps() {
  const headers = {
    apikey: SUPABASE_ANON_KEY,
    Authorization: `Bearer ${SUPABASE_ANON_KEY}`,
  }
  const res = await fetch(
    `${SUPABASE_URL}/rest/v1/cc_sr_users?select=user_id,user_name,email,office,role,active&active=eq.true&office=not.is.null&order=office.asc,user_name.asc`,
    { headers }
  )
  if (!res.ok) throw new Error('Failed to fetch cc_sr_users')
  return res.json()
}

// ── THIS WEEK'S SETTER BOARD ──────────────────────────────────────────────────
// Fetches appointments set this week (Mon–Sun) from cc_leadflow_appointments
// Groups by setter email → name, returns sorted by sets desc
export async function fetchWeeklySetterBoard() {
  const headers = {
    apikey: SUPABASE_ANON_KEY,
    Authorization: `Bearer ${SUPABASE_ANON_KEY}`,
  }

  // Monday of current week
  const now = new Date()
  const dayOfWeek = now.getDay() // 0=Sun, 1=Mon...
  const monday = new Date(now)
  monday.setDate(now.getDate() - (dayOfWeek === 0 ? 6 : dayOfWeek - 1))
  monday.setHours(0, 0, 0, 0)
  const mondayISO = monday.toISOString().slice(0, 10)

  const [apptRes, usersRes] = await Promise.all([
    fetch(
      `${SUPABASE_URL}/rest/v1/cc_leadflow_appointments?select=setter_email,closer_email,office,outcome,contract_amount,is_cancelled,set_date&set_date=gte.${mondayISO}&is_cancelled=eq.false`,
      { headers }
    ),
    fetch(
      `${SUPABASE_URL}/rest/v1/cc_sr_users?select=email,user_name,office`,
      { headers }
    ),
  ])
  if (!apptRes.ok) throw new Error('Failed to fetch appointments')

  const appts = await apptRes.json()
  const users = usersRes.ok ? await usersRes.json() : []

  // Build email → name map
  const emailToName = {}
  for (const u of users) {
    if (u.email) emailToName[u.email.toLowerCase()] = u.user_name
  }
  const resolveName = (email) => {
    if (!email) return 'Unknown'
    const key = email.toLowerCase()
    if (emailToName[key]) return emailToName[key]
    // Fallback: capitalise local-part
    return email.split('@')[0].split('.').map(p => p.charAt(0).toUpperCase() + p.slice(1)).join(' ')
  }

  // Canonical office normaliser
  const canonOffice = (o) => {
    if (!o) return 'Unknown'
    if (o.toLowerCase().includes('orem'))    return 'Orem'
    if (o.toLowerCase().includes('boise'))   return 'Boise'
    if (o.toLowerCase().includes('phoenix')) return 'Phoenix'
    if (o.toLowerCase().includes('denver'))  return 'Denver'
    if (o.toLowerCase().includes('kays'))    return 'Kaysville'
    return o
  }

  // Aggregate by setter
  const byEmail = {}
  for (const r of appts) {
    const email = r.setter_email || 'unknown'
    if (!byEmail[email]) {
      byEmail[email] = {
        name: resolveName(email),
        office: canonOffice(r.office),
        sets: 0, ran: 0, closed: 0, rev: 0,
      }
    }
    byEmail[email].sets += 1
    if (r.outcome && !['No Show', 'No Show 2', 'Not Home', 'Not Home 2'].includes(r.outcome)) {
      byEmail[email].ran += 1
    }
    if (r.contract_amount && r.contract_amount > 0) {
      byEmail[email].closed += 1
      byEmail[email].rev += r.contract_amount
    }
  }

  return Object.values(byEmail).sort((a, b) => b.sets - a.sets)
}

// ── Weekly Closer Board ───────────────────────────────────────────────────────
export async function fetchWeeklyCloserBoard() {
  const headers = {
    apikey: SUPABASE_ANON_KEY,
    Authorization: `Bearer ${SUPABASE_ANON_KEY}`,
  }

  // Monday of current week
  const now = new Date()
  const dayOfWeek = now.getDay()
  const monday = new Date(now)
  monday.setDate(now.getDate() - (dayOfWeek === 0 ? 6 : dayOfWeek - 1))
  monday.setHours(0, 0, 0, 0)
  const mondayISO = monday.toISOString().slice(0, 10)

  const [apptRes, usersRes] = await Promise.all([
    fetch(
      `${SUPABASE_URL}/rest/v1/cc_leadflow_appointments?select=closer_email,office,outcome,contract_amount,is_cancelled,set_date&set_date=gte.${mondayISO}&is_cancelled=eq.false`,
      { headers }
    ),
    fetch(
      `${SUPABASE_URL}/rest/v1/cc_sr_users?select=email,user_name,office`,
      { headers }
    ),
  ])
  if (!apptRes.ok) throw new Error('Failed to fetch closer appointments')

  const appts = await apptRes.json()
  const users = usersRes.ok ? await usersRes.json() : []

  const emailToName = {}
  for (const u of users) {
    if (u.email) emailToName[u.email.toLowerCase()] = u.user_name
  }
  const resolveName = (email) => {
    if (!email) return 'Unknown'
    const key = email.toLowerCase()
    if (emailToName[key]) return emailToName[key]
    return email.split('@')[0].split('.').map(p => p.charAt(0).toUpperCase() + p.slice(1)).join(' ')
  }

  const canonOffice = (o) => {
    if (!o) return 'Unknown'
    if (o.toLowerCase().includes('orem'))    return 'Orem'
    if (o.toLowerCase().includes('boise'))   return 'Boise'
    if (o.toLowerCase().includes('phoenix')) return 'Phoenix'
    if (o.toLowerCase().includes('denver'))  return 'Denver'
    if (o.toLowerCase().includes('kays'))    return 'Kaysville'
    return o
  }

  // Aggregate by closer
  const byEmail = {}
  for (const r of appts) {
    const email = r.closer_email || 'unknown'
    if (!byEmail[email]) {
      byEmail[email] = {
        name: resolveName(email),
        office: canonOffice(r.office),
        ran: 0, closed: 0, rev: 0,
      }
    }
    if (r.outcome && !['No Show', 'No Show 2', 'Not Home', 'Not Home 2'].includes(r.outcome)) {
      byEmail[email].ran += 1
    }
    if (r.contract_amount && r.contract_amount > 0) {
      byEmail[email].closed += 1
      byEmail[email].rev += r.contract_amount
    }
  }

  // Only include closers who ran at least 1 appointment
  return Object.values(byEmail)
    .filter(r => r.ran > 0)
    .sort((a, b) => b.rev - a.rev)
}

// ── New Reps (INCOMING tab) — reps whose first Amplify activity is within N days ─
// Uses Management API SQL (internal tool only — PAT not for public apps)
const CC_MGMT_URL = 'https://api.supabase.com/v1/projects/kynxelnyenwydkcxqwsm/database/query'
const CC_MGMT_KEY = 'sbp_5450c7f48311f71350bebdb1966586492c869407'

export async function fetchNewReps(days = 45) {
  const sql = `
    SELECT
      au.name,
      MIN(aa.activity_date) AS start_date,
      su.office
    FROM amplify_users au
    JOIN amplify_activities aa ON aa.user_id::text = au.id::text
    LEFT JOIN cc_sr_users su ON LOWER(su.email) = LOWER(au.email)
    WHERE su.active = true
    GROUP BY au.id, au.name, su.office
    HAVING MIN(aa.activity_date) >= CURRENT_DATE - INTERVAL '${days} days'
    AND au.name NOT ILIKE '%test%'
    ORDER BY MIN(aa.activity_date) DESC
  `
  const res = await fetch(CC_MGMT_URL, {
    method: 'POST',
    headers: { 'Authorization': `Bearer ${CC_MGMT_KEY}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ query: sql }),
  })
  if (!res.ok) throw new Error('fetchNewReps failed')
  const rows = await res.json()
  return rows
    .filter(r => r.name && !r.name.toLowerCase().includes('test'))
    .map((r, i) => {
      const d = new Date(r.start_date + 'T00:00:00')
      const today = new Date(); today.setHours(0,0,0,0)
      const diff = Math.round((today - d) / 86400000)
      const label = diff === 0 ? 'Today' : diff === 1 ? '1d ago' : `${diff}d ago`
      const mon = d.toLocaleString('en-US', { month: 'short' })
      const fmtDate = `${mon} ${d.getDate()}, ${d.getFullYear()}`
      return { id: i + 1, name: r.name, office: r.office || 'Unknown', startDate: fmtDate, daysAgo: label, daysNum: diff }
    })
}

// ── Cancel Rates — last 60 days from cc_leadflow_appointments ─────────────────
export async function fetchCancelRates(daysBack = 60) {
  const since = new Date(Date.now() - daysBack * 86400000).toISOString().slice(0, 10)
  const url = `${SUPABASE_URL}/rest/v1/cc_leadflow_appointments?select=office,is_cancelled&set_date=gte.${since}&limit=5000`
  const res = await fetch(url, { headers: { apikey: SUPABASE_ANON_KEY, Authorization: `Bearer ${SUPABASE_ANON_KEY}` } })
  if (!res.ok) throw new Error('fetchCancelRates failed')
  const rows = await res.json()
  const counts = {}
  for (const r of rows) {
    const raw = r.office || ''
    const o = raw.includes('Orem') ? 'Orem' : raw.includes('Boise') ? 'Boise' : raw.includes('Phoenix') ? 'Phoenix' : raw.includes('Denver') ? 'Denver' : raw.includes('Kays') ? 'Kaysville' : null
    if (!o) continue
    if (!counts[o]) counts[o] = { total: 0, cancelled: 0 }
    counts[o].total += 1
    if (r.is_cancelled) counts[o].cancelled += 1
  }
  const result = {}
  for (const [o, c] of Object.entries(counts)) {
    result[o] = c.total > 0 ? Math.round(c.cancelled / c.total * 100) : 0
  }
  return result  // e.g. { Orem: 44, Boise: 46, Phoenix: 33, Denver: 30, Kaysville: 35 }
}

// ── Today's Activity — DMs from cc_SR_data + sets from cc_leadflow_appointments ─
// Uses Mountain Time (UTC-6/7) for "today" boundary
export async function fetchTodayActivity() {
  const now = new Date()
  // Today in Mountain Time (UTC-6 standard / UTC-7 DST — use UTC-6 as safe offset)
  const mtnOffset = -6 * 60
  const mtnNow = new Date(now.getTime() + (mtnOffset - now.getTimezoneOffset()) * 60000)
  const today = mtnNow.toISOString().slice(0, 10)

  const headers = { apikey: SUPABASE_ANON_KEY, Authorization: `Bearer ${SUPABASE_ANON_KEY}` }

  // Sets today — fast query on cc_leadflow_appointments
  const setsRes = await fetch(
    `${SUPABASE_URL}/rest/v1/cc_leadflow_appointments?select=id,contract_amount,is_cancelled&set_date=gte.${today}T00:00:00-06:00&set_date=lt.${today}T23:59:59-06:00&limit=500`,
    { headers }
  )
  if (!setsRes.ok) throw new Error('fetchTodayActivity sets failed')
  const setsRows = await setsRes.json()
  const setsToday = setsRows.length
  const closesToday = setsRows.filter(r => r.contract_amount > 0 && !r.is_cancelled).length
  const revToday = setsRows.filter(r => r.contract_amount > 0 && !r.is_cancelled).reduce((s, r) => s + r.contract_amount, 0)

  return { setsToday, closesToday, revToday, dmsToday: null }  // DMs require cc_SR_data (slow); omit for perf
}

// ── Today's Schedule ─────────────────────────────────────────────────────────
export async function fetchScheduleForDate(dateStr) {
  // dateStr: 'YYYY-MM-DD' in UTC (which equals the appointment date stored in DB)
  const headers = { apikey: SUPABASE_ANON_KEY, Authorization: `Bearer ${SUPABASE_ANON_KEY}` }
  const [apptRes, usersRes] = await Promise.all([
    fetch(
      `${SUPABASE_URL}/rest/v1/cc_leadflow_appointments?select=id,set_date,outcome,contract_amount,is_cancelled,confirmation,office,setter_email,closer_email&set_date=gte.${dateStr}T00:00:00+00:00&set_date=lt.${dateStr}T23:59:59+00:00&order=set_date.asc&limit=300`,
      { headers }
    ),
    fetch(`${SUPABASE_URL}/rest/v1/cc_sr_users?select=email,user_name`, { headers }),
  ])
  const appts = apptRes.ok ? await apptRes.json() : []
  const users = usersRes.ok ? await usersRes.json() : []
  const emailToName = {}
  for (const u of users) if (u.email) emailToName[u.email.toLowerCase()] = u.user_name
  const resolveName = (email) => {
    if (!email) return '—'
    const k = email.toLowerCase()
    return emailToName[k] || email.split('@')[0].split('.').map(p => p.charAt(0).toUpperCase() + p.slice(1)).join(' ')
  }
  const canonOffice = (o) => {
    if (!o) return '?'
    const l = o.toLowerCase()
    if (l.includes('orem')) return 'Orem'
    if (l.includes('boise')) return 'Boise'
    if (l.includes('phoenix')) return 'Phoenix'
    if (l.includes('denver')) return 'Denver'
    if (l.includes('kays')) return 'Kaysville'
    return o
  }
  return appts.map(r => {
    const cancelled = !!r.is_cancelled
    const ran = !!r.outcome
    const closed = !cancelled && r.contract_amount > 0
    const dt = new Date(r.set_date)
    const h = ((dt.getUTCHours()) % 24 + 24) % 24  // treat stored time as-is (MT stored as UTC)
    const ampm = h >= 12 ? 'PM' : 'AM'
    const h12 = h > 12 ? h - 12 : h === 0 ? 12 : h
    const min = String(dt.getUTCMinutes()).padStart(2, '0')
    const time = `${h12}:${min} ${ampm}`
    return { id: r.id, time, office: canonOffice(r.office), setter: resolveName(r.setter_email), closer: resolveName(r.closer_email), status: cancelled ? 'cancelled' : closed ? 'closed' : ran ? 'ran' : 'pending', rev: r.contract_amount || 0, outcome: r.outcome || '', confirmation: r.confirmation || null }
  })
}

export async function fetchTodaySchedule() {
  const headers = { apikey: SUPABASE_ANON_KEY, Authorization: `Bearer ${SUPABASE_ANON_KEY}` }

  // Mountain Time: UTC-6 standard (MDT = UTC-6 in Apr)
  const now = new Date()
  const mtnOffset = -6 * 60
  const mtnNow = new Date(now.getTime() + (mtnOffset - now.getTimezoneOffset()) * 60000)
  const today = mtnNow.toISOString().slice(0, 10)

  const [apptRes, usersRes] = await Promise.all([
    fetch(
      `${SUPABASE_URL}/rest/v1/cc_leadflow_appointments?select=id,set_date,outcome,contract_amount,is_cancelled,confirmation,office,setter_email,closer_email&set_date=gte.${today}T00:00:00-06:00&set_date=lt.${today}T23:59:59-06:00&order=set_date.asc&limit=300`,
      { headers }
    ),
    fetch(
      `${SUPABASE_URL}/rest/v1/cc_sr_users?select=email,user_name`,
      { headers }
    ),
  ])

  const appts = apptRes.ok ? await apptRes.json() : []
  const users = usersRes.ok ? await usersRes.json() : []

  const emailToName = {}
  for (const u of users) {
    if (u.email) emailToName[u.email.toLowerCase()] = u.user_name
  }
  const resolveName = (email) => {
    if (!email) return '—'
    const k = email.toLowerCase()
    if (emailToName[k]) return emailToName[k]
    return email.split('@')[0].split('.').map(p => p.charAt(0).toUpperCase() + p.slice(1)).join(' ')
  }
  const canonOffice = (o) => {
    if (!o) return '?'
    const l = o.toLowerCase()
    if (l.includes('orem'))    return 'Orem'
    if (l.includes('boise'))   return 'Boise'
    if (l.includes('phoenix')) return 'Phoenix'
    if (l.includes('denver'))  return 'Denver'
    if (l.includes('kays'))    return 'Kaysville'
    return o
  }

  return appts.map(r => {
    const cancelled = !!r.is_cancelled
    const ran = !!r.outcome
    const closed = !cancelled && r.contract_amount > 0
    // Convert set_date (UTC) to MDT display time
    const dt = new Date(r.set_date)
    const rawH = dt.getUTCHours() - 6  // MDT = UTC-6
    const h = ((rawH % 24) + 24) % 24  // normalize to 0-23 (guards against negative)
    const ampm = h >= 12 ? 'PM' : 'AM'
    const h12 = h > 12 ? h - 12 : h === 0 ? 12 : h
    const min = String(dt.getUTCMinutes()).padStart(2, '0')
    const time = `${h12}:${min} ${ampm}`
    return {
      id: r.id,
      time,
      office: canonOffice(r.office),
      setter: resolveName(r.setter_email),
      closer: resolveName(r.closer_email),
      status: cancelled ? 'cancelled' : closed ? 'closed' : ran ? 'ran' : 'pending',
      rev: r.contract_amount || 0,
      outcome: r.outcome || '',
      confirmation: r.confirmation || null,
    }
  })
}

// ── Top Setters MTD ──────────────────────────────────────────────────────────
export async function fetchTopSettersMTD(limit = 12) {
  const now = new Date()
  const monthStart = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-01`
  const headers = { apikey: SUPABASE_ANON_KEY, Authorization: `Bearer ${SUPABASE_ANON_KEY}` }

  const [apptRes, usersRes] = await Promise.all([
    fetch(
      `${SUPABASE_URL}/rest/v1/cc_leadflow_appointments?select=setter_email,office,contract_amount&contract_amount=gt.0&is_cancelled=eq.false&set_date=gte.${monthStart}&limit=2000`,
      { headers }
    ),
    fetch(`${SUPABASE_URL}/rest/v1/cc_sr_users?select=email,user_name,office`, { headers }),
  ])
  if (!apptRes.ok || !usersRes.ok) throw new Error('Setter fetch failed')

  const appts = await apptRes.json()
  const users = await usersRes.json()

  const emailMap = {}
  for (const u of users) if (u.email) emailMap[u.email.toLowerCase()] = { name: u.user_name, office: u.office }

  const bySetter = {}
  for (const a of appts) {
    const key = (a.setter_email || '').toLowerCase()
    if (!key) continue
    const info = emailMap[key] || { name: key.split('@')[0].split('.').map(p => p.charAt(0).toUpperCase() + p.slice(1)).join(' '), office: a.office }
    if (!bySetter[key]) bySetter[key] = { name: info.name, office: a.office || info.office, closes: 0, revenue: 0 }
    bySetter[key].closes++
    bySetter[key].revenue += a.contract_amount || 0
  }

  return Object.values(bySetter)
    .sort((a, b) => b.revenue - a.revenue)
    .slice(0, limit)
}

// ── Closer Scorecard ─────────────────────────────────────────────────────────
export async function fetchCloserScorecard(daysBack = 60) {
  const since = new Date(Date.now() - daysBack * 86400000).toISOString().slice(0, 10)
  const headers = { apikey: SUPABASE_ANON_KEY, Authorization: `Bearer ${SUPABASE_ANON_KEY}` }

  const [apptRes, usersRes] = await Promise.all([
    fetch(
      `${SUPABASE_URL}/rest/v1/cc_leadflow_appointments?select=closer_email,outcome,contract_amount,is_cancelled,office&set_date=gte.${since}&limit=3000`,
      { headers }
    ),
    fetch(`${SUPABASE_URL}/rest/v1/cc_sr_users?select=email,user_name,office`, { headers }),
  ])
  if (!apptRes.ok) throw new Error('Scorecard fetch failed')

  const appts = await apptRes.json()
  const users = usersRes.ok ? await usersRes.json() : []

  const emailMap = {}
  for (const u of users) if (u.email) emailMap[u.email.toLowerCase()] = { name: u.user_name, office: u.office }
  const resolveName = e => {
    const k = (e || '').toLowerCase()
    return emailMap[k]?.name || k.split('@')[0].split('.').map(p => p.charAt(0).toUpperCase() + p.slice(1)).join(' ')
  }
  const canonOffice = o => {
    if (!o) return '?'
    const l = o.toLowerCase()
    if (l.includes('orem')) return 'Orem'
    if (l.includes('boise')) return 'Boise'
    if (l.includes('phoenix')) return 'Phoenix'
    if (l.includes('denver')) return 'Denver'
    if (l.includes('kays')) return 'Kaysville'
    return o
  }

  const byCloser = {}
  for (const a of appts) {
    const key = (a.closer_email || '').toLowerCase()
    if (!key) continue
    if (!byCloser[key]) byCloser[key] = { name: resolveName(key), office: canonOffice(a.office), total: 0, cancelled: 0, ran: 0, closed: 0, rev: 0 }
    byCloser[key].total++
    if (a.is_cancelled) {
      byCloser[key].cancelled++
    } else {
      byCloser[key].ran++
      if ((a.contract_amount || 0) > 0) {
        byCloser[key].closed++
        byCloser[key].rev += a.contract_amount
      }
    }
  }

  return Object.values(byCloser)
    .filter(r => r.total >= 5)
    .map(r => ({
      ...r,
      cancelRate: r.total > 0 ? Math.round(r.cancelled / r.total * 100) : 0,
      closeRate:  r.ran   > 0 ? Math.round(r.closed  / r.ran   * 100) : 0,
      avgDeal:    r.closed > 0 ? Math.round(r.rev / r.closed) : 0,
    }))
    .sort((a, b) => b.total - a.total)
}

// ── Setter Quality Scorecard ──────────────────────────────────────────────────
export async function fetchSetterScorecard(daysBack = 60) {
  const since = new Date(Date.now() - daysBack * 86400000).toISOString().slice(0, 10)
  const headers = { apikey: SUPABASE_ANON_KEY, Authorization: `Bearer ${SUPABASE_ANON_KEY}` }

  const [apptRes, usersRes] = await Promise.all([
    fetch(
      `${SUPABASE_URL}/rest/v1/cc_leadflow_appointments?select=setter_email,outcome,contract_amount,is_cancelled,office&set_date=gte.${since}&limit=5000`,
      { headers }
    ),
    fetch(`${SUPABASE_URL}/rest/v1/cc_sr_users?select=email,user_name,office`, { headers }),
  ])
  if (!apptRes.ok) throw new Error('Setter scorecard fetch failed')

  const appts = await apptRes.json()
  const users = usersRes.ok ? await usersRes.json() : []

  const emailMap = {}
  for (const u of users) if (u.email) emailMap[u.email.toLowerCase()] = { name: u.user_name, office: u.office }
  const resolveName = e => {
    const k = (e || '').toLowerCase()
    return emailMap[k]?.name || k.split('@')[0].split('.').map(p => p.charAt(0).toUpperCase() + p.slice(1)).join(' ')
  }
  const canonOffice = o => {
    if (!o) return '?'
    const l = o.toLowerCase()
    if (l.includes('orem')) return 'Orem'
    if (l.includes('boise')) return 'Boise'
    if (l.includes('phoenix')) return 'Phoenix'
    if (l.includes('denver')) return 'Denver'
    if (l.includes('kays')) return 'Kaysville'
    return o
  }

  const bySetter = {}
  for (const a of appts) {
    const key = (a.setter_email || '').toLowerCase()
    if (!key) continue
    if (!bySetter[key]) bySetter[key] = { name: resolveName(key), office: canonOffice(a.office), total: 0, cancelled: 0, ran: 0, closed: 0, rev: 0 }
    bySetter[key].total++
    if (a.is_cancelled) {
      bySetter[key].cancelled++
    } else {
      bySetter[key].ran++
      if ((a.contract_amount || 0) > 0) {
        bySetter[key].closed++
        bySetter[key].rev += a.contract_amount
      }
    }
  }

  return Object.values(bySetter)
    .filter(r => r.total >= 5)
    .map(r => ({
      ...r,
      cancelRate: r.total > 0 ? Math.round(r.cancelled / r.total * 100) : 0,
      runRate:    r.total > 0 ? Math.round(r.ran / r.total * 100) : 0,
      closeRate:  r.ran   > 0 ? Math.round(r.closed / r.ran * 100) : 0,
      avgDeal:    r.closed > 0 ? Math.round(r.rev / r.closed) : 0,
    }))
    .sort((a, b) => b.total - a.total)
}

// ── Commission Calc Live Actuals ─────────────────────────────────────────────
export async function fetchCommissionActuals() {
  const since = new Date()
  since.setDate(since.getDate() - 30)
  const sinceStr = since.toISOString().slice(0, 10)
  const headers = { apikey: SUPABASE_ANON_KEY, Authorization: `Bearer ${SUPABASE_ANON_KEY}` }

  const res = await fetch(
    `${SUPABASE_URL}/rest/v1/cc_leadflow_appointments?select=closer_email,contract_amount&contract_amount=gt.0&is_cancelled=eq.false&set_date=gte.${sinceStr}&limit=1000`,
    { headers }
  )
  if (!res.ok) throw new Error('fetchCommissionActuals failed')
  const rows = await res.json()

  // Aggregate by closer
  const byCloser = {}
  for (const r of rows) {
    const k = r.closer_email || '?'
    if (!byCloser[k]) byCloser[k] = { closes: 0, rev: 0 }
    byCloser[k].closes++
    byCloser[k].rev += r.contract_amount || 0
  }
  // Only closers with ≥3 closes (active)
  const active = Object.values(byCloser).filter(v => v.closes >= 3)
  if (!active.length) throw new Error('No active closers')

  const totalCloses = active.reduce((s, v) => s + v.closes, 0)
  const totalRev    = active.reduce((s, v) => s + v.rev,    0)
  return {
    avgDealsPerMonth: Math.round(totalCloses / active.length),
    avgDealSize:      Math.round(totalRev    / totalCloses),
    activeClosers:    active.length,
  }
}

// ── Day-of-Week Performance ───────────────────────────────────────────────────
export async function fetchDayOfWeekStats(daysBack = 90) {
  const since = new Date(Date.now() - daysBack * 86400000).toISOString().slice(0, 10)
  const headers = { apikey: SUPABASE_ANON_KEY, Authorization: `Bearer ${SUPABASE_ANON_KEY}` }
  const res = await fetch(
    `${SUPABASE_URL}/rest/v1/cc_leadflow_appointments?select=set_date,outcome,contract_amount,is_cancelled&set_date=gte.${since}&is_cancelled=eq.false&limit=3000`,
    { headers }
  )
  if (!res.ok) throw new Error('fetchDayOfWeekStats failed')
  const rows = await res.json()

  const DAYS = ['Sun','Mon','Tue','Wed','Thu','Fri','Sat']
  const stats = DAYS.map(d => ({ day: d, total: 0, ran: 0, closed: 0, rev: 0 }))

  for (const r of rows) {
    if (!r.set_date) continue
    const dt = new Date(r.set_date)
    const dow = dt.getUTCDay() // 0=Sun
    stats[dow].total++
    if (r.outcome) stats[dow].ran++
    if ((r.contract_amount || 0) > 0) {
      stats[dow].closed++
      stats[dow].rev += r.contract_amount
    }
  }

  return stats
    .filter(s => s.total > 0)
    .map(s => ({
      day:        s.day,
      total:      s.total,
      runRate:    s.total > 0 ? Math.round(s.ran    / s.total * 100) : 0,
      closeRate:  s.ran   > 0 ? Math.round(s.closed / s.ran   * 100) : 0,
      avgDeal:    s.closed > 0 ? Math.round(s.rev   / s.closed)      : 0,
      closes:     s.closed,
    }))
    // Reorder Mon–Sat
    .sort((a, b) => {
      const order = ['Mon','Tue','Wed','Thu','Fri','Sat','Sun']
      return order.indexOf(a.day) - order.indexOf(b.day)
    })
}

// ── Month-over-Month Comparison ───────────────────────────────────────────────
export async function fetchMonthOverMonth() {
  const headers = { apikey: SUPABASE_ANON_KEY, Authorization: `Bearer ${SUPABASE_ANON_KEY}` }
  const now = new Date()
  const thisDay  = now.getUTCDate()          // e.g. 3 (April 3)
  const thisMonth = now.getUTCMonth()        // 0-based, e.g. 3 = April
  const thisYear  = now.getUTCFullYear()

  // This month: Apr 1 → today
  const thisStart = `${thisYear}-${String(thisMonth + 1).padStart(2,'0')}-01`
  const thisEnd   = now.toISOString().slice(0, 10)

  // Last month: same day range
  const lastMonthDate = new Date(Date.UTC(thisYear, thisMonth - 1, 1))
  const lastYear  = lastMonthDate.getUTCFullYear()
  const lastMonth = lastMonthDate.getUTCMonth() + 1
  const lastStart = `${lastYear}-${String(lastMonth).padStart(2,'0')}-01`
  const lastDayMax = new Date(Date.UTC(lastYear, lastMonth - 1, thisDay))
  const lastEnd   = lastDayMax.toISOString().slice(0, 10)

  const canonOffice = o => {
    if (!o) return 'Other'
    const l = o.toLowerCase()
    if (l.includes('orem')) return 'Orem'
    if (l.includes('boise')) return 'Boise'
    if (l.includes('phoenix')) return 'Phoenix'
    if (l.includes('denver')) return 'Denver'
    if (l.includes('kays')) return 'Kaysville'
    return 'Other'
  }

  const [thisRes, lastRes] = await Promise.all([
    fetch(
      `${SUPABASE_URL}/rest/v1/cc_leadflow_appointments?select=office,contract_amount,outcome,is_cancelled&set_date=gte.${thisStart}&set_date=lte.${thisEnd}&is_cancelled=eq.false&limit=3000`,
      { headers }
    ),
    fetch(
      `${SUPABASE_URL}/rest/v1/cc_leadflow_appointments?select=office,contract_amount,outcome,is_cancelled&set_date=gte.${lastStart}&set_date=lte.${lastEnd}&is_cancelled=eq.false&limit=3000`,
      { headers }
    ),
  ])
  if (!thisRes.ok || !lastRes.ok) throw new Error('MoM fetch failed')

  const [thisRows, lastRows] = await Promise.all([thisRes.json(), lastRes.json()])

  const agg = rows => {
    const byOffice = {}
    for (const r of rows) {
      const o = canonOffice(r.office)
      if (!byOffice[o]) byOffice[o] = { ran: 0, closed: 0, rev: 0 }
      if (r.outcome) byOffice[o].ran++
      if ((r.contract_amount || 0) > 0) {
        byOffice[o].closed++
        byOffice[o].rev += r.contract_amount
      }
    }
    // totals
    const totals = { ran: 0, closed: 0, rev: 0 }
    for (const v of Object.values(byOffice)) {
      totals.ran += v.ran; totals.closed += v.closed; totals.rev += v.rev
    }
    byOffice['__total__'] = totals
    return byOffice
  }

  const thisMonthLabel = now.toLocaleDateString('en-US', { month: 'long', year: 'numeric' })
  const lastMonthLabel = new Date(Date.UTC(lastYear, lastMonth - 1, 1))
    .toLocaleDateString('en-US', { month: 'long', year: 'numeric' })

  return {
    thisMonth: agg(thisRows),
    lastMonth: agg(lastRows),
    thisMonthLabel,
    lastMonthLabel,
    daysElapsed: thisDay,
  }
}

// ── Weekly Schedule View ──────────────────────────────────────────────────────
export async function fetchWeekSchedule() {
  // Current Mon–Sat window in MDT (UTC-6)
  const now = new Date()
  const mtnNow = new Date(now.getTime() + (-6 * 60 - now.getTimezoneOffset()) * 60000)
  const dow = mtnNow.getDay() // 0=Sun
  const daysFromMon = dow === 0 ? 6 : dow - 1
  const monday = new Date(mtnNow)
  monday.setDate(mtnNow.getDate() - daysFromMon)
  const saturday = new Date(monday)
  saturday.setDate(monday.getDate() + 5)

  const monStr = monday.toISOString().slice(0, 10)
  const satStr = saturday.toISOString().slice(0, 10)

  const headers = { apikey: SUPABASE_ANON_KEY, Authorization: `Bearer ${SUPABASE_ANON_KEY}` }
  const res = await fetch(
    `${SUPABASE_URL}/rest/v1/cc_leadflow_appointments?select=set_date,outcome,contract_amount,is_cancelled,office&set_date=gte.${monStr}T00:00:00+00:00&set_date=lte.${satStr}T23:59:59+00:00&limit=1000`,
    { headers }
  )
  if (!res.ok) throw new Error('fetchWeekSchedule failed')
  const rows = await res.json()

  const days = []
  for (let i = 0; i < 6; i++) {
    const d = new Date(monday)
    d.setDate(monday.getDate() + i)
    const dateStr = d.toISOString().slice(0, 10)
    const label = ['Mon','Tue','Wed','Thu','Fri','Sat'][i]
    const appts  = rows.filter(r => r.set_date && r.set_date.slice(0,10) === dateStr)
    const active  = appts.filter(r => !r.is_cancelled)
    const ran     = active.filter(r => r.outcome)
    const closed  = active.filter(r => (r.contract_amount||0) > 0)
    const rev     = closed.reduce((s,r) => s + r.contract_amount, 0)
    const cancelled = appts.filter(r => r.is_cancelled).length
    days.push({ date: dateStr, label, sched: active.length, ran: ran.length, closed: closed.length, rev, cancelled, isToday: dateStr === mtnNow.toISOString().slice(0,10) })
  }
  return days
}

// ── Next Week Schedule — Mon–Sat of next calendar week ───────────────────────
// Returns [{date, label, dayOfWeek, sched, confirmed, byOffice}] × 6 days
export async function fetchNextWeekSchedule() {
  const now = new Date()
  const mtnNow = new Date(now.getTime() + (-6 * 60 - now.getTimezoneOffset()) * 60000)
  const dow = mtnNow.getDay() // 0=Sun
  const daysFromMon = dow === 0 ? 6 : dow - 1
  // Next Monday = current Monday + 7 days
  const nextMon = new Date(mtnNow)
  nextMon.setDate(mtnNow.getDate() - daysFromMon + 7)
  const nextSat = new Date(nextMon)
  nextSat.setDate(nextMon.getDate() + 5)

  const monStr = nextMon.toISOString().slice(0, 10)
  const satStr = nextSat.toISOString().slice(0, 10)

  const headers = { apikey: SUPABASE_ANON_KEY, Authorization: `Bearer ${SUPABASE_ANON_KEY}` }
  const res = await fetch(
    `${SUPABASE_URL}/rest/v1/cc_leadflow_appointments?select=set_date,outcome,contract_amount,is_cancelled,office,confirmation&set_date=gte.${monStr}&set_date=lte.${satStr}&limit=1000`,
    { headers }
  )
  if (!res.ok) throw new Error('fetchNextWeekSchedule failed')
  const rows = await res.json()

  const DAY_LABELS = ['Mon','Tue','Wed','Thu','Fri','Sat']
  const CANON = { 'Orem Retail':'Orem', 'Boise Retail':'Boise', 'Phoenix Retail':'Phoenix' }

  const days = []
  for (let i = 0; i < 6; i++) {
    const d = new Date(nextMon)
    d.setDate(nextMon.getDate() + i)
    const dateStr  = d.toISOString().slice(0, 10)
    const appts    = rows.filter(r => r.set_date && r.set_date.slice(0,10) === dateStr)
    const active   = appts.filter(r => !r.is_cancelled)
    const confirmed = active.filter(r => r.confirmation === 'Confirmed').length
    const cancelled = appts.filter(r => r.is_cancelled).length
    // By office
    const byOffice = {}
    for (const a of active) {
      const o = CANON[a.office] || a.office || 'Unknown'
      byOffice[o] = (byOffice[o] || 0) + 1
    }
    days.push({ date: dateStr, label: DAY_LABELS[i], sched: active.length, confirmed, cancelled, byOffice })
  }
  return { days, weekLabel: `${monStr} – ${satStr}` }
}

// ── Setter-Closer Pairing Stats ───────────────────────────────────────────────
export async function fetchSetterCloserPairings(daysBack = 60) {
  const since = new Date(Date.now() - daysBack * 86400000).toISOString().slice(0, 10)
  const headers = { apikey: SUPABASE_ANON_KEY, Authorization: `Bearer ${SUPABASE_ANON_KEY}` }

  const [apptRes, usersRes] = await Promise.all([
    fetch(
      `${SUPABASE_URL}/rest/v1/cc_leadflow_appointments?select=setter_email,closer_email,outcome,contract_amount,is_cancelled,office&set_date=gte.${since}&is_cancelled=eq.false&limit=5000`,
      { headers }
    ),
    fetch(`${SUPABASE_URL}/rest/v1/cc_sr_users?select=email,user_name,office`, { headers }),
  ])
  if (!apptRes.ok) throw new Error('Pairing fetch failed')

  const appts = await apptRes.json()
  const users = usersRes.ok ? await usersRes.json() : []

  const emailMap = {}
  for (const u of users) if (u.email) emailMap[u.email.toLowerCase()] = { name: u.user_name, office: u.office }
  const resolveName = e => {
    const k = (e || '').toLowerCase()
    return emailMap[k]?.name || k.split('@')[0].split('.').map(p => p.charAt(0).toUpperCase() + p.slice(1)).join(' ')
  }
  const canonOffice = o => {
    if (!o) return '?'
    const l = o.toLowerCase()
    if (l.includes('orem')) return 'Orem'
    if (l.includes('boise')) return 'Boise'
    if (l.includes('phoenix')) return 'Phoenix'
    if (l.includes('denver')) return 'Denver'
    if (l.includes('kays')) return 'Kaysville'
    return o
  }

  const pairs = {}
  for (const a of appts) {
    const setter = (a.setter_email || '').toLowerCase()
    const closer = (a.closer_email || '').toLowerCase()
    if (!setter || !closer) continue
    const key = `${setter}||${closer}`
    if (!pairs[key]) pairs[key] = {
      setter: resolveName(setter),
      closer: resolveName(closer),
      office: canonOffice(a.office),
      ran: 0, closed: 0, rev: 0,
    }
    // only count ran appointments (outcome set)
    if (a.outcome) {
      pairs[key].ran++
      if ((a.contract_amount || 0) > 0) {
        pairs[key].closed++
        pairs[key].rev += a.contract_amount
      }
    }
  }

  return Object.values(pairs)
    .filter(r => r.ran >= 3)
    .map(r => ({
      ...r,
      closeRate: Math.round(r.closed / r.ran * 100),
      avgDeal:   r.closed > 0 ? Math.round(r.rev / r.closed) : 0,
    }))
    .sort((a, b) => b.closeRate - a.closeRate || b.ran - a.ran)
}

// ── Zoho YTD Leaderboard ──────────────────────────────────────────────────────
// Queries the Recruiting Supabase (ofykujtcvwdcjqfcaaoi) for Zoho-scraped
// closer/setter YTD revenue data. Returns the most recent scrape's data.
// (RECRUITING_URL and RECRUITING_ANON_KEY already declared above)

export async function fetchZohoYTD() {
  const rHeaders = {
    apikey: RECRUITING_ANON_KEY,
    Authorization: `Bearer ${RECRUITING_ANON_KEY}`,
  }

  // Fetch both closer and setter YTD metrics in parallel
  const [closerRes, setterRes, officeRes] = await Promise.all([
    fetch(
      `${RECRUITING_URL}/rest/v1/cc_zoho_sales?select=office,value,scraped_at&metric=eq.closer_sold_revenue_ytd&order=scraped_at.desc,value.desc&limit=200`,
      { headers: rHeaders }
    ),
    fetch(
      `${RECRUITING_URL}/rest/v1/cc_zoho_sales?select=office,value,scraped_at&metric=eq.setter_sold_revenue_ytd&order=scraped_at.desc,value.desc&limit=200`,
      { headers: rHeaders }
    ),
    fetch(
      `${RECRUITING_URL}/rest/v1/cc_zoho_sales?select=office,value,scraped_at&metric=eq.sold_revenue_current_month&order=scraped_at.desc,value.desc&limit=50`,
      { headers: rHeaders }
    ),
  ])

  if (!closerRes.ok || !setterRes.ok) throw new Error('Zoho YTD fetch failed')

  const closerRaw = await closerRes.json()
  const setterRaw = await setterRes.json()
  const officeRaw = officeRes.ok ? await officeRes.json() : []

  // Deduplicate: keep only the most recent scrape per name
  const dedup = (rows) => {
    if (!rows.length) return []
    // Find the latest scraped_at
    const latest = rows.reduce((a, b) => a.scraped_at > b.scraped_at ? a : b).scraped_at
    // Keep all rows from the latest scrape
    return rows.filter(r => r.scraped_at === latest)
  }

  const closers = dedup(closerRaw)
  const setters = dedup(setterRaw)
  const offices = dedup(officeRaw)

  const scrapedAt = closers[0]?.scraped_at || setters[0]?.scraped_at || null

  return {
    closers: closers.map(r => ({ name: r.office, rev: r.value }))
                    .sort((a, b) => b.rev - a.rev),
    setters: setters.map(r => ({ name: r.office, rev: r.value }))
                    .sort((a, b) => b.rev - a.rev),
    offices: offices.map(r => ({ office: r.office, rev: r.value }))
                    .sort((a, b) => b.rev - a.rev),
    scrapedAt,
  }
}

// ── HEALTH TREND (6-week sparkline source) ──────────────────────────────────
export async function fetchHealthTrend(office, days = 42) {
  const since = new Date(Date.now() - days * 24 * 60 * 60 * 1000)
    .toISOString().slice(0, 10)
  const url = `${SUPABASE_URL}/rest/v1/cc_health_snapshots?office=eq.${encodeURIComponent(office)}&snapshot_date=gte.${since}&select=snapshot_date,health_score&order=snapshot_date.asc`
  const res = await fetch(url, {
    headers: { apikey: SUPABASE_ANON_KEY, Authorization: `Bearer ${SUPABASE_ANON_KEY}` },
  })
  if (!res.ok) throw new Error(`trend fetch failed: ${res.status}`)
  return res.json()
}

// ── APP SETTINGS (global singleton — thresholds, sync, feature flags) ───────
export async function fetchAppSettings() {
  const res = await fetch(
    `${SUPABASE_URL}/rest/v1/cc_app_settings?id=eq.1&select=*`,
    { headers: { apikey: SUPABASE_ANON_KEY, Authorization: `Bearer ${SUPABASE_ANON_KEY}` } }
  )
  if (!res.ok) throw new Error(`app settings fetch failed: ${res.status}`)
  const rows = await res.json()
  return rows[0] || null
}

export async function fetchThresholds() {
  const s = await fetchAppSettings()
  if (!s) return null
  return { green: s.threshold_green, yellow: s.threshold_yellow, orange: s.threshold_orange }
}

export async function updateThresholds(patch) {
  const body = {
    threshold_green:  patch.green,
    threshold_yellow: patch.yellow,
    threshold_orange: patch.orange,
    updated_at: new Date().toISOString(),
  }
  const res = await fetch(
    `${SUPABASE_URL}/rest/v1/cc_app_settings?id=eq.1`,
    {
      method: 'PATCH',
      headers: {
        apikey: SUPABASE_ANON_KEY,
        Authorization: `Bearer ${SUPABASE_ANON_KEY}`,
        'Content-Type': 'application/json',
        Prefer: 'return=representation',
      },
      body: JSON.stringify(body),
    }
  )
  if (!res.ok) throw new Error(`thresholds update failed: ${res.status} ${await res.text()}`)
  return (await res.json())[0]
}

export function useThresholds() {
  const [data, setData] = useState(null)
  const [loading, setLoading] = useState(true)
  const load = useCallback(async () => {
    try { setLoading(true); setData(await fetchThresholds()) }
    catch (e) { console.error('[useThresholds]', e); setData(null) }
    finally { setLoading(false) }
  }, [])
  useEffect(() => {
    load()
    const onUpdate = () => load()
    window.addEventListener('revival_thresholds_updated', onUpdate)
    return () => window.removeEventListener('revival_thresholds_updated', onUpdate)
  }, [load])
  return { data, loading, reload: load }
}

// ── RECRUITING PANEL (candidate names by stage) ─────────────────────────────
export async function fetchRecruitingPanel() {
  const res = await fetch(`${RECRUITING_URL}/rest/v1/rpc/get_recruiting_panel`, {
    method: 'POST',
    headers: {
      apikey: RECRUITING_ANON_KEY,
      Authorization: `Bearer ${RECRUITING_ANON_KEY}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({}),
  })
  if (!res.ok) throw new Error(`recruiting panel fetch failed: ${res.status}`)
  return res.json()
}

export function useRecruitingPanel() {
  const [data, setData] = useState([])
  const [loading, setLoading] = useState(true)
  useEffect(() => {
    let alive = true
    fetchRecruitingPanel()
      .then(r => { if (alive) setData(r) })
      .catch(e => console.error('[useRecruitingPanel]', e))
      .finally(() => { if (alive) setLoading(false) })
    return () => { alive = false }
  }, [])
  return { data, loading }
}

export function useHealthTrends(offices) {
  const [data, setData] = useState({})
  const [loading, setLoading] = useState(true)
  const key = (offices || []).join(',')
  useEffect(() => {
    if (!offices?.length) return
    let alive = true
    Promise.all(
      offices.map(o => fetchHealthTrend(o, 42).then(rows => [o, rows]))
    )
      .then(pairs => {
        if (!alive) return
        const map = Object.fromEntries(
          pairs.map(([o, rows]) => [o, rows.map(r => r.health_score)])
        )
        setData(map)
      })
      .catch(e => console.error('[useHealthTrends]', e))
      .finally(() => { if (alive) setLoading(false) })
    return () => { alive = false }
  }, [key])
  return { data, loading }
}
