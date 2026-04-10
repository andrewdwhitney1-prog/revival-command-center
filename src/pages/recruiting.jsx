import { useState, useRef, useEffect } from "react";
import { fetchRecruitingPipeline } from "../data/supabase";

// ── TOKENS ────────────────────────────────────────────────────────────────────
const DARK_C = {
  bg:      "#07080A", surface:  "#0C0E11", surface2: "#111418",
  surface3:"#171B21", border:   "#1A1F28", borderL:  "#232A35",
  gold:    "#C8932A", goldL:    "#E8AF4A", goldD:    "#7A5818",
  teal:    "#00C49A", red:      "#E05252", yellow:   "#D4A017",
  green:   "#4CAF72", purple:   "#9B72CF",
  text:    "#D8DCE8", muted:    "#4E5668", dim:      "#272E3C",
};
const LIGHT_C = {
  bg:      "#F1F5F9", surface:  "#FFFFFF", surface2: "#F8FAFC",
  surface3:"#EEF2F7", border:   "#E2E8F0", borderL:  "#CBD5E1",
  gold:    "#1E40AF", goldL:    "#3B82F6", goldD:    "#1E3A8A",
  teal:    "#0891B2", red:      "#DC2626", yellow:   "#B45309",
  green:   "#16A34A", purple:   "#7C3AED",
  text:    "#0F172A", muted:    "#475569", dim:      "#94A3B8",
};
let C = { ...DARK_C };
const DARK_MONO = "'IBM Plex Mono','Courier New',monospace";
const DARK_COND = "'Barlow Condensed','Arial Narrow',sans-serif";
const LIGHT_MONO = "'Inter','Helvetica Neue',sans-serif";
const LIGHT_COND = "'Inter','Helvetica Neue',sans-serif";
let MONO = DARK_MONO;
let COND = DARK_COND;
const isPortrait = () => typeof window !== "undefined" && window.innerWidth <= window.innerHeight;
const ML = () => 0; // sidebar collapses when any modal opens in portrait, so no left offset needed

// ── STAGES ────────────────────────────────────────────────────────────────────
const STAGES = [
  { id:"lead",         label:"Lead",             short:"LEAD",      color:"#4E5668" },
  { id:"contacted",    label:"Contacted",         short:"CONTACTED", color:"#4A7FA5" },
  { id:"mtg1_sched",   label:"1st Mtg Scheduled", short:"1ST SCHED", color:C.gold    },
  { id:"mtg1_done",    label:"1st Mtg Complete",  short:"1ST DONE",  color:"#D4A017" },
  { id:"mtg2_sched",   label:"2nd Mtg Scheduled", short:"2ND SCHED", color:"#C47A3A" },
  { id:"mtg2_done",    label:"2nd Mtg Complete",  short:"2ND DONE",  color:C.purple  },
  { id:"start_date",   label:"Start Date",        short:"START DATE",color:"#7B9CF0" },
  { id:"bootcamp_in",  label:"In Bootcamp",       short:"BOOTCAMP",  color:"#5B8FD4" },
  { id:"bootcamp_out", label:"Finished Bootcamp", short:"GRADUATED", color:C.teal    },
  { id:"active",       label:"Active",            short:"ACTIVE",    color:C.green   },
  { id:"followup",     label:"Following Up",      short:"FOLLOW-UP", color:"#9B72CF" },
  { id:"lost",         label:"Lost",              short:"LOST",      color:C.red     },
];

const TOTAL_LEADS = 200; // for % of pipeline calc

// ── SAMPLE DATA ───────────────────────────────────────────────────────────────
const SAMPLE_CAMPAIGNS = ["Topgolf Invite List","Summer Trainings","Lost - Quarterly Follow-Up"];

const PIPELINE_STAGES = ["lead","contacted","mtg1_sched","mtg1_done","mtg2_sched","mtg2_done","start_date"];

// ── RECRUITER REGISTRY ────────────────────────────────────────────────────────
const TEAM_LEADS = [
  { id:"andrew", name:"Andrew Merrill", role:"Market Owner" },
  { id:"isaac",  name:"Isaac Park",     role:"Team Lead"    },
  { id:"brett",  name:"Brett Holman",   role:"Team Lead"    },
];

const RECRUITERS_LIST = [
  { id:"james",   name:"James D.",   office:"Orem",    link:"schedlink.me/revival/james-d",   calendar:"andrew" },
  { id:"sarah",   name:"Sarah M.",   office:"Orem",    link:"schedlink.me/revival/sarah-m",   calendar:"andrew" },
  { id:"eli",     name:"Eli W.",     office:"Orem",    link:"schedlink.me/revival/eli-w",     calendar:"isaac"  },
  { id:"peter",   name:"Peter N.",   office:"Boise",   link:"schedlink.me/revival/peter-n",   calendar:"brett"  },
  { id:"logan",   name:"Logan P.",   office:"Boise",   link:"schedlink.me/revival/logan-p",   calendar:"brett"  },
  { id:"hunter",  name:"Hunter C.",  office:"Boise",   link:"schedlink.me/revival/hunter-c",  calendar:"andrew" },
  { id:"tanner",  name:"Tanner B.",  office:"Phoenix", link:"schedlink.me/revival/tanner-b",  calendar:"isaac"  },
  { id:"cole",    name:"Cole M.",    office:"Phoenix", link:"schedlink.me/revival/cole-m",    calendar:"isaac"  },
  { id:"mason",   name:"Mason F.",   office:"Phoenix", link:"schedlink.me/revival/mason-f",   calendar:"brett"  },
];

const mkLog = (entries) => entries.map((e,i)=>({ id:i+1, ...e }));

const CANDIDATES = [
  { id:1,  name:"John Whitaker",  recruiter:"James D.", source:"Network",          location:"Orem",    age:23, phone:"(801) 555-0142", email:"john.whitaker@gmail.com",   dateAdded:"Jan 14, 2026", daysNoUpdate:6,  stage:"lead",       campaigns:["Topgolf Invite List"],              notes:"Met at BYU career fair. Very interested in summer income.", files:[{ name:"JohnW_resume.pdf", type:"pdf", size:"142 KB" }],
    log: mkLog([
      { type:"note",   text:"Connected on Instagram, seemed interested in summer sales opportunity.", time:"2:30 PM, 2/17/26", by:"James D." },
      { type:"stage",  text:"Stage changed: → Lead", time:"9:14 AM, 2/14/26", by:"System" },
    ])
  },
  { id:2,  name:"Anne Johnson",   recruiter:"James D.", source:"Shoulder Tapping", location:"Boise",   age:21, phone:"(208) 555-0187", email:"anne.j@outlook.com",        dateAdded:"Jan 15, 2026", daysNoUpdate:1,  stage:"lead",       campaigns:[],                            notes:"",  files:[],
    log: mkLog([
      { type:"note",  text:"Approached at the gym. Said she'd think about it.", time:"5:00 PM, 2/12/26", by:"James D." },
    ])
  },
  { id:7,  name:"Jordan Hale",    recruiter:"Sarah M.", source:"Referral",         location:"Phoenix", age:24, phone:"(602) 555-0391", email:"jordan.hale@gmail.com",     dateAdded:"Jan 10, 2026", daysNoUpdate:0,  stage:"contacted",  campaigns:["Summer Trainings","Topgolf Invite List"],notes:"Referred by Ryan V. Very competitive background — played college basketball.", files:[{ name:"call_summary_2-17.mp3", type:"audio", size:"3.2 MB" }],
    log: mkLog([
      { type:"call",   text:"Call summary: Jordan is pumped about the income potential. Wants to know more about training. Sending pitch deck.", time:"11:00 AM, 2/27/26", by:"Sarah M." },
      { type:"text",   text:"Sent: 'Hey Jordan! Stoked to connect. Sending over some info — let me know when you have 15 min to chat 🔥'", time:"9:30 AM, 2/25/26", by:"Sarah M." },
      { type:"stage",  text:"Stage changed: Lead → Contacted", time:"9:28 AM, 2/25/26", by:"System" },
    ])
  },
  { id:11, name:"Brody Larsen",   recruiter:"James D.", source:"Referral",         location:"Orem",    age:22, phone:"(801) 555-0274", email:"brody.larsen@gmail.com",    dateAdded:"Jan 6, 2026",  daysNoUpdate:1,  stage:"mtg1_sched", campaigns:["Summer Trainings"],             notes:"Top prospect. Returned missionary, super coachable. Has prior sales experience.", files:[{ name:"BrodyL_resume.pdf", type:"pdf", size:"198 KB" }, { name:"notes_intake.txt", type:"txt", size:"4 KB" }],
    log: mkLog([
      { type:"note",   text:"Confirmed 1st meeting for Fri 2/28 at 6pm. He's locked in.", time:"3:15 PM, 2/26/26", by:"James D." },
      { type:"stage",  text:"Stage changed: Contacted → 1st Mtg Scheduled", time:"3:14 PM, 2/26/26", by:"System" },
      { type:"call",   text:"Call summary: Great energy. Asked smart questions about comp structure. Wants to loop in his roommate too.", time:"1:00 PM, 2/24/26", by:"James D." },
      { type:"text",   text:"Sent: 'Bro you're exactly who we're looking for. Let's get you in front of Andrew this week.'", time:"10:00 AM, 2/22/26", by:"James D." },
    ])
  },
  { id:14, name:"Garrett Shaw",   recruiter:"James D.", source:"Referral",         location:"Orem",    age:23, phone:"(801) 555-0338", email:"garrett.shaw@gmail.com",    dateAdded:"Jan 2, 2026",  daysNoUpdate:0,  stage:"mtg1_done",  campaigns:["Summer Trainings","Topgolf Invite List"],   notes:"#1 prospect this cycle. Ready to close.", files:[],
    log: mkLog([
      { type:"note",   text:"1st meeting done. Knocked it out of the park. Scheduling 2nd meeting with Andrew.", time:"7:30 PM, 2/26/26", by:"James D." },
      { type:"stage",  text:"Stage changed: 1st Mtg Scheduled → 1st Mtg Complete", time:"7:28 PM, 2/26/26", by:"System" },
      { type:"file",   text:"Uploaded: garrett_intake_form.pdf", time:"5:00 PM, 2/24/26", by:"James D.", fileName:"garrett_intake_form.pdf", fileType:"pdf" },
    ])
  },
  { id:3,  name:"Marcus Webb",    recruiter:"Peter N.", source:"Social Media",     location:"Orem",    age:22, phone:"(801) 555-0193", email:"marcus.webb@gmail.com",     dateAdded:"Jan 13, 2026", daysNoUpdate:2,  stage:"lead",       campaigns:["IG Blitz Jan"],              notes:"", files:[], log: mkLog([{ type:"stage", text:"Stage changed: → Lead", time:"Jan 13, 2026", by:"System" }]) },
  { id:4,  name:"Tyler Cruz",     recruiter:"Sarah M.", source:"Referral",         location:"Phoenix", age:25, phone:"(602) 555-0451", email:"tyler.cruz@gmail.com",      dateAdded:"Jan 15, 2026", daysNoUpdate:14, stage:"lead",       campaigns:[],                            notes:"", files:[], log: mkLog([{ type:"stage", text:"Stage changed: → Lead", time:"Jan 15, 2026", by:"System" }]) },
  { id:5,  name:"Caleb Torres",   recruiter:"James D.", source:"Other",            location:"Orem",    age:20, phone:"(801) 555-0562", email:"caleb.torres@gmail.com",    dateAdded:"Jan 13, 2026", daysNoUpdate:4,  stage:"lead",       campaigns:[],                            notes:"", files:[], log: mkLog([{ type:"stage", text:"Stage changed: → Lead", time:"Jan 13, 2026", by:"System" }]) },
  { id:6,  name:"Cheyenne Cruz",  recruiter:"Peter N.", source:"Network",          location:"Boise",   age:22, phone:"(208) 555-0614", email:"cheyenne.c@gmail.com",      dateAdded:"Jan 12, 2026", daysNoUpdate:6,  stage:"lead",       campaigns:[],                            notes:"", files:[], log: mkLog([{ type:"stage", text:"Stage changed: → Lead", time:"Jan 12, 2026", by:"System" }]) },
  { id:8,  name:"Nate Kimball",   recruiter:"James D.", source:"Social Media",     location:"Orem",    age:25, phone:"(801) 555-0728", email:"nate.kimball@gmail.com",    dateAdded:"Jan 9, 2026",  daysNoUpdate:5,  stage:"contacted",  campaigns:[],                            notes:"", files:[], log: mkLog([{ type:"stage", text:"Stage changed: Lead → Contacted", time:"Jan 20, 2026", by:"System" }]) },
  { id:9,  name:"Sam Okonkwo",    recruiter:"Peter N.", source:"Referral",         location:"Boise",   age:22, phone:"(208) 555-0836", email:"sam.okonkwo@gmail.com",     dateAdded:"Jan 12, 2026", daysNoUpdate:2,  stage:"contacted",  campaigns:["Referral Wave"],             notes:"Plays D1 soccer.", files:[], log: mkLog([{ type:"stage", text:"Stage changed: Lead → Contacted", time:"Jan 22, 2026", by:"System" }]) },
  { id:10, name:"Drew Holt",      recruiter:"Sarah M.", source:"Shoulder Tapping", location:"Phoenix", age:26, phone:"(602) 555-0947", email:"drew.holt@gmail.com",       dateAdded:"Jan 9, 2026",  daysNoUpdate:11, stage:"contacted",  campaigns:[],                            notes:"", files:[], log: mkLog([{ type:"stage", text:"Stage changed: Lead → Contacted", time:"Jan 18, 2026", by:"System" }]) },
  { id:12, name:"Austin Reid",    recruiter:"Peter N.", source:"Social Media",     location:"Boise",   age:24, phone:"(208) 555-1053", email:"austin.reid@gmail.com",     dateAdded:"Jan 7, 2026",  daysNoUpdate:3,  stage:"mtg1_sched", campaigns:["IG Blitz Jan"],              notes:"", files:[], log: mkLog([{ type:"stage", text:"Stage changed: Contacted → 1st Mtg Scheduled", time:"Feb 10, 2026", by:"System" }]) },
  { id:13, name:"Cole Fisher",    recruiter:"Sarah M.", source:"Network",          location:"Phoenix", age:22, phone:"(602) 555-1162", email:"cole.fisher@gmail.com",     dateAdded:"Jan 6, 2026",  daysNoUpdate:8,  stage:"mtg1_sched", campaigns:["Spring Push"],               notes:"", files:[], log: mkLog([{ type:"stage", text:"Stage changed: Contacted → 1st Mtg Scheduled", time:"Feb 8, 2026", by:"System" }]) },
  { id:15, name:"Derek Moss",     recruiter:"Peter N.", source:"Shoulder Tapping", location:"Boise",   age:26, phone:"(208) 555-1274", email:"derek.moss@gmail.com",      dateAdded:"Jan 3, 2026",  daysNoUpdate:7,  stage:"mtg1_done",  campaigns:[],                            notes:"Has outside offer.", files:[], log: mkLog([{ type:"stage", text:"Stage changed: 1st Mtg Scheduled → 1st Mtg Complete", time:"Feb 15, 2026", by:"System" }]) },
  { id:16, name:"Cole Mackay",    recruiter:"Sarah M.", source:"Referral",         location:"Phoenix", age:22, phone:"(602) 555-1385", email:"cole.mackay@gmail.com",     dateAdded:"Dec 28, 2025", daysNoUpdate:2,  stage:"mtg2_sched", campaigns:["Referral Wave"],             notes:"Verbal yes, awaiting signature.", files:[], log: mkLog([{ type:"stage", text:"Stage changed: 1st Mtg Complete → 2nd Mtg Scheduled", time:"Feb 20, 2026", by:"System" }]) },
  { id:17, name:"Eli Warren",     recruiter:"James D.", source:"Network",          location:"Orem",    age:24, phone:"(801) 555-1496", email:"eli.warren@gmail.com",      dateAdded:"Dec 30, 2025", daysNoUpdate:12, stage:"mtg2_sched", campaigns:[],                            notes:"", files:[], log: mkLog([{ type:"stage", text:"Stage changed: 1st Mtg Complete → 2nd Mtg Scheduled", time:"Feb 18, 2026", by:"System" }]) },
  { id:18, name:"Ryan Voss",      recruiter:"Peter N.", source:"Referral",         location:"Boise",   age:23, phone:"(208) 555-1507", email:"ryan.voss@gmail.com",       dateAdded:"Dec 20, 2025", daysNoUpdate:1,  stage:"mtg2_done",  campaigns:["Referral Wave"],             notes:"Starts Feb 3.", files:[], log: mkLog([{ type:"stage", text:"Stage changed: 2nd Mtg Scheduled → 2nd Mtg Complete", time:"Feb 22, 2026", by:"System" }]) },
  { id:19, name:"Tanner Blake",   recruiter:"Sarah M.", source:"Social Media",     location:"Phoenix", age:22, phone:"(602) 555-1618", email:"tanner.blake@gmail.com",    dateAdded:"Dec 25, 2025", daysNoUpdate:4,  stage:"start_date", campaigns:["Spring Push"],               notes:"", files:[], log: mkLog([{ type:"stage", text:"Stage changed: → Start Date", time:"Feb 23, 2026", by:"System" }]) },
  { id:20, name:"Wyatt Dunn",     recruiter:"James D.", source:"Referral",         location:"Orem",    age:22, phone:"(801) 555-1729", email:"wyatt.dunn@gmail.com",      dateAdded:"Dec 22, 2025", daysNoUpdate:2,  stage:"bootcamp_in",campaigns:["Q1 Orem"],                   notes:"", files:[], log: mkLog([{ type:"stage", text:"Stage changed: → In Bootcamp", time:"Feb 24, 2026", by:"System" }]) },
  { id:21, name:"Logan Pierce",   recruiter:"Peter N.", source:"Network",          location:"Boise",   age:23, phone:"(208) 555-1830", email:"logan.pierce@gmail.com",    dateAdded:"Dec 18, 2025", daysNoUpdate:0,  stage:"bootcamp_out",campaigns:[],                           notes:"", files:[], log: mkLog([{ type:"stage", text:"Stage changed: → Finished Bootcamp", time:"Feb 26, 2026", by:"System" }]) },
  { id:22, name:"Mason Ford",     recruiter:"Sarah M.", source:"Referral",         location:"Phoenix", age:24, phone:"(602) 555-1941", email:"mason.ford@gmail.com",      dateAdded:"Dec 15, 2025", daysNoUpdate:15, stage:"active",     campaigns:["Spring Push"],               notes:"", files:[], log: mkLog([{ type:"stage", text:"Stage changed: → Active", time:"Feb 10, 2026", by:"System" }]) },
  { id:23, name:"Hunter Cross",   recruiter:"James D.", source:"Shoulder Tapping", location:"Orem",    age:22, phone:"(801) 555-2052", email:"hunter.cross@gmail.com",    dateAdded:"Dec 12, 2025", daysNoUpdate:9,  stage:"followup",   campaigns:[],                            notes:"", files:[], log: mkLog([{ type:"stage", text:"Stage changed: → Following Up", time:"Feb 15, 2026", by:"System" }]) },
  { id:24, name:"Jake Norris",    recruiter:"Peter N.", source:"Other",            location:"Boise",   age:26, phone:"(208) 555-2163", email:"jake.norris@gmail.com",     dateAdded:"Dec 10, 2025", daysNoUpdate:21, stage:"lost",       campaigns:["Lost - Quarterly Follow-Up"],                            notes:"Went with another company.", files:[], log: mkLog([{ type:"stage", text:"Stage changed: → Lost", time:"Feb 5, 2026", by:"System" }]) },
  { id:100, name:"Christian Brown", recruiter:"James D.", source:"Network", location:"Orem", age:29, phone:"(801) 555-5012", email:"christian.brown@yahoo.com", dateAdded:"Sep 3, 2026", daysNoUpdate:23, stage:"lead", campaigns:["Summer Trainings"], notes:"Needs follow-up after initial contact.", files:[], log: mkLog([{ type:"stage", text:"Stage changed: → Lead", time:"8:15 AM, 2/8/26", by:"System" }]) },
  { id:101, name:"Addison Hughes", recruiter:"James D.", source:"Referral", location:"Orem", age:23, phone:"(801) 555-1106", email:"addison.hughes@yahoo.com", dateAdded:"Apr 25, 2026", daysNoUpdate:4, stage:"mtg1_sched", campaigns:["Topgolf Invite List", "Lost - Quarterly Follow-Up"], notes:"", files:[], log: mkLog([{ type:"stage", text:"Stage changed: → Mtg1 Sched", time:"9:00 AM, 2/18/26", by:"System" }]) },
  { id:102, name:"Landon Lund", recruiter:"Eli W.", source:"Social Media", location:"Orem", age:28, phone:"(801) 555-2291", email:"landon.lund@icloud.com", dateAdded:"Jun 19, 2026", daysNoUpdate:28, stage:"lost", campaigns:[], notes:"Has prior sales experience.", files:[], log: mkLog([{ type:"stage", text:"Stage changed: → Lost", time:"9:00 AM, 1/28/26", by:"System" }]) },
  { id:103, name:"Nathan Murphy", recruiter:"Eli W.", source:"Referral", location:"Orem", age:24, phone:"(801) 555-8428", email:"nathan.murphy@yahoo.com", dateAdded:"Apr 22, 2026", daysNoUpdate:11, stage:"lead", campaigns:[], notes:"", files:[], log: mkLog([{ type:"stage", text:"Stage changed: → Lead", time:"8:15 AM, 1/6/26", by:"System" }]) },
  { id:104, name:"Brooklyn Murphy", recruiter:"Eli W.", source:"Social Media", location:"Orem", age:22, phone:"(801) 555-4598", email:"brooklyn.murphy@yahoo.com", dateAdded:"Jan 26, 2026", daysNoUpdate:26, stage:"lead", campaigns:[], notes:"Needs follow-up after initial contact.", files:[], log: mkLog([{ type:"stage", text:"Stage changed: → Lead", time:"9:15 AM, 2/13/26", by:"System" }]) },
  { id:105, name:"Savannah Allen", recruiter:"James D.", source:"Referral", location:"Orem", age:23, phone:"(801) 555-3287", email:"savannah.allen@yahoo.com", dateAdded:"Oct 14, 2026", daysNoUpdate:23, stage:"active", campaigns:[], notes:"", files:[], log: mkLog([{ type:"stage", text:"Stage changed: → Active", time:"8:45 AM, 1/25/26", by:"System" }]) },
  { id:106, name:"Sebastian Christensen", recruiter:"Eli W.", source:"Network", location:"Orem", age:25, phone:"(801) 555-3504", email:"sebastian.christensen@gmail.com", dateAdded:"Feb 13, 2026", daysNoUpdate:19, stage:"lost", campaigns:[], notes:"", files:[], log: mkLog([{ type:"stage", text:"Stage changed: → Lost", time:"9:00 AM, 1/22/26", by:"System" }]) },
  { id:107, name:"Megan Dunn", recruiter:"James D.", source:"Social Media", location:"Orem", age:26, phone:"(801) 555-6573", email:"megan.dunn@yahoo.com", dateAdded:"Dec 24, 2026", daysNoUpdate:0, stage:"lead", campaigns:[], notes:"", files:[], log: mkLog([{ type:"stage", text:"Stage changed: → Lead", time:"8:30 AM, 1/5/26", by:"System" }]) },
  { id:108, name:"Mia Cruz", recruiter:"Eli W.", source:"Other", location:"Orem", age:24, phone:"(801) 555-9837", email:"mia.cruz@outlook.com", dateAdded:"Jan 4, 2026", daysNoUpdate:15, stage:"followup", campaigns:[], notes:"", files:[], log: mkLog([{ type:"stage", text:"Stage changed: → Followup", time:"9:15 AM, 1/8/26", by:"System" }]) },
  { id:109, name:"Kaitlyn Anderson", recruiter:"James D.", source:"Other", location:"Orem", age:21, phone:"(801) 555-8962", email:"kaitlyn.anderson@gmail.com", dateAdded:"Nov 16, 2025", daysNoUpdate:4, stage:"active", campaigns:[], notes:"", files:[], log: mkLog([{ type:"stage", text:"Stage changed: → Active", time:"9:15 AM, 1/23/26", by:"System" }]) },
  { id:110, name:"Crew Richardson", recruiter:"Eli W.", source:"Shoulder Tapping", location:"Orem", age:22, phone:"(801) 555-8177", email:"crew.richardson@yahoo.com", dateAdded:"Jun 1, 2026", daysNoUpdate:2, stage:"contacted", campaigns:[], notes:"Met at a local event. Seemed interested.", files:[], log: mkLog([{ type:"stage", text:"Stage changed: → Contacted", time:"8:00 AM, 1/28/26", by:"System" }]) },
  { id:111, name:"Greyson Taylor", recruiter:"Eli W.", source:"Shoulder Tapping", location:"Orem", age:21, phone:"(801) 555-5562", email:"greyson.taylor@outlook.com", dateAdded:"Oct 19, 2026", daysNoUpdate:23, stage:"active", campaigns:["Q1 Orem", "Spring Push"], notes:"Referred by a current rep. Strong background.", files:[], log: mkLog([{ type:"stage", text:"Stage changed: → Active", time:"9:30 AM, 2/14/26", by:"System" }]) },
  { id:112, name:"Claire Christensen", recruiter:"James D.", source:"Social Media", location:"Orem", age:20, phone:"(801) 555-2612", email:"claire.christensen@gmail.com", dateAdded:"Apr 7, 2026", daysNoUpdate:7, stage:"mtg1_sched", campaigns:["Lost - Quarterly Follow-Up"], notes:"", files:[], log: mkLog([{ type:"stage", text:"Stage changed: → Mtg1 Sched", time:"8:45 AM, 1/2/26", by:"System" }]) },
  { id:113, name:"Tiffany Bishop", recruiter:"James D.", source:"Network", location:"Orem", age:26, phone:"(801) 555-2528", email:"tiffany.bishop@gmail.com", dateAdded:"Jul 2, 2026", daysNoUpdate:6, stage:"bootcamp_in", campaigns:[], notes:"", files:[], log: mkLog([{ type:"stage", text:"Stage changed: → Bootcamp In", time:"9:45 AM, 2/14/26", by:"System" }]) },
  { id:114, name:"Brooke Webb", recruiter:"James D.", source:"Social Media", location:"Orem", age:28, phone:"(801) 555-3536", email:"brooke.webb@icloud.com", dateAdded:"Sep 2, 2026", daysNoUpdate:23, stage:"lead", campaigns:["IG Blitz Jan", "Q1 Orem"], notes:"Asked good questions about comp plan.", files:[], log: mkLog([{ type:"stage", text:"Stage changed: → Lead", time:"8:15 AM, 1/20/26", by:"System" }]) },
  { id:115, name:"Michael Holt", recruiter:"James D.", source:"Other", location:"Orem", age:22, phone:"(801) 555-7615", email:"michael.holt@outlook.com", dateAdded:"Oct 2, 2026", daysNoUpdate:18, stage:"followup", campaigns:[], notes:"", files:[], log: mkLog([{ type:"stage", text:"Stage changed: → Followup", time:"9:30 AM, 1/22/26", by:"System" }]) },
  { id:116, name:"Daxton Hall", recruiter:"James D.", source:"Referral", location:"Orem", age:26, phone:"(801) 555-7484", email:"daxton.hall@yahoo.com", dateAdded:"Feb 1, 2026", daysNoUpdate:10, stage:"mtg1_sched", campaigns:[], notes:"", files:[], log: mkLog([{ type:"stage", text:"Stage changed: → Mtg1 Sched", time:"8:00 AM, 1/17/26", by:"System" }]) },
  { id:117, name:"Grant Thompson", recruiter:"James D.", source:"Social Media", location:"Orem", age:26, phone:"(801) 555-2127", email:"grant.thompson@yahoo.com", dateAdded:"Sep 23, 2026", daysNoUpdate:26, stage:"lead", campaigns:[], notes:"", files:[], log: mkLog([{ type:"stage", text:"Stage changed: → Lead", time:"8:30 AM, 1/5/26", by:"System" }]) },
  { id:118, name:"Grant Harris", recruiter:"Sarah M.", source:"Social Media", location:"Orem", age:24, phone:"(801) 555-3546", email:"grant.harris@gmail.com", dateAdded:"Nov 21, 2026", daysNoUpdate:6, stage:"contacted", campaigns:[], notes:"Met at a local event. Seemed interested.", files:[], log: mkLog([{ type:"stage", text:"Stage changed: → Contacted", time:"8:45 AM, 2/2/26", by:"System" }]) },
  { id:119, name:"Liam Morris", recruiter:"James D.", source:"Referral", location:"Orem", age:25, phone:"(801) 555-5291", email:"liam.morris@outlook.com", dateAdded:"Jan 4, 2026", daysNoUpdate:17, stage:"active", campaigns:[], notes:"", files:[], log: mkLog([{ type:"stage", text:"Stage changed: → Active", time:"8:00 AM, 2/19/26", by:"System" }]) },
  { id:120, name:"Kylie Allen", recruiter:"James D.", source:"Social Media", location:"Orem", age:24, phone:"(801) 555-3088", email:"kylie.allen@icloud.com", dateAdded:"Nov 8, 2025", daysNoUpdate:6, stage:"lead", campaigns:[], notes:"", files:[], log: mkLog([{ type:"stage", text:"Stage changed: → Lead", time:"9:15 AM, 1/28/26", by:"System" }]) },
  { id:121, name:"Gavin Holman", recruiter:"James D.", source:"Network", location:"Orem", age:25, phone:"(801) 555-7755", email:"gavin.holman@outlook.com", dateAdded:"Nov 28, 2025", daysNoUpdate:25, stage:"mtg1_sched", campaigns:[], notes:"", files:[], log: mkLog([{ type:"stage", text:"Stage changed: → Mtg1 Sched", time:"8:45 AM, 1/28/26", by:"System" }]) },
  { id:122, name:"Kaylee Nelson", recruiter:"Sarah M.", source:"Social Media", location:"Orem", age:22, phone:"(801) 555-8541", email:"kaylee.nelson@outlook.com", dateAdded:"Nov 7, 2026", daysNoUpdate:0, stage:"contacted", campaigns:[], notes:"", files:[], log: mkLog([{ type:"stage", text:"Stage changed: → Contacted", time:"9:30 AM, 2/22/26", by:"System" }]) },
  { id:123, name:"Megan Morris", recruiter:"Sarah M.", source:"Network", location:"Orem", age:19, phone:"(801) 555-2889", email:"megan.morris@gmail.com", dateAdded:"Oct 14, 2026", daysNoUpdate:3, stage:"contacted", campaigns:[], notes:"", files:[], log: mkLog([{ type:"stage", text:"Stage changed: → Contacted", time:"8:45 AM, 1/9/26", by:"System" }]) },
  { id:124, name:"Benjamin Blake", recruiter:"Eli W.", source:"Other", location:"Orem", age:29, phone:"(801) 555-1027", email:"benjamin.blake@icloud.com", dateAdded:"Dec 24, 2025", daysNoUpdate:23, stage:"active", campaigns:[], notes:"Returned missionary. Coachable and motivated.", files:[], log: mkLog([{ type:"stage", text:"Stage changed: → Active", time:"9:00 AM, 2/17/26", by:"System" }]) },
  { id:125, name:"Crew Jordan", recruiter:"Sarah M.", source:"Referral", location:"Orem", age:21, phone:"(801) 555-6344", email:"crew.jordan@icloud.com", dateAdded:"Jul 22, 2026", daysNoUpdate:6, stage:"active", campaigns:[], notes:"", files:[], log: mkLog([{ type:"stage", text:"Stage changed: → Active", time:"9:45 AM, 1/10/26", by:"System" }]) },
  { id:126, name:"Parker Green", recruiter:"Sarah M.", source:"Social Media", location:"Orem", age:22, phone:"(801) 555-6279", email:"parker.green@icloud.com", dateAdded:"Aug 26, 2026", daysNoUpdate:16, stage:"lost", campaigns:[], notes:"Needs follow-up after initial contact.", files:[], log: mkLog([{ type:"stage", text:"Stage changed: → Lost", time:"9:00 AM, 1/22/26", by:"System" }]) },
  { id:127, name:"Crew Nelson", recruiter:"James D.", source:"Network", location:"Orem", age:28, phone:"(801) 555-3414", email:"crew.nelson@outlook.com", dateAdded:"Feb 15, 2026", daysNoUpdate:27, stage:"bootcamp_in", campaigns:[], notes:"", files:[], log: mkLog([{ type:"stage", text:"Stage changed: → Bootcamp In", time:"9:45 AM, 2/8/26", by:"System" }]) },
  { id:128, name:"Jeremiah Shaw", recruiter:"Sarah M.", source:"Network", location:"Orem", age:27, phone:"(801) 555-2746", email:"jeremiah.shaw@gmail.com", dateAdded:"Jan 18, 2026", daysNoUpdate:14, stage:"lost", campaigns:[], notes:"Connected via Instagram. No response yet.", files:[], log: mkLog([{ type:"stage", text:"Stage changed: → Lost", time:"9:30 AM, 2/20/26", by:"System" }]) },
  { id:129, name:"Sydney Ward", recruiter:"Eli W.", source:"Referral", location:"Orem", age:23, phone:"(801) 555-3607", email:"sydney.ward@icloud.com", dateAdded:"Apr 27, 2026", daysNoUpdate:24, stage:"start_date", campaigns:[], notes:"", files:[], log: mkLog([{ type:"stage", text:"Stage changed: → Start Date", time:"8:30 AM, 2/3/26", by:"System" }]) },
  { id:130, name:"Parker Hall", recruiter:"Sarah M.", source:"Referral", location:"Orem", age:21, phone:"(801) 555-6502", email:"parker.hall@yahoo.com", dateAdded:"Apr 13, 2026", daysNoUpdate:4, stage:"lead", campaigns:[], notes:"Works full-time but open to switching.", files:[], log: mkLog([{ type:"stage", text:"Stage changed: → Lead", time:"9:45 AM, 2/2/26", by:"System" }]) },
  { id:131, name:"Kyle Knight", recruiter:"Eli W.", source:"Other", location:"Orem", age:28, phone:"(801) 555-7381", email:"kyle.knight@icloud.com", dateAdded:"Aug 1, 2026", daysNoUpdate:12, stage:"lead", campaigns:[], notes:"", files:[], log: mkLog([{ type:"stage", text:"Stage changed: → Lead", time:"9:15 AM, 2/8/26", by:"System" }]) },
  { id:132, name:"Preston Peterson", recruiter:"Sarah M.", source:"Social Media", location:"Orem", age:25, phone:"(801) 555-1475", email:"preston.peterson@icloud.com", dateAdded:"Mar 27, 2026", daysNoUpdate:23, stage:"lost", campaigns:[], notes:"", files:[], log: mkLog([{ type:"stage", text:"Stage changed: → Lost", time:"8:45 AM, 1/3/26", by:"System" }]) },
  { id:133, name:"Layla Young", recruiter:"James D.", source:"Social Media", location:"Orem", age:22, phone:"(801) 555-3977", email:"layla.young@icloud.com", dateAdded:"Jun 11, 2026", daysNoUpdate:14, stage:"mtg1_sched", campaigns:[], notes:"", files:[], log: mkLog([{ type:"stage", text:"Stage changed: → Mtg1 Sched", time:"9:30 AM, 1/16/26", by:"System" }]) },
  { id:134, name:"Logan Voss", recruiter:"James D.", source:"Referral", location:"Orem", age:19, phone:"(801) 555-6733", email:"logan.voss@gmail.com", dateAdded:"Jan 8, 2026", daysNoUpdate:24, stage:"lost", campaigns:[], notes:"", files:[], log: mkLog([{ type:"stage", text:"Stage changed: → Lost", time:"8:15 AM, 2/22/26", by:"System" }]) },
  { id:135, name:"Eli Powell", recruiter:"Eli W.", source:"Social Media", location:"Orem", age:21, phone:"(801) 555-8619", email:"eli.powell@outlook.com", dateAdded:"Oct 24, 2026", daysNoUpdate:19, stage:"mtg1_done", campaigns:[], notes:"College athlete. Very competitive.", files:[], log: mkLog([{ type:"stage", text:"Stage changed: → Mtg1 Done", time:"8:00 AM, 2/19/26", by:"System" }]) },
  { id:136, name:"Charlotte Cooper", recruiter:"Eli W.", source:"Referral", location:"Orem", age:22, phone:"(801) 555-2245", email:"charlotte.cooper@outlook.com", dateAdded:"Dec 25, 2026", daysNoUpdate:3, stage:"lost", campaigns:[], notes:"", files:[], log: mkLog([{ type:"stage", text:"Stage changed: → Lost", time:"8:00 AM, 2/18/26", by:"System" }]) },
  { id:137, name:"Layla Webb", recruiter:"Eli W.", source:"Shoulder Tapping", location:"Orem", age:25, phone:"(801) 555-2129", email:"layla.webb@yahoo.com", dateAdded:"Aug 4, 2026", daysNoUpdate:26, stage:"lead", campaigns:[], notes:"", files:[], log: mkLog([{ type:"stage", text:"Stage changed: → Lead", time:"9:15 AM, 2/6/26", by:"System" }]) },
  { id:138, name:"Kelsey Shaw", recruiter:"Sarah M.", source:"Shoulder Tapping", location:"Orem", age:23, phone:"(801) 555-9817", email:"kelsey.shaw@yahoo.com", dateAdded:"Apr 27, 2026", daysNoUpdate:10, stage:"followup", campaigns:[], notes:"", files:[], log: mkLog([{ type:"stage", text:"Stage changed: → Followup", time:"9:45 AM, 2/1/26", by:"System" }]) },
  { id:139, name:"Allison Hunter", recruiter:"Sarah M.", source:"Network", location:"Orem", age:24, phone:"(801) 555-3979", email:"allison.hunter@yahoo.com", dateAdded:"Oct 23, 2026", daysNoUpdate:8, stage:"contacted", campaigns:[], notes:"", files:[], log: mkLog([{ type:"stage", text:"Stage changed: → Contacted", time:"8:00 AM, 1/24/26", by:"System" }]) },
  { id:140, name:"Victoria Sanders", recruiter:"Eli W.", source:"Referral", location:"Orem", age:19, phone:"(801) 555-8800", email:"victoria.sanders@outlook.com", dateAdded:"May 8, 2026", daysNoUpdate:2, stage:"start_date", campaigns:[], notes:"", files:[], log: mkLog([{ type:"stage", text:"Stage changed: → Start Date", time:"9:45 AM, 2/14/26", by:"System" }]) },
  { id:141, name:"Shelby Morris", recruiter:"Sarah M.", source:"Social Media", location:"Orem", age:20, phone:"(801) 555-8434", email:"shelby.morris@yahoo.com", dateAdded:"Apr 11, 2026", daysNoUpdate:23, stage:"contacted", campaigns:[], notes:"", files:[], log: mkLog([{ type:"stage", text:"Stage changed: → Contacted", time:"8:15 AM, 1/24/26", by:"System" }]) },
  { id:142, name:"Hailey Roberts", recruiter:"James D.", source:"Social Media", location:"Orem", age:21, phone:"(801) 555-2647", email:"hailey.roberts@yahoo.com", dateAdded:"Jan 23, 2026", daysNoUpdate:9, stage:"mtg1_done", campaigns:[], notes:"", files:[], log: mkLog([{ type:"stage", text:"Stage changed: → Mtg1 Done", time:"9:15 AM, 2/4/26", by:"System" }]) },
  { id:143, name:"Mason Long", recruiter:"Sarah M.", source:"Social Media", location:"Orem", age:19, phone:"(801) 555-8690", email:"mason.long@yahoo.com", dateAdded:"Aug 4, 2026", daysNoUpdate:8, stage:"lead", campaigns:[], notes:"Met at a local event. Seemed interested.", files:[], log: mkLog([{ type:"stage", text:"Stage changed: → Lead", time:"8:15 AM, 2/3/26", by:"System" }]) },
  { id:144, name:"Mitchell Martin", recruiter:"Eli W.", source:"Social Media", location:"Orem", age:23, phone:"(801) 555-4697", email:"mitchell.martin@icloud.com", dateAdded:"Oct 14, 2026", daysNoUpdate:27, stage:"start_date", campaigns:[], notes:"Referred by a current rep. Strong background.", files:[], log: mkLog([{ type:"stage", text:"Stage changed: → Start Date", time:"8:15 AM, 2/22/26", by:"System" }]) },
  { id:145, name:"Wyatt Wright", recruiter:"Eli W.", source:"Network", location:"Orem", age:25, phone:"(801) 555-3847", email:"wyatt.wright@outlook.com", dateAdded:"Dec 20, 2026", daysNoUpdate:14, stage:"lead", campaigns:[], notes:"College athlete. Very competitive.", files:[], log: mkLog([{ type:"stage", text:"Stage changed: → Lead", time:"9:00 AM, 1/9/26", by:"System" }]) },
  { id:146, name:"Derek Ward", recruiter:"James D.", source:"Shoulder Tapping", location:"Orem", age:21, phone:"(801) 555-9922", email:"derek.ward@gmail.com", dateAdded:"Jan 6, 2026", daysNoUpdate:2, stage:"contacted", campaigns:[], notes:"", files:[], log: mkLog([{ type:"stage", text:"Stage changed: → Contacted", time:"9:45 AM, 1/15/26", by:"System" }]) },
  { id:147, name:"Knox Ford", recruiter:"Eli W.", source:"Shoulder Tapping", location:"Orem", age:20, phone:"(801) 555-5460", email:"knox.ford@icloud.com", dateAdded:"Jan 14, 2026", daysNoUpdate:19, stage:"start_date", campaigns:[], notes:"Has prior sales experience.", files:[], log: mkLog([{ type:"stage", text:"Stage changed: → Start Date", time:"8:30 AM, 1/25/26", by:"System" }]) },
  { id:148, name:"Nicholas Brooks", recruiter:"James D.", source:"Other", location:"Orem", age:29, phone:"(801) 555-5557", email:"nicholas.brooks@icloud.com", dateAdded:"Aug 3, 2026", daysNoUpdate:26, stage:"mtg2_done", campaigns:[], notes:"", files:[], log: mkLog([{ type:"stage", text:"Stage changed: → Mtg2 Done", time:"8:15 AM, 2/14/26", by:"System" }]) },
  { id:149, name:"Allison Turner", recruiter:"Sarah M.", source:"Network", location:"Orem", age:24, phone:"(801) 555-1601", email:"allison.turner@icloud.com", dateAdded:"Jul 28, 2026", daysNoUpdate:3, stage:"contacted", campaigns:[], notes:"", files:[], log: mkLog([{ type:"stage", text:"Stage changed: → Contacted", time:"9:00 AM, 1/17/26", by:"System" }]) },
  { id:150, name:"Ava Foster", recruiter:"James D.", source:"Network", location:"Orem", age:21, phone:"(801) 555-8242", email:"ava.foster@icloud.com", dateAdded:"May 15, 2026", daysNoUpdate:29, stage:"active", campaigns:["Referral Wave"], notes:"Asked good questions about comp plan.", files:[], log: mkLog([{ type:"stage", text:"Stage changed: → Active", time:"8:45 AM, 1/8/26", by:"System" }]) },
  { id:151, name:"Eli Watson", recruiter:"Sarah M.", source:"Other", location:"Orem", age:27, phone:"(801) 555-3522", email:"eli.watson@gmail.com", dateAdded:"May 14, 2026", daysNoUpdate:22, stage:"mtg1_sched", campaigns:[], notes:"Asked good questions about comp plan.", files:[], log: mkLog([{ type:"stage", text:"Stage changed: → Mtg1 Sched", time:"8:45 AM, 1/20/26", by:"System" }]) },
  { id:152, name:"Paige Voss", recruiter:"Sarah M.", source:"Referral", location:"Orem", age:24, phone:"(801) 555-2143", email:"paige.voss@outlook.com", dateAdded:"Sep 9, 2026", daysNoUpdate:29, stage:"mtg2_done", campaigns:[], notes:"Needs follow-up after initial contact.", files:[], log: mkLog([{ type:"stage", text:"Stage changed: → Mtg2 Done", time:"9:15 AM, 2/18/26", by:"System" }]) },
  { id:153, name:"Hailey Reed", recruiter:"Sarah M.", source:"Shoulder Tapping", location:"Orem", age:22, phone:"(801) 555-9903", email:"hailey.reed@yahoo.com", dateAdded:"Apr 19, 2026", daysNoUpdate:22, stage:"mtg1_sched", campaigns:["Topgolf Invite List", "Lost - Quarterly Follow-Up"], notes:"", files:[], log: mkLog([{ type:"stage", text:"Stage changed: → Mtg1 Sched", time:"9:45 AM, 1/16/26", by:"System" }]) },
  { id:154, name:"Elijah Thompson", recruiter:"Sarah M.", source:"Network", location:"Orem", age:19, phone:"(801) 555-2644", email:"elijah.thompson@yahoo.com", dateAdded:"Mar 14, 2026", daysNoUpdate:23, stage:"start_date", campaigns:["Lost - Quarterly Follow-Up", "IG Blitz Jan"], notes:"", files:[], log: mkLog([{ type:"stage", text:"Stage changed: → Start Date", time:"8:30 AM, 2/11/26", by:"System" }]) },
  { id:155, name:"Avery Sorensen", recruiter:"James D.", source:"Shoulder Tapping", location:"Orem", age:22, phone:"(801) 555-2121", email:"avery.sorensen@gmail.com", dateAdded:"Feb 14, 2026", daysNoUpdate:23, stage:"mtg1_sched", campaigns:[], notes:"", files:[], log: mkLog([{ type:"stage", text:"Stage changed: → Mtg1 Sched", time:"8:45 AM, 1/23/26", by:"System" }]) },
  { id:156, name:"Cash Nielsen", recruiter:"Sarah M.", source:"Referral", location:"Orem", age:24, phone:"(801) 555-1753", email:"cash.nielsen@gmail.com", dateAdded:"Jul 5, 2026", daysNoUpdate:11, stage:"mtg1_sched", campaigns:[], notes:"", files:[], log: mkLog([{ type:"stage", text:"Stage changed: → Mtg1 Sched", time:"8:15 AM, 1/3/26", by:"System" }]) },
  { id:157, name:"Amelia Foster", recruiter:"Eli W.", source:"Network", location:"Orem", age:29, phone:"(801) 555-9153", email:"amelia.foster@outlook.com", dateAdded:"Aug 9, 2026", daysNoUpdate:8, stage:"start_date", campaigns:[], notes:"", files:[], log: mkLog([{ type:"stage", text:"Stage changed: → Start Date", time:"9:15 AM, 1/15/26", by:"System" }]) },
  { id:158, name:"Cruz Hughes", recruiter:"Eli W.", source:"Social Media", location:"Orem", age:22, phone:"(801) 555-7951", email:"cruz.hughes@yahoo.com", dateAdded:"Aug 4, 2026", daysNoUpdate:12, stage:"mtg1_sched", campaigns:[], notes:"", files:[], log: mkLog([{ type:"stage", text:"Stage changed: → Mtg1 Sched", time:"9:30 AM, 1/27/26", by:"System" }]) },
  { id:159, name:"Emily Roberts", recruiter:"Eli W.", source:"Referral", location:"Orem", age:22, phone:"(801) 555-1803", email:"emily.roberts@gmail.com", dateAdded:"Jun 8, 2026", daysNoUpdate:19, stage:"mtg1_sched", campaigns:[], notes:"", files:[], log: mkLog([{ type:"stage", text:"Stage changed: → Mtg1 Sched", time:"8:00 AM, 1/10/26", by:"System" }]) },
  { id:160, name:"Natalie Jones", recruiter:"James D.", source:"Other", location:"Orem", age:25, phone:"(801) 555-3153", email:"natalie.jones@yahoo.com", dateAdded:"Apr 5, 2026", daysNoUpdate:5, stage:"mtg1_sched", campaigns:[], notes:"", files:[], log: mkLog([{ type:"stage", text:"Stage changed: → Mtg1 Sched", time:"8:30 AM, 2/26/26", by:"System" }]) },
  { id:161, name:"Beau Voss", recruiter:"Sarah M.", source:"Other", location:"Orem", age:22, phone:"(801) 555-2886", email:"beau.voss@yahoo.com", dateAdded:"Nov 24, 2026", daysNoUpdate:27, stage:"lead", campaigns:[], notes:"", files:[], log: mkLog([{ type:"stage", text:"Stage changed: → Lead", time:"9:00 AM, 2/1/26", by:"System" }]) },
  { id:162, name:"Grant Henderson", recruiter:"Sarah M.", source:"Referral", location:"Orem", age:23, phone:"(801) 555-8451", email:"grant.henderson@gmail.com", dateAdded:"Jul 27, 2026", daysNoUpdate:18, stage:"lost", campaigns:["Spring Push"], notes:"Asked good questions about comp plan.", files:[], log: mkLog([{ type:"stage", text:"Stage changed: → Lost", time:"9:15 AM, 1/21/26", by:"System" }]) },
  { id:163, name:"Brooklyn Petersen", recruiter:"James D.", source:"Network", location:"Orem", age:23, phone:"(801) 555-7689", email:"brooklyn.petersen@yahoo.com", dateAdded:"Feb 4, 2026", daysNoUpdate:15, stage:"lead", campaigns:[], notes:"Friend of a current rep. Easy intro.", files:[], log: mkLog([{ type:"stage", text:"Stage changed: → Lead", time:"9:45 AM, 1/14/26", by:"System" }]) },
  { id:164, name:"Nathan Knight", recruiter:"Sarah M.", source:"Network", location:"Orem", age:22, phone:"(801) 555-7686", email:"nathan.knight@icloud.com", dateAdded:"Aug 8, 2026", daysNoUpdate:14, stage:"mtg1_done", campaigns:["IG Blitz Jan", "Referral Wave"], notes:"", files:[], log: mkLog([{ type:"stage", text:"Stage changed: → Mtg1 Done", time:"9:30 AM, 1/4/26", by:"System" }]) },
  { id:165, name:"Aubrey Thomas", recruiter:"James D.", source:"Referral", location:"Orem", age:21, phone:"(801) 555-1349", email:"aubrey.thomas@outlook.com", dateAdded:"Oct 7, 2026", daysNoUpdate:25, stage:"contacted", campaigns:[], notes:"", files:[], log: mkLog([{ type:"stage", text:"Stage changed: → Contacted", time:"8:15 AM, 2/25/26", by:"System" }]) },
  { id:166, name:"Jeremiah Merrill", recruiter:"James D.", source:"Other", location:"Orem", age:23, phone:"(801) 555-5542", email:"jeremiah.merrill@gmail.com", dateAdded:"Mar 4, 2026", daysNoUpdate:25, stage:"active", campaigns:["Q1 Orem", "Summer Trainings"], notes:"", files:[], log: mkLog([{ type:"stage", text:"Stage changed: → Active", time:"8:15 AM, 2/2/26", by:"System" }]) },
  { id:167, name:"Cameron Warren", recruiter:"James D.", source:"Referral", location:"Orem", age:26, phone:"(801) 555-9619", email:"cameron.warren@icloud.com", dateAdded:"Jun 17, 2026", daysNoUpdate:24, stage:"bootcamp_in", campaigns:[], notes:"Needs follow-up after initial contact.", files:[], log: mkLog([{ type:"stage", text:"Stage changed: → Bootcamp In", time:"8:30 AM, 2/21/26", by:"System" }]) },
  { id:168, name:"Lucas Davis", recruiter:"Sarah M.", source:"Referral", location:"Orem", age:26, phone:"(801) 555-7580", email:"lucas.davis@icloud.com", dateAdded:"Feb 11, 2026", daysNoUpdate:2, stage:"bootcamp_in", campaigns:["IG Blitz Jan", "Referral Wave"], notes:"", files:[], log: mkLog([{ type:"stage", text:"Stage changed: → Bootcamp In", time:"9:45 AM, 2/15/26", by:"System" }]) },
  { id:169, name:"Sydney Butler", recruiter:"Eli W.", source:"Network", location:"Orem", age:29, phone:"(801) 555-2624", email:"sydney.butler@icloud.com", dateAdded:"Sep 24, 2026", daysNoUpdate:28, stage:"lost", campaigns:[], notes:"", files:[], log: mkLog([{ type:"stage", text:"Stage changed: → Lost", time:"9:30 AM, 2/13/26", by:"System" }]) },
  { id:170, name:"Grace Mackay", recruiter:"Sarah M.", source:"Social Media", location:"Orem", age:24, phone:"(801) 555-6120", email:"grace.mackay@gmail.com", dateAdded:"Mar 22, 2026", daysNoUpdate:30, stage:"contacted", campaigns:["Topgolf Invite List"], notes:"", files:[], log: mkLog([{ type:"stage", text:"Stage changed: → Contacted", time:"9:15 AM, 1/19/26", by:"System" }]) },
  { id:171, name:"Courtney Perry", recruiter:"Sarah M.", source:"Social Media", location:"Orem", age:25, phone:"(801) 555-3002", email:"courtney.perry@yahoo.com", dateAdded:"Dec 2, 2026", daysNoUpdate:27, stage:"lost", campaigns:[], notes:"", files:[], log: mkLog([{ type:"stage", text:"Stage changed: → Lost", time:"8:15 AM, 2/8/26", by:"System" }]) },
  { id:172, name:"Hunter Reed", recruiter:"Sarah M.", source:"Shoulder Tapping", location:"Orem", age:27, phone:"(801) 555-2882", email:"hunter.reed@yahoo.com", dateAdded:"Oct 20, 2026", daysNoUpdate:24, stage:"mtg2_done", campaigns:[], notes:"", files:[], log: mkLog([{ type:"stage", text:"Stage changed: → Mtg2 Done", time:"9:00 AM, 1/9/26", by:"System" }]) },
  { id:173, name:"Crew Rasmussen", recruiter:"James D.", source:"Network", location:"Orem", age:28, phone:"(801) 555-6751", email:"crew.rasmussen@yahoo.com", dateAdded:"Jul 3, 2026", daysNoUpdate:21, stage:"lead", campaigns:[], notes:"", files:[], log: mkLog([{ type:"stage", text:"Stage changed: → Lead", time:"8:15 AM, 2/14/26", by:"System" }]) },
  { id:174, name:"Aubrey Rogers", recruiter:"Sarah M.", source:"Referral", location:"Orem", age:28, phone:"(801) 555-7062", email:"aubrey.rogers@outlook.com", dateAdded:"Jan 5, 2026", daysNoUpdate:2, stage:"followup", campaigns:[], notes:"Referred by a current rep. Strong background.", files:[], log: mkLog([{ type:"stage", text:"Stage changed: → Followup", time:"9:45 AM, 2/16/26", by:"System" }]) },
  { id:175, name:"Riley Howard", recruiter:"Eli W.", source:"Network", location:"Orem", age:20, phone:"(801) 555-4531", email:"riley.howard@yahoo.com", dateAdded:"Nov 22, 2026", daysNoUpdate:9, stage:"mtg2_done", campaigns:[], notes:"", files:[], log: mkLog([{ type:"stage", text:"Stage changed: → Mtg2 Done", time:"8:45 AM, 1/1/26", by:"System" }]) },
  { id:176, name:"Kyle Evans", recruiter:"Sarah M.", source:"Social Media", location:"Orem", age:19, phone:"(801) 555-3248", email:"kyle.evans@outlook.com", dateAdded:"Dec 14, 2025", daysNoUpdate:15, stage:"lead", campaigns:["IG Blitz Jan"], notes:"", files:[], log: mkLog([{ type:"stage", text:"Stage changed: → Lead", time:"9:00 AM, 2/28/26", by:"System" }]) },
  { id:177, name:"James Peterson", recruiter:"James D.", source:"Referral", location:"Orem", age:25, phone:"(801) 555-8532", email:"james.peterson@gmail.com", dateAdded:"Jul 23, 2026", daysNoUpdate:18, stage:"followup", campaigns:[], notes:"", files:[], log: mkLog([{ type:"stage", text:"Stage changed: → Followup", time:"9:15 AM, 2/27/26", by:"System" }]) },
  { id:178, name:"Ava Thomas", recruiter:"James D.", source:"Social Media", location:"Orem", age:27, phone:"(801) 555-2734", email:"ava.thomas@icloud.com", dateAdded:"Jul 28, 2026", daysNoUpdate:2, stage:"mtg2_sched", campaigns:[], notes:"Connected via Instagram. No response yet.", files:[], log: mkLog([{ type:"stage", text:"Stage changed: → Mtg2 Sched", time:"8:00 AM, 1/25/26", by:"System" }]) },
  { id:179, name:"Ace Reed", recruiter:"James D.", source:"Network", location:"Orem", age:21, phone:"(801) 555-4871", email:"ace.reed@outlook.com", dateAdded:"Mar 25, 2026", daysNoUpdate:19, stage:"contacted", campaigns:["Spring Push", "IG Blitz Jan"], notes:"", files:[], log: mkLog([{ type:"stage", text:"Stage changed: → Contacted", time:"9:30 AM, 2/5/26", by:"System" }]) },
  { id:180, name:"Natalie Wilson", recruiter:"Eli W.", source:"Social Media", location:"Orem", age:28, phone:"(801) 555-8245", email:"natalie.wilson@icloud.com", dateAdded:"Jun 17, 2026", daysNoUpdate:1, stage:"contacted", campaigns:[], notes:"", files:[], log: mkLog([{ type:"stage", text:"Stage changed: → Contacted", time:"8:30 AM, 2/3/26", by:"System" }]) },
  { id:181, name:"Luke Simmons", recruiter:"Eli W.", source:"Shoulder Tapping", location:"Orem", age:26, phone:"(801) 555-8581", email:"luke.simmons@icloud.com", dateAdded:"Oct 21, 2026", daysNoUpdate:29, stage:"lead", campaigns:[], notes:"", files:[], log: mkLog([{ type:"stage", text:"Stage changed: → Lead", time:"8:00 AM, 2/4/26", by:"System" }]) },
  { id:182, name:"Dax Reid", recruiter:"Eli W.", source:"Network", location:"Orem", age:26, phone:"(801) 555-9266", email:"dax.reid@gmail.com", dateAdded:"Sep 17, 2026", daysNoUpdate:14, stage:"contacted", campaigns:[], notes:"", files:[], log: mkLog([{ type:"stage", text:"Stage changed: → Contacted", time:"9:45 AM, 2/22/26", by:"System" }]) },
  { id:183, name:"Mateo Park", recruiter:"Sarah M.", source:"Network", location:"Orem", age:25, phone:"(801) 555-2079", email:"mateo.park@yahoo.com", dateAdded:"May 24, 2026", daysNoUpdate:9, stage:"lost", campaigns:[], notes:"", files:[], log: mkLog([{ type:"stage", text:"Stage changed: → Lost", time:"8:30 AM, 2/21/26", by:"System" }]) },
  { id:184, name:"Abigail Thompson", recruiter:"Eli W.", source:"Social Media", location:"Orem", age:21, phone:"(801) 555-6072", email:"abigail.thompson@gmail.com", dateAdded:"Dec 27, 2025", daysNoUpdate:21, stage:"mtg1_sched", campaigns:[], notes:"", files:[], log: mkLog([{ type:"stage", text:"Stage changed: → Mtg1 Sched", time:"9:00 AM, 2/10/26", by:"System" }]) },
  { id:185, name:"Austin Adams", recruiter:"James D.", source:"Network", location:"Orem", age:21, phone:"(801) 555-8967", email:"austin.adams@yahoo.com", dateAdded:"May 28, 2026", daysNoUpdate:2, stage:"lead", campaigns:[], notes:"", files:[], log: mkLog([{ type:"stage", text:"Stage changed: → Lead", time:"8:30 AM, 1/20/26", by:"System" }]) },
  { id:186, name:"Charlotte King", recruiter:"Eli W.", source:"Referral", location:"Orem", age:26, phone:"(801) 555-3962", email:"charlotte.king@outlook.com", dateAdded:"Jul 12, 2026", daysNoUpdate:1, stage:"lead", campaigns:[], notes:"", files:[], log: mkLog([{ type:"stage", text:"Stage changed: → Lead", time:"9:15 AM, 1/10/26", by:"System" }]) },
  { id:187, name:"Kaylee Nielsen", recruiter:"Eli W.", source:"Other", location:"Orem", age:26, phone:"(801) 555-7026", email:"kaylee.nielsen@outlook.com", dateAdded:"May 25, 2026", daysNoUpdate:24, stage:"start_date", campaigns:[], notes:"", files:[], log: mkLog([{ type:"stage", text:"Stage changed: → Start Date", time:"8:15 AM, 1/28/26", by:"System" }]) },
  { id:188, name:"Jared Miller", recruiter:"Eli W.", source:"Other", location:"Orem", age:27, phone:"(801) 555-7081", email:"jared.miller@icloud.com", dateAdded:"Feb 10, 2026", daysNoUpdate:27, stage:"lost", campaigns:[], notes:"Asked good questions about comp plan.", files:[], log: mkLog([{ type:"stage", text:"Stage changed: → Lost", time:"8:45 AM, 1/8/26", by:"System" }]) },
  { id:189, name:"Leah Jensen", recruiter:"Sarah M.", source:"Network", location:"Orem", age:24, phone:"(801) 555-1436", email:"leah.jensen@yahoo.com", dateAdded:"Jul 3, 2026", daysNoUpdate:7, stage:"bootcamp_out", campaigns:["Topgolf Invite List", "Referral Wave"], notes:"", files:[], log: mkLog([{ type:"stage", text:"Stage changed: → Bootcamp Out", time:"8:15 AM, 1/10/26", by:"System" }]) },
  { id:190, name:"Kaylee Ford", recruiter:"Sarah M.", source:"Shoulder Tapping", location:"Orem", age:19, phone:"(801) 555-8685", email:"kaylee.ford@outlook.com", dateAdded:"Apr 27, 2026", daysNoUpdate:8, stage:"lead", campaigns:[], notes:"", files:[], log: mkLog([{ type:"stage", text:"Stage changed: → Lead", time:"9:00 AM, 2/8/26", by:"System" }]) },
  { id:191, name:"Knox Martin", recruiter:"Sarah M.", source:"Shoulder Tapping", location:"Orem", age:26, phone:"(801) 555-4906", email:"knox.martin@gmail.com", dateAdded:"Feb 27, 2026", daysNoUpdate:2, stage:"followup", campaigns:[], notes:"Asked good questions about comp plan.", files:[], log: mkLog([{ type:"stage", text:"Stage changed: → Followup", time:"8:15 AM, 2/14/26", by:"System" }]) },
  { id:192, name:"Liam Simmons", recruiter:"Eli W.", source:"Social Media", location:"Orem", age:29, phone:"(801) 555-4941", email:"liam.simmons@yahoo.com", dateAdded:"Sep 12, 2026", daysNoUpdate:2, stage:"lost", campaigns:[], notes:"", files:[], log: mkLog([{ type:"stage", text:"Stage changed: → Lost", time:"8:45 AM, 2/2/26", by:"System" }]) },
  { id:193, name:"Evelyn Bell", recruiter:"Sarah M.", source:"Referral", location:"Orem", age:22, phone:"(801) 555-1266", email:"evelyn.bell@yahoo.com", dateAdded:"Nov 21, 2025", daysNoUpdate:23, stage:"mtg1_done", campaigns:[], notes:"", files:[], log: mkLog([{ type:"stage", text:"Stage changed: → Mtg1 Done", time:"9:15 AM, 1/12/26", by:"System" }]) },
  { id:194, name:"Amber Rogers", recruiter:"Eli W.", source:"Shoulder Tapping", location:"Orem", age:21, phone:"(801) 555-8612", email:"amber.rogers@outlook.com", dateAdded:"Dec 25, 2026", daysNoUpdate:2, stage:"lead", campaigns:["Topgolf Invite List"], notes:"", files:[], log: mkLog([{ type:"stage", text:"Stage changed: → Lead", time:"8:30 AM, 2/17/26", by:"System" }]) },
  { id:195, name:"Emily Pierce", recruiter:"James D.", source:"Referral", location:"Orem", age:23, phone:"(801) 555-5150", email:"emily.pierce@icloud.com", dateAdded:"Jan 28, 2026", daysNoUpdate:11, stage:"contacted", campaigns:[], notes:"", files:[], log: mkLog([{ type:"stage", text:"Stage changed: → Contacted", time:"9:45 AM, 2/13/26", by:"System" }]) },
  { id:196, name:"Huxley Nguyen", recruiter:"Sarah M.", source:"Other", location:"Orem", age:23, phone:"(801) 555-9151", email:"huxley.nguyen@icloud.com", dateAdded:"Feb 24, 2026", daysNoUpdate:25, stage:"bootcamp_out", campaigns:["IG Blitz Jan"], notes:"Referred by a current rep. Strong background.", files:[], log: mkLog([{ type:"stage", text:"Stage changed: → Bootcamp Out", time:"8:30 AM, 2/10/26", by:"System" }]) },
  { id:197, name:"Addison Butler", recruiter:"Eli W.", source:"Social Media", location:"Orem", age:19, phone:"(801) 555-3730", email:"addison.butler@icloud.com", dateAdded:"Jun 20, 2026", daysNoUpdate:23, stage:"start_date", campaigns:[], notes:"", files:[], log: mkLog([{ type:"stage", text:"Stage changed: → Start Date", time:"8:00 AM, 2/12/26", by:"System" }]) },
  { id:198, name:"Cassidy Holman", recruiter:"James D.", source:"Referral", location:"Orem", age:26, phone:"(801) 555-1510", email:"cassidy.holman@outlook.com", dateAdded:"Mar 3, 2026", daysNoUpdate:1, stage:"lost", campaigns:[], notes:"", files:[], log: mkLog([{ type:"stage", text:"Stage changed: → Lost", time:"9:00 AM, 1/22/26", by:"System" }]) },
  { id:199, name:"Leah Bell", recruiter:"James D.", source:"Shoulder Tapping", location:"Orem", age:24, phone:"(801) 555-8273", email:"leah.bell@yahoo.com", dateAdded:"Jun 21, 2026", daysNoUpdate:12, stage:"bootcamp_out", campaigns:["Topgolf Invite List"], notes:"", files:[], log: mkLog([{ type:"stage", text:"Stage changed: → Bootcamp Out", time:"9:45 AM, 1/9/26", by:"System" }]) },
  { id:200, name:"Cole Blake", recruiter:"Eli W.", source:"Social Media", location:"Orem", age:22, phone:"(801) 555-4515", email:"cole.blake@icloud.com", dateAdded:"Mar 28, 2026", daysNoUpdate:3, stage:"bootcamp_in", campaigns:[], notes:"", files:[], log: mkLog([{ type:"stage", text:"Stage changed: → Bootcamp In", time:"9:00 AM, 2/22/26", by:"System" }]) },
  { id:201, name:"Cruz Blake", recruiter:"Sarah M.", source:"Referral", location:"Orem", age:29, phone:"(801) 555-9882", email:"cruz.blake@gmail.com", dateAdded:"Jun 17, 2026", daysNoUpdate:5, stage:"lead", campaigns:["Q1 Orem"], notes:"Friend of a current rep. Easy intro.", files:[], log: mkLog([{ type:"stage", text:"Stage changed: → Lead", time:"8:30 AM, 2/15/26", by:"System" }]) },
  { id:202, name:"Kylie Thompson", recruiter:"Sarah M.", source:"Social Media", location:"Orem", age:26, phone:"(801) 555-2077", email:"kylie.thompson@gmail.com", dateAdded:"Jul 25, 2026", daysNoUpdate:16, stage:"lost", campaigns:[], notes:"Returned missionary. Coachable and motivated.", files:[], log: mkLog([{ type:"stage", text:"Stage changed: → Lost", time:"8:45 AM, 2/22/26", by:"System" }]) },
  { id:203, name:"Brittany Reed", recruiter:"James D.", source:"Social Media", location:"Orem", age:20, phone:"(801) 555-3981", email:"brittany.reed@outlook.com", dateAdded:"Mar 10, 2026", daysNoUpdate:16, stage:"lead", campaigns:["Lost - Quarterly Follow-Up"], notes:"", files:[], log: mkLog([{ type:"stage", text:"Stage changed: → Lead", time:"9:00 AM, 2/7/26", by:"System" }]) },
  { id:204, name:"Kylie Roberts", recruiter:"Eli W.", source:"Shoulder Tapping", location:"Orem", age:29, phone:"(801) 555-5961", email:"kylie.roberts@outlook.com", dateAdded:"Oct 19, 2026", daysNoUpdate:5, stage:"bootcamp_out", campaigns:["Q1 Orem", "IG Blitz Jan"], notes:"Met at a local event. Seemed interested.", files:[], log: mkLog([{ type:"stage", text:"Stage changed: → Bootcamp Out", time:"8:00 AM, 2/21/26", by:"System" }]) },
  { id:205, name:"Zachary Kimball", recruiter:"Sarah M.", source:"Referral", location:"Orem", age:23, phone:"(801) 555-1496", email:"zachary.kimball@icloud.com", dateAdded:"May 16, 2026", daysNoUpdate:20, stage:"active", campaigns:[], notes:"", files:[], log: mkLog([{ type:"stage", text:"Stage changed: → Active", time:"9:45 AM, 1/23/26", by:"System" }]) },
  { id:206, name:"Alexander Wright", recruiter:"Sarah M.", source:"Shoulder Tapping", location:"Orem", age:28, phone:"(801) 555-7809", email:"alexander.wright@icloud.com", dateAdded:"Jun 28, 2026", daysNoUpdate:4, stage:"mtg1_sched", campaigns:[], notes:"", files:[], log: mkLog([{ type:"stage", text:"Stage changed: → Mtg1 Sched", time:"9:15 AM, 2/17/26", by:"System" }]) },
  { id:207, name:"Courtney White", recruiter:"Sarah M.", source:"Network", location:"Orem", age:22, phone:"(801) 555-4960", email:"courtney.white@yahoo.com", dateAdded:"Feb 2, 2026", daysNoUpdate:4, stage:"start_date", campaigns:[], notes:"", files:[], log: mkLog([{ type:"stage", text:"Stage changed: → Start Date", time:"9:15 AM, 1/27/26", by:"System" }]) },
  { id:208, name:"Holden Olsen", recruiter:"James D.", source:"Shoulder Tapping", location:"Orem", age:26, phone:"(801) 555-4110", email:"holden.olsen@yahoo.com", dateAdded:"May 16, 2026", daysNoUpdate:15, stage:"bootcamp_out", campaigns:["IG Blitz Jan", "Spring Push"], notes:"", files:[], log: mkLog([{ type:"stage", text:"Stage changed: → Bootcamp Out", time:"8:30 AM, 1/2/26", by:"System" }]) },
  { id:209, name:"Tanner Price", recruiter:"Eli W.", source:"Network", location:"Orem", age:25, phone:"(801) 555-5681", email:"tanner.price@icloud.com", dateAdded:"May 24, 2026", daysNoUpdate:4, stage:"lead", campaigns:[], notes:"", files:[], log: mkLog([{ type:"stage", text:"Stage changed: → Lead", time:"9:00 AM, 1/12/26", by:"System" }]) },
  { id:210, name:"Kylie Turner", recruiter:"Eli W.", source:"Shoulder Tapping", location:"Orem", age:23, phone:"(801) 555-7329", email:"kylie.turner@gmail.com", dateAdded:"Oct 22, 2026", daysNoUpdate:26, stage:"active", campaigns:["Spring Push"], notes:"", files:[], log: mkLog([{ type:"stage", text:"Stage changed: → Active", time:"9:30 AM, 1/7/26", by:"System" }]) },
  { id:211, name:"Paige Richardson", recruiter:"James D.", source:"Network", location:"Orem", age:26, phone:"(801) 555-1742", email:"paige.richardson@gmail.com", dateAdded:"Aug 5, 2026", daysNoUpdate:16, stage:"mtg1_sched", campaigns:[], notes:"", files:[], log: mkLog([{ type:"stage", text:"Stage changed: → Mtg1 Sched", time:"8:45 AM, 2/19/26", by:"System" }]) },
  { id:212, name:"Huxley Bennett", recruiter:"Sarah M.", source:"Referral", location:"Orem", age:24, phone:"(801) 555-5911", email:"huxley.bennett@icloud.com", dateAdded:"Feb 14, 2026", daysNoUpdate:21, stage:"mtg1_done", campaigns:[], notes:"", files:[], log: mkLog([{ type:"stage", text:"Stage changed: → Mtg1 Done", time:"8:45 AM, 2/21/26", by:"System" }]) },
  { id:213, name:"Bailey Long", recruiter:"Eli W.", source:"Shoulder Tapping", location:"Orem", age:29, phone:"(801) 555-1841", email:"bailey.long@outlook.com", dateAdded:"Oct 25, 2026", daysNoUpdate:23, stage:"bootcamp_out", campaigns:["Topgolf Invite List"], notes:"", files:[], log: mkLog([{ type:"stage", text:"Stage changed: → Bootcamp Out", time:"8:15 AM, 1/15/26", by:"System" }]) },
  { id:214, name:"Daxton Howard", recruiter:"Eli W.", source:"Network", location:"Orem", age:28, phone:"(801) 555-7765", email:"daxton.howard@outlook.com", dateAdded:"Aug 28, 2026", daysNoUpdate:29, stage:"bootcamp_out", campaigns:[], notes:"", files:[], log: mkLog([{ type:"stage", text:"Stage changed: → Bootcamp Out", time:"9:45 AM, 2/11/26", by:"System" }]) },
  { id:215, name:"Nicholas James", recruiter:"Sarah M.", source:"Referral", location:"Orem", age:29, phone:"(801) 555-9950", email:"nicholas.james@yahoo.com", dateAdded:"Dec 9, 2026", daysNoUpdate:25, stage:"lost", campaigns:["Lost - Quarterly Follow-Up"], notes:"", files:[], log: mkLog([{ type:"stage", text:"Stage changed: → Lost", time:"8:30 AM, 2/23/26", by:"System" }]) },
  { id:216, name:"Zachary Cross", recruiter:"Sarah M.", source:"Social Media", location:"Orem", age:23, phone:"(801) 555-6194", email:"zachary.cross@icloud.com", dateAdded:"Oct 22, 2026", daysNoUpdate:3, stage:"contacted", campaigns:[], notes:"", files:[], log: mkLog([{ type:"stage", text:"Stage changed: → Contacted", time:"9:15 AM, 2/2/26", by:"System" }]) },
  { id:217, name:"Parker Reid", recruiter:"Sarah M.", source:"Referral", location:"Orem", age:22, phone:"(801) 555-6674", email:"parker.reid@gmail.com", dateAdded:"Sep 9, 2026", daysNoUpdate:6, stage:"bootcamp_in", campaigns:["Summer Trainings"], notes:"Asked good questions about comp plan.", files:[], log: mkLog([{ type:"stage", text:"Stage changed: → Bootcamp In", time:"8:15 AM, 1/4/26", by:"System" }]) },
  { id:218, name:"Chloe Morris", recruiter:"Eli W.", source:"Referral", location:"Orem", age:27, phone:"(801) 555-2647", email:"chloe.morris@icloud.com", dateAdded:"Mar 14, 2026", daysNoUpdate:29, stage:"lead", campaigns:[], notes:"College athlete. Very competitive.", files:[], log: mkLog([{ type:"stage", text:"Stage changed: → Lead", time:"9:30 AM, 1/25/26", by:"System" }]) },
  { id:219, name:"Jack Shaw", recruiter:"Eli W.", source:"Referral", location:"Orem", age:21, phone:"(801) 555-9767", email:"jack.shaw@outlook.com", dateAdded:"Mar 2, 2026", daysNoUpdate:13, stage:"lead", campaigns:[], notes:"College athlete. Very competitive.", files:[], log: mkLog([{ type:"stage", text:"Stage changed: → Lead", time:"8:00 AM, 2/19/26", by:"System" }]) },
  { id:220, name:"Hunter Lund", recruiter:"Sarah M.", source:"Other", location:"Orem", age:27, phone:"(801) 555-5662", email:"hunter.lund@yahoo.com", dateAdded:"Mar 28, 2026", daysNoUpdate:15, stage:"active", campaigns:[], notes:"", files:[], log: mkLog([{ type:"stage", text:"Stage changed: → Active", time:"9:15 AM, 2/21/26", by:"System" }]) },
  { id:221, name:"Brett Reid", recruiter:"Eli W.", source:"Social Media", location:"Orem", age:28, phone:"(801) 555-1230", email:"brett.reid@outlook.com", dateAdded:"Apr 6, 2026", daysNoUpdate:21, stage:"mtg1_sched", campaigns:[], notes:"", files:[], log: mkLog([{ type:"stage", text:"Stage changed: → Mtg1 Sched", time:"8:45 AM, 1/6/26", by:"System" }]) },
  { id:222, name:"Colton Kelly", recruiter:"James D.", source:"Social Media", location:"Orem", age:26, phone:"(801) 555-5064", email:"colton.kelly@yahoo.com", dateAdded:"May 11, 2026", daysNoUpdate:24, stage:"contacted", campaigns:[], notes:"", files:[], log: mkLog([{ type:"stage", text:"Stage changed: → Contacted", time:"9:30 AM, 1/2/26", by:"System" }]) },
  { id:223, name:"Connor Watson", recruiter:"Sarah M.", source:"Referral", location:"Orem", age:23, phone:"(801) 555-3616", email:"connor.watson@yahoo.com", dateAdded:"Feb 21, 2026", daysNoUpdate:22, stage:"lost", campaigns:[], notes:"Connected via Instagram. No response yet.", files:[], log: mkLog([{ type:"stage", text:"Stage changed: → Lost", time:"9:15 AM, 2/24/26", by:"System" }]) },
  { id:224, name:"Mia Howard", recruiter:"Eli W.", source:"Referral", location:"Orem", age:29, phone:"(801) 555-9806", email:"mia.howard@icloud.com", dateAdded:"Oct 28, 2026", daysNoUpdate:24, stage:"contacted", campaigns:[], notes:"", files:[], log: mkLog([{ type:"stage", text:"Stage changed: → Contacted", time:"9:00 AM, 1/2/26", by:"System" }]) },
  { id:225, name:"Shelby Nielsen", recruiter:"James D.", source:"Network", location:"Orem", age:26, phone:"(801) 555-9792", email:"shelby.nielsen@outlook.com", dateAdded:"Nov 7, 2026", daysNoUpdate:3, stage:"bootcamp_out", campaigns:["Q1 Orem", "Topgolf Invite List"], notes:"", files:[], log: mkLog([{ type:"stage", text:"Stage changed: → Bootcamp Out", time:"9:45 AM, 1/18/26", by:"System" }]) },
  { id:226, name:"Brooklyn Holt", recruiter:"Sarah M.", source:"Social Media", location:"Orem", age:22, phone:"(801) 555-1356", email:"brooklyn.holt@yahoo.com", dateAdded:"Feb 2, 2026", daysNoUpdate:18, stage:"lead", campaigns:[], notes:"Met at a local event. Seemed interested.", files:[], log: mkLog([{ type:"stage", text:"Stage changed: → Lead", time:"8:45 AM, 1/10/26", by:"System" }]) },
  { id:227, name:"Victoria Nguyen", recruiter:"Sarah M.", source:"Other", location:"Orem", age:26, phone:"(801) 555-7887", email:"victoria.nguyen@outlook.com", dateAdded:"Jul 13, 2026", daysNoUpdate:27, stage:"mtg2_sched", campaigns:[], notes:"", files:[], log: mkLog([{ type:"stage", text:"Stage changed: → Mtg2 Sched", time:"8:30 AM, 1/6/26", by:"System" }]) },
  { id:228, name:"Megan Cooper", recruiter:"James D.", source:"Referral", location:"Orem", age:26, phone:"(801) 555-4648", email:"megan.cooper@outlook.com", dateAdded:"Dec 18, 2026", daysNoUpdate:21, stage:"mtg1_sched", campaigns:[], notes:"", files:[], log: mkLog([{ type:"stage", text:"Stage changed: → Mtg1 Sched", time:"8:45 AM, 2/5/26", by:"System" }]) },
  { id:229, name:"Carter Hill", recruiter:"Eli W.", source:"Social Media", location:"Orem", age:22, phone:"(801) 555-1527", email:"carter.hill@gmail.com", dateAdded:"Feb 4, 2026", daysNoUpdate:6, stage:"lead", campaigns:[], notes:"", files:[], log: mkLog([{ type:"stage", text:"Stage changed: → Lead", time:"8:15 AM, 1/13/26", by:"System" }]) },
  { id:230, name:"Natalie Baker", recruiter:"James D.", source:"Shoulder Tapping", location:"Orem", age:22, phone:"(801) 555-1924", email:"natalie.baker@outlook.com", dateAdded:"Dec 19, 2026", daysNoUpdate:26, stage:"mtg1_sched", campaigns:[], notes:"", files:[], log: mkLog([{ type:"stage", text:"Stage changed: → Mtg1 Sched", time:"9:15 AM, 2/5/26", by:"System" }]) },
  { id:231, name:"Kelsey Nelson", recruiter:"Sarah M.", source:"Network", location:"Orem", age:21, phone:"(801) 555-5923", email:"kelsey.nelson@icloud.com", dateAdded:"Nov 14, 2026", daysNoUpdate:20, stage:"followup", campaigns:["Referral Wave", "Q1 Orem"], notes:"", files:[], log: mkLog([{ type:"stage", text:"Stage changed: → Followup", time:"9:45 AM, 2/5/26", by:"System" }]) },
  { id:232, name:"Cash Murphy", recruiter:"Sarah M.", source:"Network", location:"Orem", age:23, phone:"(801) 555-9813", email:"cash.murphy@outlook.com", dateAdded:"Dec 5, 2026", daysNoUpdate:27, stage:"contacted", campaigns:[], notes:"", files:[], log: mkLog([{ type:"stage", text:"Stage changed: → Contacted", time:"9:15 AM, 2/8/26", by:"System" }]) },
  { id:233, name:"Brett Green", recruiter:"Sarah M.", source:"Referral", location:"Orem", age:27, phone:"(801) 555-2295", email:"brett.green@yahoo.com", dateAdded:"Apr 2, 2026", daysNoUpdate:23, stage:"lead", campaigns:[], notes:"", files:[], log: mkLog([{ type:"stage", text:"Stage changed: → Lead", time:"8:00 AM, 1/26/26", by:"System" }]) },
  { id:234, name:"Courtney Adams", recruiter:"Sarah M.", source:"Social Media", location:"Orem", age:22, phone:"(801) 555-4422", email:"courtney.adams@icloud.com", dateAdded:"Apr 24, 2026", daysNoUpdate:29, stage:"lead", campaigns:[], notes:"", files:[], log: mkLog([{ type:"stage", text:"Stage changed: → Lead", time:"8:15 AM, 2/8/26", by:"System" }]) },
  { id:235, name:"Kylie Sanchez", recruiter:"Sarah M.", source:"Shoulder Tapping", location:"Orem", age:23, phone:"(801) 555-7236", email:"kylie.sanchez@yahoo.com", dateAdded:"Jun 17, 2026", daysNoUpdate:8, stage:"mtg1_done", campaigns:[], notes:"", files:[], log: mkLog([{ type:"stage", text:"Stage changed: → Mtg1 Done", time:"9:30 AM, 1/12/26", by:"System" }]) },
  { id:236, name:"Daxton Cox", recruiter:"Eli W.", source:"Network", location:"Orem", age:27, phone:"(801) 555-4625", email:"daxton.cox@gmail.com", dateAdded:"Oct 19, 2026", daysNoUpdate:29, stage:"contacted", campaigns:[], notes:"Has prior sales experience.", files:[], log: mkLog([{ type:"stage", text:"Stage changed: → Contacted", time:"9:15 AM, 2/18/26", by:"System" }]) },
  { id:237, name:"Huxley Campbell", recruiter:"Sarah M.", source:"Network", location:"Orem", age:21, phone:"(801) 555-9037", email:"huxley.campbell@icloud.com", dateAdded:"Dec 18, 2026", daysNoUpdate:4, stage:"mtg1_done", campaigns:["IG Blitz Jan"], notes:"Referred by a current rep. Strong background.", files:[], log: mkLog([{ type:"stage", text:"Stage changed: → Mtg1 Done", time:"8:00 AM, 2/5/26", by:"System" }]) },
  { id:238, name:"Travis Wilson", recruiter:"James D.", source:"Shoulder Tapping", location:"Orem", age:19, phone:"(801) 555-1149", email:"travis.wilson@outlook.com", dateAdded:"Nov 22, 2026", daysNoUpdate:19, stage:"mtg1_done", campaigns:[], notes:"Asked good questions about comp plan.", files:[], log: mkLog([{ type:"stage", text:"Stage changed: → Mtg1 Done", time:"9:00 AM, 1/17/26", by:"System" }]) },
  { id:239, name:"Carter Henderson", recruiter:"Eli W.", source:"Referral", location:"Orem", age:25, phone:"(801) 555-1280", email:"carter.henderson@yahoo.com", dateAdded:"Mar 4, 2026", daysNoUpdate:25, stage:"lost", campaigns:[], notes:"Needs follow-up after initial contact.", files:[], log: mkLog([{ type:"stage", text:"Stage changed: → Lost", time:"9:30 AM, 2/26/26", by:"System" }]) },
  { id:240, name:"Emily Anderson", recruiter:"Sarah M.", source:"Shoulder Tapping", location:"Orem", age:22, phone:"(801) 555-7652", email:"emily.anderson@yahoo.com", dateAdded:"Nov 27, 2025", daysNoUpdate:9, stage:"lost", campaigns:[], notes:"", files:[], log: mkLog([{ type:"stage", text:"Stage changed: → Lost", time:"8:00 AM, 2/13/26", by:"System" }]) },
  { id:241, name:"Charlotte Jenkins", recruiter:"Eli W.", source:"Network", location:"Orem", age:20, phone:"(801) 555-1919", email:"charlotte.jenkins@icloud.com", dateAdded:"Jul 21, 2026", daysNoUpdate:15, stage:"lead", campaigns:[], notes:"", files:[], log: mkLog([{ type:"stage", text:"Stage changed: → Lead", time:"8:00 AM, 1/7/26", by:"System" }]) },
  { id:242, name:"Kaitlyn Brooks", recruiter:"James D.", source:"Referral", location:"Orem", age:27, phone:"(801) 555-1762", email:"kaitlyn.brooks@yahoo.com", dateAdded:"Nov 2, 2025", daysNoUpdate:18, stage:"contacted", campaigns:[], notes:"", files:[], log: mkLog([{ type:"stage", text:"Stage changed: → Contacted", time:"8:15 AM, 2/3/26", by:"System" }]) },
  { id:243, name:"Cash Wright", recruiter:"Eli W.", source:"Referral", location:"Orem", age:25, phone:"(801) 555-7375", email:"cash.wright@outlook.com", dateAdded:"Dec 5, 2025", daysNoUpdate:24, stage:"mtg1_sched", campaigns:[], notes:"", files:[], log: mkLog([{ type:"stage", text:"Stage changed: → Mtg1 Sched", time:"8:00 AM, 2/8/26", by:"System" }]) },
  { id:244, name:"Samuel Rogers", recruiter:"James D.", source:"Shoulder Tapping", location:"Orem", age:26, phone:"(801) 555-6347", email:"samuel.rogers@icloud.com", dateAdded:"Jun 18, 2026", daysNoUpdate:7, stage:"start_date", campaigns:[], notes:"", files:[], log: mkLog([{ type:"stage", text:"Stage changed: → Start Date", time:"9:00 AM, 2/26/26", by:"System" }]) },
  { id:245, name:"Mitchell Reid", recruiter:"Sarah M.", source:"Network", location:"Orem", age:29, phone:"(801) 555-2344", email:"mitchell.reid@gmail.com", dateAdded:"Dec 13, 2026", daysNoUpdate:4, stage:"lost", campaigns:[], notes:"College athlete. Very competitive.", files:[], log: mkLog([{ type:"stage", text:"Stage changed: → Lost", time:"9:30 AM, 2/4/26", by:"System" }]) },
  { id:246, name:"Adrian Thomas", recruiter:"Sarah M.", source:"Shoulder Tapping", location:"Orem", age:25, phone:"(801) 555-8061", email:"adrian.thomas@outlook.com", dateAdded:"Jan 3, 2026", daysNoUpdate:3, stage:"bootcamp_out", campaigns:[], notes:"", files:[], log: mkLog([{ type:"stage", text:"Stage changed: → Bootcamp Out", time:"9:45 AM, 1/10/26", by:"System" }]) },
  { id:247, name:"Chloe Bailey", recruiter:"Eli W.", source:"Shoulder Tapping", location:"Orem", age:25, phone:"(801) 555-4977", email:"chloe.bailey@gmail.com", dateAdded:"Mar 9, 2026", daysNoUpdate:5, stage:"lost", campaigns:[], notes:"Connected via Instagram. No response yet.", files:[], log: mkLog([{ type:"stage", text:"Stage changed: → Lost", time:"9:30 AM, 2/10/26", by:"System" }]) },
  { id:248, name:"Hailey Merrill", recruiter:"Sarah M.", source:"Other", location:"Orem", age:26, phone:"(801) 555-6916", email:"hailey.merrill@gmail.com", dateAdded:"Oct 7, 2026", daysNoUpdate:19, stage:"lost", campaigns:["Topgolf Invite List", "Spring Push"], notes:"", files:[], log: mkLog([{ type:"stage", text:"Stage changed: → Lost", time:"9:30 AM, 2/11/26", by:"System" }]) },
  { id:249, name:"Ella Pierce", recruiter:"Sarah M.", source:"Shoulder Tapping", location:"Orem", age:22, phone:"(801) 555-5922", email:"ella.pierce@outlook.com", dateAdded:"Jun 6, 2026", daysNoUpdate:15, stage:"lost", campaigns:[], notes:"Friend of a current rep. Easy intro.", files:[], log: mkLog([{ type:"stage", text:"Stage changed: → Lost", time:"8:30 AM, 2/9/26", by:"System" }]) },
  { id:250, name:"Abigail Morgan", recruiter:"Eli W.", source:"Other", location:"Orem", age:29, phone:"(801) 555-4273", email:"abigail.morgan@gmail.com", dateAdded:"Sep 1, 2026", daysNoUpdate:24, stage:"lead", campaigns:[], notes:"College athlete. Very competitive.", files:[], log: mkLog([{ type:"stage", text:"Stage changed: → Lead", time:"8:45 AM, 2/5/26", by:"System" }]) },
  { id:251, name:"Knox Hall", recruiter:"Eli W.", source:"Social Media", location:"Orem", age:20, phone:"(801) 555-3525", email:"knox.hall@yahoo.com", dateAdded:"Oct 16, 2026", daysNoUpdate:14, stage:"mtg2_sched", campaigns:[], notes:"", files:[], log: mkLog([{ type:"stage", text:"Stage changed: → Mtg2 Sched", time:"9:00 AM, 2/23/26", by:"System" }]) },
  { id:252, name:"Megan Flores", recruiter:"James D.", source:"Referral", location:"Orem", age:21, phone:"(801) 555-2791", email:"megan.flores@gmail.com", dateAdded:"Oct 2, 2026", daysNoUpdate:20, stage:"mtg1_done", campaigns:[], notes:"", files:[], log: mkLog([{ type:"stage", text:"Stage changed: → Mtg1 Done", time:"9:00 AM, 1/4/26", by:"System" }]) },
  { id:253, name:"Cole Nelson", recruiter:"Sarah M.", source:"Social Media", location:"Orem", age:28, phone:"(801) 555-8303", email:"cole.nelson@outlook.com", dateAdded:"Sep 5, 2026", daysNoUpdate:22, stage:"lost", campaigns:[], notes:"", files:[], log: mkLog([{ type:"stage", text:"Stage changed: → Lost", time:"9:45 AM, 1/4/26", by:"System" }]) },
  { id:254, name:"Aaron Reed", recruiter:"Sarah M.", source:"Referral", location:"Orem", age:26, phone:"(801) 555-6620", email:"aaron.reed@yahoo.com", dateAdded:"Aug 4, 2026", daysNoUpdate:11, stage:"bootcamp_out", campaigns:[], notes:"", files:[], log: mkLog([{ type:"stage", text:"Stage changed: → Bootcamp Out", time:"8:30 AM, 1/26/26", by:"System" }]) },
  { id:255, name:"Eli Williams", recruiter:"Eli W.", source:"Referral", location:"Orem", age:27, phone:"(801) 555-2791", email:"eli.williams@yahoo.com", dateAdded:"Sep 6, 2026", daysNoUpdate:5, stage:"contacted", campaigns:[], notes:"", files:[], log: mkLog([{ type:"stage", text:"Stage changed: → Contacted", time:"8:45 AM, 1/6/26", by:"System" }]) },
  { id:256, name:"Ella Cooper", recruiter:"Sarah M.", source:"Shoulder Tapping", location:"Orem", age:19, phone:"(801) 555-4232", email:"ella.cooper@gmail.com", dateAdded:"Apr 7, 2026", daysNoUpdate:22, stage:"mtg2_sched", campaigns:[], notes:"", files:[], log: mkLog([{ type:"stage", text:"Stage changed: → Mtg2 Sched", time:"8:00 AM, 1/12/26", by:"System" }]) },
  { id:257, name:"Holden Flores", recruiter:"Sarah M.", source:"Referral", location:"Orem", age:27, phone:"(801) 555-2867", email:"holden.flores@icloud.com", dateAdded:"Nov 11, 2026", daysNoUpdate:30, stage:"bootcamp_in", campaigns:[], notes:"", files:[], log: mkLog([{ type:"stage", text:"Stage changed: → Bootcamp In", time:"9:30 AM, 2/20/26", by:"System" }]) },
  { id:258, name:"Nicholas Pierce", recruiter:"Eli W.", source:"Network", location:"Orem", age:22, phone:"(801) 555-2388", email:"nicholas.pierce@yahoo.com", dateAdded:"Feb 6, 2026", daysNoUpdate:9, stage:"lead", campaigns:[], notes:"", files:[], log: mkLog([{ type:"stage", text:"Stage changed: → Lead", time:"9:15 AM, 2/14/26", by:"System" }]) },
  { id:259, name:"Trevor Sanders", recruiter:"Sarah M.", source:"Social Media", location:"Orem", age:24, phone:"(801) 555-3733", email:"trevor.sanders@outlook.com", dateAdded:"Aug 20, 2026", daysNoUpdate:26, stage:"lead", campaigns:[], notes:"", files:[], log: mkLog([{ type:"stage", text:"Stage changed: → Lead", time:"9:15 AM, 1/27/26", by:"System" }]) },
  { id:260, name:"Harper Perry", recruiter:"Eli W.", source:"Shoulder Tapping", location:"Orem", age:26, phone:"(801) 555-7703", email:"harper.perry@icloud.com", dateAdded:"Mar 3, 2026", daysNoUpdate:15, stage:"lost", campaigns:[], notes:"Met at a local event. Seemed interested.", files:[], log: mkLog([{ type:"stage", text:"Stage changed: → Lost", time:"9:15 AM, 2/6/26", by:"System" }]) },
  { id:261, name:"Savannah Powell", recruiter:"James D.", source:"Shoulder Tapping", location:"Orem", age:27, phone:"(801) 555-9369", email:"savannah.powell@icloud.com", dateAdded:"Jun 18, 2026", daysNoUpdate:26, stage:"contacted", campaigns:[], notes:"", files:[], log: mkLog([{ type:"stage", text:"Stage changed: → Contacted", time:"8:45 AM, 1/24/26", by:"System" }]) },
  { id:262, name:"Mitchell Evans", recruiter:"Sarah M.", source:"Social Media", location:"Orem", age:26, phone:"(801) 555-8368", email:"mitchell.evans@gmail.com", dateAdded:"Feb 25, 2026", daysNoUpdate:27, stage:"lead", campaigns:["Q1 Orem", "Referral Wave"], notes:"", files:[], log: mkLog([{ type:"stage", text:"Stage changed: → Lead", time:"9:15 AM, 1/26/26", by:"System" }]) },
  { id:263, name:"Kyle Pierce", recruiter:"Eli W.", source:"Social Media", location:"Orem", age:28, phone:"(801) 555-1972", email:"kyle.pierce@outlook.com", dateAdded:"Mar 11, 2026", daysNoUpdate:17, stage:"contacted", campaigns:[], notes:"Asked good questions about comp plan.", files:[], log: mkLog([{ type:"stage", text:"Stage changed: → Contacted", time:"8:15 AM, 2/2/26", by:"System" }]) },
  { id:264, name:"Carter Christensen", recruiter:"James D.", source:"Network", location:"Orem", age:22, phone:"(801) 555-3174", email:"carter.christensen@outlook.com", dateAdded:"Nov 13, 2026", daysNoUpdate:24, stage:"mtg1_sched", campaigns:["Referral Wave", "Spring Push"], notes:"", files:[], log: mkLog([{ type:"stage", text:"Stage changed: → Mtg1 Sched", time:"8:00 AM, 2/17/26", by:"System" }]) },
  { id:265, name:"Reid Cross", recruiter:"Sarah M.", source:"Social Media", location:"Orem", age:20, phone:"(801) 555-8449", email:"reid.cross@yahoo.com", dateAdded:"Aug 21, 2026", daysNoUpdate:23, stage:"lead", campaigns:[], notes:"", files:[], log: mkLog([{ type:"stage", text:"Stage changed: → Lead", time:"9:15 AM, 2/27/26", by:"System" }]) },
  { id:266, name:"Patrick Price", recruiter:"Sarah M.", source:"Social Media", location:"Orem", age:21, phone:"(801) 555-6289", email:"patrick.price@yahoo.com", dateAdded:"Aug 26, 2026", daysNoUpdate:18, stage:"followup", campaigns:[], notes:"", files:[], log: mkLog([{ type:"stage", text:"Stage changed: → Followup", time:"8:00 AM, 2/1/26", by:"System" }]) },
  { id:267, name:"Bryce Gray", recruiter:"Sarah M.", source:"Network", location:"Orem", age:21, phone:"(801) 555-1011", email:"bryce.gray@icloud.com", dateAdded:"Nov 10, 2025", daysNoUpdate:28, stage:"lost", campaigns:[], notes:"", files:[], log: mkLog([{ type:"stage", text:"Stage changed: → Lost", time:"8:30 AM, 2/3/26", by:"System" }]) },
  { id:268, name:"Mia Jordan", recruiter:"Sarah M.", source:"Shoulder Tapping", location:"Orem", age:22, phone:"(801) 555-1848", email:"mia.jordan@outlook.com", dateAdded:"Nov 3, 2025", daysNoUpdate:13, stage:"lost", campaigns:["Topgolf Invite List", "Summer Trainings"], notes:"", files:[], log: mkLog([{ type:"stage", text:"Stage changed: → Lost", time:"9:00 AM, 1/23/26", by:"System" }]) },
  { id:269, name:"Dax Pierce", recruiter:"Eli W.", source:"Network", location:"Orem", age:22, phone:"(801) 555-7919", email:"dax.pierce@gmail.com", dateAdded:"Feb 24, 2026", daysNoUpdate:12, stage:"lead", campaigns:["Lost - Quarterly Follow-Up", "Summer Trainings"], notes:"", files:[], log: mkLog([{ type:"stage", text:"Stage changed: → Lead", time:"8:15 AM, 1/17/26", by:"System" }]) },
  { id:270, name:"Morgan Johnson", recruiter:"Sarah M.", source:"Referral", location:"Orem", age:21, phone:"(801) 555-8210", email:"morgan.johnson@outlook.com", dateAdded:"Jul 20, 2026", daysNoUpdate:29, stage:"lost", campaigns:[], notes:"Referred by a current rep. Strong background.", files:[], log: mkLog([{ type:"stage", text:"Stage changed: → Lost", time:"8:00 AM, 2/12/26", by:"System" }]) },
  { id:271, name:"Layla Stewart", recruiter:"Sarah M.", source:"Shoulder Tapping", location:"Orem", age:27, phone:"(801) 555-5059", email:"layla.stewart@outlook.com", dateAdded:"Oct 24, 2026", daysNoUpdate:19, stage:"contacted", campaigns:[], notes:"", files:[], log: mkLog([{ type:"stage", text:"Stage changed: → Contacted", time:"9:15 AM, 1/24/26", by:"System" }]) },
  { id:272, name:"Abigail Phillips", recruiter:"Sarah M.", source:"Social Media", location:"Orem", age:26, phone:"(801) 555-4921", email:"abigail.phillips@gmail.com", dateAdded:"Oct 3, 2026", daysNoUpdate:20, stage:"contacted", campaigns:[], notes:"", files:[], log: mkLog([{ type:"stage", text:"Stage changed: → Contacted", time:"8:45 AM, 2/12/26", by:"System" }]) },
  { id:273, name:"Amber Norris", recruiter:"James D.", source:"Network", location:"Orem", age:19, phone:"(801) 555-8717", email:"amber.norris@outlook.com", dateAdded:"Apr 2, 2026", daysNoUpdate:8, stage:"lead", campaigns:[], notes:"", files:[], log: mkLog([{ type:"stage", text:"Stage changed: → Lead", time:"9:45 AM, 2/23/26", by:"System" }]) },
  { id:274, name:"Madison Anderson", recruiter:"James D.", source:"Social Media", location:"Orem", age:22, phone:"(801) 555-5546", email:"madison.anderson@outlook.com", dateAdded:"Mar 18, 2026", daysNoUpdate:25, stage:"bootcamp_out", campaigns:[], notes:"", files:[], log: mkLog([{ type:"stage", text:"Stage changed: → Bootcamp Out", time:"8:30 AM, 2/24/26", by:"System" }]) },
  { id:275, name:"Garrett Davis", recruiter:"Sarah M.", source:"Network", location:"Orem", age:28, phone:"(801) 555-2412", email:"garrett.davis@outlook.com", dateAdded:"May 22, 2026", daysNoUpdate:1, stage:"followup", campaigns:["Referral Wave"], notes:"Friend of a current rep. Easy intro.", files:[], log: mkLog([{ type:"stage", text:"Stage changed: → Followup", time:"9:30 AM, 1/12/26", by:"System" }]) },
  { id:276, name:"Cameron Voss", recruiter:"James D.", source:"Social Media", location:"Orem", age:23, phone:"(801) 555-2934", email:"cameron.voss@yahoo.com", dateAdded:"Feb 9, 2026", daysNoUpdate:16, stage:"mtg2_done", campaigns:[], notes:"", files:[], log: mkLog([{ type:"stage", text:"Stage changed: → Mtg2 Done", time:"8:45 AM, 1/12/26", by:"System" }]) },
  { id:277, name:"Bryce Campbell", recruiter:"James D.", source:"Referral", location:"Orem", age:19, phone:"(801) 555-2889", email:"bryce.campbell@gmail.com", dateAdded:"Jan 8, 2026", daysNoUpdate:27, stage:"lead", campaigns:[], notes:"", files:[], log: mkLog([{ type:"stage", text:"Stage changed: → Lead", time:"8:15 AM, 1/18/26", by:"System" }]) },
  { id:278, name:"Lily Nelson", recruiter:"Sarah M.", source:"Other", location:"Orem", age:23, phone:"(801) 555-5067", email:"lily.nelson@yahoo.com", dateAdded:"Feb 19, 2026", daysNoUpdate:26, stage:"mtg1_sched", campaigns:["Summer Trainings"], notes:"Asked good questions about comp plan.", files:[], log: mkLog([{ type:"stage", text:"Stage changed: → Mtg1 Sched", time:"8:45 AM, 1/15/26", by:"System" }]) },
  { id:279, name:"Tanner Okonkwo", recruiter:"James D.", source:"Shoulder Tapping", location:"Orem", age:24, phone:"(801) 555-6362", email:"tanner.okonkwo@yahoo.com", dateAdded:"May 19, 2026", daysNoUpdate:6, stage:"lead", campaigns:[], notes:"Returned missionary. Coachable and motivated.", files:[], log: mkLog([{ type:"stage", text:"Stage changed: → Lead", time:"9:15 AM, 1/5/26", by:"System" }]) },
  { id:280, name:"Noah Olsen", recruiter:"James D.", source:"Shoulder Tapping", location:"Orem", age:19, phone:"(801) 555-1391", email:"noah.olsen@icloud.com", dateAdded:"Jun 1, 2026", daysNoUpdate:30, stage:"lost", campaigns:[], notes:"", files:[], log: mkLog([{ type:"stage", text:"Stage changed: → Lost", time:"8:15 AM, 1/14/26", by:"System" }]) },
  { id:281, name:"Audrey Davis", recruiter:"James D.", source:"Network", location:"Orem", age:27, phone:"(801) 555-5584", email:"audrey.davis@outlook.com", dateAdded:"Dec 12, 2026", daysNoUpdate:13, stage:"contacted", campaigns:[], notes:"Referred by a current rep. Strong background.", files:[], log: mkLog([{ type:"stage", text:"Stage changed: → Contacted", time:"8:45 AM, 1/19/26", by:"System" }]) },
  { id:282, name:"Kaitlyn Davis", recruiter:"James D.", source:"Social Media", location:"Orem", age:25, phone:"(801) 555-3141", email:"kaitlyn.davis@icloud.com", dateAdded:"Dec 11, 2026", daysNoUpdate:22, stage:"mtg1_sched", campaigns:[], notes:"Has prior sales experience.", files:[], log: mkLog([{ type:"stage", text:"Stage changed: → Mtg1 Sched", time:"8:00 AM, 1/4/26", by:"System" }]) },
  { id:283, name:"Evan Ramirez", recruiter:"Sarah M.", source:"Network", location:"Orem", age:22, phone:"(801) 555-6145", email:"evan.ramirez@icloud.com", dateAdded:"May 15, 2026", daysNoUpdate:14, stage:"mtg1_done", campaigns:[], notes:"College athlete. Very competitive.", files:[], log: mkLog([{ type:"stage", text:"Stage changed: → Mtg1 Done", time:"8:15 AM, 2/5/26", by:"System" }]) },
  { id:284, name:"Luke Reid", recruiter:"Sarah M.", source:"Shoulder Tapping", location:"Orem", age:23, phone:"(801) 555-6828", email:"luke.reid@outlook.com", dateAdded:"Mar 1, 2026", daysNoUpdate:8, stage:"lost", campaigns:[], notes:"", files:[], log: mkLog([{ type:"stage", text:"Stage changed: → Lost", time:"8:00 AM, 2/4/26", by:"System" }]) },
  { id:285, name:"Colton Martin", recruiter:"James D.", source:"Network", location:"Orem", age:24, phone:"(801) 555-2010", email:"colton.martin@gmail.com", dateAdded:"Nov 21, 2025", daysNoUpdate:21, stage:"mtg2_sched", campaigns:[], notes:"Referred by a current rep. Strong background.", files:[], log: mkLog([{ type:"stage", text:"Stage changed: → Mtg2 Sched", time:"8:00 AM, 1/21/26", by:"System" }]) },
  { id:286, name:"Riley Duncan", recruiter:"Sarah M.", source:"Network", location:"Orem", age:19, phone:"(801) 555-2506", email:"riley.duncan@outlook.com", dateAdded:"Oct 14, 2026", daysNoUpdate:5, stage:"start_date", campaigns:[], notes:"", files:[], log: mkLog([{ type:"stage", text:"Stage changed: → Start Date", time:"9:15 AM, 2/7/26", by:"System" }]) },
  { id:287, name:"Trevor Roberts", recruiter:"James D.", source:"Network", location:"Orem", age:28, phone:"(801) 555-8307", email:"trevor.roberts@yahoo.com", dateAdded:"Nov 10, 2026", daysNoUpdate:7, stage:"followup", campaigns:[], notes:"", files:[], log: mkLog([{ type:"stage", text:"Stage changed: → Followup", time:"8:00 AM, 2/13/26", by:"System" }]) },
  { id:288, name:"Colton Howard", recruiter:"James D.", source:"Shoulder Tapping", location:"Orem", age:19, phone:"(801) 555-9614", email:"colton.howard@outlook.com", dateAdded:"Dec 12, 2026", daysNoUpdate:12, stage:"active", campaigns:[], notes:"", files:[], log: mkLog([{ type:"stage", text:"Stage changed: → Active", time:"9:45 AM, 2/6/26", by:"System" }]) },
  { id:289, name:"Aiden Stewart", recruiter:"Sarah M.", source:"Network", location:"Orem", age:27, phone:"(801) 555-1480", email:"aiden.stewart@outlook.com", dateAdded:"Oct 8, 2026", daysNoUpdate:11, stage:"bootcamp_in", campaigns:["Lost - Quarterly Follow-Up"], notes:"", files:[], log: mkLog([{ type:"stage", text:"Stage changed: → Bootcamp In", time:"8:15 AM, 2/12/26", by:"System" }]) },
  { id:290, name:"Nicholas Torres", recruiter:"Eli W.", source:"Referral", location:"Orem", age:19, phone:"(801) 555-6210", email:"nicholas.torres@outlook.com", dateAdded:"Dec 12, 2025", daysNoUpdate:22, stage:"followup", campaigns:[], notes:"Friend of a current rep. Easy intro.", files:[], log: mkLog([{ type:"stage", text:"Stage changed: → Followup", time:"9:15 AM, 2/2/26", by:"System" }]) },
  { id:291, name:"Luke Davis", recruiter:"James D.", source:"Shoulder Tapping", location:"Orem", age:24, phone:"(801) 555-4584", email:"luke.davis@outlook.com", dateAdded:"Oct 7, 2026", daysNoUpdate:29, stage:"lead", campaigns:[], notes:"Returned missionary. Coachable and motivated.", files:[], log: mkLog([{ type:"stage", text:"Stage changed: → Lead", time:"8:00 AM, 1/19/26", by:"System" }]) },
  { id:292, name:"Aaron Okonkwo", recruiter:"Sarah M.", source:"Other", location:"Orem", age:29, phone:"(801) 555-9622", email:"aaron.okonkwo@gmail.com", dateAdded:"Oct 4, 2026", daysNoUpdate:12, stage:"mtg1_done", campaigns:[], notes:"Connected via Instagram. No response yet.", files:[], log: mkLog([{ type:"stage", text:"Stage changed: → Mtg1 Done", time:"9:45 AM, 2/6/26", by:"System" }]) },
  { id:293, name:"Courtney Cross", recruiter:"Eli W.", source:"Shoulder Tapping", location:"Orem", age:25, phone:"(801) 555-4657", email:"courtney.cross@yahoo.com", dateAdded:"Dec 23, 2026", daysNoUpdate:9, stage:"lead", campaigns:["Referral Wave"], notes:"", files:[], log: mkLog([{ type:"stage", text:"Stage changed: → Lead", time:"9:00 AM, 1/20/26", by:"System" }]) },
  { id:294, name:"Ryder Rasmussen", recruiter:"Sarah M.", source:"Network", location:"Orem", age:22, phone:"(801) 555-2705", email:"ryder.rasmussen@outlook.com", dateAdded:"Jun 6, 2026", daysNoUpdate:11, stage:"lead", campaigns:[], notes:"", files:[], log: mkLog([{ type:"stage", text:"Stage changed: → Lead", time:"9:45 AM, 1/9/26", by:"System" }]) },
  { id:295, name:"Zachary Rivera", recruiter:"Sarah M.", source:"Referral", location:"Orem", age:19, phone:"(801) 555-6742", email:"zachary.rivera@gmail.com", dateAdded:"Aug 24, 2026", daysNoUpdate:12, stage:"lead", campaigns:[], notes:"", files:[], log: mkLog([{ type:"stage", text:"Stage changed: → Lead", time:"9:45 AM, 2/18/26", by:"System" }]) },
  { id:296, name:"Charlotte Jackson", recruiter:"James D.", source:"Shoulder Tapping", location:"Orem", age:23, phone:"(801) 555-4695", email:"charlotte.jackson@icloud.com", dateAdded:"Jun 9, 2026", daysNoUpdate:0, stage:"lead", campaigns:["Spring Push"], notes:"Referred by a current rep. Strong background.", files:[], log: mkLog([{ type:"stage", text:"Stage changed: → Lead", time:"8:30 AM, 2/23/26", by:"System" }]) },
  { id:297, name:"Lucas Peterson", recruiter:"James D.", source:"Network", location:"Orem", age:22, phone:"(801) 555-8113", email:"lucas.peterson@outlook.com", dateAdded:"Jul 23, 2026", daysNoUpdate:6, stage:"mtg1_sched", campaigns:[], notes:"Referred by a current rep. Strong background.", files:[], log: mkLog([{ type:"stage", text:"Stage changed: → Mtg1 Sched", time:"8:45 AM, 2/5/26", by:"System" }]) },
  { id:298, name:"Mateo Morgan", recruiter:"James D.", source:"Social Media", location:"Orem", age:29, phone:"(801) 555-8005", email:"mateo.morgan@gmail.com", dateAdded:"Aug 7, 2026", daysNoUpdate:19, stage:"lost", campaigns:["Referral Wave"], notes:"Referred by a current rep. Strong background.", files:[], log: mkLog([{ type:"stage", text:"Stage changed: → Lost", time:"9:00 AM, 2/26/26", by:"System" }]) },
  { id:299, name:"Emily Brooks", recruiter:"James D.", source:"Shoulder Tapping", location:"Orem", age:21, phone:"(801) 555-5341", email:"emily.brooks@icloud.com", dateAdded:"Jul 12, 2026", daysNoUpdate:11, stage:"mtg2_sched", campaigns:[], notes:"Friend of a current rep. Easy intro.", files:[], log: mkLog([{ type:"stage", text:"Stage changed: → Mtg2 Sched", time:"9:15 AM, 2/19/26", by:"System" }]) },
  { id:300, name:"Alexander King", recruiter:"Hunter C.", source:"Social Media", location:"Boise", age:25, phone:"(208) 555-2404", email:"alexander.king@gmail.com", dateAdded:"Oct 8, 2026", daysNoUpdate:24, stage:"active", campaigns:[], notes:"", files:[], log: mkLog([{ type:"stage", text:"Stage changed: → Active", time:"9:45 AM, 1/16/26", by:"System" }]) },
  { id:301, name:"Cash Anderson", recruiter:"Hunter C.", source:"Shoulder Tapping", location:"Boise", age:28, phone:"(208) 555-1568", email:"cash.anderson@icloud.com", dateAdded:"Oct 5, 2026", daysNoUpdate:21, stage:"bootcamp_out", campaigns:[], notes:"", files:[], log: mkLog([{ type:"stage", text:"Stage changed: → Bootcamp Out", time:"8:15 AM, 1/5/26", by:"System" }]) },
  { id:302, name:"James Ward", recruiter:"Peter N.", source:"Other", location:"Boise", age:21, phone:"(208) 555-8133", email:"james.ward@gmail.com", dateAdded:"Oct 9, 2026", daysNoUpdate:26, stage:"lost", campaigns:[], notes:"", files:[], log: mkLog([{ type:"stage", text:"Stage changed: → Lost", time:"8:00 AM, 2/18/26", by:"System" }]) },
  { id:303, name:"Emily Jenkins", recruiter:"Hunter C.", source:"Shoulder Tapping", location:"Boise", age:28, phone:"(208) 555-5525", email:"emily.jenkins@yahoo.com", dateAdded:"Sep 26, 2026", daysNoUpdate:18, stage:"lead", campaigns:["Summer Trainings"], notes:"", files:[], log: mkLog([{ type:"stage", text:"Stage changed: → Lead", time:"8:00 AM, 1/26/26", by:"System" }]) },
  { id:304, name:"Parker Sorensen", recruiter:"Logan P.", source:"Social Media", location:"Boise", age:28, phone:"(208) 555-7732", email:"parker.sorensen@yahoo.com", dateAdded:"Aug 2, 2026", daysNoUpdate:19, stage:"bootcamp_in", campaigns:[], notes:"Needs follow-up after initial contact.", files:[], log: mkLog([{ type:"stage", text:"Stage changed: → Bootcamp In", time:"9:00 AM, 2/11/26", by:"System" }]) },
  { id:305, name:"Spencer Miller", recruiter:"Logan P.", source:"Network", location:"Boise", age:23, phone:"(208) 555-5400", email:"spencer.miller@icloud.com", dateAdded:"Aug 28, 2026", daysNoUpdate:8, stage:"mtg1_sched", campaigns:[], notes:"College athlete. Very competitive.", files:[], log: mkLog([{ type:"stage", text:"Stage changed: → Mtg1 Sched", time:"9:30 AM, 2/24/26", by:"System" }]) },
  { id:306, name:"Grace Butler", recruiter:"Logan P.", source:"Network", location:"Boise", age:26, phone:"(208) 555-4079", email:"grace.butler@gmail.com", dateAdded:"Sep 28, 2026", daysNoUpdate:24, stage:"mtg2_done", campaigns:[], notes:"", files:[], log: mkLog([{ type:"stage", text:"Stage changed: → Mtg2 Done", time:"8:00 AM, 2/23/26", by:"System" }]) },
  { id:307, name:"Sydney Richardson", recruiter:"Hunter C.", source:"Network", location:"Boise", age:22, phone:"(208) 555-9589", email:"sydney.richardson@outlook.com", dateAdded:"Jan 8, 2026", daysNoUpdate:26, stage:"contacted", campaigns:[], notes:"", files:[], log: mkLog([{ type:"stage", text:"Stage changed: → Contacted", time:"8:30 AM, 2/27/26", by:"System" }]) },
  { id:308, name:"Brooklyn Bennett", recruiter:"Hunter C.", source:"Network", location:"Boise", age:26, phone:"(208) 555-3029", email:"brooklyn.bennett@icloud.com", dateAdded:"Aug 6, 2026", daysNoUpdate:19, stage:"mtg1_done", campaigns:[], notes:"", files:[], log: mkLog([{ type:"stage", text:"Stage changed: → Mtg1 Done", time:"8:30 AM, 1/10/26", by:"System" }]) },
  { id:309, name:"Lucas Bailey", recruiter:"Hunter C.", source:"Referral", location:"Boise", age:22, phone:"(208) 555-3669", email:"lucas.bailey@gmail.com", dateAdded:"Apr 22, 2026", daysNoUpdate:20, stage:"contacted", campaigns:[], notes:"", files:[], log: mkLog([{ type:"stage", text:"Stage changed: → Contacted", time:"8:00 AM, 2/5/26", by:"System" }]) },
  { id:310, name:"Nicholas Flores", recruiter:"Logan P.", source:"Shoulder Tapping", location:"Boise", age:29, phone:"(208) 555-4666", email:"nicholas.flores@gmail.com", dateAdded:"Jul 13, 2026", daysNoUpdate:8, stage:"mtg1_sched", campaigns:[], notes:"College athlete. Very competitive.", files:[], log: mkLog([{ type:"stage", text:"Stage changed: → Mtg1 Sched", time:"9:00 AM, 1/17/26", by:"System" }]) },
  { id:311, name:"Mia Perry", recruiter:"Hunter C.", source:"Network", location:"Boise", age:24, phone:"(208) 555-5890", email:"mia.perry@yahoo.com", dateAdded:"Nov 11, 2026", daysNoUpdate:8, stage:"lead", campaigns:[], notes:"", files:[], log: mkLog([{ type:"stage", text:"Stage changed: → Lead", time:"9:15 AM, 1/17/26", by:"System" }]) },
  { id:312, name:"Garrett Nielsen", recruiter:"Hunter C.", source:"Social Media", location:"Boise", age:19, phone:"(208) 555-7620", email:"garrett.nielsen@gmail.com", dateAdded:"Aug 10, 2026", daysNoUpdate:20, stage:"lead", campaigns:[], notes:"", files:[], log: mkLog([{ type:"stage", text:"Stage changed: → Lead", time:"8:15 AM, 2/24/26", by:"System" }]) },
  { id:313, name:"Jordan Norris", recruiter:"Hunter C.", source:"Social Media", location:"Boise", age:29, phone:"(208) 555-6873", email:"jordan.norris@icloud.com", dateAdded:"Sep 6, 2026", daysNoUpdate:28, stage:"lead", campaigns:["Referral Wave"], notes:"Asked good questions about comp plan.", files:[], log: mkLog([{ type:"stage", text:"Stage changed: → Lead", time:"8:30 AM, 1/8/26", by:"System" }]) },
  { id:314, name:"Emma Nelson", recruiter:"Logan P.", source:"Social Media", location:"Boise", age:23, phone:"(208) 555-7889", email:"emma.nelson@yahoo.com", dateAdded:"Feb 16, 2026", daysNoUpdate:14, stage:"followup", campaigns:[], notes:"", files:[], log: mkLog([{ type:"stage", text:"Stage changed: → Followup", time:"8:45 AM, 1/17/26", by:"System" }]) },
  { id:315, name:"Connor Sorensen", recruiter:"Logan P.", source:"Social Media", location:"Boise", age:21, phone:"(208) 555-9680", email:"connor.sorensen@icloud.com", dateAdded:"Jun 14, 2026", daysNoUpdate:6, stage:"lead", campaigns:["Q1 Orem"], notes:"Returned missionary. Coachable and motivated.", files:[], log: mkLog([{ type:"stage", text:"Stage changed: → Lead", time:"8:30 AM, 1/1/26", by:"System" }]) },
  { id:316, name:"Leah Roberts", recruiter:"Hunter C.", source:"Referral", location:"Boise", age:20, phone:"(208) 555-3762", email:"leah.roberts@outlook.com", dateAdded:"Oct 14, 2026", daysNoUpdate:4, stage:"bootcamp_in", campaigns:[], notes:"", files:[], log: mkLog([{ type:"stage", text:"Stage changed: → Bootcamp In", time:"9:00 AM, 1/18/26", by:"System" }]) },
  { id:317, name:"Cody Mackay", recruiter:"Logan P.", source:"Referral", location:"Boise", age:22, phone:"(208) 555-1230", email:"cody.mackay@yahoo.com", dateAdded:"Nov 1, 2025", daysNoUpdate:0, stage:"bootcamp_out", campaigns:["Lost - Quarterly Follow-Up", "Summer Trainings"], notes:"Asked good questions about comp plan.", files:[], log: mkLog([{ type:"stage", text:"Stage changed: → Bootcamp Out", time:"9:15 AM, 1/27/26", by:"System" }]) },
  { id:318, name:"Benjamin Evans", recruiter:"Hunter C.", source:"Shoulder Tapping", location:"Boise", age:24, phone:"(208) 555-8469", email:"benjamin.evans@yahoo.com", dateAdded:"Nov 5, 2026", daysNoUpdate:13, stage:"bootcamp_out", campaigns:[], notes:"", files:[], log: mkLog([{ type:"stage", text:"Stage changed: → Bootcamp Out", time:"8:15 AM, 2/1/26", by:"System" }]) },
  { id:319, name:"Sean Nelson", recruiter:"Hunter C.", source:"Network", location:"Boise", age:21, phone:"(208) 555-4460", email:"sean.nelson@outlook.com", dateAdded:"Jun 23, 2026", daysNoUpdate:3, stage:"bootcamp_out", campaigns:[], notes:"", files:[], log: mkLog([{ type:"stage", text:"Stage changed: → Bootcamp Out", time:"8:00 AM, 1/21/26", by:"System" }]) },
  { id:320, name:"Jackson Miller", recruiter:"Logan P.", source:"Social Media", location:"Boise", age:23, phone:"(208) 555-7828", email:"jackson.miller@gmail.com", dateAdded:"Dec 5, 2025", daysNoUpdate:15, stage:"active", campaigns:[], notes:"", files:[], log: mkLog([{ type:"stage", text:"Stage changed: → Active", time:"9:45 AM, 1/22/26", by:"System" }]) },
  { id:321, name:"Kelsey Carter", recruiter:"Peter N.", source:"Shoulder Tapping", location:"Boise", age:20, phone:"(208) 555-7862", email:"kelsey.carter@outlook.com", dateAdded:"Feb 26, 2026", daysNoUpdate:9, stage:"followup", campaigns:[], notes:"", files:[], log: mkLog([{ type:"stage", text:"Stage changed: → Followup", time:"9:15 AM, 2/23/26", by:"System" }]) },
  { id:322, name:"Victoria Phillips", recruiter:"Hunter C.", source:"Shoulder Tapping", location:"Boise", age:26, phone:"(208) 555-1645", email:"victoria.phillips@outlook.com", dateAdded:"Apr 1, 2026", daysNoUpdate:10, stage:"contacted", campaigns:[], notes:"", files:[], log: mkLog([{ type:"stage", text:"Stage changed: → Contacted", time:"9:15 AM, 1/25/26", by:"System" }]) },
  { id:323, name:"Paige Taylor", recruiter:"Hunter C.", source:"Network", location:"Boise", age:23, phone:"(208) 555-5192", email:"paige.taylor@gmail.com", dateAdded:"Jan 4, 2026", daysNoUpdate:14, stage:"mtg1_sched", campaigns:[], notes:"", files:[], log: mkLog([{ type:"stage", text:"Stage changed: → Mtg1 Sched", time:"9:30 AM, 2/24/26", by:"System" }]) },
  { id:324, name:"Eli Jackson", recruiter:"Peter N.", source:"Referral", location:"Boise", age:24, phone:"(208) 555-1158", email:"eli.jackson@gmail.com", dateAdded:"Aug 20, 2026", daysNoUpdate:11, stage:"lead", campaigns:[], notes:"Returned missionary. Coachable and motivated.", files:[], log: mkLog([{ type:"stage", text:"Stage changed: → Lead", time:"8:00 AM, 2/13/26", by:"System" }]) },
  { id:325, name:"Aubrey Carter", recruiter:"Logan P.", source:"Shoulder Tapping", location:"Boise", age:20, phone:"(208) 555-8835", email:"aubrey.carter@icloud.com", dateAdded:"Dec 24, 2025", daysNoUpdate:4, stage:"lead", campaigns:[], notes:"", files:[], log: mkLog([{ type:"stage", text:"Stage changed: → Lead", time:"8:45 AM, 2/26/26", by:"System" }]) },
  { id:326, name:"Kaitlyn Holt", recruiter:"Hunter C.", source:"Social Media", location:"Boise", age:28, phone:"(208) 555-3969", email:"kaitlyn.holt@icloud.com", dateAdded:"Nov 27, 2025", daysNoUpdate:0, stage:"mtg1_done", campaigns:[], notes:"", files:[], log: mkLog([{ type:"stage", text:"Stage changed: → Mtg1 Done", time:"9:45 AM, 1/3/26", by:"System" }]) },
  { id:327, name:"Cole Shaw", recruiter:"Hunter C.", source:"Referral", location:"Boise", age:28, phone:"(208) 555-1202", email:"cole.shaw@yahoo.com", dateAdded:"Oct 8, 2026", daysNoUpdate:23, stage:"bootcamp_out", campaigns:[], notes:"", files:[], log: mkLog([{ type:"stage", text:"Stage changed: → Bootcamp Out", time:"8:45 AM, 1/16/26", by:"System" }]) },
  { id:328, name:"Cruz Webb", recruiter:"Hunter C.", source:"Referral", location:"Boise", age:19, phone:"(208) 555-3435", email:"cruz.webb@icloud.com", dateAdded:"Nov 6, 2026", daysNoUpdate:0, stage:"followup", campaigns:[], notes:"", files:[], log: mkLog([{ type:"stage", text:"Stage changed: → Followup", time:"8:45 AM, 2/8/26", by:"System" }]) },
  { id:329, name:"Greyson Roberts", recruiter:"Peter N.", source:"Shoulder Tapping", location:"Boise", age:25, phone:"(208) 555-9305", email:"greyson.roberts@gmail.com", dateAdded:"Apr 3, 2026", daysNoUpdate:26, stage:"mtg2_sched", campaigns:[], notes:"", files:[], log: mkLog([{ type:"stage", text:"Stage changed: → Mtg2 Sched", time:"8:45 AM, 2/11/26", by:"System" }]) },
  { id:330, name:"Connor Price", recruiter:"Logan P.", source:"Social Media", location:"Boise", age:27, phone:"(208) 555-2681", email:"connor.price@gmail.com", dateAdded:"Feb 26, 2026", daysNoUpdate:0, stage:"active", campaigns:[], notes:"", files:[], log: mkLog([{ type:"stage", text:"Stage changed: → Active", time:"9:30 AM, 2/27/26", by:"System" }]) },
  { id:331, name:"Mateo Pierce", recruiter:"Logan P.", source:"Shoulder Tapping", location:"Boise", age:28, phone:"(208) 555-8445", email:"mateo.pierce@outlook.com", dateAdded:"Dec 22, 2026", daysNoUpdate:15, stage:"followup", campaigns:[], notes:"Has prior sales experience.", files:[], log: mkLog([{ type:"stage", text:"Stage changed: → Followup", time:"8:30 AM, 2/27/26", by:"System" }]) },
  { id:332, name:"Sterling Jenkins", recruiter:"Peter N.", source:"Referral", location:"Boise", age:21, phone:"(208) 555-2741", email:"sterling.jenkins@yahoo.com", dateAdded:"Dec 24, 2026", daysNoUpdate:26, stage:"bootcamp_in", campaigns:["Summer Trainings"], notes:"Works full-time but open to switching.", files:[], log: mkLog([{ type:"stage", text:"Stage changed: → Bootcamp In", time:"8:45 AM, 1/23/26", by:"System" }]) },
  { id:333, name:"Huxley White", recruiter:"Hunter C.", source:"Referral", location:"Boise", age:20, phone:"(208) 555-1761", email:"huxley.white@icloud.com", dateAdded:"Aug 15, 2026", daysNoUpdate:24, stage:"followup", campaigns:[], notes:"Met at a local event. Seemed interested.", files:[], log: mkLog([{ type:"stage", text:"Stage changed: → Followup", time:"9:45 AM, 1/23/26", by:"System" }]) },
  { id:334, name:"Bailey Torres", recruiter:"Logan P.", source:"Referral", location:"Boise", age:24, phone:"(208) 555-2696", email:"bailey.torres@outlook.com", dateAdded:"Jul 14, 2026", daysNoUpdate:16, stage:"followup", campaigns:[], notes:"", files:[], log: mkLog([{ type:"stage", text:"Stage changed: → Followup", time:"9:45 AM, 1/5/26", by:"System" }]) },
  { id:335, name:"Chloe Butler", recruiter:"Logan P.", source:"Referral", location:"Boise", age:29, phone:"(208) 555-9975", email:"chloe.butler@yahoo.com", dateAdded:"Apr 7, 2026", daysNoUpdate:6, stage:"active", campaigns:[], notes:"", files:[], log: mkLog([{ type:"stage", text:"Stage changed: → Active", time:"8:15 AM, 2/23/26", by:"System" }]) },
  { id:336, name:"Eli Cruz", recruiter:"Hunter C.", source:"Shoulder Tapping", location:"Boise", age:25, phone:"(208) 555-8870", email:"eli.cruz@yahoo.com", dateAdded:"Dec 27, 2026", daysNoUpdate:21, stage:"lost", campaigns:[], notes:"", files:[], log: mkLog([{ type:"stage", text:"Stage changed: → Lost", time:"8:00 AM, 1/13/26", by:"System" }]) },
  { id:337, name:"Jeremiah Miller", recruiter:"Logan P.", source:"Referral", location:"Boise", age:23, phone:"(208) 555-4275", email:"jeremiah.miller@gmail.com", dateAdded:"May 5, 2026", daysNoUpdate:21, stage:"lead", campaigns:[], notes:"Asked good questions about comp plan.", files:[], log: mkLog([{ type:"stage", text:"Stage changed: → Lead", time:"8:30 AM, 2/4/26", by:"System" }]) },
  { id:338, name:"Courtney Christensen", recruiter:"Peter N.", source:"Shoulder Tapping", location:"Boise", age:23, phone:"(208) 555-7371", email:"courtney.christensen@outlook.com", dateAdded:"Nov 2, 2026", daysNoUpdate:22, stage:"lost", campaigns:[], notes:"", files:[], log: mkLog([{ type:"stage", text:"Stage changed: → Lost", time:"9:00 AM, 1/24/26", by:"System" }]) },
  { id:339, name:"Jared Flores", recruiter:"Hunter C.", source:"Referral", location:"Boise", age:24, phone:"(208) 555-4695", email:"jared.flores@icloud.com", dateAdded:"Oct 18, 2026", daysNoUpdate:24, stage:"lost", campaigns:[], notes:"", files:[], log: mkLog([{ type:"stage", text:"Stage changed: → Lost", time:"9:45 AM, 1/22/26", by:"System" }]) },
  { id:340, name:"Samuel Nguyen", recruiter:"Peter N.", source:"Social Media", location:"Boise", age:23, phone:"(208) 555-9418", email:"samuel.nguyen@outlook.com", dateAdded:"May 5, 2026", daysNoUpdate:17, stage:"mtg2_done", campaigns:[], notes:"Returned missionary. Coachable and motivated.", files:[], log: mkLog([{ type:"stage", text:"Stage changed: → Mtg2 Done", time:"9:15 AM, 1/5/26", by:"System" }]) },
  { id:341, name:"Beckett Flores", recruiter:"Logan P.", source:"Referral", location:"Boise", age:24, phone:"(208) 555-5934", email:"beckett.flores@gmail.com", dateAdded:"Dec 11, 2025", daysNoUpdate:2, stage:"active", campaigns:[], notes:"", files:[], log: mkLog([{ type:"stage", text:"Stage changed: → Active", time:"8:45 AM, 2/3/26", by:"System" }]) },
  { id:342, name:"Ace Nelson", recruiter:"Logan P.", source:"Social Media", location:"Boise", age:28, phone:"(208) 555-6437", email:"ace.nelson@outlook.com", dateAdded:"Aug 18, 2026", daysNoUpdate:16, stage:"contacted", campaigns:["Spring Push", "Summer Trainings"], notes:"", files:[], log: mkLog([{ type:"stage", text:"Stage changed: → Contacted", time:"8:00 AM, 2/13/26", by:"System" }]) },
  { id:343, name:"Eli Bailey", recruiter:"Hunter C.", source:"Social Media", location:"Boise", age:24, phone:"(208) 555-9851", email:"eli.bailey@yahoo.com", dateAdded:"Sep 15, 2026", daysNoUpdate:16, stage:"bootcamp_out", campaigns:["Lost - Quarterly Follow-Up"], notes:"", files:[], log: mkLog([{ type:"stage", text:"Stage changed: → Bootcamp Out", time:"8:15 AM, 1/21/26", by:"System" }]) },
  { id:344, name:"Daniel Green", recruiter:"Peter N.", source:"Network", location:"Boise", age:25, phone:"(208) 555-7950", email:"daniel.green@outlook.com", dateAdded:"Feb 24, 2026", daysNoUpdate:20, stage:"lost", campaigns:["Topgolf Invite List", "Q1 Orem"], notes:"Connected via Instagram. No response yet.", files:[], log: mkLog([{ type:"stage", text:"Stage changed: → Lost", time:"9:00 AM, 1/9/26", by:"System" }]) },
  { id:345, name:"Victoria Bailey", recruiter:"Logan P.", source:"Social Media", location:"Boise", age:29, phone:"(208) 555-7626", email:"victoria.bailey@icloud.com", dateAdded:"Sep 1, 2026", daysNoUpdate:3, stage:"mtg2_sched", campaigns:[], notes:"", files:[], log: mkLog([{ type:"stage", text:"Stage changed: → Mtg2 Sched", time:"8:30 AM, 1/10/26", by:"System" }]) },
  { id:346, name:"Knox Butler", recruiter:"Logan P.", source:"Social Media", location:"Boise", age:19, phone:"(208) 555-5612", email:"knox.butler@gmail.com", dateAdded:"Mar 18, 2026", daysNoUpdate:15, stage:"lost", campaigns:["Q1 Orem", "IG Blitz Jan"], notes:"Connected via Instagram. No response yet.", files:[], log: mkLog([{ type:"stage", text:"Stage changed: → Lost", time:"9:30 AM, 1/18/26", by:"System" }]) },
  { id:347, name:"Brooke Allen", recruiter:"Peter N.", source:"Shoulder Tapping", location:"Boise", age:27, phone:"(208) 555-1684", email:"brooke.allen@gmail.com", dateAdded:"Feb 10, 2026", daysNoUpdate:17, stage:"mtg2_sched", campaigns:[], notes:"", files:[], log: mkLog([{ type:"stage", text:"Stage changed: → Mtg2 Sched", time:"9:15 AM, 2/21/26", by:"System" }]) },
  { id:348, name:"Cassidy Allen", recruiter:"Peter N.", source:"Shoulder Tapping", location:"Boise", age:22, phone:"(208) 555-4014", email:"cassidy.allen@outlook.com", dateAdded:"Mar 22, 2026", daysNoUpdate:3, stage:"contacted", campaigns:[], notes:"", files:[], log: mkLog([{ type:"stage", text:"Stage changed: → Contacted", time:"9:00 AM, 2/22/26", by:"System" }]) },
  { id:349, name:"Michael Campbell", recruiter:"Hunter C.", source:"Shoulder Tapping", location:"Boise", age:24, phone:"(208) 555-4234", email:"michael.campbell@gmail.com", dateAdded:"Nov 21, 2025", daysNoUpdate:4, stage:"mtg1_sched", campaigns:["Summer Trainings"], notes:"", files:[], log: mkLog([{ type:"stage", text:"Stage changed: → Mtg1 Sched", time:"9:30 AM, 2/23/26", by:"System" }]) },
  { id:350, name:"Haley King", recruiter:"Logan P.", source:"Network", location:"Boise", age:22, phone:"(208) 555-6182", email:"haley.king@yahoo.com", dateAdded:"Apr 23, 2026", daysNoUpdate:25, stage:"mtg1_sched", campaigns:[], notes:"", files:[], log: mkLog([{ type:"stage", text:"Stage changed: → Mtg1 Sched", time:"9:45 AM, 2/15/26", by:"System" }]) },
  { id:351, name:"Olivia Okonkwo", recruiter:"Hunter C.", source:"Network", location:"Boise", age:28, phone:"(208) 555-8978", email:"olivia.okonkwo@yahoo.com", dateAdded:"May 28, 2026", daysNoUpdate:2, stage:"lost", campaigns:[], notes:"Referred by a current rep. Strong background.", files:[], log: mkLog([{ type:"stage", text:"Stage changed: → Lost", time:"8:00 AM, 1/27/26", by:"System" }]) },
  { id:352, name:"Bailey Patterson", recruiter:"Peter N.", source:"Shoulder Tapping", location:"Boise", age:27, phone:"(208) 555-4485", email:"bailey.patterson@icloud.com", dateAdded:"Nov 25, 2025", daysNoUpdate:15, stage:"active", campaigns:[], notes:"Needs follow-up after initial contact.", files:[], log: mkLog([{ type:"stage", text:"Stage changed: → Active", time:"9:15 AM, 2/17/26", by:"System" }]) },
  { id:353, name:"Paige Thomas", recruiter:"Hunter C.", source:"Network", location:"Boise", age:28, phone:"(208) 555-6961", email:"paige.thomas@icloud.com", dateAdded:"Mar 25, 2026", daysNoUpdate:21, stage:"contacted", campaigns:[], notes:"Needs follow-up after initial contact.", files:[], log: mkLog([{ type:"stage", text:"Stage changed: → Contacted", time:"8:45 AM, 2/2/26", by:"System" }]) },
  { id:354, name:"Jordan Cruz", recruiter:"Peter N.", source:"Social Media", location:"Boise", age:19, phone:"(208) 555-4796", email:"jordan.cruz@icloud.com", dateAdded:"Apr 17, 2026", daysNoUpdate:21, stage:"contacted", campaigns:[], notes:"", files:[], log: mkLog([{ type:"stage", text:"Stage changed: → Contacted", time:"8:00 AM, 2/4/26", by:"System" }]) },
  { id:355, name:"Kelsey Larsen", recruiter:"Hunter C.", source:"Shoulder Tapping", location:"Boise", age:25, phone:"(208) 555-5314", email:"kelsey.larsen@yahoo.com", dateAdded:"Jul 12, 2026", daysNoUpdate:20, stage:"lead", campaigns:[], notes:"", files:[], log: mkLog([{ type:"stage", text:"Stage changed: → Lead", time:"8:45 AM, 2/27/26", by:"System" }]) },
  { id:356, name:"Cruz Sanders", recruiter:"Hunter C.", source:"Referral", location:"Boise", age:21, phone:"(208) 555-1108", email:"cruz.sanders@icloud.com", dateAdded:"Feb 17, 2026", daysNoUpdate:7, stage:"start_date", campaigns:["Summer Trainings"], notes:"", files:[], log: mkLog([{ type:"stage", text:"Stage changed: → Start Date", time:"8:15 AM, 2/26/26", by:"System" }]) },
  { id:357, name:"Greyson Moss", recruiter:"Hunter C.", source:"Shoulder Tapping", location:"Boise", age:28, phone:"(208) 555-8889", email:"greyson.moss@gmail.com", dateAdded:"Nov 27, 2026", daysNoUpdate:5, stage:"contacted", campaigns:["Summer Trainings"], notes:"", files:[], log: mkLog([{ type:"stage", text:"Stage changed: → Contacted", time:"8:15 AM, 1/19/26", by:"System" }]) },
  { id:358, name:"Jeremiah Davis", recruiter:"Peter N.", source:"Shoulder Tapping", location:"Boise", age:28, phone:"(208) 555-5231", email:"jeremiah.davis@outlook.com", dateAdded:"Nov 1, 2026", daysNoUpdate:18, stage:"mtg2_sched", campaigns:[], notes:"Needs follow-up after initial contact.", files:[], log: mkLog([{ type:"stage", text:"Stage changed: → Mtg2 Sched", time:"9:45 AM, 1/8/26", by:"System" }]) },
  { id:359, name:"Chloe Flores", recruiter:"Hunter C.", source:"Referral", location:"Boise", age:21, phone:"(208) 555-3979", email:"chloe.flores@outlook.com", dateAdded:"Nov 11, 2026", daysNoUpdate:23, stage:"contacted", campaigns:[], notes:"Works full-time but open to switching.", files:[], log: mkLog([{ type:"stage", text:"Stage changed: → Contacted", time:"9:15 AM, 1/1/26", by:"System" }]) },
  { id:360, name:"Cody Barnes", recruiter:"Hunter C.", source:"Network", location:"Boise", age:28, phone:"(208) 555-3450", email:"cody.barnes@icloud.com", dateAdded:"Jan 26, 2026", daysNoUpdate:19, stage:"bootcamp_in", campaigns:["IG Blitz Jan"], notes:"", files:[], log: mkLog([{ type:"stage", text:"Stage changed: → Bootcamp In", time:"8:45 AM, 2/12/26", by:"System" }]) },
  { id:361, name:"Benjamin Ford", recruiter:"Logan P.", source:"Referral", location:"Boise", age:24, phone:"(208) 555-4759", email:"benjamin.ford@icloud.com", dateAdded:"Dec 25, 2025", daysNoUpdate:18, stage:"mtg2_sched", campaigns:[], notes:"Has prior sales experience.", files:[], log: mkLog([{ type:"stage", text:"Stage changed: → Mtg2 Sched", time:"8:30 AM, 2/9/26", by:"System" }]) },
  { id:362, name:"Chase Smith", recruiter:"Peter N.", source:"Shoulder Tapping", location:"Boise", age:29, phone:"(208) 555-9561", email:"chase.smith@gmail.com", dateAdded:"Dec 26, 2026", daysNoUpdate:6, stage:"mtg2_sched", campaigns:[], notes:"Works full-time but open to switching.", files:[], log: mkLog([{ type:"stage", text:"Stage changed: → Mtg2 Sched", time:"9:30 AM, 2/19/26", by:"System" }]) },
  { id:363, name:"Sophia Simmons", recruiter:"Peter N.", source:"Social Media", location:"Boise", age:26, phone:"(208) 555-7511", email:"sophia.simmons@yahoo.com", dateAdded:"Jun 18, 2026", daysNoUpdate:5, stage:"active", campaigns:[], notes:"", files:[], log: mkLog([{ type:"stage", text:"Stage changed: → Active", time:"9:45 AM, 1/28/26", by:"System" }]) },
  { id:364, name:"Connor Voss", recruiter:"Hunter C.", source:"Other", location:"Boise", age:22, phone:"(208) 555-8317", email:"connor.voss@outlook.com", dateAdded:"Jul 26, 2026", daysNoUpdate:16, stage:"lead", campaigns:[], notes:"", files:[], log: mkLog([{ type:"stage", text:"Stage changed: → Lead", time:"8:15 AM, 2/21/26", by:"System" }]) },
  { id:365, name:"Noah Holman", recruiter:"Logan P.", source:"Other", location:"Boise", age:20, phone:"(208) 555-3381", email:"noah.holman@gmail.com", dateAdded:"May 8, 2026", daysNoUpdate:2, stage:"mtg2_done", campaigns:["Referral Wave"], notes:"", files:[], log: mkLog([{ type:"stage", text:"Stage changed: → Mtg2 Done", time:"9:30 AM, 1/25/26", by:"System" }]) },
  { id:366, name:"Nicholas Larsen", recruiter:"Peter N.", source:"Network", location:"Boise", age:27, phone:"(208) 555-8192", email:"nicholas.larsen@icloud.com", dateAdded:"Apr 2, 2026", daysNoUpdate:9, stage:"lost", campaigns:[], notes:"", files:[], log: mkLog([{ type:"stage", text:"Stage changed: → Lost", time:"9:15 AM, 1/6/26", by:"System" }]) },
  { id:367, name:"Jack Roberts", recruiter:"Hunter C.", source:"Social Media", location:"Boise", age:22, phone:"(208) 555-6785", email:"jack.roberts@icloud.com", dateAdded:"Jan 24, 2026", daysNoUpdate:16, stage:"followup", campaigns:[], notes:"", files:[], log: mkLog([{ type:"stage", text:"Stage changed: → Followup", time:"9:30 AM, 2/8/26", by:"System" }]) },
  { id:368, name:"Tyler James", recruiter:"Logan P.", source:"Network", location:"Boise", age:20, phone:"(208) 555-1076", email:"tyler.james@icloud.com", dateAdded:"Feb 17, 2026", daysNoUpdate:17, stage:"bootcamp_out", campaigns:[], notes:"Asked good questions about comp plan.", files:[], log: mkLog([{ type:"stage", text:"Stage changed: → Bootcamp Out", time:"9:30 AM, 2/13/26", by:"System" }]) },
  { id:369, name:"Morgan Kelly", recruiter:"Logan P.", source:"Referral", location:"Boise", age:19, phone:"(208) 555-6565", email:"morgan.kelly@outlook.com", dateAdded:"Feb 9, 2026", daysNoUpdate:15, stage:"followup", campaigns:[], notes:"", files:[], log: mkLog([{ type:"stage", text:"Stage changed: → Followup", time:"8:15 AM, 2/14/26", by:"System" }]) },
  { id:370, name:"Emma Barnes", recruiter:"Peter N.", source:"Social Media", location:"Boise", age:29, phone:"(208) 555-5314", email:"emma.barnes@gmail.com", dateAdded:"Jun 3, 2026", daysNoUpdate:23, stage:"mtg2_sched", campaigns:[], notes:"", files:[], log: mkLog([{ type:"stage", text:"Stage changed: → Mtg2 Sched", time:"9:15 AM, 1/16/26", by:"System" }]) },
  { id:371, name:"Cody Hall", recruiter:"Peter N.", source:"Network", location:"Boise", age:28, phone:"(208) 555-5348", email:"cody.hall@outlook.com", dateAdded:"Mar 25, 2026", daysNoUpdate:11, stage:"contacted", campaigns:["Referral Wave"], notes:"", files:[], log: mkLog([{ type:"stage", text:"Stage changed: → Contacted", time:"9:00 AM, 1/28/26", by:"System" }]) },
  { id:372, name:"Hailey Bell", recruiter:"Hunter C.", source:"Referral", location:"Boise", age:21, phone:"(208) 555-9066", email:"hailey.bell@yahoo.com", dateAdded:"Sep 9, 2026", daysNoUpdate:24, stage:"bootcamp_in", campaigns:["Topgolf Invite List"], notes:"", files:[], log: mkLog([{ type:"stage", text:"Stage changed: → Bootcamp In", time:"9:45 AM, 1/17/26", by:"System" }]) },
  { id:373, name:"Cruz Cooper", recruiter:"Peter N.", source:"Referral", location:"Boise", age:24, phone:"(208) 555-8490", email:"cruz.cooper@outlook.com", dateAdded:"Jan 1, 2026", daysNoUpdate:22, stage:"start_date", campaigns:[], notes:"Returned missionary. Coachable and motivated.", files:[], log: mkLog([{ type:"stage", text:"Stage changed: → Start Date", time:"9:15 AM, 2/8/26", by:"System" }]) },
  { id:374, name:"Brock Brooks", recruiter:"Peter N.", source:"Shoulder Tapping", location:"Boise", age:25, phone:"(208) 555-6995", email:"brock.brooks@yahoo.com", dateAdded:"Jun 12, 2026", daysNoUpdate:22, stage:"contacted", campaigns:[], notes:"Connected via Instagram. No response yet.", files:[], log: mkLog([{ type:"stage", text:"Stage changed: → Contacted", time:"8:00 AM, 2/26/26", by:"System" }]) },
  { id:375, name:"Spencer Perry", recruiter:"Peter N.", source:"Network", location:"Boise", age:26, phone:"(208) 555-7240", email:"spencer.perry@icloud.com", dateAdded:"Jan 6, 2026", daysNoUpdate:25, stage:"lead", campaigns:[], notes:"", files:[], log: mkLog([{ type:"stage", text:"Stage changed: → Lead", time:"9:45 AM, 2/9/26", by:"System" }]) },
  { id:376, name:"Courtney Spencer", recruiter:"Peter N.", source:"Referral", location:"Boise", age:22, phone:"(208) 555-7527", email:"courtney.spencer@gmail.com", dateAdded:"May 16, 2026", daysNoUpdate:26, stage:"lead", campaigns:[], notes:"", files:[], log: mkLog([{ type:"stage", text:"Stage changed: → Lead", time:"9:30 AM, 2/12/26", by:"System" }]) },
  { id:377, name:"Jackson Cox", recruiter:"Hunter C.", source:"Other", location:"Boise", age:28, phone:"(208) 555-6752", email:"jackson.cox@gmail.com", dateAdded:"Nov 21, 2025", daysNoUpdate:18, stage:"contacted", campaigns:[], notes:"Returned missionary. Coachable and motivated.", files:[], log: mkLog([{ type:"stage", text:"Stage changed: → Contacted", time:"9:45 AM, 1/13/26", by:"System" }]) },
  { id:378, name:"Parker Watson", recruiter:"Hunter C.", source:"Referral", location:"Boise", age:25, phone:"(208) 555-3745", email:"parker.watson@outlook.com", dateAdded:"Oct 19, 2026", daysNoUpdate:20, stage:"mtg1_sched", campaigns:[], notes:"Connected via Instagram. No response yet.", files:[], log: mkLog([{ type:"stage", text:"Stage changed: → Mtg1 Sched", time:"9:15 AM, 2/11/26", by:"System" }]) },
  { id:379, name:"Sterling Blake", recruiter:"Logan P.", source:"Referral", location:"Boise", age:28, phone:"(208) 555-7479", email:"sterling.blake@yahoo.com", dateAdded:"Aug 14, 2026", daysNoUpdate:16, stage:"mtg1_done", campaigns:["Summer Trainings"], notes:"", files:[], log: mkLog([{ type:"stage", text:"Stage changed: → Mtg1 Done", time:"9:00 AM, 1/6/26", by:"System" }]) },
  { id:380, name:"Emily White", recruiter:"Logan P.", source:"Shoulder Tapping", location:"Boise", age:25, phone:"(208) 555-2045", email:"emily.white@gmail.com", dateAdded:"Feb 4, 2026", daysNoUpdate:16, stage:"lead", campaigns:[], notes:"Works full-time but open to switching.", files:[], log: mkLog([{ type:"stage", text:"Stage changed: → Lead", time:"9:15 AM, 1/24/26", by:"System" }]) },
  { id:381, name:"Tanner Gray", recruiter:"Hunter C.", source:"Referral", location:"Boise", age:19, phone:"(208) 555-3150", email:"tanner.gray@outlook.com", dateAdded:"Jun 28, 2026", daysNoUpdate:21, stage:"lead", campaigns:[], notes:"", files:[], log: mkLog([{ type:"stage", text:"Stage changed: → Lead", time:"9:45 AM, 1/23/26", by:"System" }]) },
  { id:382, name:"Tiffany Torres", recruiter:"Hunter C.", source:"Shoulder Tapping", location:"Boise", age:23, phone:"(208) 555-8126", email:"tiffany.torres@icloud.com", dateAdded:"Jun 16, 2026", daysNoUpdate:29, stage:"active", campaigns:[], notes:"", files:[], log: mkLog([{ type:"stage", text:"Stage changed: → Active", time:"9:45 AM, 2/5/26", by:"System" }]) },
  { id:383, name:"Knox Johnson", recruiter:"Peter N.", source:"Social Media", location:"Boise", age:27, phone:"(208) 555-9574", email:"knox.johnson@gmail.com", dateAdded:"Dec 16, 2026", daysNoUpdate:0, stage:"bootcamp_in", campaigns:[], notes:"", files:[], log: mkLog([{ type:"stage", text:"Stage changed: → Bootcamp In", time:"9:15 AM, 1/18/26", by:"System" }]) },
  { id:384, name:"Mia Hill", recruiter:"Logan P.", source:"Network", location:"Boise", age:29, phone:"(208) 555-8161", email:"mia.hill@icloud.com", dateAdded:"Jul 8, 2026", daysNoUpdate:12, stage:"lost", campaigns:["IG Blitz Jan"], notes:"", files:[], log: mkLog([{ type:"stage", text:"Stage changed: → Lost", time:"9:30 AM, 2/14/26", by:"System" }]) },
  { id:385, name:"Chase Spencer", recruiter:"Peter N.", source:"Social Media", location:"Boise", age:26, phone:"(208) 555-3988", email:"chase.spencer@gmail.com", dateAdded:"Aug 9, 2026", daysNoUpdate:19, stage:"lost", campaigns:["Summer Trainings"], notes:"Asked good questions about comp plan.", files:[], log: mkLog([{ type:"stage", text:"Stage changed: → Lost", time:"8:15 AM, 1/10/26", by:"System" }]) },
  { id:386, name:"Brock Thompson", recruiter:"Peter N.", source:"Network", location:"Boise", age:26, phone:"(208) 555-1134", email:"brock.thompson@icloud.com", dateAdded:"Jun 14, 2026", daysNoUpdate:6, stage:"lead", campaigns:[], notes:"", files:[], log: mkLog([{ type:"stage", text:"Stage changed: → Lead", time:"9:45 AM, 1/11/26", by:"System" }]) },
  { id:387, name:"Wyatt Bishop", recruiter:"Logan P.", source:"Referral", location:"Boise", age:27, phone:"(208) 555-1918", email:"wyatt.bishop@outlook.com", dateAdded:"Mar 7, 2026", daysNoUpdate:15, stage:"lead", campaigns:[], notes:"", files:[], log: mkLog([{ type:"stage", text:"Stage changed: → Lead", time:"8:15 AM, 2/25/26", by:"System" }]) },
  { id:388, name:"Riley Rivera", recruiter:"Logan P.", source:"Referral", location:"Boise", age:27, phone:"(208) 555-4263", email:"riley.rivera@gmail.com", dateAdded:"Apr 16, 2026", daysNoUpdate:21, stage:"lead", campaigns:[], notes:"", files:[], log: mkLog([{ type:"stage", text:"Stage changed: → Lead", time:"9:15 AM, 1/24/26", by:"System" }]) },
  { id:389, name:"Shelby Barnes", recruiter:"Logan P.", source:"Shoulder Tapping", location:"Boise", age:24, phone:"(208) 555-5150", email:"shelby.barnes@gmail.com", dateAdded:"Jan 28, 2026", daysNoUpdate:28, stage:"contacted", campaigns:[], notes:"Works full-time but open to switching.", files:[], log: mkLog([{ type:"stage", text:"Stage changed: → Contacted", time:"9:00 AM, 1/26/26", by:"System" }]) },
  { id:390, name:"Carter Patterson", recruiter:"Peter N.", source:"Network", location:"Boise", age:28, phone:"(208) 555-7484", email:"carter.patterson@gmail.com", dateAdded:"Dec 16, 2025", daysNoUpdate:25, stage:"lead", campaigns:[], notes:"Connected via Instagram. No response yet.", files:[], log: mkLog([{ type:"stage", text:"Stage changed: → Lead", time:"9:00 AM, 2/25/26", by:"System" }]) },
  { id:391, name:"Alexander Davis", recruiter:"Hunter C.", source:"Shoulder Tapping", location:"Boise", age:21, phone:"(208) 555-3521", email:"alexander.davis@yahoo.com", dateAdded:"Apr 11, 2026", daysNoUpdate:15, stage:"lead", campaigns:[], notes:"", files:[], log: mkLog([{ type:"stage", text:"Stage changed: → Lead", time:"8:00 AM, 2/12/26", by:"System" }]) },
  { id:392, name:"Nolan Campbell", recruiter:"Hunter C.", source:"Social Media", location:"Boise", age:27, phone:"(208) 555-8951", email:"nolan.campbell@gmail.com", dateAdded:"Aug 7, 2026", daysNoUpdate:22, stage:"mtg1_sched", campaigns:[], notes:"", files:[], log: mkLog([{ type:"stage", text:"Stage changed: → Mtg1 Sched", time:"9:30 AM, 1/3/26", by:"System" }]) },
  { id:393, name:"Ashley King", recruiter:"Logan P.", source:"Shoulder Tapping", location:"Boise", age:19, phone:"(208) 555-5844", email:"ashley.king@icloud.com", dateAdded:"Nov 17, 2026", daysNoUpdate:24, stage:"start_date", campaigns:[], notes:"", files:[], log: mkLog([{ type:"stage", text:"Stage changed: → Start Date", time:"9:15 AM, 2/24/26", by:"System" }]) },
  { id:394, name:"Daniel Webb", recruiter:"Hunter C.", source:"Referral", location:"Boise", age:21, phone:"(208) 555-4110", email:"daniel.webb@icloud.com", dateAdded:"May 11, 2026", daysNoUpdate:19, stage:"active", campaigns:[], notes:"Asked good questions about comp plan.", files:[], log: mkLog([{ type:"stage", text:"Stage changed: → Active", time:"8:00 AM, 1/6/26", by:"System" }]) },
  { id:395, name:"Oliver Flores", recruiter:"Peter N.", source:"Network", location:"Boise", age:29, phone:"(208) 555-8952", email:"oliver.flores@gmail.com", dateAdded:"Jul 22, 2026", daysNoUpdate:26, stage:"followup", campaigns:[], notes:"", files:[], log: mkLog([{ type:"stage", text:"Stage changed: → Followup", time:"9:00 AM, 2/8/26", by:"System" }]) },
  { id:396, name:"Owen Johnson", recruiter:"Peter N.", source:"Shoulder Tapping", location:"Boise", age:19, phone:"(208) 555-9051", email:"owen.johnson@outlook.com", dateAdded:"Sep 24, 2026", daysNoUpdate:11, stage:"lost", campaigns:[], notes:"", files:[], log: mkLog([{ type:"stage", text:"Stage changed: → Lost", time:"8:30 AM, 1/24/26", by:"System" }]) },
  { id:397, name:"Owen Knight", recruiter:"Peter N.", source:"Other", location:"Boise", age:20, phone:"(208) 555-2276", email:"owen.knight@yahoo.com", dateAdded:"Apr 18, 2026", daysNoUpdate:23, stage:"lead", campaigns:["IG Blitz Jan"], notes:"", files:[], log: mkLog([{ type:"stage", text:"Stage changed: → Lead", time:"8:45 AM, 1/25/26", by:"System" }]) },
  { id:398, name:"Kendall Cook", recruiter:"Peter N.", source:"Network", location:"Boise", age:27, phone:"(208) 555-7997", email:"kendall.cook@icloud.com", dateAdded:"Sep 11, 2026", daysNoUpdate:12, stage:"lead", campaigns:[], notes:"", files:[], log: mkLog([{ type:"stage", text:"Stage changed: → Lead", time:"9:30 AM, 2/28/26", by:"System" }]) },
  { id:399, name:"Mia Cox", recruiter:"Hunter C.", source:"Network", location:"Boise", age:22, phone:"(208) 555-6299", email:"mia.cox@icloud.com", dateAdded:"Sep 24, 2026", daysNoUpdate:12, stage:"active", campaigns:[], notes:"", files:[], log: mkLog([{ type:"stage", text:"Stage changed: → Active", time:"9:00 AM, 1/10/26", by:"System" }]) },
  { id:400, name:"Logan Barnes", recruiter:"Peter N.", source:"Social Media", location:"Boise", age:22, phone:"(208) 555-5945", email:"logan.barnes@outlook.com", dateAdded:"Jun 1, 2026", daysNoUpdate:27, stage:"contacted", campaigns:[], notes:"", files:[], log: mkLog([{ type:"stage", text:"Stage changed: → Contacted", time:"8:00 AM, 1/15/26", by:"System" }]) },
  { id:401, name:"Olivia King", recruiter:"Logan P.", source:"Referral", location:"Boise", age:22, phone:"(208) 555-5341", email:"olivia.king@outlook.com", dateAdded:"May 3, 2026", daysNoUpdate:8, stage:"contacted", campaigns:[], notes:"Referred by a current rep. Strong background.", files:[], log: mkLog([{ type:"stage", text:"Stage changed: → Contacted", time:"9:45 AM, 1/16/26", by:"System" }]) },
  { id:402, name:"Kendall Pierce", recruiter:"Peter N.", source:"Referral", location:"Boise", age:25, phone:"(208) 555-5921", email:"kendall.pierce@gmail.com", dateAdded:"Jan 25, 2026", daysNoUpdate:2, stage:"followup", campaigns:[], notes:"", files:[], log: mkLog([{ type:"stage", text:"Stage changed: → Followup", time:"9:00 AM, 1/24/26", by:"System" }]) },
  { id:403, name:"Ethan Larsen", recruiter:"Logan P.", source:"Shoulder Tapping", location:"Boise", age:27, phone:"(208) 555-1886", email:"ethan.larsen@icloud.com", dateAdded:"Mar 11, 2026", daysNoUpdate:18, stage:"mtg1_sched", campaigns:["Spring Push", "IG Blitz Jan"], notes:"", files:[], log: mkLog([{ type:"stage", text:"Stage changed: → Mtg1 Sched", time:"8:15 AM, 2/10/26", by:"System" }]) },
  { id:404, name:"Abigail Allen", recruiter:"Peter N.", source:"Shoulder Tapping", location:"Boise", age:27, phone:"(208) 555-6507", email:"abigail.allen@outlook.com", dateAdded:"May 3, 2026", daysNoUpdate:12, stage:"lead", campaigns:[], notes:"", files:[], log: mkLog([{ type:"stage", text:"Stage changed: → Lead", time:"8:15 AM, 2/18/26", by:"System" }]) },
  { id:405, name:"Derek Sanders", recruiter:"Hunter C.", source:"Shoulder Tapping", location:"Boise", age:22, phone:"(208) 555-4212", email:"derek.sanders@icloud.com", dateAdded:"Feb 9, 2026", daysNoUpdate:7, stage:"bootcamp_out", campaigns:[], notes:"", files:[], log: mkLog([{ type:"stage", text:"Stage changed: → Bootcamp Out", time:"8:00 AM, 2/14/26", by:"System" }]) },
  { id:406, name:"Sophia Reed", recruiter:"Logan P.", source:"Shoulder Tapping", location:"Boise", age:23, phone:"(208) 555-6254", email:"sophia.reed@outlook.com", dateAdded:"Jun 20, 2026", daysNoUpdate:5, stage:"lead", campaigns:[], notes:"", files:[], log: mkLog([{ type:"stage", text:"Stage changed: → Lead", time:"8:15 AM, 2/5/26", by:"System" }]) },
  { id:407, name:"Dylan Harris", recruiter:"Hunter C.", source:"Other", location:"Boise", age:19, phone:"(208) 555-4982", email:"dylan.harris@gmail.com", dateAdded:"Dec 26, 2025", daysNoUpdate:10, stage:"mtg1_sched", campaigns:[], notes:"", files:[], log: mkLog([{ type:"stage", text:"Stage changed: → Mtg1 Sched", time:"9:15 AM, 1/7/26", by:"System" }]) },
  { id:408, name:"Amber Barnes", recruiter:"Logan P.", source:"Shoulder Tapping", location:"Boise", age:29, phone:"(208) 555-9991", email:"amber.barnes@yahoo.com", dateAdded:"Jul 19, 2026", daysNoUpdate:0, stage:"lead", campaigns:[], notes:"Has prior sales experience.", files:[], log: mkLog([{ type:"stage", text:"Stage changed: → Lead", time:"9:00 AM, 2/21/26", by:"System" }]) },
  { id:409, name:"Ethan Wilson", recruiter:"Hunter C.", source:"Referral", location:"Boise", age:24, phone:"(208) 555-5445", email:"ethan.wilson@icloud.com", dateAdded:"Feb 1, 2026", daysNoUpdate:27, stage:"lost", campaigns:[], notes:"", files:[], log: mkLog([{ type:"stage", text:"Stage changed: → Lost", time:"8:45 AM, 1/11/26", by:"System" }]) },
  { id:410, name:"Avery Christensen", recruiter:"Peter N.", source:"Shoulder Tapping", location:"Boise", age:27, phone:"(208) 555-4054", email:"avery.christensen@gmail.com", dateAdded:"Dec 1, 2025", daysNoUpdate:29, stage:"start_date", campaigns:["Lost - Quarterly Follow-Up", "Spring Push"], notes:"", files:[], log: mkLog([{ type:"stage", text:"Stage changed: → Start Date", time:"8:00 AM, 2/22/26", by:"System" }]) },
  { id:411, name:"Emma Cook", recruiter:"Hunter C.", source:"Social Media", location:"Boise", age:29, phone:"(208) 555-4869", email:"emma.cook@yahoo.com", dateAdded:"Jul 27, 2026", daysNoUpdate:8, stage:"lead", campaigns:[], notes:"", files:[], log: mkLog([{ type:"stage", text:"Stage changed: → Lead", time:"8:15 AM, 2/13/26", by:"System" }]) },
  { id:412, name:"Colton Thomas", recruiter:"Hunter C.", source:"Shoulder Tapping", location:"Boise", age:29, phone:"(208) 555-9531", email:"colton.thomas@icloud.com", dateAdded:"Jul 8, 2026", daysNoUpdate:7, stage:"lost", campaigns:[], notes:"", files:[], log: mkLog([{ type:"stage", text:"Stage changed: → Lost", time:"9:45 AM, 1/7/26", by:"System" }]) },
  { id:413, name:"Colton Patterson", recruiter:"Logan P.", source:"Referral", location:"Boise", age:21, phone:"(208) 555-3262", email:"colton.patterson@outlook.com", dateAdded:"Mar 21, 2026", daysNoUpdate:13, stage:"bootcamp_out", campaigns:[], notes:"", files:[], log: mkLog([{ type:"stage", text:"Stage changed: → Bootcamp Out", time:"8:15 AM, 2/27/26", by:"System" }]) },
  { id:414, name:"Jeremiah Mackay", recruiter:"Logan P.", source:"Other", location:"Boise", age:26, phone:"(208) 555-6221", email:"jeremiah.mackay@gmail.com", dateAdded:"Nov 24, 2026", daysNoUpdate:23, stage:"mtg1_sched", campaigns:["Topgolf Invite List"], notes:"Met at a local event. Seemed interested.", files:[], log: mkLog([{ type:"stage", text:"Stage changed: → Mtg1 Sched", time:"9:15 AM, 1/8/26", by:"System" }]) },
  { id:415, name:"Aiden Cook", recruiter:"Peter N.", source:"Shoulder Tapping", location:"Boise", age:26, phone:"(208) 555-8808", email:"aiden.cook@gmail.com", dateAdded:"Nov 12, 2025", daysNoUpdate:22, stage:"followup", campaigns:[], notes:"", files:[], log: mkLog([{ type:"stage", text:"Stage changed: → Followup", time:"8:15 AM, 1/8/26", by:"System" }]) },
  { id:416, name:"Oliver Cox", recruiter:"Logan P.", source:"Network", location:"Boise", age:22, phone:"(208) 555-5421", email:"oliver.cox@gmail.com", dateAdded:"Apr 3, 2026", daysNoUpdate:24, stage:"lost", campaigns:[], notes:"", files:[], log: mkLog([{ type:"stage", text:"Stage changed: → Lost", time:"9:30 AM, 2/8/26", by:"System" }]) },
  { id:417, name:"Layla Richardson", recruiter:"Hunter C.", source:"Social Media", location:"Boise", age:28, phone:"(208) 555-7232", email:"layla.richardson@gmail.com", dateAdded:"Sep 17, 2026", daysNoUpdate:19, stage:"followup", campaigns:[], notes:"", files:[], log: mkLog([{ type:"stage", text:"Stage changed: → Followup", time:"8:15 AM, 2/24/26", by:"System" }]) },
  { id:418, name:"James Perry", recruiter:"Hunter C.", source:"Other", location:"Boise", age:23, phone:"(208) 555-9456", email:"james.perry@icloud.com", dateAdded:"Jul 10, 2026", daysNoUpdate:14, stage:"contacted", campaigns:[], notes:"", files:[], log: mkLog([{ type:"stage", text:"Stage changed: → Contacted", time:"8:15 AM, 2/27/26", by:"System" }]) },
  { id:419, name:"Leah Thomas", recruiter:"Hunter C.", source:"Other", location:"Boise", age:27, phone:"(208) 555-3945", email:"leah.thomas@gmail.com", dateAdded:"Jul 14, 2026", daysNoUpdate:4, stage:"lost", campaigns:[], notes:"Needs follow-up after initial contact.", files:[], log: mkLog([{ type:"stage", text:"Stage changed: → Lost", time:"8:45 AM, 1/9/26", by:"System" }]) },
  { id:420, name:"Beckett Cross", recruiter:"Peter N.", source:"Network", location:"Boise", age:29, phone:"(208) 555-3024", email:"beckett.cross@outlook.com", dateAdded:"Feb 17, 2026", daysNoUpdate:11, stage:"start_date", campaigns:[], notes:"", files:[], log: mkLog([{ type:"stage", text:"Stage changed: → Start Date", time:"8:45 AM, 2/2/26", by:"System" }]) },
  { id:421, name:"Brandon Petersen", recruiter:"Peter N.", source:"Referral", location:"Boise", age:19, phone:"(208) 555-3459", email:"brandon.petersen@yahoo.com", dateAdded:"May 10, 2026", daysNoUpdate:13, stage:"lead", campaigns:[], notes:"Connected via Instagram. No response yet.", files:[], log: mkLog([{ type:"stage", text:"Stage changed: → Lead", time:"8:00 AM, 2/1/26", by:"System" }]) },
  { id:422, name:"Savannah Price", recruiter:"Peter N.", source:"Shoulder Tapping", location:"Boise", age:22, phone:"(208) 555-9904", email:"savannah.price@icloud.com", dateAdded:"Oct 22, 2026", daysNoUpdate:6, stage:"bootcamp_in", campaigns:[], notes:"", files:[], log: mkLog([{ type:"stage", text:"Stage changed: → Bootcamp In", time:"8:15 AM, 2/20/26", by:"System" }]) },
  { id:423, name:"Brooke Pierce", recruiter:"Peter N.", source:"Network", location:"Boise", age:24, phone:"(208) 555-1801", email:"brooke.pierce@outlook.com", dateAdded:"Mar 28, 2026", daysNoUpdate:1, stage:"lost", campaigns:[], notes:"", files:[], log: mkLog([{ type:"stage", text:"Stage changed: → Lost", time:"9:30 AM, 1/2/26", by:"System" }]) },
  { id:424, name:"Hunter Howard", recruiter:"Hunter C.", source:"Social Media", location:"Boise", age:28, phone:"(208) 555-3643", email:"hunter.howard@outlook.com", dateAdded:"Sep 6, 2026", daysNoUpdate:18, stage:"lost", campaigns:[], notes:"", files:[], log: mkLog([{ type:"stage", text:"Stage changed: → Lost", time:"8:00 AM, 2/11/26", by:"System" }]) },
  { id:425, name:"Isabella Madsen", recruiter:"Logan P.", source:"Referral", location:"Boise", age:23, phone:"(208) 555-2108", email:"isabella.madsen@icloud.com", dateAdded:"Mar 4, 2026", daysNoUpdate:15, stage:"lead", campaigns:[], notes:"", files:[], log: mkLog([{ type:"stage", text:"Stage changed: → Lead", time:"8:15 AM, 1/4/26", by:"System" }]) },
  { id:426, name:"Sierra Mackay", recruiter:"Hunter C.", source:"Referral", location:"Boise", age:23, phone:"(208) 555-8924", email:"sierra.mackay@gmail.com", dateAdded:"Oct 28, 2026", daysNoUpdate:13, stage:"lost", campaigns:[], notes:"", files:[], log: mkLog([{ type:"stage", text:"Stage changed: → Lost", time:"9:15 AM, 2/17/26", by:"System" }]) },
  { id:427, name:"Mackenzie Price", recruiter:"Hunter C.", source:"Social Media", location:"Boise", age:19, phone:"(208) 555-4812", email:"mackenzie.price@outlook.com", dateAdded:"Jan 15, 2026", daysNoUpdate:3, stage:"contacted", campaigns:[], notes:"Needs follow-up after initial contact.", files:[], log: mkLog([{ type:"stage", text:"Stage changed: → Contacted", time:"9:45 AM, 1/11/26", by:"System" }]) },
  { id:428, name:"Ace Perry", recruiter:"Hunter C.", source:"Network", location:"Boise", age:23, phone:"(208) 555-1185", email:"ace.perry@outlook.com", dateAdded:"Feb 10, 2026", daysNoUpdate:25, stage:"mtg1_sched", campaigns:[], notes:"", files:[], log: mkLog([{ type:"stage", text:"Stage changed: → Mtg1 Sched", time:"8:00 AM, 2/11/26", by:"System" }]) },
  { id:429, name:"Emily Moss", recruiter:"Peter N.", source:"Social Media", location:"Boise", age:29, phone:"(208) 555-3877", email:"emily.moss@gmail.com", dateAdded:"Aug 26, 2026", daysNoUpdate:15, stage:"mtg1_sched", campaigns:[], notes:"", files:[], log: mkLog([{ type:"stage", text:"Stage changed: → Mtg1 Sched", time:"9:30 AM, 2/26/26", by:"System" }]) },
  { id:430, name:"Chloe Lund", recruiter:"Logan P.", source:"Shoulder Tapping", location:"Boise", age:24, phone:"(208) 555-9537", email:"chloe.lund@gmail.com", dateAdded:"Sep 1, 2026", daysNoUpdate:17, stage:"lost", campaigns:[], notes:"", files:[], log: mkLog([{ type:"stage", text:"Stage changed: → Lost", time:"9:00 AM, 1/9/26", by:"System" }]) },
  { id:431, name:"Lucas Rogers", recruiter:"Peter N.", source:"Shoulder Tapping", location:"Boise", age:21, phone:"(208) 555-9753", email:"lucas.rogers@icloud.com", dateAdded:"Feb 28, 2026", daysNoUpdate:19, stage:"mtg2_sched", campaigns:[], notes:"", files:[], log: mkLog([{ type:"stage", text:"Stage changed: → Mtg2 Sched", time:"8:30 AM, 2/3/26", by:"System" }]) },
  { id:432, name:"Mackenzie Andersen", recruiter:"Logan P.", source:"Referral", location:"Boise", age:22, phone:"(208) 555-7088", email:"mackenzie.andersen@outlook.com", dateAdded:"May 6, 2026", daysNoUpdate:16, stage:"mtg1_sched", campaigns:[], notes:"Has prior sales experience.", files:[], log: mkLog([{ type:"stage", text:"Stage changed: → Mtg1 Sched", time:"8:45 AM, 1/26/26", by:"System" }]) },
  { id:433, name:"Hailey Nielsen", recruiter:"Logan P.", source:"Other", location:"Boise", age:23, phone:"(208) 555-4116", email:"hailey.nielsen@outlook.com", dateAdded:"Jun 5, 2026", daysNoUpdate:24, stage:"bootcamp_out", campaigns:[], notes:"", files:[], log: mkLog([{ type:"stage", text:"Stage changed: → Bootcamp Out", time:"8:15 AM, 1/15/26", by:"System" }]) },
  { id:434, name:"Evelyn Reid", recruiter:"Logan P.", source:"Other", location:"Boise", age:28, phone:"(208) 555-1067", email:"evelyn.reid@gmail.com", dateAdded:"Feb 11, 2026", daysNoUpdate:27, stage:"lost", campaigns:[], notes:"College athlete. Very competitive.", files:[], log: mkLog([{ type:"stage", text:"Stage changed: → Lost", time:"8:30 AM, 1/11/26", by:"System" }]) },
  { id:435, name:"Cody Hill", recruiter:"Hunter C.", source:"Social Media", location:"Boise", age:29, phone:"(208) 555-5532", email:"cody.hill@yahoo.com", dateAdded:"May 5, 2026", daysNoUpdate:3, stage:"start_date", campaigns:[], notes:"Needs follow-up after initial contact.", files:[], log: mkLog([{ type:"stage", text:"Stage changed: → Start Date", time:"8:15 AM, 2/18/26", by:"System" }]) },
  { id:436, name:"Ryder Carter", recruiter:"Hunter C.", source:"Network", location:"Boise", age:23, phone:"(208) 555-5641", email:"ryder.carter@outlook.com", dateAdded:"Jun 18, 2026", daysNoUpdate:19, stage:"lead", campaigns:["Spring Push"], notes:"", files:[], log: mkLog([{ type:"stage", text:"Stage changed: → Lead", time:"8:00 AM, 2/2/26", by:"System" }]) },
  { id:437, name:"Jack Ward", recruiter:"Hunter C.", source:"Shoulder Tapping", location:"Boise", age:29, phone:"(208) 555-3932", email:"jack.ward@icloud.com", dateAdded:"Dec 23, 2026", daysNoUpdate:26, stage:"followup", campaigns:[], notes:"", files:[], log: mkLog([{ type:"stage", text:"Stage changed: → Followup", time:"8:00 AM, 2/19/26", by:"System" }]) },
  { id:438, name:"Claire Jackson", recruiter:"Hunter C.", source:"Shoulder Tapping", location:"Boise", age:26, phone:"(208) 555-6085", email:"claire.jackson@icloud.com", dateAdded:"Apr 5, 2026", daysNoUpdate:7, stage:"start_date", campaigns:[], notes:"", files:[], log: mkLog([{ type:"stage", text:"Stage changed: → Start Date", time:"9:30 AM, 2/16/26", by:"System" }]) },
  { id:439, name:"Lucas Wilson", recruiter:"Logan P.", source:"Shoulder Tapping", location:"Boise", age:23, phone:"(208) 555-2849", email:"lucas.wilson@icloud.com", dateAdded:"Jun 20, 2026", daysNoUpdate:24, stage:"lead", campaigns:[], notes:"", files:[], log: mkLog([{ type:"stage", text:"Stage changed: → Lead", time:"8:30 AM, 1/26/26", by:"System" }]) },
  { id:440, name:"Knox Henderson", recruiter:"Hunter C.", source:"Social Media", location:"Boise", age:22, phone:"(208) 555-7566", email:"knox.henderson@icloud.com", dateAdded:"Mar 16, 2026", daysNoUpdate:17, stage:"followup", campaigns:["Q1 Orem"], notes:"", files:[], log: mkLog([{ type:"stage", text:"Stage changed: → Followup", time:"9:45 AM, 2/18/26", by:"System" }]) },
  { id:441, name:"Spencer Torres", recruiter:"Peter N.", source:"Shoulder Tapping", location:"Boise", age:24, phone:"(208) 555-8972", email:"spencer.torres@gmail.com", dateAdded:"Feb 27, 2026", daysNoUpdate:17, stage:"start_date", campaigns:["Topgolf Invite List", "IG Blitz Jan"], notes:"Needs follow-up after initial contact.", files:[], log: mkLog([{ type:"stage", text:"Stage changed: → Start Date", time:"9:30 AM, 2/21/26", by:"System" }]) },
  { id:442, name:"Alexander Thomas", recruiter:"Hunter C.", source:"Other", location:"Boise", age:19, phone:"(208) 555-3276", email:"alexander.thomas@outlook.com", dateAdded:"Mar 22, 2026", daysNoUpdate:24, stage:"lost", campaigns:[], notes:"Needs follow-up after initial contact.", files:[], log: mkLog([{ type:"stage", text:"Stage changed: → Lost", time:"9:15 AM, 1/22/26", by:"System" }]) },
  { id:443, name:"Ryder Evans", recruiter:"Hunter C.", source:"Other", location:"Boise", age:20, phone:"(208) 555-8122", email:"ryder.evans@yahoo.com", dateAdded:"Jan 20, 2026", daysNoUpdate:18, stage:"mtg1_done", campaigns:[], notes:"", files:[], log: mkLog([{ type:"stage", text:"Stage changed: → Mtg1 Done", time:"8:30 AM, 1/1/26", by:"System" }]) },
  { id:444, name:"Courtney Barker", recruiter:"Logan P.", source:"Referral", location:"Boise", age:25, phone:"(208) 555-2797", email:"courtney.barker@yahoo.com", dateAdded:"Oct 13, 2026", daysNoUpdate:22, stage:"contacted", campaigns:[], notes:"", files:[], log: mkLog([{ type:"stage", text:"Stage changed: → Contacted", time:"9:15 AM, 1/16/26", by:"System" }]) },
  { id:445, name:"Colton Hill", recruiter:"Logan P.", source:"Network", location:"Boise", age:21, phone:"(208) 555-6902", email:"colton.hill@icloud.com", dateAdded:"Jan 3, 2026", daysNoUpdate:4, stage:"lost", campaigns:["Referral Wave", "Spring Push"], notes:"", files:[], log: mkLog([{ type:"stage", text:"Stage changed: → Lost", time:"8:00 AM, 1/21/26", by:"System" }]) },
  { id:446, name:"Grace Christensen", recruiter:"Hunter C.", source:"Network", location:"Boise", age:25, phone:"(208) 555-7974", email:"grace.christensen@icloud.com", dateAdded:"Aug 13, 2026", daysNoUpdate:17, stage:"bootcamp_out", campaigns:["IG Blitz Jan", "Topgolf Invite List"], notes:"", files:[], log: mkLog([{ type:"stage", text:"Stage changed: → Bootcamp Out", time:"8:30 AM, 2/18/26", by:"System" }]) },
  { id:447, name:"Kendall Morgan", recruiter:"Hunter C.", source:"Shoulder Tapping", location:"Boise", age:20, phone:"(208) 555-1620", email:"kendall.morgan@gmail.com", dateAdded:"Aug 23, 2026", daysNoUpdate:18, stage:"mtg1_done", campaigns:["Spring Push", "IG Blitz Jan"], notes:"Needs follow-up after initial contact.", files:[], log: mkLog([{ type:"stage", text:"Stage changed: → Mtg1 Done", time:"8:15 AM, 2/21/26", by:"System" }]) },
  { id:448, name:"Samuel Norris", recruiter:"Logan P.", source:"Shoulder Tapping", location:"Boise", age:26, phone:"(208) 555-1864", email:"samuel.norris@yahoo.com", dateAdded:"Sep 16, 2026", daysNoUpdate:14, stage:"lead", campaigns:[], notes:"", files:[], log: mkLog([{ type:"stage", text:"Stage changed: → Lead", time:"9:30 AM, 1/2/26", by:"System" }]) },
  { id:449, name:"Knox Mackay", recruiter:"Hunter C.", source:"Shoulder Tapping", location:"Boise", age:28, phone:"(208) 555-2006", email:"knox.mackay@yahoo.com", dateAdded:"Nov 10, 2025", daysNoUpdate:1, stage:"lead", campaigns:[], notes:"Asked good questions about comp plan.", files:[], log: mkLog([{ type:"stage", text:"Stage changed: → Lead", time:"8:30 AM, 2/5/26", by:"System" }]) },
  { id:450, name:"Reid Roberts", recruiter:"Hunter C.", source:"Network", location:"Boise", age:28, phone:"(208) 555-1232", email:"reid.roberts@yahoo.com", dateAdded:"Mar 22, 2026", daysNoUpdate:23, stage:"lead", campaigns:[], notes:"Has prior sales experience.", files:[], log: mkLog([{ type:"stage", text:"Stage changed: → Lead", time:"9:15 AM, 1/11/26", by:"System" }]) },
  { id:451, name:"Dylan Allen", recruiter:"Logan P.", source:"Referral", location:"Boise", age:29, phone:"(208) 555-9125", email:"dylan.allen@outlook.com", dateAdded:"Dec 21, 2025", daysNoUpdate:14, stage:"contacted", campaigns:["Topgolf Invite List", "Referral Wave"], notes:"Referred by a current rep. Strong background.", files:[], log: mkLog([{ type:"stage", text:"Stage changed: → Contacted", time:"8:15 AM, 2/13/26", by:"System" }]) },
  { id:452, name:"Taylor Evans", recruiter:"Peter N.", source:"Social Media", location:"Boise", age:25, phone:"(208) 555-9724", email:"taylor.evans@icloud.com", dateAdded:"May 5, 2026", daysNoUpdate:15, stage:"lost", campaigns:["Spring Push", "Referral Wave"], notes:"", files:[], log: mkLog([{ type:"stage", text:"Stage changed: → Lost", time:"8:00 AM, 2/28/26", by:"System" }]) },
  { id:453, name:"Ella Simmons", recruiter:"Logan P.", source:"Social Media", location:"Boise", age:23, phone:"(208) 555-6488", email:"ella.simmons@yahoo.com", dateAdded:"Oct 13, 2026", daysNoUpdate:20, stage:"lead", campaigns:[], notes:"", files:[], log: mkLog([{ type:"stage", text:"Stage changed: → Lead", time:"8:30 AM, 1/11/26", by:"System" }]) },
  { id:454, name:"Shelby Johnson", recruiter:"Peter N.", source:"Social Media", location:"Boise", age:20, phone:"(208) 555-2113", email:"shelby.johnson@gmail.com", dateAdded:"Aug 12, 2026", daysNoUpdate:21, stage:"bootcamp_out", campaigns:[], notes:"Met at a local event. Seemed interested.", files:[], log: mkLog([{ type:"stage", text:"Stage changed: → Bootcamp Out", time:"8:00 AM, 1/20/26", by:"System" }]) },
  { id:455, name:"Marcus Flores", recruiter:"Peter N.", source:"Referral", location:"Boise", age:25, phone:"(208) 555-2965", email:"marcus.flores@gmail.com", dateAdded:"Nov 19, 2025", daysNoUpdate:21, stage:"lead", campaigns:[], notes:"", files:[], log: mkLog([{ type:"stage", text:"Stage changed: → Lead", time:"9:30 AM, 2/22/26", by:"System" }]) },
  { id:456, name:"Samuel Larsen", recruiter:"Logan P.", source:"Referral", location:"Boise", age:24, phone:"(208) 555-5528", email:"samuel.larsen@icloud.com", dateAdded:"Mar 25, 2026", daysNoUpdate:8, stage:"lost", campaigns:[], notes:"Works full-time but open to switching.", files:[], log: mkLog([{ type:"stage", text:"Stage changed: → Lost", time:"9:00 AM, 2/27/26", by:"System" }]) },
  { id:457, name:"Grant Torres", recruiter:"Logan P.", source:"Other", location:"Boise", age:28, phone:"(208) 555-2137", email:"grant.torres@icloud.com", dateAdded:"Mar 21, 2026", daysNoUpdate:12, stage:"contacted", campaigns:["Summer Trainings", "IG Blitz Jan"], notes:"", files:[], log: mkLog([{ type:"stage", text:"Stage changed: → Contacted", time:"9:30 AM, 1/2/26", by:"System" }]) },
  { id:458, name:"Owen Taylor", recruiter:"Peter N.", source:"Referral", location:"Boise", age:29, phone:"(208) 555-8305", email:"owen.taylor@yahoo.com", dateAdded:"Jan 2, 2026", daysNoUpdate:20, stage:"lead", campaigns:[], notes:"", files:[], log: mkLog([{ type:"stage", text:"Stage changed: → Lead", time:"9:00 AM, 2/16/26", by:"System" }]) },
  { id:459, name:"Zoey Richardson", recruiter:"Peter N.", source:"Network", location:"Boise", age:26, phone:"(208) 555-9849", email:"zoey.richardson@gmail.com", dateAdded:"Oct 18, 2026", daysNoUpdate:3, stage:"lost", campaigns:[], notes:"", files:[], log: mkLog([{ type:"stage", text:"Stage changed: → Lost", time:"8:00 AM, 2/18/26", by:"System" }]) },
  { id:460, name:"Dax Anderson", recruiter:"Hunter C.", source:"Network", location:"Boise", age:19, phone:"(208) 555-5750", email:"dax.anderson@icloud.com", dateAdded:"Jul 22, 2026", daysNoUpdate:30, stage:"active", campaigns:[], notes:"", files:[], log: mkLog([{ type:"stage", text:"Stage changed: → Active", time:"8:30 AM, 2/3/26", by:"System" }]) },
  { id:461, name:"Natalie Warren", recruiter:"Peter N.", source:"Network", location:"Boise", age:22, phone:"(208) 555-3292", email:"natalie.warren@outlook.com", dateAdded:"Jul 3, 2026", daysNoUpdate:15, stage:"followup", campaigns:[], notes:"", files:[], log: mkLog([{ type:"stage", text:"Stage changed: → Followup", time:"9:00 AM, 1/11/26", by:"System" }]) },
  { id:462, name:"Henry Rogers", recruiter:"Peter N.", source:"Network", location:"Boise", age:29, phone:"(208) 555-7643", email:"henry.rogers@gmail.com", dateAdded:"Aug 22, 2026", daysNoUpdate:16, stage:"lost", campaigns:[], notes:"Referred by a current rep. Strong background.", files:[], log: mkLog([{ type:"stage", text:"Stage changed: → Lost", time:"8:15 AM, 2/21/26", by:"System" }]) },
  { id:463, name:"Logan Brooks", recruiter:"Hunter C.", source:"Shoulder Tapping", location:"Boise", age:21, phone:"(208) 555-4976", email:"logan.brooks@gmail.com", dateAdded:"Jan 10, 2026", daysNoUpdate:20, stage:"lead", campaigns:[], notes:"Needs follow-up after initial contact.", files:[], log: mkLog([{ type:"stage", text:"Stage changed: → Lead", time:"8:00 AM, 1/16/26", by:"System" }]) },
  { id:464, name:"Jordan Wilson", recruiter:"Logan P.", source:"Referral", location:"Boise", age:25, phone:"(208) 555-7983", email:"jordan.wilson@outlook.com", dateAdded:"Feb 22, 2026", daysNoUpdate:10, stage:"lost", campaigns:[], notes:"", files:[], log: mkLog([{ type:"stage", text:"Stage changed: → Lost", time:"8:00 AM, 1/11/26", by:"System" }]) },
  { id:465, name:"Daniel Martin", recruiter:"Logan P.", source:"Network", location:"Boise", age:27, phone:"(208) 555-3314", email:"daniel.martin@yahoo.com", dateAdded:"Aug 8, 2026", daysNoUpdate:5, stage:"mtg1_done", campaigns:["Q1 Orem", "Summer Trainings"], notes:"Friend of a current rep. Easy intro.", files:[], log: mkLog([{ type:"stage", text:"Stage changed: → Mtg1 Done", time:"8:00 AM, 1/6/26", by:"System" }]) },
  { id:466, name:"Jack Blake", recruiter:"Hunter C.", source:"Referral", location:"Boise", age:21, phone:"(208) 555-7819", email:"jack.blake@yahoo.com", dateAdded:"Mar 21, 2026", daysNoUpdate:6, stage:"bootcamp_in", campaigns:[], notes:"", files:[], log: mkLog([{ type:"stage", text:"Stage changed: → Bootcamp In", time:"8:00 AM, 1/23/26", by:"System" }]) },
  { id:467, name:"Mackenzie Simmons", recruiter:"Logan P.", source:"Social Media", location:"Boise", age:22, phone:"(208) 555-5934", email:"mackenzie.simmons@gmail.com", dateAdded:"Feb 17, 2026", daysNoUpdate:6, stage:"active", campaigns:[], notes:"", files:[], log: mkLog([{ type:"stage", text:"Stage changed: → Active", time:"8:45 AM, 1/9/26", by:"System" }]) },
  { id:468, name:"Mateo Hill", recruiter:"Hunter C.", source:"Referral", location:"Boise", age:26, phone:"(208) 555-3444", email:"mateo.hill@gmail.com", dateAdded:"Mar 22, 2026", daysNoUpdate:5, stage:"bootcamp_in", campaigns:["Lost - Quarterly Follow-Up", "Summer Trainings"], notes:"", files:[], log: mkLog([{ type:"stage", text:"Stage changed: → Bootcamp In", time:"9:45 AM, 1/4/26", by:"System" }]) },
  { id:469, name:"Mateo Lund", recruiter:"Peter N.", source:"Shoulder Tapping", location:"Boise", age:20, phone:"(208) 555-3589", email:"mateo.lund@outlook.com", dateAdded:"Apr 24, 2026", daysNoUpdate:28, stage:"lead", campaigns:[], notes:"", files:[], log: mkLog([{ type:"stage", text:"Stage changed: → Lead", time:"8:30 AM, 1/25/26", by:"System" }]) },
  { id:470, name:"Christian Sanchez", recruiter:"Peter N.", source:"Referral", location:"Boise", age:25, phone:"(208) 555-2606", email:"christian.sanchez@outlook.com", dateAdded:"Apr 3, 2026", daysNoUpdate:28, stage:"contacted", campaigns:[], notes:"Works full-time but open to switching.", files:[], log: mkLog([{ type:"stage", text:"Stage changed: → Contacted", time:"8:15 AM, 2/6/26", by:"System" }]) },
  { id:471, name:"Nolan James", recruiter:"Logan P.", source:"Network", location:"Boise", age:19, phone:"(208) 555-6875", email:"nolan.james@outlook.com", dateAdded:"Oct 2, 2026", daysNoUpdate:22, stage:"lead", campaigns:["Spring Push", "Q1 Orem"], notes:"Returned missionary. Coachable and motivated.", files:[], log: mkLog([{ type:"stage", text:"Stage changed: → Lead", time:"8:30 AM, 1/26/26", by:"System" }]) },
  { id:472, name:"Brandon Long", recruiter:"Logan P.", source:"Referral", location:"Boise", age:22, phone:"(208) 555-2416", email:"brandon.long@outlook.com", dateAdded:"Aug 27, 2026", daysNoUpdate:18, stage:"bootcamp_in", campaigns:[], notes:"", files:[], log: mkLog([{ type:"stage", text:"Stage changed: → Bootcamp In", time:"8:15 AM, 2/14/26", by:"System" }]) },
  { id:473, name:"Bailey Nelson", recruiter:"Logan P.", source:"Other", location:"Boise", age:26, phone:"(208) 555-1083", email:"bailey.nelson@outlook.com", dateAdded:"Sep 2, 2026", daysNoUpdate:23, stage:"lead", campaigns:[], notes:"", files:[], log: mkLog([{ type:"stage", text:"Stage changed: → Lead", time:"8:45 AM, 2/8/26", by:"System" }]) },
  { id:474, name:"Dylan Perry", recruiter:"Peter N.", source:"Network", location:"Boise", age:22, phone:"(208) 555-7662", email:"dylan.perry@gmail.com", dateAdded:"Feb 1, 2026", daysNoUpdate:20, stage:"mtg1_sched", campaigns:[], notes:"Friend of a current rep. Easy intro.", files:[], log: mkLog([{ type:"stage", text:"Stage changed: → Mtg1 Sched", time:"8:45 AM, 2/25/26", by:"System" }]) },
  { id:475, name:"Colton Sorensen", recruiter:"Logan P.", source:"Shoulder Tapping", location:"Boise", age:29, phone:"(208) 555-4030", email:"colton.sorensen@icloud.com", dateAdded:"Nov 3, 2026", daysNoUpdate:0, stage:"lost", campaigns:[], notes:"", files:[], log: mkLog([{ type:"stage", text:"Stage changed: → Lost", time:"8:30 AM, 2/25/26", by:"System" }]) },
  { id:476, name:"Preston Ford", recruiter:"Hunter C.", source:"Referral", location:"Boise", age:27, phone:"(208) 555-2326", email:"preston.ford@outlook.com", dateAdded:"Nov 12, 2025", daysNoUpdate:30, stage:"lead", campaigns:["Spring Push", "IG Blitz Jan"], notes:"Returned missionary. Coachable and motivated.", files:[], log: mkLog([{ type:"stage", text:"Stage changed: → Lead", time:"8:00 AM, 1/5/26", by:"System" }]) },
  { id:477, name:"Briggs Hall", recruiter:"Hunter C.", source:"Other", location:"Boise", age:22, phone:"(208) 555-8839", email:"briggs.hall@gmail.com", dateAdded:"Dec 25, 2025", daysNoUpdate:24, stage:"followup", campaigns:[], notes:"", files:[], log: mkLog([{ type:"stage", text:"Stage changed: → Followup", time:"9:30 AM, 1/3/26", by:"System" }]) },
  { id:478, name:"Mia Reed", recruiter:"Hunter C.", source:"Shoulder Tapping", location:"Boise", age:26, phone:"(208) 555-8966", email:"mia.reed@icloud.com", dateAdded:"Sep 22, 2026", daysNoUpdate:22, stage:"lead", campaigns:[], notes:"", files:[], log: mkLog([{ type:"stage", text:"Stage changed: → Lead", time:"8:15 AM, 2/3/26", by:"System" }]) },
  { id:479, name:"Wyatt Cooper", recruiter:"Peter N.", source:"Network", location:"Boise", age:20, phone:"(208) 555-5724", email:"wyatt.cooper@outlook.com", dateAdded:"Mar 16, 2026", daysNoUpdate:22, stage:"contacted", campaigns:[], notes:"", files:[], log: mkLog([{ type:"stage", text:"Stage changed: → Contacted", time:"8:30 AM, 2/22/26", by:"System" }]) },
  { id:480, name:"Tiffany Olsen", recruiter:"Logan P.", source:"Social Media", location:"Boise", age:19, phone:"(208) 555-8764", email:"tiffany.olsen@outlook.com", dateAdded:"Apr 3, 2026", daysNoUpdate:9, stage:"lost", campaigns:[], notes:"Asked good questions about comp plan.", files:[], log: mkLog([{ type:"stage", text:"Stage changed: → Lost", time:"9:45 AM, 2/21/26", by:"System" }]) },
  { id:481, name:"Holden Sanders", recruiter:"Logan P.", source:"Shoulder Tapping", location:"Boise", age:21, phone:"(208) 555-8503", email:"holden.sanders@icloud.com", dateAdded:"May 8, 2026", daysNoUpdate:25, stage:"mtg1_sched", campaigns:[], notes:"Met at a local event. Seemed interested.", files:[], log: mkLog([{ type:"stage", text:"Stage changed: → Mtg1 Sched", time:"8:30 AM, 2/15/26", by:"System" }]) },
  { id:482, name:"Evan Foster", recruiter:"Logan P.", source:"Network", location:"Boise", age:29, phone:"(208) 555-9770", email:"evan.foster@outlook.com", dateAdded:"Mar 6, 2026", daysNoUpdate:25, stage:"lead", campaigns:["IG Blitz Jan", "Summer Trainings"], notes:"", files:[], log: mkLog([{ type:"stage", text:"Stage changed: → Lead", time:"9:15 AM, 1/18/26", by:"System" }]) },
  { id:483, name:"Oliver Jordan", recruiter:"Peter N.", source:"Social Media", location:"Boise", age:21, phone:"(208) 555-6633", email:"oliver.jordan@yahoo.com", dateAdded:"May 4, 2026", daysNoUpdate:17, stage:"active", campaigns:[], notes:"", files:[], log: mkLog([{ type:"stage", text:"Stage changed: → Active", time:"8:45 AM, 2/5/26", by:"System" }]) },
  { id:484, name:"Noah Warren", recruiter:"Logan P.", source:"Referral", location:"Boise", age:29, phone:"(208) 555-5842", email:"noah.warren@yahoo.com", dateAdded:"Oct 24, 2026", daysNoUpdate:4, stage:"followup", campaigns:[], notes:"Friend of a current rep. Easy intro.", files:[], log: mkLog([{ type:"stage", text:"Stage changed: → Followup", time:"8:15 AM, 1/10/26", by:"System" }]) },
  { id:485, name:"Aiden Richardson", recruiter:"Logan P.", source:"Network", location:"Boise", age:28, phone:"(208) 555-8306", email:"aiden.richardson@outlook.com", dateAdded:"Apr 19, 2026", daysNoUpdate:20, stage:"lead", campaigns:[], notes:"", files:[], log: mkLog([{ type:"stage", text:"Stage changed: → Lead", time:"8:00 AM, 1/18/26", by:"System" }]) },
  { id:486, name:"Addison Holt", recruiter:"Logan P.", source:"Network", location:"Boise", age:28, phone:"(208) 555-9385", email:"addison.holt@gmail.com", dateAdded:"Sep 2, 2026", daysNoUpdate:19, stage:"mtg1_sched", campaigns:[], notes:"", files:[], log: mkLog([{ type:"stage", text:"Stage changed: → Mtg1 Sched", time:"9:30 AM, 2/12/26", by:"System" }]) },
  { id:487, name:"Mason Turner", recruiter:"Logan P.", source:"Other", location:"Boise", age:20, phone:"(208) 555-6756", email:"mason.turner@yahoo.com", dateAdded:"Dec 15, 2026", daysNoUpdate:6, stage:"active", campaigns:[], notes:"Works full-time but open to switching.", files:[], log: mkLog([{ type:"stage", text:"Stage changed: → Active", time:"9:15 AM, 1/5/26", by:"System" }]) },
  { id:488, name:"Zachary Evans", recruiter:"Logan P.", source:"Network", location:"Boise", age:25, phone:"(208) 555-9606", email:"zachary.evans@icloud.com", dateAdded:"Jan 14, 2026", daysNoUpdate:2, stage:"followup", campaigns:[], notes:"", files:[], log: mkLog([{ type:"stage", text:"Stage changed: → Followup", time:"8:15 AM, 1/27/26", by:"System" }]) },
  { id:489, name:"Amelia Phillips", recruiter:"Logan P.", source:"Referral", location:"Boise", age:26, phone:"(208) 555-1691", email:"amelia.phillips@icloud.com", dateAdded:"Dec 15, 2025", daysNoUpdate:17, stage:"mtg1_sched", campaigns:["Summer Trainings"], notes:"Friend of a current rep. Easy intro.", files:[], log: mkLog([{ type:"stage", text:"Stage changed: → Mtg1 Sched", time:"8:30 AM, 2/6/26", by:"System" }]) },
  { id:490, name:"Audrey Petersen", recruiter:"Peter N.", source:"Referral", location:"Boise", age:20, phone:"(208) 555-1466", email:"audrey.petersen@outlook.com", dateAdded:"Dec 12, 2026", daysNoUpdate:19, stage:"bootcamp_in", campaigns:[], notes:"", files:[], log: mkLog([{ type:"stage", text:"Stage changed: → Bootcamp In", time:"9:00 AM, 2/17/26", by:"System" }]) },
  { id:491, name:"Kendall Williams", recruiter:"Hunter C.", source:"Network", location:"Boise", age:26, phone:"(208) 555-3668", email:"kendall.williams@yahoo.com", dateAdded:"Dec 5, 2026", daysNoUpdate:28, stage:"mtg1_sched", campaigns:["Lost - Quarterly Follow-Up", "Spring Push"], notes:"", files:[], log: mkLog([{ type:"stage", text:"Stage changed: → Mtg1 Sched", time:"9:00 AM, 2/10/26", by:"System" }]) },
  { id:492, name:"Ashley Larsen", recruiter:"Peter N.", source:"Referral", location:"Boise", age:20, phone:"(208) 555-9419", email:"ashley.larsen@gmail.com", dateAdded:"Mar 18, 2026", daysNoUpdate:19, stage:"lead", campaigns:[], notes:"", files:[], log: mkLog([{ type:"stage", text:"Stage changed: → Lead", time:"9:30 AM, 2/4/26", by:"System" }]) },
  { id:493, name:"Amanda Patterson", recruiter:"Peter N.", source:"Network", location:"Boise", age:24, phone:"(208) 555-3354", email:"amanda.patterson@yahoo.com", dateAdded:"Aug 14, 2026", daysNoUpdate:24, stage:"mtg1_sched", campaigns:[], notes:"Has prior sales experience.", files:[], log: mkLog([{ type:"stage", text:"Stage changed: → Mtg1 Sched", time:"8:15 AM, 1/26/26", by:"System" }]) },
  { id:494, name:"Courtney Simmons", recruiter:"Logan P.", source:"Other", location:"Boise", age:21, phone:"(208) 555-7837", email:"courtney.simmons@gmail.com", dateAdded:"Jan 16, 2026", daysNoUpdate:29, stage:"lead", campaigns:[], notes:"", files:[], log: mkLog([{ type:"stage", text:"Stage changed: → Lead", time:"9:30 AM, 1/23/26", by:"System" }]) },
  { id:495, name:"Knox Brown", recruiter:"Peter N.", source:"Referral", location:"Boise", age:22, phone:"(208) 555-4643", email:"knox.brown@gmail.com", dateAdded:"Mar 7, 2026", daysNoUpdate:9, stage:"lead", campaigns:[], notes:"", files:[], log: mkLog([{ type:"stage", text:"Stage changed: → Lead", time:"8:00 AM, 1/25/26", by:"System" }]) },
  { id:496, name:"Hailey Dunn", recruiter:"Peter N.", source:"Network", location:"Boise", age:27, phone:"(208) 555-1696", email:"hailey.dunn@icloud.com", dateAdded:"Jan 16, 2026", daysNoUpdate:18, stage:"lost", campaigns:[], notes:"College athlete. Very competitive.", files:[], log: mkLog([{ type:"stage", text:"Stage changed: → Lost", time:"8:00 AM, 1/20/26", by:"System" }]) },
  { id:497, name:"Kyle Hughes", recruiter:"Hunter C.", source:"Social Media", location:"Boise", age:21, phone:"(208) 555-4027", email:"kyle.hughes@outlook.com", dateAdded:"Dec 9, 2026", daysNoUpdate:27, stage:"lead", campaigns:[], notes:"", files:[], log: mkLog([{ type:"stage", text:"Stage changed: → Lead", time:"8:00 AM, 1/27/26", by:"System" }]) },
  { id:498, name:"Bailey Cruz", recruiter:"Peter N.", source:"Referral", location:"Boise", age:21, phone:"(208) 555-9664", email:"bailey.cruz@gmail.com", dateAdded:"Sep 1, 2026", daysNoUpdate:28, stage:"mtg1_sched", campaigns:[], notes:"", files:[], log: mkLog([{ type:"stage", text:"Stage changed: → Mtg1 Sched", time:"9:30 AM, 1/15/26", by:"System" }]) },
  { id:499, name:"Hunter Nguyen", recruiter:"Logan P.", source:"Network", location:"Boise", age:25, phone:"(208) 555-7219", email:"hunter.nguyen@yahoo.com", dateAdded:"Jun 4, 2026", daysNoUpdate:3, stage:"contacted", campaigns:["Spring Push"], notes:"", files:[], log: mkLog([{ type:"stage", text:"Stage changed: → Contacted", time:"9:00 AM, 1/11/26", by:"System" }]) },
  { id:500, name:"Allison Harris", recruiter:"Cole M.", source:"Shoulder Tapping", location:"Phoenix", age:29, phone:"(602) 555-5646", email:"allison.harris@icloud.com", dateAdded:"Aug 8, 2026", daysNoUpdate:26, stage:"mtg1_sched", campaigns:[], notes:"", files:[], log: mkLog([{ type:"stage", text:"Stage changed: → Mtg1 Sched", time:"8:00 AM, 2/22/26", by:"System" }]) },
  { id:501, name:"Isabella Torres", recruiter:"Mason F.", source:"Network", location:"Phoenix", age:27, phone:"(602) 555-9055", email:"isabella.torres@gmail.com", dateAdded:"Nov 3, 2025", daysNoUpdate:21, stage:"start_date", campaigns:["Referral Wave", "IG Blitz Jan"], notes:"", files:[], log: mkLog([{ type:"stage", text:"Stage changed: → Start Date", time:"8:00 AM, 2/7/26", by:"System" }]) },
  { id:502, name:"Huxley Flores", recruiter:"Tanner B.", source:"Referral", location:"Phoenix", age:23, phone:"(602) 555-3011", email:"huxley.flores@icloud.com", dateAdded:"Dec 25, 2026", daysNoUpdate:24, stage:"bootcamp_in", campaigns:[], notes:"", files:[], log: mkLog([{ type:"stage", text:"Stage changed: → Bootcamp In", time:"9:30 AM, 2/22/26", by:"System" }]) },
  { id:503, name:"Scarlett Sanders", recruiter:"Cole M.", source:"Network", location:"Phoenix", age:26, phone:"(602) 555-3414", email:"scarlett.sanders@yahoo.com", dateAdded:"Apr 21, 2026", daysNoUpdate:15, stage:"contacted", campaigns:["Q1 Orem"], notes:"Met at a local event. Seemed interested.", files:[], log: mkLog([{ type:"stage", text:"Stage changed: → Contacted", time:"8:45 AM, 2/5/26", by:"System" }]) },
  { id:504, name:"Knox Foster", recruiter:"Mason F.", source:"Referral", location:"Phoenix", age:26, phone:"(602) 555-2253", email:"knox.foster@gmail.com", dateAdded:"May 22, 2026", daysNoUpdate:6, stage:"bootcamp_in", campaigns:[], notes:"Returned missionary. Coachable and motivated.", files:[], log: mkLog([{ type:"stage", text:"Stage changed: → Bootcamp In", time:"8:00 AM, 2/4/26", by:"System" }]) },
  { id:505, name:"Harper Ramirez", recruiter:"Cole M.", source:"Shoulder Tapping", location:"Phoenix", age:21, phone:"(602) 555-7165", email:"harper.ramirez@yahoo.com", dateAdded:"Nov 28, 2026", daysNoUpdate:17, stage:"lead", campaigns:[], notes:"Works full-time but open to switching.", files:[], log: mkLog([{ type:"stage", text:"Stage changed: → Lead", time:"8:30 AM, 2/16/26", by:"System" }]) },
  { id:506, name:"Christian Powell", recruiter:"Mason F.", source:"Shoulder Tapping", location:"Phoenix", age:21, phone:"(602) 555-9837", email:"christian.powell@icloud.com", dateAdded:"Jan 13, 2026", daysNoUpdate:16, stage:"active", campaigns:[], notes:"", files:[], log: mkLog([{ type:"stage", text:"Stage changed: → Active", time:"9:30 AM, 2/2/26", by:"System" }]) },
  { id:507, name:"Lucas Hughes", recruiter:"Cole M.", source:"Social Media", location:"Phoenix", age:19, phone:"(602) 555-3100", email:"lucas.hughes@gmail.com", dateAdded:"Nov 11, 2026", daysNoUpdate:24, stage:"followup", campaigns:["Lost - Quarterly Follow-Up", "Spring Push"], notes:"", files:[], log: mkLog([{ type:"stage", text:"Stage changed: → Followup", time:"8:15 AM, 1/21/26", by:"System" }]) },
  { id:508, name:"Crew Hughes", recruiter:"Cole M.", source:"Network", location:"Phoenix", age:19, phone:"(602) 555-2073", email:"crew.hughes@gmail.com", dateAdded:"Jun 2, 2026", daysNoUpdate:17, stage:"lead", campaigns:[], notes:"", files:[], log: mkLog([{ type:"stage", text:"Stage changed: → Lead", time:"9:30 AM, 1/23/26", by:"System" }]) },
  { id:509, name:"Kaylee Hughes", recruiter:"Cole M.", source:"Shoulder Tapping", location:"Phoenix", age:28, phone:"(602) 555-6185", email:"kaylee.hughes@gmail.com", dateAdded:"Aug 4, 2026", daysNoUpdate:3, stage:"mtg1_sched", campaigns:[], notes:"", files:[], log: mkLog([{ type:"stage", text:"Stage changed: → Mtg1 Sched", time:"9:15 AM, 2/12/26", by:"System" }]) },
  { id:510, name:"Zoey Flores", recruiter:"Mason F.", source:"Network", location:"Phoenix", age:19, phone:"(602) 555-2234", email:"zoey.flores@icloud.com", dateAdded:"Oct 13, 2026", daysNoUpdate:9, stage:"contacted", campaigns:[], notes:"", files:[], log: mkLog([{ type:"stage", text:"Stage changed: → Contacted", time:"8:30 AM, 2/3/26", by:"System" }]) },
  { id:511, name:"Kaitlyn Holman", recruiter:"Tanner B.", source:"Social Media", location:"Phoenix", age:29, phone:"(602) 555-7997", email:"kaitlyn.holman@icloud.com", dateAdded:"May 17, 2026", daysNoUpdate:26, stage:"lead", campaigns:[], notes:"", files:[], log: mkLog([{ type:"stage", text:"Stage changed: → Lead", time:"8:45 AM, 2/9/26", by:"System" }]) },
  { id:512, name:"Cassidy James", recruiter:"Mason F.", source:"Referral", location:"Phoenix", age:28, phone:"(602) 555-1304", email:"cassidy.james@outlook.com", dateAdded:"Apr 22, 2026", daysNoUpdate:15, stage:"lead", campaigns:[], notes:"", files:[], log: mkLog([{ type:"stage", text:"Stage changed: → Lead", time:"9:00 AM, 1/12/26", by:"System" }]) },
  { id:513, name:"Brooklyn Allen", recruiter:"Mason F.", source:"Referral", location:"Phoenix", age:25, phone:"(602) 555-3465", email:"brooklyn.allen@outlook.com", dateAdded:"Jun 28, 2026", daysNoUpdate:13, stage:"mtg1_sched", campaigns:[], notes:"", files:[], log: mkLog([{ type:"stage", text:"Stage changed: → Mtg1 Sched", time:"9:30 AM, 1/9/26", by:"System" }]) },
  { id:514, name:"Spencer Richardson", recruiter:"Tanner B.", source:"Network", location:"Phoenix", age:23, phone:"(602) 555-2860", email:"spencer.richardson@outlook.com", dateAdded:"Aug 18, 2026", daysNoUpdate:14, stage:"contacted", campaigns:[], notes:"", files:[], log: mkLog([{ type:"stage", text:"Stage changed: → Contacted", time:"8:15 AM, 2/5/26", by:"System" }]) },
  { id:515, name:"Lucas Mitchell", recruiter:"Mason F.", source:"Referral", location:"Phoenix", age:19, phone:"(602) 555-3883", email:"lucas.mitchell@yahoo.com", dateAdded:"Feb 11, 2026", daysNoUpdate:1, stage:"bootcamp_in", campaigns:[], notes:"", files:[], log: mkLog([{ type:"stage", text:"Stage changed: → Bootcamp In", time:"9:30 AM, 1/13/26", by:"System" }]) },
  { id:516, name:"Colton Hall", recruiter:"Tanner B.", source:"Shoulder Tapping", location:"Phoenix", age:27, phone:"(602) 555-9196", email:"colton.hall@gmail.com", dateAdded:"Aug 3, 2026", daysNoUpdate:8, stage:"followup", campaigns:[], notes:"", files:[], log: mkLog([{ type:"stage", text:"Stage changed: → Followup", time:"9:30 AM, 2/26/26", by:"System" }]) },
  { id:517, name:"Spencer Olsen", recruiter:"Tanner B.", source:"Network", location:"Phoenix", age:23, phone:"(602) 555-4571", email:"spencer.olsen@icloud.com", dateAdded:"Jul 9, 2026", daysNoUpdate:14, stage:"contacted", campaigns:[], notes:"", files:[], log: mkLog([{ type:"stage", text:"Stage changed: → Contacted", time:"8:30 AM, 2/16/26", by:"System" }]) },
  { id:518, name:"Mitchell Roberts", recruiter:"Cole M.", source:"Referral", location:"Phoenix", age:19, phone:"(602) 555-6947", email:"mitchell.roberts@outlook.com", dateAdded:"Oct 2, 2026", daysNoUpdate:20, stage:"mtg1_sched", campaigns:[], notes:"", files:[], log: mkLog([{ type:"stage", text:"Stage changed: → Mtg1 Sched", time:"8:30 AM, 2/10/26", by:"System" }]) },
  { id:519, name:"Ava Nielsen", recruiter:"Tanner B.", source:"Referral", location:"Phoenix", age:19, phone:"(602) 555-9763", email:"ava.nielsen@gmail.com", dateAdded:"Jul 9, 2026", daysNoUpdate:29, stage:"mtg2_sched", campaigns:["Lost - Quarterly Follow-Up"], notes:"Connected via Instagram. No response yet.", files:[], log: mkLog([{ type:"stage", text:"Stage changed: → Mtg2 Sched", time:"9:30 AM, 2/26/26", by:"System" }]) },
  { id:520, name:"Oliver Roberts", recruiter:"Cole M.", source:"Referral", location:"Phoenix", age:25, phone:"(602) 555-9055", email:"oliver.roberts@gmail.com", dateAdded:"Feb 27, 2026", daysNoUpdate:28, stage:"mtg1_sched", campaigns:[], notes:"", files:[], log: mkLog([{ type:"stage", text:"Stage changed: → Mtg1 Sched", time:"9:45 AM, 2/15/26", by:"System" }]) },
  { id:521, name:"Lucas Cruz", recruiter:"Mason F.", source:"Social Media", location:"Phoenix", age:21, phone:"(602) 555-4010", email:"lucas.cruz@gmail.com", dateAdded:"Jul 7, 2026", daysNoUpdate:0, stage:"lost", campaigns:[], notes:"Connected via Instagram. No response yet.", files:[], log: mkLog([{ type:"stage", text:"Stage changed: → Lost", time:"8:15 AM, 2/26/26", by:"System" }]) },
  { id:522, name:"Ryder Ramirez", recruiter:"Cole M.", source:"Network", location:"Phoenix", age:24, phone:"(602) 555-3187", email:"ryder.ramirez@icloud.com", dateAdded:"May 7, 2026", daysNoUpdate:25, stage:"followup", campaigns:[], notes:"Works full-time but open to switching.", files:[], log: mkLog([{ type:"stage", text:"Stage changed: → Followup", time:"8:00 AM, 1/18/26", by:"System" }]) },
  { id:523, name:"Sean Petersen", recruiter:"Tanner B.", source:"Social Media", location:"Phoenix", age:19, phone:"(602) 555-8576", email:"sean.petersen@gmail.com", dateAdded:"Oct 14, 2026", daysNoUpdate:12, stage:"lead", campaigns:["Summer Trainings", "IG Blitz Jan"], notes:"Asked good questions about comp plan.", files:[], log: mkLog([{ type:"stage", text:"Stage changed: → Lead", time:"9:45 AM, 2/4/26", by:"System" }]) },
  { id:524, name:"Caleb Reid", recruiter:"Cole M.", source:"Social Media", location:"Phoenix", age:25, phone:"(602) 555-4121", email:"caleb.reid@outlook.com", dateAdded:"Jul 28, 2026", daysNoUpdate:4, stage:"bootcamp_in", campaigns:[], notes:"", files:[], log: mkLog([{ type:"stage", text:"Stage changed: → Bootcamp In", time:"9:15 AM, 2/6/26", by:"System" }]) },
  { id:525, name:"Victoria Park", recruiter:"Cole M.", source:"Other", location:"Phoenix", age:28, phone:"(602) 555-1471", email:"victoria.park@outlook.com", dateAdded:"Apr 12, 2026", daysNoUpdate:14, stage:"contacted", campaigns:["Summer Trainings", "Lost - Quarterly Follow-Up"], notes:"", files:[], log: mkLog([{ type:"stage", text:"Stage changed: → Contacted", time:"9:15 AM, 2/23/26", by:"System" }]) },
  { id:526, name:"Hannah Warren", recruiter:"Tanner B.", source:"Shoulder Tapping", location:"Phoenix", age:24, phone:"(602) 555-2196", email:"hannah.warren@yahoo.com", dateAdded:"Apr 16, 2026", daysNoUpdate:29, stage:"lead", campaigns:[], notes:"", files:[], log: mkLog([{ type:"stage", text:"Stage changed: → Lead", time:"8:00 AM, 2/17/26", by:"System" }]) },
  { id:527, name:"Amelia Evans", recruiter:"Tanner B.", source:"Other", location:"Phoenix", age:19, phone:"(602) 555-7076", email:"amelia.evans@icloud.com", dateAdded:"Mar 9, 2026", daysNoUpdate:18, stage:"active", campaigns:[], notes:"", files:[], log: mkLog([{ type:"stage", text:"Stage changed: → Active", time:"9:15 AM, 1/11/26", by:"System" }]) },
  { id:528, name:"Ashley Peterson", recruiter:"Tanner B.", source:"Social Media", location:"Phoenix", age:26, phone:"(602) 555-5266", email:"ashley.peterson@outlook.com", dateAdded:"May 24, 2026", daysNoUpdate:27, stage:"lead", campaigns:[], notes:"College athlete. Very competitive.", files:[], log: mkLog([{ type:"stage", text:"Stage changed: → Lead", time:"9:30 AM, 2/6/26", by:"System" }]) },
  { id:529, name:"Daxton Warren", recruiter:"Mason F.", source:"Referral", location:"Phoenix", age:29, phone:"(602) 555-3478", email:"daxton.warren@icloud.com", dateAdded:"Aug 2, 2026", daysNoUpdate:25, stage:"lost", campaigns:["Summer Trainings"], notes:"College athlete. Very competitive.", files:[], log: mkLog([{ type:"stage", text:"Stage changed: → Lost", time:"8:45 AM, 2/4/26", by:"System" }]) },
  { id:530, name:"Allison Garcia", recruiter:"Mason F.", source:"Shoulder Tapping", location:"Phoenix", age:26, phone:"(602) 555-6841", email:"allison.garcia@icloud.com", dateAdded:"Dec 28, 2025", daysNoUpdate:3, stage:"start_date", campaigns:["Summer Trainings"], notes:"", files:[], log: mkLog([{ type:"stage", text:"Stage changed: → Start Date", time:"8:15 AM, 2/19/26", by:"System" }]) },
  { id:531, name:"Haley Adams", recruiter:"Mason F.", source:"Network", location:"Phoenix", age:22, phone:"(602) 555-9618", email:"haley.adams@gmail.com", dateAdded:"Aug 22, 2026", daysNoUpdate:24, stage:"lead", campaigns:[], notes:"Referred by a current rep. Strong background.", files:[], log: mkLog([{ type:"stage", text:"Stage changed: → Lead", time:"9:30 AM, 1/27/26", by:"System" }]) },
  { id:532, name:"Beckett King", recruiter:"Cole M.", source:"Referral", location:"Phoenix", age:26, phone:"(602) 555-2328", email:"beckett.king@gmail.com", dateAdded:"Nov 9, 2025", daysNoUpdate:14, stage:"lost", campaigns:[], notes:"Needs follow-up after initial contact.", files:[], log: mkLog([{ type:"stage", text:"Stage changed: → Lost", time:"9:30 AM, 1/7/26", by:"System" }]) },
  { id:533, name:"Sebastian Holman", recruiter:"Tanner B.", source:"Referral", location:"Phoenix", age:28, phone:"(602) 555-6294", email:"sebastian.holman@yahoo.com", dateAdded:"Feb 13, 2026", daysNoUpdate:12, stage:"active", campaigns:["Topgolf Invite List", "Q1 Orem"], notes:"", files:[], log: mkLog([{ type:"stage", text:"Stage changed: → Active", time:"8:45 AM, 2/10/26", by:"System" }]) },
  { id:534, name:"Andrew Martin", recruiter:"Cole M.", source:"Referral", location:"Phoenix", age:29, phone:"(602) 555-9042", email:"andrew.martin@yahoo.com", dateAdded:"Mar 12, 2026", daysNoUpdate:19, stage:"mtg1_sched", campaigns:[], notes:"", files:[], log: mkLog([{ type:"stage", text:"Stage changed: → Mtg1 Sched", time:"9:45 AM, 2/16/26", by:"System" }]) },
  { id:535, name:"Brock Powell", recruiter:"Cole M.", source:"Referral", location:"Phoenix", age:21, phone:"(602) 555-2478", email:"brock.powell@icloud.com", dateAdded:"Nov 14, 2025", daysNoUpdate:13, stage:"followup", campaigns:["Spring Push", "Referral Wave"], notes:"Connected via Instagram. No response yet.", files:[], log: mkLog([{ type:"stage", text:"Stage changed: → Followup", time:"9:00 AM, 2/15/26", by:"System" }]) },
  { id:536, name:"Zoey Anderson", recruiter:"Tanner B.", source:"Other", location:"Phoenix", age:23, phone:"(602) 555-5921", email:"zoey.anderson@icloud.com", dateAdded:"Apr 17, 2026", daysNoUpdate:26, stage:"lost", campaigns:[], notes:"Referred by a current rep. Strong background.", files:[], log: mkLog([{ type:"stage", text:"Stage changed: → Lost", time:"8:00 AM, 2/14/26", by:"System" }]) },
  { id:537, name:"Ryan Watson", recruiter:"Cole M.", source:"Shoulder Tapping", location:"Phoenix", age:19, phone:"(602) 555-6823", email:"ryan.watson@yahoo.com", dateAdded:"Dec 22, 2026", daysNoUpdate:3, stage:"bootcamp_out", campaigns:["Q1 Orem"], notes:"", files:[], log: mkLog([{ type:"stage", text:"Stage changed: → Bootcamp Out", time:"8:45 AM, 2/11/26", by:"System" }]) },
  { id:538, name:"Aubrey Dunn", recruiter:"Cole M.", source:"Other", location:"Phoenix", age:22, phone:"(602) 555-5342", email:"aubrey.dunn@icloud.com", dateAdded:"Feb 24, 2026", daysNoUpdate:5, stage:"lead", campaigns:[], notes:"Asked good questions about comp plan.", files:[], log: mkLog([{ type:"stage", text:"Stage changed: → Lead", time:"8:00 AM, 2/4/26", by:"System" }]) },
  { id:539, name:"Mason Scott", recruiter:"Mason F.", source:"Social Media", location:"Phoenix", age:28, phone:"(602) 555-8539", email:"mason.scott@icloud.com", dateAdded:"Aug 10, 2026", daysNoUpdate:23, stage:"lost", campaigns:[], notes:"", files:[], log: mkLog([{ type:"stage", text:"Stage changed: → Lost", time:"9:30 AM, 1/5/26", by:"System" }]) },
  { id:540, name:"Nolan Johnson", recruiter:"Tanner B.", source:"Referral", location:"Phoenix", age:19, phone:"(602) 555-2833", email:"nolan.johnson@outlook.com", dateAdded:"Aug 21, 2026", daysNoUpdate:6, stage:"contacted", campaigns:[], notes:"", files:[], log: mkLog([{ type:"stage", text:"Stage changed: → Contacted", time:"8:00 AM, 2/25/26", by:"System" }]) },
  { id:541, name:"Taylor Ward", recruiter:"Tanner B.", source:"Other", location:"Phoenix", age:26, phone:"(602) 555-2908", email:"taylor.ward@gmail.com", dateAdded:"Aug 16, 2026", daysNoUpdate:30, stage:"lost", campaigns:[], notes:"", files:[], log: mkLog([{ type:"stage", text:"Stage changed: → Lost", time:"8:30 AM, 2/2/26", by:"System" }]) },
  { id:542, name:"Briggs Johnson", recruiter:"Cole M.", source:"Referral", location:"Phoenix", age:28, phone:"(602) 555-8074", email:"briggs.johnson@gmail.com", dateAdded:"Sep 10, 2026", daysNoUpdate:23, stage:"followup", campaigns:[], notes:"", files:[], log: mkLog([{ type:"stage", text:"Stage changed: → Followup", time:"9:15 AM, 1/17/26", by:"System" }]) },
  { id:543, name:"Logan Ward", recruiter:"Cole M.", source:"Referral", location:"Phoenix", age:26, phone:"(602) 555-2040", email:"logan.ward@yahoo.com", dateAdded:"Aug 20, 2026", daysNoUpdate:3, stage:"mtg2_done", campaigns:[], notes:"", files:[], log: mkLog([{ type:"stage", text:"Stage changed: → Mtg2 Done", time:"8:30 AM, 1/16/26", by:"System" }]) },
  { id:544, name:"Cruz Gray", recruiter:"Tanner B.", source:"Shoulder Tapping", location:"Phoenix", age:24, phone:"(602) 555-9317", email:"cruz.gray@outlook.com", dateAdded:"Oct 28, 2026", daysNoUpdate:29, stage:"lost", campaigns:["Referral Wave", "Q1 Orem"], notes:"", files:[], log: mkLog([{ type:"stage", text:"Stage changed: → Lost", time:"9:30 AM, 2/26/26", by:"System" }]) },
  { id:545, name:"Gavin Foster", recruiter:"Mason F.", source:"Referral", location:"Phoenix", age:26, phone:"(602) 555-5627", email:"gavin.foster@outlook.com", dateAdded:"Mar 7, 2026", daysNoUpdate:4, stage:"lost", campaigns:[], notes:"Works full-time but open to switching.", files:[], log: mkLog([{ type:"stage", text:"Stage changed: → Lost", time:"9:30 AM, 1/7/26", by:"System" }]) },
  { id:546, name:"Brooke Miller", recruiter:"Cole M.", source:"Social Media", location:"Phoenix", age:21, phone:"(602) 555-6878", email:"brooke.miller@gmail.com", dateAdded:"Sep 2, 2026", daysNoUpdate:26, stage:"lead", campaigns:[], notes:"Has prior sales experience.", files:[], log: mkLog([{ type:"stage", text:"Stage changed: → Lead", time:"8:15 AM, 2/9/26", by:"System" }]) },
  { id:547, name:"Dax Merrill", recruiter:"Mason F.", source:"Social Media", location:"Phoenix", age:27, phone:"(602) 555-1764", email:"dax.merrill@yahoo.com", dateAdded:"Nov 4, 2025", daysNoUpdate:19, stage:"lead", campaigns:[], notes:"", files:[], log: mkLog([{ type:"stage", text:"Stage changed: → Lead", time:"9:00 AM, 1/26/26", by:"System" }]) },
  { id:548, name:"Isaac Barker", recruiter:"Tanner B.", source:"Network", location:"Phoenix", age:22, phone:"(602) 555-9311", email:"isaac.barker@gmail.com", dateAdded:"Jun 6, 2026", daysNoUpdate:29, stage:"lead", campaigns:[], notes:"", files:[], log: mkLog([{ type:"stage", text:"Stage changed: → Lead", time:"9:00 AM, 1/21/26", by:"System" }]) },
  { id:549, name:"Sophia Morris", recruiter:"Tanner B.", source:"Social Media", location:"Phoenix", age:19, phone:"(602) 555-3014", email:"sophia.morris@outlook.com", dateAdded:"Aug 11, 2026", daysNoUpdate:7, stage:"mtg2_done", campaigns:[], notes:"Returned missionary. Coachable and motivated.", files:[], log: mkLog([{ type:"stage", text:"Stage changed: → Mtg2 Done", time:"9:30 AM, 1/5/26", by:"System" }]) },
  { id:550, name:"Ashley Howard", recruiter:"Cole M.", source:"Social Media", location:"Phoenix", age:26, phone:"(602) 555-3260", email:"ashley.howard@outlook.com", dateAdded:"Sep 26, 2026", daysNoUpdate:30, stage:"mtg2_done", campaigns:[], notes:"", files:[], log: mkLog([{ type:"stage", text:"Stage changed: → Mtg2 Done", time:"8:00 AM, 1/11/26", by:"System" }]) },
  { id:551, name:"Daxton Richardson", recruiter:"Tanner B.", source:"Social Media", location:"Phoenix", age:29, phone:"(602) 555-8111", email:"daxton.richardson@outlook.com", dateAdded:"Nov 5, 2025", daysNoUpdate:29, stage:"lead", campaigns:[], notes:"", files:[], log: mkLog([{ type:"stage", text:"Stage changed: → Lead", time:"9:45 AM, 2/22/26", by:"System" }]) },
  { id:552, name:"Kylie Sorensen", recruiter:"Cole M.", source:"Network", location:"Phoenix", age:27, phone:"(602) 555-6139", email:"kylie.sorensen@yahoo.com", dateAdded:"Mar 23, 2026", daysNoUpdate:19, stage:"contacted", campaigns:[], notes:"Asked good questions about comp plan.", files:[], log: mkLog([{ type:"stage", text:"Stage changed: → Contacted", time:"9:30 AM, 2/25/26", by:"System" }]) },
  { id:553, name:"Derek Andersen", recruiter:"Tanner B.", source:"Shoulder Tapping", location:"Phoenix", age:21, phone:"(602) 555-2380", email:"derek.andersen@yahoo.com", dateAdded:"Sep 10, 2026", daysNoUpdate:16, stage:"mtg2_sched", campaigns:["IG Blitz Jan", "Lost - Quarterly Follow-Up"], notes:"", files:[], log: mkLog([{ type:"stage", text:"Stage changed: → Mtg2 Sched", time:"8:00 AM, 1/26/26", by:"System" }]) },
  { id:554, name:"Tiffany Hughes", recruiter:"Cole M.", source:"Referral", location:"Phoenix", age:20, phone:"(602) 555-4954", email:"tiffany.hughes@yahoo.com", dateAdded:"Jan 27, 2026", daysNoUpdate:23, stage:"bootcamp_out", campaigns:[], notes:"", files:[], log: mkLog([{ type:"stage", text:"Stage changed: → Bootcamp Out", time:"8:00 AM, 1/15/26", by:"System" }]) },
  { id:555, name:"Cash Long", recruiter:"Cole M.", source:"Other", location:"Phoenix", age:28, phone:"(602) 555-8424", email:"cash.long@gmail.com", dateAdded:"Nov 22, 2025", daysNoUpdate:22, stage:"followup", campaigns:[], notes:"Needs follow-up after initial contact.", files:[], log: mkLog([{ type:"stage", text:"Stage changed: → Followup", time:"8:45 AM, 1/4/26", by:"System" }]) },
  { id:556, name:"Holden Barnes", recruiter:"Cole M.", source:"Network", location:"Phoenix", age:25, phone:"(602) 555-6919", email:"holden.barnes@outlook.com", dateAdded:"Jul 3, 2026", daysNoUpdate:26, stage:"lost", campaigns:["Spring Push"], notes:"Referred by a current rep. Strong background.", files:[], log: mkLog([{ type:"stage", text:"Stage changed: → Lost", time:"9:45 AM, 2/28/26", by:"System" }]) },
  { id:557, name:"Grant Patterson", recruiter:"Cole M.", source:"Referral", location:"Phoenix", age:25, phone:"(602) 555-7937", email:"grant.patterson@icloud.com", dateAdded:"Mar 5, 2026", daysNoUpdate:26, stage:"bootcamp_in", campaigns:[], notes:"", files:[], log: mkLog([{ type:"stage", text:"Stage changed: → Bootcamp In", time:"8:15 AM, 2/16/26", by:"System" }]) },
  { id:558, name:"Oliver Voss", recruiter:"Tanner B.", source:"Shoulder Tapping", location:"Phoenix", age:20, phone:"(602) 555-7051", email:"oliver.voss@outlook.com", dateAdded:"Jun 19, 2026", daysNoUpdate:3, stage:"mtg2_done", campaigns:["Topgolf Invite List"], notes:"", files:[], log: mkLog([{ type:"stage", text:"Stage changed: → Mtg2 Done", time:"9:30 AM, 2/16/26", by:"System" }]) },
  { id:559, name:"Lucas Park", recruiter:"Mason F.", source:"Social Media", location:"Phoenix", age:23, phone:"(602) 555-3328", email:"lucas.park@outlook.com", dateAdded:"Mar 27, 2026", daysNoUpdate:6, stage:"mtg1_sched", campaigns:["Topgolf Invite List", "Q1 Orem"], notes:"", files:[], log: mkLog([{ type:"stage", text:"Stage changed: → Mtg1 Sched", time:"9:45 AM, 2/26/26", by:"System" }]) },
  { id:560, name:"Charlotte Brooks", recruiter:"Mason F.", source:"Shoulder Tapping", location:"Phoenix", age:29, phone:"(602) 555-3269", email:"charlotte.brooks@outlook.com", dateAdded:"Mar 28, 2026", daysNoUpdate:14, stage:"start_date", campaigns:["Spring Push", "Summer Trainings"], notes:"", files:[], log: mkLog([{ type:"stage", text:"Stage changed: → Start Date", time:"9:00 AM, 2/24/26", by:"System" }]) },
  { id:561, name:"Reid Hansen", recruiter:"Mason F.", source:"Network", location:"Phoenix", age:23, phone:"(602) 555-3713", email:"reid.hansen@gmail.com", dateAdded:"Nov 4, 2025", daysNoUpdate:17, stage:"lost", campaigns:["IG Blitz Jan"], notes:"", files:[], log: mkLog([{ type:"stage", text:"Stage changed: → Lost", time:"9:00 AM, 1/22/26", by:"System" }]) },
  { id:562, name:"Amanda Nguyen", recruiter:"Tanner B.", source:"Network", location:"Phoenix", age:28, phone:"(602) 555-5504", email:"amanda.nguyen@gmail.com", dateAdded:"Feb 26, 2026", daysNoUpdate:14, stage:"lost", campaigns:[], notes:"Met at a local event. Seemed interested.", files:[], log: mkLog([{ type:"stage", text:"Stage changed: → Lost", time:"9:45 AM, 1/14/26", by:"System" }]) },
  { id:563, name:"Aiden Christensen", recruiter:"Cole M.", source:"Network", location:"Phoenix", age:27, phone:"(602) 555-7258", email:"aiden.christensen@yahoo.com", dateAdded:"May 5, 2026", daysNoUpdate:5, stage:"lead", campaigns:[], notes:"College athlete. Very competitive.", files:[], log: mkLog([{ type:"stage", text:"Stage changed: → Lead", time:"9:15 AM, 1/20/26", by:"System" }]) },
  { id:564, name:"Holden Nguyen", recruiter:"Cole M.", source:"Social Media", location:"Phoenix", age:21, phone:"(602) 555-1958", email:"holden.nguyen@gmail.com", dateAdded:"Jun 9, 2026", daysNoUpdate:13, stage:"mtg1_sched", campaigns:[], notes:"", files:[], log: mkLog([{ type:"stage", text:"Stage changed: → Mtg1 Sched", time:"8:15 AM, 1/25/26", by:"System" }]) },
  { id:565, name:"Spencer Price", recruiter:"Cole M.", source:"Network", location:"Phoenix", age:27, phone:"(602) 555-2885", email:"spencer.price@icloud.com", dateAdded:"Feb 16, 2026", daysNoUpdate:13, stage:"start_date", campaigns:[], notes:"Met at a local event. Seemed interested.", files:[], log: mkLog([{ type:"stage", text:"Stage changed: → Start Date", time:"9:00 AM, 1/25/26", by:"System" }]) },
  { id:566, name:"Brooke Shaw", recruiter:"Mason F.", source:"Social Media", location:"Phoenix", age:29, phone:"(602) 555-5990", email:"brooke.shaw@outlook.com", dateAdded:"Apr 26, 2026", daysNoUpdate:16, stage:"lead", campaigns:[], notes:"", files:[], log: mkLog([{ type:"stage", text:"Stage changed: → Lead", time:"8:45 AM, 2/2/26", by:"System" }]) },
  { id:567, name:"Liam Pierce", recruiter:"Mason F.", source:"Other", location:"Phoenix", age:19, phone:"(602) 555-5739", email:"liam.pierce@icloud.com", dateAdded:"Aug 9, 2026", daysNoUpdate:29, stage:"lead", campaigns:[], notes:"", files:[], log: mkLog([{ type:"stage", text:"Stage changed: → Lead", time:"9:15 AM, 2/2/26", by:"System" }]) },
  { id:568, name:"Gavin Warren", recruiter:"Tanner B.", source:"Social Media", location:"Phoenix", age:21, phone:"(602) 555-5925", email:"gavin.warren@gmail.com", dateAdded:"Sep 9, 2026", daysNoUpdate:23, stage:"lead", campaigns:["Referral Wave", "Lost - Quarterly Follow-Up"], notes:"", files:[], log: mkLog([{ type:"stage", text:"Stage changed: → Lead", time:"9:30 AM, 1/22/26", by:"System" }]) },
  { id:569, name:"Beckett Rogers", recruiter:"Mason F.", source:"Social Media", location:"Phoenix", age:21, phone:"(602) 555-8533", email:"beckett.rogers@outlook.com", dateAdded:"Jan 20, 2026", daysNoUpdate:20, stage:"lost", campaigns:["Referral Wave"], notes:"Asked good questions about comp plan.", files:[], log: mkLog([{ type:"stage", text:"Stage changed: → Lost", time:"9:45 AM, 1/26/26", by:"System" }]) },
  { id:570, name:"Samuel Henderson", recruiter:"Mason F.", source:"Network", location:"Phoenix", age:28, phone:"(602) 555-8293", email:"samuel.henderson@gmail.com", dateAdded:"Jul 6, 2026", daysNoUpdate:11, stage:"mtg2_sched", campaigns:["Summer Trainings", "Spring Push"], notes:"Met at a local event. Seemed interested.", files:[], log: mkLog([{ type:"stage", text:"Stage changed: → Mtg2 Sched", time:"9:30 AM, 1/3/26", by:"System" }]) },
  { id:571, name:"Knox Duncan", recruiter:"Cole M.", source:"Other", location:"Phoenix", age:23, phone:"(602) 555-4838", email:"knox.duncan@outlook.com", dateAdded:"Dec 23, 2025", daysNoUpdate:15, stage:"lead", campaigns:["Topgolf Invite List", "Lost - Quarterly Follow-Up"], notes:"", files:[], log: mkLog([{ type:"stage", text:"Stage changed: → Lead", time:"9:15 AM, 1/22/26", by:"System" }]) },
  { id:572, name:"Morgan Holt", recruiter:"Mason F.", source:"Network", location:"Phoenix", age:21, phone:"(602) 555-2070", email:"morgan.holt@outlook.com", dateAdded:"Oct 28, 2026", daysNoUpdate:8, stage:"lead", campaigns:[], notes:"", files:[], log: mkLog([{ type:"stage", text:"Stage changed: → Lead", time:"9:15 AM, 1/23/26", by:"System" }]) },
  { id:573, name:"Amanda Simmons", recruiter:"Tanner B.", source:"Other", location:"Phoenix", age:29, phone:"(602) 555-8437", email:"amanda.simmons@yahoo.com", dateAdded:"Nov 2, 2026", daysNoUpdate:30, stage:"lost", campaigns:[], notes:"", files:[], log: mkLog([{ type:"stage", text:"Stage changed: → Lost", time:"9:00 AM, 2/16/26", by:"System" }]) },
  { id:574, name:"Ava Barnes", recruiter:"Tanner B.", source:"Social Media", location:"Phoenix", age:27, phone:"(602) 555-4678", email:"ava.barnes@gmail.com", dateAdded:"Jun 1, 2026", daysNoUpdate:14, stage:"mtg2_done", campaigns:["IG Blitz Jan"], notes:"", files:[], log: mkLog([{ type:"stage", text:"Stage changed: → Mtg2 Done", time:"8:45 AM, 1/8/26", by:"System" }]) },
  { id:575, name:"Derek Scott", recruiter:"Tanner B.", source:"Shoulder Tapping", location:"Phoenix", age:19, phone:"(602) 555-6092", email:"derek.scott@yahoo.com", dateAdded:"Jul 26, 2026", daysNoUpdate:15, stage:"lead", campaigns:[], notes:"", files:[], log: mkLog([{ type:"stage", text:"Stage changed: → Lead", time:"9:30 AM, 1/4/26", by:"System" }]) },
  { id:576, name:"Taylor Hall", recruiter:"Cole M.", source:"Shoulder Tapping", location:"Phoenix", age:20, phone:"(602) 555-1891", email:"taylor.hall@yahoo.com", dateAdded:"Oct 20, 2026", daysNoUpdate:24, stage:"contacted", campaigns:[], notes:"", files:[], log: mkLog([{ type:"stage", text:"Stage changed: → Contacted", time:"8:00 AM, 1/2/26", by:"System" }]) },
  { id:577, name:"Charlotte Stewart", recruiter:"Tanner B.", source:"Other", location:"Phoenix", age:19, phone:"(602) 555-3089", email:"charlotte.stewart@gmail.com", dateAdded:"Oct 21, 2026", daysNoUpdate:9, stage:"start_date", campaigns:["IG Blitz Jan"], notes:"Works full-time but open to switching.", files:[], log: mkLog([{ type:"stage", text:"Stage changed: → Start Date", time:"9:00 AM, 2/8/26", by:"System" }]) },
  { id:578, name:"Ethan James", recruiter:"Cole M.", source:"Referral", location:"Phoenix", age:20, phone:"(602) 555-8605", email:"ethan.james@icloud.com", dateAdded:"Nov 22, 2025", daysNoUpdate:10, stage:"followup", campaigns:[], notes:"", files:[], log: mkLog([{ type:"stage", text:"Stage changed: → Followup", time:"8:00 AM, 1/1/26", by:"System" }]) },
  { id:579, name:"Michael Hughes", recruiter:"Mason F.", source:"Shoulder Tapping", location:"Phoenix", age:25, phone:"(602) 555-3064", email:"michael.hughes@outlook.com", dateAdded:"Dec 20, 2026", daysNoUpdate:15, stage:"mtg1_done", campaigns:["Q1 Orem"], notes:"Connected via Instagram. No response yet.", files:[], log: mkLog([{ type:"stage", text:"Stage changed: → Mtg1 Done", time:"9:45 AM, 2/10/26", by:"System" }]) },
  { id:580, name:"Haley Jensen", recruiter:"Cole M.", source:"Social Media", location:"Phoenix", age:23, phone:"(602) 555-3415", email:"haley.jensen@outlook.com", dateAdded:"Jan 17, 2026", daysNoUpdate:11, stage:"mtg1_sched", campaigns:["Spring Push"], notes:"", files:[], log: mkLog([{ type:"stage", text:"Stage changed: → Mtg1 Sched", time:"8:15 AM, 1/11/26", by:"System" }]) },
  { id:581, name:"Chase Jordan", recruiter:"Mason F.", source:"Referral", location:"Phoenix", age:28, phone:"(602) 555-8657", email:"chase.jordan@icloud.com", dateAdded:"Jun 20, 2026", daysNoUpdate:30, stage:"followup", campaigns:[], notes:"Friend of a current rep. Easy intro.", files:[], log: mkLog([{ type:"stage", text:"Stage changed: → Followup", time:"8:45 AM, 1/1/26", by:"System" }]) },
  { id:582, name:"Caleb Cross", recruiter:"Mason F.", source:"Network", location:"Phoenix", age:24, phone:"(602) 555-8643", email:"caleb.cross@outlook.com", dateAdded:"Dec 13, 2025", daysNoUpdate:25, stage:"bootcamp_in", campaigns:[], notes:"", files:[], log: mkLog([{ type:"stage", text:"Stage changed: → Bootcamp In", time:"8:30 AM, 1/3/26", by:"System" }]) },
  { id:583, name:"Olivia Brown", recruiter:"Cole M.", source:"Social Media", location:"Phoenix", age:28, phone:"(602) 555-3333", email:"olivia.brown@gmail.com", dateAdded:"Jun 2, 2026", daysNoUpdate:29, stage:"lost", campaigns:["Summer Trainings", "Q1 Orem"], notes:"", files:[], log: mkLog([{ type:"stage", text:"Stage changed: → Lost", time:"8:30 AM, 1/6/26", by:"System" }]) },
  { id:584, name:"Derek Williams", recruiter:"Tanner B.", source:"Network", location:"Phoenix", age:21, phone:"(602) 555-5289", email:"derek.williams@outlook.com", dateAdded:"Nov 26, 2025", daysNoUpdate:12, stage:"lost", campaigns:[], notes:"Friend of a current rep. Easy intro.", files:[], log: mkLog([{ type:"stage", text:"Stage changed: → Lost", time:"8:30 AM, 2/22/26", by:"System" }]) },
  { id:585, name:"Brandon Ross", recruiter:"Tanner B.", source:"Network", location:"Phoenix", age:22, phone:"(602) 555-2071", email:"brandon.ross@icloud.com", dateAdded:"Sep 13, 2026", daysNoUpdate:6, stage:"lead", campaigns:[], notes:"", files:[], log: mkLog([{ type:"stage", text:"Stage changed: → Lead", time:"8:00 AM, 1/28/26", by:"System" }]) },
  { id:586, name:"Megan Phillips", recruiter:"Tanner B.", source:"Network", location:"Phoenix", age:21, phone:"(602) 555-6368", email:"megan.phillips@outlook.com", dateAdded:"Sep 19, 2026", daysNoUpdate:27, stage:"contacted", campaigns:["Q1 Orem"], notes:"", files:[], log: mkLog([{ type:"stage", text:"Stage changed: → Contacted", time:"8:15 AM, 2/25/26", by:"System" }]) },
  { id:587, name:"Paige Bell", recruiter:"Cole M.", source:"Network", location:"Phoenix", age:24, phone:"(602) 555-9501", email:"paige.bell@icloud.com", dateAdded:"Dec 16, 2026", daysNoUpdate:16, stage:"lost", campaigns:[], notes:"", files:[], log: mkLog([{ type:"stage", text:"Stage changed: → Lost", time:"8:15 AM, 1/7/26", by:"System" }]) },
  { id:588, name:"Leah Christensen", recruiter:"Tanner B.", source:"Social Media", location:"Phoenix", age:28, phone:"(602) 555-7486", email:"leah.christensen@outlook.com", dateAdded:"Jun 9, 2026", daysNoUpdate:5, stage:"mtg2_sched", campaigns:["Lost - Quarterly Follow-Up"], notes:"", files:[], log: mkLog([{ type:"stage", text:"Stage changed: → Mtg2 Sched", time:"9:15 AM, 1/15/26", by:"System" }]) },
  { id:589, name:"Cassidy Foster", recruiter:"Cole M.", source:"Shoulder Tapping", location:"Phoenix", age:24, phone:"(602) 555-7981", email:"cassidy.foster@yahoo.com", dateAdded:"Aug 11, 2026", daysNoUpdate:25, stage:"mtg2_done", campaigns:[], notes:"Has prior sales experience.", files:[], log: mkLog([{ type:"stage", text:"Stage changed: → Mtg2 Done", time:"9:00 AM, 2/3/26", by:"System" }]) },
  { id:590, name:"Beau Bishop", recruiter:"Tanner B.", source:"Network", location:"Phoenix", age:24, phone:"(602) 555-5528", email:"beau.bishop@gmail.com", dateAdded:"Sep 7, 2026", daysNoUpdate:1, stage:"lead", campaigns:["Lost - Quarterly Follow-Up", "Q1 Orem"], notes:"", files:[], log: mkLog([{ type:"stage", text:"Stage changed: → Lead", time:"9:15 AM, 1/28/26", by:"System" }]) },
  { id:591, name:"Amber Petersen", recruiter:"Cole M.", source:"Social Media", location:"Phoenix", age:25, phone:"(602) 555-1139", email:"amber.petersen@yahoo.com", dateAdded:"Jul 27, 2026", daysNoUpdate:30, stage:"mtg1_done", campaigns:[], notes:"", files:[], log: mkLog([{ type:"stage", text:"Stage changed: → Mtg1 Done", time:"8:45 AM, 1/8/26", by:"System" }]) },
  { id:592, name:"Zachary Brooks", recruiter:"Mason F.", source:"Referral", location:"Phoenix", age:26, phone:"(602) 555-9451", email:"zachary.brooks@outlook.com", dateAdded:"Feb 11, 2026", daysNoUpdate:10, stage:"start_date", campaigns:[], notes:"", files:[], log: mkLog([{ type:"stage", text:"Stage changed: → Start Date", time:"9:15 AM, 2/15/26", by:"System" }]) },
  { id:593, name:"Brooke Brown", recruiter:"Mason F.", source:"Referral", location:"Phoenix", age:19, phone:"(602) 555-3276", email:"brooke.brown@yahoo.com", dateAdded:"Nov 27, 2026", daysNoUpdate:15, stage:"mtg1_sched", campaigns:[], notes:"", files:[], log: mkLog([{ type:"stage", text:"Stage changed: → Mtg1 Sched", time:"9:30 AM, 2/19/26", by:"System" }]) },
  { id:594, name:"Jackson Powell", recruiter:"Tanner B.", source:"Other", location:"Phoenix", age:28, phone:"(602) 555-3279", email:"jackson.powell@gmail.com", dateAdded:"Oct 20, 2026", daysNoUpdate:20, stage:"mtg1_sched", campaigns:[], notes:"Works full-time but open to switching.", files:[], log: mkLog([{ type:"stage", text:"Stage changed: → Mtg1 Sched", time:"8:45 AM, 1/16/26", by:"System" }]) },
  { id:595, name:"Hunter Morris", recruiter:"Tanner B.", source:"Network", location:"Phoenix", age:27, phone:"(602) 555-5991", email:"hunter.morris@icloud.com", dateAdded:"Jan 27, 2026", daysNoUpdate:5, stage:"lost", campaigns:["Topgolf Invite List"], notes:"", files:[], log: mkLog([{ type:"stage", text:"Stage changed: → Lost", time:"9:30 AM, 1/8/26", by:"System" }]) },
  { id:596, name:"Sterling Webb", recruiter:"Tanner B.", source:"Social Media", location:"Phoenix", age:21, phone:"(602) 555-8449", email:"sterling.webb@gmail.com", dateAdded:"Jul 13, 2026", daysNoUpdate:10, stage:"lead", campaigns:[], notes:"Works full-time but open to switching.", files:[], log: mkLog([{ type:"stage", text:"Stage changed: → Lead", time:"9:00 AM, 2/28/26", by:"System" }]) },
  { id:597, name:"Kyle Thompson", recruiter:"Cole M.", source:"Referral", location:"Phoenix", age:26, phone:"(602) 555-6075", email:"kyle.thompson@outlook.com", dateAdded:"Oct 19, 2026", daysNoUpdate:5, stage:"lost", campaigns:[], notes:"", files:[], log: mkLog([{ type:"stage", text:"Stage changed: → Lost", time:"9:30 AM, 1/1/26", by:"System" }]) },
  { id:598, name:"Aaron Ramirez", recruiter:"Mason F.", source:"Referral", location:"Phoenix", age:24, phone:"(602) 555-7541", email:"aaron.ramirez@gmail.com", dateAdded:"Oct 16, 2026", daysNoUpdate:29, stage:"bootcamp_out", campaigns:[], notes:"Referred by a current rep. Strong background.", files:[], log: mkLog([{ type:"stage", text:"Stage changed: → Bootcamp Out", time:"9:45 AM, 2/23/26", by:"System" }]) },
  { id:599, name:"Cash Cooper", recruiter:"Tanner B.", source:"Network", location:"Phoenix", age:25, phone:"(602) 555-7800", email:"cash.cooper@outlook.com", dateAdded:"Jul 22, 2026", daysNoUpdate:14, stage:"followup", campaigns:[], notes:"Met at a local event. Seemed interested.", files:[], log: mkLog([{ type:"stage", text:"Stage changed: → Followup", time:"8:15 AM, 2/21/26", by:"System" }]) },
  { id:600, name:"Michael Ford", recruiter:"Cole M.", source:"Other", location:"Phoenix", age:20, phone:"(602) 555-9085", email:"michael.ford@outlook.com", dateAdded:"Feb 25, 2026", daysNoUpdate:11, stage:"active", campaigns:[], notes:"", files:[], log: mkLog([{ type:"stage", text:"Stage changed: → Active", time:"9:45 AM, 1/9/26", by:"System" }]) },
  { id:601, name:"Zachary Bennett", recruiter:"Tanner B.", source:"Network", location:"Phoenix", age:29, phone:"(602) 555-8572", email:"zachary.bennett@gmail.com", dateAdded:"Aug 13, 2026", daysNoUpdate:23, stage:"lost", campaigns:[], notes:"", files:[], log: mkLog([{ type:"stage", text:"Stage changed: → Lost", time:"9:00 AM, 1/9/26", by:"System" }]) },
  { id:602, name:"Eli Blake", recruiter:"Mason F.", source:"Referral", location:"Phoenix", age:26, phone:"(602) 555-6359", email:"eli.blake@outlook.com", dateAdded:"Feb 18, 2026", daysNoUpdate:2, stage:"bootcamp_in", campaigns:[], notes:"", files:[], log: mkLog([{ type:"stage", text:"Stage changed: → Bootcamp In", time:"9:30 AM, 1/6/26", by:"System" }]) },
  { id:603, name:"Logan Butler", recruiter:"Cole M.", source:"Network", location:"Phoenix", age:21, phone:"(602) 555-3903", email:"logan.butler@gmail.com", dateAdded:"Nov 25, 2025", daysNoUpdate:2, stage:"mtg2_sched", campaigns:[], notes:"Returned missionary. Coachable and motivated.", files:[], log: mkLog([{ type:"stage", text:"Stage changed: → Mtg2 Sched", time:"8:15 AM, 1/22/26", by:"System" }]) },
  { id:604, name:"Amanda Adams", recruiter:"Mason F.", source:"Referral", location:"Phoenix", age:29, phone:"(602) 555-1782", email:"amanda.adams@icloud.com", dateAdded:"Nov 4, 2026", daysNoUpdate:22, stage:"lost", campaigns:[], notes:"", files:[], log: mkLog([{ type:"stage", text:"Stage changed: → Lost", time:"8:00 AM, 2/25/26", by:"System" }]) },
  { id:605, name:"Cody Lund", recruiter:"Tanner B.", source:"Network", location:"Phoenix", age:25, phone:"(602) 555-7138", email:"cody.lund@outlook.com", dateAdded:"Jan 11, 2026", daysNoUpdate:0, stage:"lead", campaigns:[], notes:"Referred by a current rep. Strong background.", files:[], log: mkLog([{ type:"stage", text:"Stage changed: → Lead", time:"8:15 AM, 1/14/26", by:"System" }]) },
  { id:606, name:"Cassidy White", recruiter:"Mason F.", source:"Shoulder Tapping", location:"Phoenix", age:22, phone:"(602) 555-6286", email:"cassidy.white@yahoo.com", dateAdded:"Sep 13, 2026", daysNoUpdate:29, stage:"followup", campaigns:["Topgolf Invite List"], notes:"", files:[], log: mkLog([{ type:"stage", text:"Stage changed: → Followup", time:"8:00 AM, 2/21/26", by:"System" }]) },
  { id:607, name:"Daxton Johnson", recruiter:"Cole M.", source:"Network", location:"Phoenix", age:23, phone:"(602) 555-4485", email:"daxton.johnson@icloud.com", dateAdded:"Oct 12, 2026", daysNoUpdate:20, stage:"lost", campaigns:["Spring Push"], notes:"", files:[], log: mkLog([{ type:"stage", text:"Stage changed: → Lost", time:"9:00 AM, 1/9/26", by:"System" }]) },
  { id:608, name:"Ryan Flores", recruiter:"Mason F.", source:"Other", location:"Phoenix", age:21, phone:"(602) 555-7366", email:"ryan.flores@yahoo.com", dateAdded:"Mar 21, 2026", daysNoUpdate:10, stage:"lost", campaigns:[], notes:"", files:[], log: mkLog([{ type:"stage", text:"Stage changed: → Lost", time:"8:30 AM, 1/20/26", by:"System" }]) },
  { id:609, name:"Haley Ramirez", recruiter:"Mason F.", source:"Referral", location:"Phoenix", age:28, phone:"(602) 555-9372", email:"haley.ramirez@icloud.com", dateAdded:"Jan 8, 2026", daysNoUpdate:22, stage:"bootcamp_out", campaigns:[], notes:"", files:[], log: mkLog([{ type:"stage", text:"Stage changed: → Bootcamp Out", time:"9:15 AM, 2/25/26", by:"System" }]) },
  { id:610, name:"Corey Foster", recruiter:"Tanner B.", source:"Social Media", location:"Phoenix", age:22, phone:"(602) 555-1981", email:"corey.foster@gmail.com", dateAdded:"Jul 7, 2026", daysNoUpdate:4, stage:"mtg1_sched", campaigns:["Referral Wave", "Lost - Quarterly Follow-Up"], notes:"Returned missionary. Coachable and motivated.", files:[], log: mkLog([{ type:"stage", text:"Stage changed: → Mtg1 Sched", time:"8:45 AM, 2/25/26", by:"System" }]) },
  { id:611, name:"Aiden Baker", recruiter:"Tanner B.", source:"Network", location:"Phoenix", age:29, phone:"(602) 555-6615", email:"aiden.baker@yahoo.com", dateAdded:"Nov 23, 2025", daysNoUpdate:7, stage:"lead", campaigns:[], notes:"", files:[], log: mkLog([{ type:"stage", text:"Stage changed: → Lead", time:"9:15 AM, 2/21/26", by:"System" }]) },
  { id:612, name:"Noah Wilson", recruiter:"Tanner B.", source:"Network", location:"Phoenix", age:22, phone:"(602) 555-2146", email:"noah.wilson@icloud.com", dateAdded:"Feb 6, 2026", daysNoUpdate:4, stage:"lead", campaigns:["Spring Push"], notes:"", files:[], log: mkLog([{ type:"stage", text:"Stage changed: → Lead", time:"9:15 AM, 1/8/26", by:"System" }]) },
  { id:613, name:"Hannah Torres", recruiter:"Cole M.", source:"Shoulder Tapping", location:"Phoenix", age:22, phone:"(602) 555-5966", email:"hannah.torres@outlook.com", dateAdded:"Aug 3, 2026", daysNoUpdate:8, stage:"lost", campaigns:[], notes:"Friend of a current rep. Easy intro.", files:[], log: mkLog([{ type:"stage", text:"Stage changed: → Lost", time:"9:45 AM, 1/27/26", by:"System" }]) },
  { id:614, name:"Hailey Williams", recruiter:"Tanner B.", source:"Referral", location:"Phoenix", age:28, phone:"(602) 555-8002", email:"hailey.williams@icloud.com", dateAdded:"Mar 18, 2026", daysNoUpdate:17, stage:"mtg1_sched", campaigns:[], notes:"", files:[], log: mkLog([{ type:"stage", text:"Stage changed: → Mtg1 Sched", time:"9:30 AM, 2/18/26", by:"System" }]) },
  { id:615, name:"Hailey Taylor", recruiter:"Mason F.", source:"Shoulder Tapping", location:"Phoenix", age:22, phone:"(602) 555-3238", email:"hailey.taylor@yahoo.com", dateAdded:"Jan 28, 2026", daysNoUpdate:0, stage:"lead", campaigns:[], notes:"", files:[], log: mkLog([{ type:"stage", text:"Stage changed: → Lead", time:"9:30 AM, 2/16/26", by:"System" }]) },
  { id:616, name:"Axel Hansen", recruiter:"Tanner B.", source:"Other", location:"Phoenix", age:25, phone:"(602) 555-7697", email:"axel.hansen@gmail.com", dateAdded:"Oct 6, 2026", daysNoUpdate:29, stage:"lead", campaigns:[], notes:"", files:[], log: mkLog([{ type:"stage", text:"Stage changed: → Lead", time:"9:45 AM, 2/23/26", by:"System" }]) },
  { id:617, name:"Henry Shaw", recruiter:"Mason F.", source:"Network", location:"Phoenix", age:19, phone:"(602) 555-7947", email:"henry.shaw@icloud.com", dateAdded:"Jun 21, 2026", daysNoUpdate:29, stage:"bootcamp_in", campaigns:[], notes:"", files:[], log: mkLog([{ type:"stage", text:"Stage changed: → Bootcamp In", time:"9:45 AM, 1/9/26", by:"System" }]) },
  { id:618, name:"Mitchell Butler", recruiter:"Tanner B.", source:"Referral", location:"Phoenix", age:25, phone:"(602) 555-1202", email:"mitchell.butler@outlook.com", dateAdded:"Dec 19, 2025", daysNoUpdate:12, stage:"lost", campaigns:[], notes:"Works full-time but open to switching.", files:[], log: mkLog([{ type:"stage", text:"Stage changed: → Lost", time:"8:45 AM, 2/23/26", by:"System" }]) },
  { id:619, name:"Knox Bennett", recruiter:"Mason F.", source:"Social Media", location:"Phoenix", age:20, phone:"(602) 555-6045", email:"knox.bennett@icloud.com", dateAdded:"Oct 25, 2026", daysNoUpdate:20, stage:"lead", campaigns:[], notes:"Has prior sales experience.", files:[], log: mkLog([{ type:"stage", text:"Stage changed: → Lead", time:"9:30 AM, 1/6/26", by:"System" }]) },
  { id:620, name:"Audrey Smith", recruiter:"Mason F.", source:"Social Media", location:"Phoenix", age:29, phone:"(602) 555-2144", email:"audrey.smith@gmail.com", dateAdded:"Dec 14, 2025", daysNoUpdate:9, stage:"mtg2_done", campaigns:["Referral Wave"], notes:"Friend of a current rep. Easy intro.", files:[], log: mkLog([{ type:"stage", text:"Stage changed: → Mtg2 Done", time:"8:00 AM, 2/19/26", by:"System" }]) },
  { id:621, name:"Patrick Nguyen", recruiter:"Mason F.", source:"Network", location:"Phoenix", age:23, phone:"(602) 555-1966", email:"patrick.nguyen@outlook.com", dateAdded:"Jul 15, 2026", daysNoUpdate:28, stage:"contacted", campaigns:[], notes:"College athlete. Very competitive.", files:[], log: mkLog([{ type:"stage", text:"Stage changed: → Contacted", time:"8:45 AM, 1/9/26", by:"System" }]) },
  { id:622, name:"Daniel Rogers", recruiter:"Cole M.", source:"Shoulder Tapping", location:"Phoenix", age:19, phone:"(602) 555-4846", email:"daniel.rogers@gmail.com", dateAdded:"May 25, 2026", daysNoUpdate:1, stage:"lead", campaigns:[], notes:"", files:[], log: mkLog([{ type:"stage", text:"Stage changed: → Lead", time:"8:00 AM, 1/17/26", by:"System" }]) },
  { id:623, name:"Noah Murphy", recruiter:"Cole M.", source:"Referral", location:"Phoenix", age:25, phone:"(602) 555-8961", email:"noah.murphy@yahoo.com", dateAdded:"Jun 22, 2026", daysNoUpdate:10, stage:"followup", campaigns:[], notes:"", files:[], log: mkLog([{ type:"stage", text:"Stage changed: → Followup", time:"9:45 AM, 2/20/26", by:"System" }]) },
  { id:624, name:"Henry Cook", recruiter:"Tanner B.", source:"Shoulder Tapping", location:"Phoenix", age:25, phone:"(602) 555-2641", email:"henry.cook@yahoo.com", dateAdded:"Mar 1, 2026", daysNoUpdate:23, stage:"lost", campaigns:[], notes:"Has prior sales experience.", files:[], log: mkLog([{ type:"stage", text:"Stage changed: → Lost", time:"9:45 AM, 2/17/26", by:"System" }]) },
  { id:625, name:"Chloe Webb", recruiter:"Mason F.", source:"Other", location:"Phoenix", age:19, phone:"(602) 555-1051", email:"chloe.webb@outlook.com", dateAdded:"Jun 28, 2026", daysNoUpdate:20, stage:"mtg1_sched", campaigns:[], notes:"", files:[], log: mkLog([{ type:"stage", text:"Stage changed: → Mtg1 Sched", time:"9:15 AM, 2/13/26", by:"System" }]) },
  { id:626, name:"Wyatt Reed", recruiter:"Mason F.", source:"Referral", location:"Phoenix", age:25, phone:"(602) 555-8800", email:"wyatt.reed@icloud.com", dateAdded:"Oct 7, 2026", daysNoUpdate:9, stage:"lead", campaigns:[], notes:"", files:[], log: mkLog([{ type:"stage", text:"Stage changed: → Lead", time:"8:15 AM, 2/26/26", by:"System" }]) },
  { id:627, name:"Jack Evans", recruiter:"Cole M.", source:"Other", location:"Phoenix", age:29, phone:"(602) 555-3753", email:"jack.evans@icloud.com", dateAdded:"Apr 8, 2026", daysNoUpdate:17, stage:"bootcamp_in", campaigns:["Topgolf Invite List"], notes:"", files:[], log: mkLog([{ type:"stage", text:"Stage changed: → Bootcamp In", time:"8:15 AM, 2/13/26", by:"System" }]) },
  { id:628, name:"Reid Nelson", recruiter:"Mason F.", source:"Network", location:"Phoenix", age:27, phone:"(602) 555-8803", email:"reid.nelson@yahoo.com", dateAdded:"Dec 16, 2025", daysNoUpdate:20, stage:"lead", campaigns:[], notes:"", files:[], log: mkLog([{ type:"stage", text:"Stage changed: → Lead", time:"8:00 AM, 2/13/26", by:"System" }]) },
  { id:629, name:"Amelia Shaw", recruiter:"Tanner B.", source:"Social Media", location:"Phoenix", age:20, phone:"(602) 555-4823", email:"amelia.shaw@icloud.com", dateAdded:"Feb 11, 2026", daysNoUpdate:3, stage:"mtg1_sched", campaigns:[], notes:"Returned missionary. Coachable and motivated.", files:[], log: mkLog([{ type:"stage", text:"Stage changed: → Mtg1 Sched", time:"8:30 AM, 2/19/26", by:"System" }]) },
  { id:630, name:"Liam Gomez", recruiter:"Tanner B.", source:"Referral", location:"Phoenix", age:24, phone:"(602) 555-9775", email:"liam.gomez@gmail.com", dateAdded:"Jun 26, 2026", daysNoUpdate:24, stage:"mtg2_done", campaigns:[], notes:"", files:[], log: mkLog([{ type:"stage", text:"Stage changed: → Mtg2 Done", time:"8:00 AM, 2/1/26", by:"System" }]) },
  { id:631, name:"Megan Spencer", recruiter:"Tanner B.", source:"Referral", location:"Phoenix", age:22, phone:"(602) 555-6176", email:"megan.spencer@icloud.com", dateAdded:"Nov 15, 2025", daysNoUpdate:15, stage:"mtg1_sched", campaigns:[], notes:"Met at a local event. Seemed interested.", files:[], log: mkLog([{ type:"stage", text:"Stage changed: → Mtg1 Sched", time:"9:30 AM, 1/9/26", by:"System" }]) },
  { id:632, name:"Sierra Kelly", recruiter:"Cole M.", source:"Referral", location:"Phoenix", age:19, phone:"(602) 555-9110", email:"sierra.kelly@outlook.com", dateAdded:"Jun 5, 2026", daysNoUpdate:25, stage:"mtg2_sched", campaigns:[], notes:"", files:[], log: mkLog([{ type:"stage", text:"Stage changed: → Mtg2 Sched", time:"8:00 AM, 1/28/26", by:"System" }]) },
  { id:633, name:"Avery Mackay", recruiter:"Mason F.", source:"Other", location:"Phoenix", age:19, phone:"(602) 555-5900", email:"avery.mackay@icloud.com", dateAdded:"Jul 11, 2026", daysNoUpdate:17, stage:"lead", campaigns:[], notes:"", files:[], log: mkLog([{ type:"stage", text:"Stage changed: → Lead", time:"9:45 AM, 1/17/26", by:"System" }]) },
  { id:634, name:"Tanner Turner", recruiter:"Cole M.", source:"Network", location:"Phoenix", age:28, phone:"(602) 555-9978", email:"tanner.turner@outlook.com", dateAdded:"Jan 28, 2026", daysNoUpdate:27, stage:"mtg1_sched", campaigns:[], notes:"Connected via Instagram. No response yet.", files:[], log: mkLog([{ type:"stage", text:"Stage changed: → Mtg1 Sched", time:"9:45 AM, 2/5/26", by:"System" }]) },
  { id:635, name:"Zachary Adams", recruiter:"Cole M.", source:"Referral", location:"Phoenix", age:20, phone:"(602) 555-1149", email:"zachary.adams@outlook.com", dateAdded:"Mar 13, 2026", daysNoUpdate:21, stage:"followup", campaigns:[], notes:"Met at a local event. Seemed interested.", files:[], log: mkLog([{ type:"stage", text:"Stage changed: → Followup", time:"8:30 AM, 2/6/26", by:"System" }]) },
  { id:636, name:"Mateo Martin", recruiter:"Tanner B.", source:"Shoulder Tapping", location:"Phoenix", age:22, phone:"(602) 555-8107", email:"mateo.martin@yahoo.com", dateAdded:"Feb 8, 2026", daysNoUpdate:1, stage:"mtg2_sched", campaigns:[], notes:"", files:[], log: mkLog([{ type:"stage", text:"Stage changed: → Mtg2 Sched", time:"8:45 AM, 1/25/26", by:"System" }]) },
  { id:637, name:"Brooklyn Christensen", recruiter:"Mason F.", source:"Referral", location:"Phoenix", age:19, phone:"(602) 555-5509", email:"brooklyn.christensen@icloud.com", dateAdded:"Feb 3, 2026", daysNoUpdate:3, stage:"mtg1_done", campaigns:[], notes:"", files:[], log: mkLog([{ type:"stage", text:"Stage changed: → Mtg1 Done", time:"8:00 AM, 2/9/26", by:"System" }]) },
  { id:638, name:"Ryan Park", recruiter:"Cole M.", source:"Other", location:"Phoenix", age:25, phone:"(602) 555-7290", email:"ryan.park@outlook.com", dateAdded:"Oct 5, 2026", daysNoUpdate:9, stage:"lost", campaigns:[], notes:"", files:[], log: mkLog([{ type:"stage", text:"Stage changed: → Lost", time:"8:45 AM, 1/13/26", by:"System" }]) },
  { id:639, name:"Megan Merrill", recruiter:"Mason F.", source:"Referral", location:"Phoenix", age:29, phone:"(602) 555-2047", email:"megan.merrill@icloud.com", dateAdded:"Apr 22, 2026", daysNoUpdate:3, stage:"active", campaigns:["Topgolf Invite List"], notes:"", files:[], log: mkLog([{ type:"stage", text:"Stage changed: → Active", time:"9:00 AM, 1/5/26", by:"System" }]) },
  { id:640, name:"Kendall Green", recruiter:"Mason F.", source:"Social Media", location:"Phoenix", age:20, phone:"(602) 555-2438", email:"kendall.green@outlook.com", dateAdded:"Sep 10, 2026", daysNoUpdate:3, stage:"lead", campaigns:[], notes:"Met at a local event. Seemed interested.", files:[], log: mkLog([{ type:"stage", text:"Stage changed: → Lead", time:"8:30 AM, 1/17/26", by:"System" }]) },
  { id:641, name:"Beau Webb", recruiter:"Mason F.", source:"Shoulder Tapping", location:"Phoenix", age:27, phone:"(602) 555-3291", email:"beau.webb@icloud.com", dateAdded:"Jun 20, 2026", daysNoUpdate:29, stage:"mtg1_sched", campaigns:[], notes:"", files:[], log: mkLog([{ type:"stage", text:"Stage changed: → Mtg1 Sched", time:"8:15 AM, 1/7/26", by:"System" }]) },
  { id:642, name:"Aaron Evans", recruiter:"Mason F.", source:"Shoulder Tapping", location:"Phoenix", age:24, phone:"(602) 555-3198", email:"aaron.evans@outlook.com", dateAdded:"Mar 24, 2026", daysNoUpdate:8, stage:"followup", campaigns:["Lost - Quarterly Follow-Up", "Spring Push"], notes:"", files:[], log: mkLog([{ type:"stage", text:"Stage changed: → Followup", time:"8:45 AM, 2/3/26", by:"System" }]) },
  { id:643, name:"Brett Holt", recruiter:"Mason F.", source:"Network", location:"Phoenix", age:23, phone:"(602) 555-3346", email:"brett.holt@icloud.com", dateAdded:"Dec 21, 2025", daysNoUpdate:20, stage:"lost", campaigns:[], notes:"", files:[], log: mkLog([{ type:"stage", text:"Stage changed: → Lost", time:"8:45 AM, 1/11/26", by:"System" }]) },
  { id:644, name:"Zoey Murphy", recruiter:"Tanner B.", source:"Social Media", location:"Phoenix", age:20, phone:"(602) 555-5055", email:"zoey.murphy@gmail.com", dateAdded:"Sep 14, 2026", daysNoUpdate:21, stage:"active", campaigns:[], notes:"Returned missionary. Coachable and motivated.", files:[], log: mkLog([{ type:"stage", text:"Stage changed: → Active", time:"9:15 AM, 1/9/26", by:"System" }]) },
  { id:645, name:"Ethan Jackson", recruiter:"Cole M.", source:"Other", location:"Phoenix", age:21, phone:"(602) 555-4640", email:"ethan.jackson@icloud.com", dateAdded:"Dec 10, 2026", daysNoUpdate:16, stage:"lead", campaigns:["Referral Wave", "IG Blitz Jan"], notes:"", files:[], log: mkLog([{ type:"stage", text:"Stage changed: → Lead", time:"9:00 AM, 1/6/26", by:"System" }]) },
  { id:646, name:"Ryder Dunn", recruiter:"Cole M.", source:"Referral", location:"Phoenix", age:27, phone:"(602) 555-3960", email:"ryder.dunn@icloud.com", dateAdded:"Oct 28, 2026", daysNoUpdate:17, stage:"lost", campaigns:[], notes:"Met at a local event. Seemed interested.", files:[], log: mkLog([{ type:"stage", text:"Stage changed: → Lost", time:"8:15 AM, 1/13/26", by:"System" }]) },
  { id:647, name:"Kaitlyn Warren", recruiter:"Mason F.", source:"Shoulder Tapping", location:"Phoenix", age:22, phone:"(602) 555-1866", email:"kaitlyn.warren@yahoo.com", dateAdded:"Oct 14, 2026", daysNoUpdate:21, stage:"mtg1_done", campaigns:["Q1 Orem", "Spring Push"], notes:"", files:[], log: mkLog([{ type:"stage", text:"Stage changed: → Mtg1 Done", time:"9:45 AM, 1/10/26", by:"System" }]) },
  { id:648, name:"Jack Gomez", recruiter:"Tanner B.", source:"Shoulder Tapping", location:"Phoenix", age:22, phone:"(602) 555-6123", email:"jack.gomez@icloud.com", dateAdded:"Feb 6, 2026", daysNoUpdate:30, stage:"lead", campaigns:["IG Blitz Jan", "Spring Push"], notes:"", files:[], log: mkLog([{ type:"stage", text:"Stage changed: → Lead", time:"8:45 AM, 1/16/26", by:"System" }]) },
  { id:649, name:"Mackenzie Wood", recruiter:"Tanner B.", source:"Shoulder Tapping", location:"Phoenix", age:25, phone:"(602) 555-7643", email:"mackenzie.wood@gmail.com", dateAdded:"Sep 24, 2026", daysNoUpdate:22, stage:"lead", campaigns:["IG Blitz Jan"], notes:"", files:[], log: mkLog([{ type:"stage", text:"Stage changed: → Lead", time:"8:15 AM, 1/3/26", by:"System" }]) },
  { id:650, name:"Sophia Bishop", recruiter:"Cole M.", source:"Other", location:"Phoenix", age:26, phone:"(602) 555-9416", email:"sophia.bishop@outlook.com", dateAdded:"Mar 12, 2026", daysNoUpdate:12, stage:"mtg2_done", campaigns:[], notes:"", files:[], log: mkLog([{ type:"stage", text:"Stage changed: → Mtg2 Done", time:"8:30 AM, 2/16/26", by:"System" }]) },
  { id:651, name:"Beau Mitchell", recruiter:"Mason F.", source:"Shoulder Tapping", location:"Phoenix", age:22, phone:"(602) 555-1036", email:"beau.mitchell@outlook.com", dateAdded:"May 21, 2026", daysNoUpdate:29, stage:"mtg2_sched", campaigns:[], notes:"", files:[], log: mkLog([{ type:"stage", text:"Stage changed: → Mtg2 Sched", time:"9:00 AM, 2/1/26", by:"System" }]) },
  { id:652, name:"Savannah Morris", recruiter:"Tanner B.", source:"Network", location:"Phoenix", age:25, phone:"(602) 555-6798", email:"savannah.morris@yahoo.com", dateAdded:"Jan 4, 2026", daysNoUpdate:11, stage:"lead", campaigns:[], notes:"Asked good questions about comp plan.", files:[], log: mkLog([{ type:"stage", text:"Stage changed: → Lead", time:"8:45 AM, 1/16/26", by:"System" }]) },
  { id:653, name:"Noah King", recruiter:"Cole M.", source:"Social Media", location:"Phoenix", age:24, phone:"(602) 555-4704", email:"noah.king@yahoo.com", dateAdded:"Mar 18, 2026", daysNoUpdate:13, stage:"mtg1_sched", campaigns:["Referral Wave", "Spring Push"], notes:"Returned missionary. Coachable and motivated.", files:[], log: mkLog([{ type:"stage", text:"Stage changed: → Mtg1 Sched", time:"9:00 AM, 2/28/26", by:"System" }]) },
  { id:654, name:"Derek Harris", recruiter:"Tanner B.", source:"Network", location:"Phoenix", age:24, phone:"(602) 555-5667", email:"derek.harris@outlook.com", dateAdded:"Jan 6, 2026", daysNoUpdate:28, stage:"mtg2_done", campaigns:[], notes:"", files:[], log: mkLog([{ type:"stage", text:"Stage changed: → Mtg2 Done", time:"9:00 AM, 2/16/26", by:"System" }]) },
  { id:655, name:"Shelby Price", recruiter:"Cole M.", source:"Shoulder Tapping", location:"Phoenix", age:21, phone:"(602) 555-6322", email:"shelby.price@outlook.com", dateAdded:"Feb 26, 2026", daysNoUpdate:3, stage:"mtg2_sched", campaigns:["IG Blitz Jan", "Topgolf Invite List"], notes:"", files:[], log: mkLog([{ type:"stage", text:"Stage changed: → Mtg2 Sched", time:"8:00 AM, 2/14/26", by:"System" }]) },
  { id:656, name:"Ethan Peterson", recruiter:"Cole M.", source:"Shoulder Tapping", location:"Phoenix", age:22, phone:"(602) 555-5742", email:"ethan.peterson@icloud.com", dateAdded:"Mar 24, 2026", daysNoUpdate:19, stage:"mtg2_done", campaigns:["Q1 Orem"], notes:"Has prior sales experience.", files:[], log: mkLog([{ type:"stage", text:"Stage changed: → Mtg2 Done", time:"9:15 AM, 2/23/26", by:"System" }]) },
  { id:657, name:"Isaac Ford", recruiter:"Mason F.", source:"Shoulder Tapping", location:"Phoenix", age:22, phone:"(602) 555-4091", email:"isaac.ford@outlook.com", dateAdded:"Mar 13, 2026", daysNoUpdate:3, stage:"lead", campaigns:[], notes:"Connected via Instagram. No response yet.", files:[], log: mkLog([{ type:"stage", text:"Stage changed: → Lead", time:"9:00 AM, 1/3/26", by:"System" }]) },
  { id:658, name:"Mateo Murphy", recruiter:"Cole M.", source:"Referral", location:"Phoenix", age:22, phone:"(602) 555-9601", email:"mateo.murphy@icloud.com", dateAdded:"Jul 16, 2026", daysNoUpdate:10, stage:"contacted", campaigns:[], notes:"", files:[], log: mkLog([{ type:"stage", text:"Stage changed: → Contacted", time:"9:00 AM, 2/12/26", by:"System" }]) },
  { id:659, name:"Reid Reed", recruiter:"Cole M.", source:"Referral", location:"Phoenix", age:19, phone:"(602) 555-5046", email:"reid.reed@icloud.com", dateAdded:"Jan 22, 2026", daysNoUpdate:0, stage:"lead", campaigns:["Lost - Quarterly Follow-Up", "IG Blitz Jan"], notes:"Connected via Instagram. No response yet.", files:[], log: mkLog([{ type:"stage", text:"Stage changed: → Lead", time:"9:45 AM, 2/11/26", by:"System" }]) },
  { id:660, name:"Knox Harris", recruiter:"Mason F.", source:"Shoulder Tapping", location:"Phoenix", age:24, phone:"(602) 555-1223", email:"knox.harris@gmail.com", dateAdded:"Dec 26, 2026", daysNoUpdate:11, stage:"lead", campaigns:[], notes:"", files:[], log: mkLog([{ type:"stage", text:"Stage changed: → Lead", time:"9:15 AM, 2/7/26", by:"System" }]) },
  { id:661, name:"Haley Bailey", recruiter:"Tanner B.", source:"Shoulder Tapping", location:"Phoenix", age:20, phone:"(602) 555-2742", email:"haley.bailey@gmail.com", dateAdded:"Oct 21, 2026", daysNoUpdate:1, stage:"followup", campaigns:["Topgolf Invite List", "Q1 Orem"], notes:"", files:[], log: mkLog([{ type:"stage", text:"Stage changed: → Followup", time:"9:30 AM, 2/25/26", by:"System" }]) },
  { id:662, name:"Cody Henderson", recruiter:"Tanner B.", source:"Network", location:"Phoenix", age:23, phone:"(602) 555-1717", email:"cody.henderson@outlook.com", dateAdded:"Sep 12, 2026", daysNoUpdate:28, stage:"active", campaigns:[], notes:"", files:[], log: mkLog([{ type:"stage", text:"Stage changed: → Active", time:"9:00 AM, 2/14/26", by:"System" }]) },
  { id:663, name:"Lauren Olsen", recruiter:"Mason F.", source:"Social Media", location:"Phoenix", age:23, phone:"(602) 555-3735", email:"lauren.olsen@gmail.com", dateAdded:"Oct 2, 2026", daysNoUpdate:1, stage:"lead", campaigns:[], notes:"", files:[], log: mkLog([{ type:"stage", text:"Stage changed: → Lead", time:"8:15 AM, 2/25/26", by:"System" }]) },
  { id:664, name:"Paige Bailey", recruiter:"Mason F.", source:"Social Media", location:"Phoenix", age:19, phone:"(602) 555-7567", email:"paige.bailey@icloud.com", dateAdded:"Oct 7, 2026", daysNoUpdate:5, stage:"lead", campaigns:[], notes:"", files:[], log: mkLog([{ type:"stage", text:"Stage changed: → Lead", time:"9:30 AM, 2/28/26", by:"System" }]) },
  { id:665, name:"Jordan Phillips", recruiter:"Tanner B.", source:"Network", location:"Phoenix", age:22, phone:"(602) 555-2951", email:"jordan.phillips@yahoo.com", dateAdded:"Jan 21, 2026", daysNoUpdate:9, stage:"active", campaigns:[], notes:"Connected via Instagram. No response yet.", files:[], log: mkLog([{ type:"stage", text:"Stage changed: → Active", time:"9:00 AM, 1/27/26", by:"System" }]) },
  { id:666, name:"Zachary Henderson", recruiter:"Mason F.", source:"Social Media", location:"Phoenix", age:24, phone:"(602) 555-1022", email:"zachary.henderson@gmail.com", dateAdded:"Feb 23, 2026", daysNoUpdate:10, stage:"followup", campaigns:[], notes:"", files:[], log: mkLog([{ type:"stage", text:"Stage changed: → Followup", time:"9:30 AM, 1/21/26", by:"System" }]) },
  { id:667, name:"Ethan Barker", recruiter:"Mason F.", source:"Other", location:"Phoenix", age:23, phone:"(602) 555-4592", email:"ethan.barker@yahoo.com", dateAdded:"Sep 22, 2026", daysNoUpdate:0, stage:"lead", campaigns:[], notes:"", files:[], log: mkLog([{ type:"stage", text:"Stage changed: → Lead", time:"9:15 AM, 2/8/26", by:"System" }]) },
  { id:668, name:"Holden Carter", recruiter:"Tanner B.", source:"Social Media", location:"Phoenix", age:24, phone:"(602) 555-7479", email:"holden.carter@outlook.com", dateAdded:"Aug 3, 2026", daysNoUpdate:4, stage:"mtg2_done", campaigns:["Q1 Orem"], notes:"", files:[], log: mkLog([{ type:"stage", text:"Stage changed: → Mtg2 Done", time:"8:45 AM, 1/21/26", by:"System" }]) },
  { id:669, name:"Tanner Williams", recruiter:"Tanner B.", source:"Referral", location:"Phoenix", age:28, phone:"(602) 555-3669", email:"tanner.williams@yahoo.com", dateAdded:"Feb 5, 2026", daysNoUpdate:6, stage:"lost", campaigns:[], notes:"", files:[], log: mkLog([{ type:"stage", text:"Stage changed: → Lost", time:"9:00 AM, 1/24/26", by:"System" }]) },
  { id:670, name:"Mason Butler", recruiter:"Cole M.", source:"Network", location:"Phoenix", age:29, phone:"(602) 555-7191", email:"mason.butler@gmail.com", dateAdded:"Jan 5, 2026", daysNoUpdate:29, stage:"lead", campaigns:[], notes:"Needs follow-up after initial contact.", files:[], log: mkLog([{ type:"stage", text:"Stage changed: → Lead", time:"8:00 AM, 1/18/26", by:"System" }]) },
  { id:671, name:"Huxley Spencer", recruiter:"Tanner B.", source:"Shoulder Tapping", location:"Phoenix", age:26, phone:"(602) 555-4314", email:"huxley.spencer@gmail.com", dateAdded:"Mar 10, 2026", daysNoUpdate:26, stage:"followup", campaigns:[], notes:"Asked good questions about comp plan.", files:[], log: mkLog([{ type:"stage", text:"Stage changed: → Followup", time:"9:00 AM, 1/27/26", by:"System" }]) },
  { id:672, name:"Benjamin White", recruiter:"Mason F.", source:"Referral", location:"Phoenix", age:21, phone:"(602) 555-2680", email:"benjamin.white@yahoo.com", dateAdded:"Apr 1, 2026", daysNoUpdate:0, stage:"mtg2_done", campaigns:[], notes:"College athlete. Very competitive.", files:[], log: mkLog([{ type:"stage", text:"Stage changed: → Mtg2 Done", time:"8:45 AM, 1/16/26", by:"System" }]) },
  { id:673, name:"Brandon Harris", recruiter:"Cole M.", source:"Social Media", location:"Phoenix", age:24, phone:"(602) 555-2666", email:"brandon.harris@outlook.com", dateAdded:"Jun 3, 2026", daysNoUpdate:3, stage:"followup", campaigns:[], notes:"Asked good questions about comp plan.", files:[], log: mkLog([{ type:"stage", text:"Stage changed: → Followup", time:"9:15 AM, 2/5/26", by:"System" }]) },
  { id:674, name:"Parker Reed", recruiter:"Cole M.", source:"Referral", location:"Phoenix", age:20, phone:"(602) 555-5441", email:"parker.reed@gmail.com", dateAdded:"Jan 28, 2026", daysNoUpdate:25, stage:"contacted", campaigns:[], notes:"Connected via Instagram. No response yet.", files:[], log: mkLog([{ type:"stage", text:"Stage changed: → Contacted", time:"9:45 AM, 2/27/26", by:"System" }]) },
  { id:675, name:"Michael Harris", recruiter:"Tanner B.", source:"Network", location:"Phoenix", age:21, phone:"(602) 555-5562", email:"michael.harris@icloud.com", dateAdded:"Jul 12, 2026", daysNoUpdate:24, stage:"lead", campaigns:[], notes:"", files:[], log: mkLog([{ type:"stage", text:"Stage changed: → Lead", time:"9:30 AM, 1/26/26", by:"System" }]) },
  { id:676, name:"Corey Bailey", recruiter:"Mason F.", source:"Shoulder Tapping", location:"Phoenix", age:27, phone:"(602) 555-9144", email:"corey.bailey@icloud.com", dateAdded:"Apr 13, 2026", daysNoUpdate:26, stage:"active", campaigns:[], notes:"", files:[], log: mkLog([{ type:"stage", text:"Stage changed: → Active", time:"8:00 AM, 1/12/26", by:"System" }]) },
  { id:677, name:"Liam Green", recruiter:"Mason F.", source:"Shoulder Tapping", location:"Phoenix", age:20, phone:"(602) 555-6937", email:"liam.green@gmail.com", dateAdded:"Jun 12, 2026", daysNoUpdate:1, stage:"lead", campaigns:[], notes:"Asked good questions about comp plan.", files:[], log: mkLog([{ type:"stage", text:"Stage changed: → Lead", time:"9:15 AM, 1/27/26", by:"System" }]) },
  { id:678, name:"Caleb Davis", recruiter:"Mason F.", source:"Referral", location:"Phoenix", age:19, phone:"(602) 555-2920", email:"caleb.davis@outlook.com", dateAdded:"Jul 12, 2026", daysNoUpdate:22, stage:"mtg2_sched", campaigns:[], notes:"", files:[], log: mkLog([{ type:"stage", text:"Stage changed: → Mtg2 Sched", time:"8:45 AM, 1/1/26", by:"System" }]) },
  { id:679, name:"Jeremiah Morgan", recruiter:"Tanner B.", source:"Network", location:"Phoenix", age:25, phone:"(602) 555-2294", email:"jeremiah.morgan@outlook.com", dateAdded:"Mar 16, 2026", daysNoUpdate:4, stage:"followup", campaigns:[], notes:"", files:[], log: mkLog([{ type:"stage", text:"Stage changed: → Followup", time:"9:45 AM, 2/24/26", by:"System" }]) },
  { id:680, name:"Huxley Gray", recruiter:"Tanner B.", source:"Network", location:"Phoenix", age:19, phone:"(602) 555-5698", email:"huxley.gray@gmail.com", dateAdded:"Mar 17, 2026", daysNoUpdate:19, stage:"lost", campaigns:["Referral Wave", "Spring Push"], notes:"", files:[], log: mkLog([{ type:"stage", text:"Stage changed: → Lost", time:"9:30 AM, 1/14/26", by:"System" }]) },
  { id:681, name:"Bryce Carter", recruiter:"Cole M.", source:"Other", location:"Phoenix", age:22, phone:"(602) 555-9544", email:"bryce.carter@gmail.com", dateAdded:"Oct 2, 2026", daysNoUpdate:12, stage:"lead", campaigns:[], notes:"", files:[], log: mkLog([{ type:"stage", text:"Stage changed: → Lead", time:"8:45 AM, 2/11/26", by:"System" }]) },
  { id:682, name:"Scarlett Barker", recruiter:"Tanner B.", source:"Referral", location:"Phoenix", age:25, phone:"(602) 555-3700", email:"scarlett.barker@icloud.com", dateAdded:"May 4, 2026", daysNoUpdate:6, stage:"lost", campaigns:["Topgolf Invite List", "Summer Trainings"], notes:"Asked good questions about comp plan.", files:[], log: mkLog([{ type:"stage", text:"Stage changed: → Lost", time:"8:00 AM, 1/20/26", by:"System" }]) },
  { id:683, name:"Ethan Dunn", recruiter:"Mason F.", source:"Network", location:"Phoenix", age:22, phone:"(602) 555-4075", email:"ethan.dunn@yahoo.com", dateAdded:"Feb 19, 2026", daysNoUpdate:8, stage:"lead", campaigns:[], notes:"", files:[], log: mkLog([{ type:"stage", text:"Stage changed: → Lead", time:"8:00 AM, 2/3/26", by:"System" }]) },
  { id:684, name:"Crew Johnson", recruiter:"Cole M.", source:"Shoulder Tapping", location:"Phoenix", age:25, phone:"(602) 555-5626", email:"crew.johnson@yahoo.com", dateAdded:"Jun 5, 2026", daysNoUpdate:23, stage:"mtg1_sched", campaigns:[], notes:"", files:[], log: mkLog([{ type:"stage", text:"Stage changed: → Mtg1 Sched", time:"8:15 AM, 1/19/26", by:"System" }]) },
  { id:685, name:"Amelia Kelly", recruiter:"Tanner B.", source:"Network", location:"Phoenix", age:20, phone:"(602) 555-5753", email:"amelia.kelly@gmail.com", dateAdded:"Nov 3, 2025", daysNoUpdate:28, stage:"start_date", campaigns:[], notes:"", files:[], log: mkLog([{ type:"stage", text:"Stage changed: → Start Date", time:"8:15 AM, 2/15/26", by:"System" }]) },
  { id:686, name:"Adrian Rogers", recruiter:"Mason F.", source:"Referral", location:"Phoenix", age:19, phone:"(602) 555-6903", email:"adrian.rogers@yahoo.com", dateAdded:"Dec 25, 2026", daysNoUpdate:28, stage:"mtg2_done", campaigns:["Summer Trainings"], notes:"", files:[], log: mkLog([{ type:"stage", text:"Stage changed: → Mtg2 Done", time:"9:00 AM, 1/5/26", by:"System" }]) },
  { id:687, name:"Crew Jenkins", recruiter:"Tanner B.", source:"Shoulder Tapping", location:"Phoenix", age:23, phone:"(602) 555-9174", email:"crew.jenkins@gmail.com", dateAdded:"Feb 9, 2026", daysNoUpdate:5, stage:"lead", campaigns:[], notes:"Friend of a current rep. Easy intro.", files:[], log: mkLog([{ type:"stage", text:"Stage changed: → Lead", time:"9:45 AM, 2/25/26", by:"System" }]) },
  { id:688, name:"Riley Shaw", recruiter:"Mason F.", source:"Shoulder Tapping", location:"Phoenix", age:23, phone:"(602) 555-3031", email:"riley.shaw@outlook.com", dateAdded:"Jul 28, 2026", daysNoUpdate:12, stage:"mtg1_done", campaigns:[], notes:"", files:[], log: mkLog([{ type:"stage", text:"Stage changed: → Mtg1 Done", time:"9:30 AM, 1/22/26", by:"System" }]) },
  { id:689, name:"Chloe Bennett", recruiter:"Mason F.", source:"Network", location:"Phoenix", age:19, phone:"(602) 555-5306", email:"chloe.bennett@icloud.com", dateAdded:"Apr 23, 2026", daysNoUpdate:23, stage:"lost", campaigns:["Lost - Quarterly Follow-Up"], notes:"", files:[], log: mkLog([{ type:"stage", text:"Stage changed: → Lost", time:"9:00 AM, 1/13/26", by:"System" }]) },
  { id:690, name:"Brooklyn Jordan", recruiter:"Cole M.", source:"Shoulder Tapping", location:"Phoenix", age:26, phone:"(602) 555-6716", email:"brooklyn.jordan@gmail.com", dateAdded:"Feb 6, 2026", daysNoUpdate:3, stage:"active", campaigns:[], notes:"", files:[], log: mkLog([{ type:"stage", text:"Stage changed: → Active", time:"9:15 AM, 2/11/26", by:"System" }]) },
  { id:691, name:"Daniel Stewart", recruiter:"Tanner B.", source:"Referral", location:"Phoenix", age:20, phone:"(602) 555-8967", email:"daniel.stewart@yahoo.com", dateAdded:"Aug 2, 2026", daysNoUpdate:8, stage:"bootcamp_in", campaigns:[], notes:"Has prior sales experience.", files:[], log: mkLog([{ type:"stage", text:"Stage changed: → Bootcamp In", time:"9:00 AM, 2/2/26", by:"System" }]) },
  { id:692, name:"Ava Park", recruiter:"Tanner B.", source:"Network", location:"Phoenix", age:29, phone:"(602) 555-8756", email:"ava.park@icloud.com", dateAdded:"May 9, 2026", daysNoUpdate:13, stage:"lead", campaigns:["Lost - Quarterly Follow-Up"], notes:"", files:[], log: mkLog([{ type:"stage", text:"Stage changed: → Lead", time:"9:45 AM, 2/17/26", by:"System" }]) },
  { id:693, name:"Patrick Jordan", recruiter:"Tanner B.", source:"Network", location:"Phoenix", age:24, phone:"(602) 555-4015", email:"patrick.jordan@yahoo.com", dateAdded:"May 6, 2026", daysNoUpdate:30, stage:"mtg2_done", campaigns:[], notes:"", files:[], log: mkLog([{ type:"stage", text:"Stage changed: → Mtg2 Done", time:"9:15 AM, 2/12/26", by:"System" }]) },
  { id:694, name:"Sierra Bailey", recruiter:"Tanner B.", source:"Referral", location:"Phoenix", age:28, phone:"(602) 555-4253", email:"sierra.bailey@gmail.com", dateAdded:"Jun 22, 2026", daysNoUpdate:4, stage:"followup", campaigns:["Summer Trainings", "Spring Push"], notes:"", files:[], log: mkLog([{ type:"stage", text:"Stage changed: → Followup", time:"8:45 AM, 2/17/26", by:"System" }]) },
  { id:695, name:"Liam Ramirez", recruiter:"Mason F.", source:"Other", location:"Phoenix", age:19, phone:"(602) 555-8361", email:"liam.ramirez@outlook.com", dateAdded:"Dec 7, 2026", daysNoUpdate:6, stage:"lead", campaigns:[], notes:"", files:[], log: mkLog([{ type:"stage", text:"Stage changed: → Lead", time:"9:15 AM, 2/7/26", by:"System" }]) },
  { id:696, name:"Chase Holt", recruiter:"Cole M.", source:"Network", location:"Phoenix", age:27, phone:"(602) 555-7066", email:"chase.holt@gmail.com", dateAdded:"Feb 23, 2026", daysNoUpdate:26, stage:"mtg1_sched", campaigns:[], notes:"", files:[], log: mkLog([{ type:"stage", text:"Stage changed: → Mtg1 Sched", time:"9:30 AM, 2/27/26", by:"System" }]) },
  { id:697, name:"Tiffany Ward", recruiter:"Tanner B.", source:"Shoulder Tapping", location:"Phoenix", age:21, phone:"(602) 555-2857", email:"tiffany.ward@yahoo.com", dateAdded:"Oct 6, 2026", daysNoUpdate:17, stage:"mtg1_done", campaigns:[], notes:"", files:[], log: mkLog([{ type:"stage", text:"Stage changed: → Mtg1 Done", time:"9:30 AM, 1/3/26", by:"System" }]) },
  { id:698, name:"Isaac Thomas", recruiter:"Tanner B.", source:"Shoulder Tapping", location:"Phoenix", age:27, phone:"(602) 555-7738", email:"isaac.thomas@gmail.com", dateAdded:"Nov 15, 2025", daysNoUpdate:3, stage:"followup", campaigns:[], notes:"", files:[], log: mkLog([{ type:"stage", text:"Stage changed: → Followup", time:"8:15 AM, 2/18/26", by:"System" }]) },
  { id:699, name:"Amelia Harris", recruiter:"Tanner B.", source:"Social Media", location:"Phoenix", age:25, phone:"(602) 555-8693", email:"amelia.harris@outlook.com", dateAdded:"Nov 23, 2026", daysNoUpdate:29, stage:"start_date", campaigns:["Q1 Orem", "Summer Trainings"], notes:"", files:[], log: mkLog([{ type:"stage", text:"Stage changed: → Start Date", time:"9:30 AM, 2/27/26", by:"System" }]) },
];

const RECRUITERS = ["All Recruiters","James D.","Sarah M.","Eli W.","Peter N.","Logan P.","Hunter C.","Tanner B.","Cole M.","Mason F."];
const SOURCES    = ["All Sources","Network","Social Media","Shoulder Tapping","Referral","Other"];
const LOCATIONS  = ["All Locations","Orem","Boise","Phoenix"];
const SORT_OPTS  = ["Default","Recruiter A-Z","Location A-Z","Days Stale ↑","Days Stale ↓"];

// ── DAY BADGE ─────────────────────────────────────────────────────────────────
function DayBadge({ days }) {
  const color = days < 3 ? C.green : days <= 10 ? C.yellow : C.red;
  return (
    <span style={{
      fontFamily:MONO, fontSize:10, fontWeight:600, color,
      background:color+"22", border:`1px solid ${color}50`,
      padding:"2px 7px", borderRadius:3, letterSpacing:"0.04em",
      minWidth:28, textAlign:"center", display:"inline-block",
    }}>{days}d</span>
  );
}

// ── LOG ENTRY ICON + COLOR ────────────────────────────────────────────────────
const LOG_META = {
  note:  { icon:"✎", color:"#7B9CF0", label:"Note"          },
  stage: { icon:"◈", color:C.gold,    label:"Stage Change"  },
  text:  { icon:"✉", color:C.teal,    label:"Text Sent"     },
  call:  { icon:"☎", color:C.green,   label:"Call Summary"  },
  file:  { icon:"⊕", color:C.purple,  label:"File Uploaded" },
};

// ── FILE TYPE ICON ────────────────────────────────────────────────────────────
function FileIcon({ type }) {
  const map = { pdf:"📄", mp3:"🎵", audio:"🎵", txt:"📝", doc:"📝", docx:"📝", jpg:"🖼", png:"🖼" };
  return <span>{map[type] ?? "📎"}</span>;
}

// ── BLANK CANDIDATE TEMPLATE ──────────────────────────────────────────────────
const BLANK_CANDIDATE = (defaultStage="lead") => ({
  id: Date.now(),
  name:"",
  recruiter: RECRUITERS_LIST[0].name,
  source:"Network",
  location:"Orem",
  age:"",
  phone:"",
  email:"",
  dateAdded: new Date().toLocaleDateString("en-US",{month:"short",day:"numeric",year:"numeric"}),
  daysNoUpdate: 0,
  stage: defaultStage,
  campaigns:[],
  notes:"",
  files:[],
  log:[],
});

// ── CANDIDATE MODAL ───────────────────────────────────────────────────────────
function CandidateModal({ candidate: initC, onClose, onUpdate, isNew }) {
  const [c, setC] = useState({ ...initC });
  const [logInput, setLogInput] = useState("");
  const [logType, setLogType] = useState("note");
  const [showCampPicker, setShowCampPicker] = useState(false);
  const logBottom = useRef(null);
  const [portrait, setPortrait] = useState(isPortrait);
  const [editing, setEditing]   = useState(!!isNew);
  const [draft, setDraft]       = useState(isNew
    ? { name:"", phone:"", email:"", age:"", recruiter: RECRUITERS_LIST[0]?.name??"", location:"Orem", source:"Network" }
    : {});

  useEffect(()=>{ logBottom.current?.scrollIntoView({ behavior:"smooth" }); }, [c.log]);
  useEffect(()=>{
    const h = () => setPortrait(window.innerWidth <= window.innerHeight);
    window.addEventListener("resize", h);
    window.addEventListener("orientationchange", ()=>setTimeout(h,100));
    return ()=>window.removeEventListener("resize", h);
  },[]);

  const stage = STAGES.find(s=>s.id===c.stage);

  const startEdit = () => {
    setDraft({ name:c.name, phone:c.phone, email:c.email, age:c.age, recruiter:c.recruiter, location:c.location, source:c.source });
    setEditing(true);
  };

  const saveEdit = () => {
    if (isNew) {
      const newC = { ...c, ...draft, id: Date.now() };
      onUpdate(newC);
      return;
    }
    const entry = { id:Date.now(), type:"note", text:`Profile updated: ${Object.entries(draft).filter(([k])=>draft[k]!==c[k]).map(([k,v])=>`${k} → ${v}`).join(", ")||"no changes"}`, time:new Date().toLocaleString("en-US",{hour:"numeric",minute:"2-digit",month:"numeric",day:"numeric",year:"2-digit"}), by:"Andrew M." };
    const updated = { ...c, ...draft, log: Object.entries(draft).some(([k])=>draft[k]!==c[k]) ? [entry,...c.log] : c.log };
    setC(updated);
    onUpdate(updated);
    setEditing(false);
  };

  const cancelEdit = () => { if (isNew) onClose(); else setEditing(false); };

  const addLog = () => {
    if (!logInput.trim()) return;
    const entry = { id: Date.now(), type:logType, text:logInput.trim(), time: new Date().toLocaleString("en-US",{ hour:"numeric", minute:"2-digit", month:"numeric", day:"numeric", year:"2-digit" }), by:"Andrew M." };
    setC(prev=>({ ...prev, log:[entry,...prev.log], daysNoUpdate:0 }));
    setLogInput("");
  };

  const changeStage = (stageId) => {
    const newStage = STAGES.find(s=>s.id===stageId);
    const entry = { id:Date.now(), type:"stage", text:`Stage changed: ${stage?.label} → ${newStage?.label}`, time:new Date().toLocaleString("en-US",{hour:"numeric",minute:"2-digit",month:"numeric",day:"numeric",year:"2-digit"}), by:"System" };
    const updated = { ...c, stage:stageId, log:[entry,...c.log] };
    setC(updated);
    if (!isNew) onUpdate(updated);
  };

  const toggleCampaign = (camp) => {
    const updated = { ...c, campaigns: c.campaigns.includes(camp) ? c.campaigns.filter(x=>x!==camp) : [...c.campaigns, camp] };
    setC(updated);
    if (!isNew) onUpdate(updated);
  };

  return (
    <div onClick={onClose} style={{ position:"fixed", top:0, right:0, bottom:0, left:0, background:"rgba(0,0,0,0.8)", zIndex:300, display:"flex", alignItems:"center", justifyContent:"center", padding:portrait?8:24 }}>
      <div onClick={e=>e.stopPropagation()} style={{ width:"min(680px,98vw)", maxHeight:portrait?"98vh":"90vh", background:C.surface, border:`1px solid ${C.borderL}`, borderRadius:12, display:"flex", flexDirection:"column", overflow:"hidden", boxShadow:`0 32px 80px rgba(0,0,0,0.85), 0 0 0 1px ${C.gold}18` }}>

        {/* ── FIXED HEADER ── */}
        <div style={{ padding:"14px 18px", borderBottom:`1px solid ${C.border}`, display:"flex", alignItems:"center", gap:10, background:C.surface2, flexShrink:0 }}>
          <div style={{ flex:1, minWidth:0 }}>
            <div style={{ fontFamily:COND, fontSize:isNew?16:20, fontWeight:700, color:isNew?C.muted:C.text, letterSpacing:"0.04em", lineHeight:1 }}>
              {isNew ? "NEW CANDIDATE" : (editing ? draft.name || c.name : c.name)}
            </div>
            {!isNew && <div style={{ fontFamily:MONO, fontSize:10, color:C.muted, marginTop:3 }}>Added {c.dateAdded} · {editing ? draft.location || c.location : c.location}</div>}
          </div>
          {/* Stage dropdown */}
          <div style={{ display:"flex", alignItems:"center", gap:6 }}>
            {!isNew && <span style={{ fontFamily:MONO, fontSize:8, color:C.muted, letterSpacing:"0.1em" }}>STAGE</span>}
            <select value={c.stage} onChange={e=>changeStage(e.target.value)} style={{ background:stage?.color+"22", border:`1px solid ${stage?.color}60`, borderRadius:6, padding:"4px 8px", color:stage?.color, fontFamily:COND, fontSize:12, fontWeight:700, letterSpacing:"0.06em", cursor:"pointer", outline:"none" }}>
              {STAGES.map(s=><option key={s.id} value={s.id} style={{ background:C.surface, color:C.text }}>{s.label}</option>)}
            </select>
          </div>
          {!isNew && <DayBadge days={c.daysNoUpdate}/>}
          <button onClick={onClose} style={{ background:"transparent", border:`1px solid ${C.border}`, borderRadius:6, width:44, height:44, color:C.muted, cursor:"pointer", fontSize:16, display:"flex", alignItems:"center", justifyContent:"center", flexShrink:0 }} aria-label="Close">×</button>
        </div>

        {/* ── SCROLLABLE BODY ── */}
        <div style={{ flex:1, overflowY:"auto", padding:"16px 18px", display:"flex", flexDirection:"column", gap:18 }}>

          {/* ── CONTACT INFO ── */}
          <div>
            <div style={{ display:"flex", alignItems:"center", justifyContent:"space-between", marginBottom:10 }}>
              <span style={{ fontFamily:MONO, fontSize:9, color:C.muted, letterSpacing:"0.12em" }}>CONTACT INFO</span>
              {!isNew && (!editing ? (
                <button onClick={startEdit} style={{ background:"transparent", border:`1px solid ${C.border}`, borderRadius:4, padding:"2px 8px", color:C.muted, fontFamily:COND, fontSize:10, fontWeight:700, letterSpacing:"0.08em", cursor:"pointer" }}>✎ EDIT</button>
              ) : (
                <div style={{ display:"flex", gap:6 }}>
                  <button onClick={cancelEdit} style={{ background:"transparent", border:`1px solid ${C.border}`, borderRadius:4, padding:"2px 8px", color:C.muted, fontFamily:COND, fontSize:10, fontWeight:700, cursor:"pointer" }}>CANCEL</button>
                  <button onClick={saveEdit} style={{ background:`linear-gradient(135deg,${C.goldL},${C.gold})`, border:"none", borderRadius:4, padding:"2px 10px", color:"#07080A", fontFamily:COND, fontSize:10, fontWeight:700, cursor:"pointer" }}>SAVE</button>
                </div>
              ))}
            </div>

            {editing ? (
              <div style={{ display:"grid", gridTemplateColumns:"1fr 1fr", gap:10 }}>
                {[
                  { label:"NAME",      key:"name",      type:"text",   full:true },
                  { label:"PHONE",     key:"phone",     type:"tel"    },
                  { label:"EMAIL",     key:"email",     type:"email",  full:true },
                  { label:"AGE",       key:"age",       type:"number" },
                  { label:"RECRUITER", key:"recruiter", type:"text"   },
                  { label:"LOCATION",  key:"location",  type:"text"   },
                ].map(field=>(
                  <div key={field.key} style={{ gridColumn: field.full ? "1/-1" : undefined }}>
                    <div style={{ fontFamily:MONO, fontSize:9, color:C.muted, letterSpacing:"0.1em", marginBottom:3 }}>{field.label}</div>
                    <input
                      type={field.type}
                      value={draft[field.key] ?? ""}
                      onChange={e=>setDraft(d=>({...d,[field.key]:field.type==="number"?parseInt(e.target.value)||"":e.target.value}))}
                      placeholder={field.label.toLowerCase()+"…"}
                      style={{ width:"100%", background:C.surface2, border:`1px solid ${C.borderL}`, borderRadius:5, padding:"7px 10px", color:C.text, fontFamily:MONO, fontSize:11, outline:"none" }}
                    />
                  </div>
                ))}
                <div style={{ gridColumn:"1/-1" }}>
                  <div style={{ fontFamily:MONO, fontSize:9, color:C.muted, letterSpacing:"0.1em", marginBottom:3 }}>SOURCE</div>
                  <select value={draft.source} onChange={e=>setDraft(d=>({...d,source:e.target.value}))} style={{ width:"100%", background:C.surface2, border:`1px solid ${C.borderL}`, borderRadius:5, padding:"7px 10px", color:C.gold, fontFamily:COND, fontSize:12, fontWeight:700, outline:"none", cursor:"pointer" }}>
                    {["Network","Social Media","Shoulder Tapping","Referral","Other"].map(s=><option key={s} value={s} style={{ background:C.surface, color:C.text }}>{s}</option>)}
                  </select>
                </div>
                {isNew && (
                  <div style={{ gridColumn:"1/-1", display:"flex", gap:8, marginTop:4 }}>
                    <button onClick={cancelEdit} style={{ flex:1, background:"transparent", border:`1px solid ${C.border}`, borderRadius:6, height:36, color:C.muted, fontFamily:COND, fontSize:12, fontWeight:700, cursor:"pointer" }}>CANCEL</button>
                    <button onClick={saveEdit} style={{ flex:2, background:`linear-gradient(135deg,${C.goldL},${C.gold})`, border:"none", borderRadius:6, height:36, color:"#07080A", fontFamily:COND, fontSize:12, fontWeight:700, cursor:"pointer", letterSpacing:"0.06em" }}>✓ ADD TO PIPELINE</button>
                  </div>
                )}
              </div>
            ) : (
              <div style={{ display:"grid", gridTemplateColumns:"1fr 1fr", gap:0, background:C.surface2, border:`1px solid ${C.border}`, borderRadius:8, overflow:"hidden" }}>
                {[
                  { label:"PHONE",    value:c.phone,     color:C.teal   },
                  { label:"EMAIL",    value:c.email,     color:C.teal   },
                  { label:"AGE",      value:c.age,       color:C.text   },
                  { label:"RECRUITER",value:c.recruiter, color:C.text   },
                  { label:"LOCATION", value:c.location,  color:C.text   },
                  { label:"SOURCE",   value:c.source,    color:C.gold   },
                ].map((row,i)=>(
                  <div key={row.label} style={{ display:"flex", justifyContent:"space-between", alignItems:"center", padding:"8px 12px", borderBottom:`1px solid ${C.border}`, borderRight: i%2===0 ? `1px solid ${C.border}` : "none" }}>
                    <span style={{ fontFamily:MONO, fontSize:9, color:C.muted, letterSpacing:"0.1em" }}>{row.label}</span>
                    <span style={{ fontFamily:row.label==="EMAIL"||row.label==="PHONE"?MONO:COND, fontSize:row.label==="EMAIL"||row.label==="PHONE"?10:13, fontWeight:600, color:row.color }}>{row.value}</span>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* ── CAMPAIGNS ── */}
          {!isNew && (
            <div>
              <div style={{ display:"flex", alignItems:"center", justifyContent:"space-between", marginBottom:8 }}>
                <span style={{ fontFamily:MONO, fontSize:9, color:C.muted, letterSpacing:"0.12em" }}>CAMPAIGNS</span>
                <button onClick={()=>setShowCampPicker(v=>!v)} style={{ background:showCampPicker?C.gold+"18":"transparent", border:`1px solid ${showCampPicker?C.gold+"50":C.border}`, borderRadius:4, padding:"2px 8px", color:showCampPicker?C.gold:C.muted, fontFamily:COND, fontSize:10, fontWeight:700, letterSpacing:"0.08em", cursor:"pointer" }}>+ ADD</button>
              </div>
              {showCampPicker && (
                <div style={{ background:C.surface2, border:`1px solid ${C.border}`, borderRadius:6, padding:8, marginBottom:8, display:"flex", flexDirection:"column", gap:4 }}>
                  {SAMPLE_CAMPAIGNS.map(camp=>(
                    <div key={camp} onClick={()=>toggleCampaign(camp)} style={{ display:"flex", alignItems:"center", gap:8, padding:"5px 8px", borderRadius:4, cursor:"pointer", background:c.campaigns.includes(camp)?C.gold+"15":"transparent" }}>
                      <div style={{ width:12, height:12, borderRadius:3, border:`1.5px solid ${c.campaigns.includes(camp)?C.gold:C.borderL}`, background:c.campaigns.includes(camp)?C.gold:"transparent", flexShrink:0 }}/>
                      <span style={{ fontFamily:COND, fontSize:12, fontWeight:600, color:c.campaigns.includes(camp)?C.gold:C.muted }}>{camp}</span>
                    </div>
                  ))}
                </div>
              )}
              <div style={{ display:"flex", flexWrap:"wrap", gap:6 }}>
                {c.campaigns.length===0 && <span style={{ fontFamily:MONO, fontSize:10, color:C.dim, fontStyle:"italic" }}>No campaigns</span>}
                {c.campaigns.map(camp=>(
                  <span key={camp} style={{ fontFamily:COND, fontSize:11, fontWeight:600, color:C.gold, background:C.gold+"15", border:`1px solid ${C.gold}35`, padding:"3px 10px", borderRadius:20, display:"flex", alignItems:"center", gap:6 }}>
                    {camp}<span onClick={()=>toggleCampaign(camp)} style={{ color:C.goldD, cursor:"pointer", fontSize:12 }}>×</span>
                  </span>
                ))}
              </div>
            </div>
          )}

          {/* ── ACTIVITY LOG (inline, scrollable) ── */}
          {!isNew && (
            <div>
              <div style={{ display:"flex", alignItems:"center", justifyContent:"space-between", marginBottom:8 }}>
                <span style={{ fontFamily:MONO, fontSize:9, color:C.muted, letterSpacing:"0.12em" }}>ACTIVITY LOG</span>
                <span style={{ fontFamily:MONO, fontSize:9, color:C.dim }}>{c.log.length} entries</span>
              </div>
              {/* Scrollable log area */}
              <div style={{ background:C.surface2, border:`1px solid ${C.border}`, borderRadius:8, maxHeight:280, minHeight:80, overflowY:"auto", padding:"10px 12px", display:"flex", flexDirection:"column", gap:8 }}>
                {c.log.length===0 && <div style={{ fontFamily:MONO, fontSize:10, color:C.dim, fontStyle:"italic", textAlign:"center", padding:"12px 0" }}>No activity yet</div>}
                {c.log.map(entry=>{
                  const meta = LOG_META[entry.type] ?? LOG_META.note;
                  return (
                    <div key={entry.id} style={{ display:"flex", gap:8 }}>
                      <div style={{ display:"flex", flexDirection:"column", alignItems:"center", flexShrink:0 }}>
                        <div style={{ width:22, height:22, borderRadius:"50%", background:meta.color+"20", border:`1px solid ${meta.color}40`, display:"flex", alignItems:"center", justifyContent:"center", fontSize:11, color:meta.color }}>{meta.icon}</div>
                        <div style={{ width:1, flex:1, background:C.border, minHeight:6 }}/>
                      </div>
                      <div style={{ flex:1, paddingBottom:2 }}>
                        <div style={{ display:"flex", alignItems:"center", gap:6, marginBottom:3 }}>
                          <span style={{ fontFamily:COND, fontSize:9, fontWeight:700, color:meta.color, letterSpacing:"0.08em" }}>{meta.label.toUpperCase()}</span>
                          <span style={{ fontFamily:MONO, fontSize:8, color:C.muted }}>by {entry.by}</span>
                          <span style={{ fontFamily:MONO, fontSize:8, color:C.dim, marginLeft:"auto" }}>{entry.time}</span>
                        </div>
                        <div style={{ background:C.surface, border:`1px solid ${C.border}`, borderRadius:5, padding:"6px 10px" }}>
                          <div style={{ fontFamily:MONO, fontSize:10, color:entry.type==="stage"?C.muted:C.text, lineHeight:1.5, fontStyle:entry.type==="stage"?"italic":"normal" }}>{entry.text}</div>
                          {entry.fileName && (
                            <div style={{ display:"flex", alignItems:"center", gap:5, marginTop:5, padding:"4px 6px", background:C.surface2, border:`1px solid ${C.border}`, borderRadius:3 }}>
                              <FileIcon type={entry.fileType}/><span style={{ fontFamily:MONO, fontSize:9, color:C.teal }}>{entry.fileName}</span>
                            </div>
                          )}
                        </div>
                      </div>
                    </div>
                  );
                })}
                <div ref={logBottom}/>
              </div>
            </div>
          )}

          {/* ── NOTES ── */}
          <div>
            <div style={{ fontFamily:MONO, fontSize:9, color:C.muted, letterSpacing:"0.12em", marginBottom:8 }}>NOTES</div>
            <textarea value={c.notes} onChange={e=>setC(prev=>({...prev,notes:e.target.value}))} placeholder="Add notes…" style={{ width:"100%", minHeight:80, background:C.surface2, border:`1px solid ${C.border}`, borderRadius:6, padding:"8px 10px", color:C.text, fontFamily:MONO, fontSize:11, resize:"vertical", outline:"none", lineHeight:1.5 }}/>
          </div>

          {/* ── FILES ── */}
          {!isNew && (
            <div>
              <div style={{ fontFamily:MONO, fontSize:9, color:C.muted, letterSpacing:"0.12em", marginBottom:8 }}>FILES & ATTACHMENTS</div>
              {c.files.length===0 && <div style={{ fontFamily:MONO, fontSize:10, color:C.dim, fontStyle:"italic", marginBottom:8 }}>No files attached</div>}
              {c.files.map((f,i)=>(
                <div key={i} style={{ display:"flex", alignItems:"center", gap:8, padding:"7px 10px", background:C.surface2, border:`1px solid ${C.border}`, borderRadius:5, marginBottom:5 }}>
                  <FileIcon type={f.type}/>
                  <div style={{ flex:1, overflow:"hidden" }}>
                    <div style={{ fontFamily:MONO, fontSize:10, color:C.text, whiteSpace:"nowrap", overflow:"hidden", textOverflow:"ellipsis" }}>{f.name}</div>
                    <div style={{ fontFamily:MONO, fontSize:9, color:C.muted }}>{f.size}</div>
                  </div>
                  <span style={{ fontFamily:MONO, fontSize:9, color:C.teal, cursor:"pointer" }}>↓</span>
                </div>
              ))}
              <div style={{ border:`1px dashed ${C.borderL}`, borderRadius:5, padding:"8px 12px", display:"flex", alignItems:"center", justifyContent:"center", gap:8, cursor:"pointer", color:C.muted }}>
                <span style={{ fontSize:14 }}>↑</span>
                <span style={{ fontFamily:COND, fontSize:11, fontWeight:700, letterSpacing:"0.08em" }}>UPLOAD FILE</span>
              </div>
            </div>
          )}
        </div>

        {/* ── FIXED FOOTER — LOG INPUT (existing candidates only) ── */}
        {!isNew && (
          <div style={{ padding:"12px 16px", borderTop:`1px solid ${C.border}`, background:C.surface2, flexShrink:0 }}>
            <div style={{ display:"flex", gap:4, marginBottom:8, flexWrap:"wrap" }}>
              {Object.entries(LOG_META).map(([key,meta])=>(
                <button key={key} onClick={()=>setLogType(key)} style={{ display:"flex", alignItems:"center", gap:3, padding:"3px 8px", borderRadius:4, cursor:"pointer", border:`1px solid ${logType===key?meta.color+"60":C.border}`, background:logType===key?meta.color+"15":"transparent", color:logType===key?meta.color:C.muted, fontFamily:COND, fontSize:10, fontWeight:700, letterSpacing:"0.06em" }}>
                  <span>{meta.icon}</span> {meta.label.toUpperCase()}
                </button>
              ))}
            </div>
            <div style={{ display:"flex", gap:8, alignItems:"flex-end" }}>
              <textarea value={logInput} onChange={e=>setLogInput(e.target.value)} onKeyDown={e=>{ if(e.key==="Enter"&&!e.shiftKey){ e.preventDefault(); addLog(); }}} placeholder={`Add a ${LOG_META[logType]?.label.toLowerCase()}…`} style={{ flex:1, background:C.surface, border:`1px solid ${C.border}`, borderRadius:6, padding:"8px 12px", color:C.text, fontFamily:MONO, fontSize:11, resize:"none", outline:"none", minHeight:38, maxHeight:80, lineHeight:1.5 }}/>
              <button onClick={addLog} style={{ background:`linear-gradient(135deg,${C.goldL},${C.gold})`, border:"none", borderRadius:6, width:44, height:44, color:"#07080A", cursor:"pointer", fontSize:16, fontWeight:700, flexShrink:0, display:"flex", alignItems:"center", justifyContent:"center" }} aria-label="Send log entry">↑</button>
              <button title="Attach file" aria-label="Attach file" style={{ background:"transparent", border:`1px solid ${C.border}`, borderRadius:6, width:44, height:44, color:C.muted, cursor:"pointer", fontSize:14, flexShrink:0, display:"flex", alignItems:"center", justifyContent:"center" }}>📎</button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

// ── CANDIDATE CARD ────────────────────────────────────────────────────────────
// shared drag state — synchronous within a drag gesture
let _dragId = null;
let _insertBeforeId = null; // null = append to end

function CandidateCard({ c, onClick, onDragStart }) {
  const [h, setH] = useState(false);
  const [dragging, setDragging] = useState(false);
  return (
    <div
      draggable
      onDragStart={e=>{ _dragId = c.id; setDragging(true); e.dataTransfer.effectAllowed='move'; onDragStart&&onDragStart(c.id); }}
      onDragEnd={()=>{ _dragId = null; setDragging(false); }}
      onMouseEnter={()=>setH(true)}
      onMouseLeave={()=>setH(false)}
      onClick={onClick}
      style={{
        background: dragging ? C.surface3 : h ? C.surface3 : C.surface2,
        border:`1px solid ${dragging ? C.gold+'60' : h ? C.borderL : C.border}`,
        borderRadius:5, padding:"7px 10px 7px 12px", cursor:"grab",
        marginBottom:5, position:"relative", transition:"all 0.13s",
        opacity: dragging ? 0.4 : 1,
      }}
    >
      <div style={{ position:"absolute", left:0, top:0, bottom:0, width:2, borderRadius:"5px 0 0 5px", background:h&&!dragging?C.gold:"transparent", transition:"all 0.13s" }}/>
      <div style={{ display:"flex", justifyContent:"space-between", alignItems:"center", marginBottom:3 }}>
        <span style={{ fontFamily:COND, fontSize:13, fontWeight:700, color:C.text, letterSpacing:"0.04em", whiteSpace:"nowrap", overflow:"hidden", textOverflow:"ellipsis", marginRight:6 }}>
          {c.name} <span style={{ color:C.dim, fontWeight:400 }}>—</span> <span style={{ color:C.muted, fontWeight:500 }}>{c.recruiter}</span>
        </span>
        <DayBadge days={c.daysNoUpdate}/>
      </div>
      <div style={{ fontFamily:MONO, fontSize:10, color:C.muted, whiteSpace:"nowrap", overflow:"hidden", textOverflow:"ellipsis" }}>
        <span>{c.location}</span>
        <span style={{ color:C.dim, margin:"0 5px" }}>—</span>
        <span style={{ color:C.teal+"CC" }}>{c.source}</span>
      </div>
    </div>
  );
}

// ── KANBAN COLUMN ─────────────────────────────────────────────────────────────
const DropLine = () => (
  <div style={{ height:3, borderRadius:2, background:C.gold, margin:'2px 0', boxShadow:`0 0 8px ${C.gold}80`, flexShrink:0 }}/>
);

function KanbanColumn({ stage, cards, totalAll, sortOpt, onCardClick, pipelineTotal, onAddClick, onDropCard }) {
  const [collapsed, setCollapsed]       = useState(false);
  const [indicator, setIndicator]       = useState(null); // 'before-ID' | 'after-ID' | 'end' | null

  const inPipeline = PIPELINE_STAGES.includes(stage.id);
  const pct = inPipeline && pipelineTotal > 0 ? Math.round((cards.length / pipelineTotal) * 100) : null;

  const sorted = [...cards].sort((a,b)=>{
    if (sortOpt==="Recruiter A-Z")  return a.recruiter.localeCompare(b.recruiter);
    if (sortOpt==="Location A-Z")   return a.location.localeCompare(b.location);
    if (sortOpt==="Days Stale ↑")   return a.daysNoUpdate - b.daysNoUpdate;
    if (sortOpt==="Days Stale ↓")   return b.daysNoUpdate - a.daysNoUpdate;
    return 0;
  });

  const handleCardDragOver = (e, card, idx) => {
    e.preventDefault(); // no stopPropagation — let it bubble
    e.dataTransfer.dropEffect = 'move';
    const rect = e.currentTarget.getBoundingClientRect();
    const isTop = e.clientY < rect.top + rect.height / 2;
    const nextCard = sorted[idx + 1];
    if (isTop) {
      _insertBeforeId = card.id;
      setIndicator(`before-${card.id}`);
    } else {
      _insertBeforeId = nextCard ? nextCard.id : null;
      setIndicator(nextCard ? `before-${nextCard.id}` : 'end');
    }
  };

  const handleDrop = (e) => {
    e.preventDefault();
    e.stopPropagation(); // prevent double-fire from bubble
    const id = _dragId;
    const insertBefore = _insertBeforeId;
    _dragId = null;       // guard against second call
    _insertBeforeId = null;
    setIndicator(null);
    if (id != null) onDropCard && onDropCard(id, stage.id, insertBefore);
  };

  const isDraggingOver = indicator !== null;

  return (
    <div
      onDragOver={e=>{ e.preventDefault(); e.dataTransfer.dropEffect='move'; if(sorted.length===0){ _insertBeforeId=null; setIndicator('end'); } }}
      onDragLeave={e=>{ if(!e.currentTarget.contains(e.relatedTarget)) setIndicator(null); }}
      onDrop={handleDrop}
      style={{ minWidth:210, maxWidth:210, display:"flex", flexDirection:"column", borderRadius:8, transition:"background 0.15s",
        background: isDraggingOver ? stage.color+'0A' : 'transparent' }}>

      {/* Header */}
      <div style={{ background:C.surface2, border:`1px solid ${isDraggingOver ? stage.color+'60' : C.border}`, borderRadius:6, padding:"7px 10px", marginBottom:8, display:"flex", alignItems:"center", gap:7, transition:"border-color 0.15s" }}>
        <div style={{ width:6, height:6, borderRadius:"50%", background:stage.color, flexShrink:0 }}/>
        <span style={{ fontFamily:COND, fontSize:12, fontWeight:700, color:C.text, letterSpacing:"0.06em", flex:1, whiteSpace:"nowrap", overflow:"hidden", textOverflow:"ellipsis" }}>{stage.label}</span>
        <span style={{ fontFamily:MONO, fontSize:12, fontWeight:600, color:stage.color, lineHeight:1 }}>{cards.length}</span>
        {pct !== null && <span style={{ fontFamily:MONO, fontSize:10, color:C.muted, background:stage.color+"18", border:`1px solid ${stage.color}28`, padding:"1px 6px", borderRadius:8, flexShrink:0 }}>{pct}%</span>}
        <button onClick={()=>setCollapsed(v=>!v)} style={{ background:"transparent", border:`1px solid ${C.border}`, borderRadius:3, width:18, height:18, display:"flex", alignItems:"center", justifyContent:"center", cursor:"pointer", padding:0, flexShrink:0, color:C.muted, fontSize:10, lineHeight:1 }} aria-label={collapsed ? "Expand" : "Collapse"}>{collapsed?"▼":"▲"}</button>
      </div>

      {/* Cards */}
      {!collapsed && (
        <div style={{ flex:1, display:"flex", flexDirection:"column" }}>
          {sorted.map((c, idx) => (
            <div key={c.id} onDragOver={e=>handleCardDragOver(e,c,idx)} onDrop={handleDrop}>
              {indicator===`before-${c.id}` && _dragId!==c.id && <DropLine/>}
              <CandidateCard c={c} onClick={()=>onCardClick(c)} onDragStart={()=>{}}/>
            </div>
          ))}
          {(indicator==='end' || (indicator===null && sorted.length===0)) && isDraggingOver && <DropLine/>}
          <div onClick={()=>onAddClick&&onAddClick(stage.id)} style={{ border:`1px dashed ${C.dim}`, borderRadius:5, padding:"6px 10px", textAlign:"center", color:C.dim, fontSize:11, fontFamily:COND, letterSpacing:"0.06em", cursor:"pointer", marginTop:2 }}
            onMouseEnter={e=>{e.currentTarget.style.borderColor=C.gold+"80";e.currentTarget.style.color=C.gold;}}
            onMouseLeave={e=>{e.currentTarget.style.borderColor=C.dim;e.currentTarget.style.color=C.dim;}}>+ ADD</div>
        </div>
      )}
    </div>
  );
}

// ── LIST VIEW ─────────────────────────────────────────────────────────────────
const SOURCE_SHORT = { "Network":"Net", "Social Media":"Social", "Shoulder Tapping":"S.Tap", "Referral":"Ref", "Other":"Other" };

// Parse "Jan 14, 2026" → timestamp for sorting
const MONTH_IDX = {Jan:0,Feb:1,Mar:2,Apr:3,May:4,Jun:5,Jul:6,Aug:7,Sep:8,Oct:9,Nov:10,Dec:11};
const parseDateStr = (s) => {
  if (!s) return 0;
  const m = s.match(/^(\w{3})\s+(\d{1,2}),?\s+(\d{4})$/);
  if (m) return new Date(+m[3], MONTH_IDX[m[1]]??0, +m[2]).getTime();
  const t = new Date(s).getTime();
  return isNaN(t) ? 0 : t;
};

// Col definitions: flex = fraction of remaining space (landscape), w = fixed px (portrait scroll)
const LIST_COLS = [
  { key:"name",          label:"NAME",       flex:2.2, w:150, align:"left"   },
  { key:"recruiter",     label:"REP",        flex:1.2, w:100, align:"left"   },
  { key:"stage",         label:"STAGE",      flex:1.6, w:120, align:"left"   },
  { key:"location",      label:"OFFICE",     flex:0.9, w:76,  align:"left"   },
  { key:"source",        label:"SOURCE",     flex:1.1, w:90,  align:"left"   },
  { key:"age",           label:"AGE",        flex:0.5, w:50,  align:"center" },
  { key:"daysNoUpdate",  label:"STALE",      flex:0.7, w:66,  align:"center" },
  { key:"dateAdded",     label:"ADDED",      flex:1.1, w:90,  align:"left"   },
  { key:"campaigns",     label:"CAMPAIGNS",  flex:1.5, w:130, align:"left"   },
];

function ListView({ data, onRowClick, isLandscape }) {
  const [sk, setSk] = useState("daysNoUpdate");
  const [sd, setSd] = useState(-1);
  const [search, setSearch] = useState("");
  const [pageSize] = useState(100);
  const [page, setPage] = useState(0);

  const filtered = search.trim()
    ? data.filter(c =>
        c.name.toLowerCase().includes(search.toLowerCase()) ||
        c.recruiter.toLowerCase().includes(search.toLowerCase()) ||
        c.location.toLowerCase().includes(search.toLowerCase()) ||
        c.source.toLowerCase().includes(search.toLowerCase())
      )
    : data;

  const sorted = [...filtered].sort((a,b)=>{
    if (sk==="dateAdded") return (parseDateStr(a.dateAdded) - parseDateStr(b.dateAdded)) * sd;
    if (sk==="campaigns") return ((a.campaigns?.length??0) - (b.campaigns?.length??0)) * sd;
    const av = a[sk]??"", bv = b[sk]??"";
    if (typeof av==="number") return (av-bv)*sd;
    return av<bv?-sd:av>bv?sd:0;
  });

  const totalPages = Math.ceil(sorted.length / pageSize);
  const pageData = sorted.slice(page * pageSize, (page+1) * pageSize);
  const tog = k => { if(sk===k){ setSd(d=>-d); } else { setSk(k); setSd(k==="dateAdded"?-1:1); } setPage(0); };

  // In landscape: flex-based, fills screen. In portrait: fixed-width scrollable.
  const landscape = isLandscape !== false; // default to true if not passed
  const totalFlex = LIST_COLS.reduce((s,c)=>s+c.flex, 0);

  const colStyle = (col) => landscape
    ? { flex: col.flex / totalFlex, minWidth: col.w * 0.7, maxWidth:"none" }
    : { width: col.w, minWidth: col.w, flexShrink: 0 };

  return (
    <div style={{ display:"flex", flexDirection:"column", height:"100%", overflow:"hidden" }}>

      {/* ── TOOLBAR ── */}
      <div style={{ padding:"8px 14px", borderBottom:`1px solid ${C.border}`, background:C.surface2, display:"flex", alignItems:"center", gap:10, flexShrink:0 }}>
        {/* Search */}
        <div style={{ position:"relative", flex:1, maxWidth:280 }}>
          <span style={{ position:"absolute", left:9, top:"50%", transform:"translateY(-50%)", color:C.muted, fontSize:12, pointerEvents:"none" }}>⌕</span>
          <input
            value={search}
            onChange={e=>{ setSearch(e.target.value); setPage(0); }}
            placeholder="Search name, rep, office…"
            style={{ width:"100%", background:C.surface, border:`1px solid ${C.border}`, borderRadius:5, padding:"5px 10px 5px 26px", color:C.text, fontFamily:MONO, fontSize:10, outline:"none" }}
          />
          {search && <span onClick={()=>setSearch("")} style={{ position:"absolute", right:8, top:"50%", transform:"translateY(-50%)", color:C.muted, cursor:"pointer", fontSize:13 }}>×</span>}
        </div>

        {/* Stats */}
        <div style={{ display:"flex", gap:14, alignItems:"center" }}>
          <span style={{ fontFamily:MONO, fontSize:9, color:C.muted }}>
            <span style={{ color:C.text, fontWeight:700 }}>{sorted.length}</span> {search ? "results" : "total"}
          </span>
          {totalPages > 1 && (
            <div style={{ display:"flex", alignItems:"center", gap:6 }}>
              <button onClick={()=>setPage(p=>Math.max(0,p-1))} disabled={page===0} style={{ background:"transparent", border:`1px solid ${C.border}`, borderRadius:3, width:32, height:32, minWidth:32, minHeight:32, color:page===0?C.dim:C.muted, cursor:page===0?"not-allowed":"pointer", fontSize:11 }} aria-label="Previous page">‹</button>
              <span style={{ fontFamily:MONO, fontSize:9, color:C.muted }}>{page+1}/{totalPages}</span>
              <button onClick={()=>setPage(p=>Math.min(totalPages-1,p+1))} disabled={page===totalPages-1} style={{ background:"transparent", border:`1px solid ${C.border}`, borderRadius:3, width:32, height:32, minWidth:32, minHeight:32, color:page===totalPages-1?C.dim:C.muted, cursor:page===totalPages-1?"not-allowed":"pointer", fontSize:11 }} aria-label="Next page">›</button>
            </div>
          )}
        </div>

        {/* Stage breakdown pills — landscape only */}
        {landscape && (
          <div style={{ display:"flex", gap:4, marginLeft:"auto", flexWrap:"nowrap", overflow:"hidden" }}>
            {["lead","contacted","mtg1_sched","active","lost"].map(sid=>{
              const st = STAGES.find(s=>s.id===sid);
              const cnt = filtered.filter(c=>c.stage===sid).length;
              return (
                <span key={sid} style={{ fontFamily:MONO, fontSize:8, color:st?.color, background:st?.color+"18", border:`1px solid ${st?.color}30`, padding:"2px 7px", borderRadius:3, whiteSpace:"nowrap", letterSpacing:"0.04em" }}>
                  {st?.short} <strong>{cnt}</strong>
                </span>
              );
            })}
          </div>
        )}
      </div>

      {/* ── TABLE ── */}
      <div style={{ flex:1, overflow: landscape ? "auto" : "auto", overflowX: landscape ? "hidden" : "auto" }}>
        <div style={{ minWidth: landscape ? "unset" : LIST_COLS.reduce((s,c)=>s+c.w,0) }}>

          {/* Header */}
          <div style={{ display:"flex", background:C.surface2, borderBottom:`2px solid ${C.borderL}`, position:"sticky", top:0, zIndex:10 }}>
            {LIST_COLS.map((col,ci)=>(
              <div
                key={col.key}
                onClick={()=>tog(col.key)}
                style={{
                  ...colStyle(col),
                  padding:"8px 10px",
                  cursor:"pointer",
                  fontFamily:MONO, fontSize:8, fontWeight:700,
                  color: sk===col.key ? C.gold : C.muted,
                  letterSpacing:"0.1em",
                  display:"flex", alignItems:"center",
                  justifyContent: col.align==="center" ? "center" : "flex-start",
                  gap:3,
                  borderRight: ci < LIST_COLS.length-1 ? `1px solid ${C.border}` : "none",
                  userSelect:"none",
                  background: sk===col.key ? C.gold+"08" : "transparent",
                  transition:"background 0.15s",
                }}
              >
                {col.label}
                {sk===col.key && <span style={{ fontSize:7, color:C.gold }}>{sd===1?"↑":"↓"}</span>}
              </div>
            ))}
          </div>

          {/* Rows */}
          {pageData.map((c,i)=>{
            const s = STAGES.find(x=>x.id===c.stage);
            const stale = c.daysNoUpdate;
            const staleColor = stale < 3 ? C.green : stale <= 10 ? C.yellow : C.red;
            return (
              <div
                key={c.id}
                onClick={()=>onRowClick(c)}
                style={{ display:"flex", alignItems:"stretch", background:i%2===0?C.surface:C.surface2, borderBottom:`1px solid ${C.border}`, cursor:"pointer", transition:"background 0.1s" }}
                onMouseEnter={e=>e.currentTarget.style.background=C.surface3}
                onMouseLeave={e=>e.currentTarget.style.background=i%2===0?C.surface:C.surface2}
              >
                {LIST_COLS.map((col,ci)=>(
                  <div key={col.key} style={{
                    ...colStyle(col),
                    padding:"7px 10px",
                    borderRight: ci < LIST_COLS.length-1 ? `1px solid ${C.border}` : "none",
                    display:"flex", alignItems:"center",
                    justifyContent: col.align==="center" ? "center" : "flex-start",
                    overflow:"hidden",
                  }}>
                    {col.key==="name" && (
                      <div style={{ display:"flex", alignItems:"center", gap:7, minWidth:0 }}>
                        {/* Color accent bar left edge */}
                        <div style={{ width:2, height:22, borderRadius:2, background:s?.color, flexShrink:0 }}/>
                        <span style={{ fontFamily:COND, fontSize:13, fontWeight:700, color:C.text, letterSpacing:"0.03em", whiteSpace:"nowrap", overflow:"hidden", textOverflow:"ellipsis" }}>{c.name}</span>
                      </div>
                    )}
                    {col.key==="recruiter" && (
                      <span style={{ fontFamily:MONO, fontSize:9, color:C.muted, whiteSpace:"nowrap", overflow:"hidden", textOverflow:"ellipsis" }}>{c.recruiter}</span>
                    )}
                    {col.key==="stage" && (
                      <span style={{ display:"flex", alignItems:"center", gap:5, minWidth:0 }}>
                        <span style={{ width:6, height:6, borderRadius:"50%", background:s?.color, flexShrink:0 }}/>
                        <span style={{ fontFamily:MONO, fontSize:9, fontWeight:700, color:s?.color, letterSpacing:"0.04em", whiteSpace:"nowrap", overflow:"hidden", textOverflow:"ellipsis" }}>{s?.short}</span>
                      </span>
                    )}
                    {col.key==="location" && (
                      <span style={{ fontFamily:COND, fontSize:11, fontWeight:700, color:C.text, letterSpacing:"0.06em" }}>{c.location}</span>
                    )}
                    {col.key==="source" && (
                      <span style={{ fontFamily:MONO, fontSize:9, color:C.teal+"BB", whiteSpace:"nowrap" }}>{SOURCE_SHORT[c.source]??c.source}</span>
                    )}
                    {col.key==="age" && (
                      <span style={{ fontFamily:MONO, fontSize:10, color:C.muted }}>{c.age}</span>
                    )}
                    {col.key==="daysNoUpdate" && (
                      <span style={{ fontFamily:MONO, fontSize:10, fontWeight:700, color:staleColor, background:staleColor+"18", border:`1px solid ${staleColor}40`, padding:"1px 7px", borderRadius:3, letterSpacing:"0.03em" }}>{stale}d</span>
                    )}
                    {col.key==="dateAdded" && (
                      <span style={{ fontFamily:MONO, fontSize:9, color:C.muted, whiteSpace:"nowrap" }}>{c.dateAdded}</span>
                    )}
                    {col.key==="campaigns" && (
                      <div style={{ display:"flex", gap:3, flexWrap:"nowrap", overflow:"hidden", minWidth:0 }}>
                        {(!c.campaigns || c.campaigns.length===0)
                          ? <span style={{ fontFamily:MONO, fontSize:8, color:C.dim }}>—</span>
                          : c.campaigns.slice(0,2).map(camp=>(
                            <span key={camp} style={{ fontFamily:MONO, fontSize:7, color:C.gold, background:C.gold+"12", border:`1px solid ${C.gold}28`, padding:"1px 5px", borderRadius:3, whiteSpace:"nowrap", overflow:"hidden", textOverflow:"ellipsis", maxWidth:90 }}>{camp}</span>
                          ))
                        }
                        {c.campaigns?.length > 2 && <span style={{ fontFamily:MONO, fontSize:7, color:C.muted }}>+{c.campaigns.length-2}</span>}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            );
          })}

          {/* Empty state */}
          {pageData.length === 0 && (
            <div style={{ padding:"40px 0", textAlign:"center", fontFamily:MONO, fontSize:11, color:C.dim, fontStyle:"italic" }}>
              No candidates match current filters
            </div>
          )}
        </div>
      </div>

      {/* ── FOOTER pagination ── */}
      {totalPages > 1 && (
        <div style={{ padding:"6px 14px", borderTop:`1px solid ${C.border}`, background:C.surface2, display:"flex", alignItems:"center", justifyContent:"space-between", flexShrink:0 }}>
          <span style={{ fontFamily:MONO, fontSize:8, color:C.dim }}>
            Showing {page*pageSize+1}–{Math.min((page+1)*pageSize, sorted.length)} of {sorted.length}
          </span>
          <div style={{ display:"flex", gap:4 }}>
            {Array.from({length:totalPages},(_,i)=>i).slice(Math.max(0,page-2), Math.min(totalPages, page+3)).map(p=>(
              <button key={p} onClick={()=>setPage(p)} style={{ width:24, height:22, borderRadius:3, border:`1px solid ${p===page?C.gold+"50":C.border}`, background:p===page?C.gold+"15":"transparent", color:p===page?C.gold:C.muted, fontFamily:MONO, fontSize:8, cursor:"pointer" }}>{p+1}</button>
            ))}
          </div>
          <span style={{ fontFamily:MONO, fontSize:8, color:C.dim }}>{totalPages} pages</span>
        </div>
      )}
    </div>
  );
}

// ── FUNNEL VIEW ───────────────────────────────────────────────────────────────
function FunnelView({ data }) {
  const [livePipeline, setLivePipeline] = useState(null);
  useEffect(() => { fetchRecruitingPipeline().then(r => setLivePipeline(r)).catch(() => {}) }, []);
  const useLive = livePipeline !== null;
  const counts = useLive
    ? STAGES.map(s => { const m = livePipeline.pipeline.find(p => p.key === s.id); return { ...s, count: m ? m.count : 0 }; })
    : STAGES.map(s=>({ ...s, count:data.filter(c=>c.stage===s.id).length }));
  const top = Math.max(...counts.map(c => c.count), 1);
  const totalActive = useLive ? livePipeline.total : data.length;
  return (
    <div style={{ padding:"32px 48px", display:"flex", gap:48, alignItems:"flex-start" }}>
      <div style={{ flex:1, maxWidth:500 }}>
        <div style={{ display:"flex", alignItems:"center", gap:10, marginBottom:16 }}>
          <span style={{ fontFamily:COND, fontSize:11, fontWeight:700, color:C.muted, letterSpacing:"0.12em" }}>CONVERSION FUNNEL</span>
          {useLive && <span style={{ fontFamily:MONO, fontSize:8, color:C.teal }}>● LIVE</span>}
          <span style={{ fontFamily:MONO, fontSize:9, color:C.muted }}>{totalActive} candidates</span>
        </div>
        {counts.filter(s => s.count > 0).map((s,i,arr)=>{
          const next = arr[i+1];
          const conv = next ? Math.round((next.count/(s.count||1))*100) : null;
          const wPct = 38 + (s.count/top)*62;
          const pct  = Math.round((s.count/top)*100);
          return (
            <div key={s.id}>
              <div style={{ display:"flex", alignItems:"center", width:`${wPct}%`, margin:"0 auto", background:`linear-gradient(90deg,${s.color}25,${s.color}12)`, border:`1px solid ${s.color}40`, borderRadius:4, padding:"9px 16px", justifyContent:"space-between", minWidth:200 }}>
                <span style={{ display:"flex", alignItems:"center", gap:8 }}>
                  <span style={{ width:7, height:7, borderRadius:"50%", background:s.color, display:"inline-block" }}/>
                  <span style={{ fontFamily:COND, fontSize:13, fontWeight:700, color:C.text, letterSpacing:"0.07em" }}>{s.label}</span>
                </span>
                <span style={{ display:"flex", alignItems:"center", gap:12 }}>
                  <span style={{ fontFamily:COND, fontSize:20, fontWeight:700, color:s.color }}>{s.count}</span>
                  <span style={{ fontFamily:MONO, fontSize:10, color:C.muted }}>{pct}%</span>
                </span>
              </div>
              {conv!==null && (
                <div style={{ display:"flex", alignItems:"center", justifyContent:"center", padding:"3px 0", gap:8 }}>
                  <div style={{ width:50, height:1, background:C.border }}/>
                  <span style={{ fontFamily:MONO, fontSize:9, color:conv>=50?C.teal:conv>=25?C.gold:C.red, letterSpacing:"0.08em" }}>{conv}% CONV.</span>
                  <div style={{ width:50, height:1, background:C.border }}/>
                </div>
              )}
            </div>
          );
        })}
      </div>
      <div style={{ width:240 }}>
        <div style={{ fontFamily:COND, fontSize:11, fontWeight:700, color:C.muted, letterSpacing:"0.12em", marginBottom:16 }}>PIPELINE STATS</div>
        {[
          { label:"TOTAL ACTIVE",    value:totalActive, color:C.text },
          { label:"OVERALL CONV.",   value: useLive ? (() => { const a = livePipeline.pipeline.find(p => p.key === 'active'); return a ? `${Math.round((a.count / totalActive) * 100)}%` : '—'; })() : "11.1%", color:C.teal },
          { label:"STALE 10d+",      value: useLive ? '—' : data.filter(c=>c.daysNoUpdate>=10).length, color:C.red },
          { label:"CONTACTED TODAY", value: useLive ? '—' : data.filter(c=>c.daysNoUpdate===0).length, color:C.teal },
        ].map(stat=>(
          <div key={stat.label} style={{ display:"flex", justifyContent:"space-between", alignItems:"center", padding:"10px 0", borderBottom:`1px solid ${C.border}` }}>
            <span style={{ fontFamily:MONO, fontSize:9, color:C.muted, letterSpacing:"0.1em" }}>{stat.label}</span>
            <span style={{ fontFamily:COND, fontSize:22, fontWeight:700, color:stat.color }}>{stat.value}</span>
          </div>
        ))}
        {useLive && livePipeline.sourceBreakdown.length > 0 && (
          <>
            <div style={{ fontFamily:COND, fontSize:11, fontWeight:700, color:C.muted, letterSpacing:"0.12em", marginTop:20, marginBottom:12 }}>SOURCE BREAKDOWN</div>
            {livePipeline.sourceBreakdown.slice(0, 6).map(s => (
              <div key={s.name} style={{ display:"flex", justifyContent:"space-between", alignItems:"center", padding:"6px 0" }}>
                <span style={{ fontFamily:MONO, fontSize:9, color:C.muted }}>{s.name}</span>
                <span style={{ fontFamily:COND, fontSize:14, fontWeight:700, color:C.gold }}>{s.count} <span style={{ fontSize:10, color:C.muted }}>({s.pct}%)</span></span>
              </div>
            ))}
          </>
        )}
      </div>
    </div>
  );
}

// ── FILTER PANEL ──────────────────────────────────────────────────────────────
function FilterPanel({ filters, setFilters, onClose }) {
  const set = (k,v) => setFilters(f=>({...f,[k]:v}));
  const SelectRow = ({ label, k, opts }) => (
    <div style={{ marginBottom:14 }}>
      <div style={{ fontFamily:MONO, fontSize:9, color:C.muted, letterSpacing:"0.1em", marginBottom:5 }}>{label}</div>
      <div style={{ display:"flex", flexDirection:"column", gap:3 }}>
        {opts.map(o=>(
          <div key={o} onClick={()=>set(k,o)} style={{ display:"flex", alignItems:"center", gap:8, cursor:"pointer", padding:"5px 8px", borderRadius:4, background:filters[k]===o?C.gold+"15":"transparent", border:`1px solid ${filters[k]===o?C.gold+"40":"transparent"}` }}>
            <div style={{ width:12, height:12, borderRadius:"50%", border:`1.5px solid ${filters[k]===o?C.gold:C.borderL}`, background:filters[k]===o?C.gold:"transparent", flexShrink:0 }}/>
            <span style={{ fontFamily:COND, fontSize:12, fontWeight:600, color:filters[k]===o?C.gold:C.muted, letterSpacing:"0.05em" }}>{o}</span>
          </div>
        ))}
      </div>
    </div>
  );

  return (
    <div style={{ position:"fixed", top:0, right:0, bottom:0, left:0, background:"rgba(0,0,0,0.65)", zIndex:2000, display:"flex", justifyContent:"flex-end" }} onClick={onClose}>
    <div onClick={e=>e.stopPropagation()} style={{ width:240, background:C.surface, borderLeft:`1px solid ${C.border}`, padding:18, overflowY:"auto", display:"flex", flexDirection:"column", boxShadow:"-8px 0 40px rgba(0,0,0,0.6)" }}>
      <div style={{ display:"flex", justifyContent:"space-between", alignItems:"center", marginBottom:18 }}>
        <span style={{ fontFamily:COND, fontSize:13, fontWeight:700, color:C.text, letterSpacing:"0.1em" }}>FILTERS</span>
        <span onClick={onClose} style={{ color:C.muted, cursor:"pointer", fontSize:16 }}>×</span>
      </div>
      <SelectRow label="TEAM / LOCATION" k="location" opts={LOCATIONS}/>
      <SelectRow label="RECRUITER"        k="recruiter" opts={RECRUITERS}/>
      <SelectRow label="SOURCE"           k="source"    opts={SOURCES}/>

      {/* Date Created range placeholder */}
      <div style={{ marginBottom:14 }}>
        <div style={{ fontFamily:MONO, fontSize:9, color:C.muted, letterSpacing:"0.1em", marginBottom:5 }}>DATE CREATED</div>
        <div style={{ background:C.surface2, border:`1px solid ${C.border}`, borderRadius:4, padding:"7px 10px", fontFamily:MONO, fontSize:10, color:C.muted }}>Jan 1 — Today</div>
      </div>

      {/* Last Updated */}
      <div style={{ marginBottom:14 }}>
        <div style={{ fontFamily:MONO, fontSize:9, color:C.muted, letterSpacing:"0.1em", marginBottom:5 }}>LAST UPDATED</div>
        <div style={{ display:"flex", flexDirection:"column", gap:3 }}>
          {["Any time","Today","Last 3 days","Last 7 days","Stale 10d+"].map(o=>(
            <div key={o} onClick={()=>set("lastUpdated",o)} style={{ display:"flex", alignItems:"center", gap:8, cursor:"pointer", padding:"5px 8px", borderRadius:4, background:filters.lastUpdated===o?C.gold+"15":"transparent", border:`1px solid ${filters.lastUpdated===o?C.gold+"40":"transparent"}` }}>
              <div style={{ width:12, height:12, borderRadius:"50%", border:`1.5px solid ${filters.lastUpdated===o?C.gold:C.borderL}`, background:filters.lastUpdated===o?C.gold:"transparent", flexShrink:0 }}/>
              <span style={{ fontFamily:COND, fontSize:12, fontWeight:600, color:filters.lastUpdated===o?C.gold:C.muted, letterSpacing:"0.05em" }}>{o}</span>
            </div>
          ))}
        </div>
      </div>

      {/* Clear */}
      <button onClick={()=>setFilters({ location:"All Locations", recruiter:"All Recruiters", source:"All Sources", lastUpdated:"Any time" })} style={{ marginTop:"auto", background:"transparent", border:`1px solid ${C.borderL}`, borderRadius:4, padding:"8px 0", color:C.muted, fontFamily:COND, fontSize:11, fontWeight:700, letterSpacing:"0.08em", cursor:"pointer" }}>CLEAR FILTERS</button>
    </div>
    </div>
  );
}

// ── AI CHAT ───────────────────────────────────────────────────────────────────
const STARTERS = [
  "Draft a first-touch text for John Whitaker (Direct, Orem)",
  "Follow-up text for Drew Holt (11 days no update)",
  "Hype message for Brody Larsen before 1st meeting tomorrow",
  "Re-engage text for Jake Norris (Lost — 21 days stale)",
];

function AIChat({ onClose }) {
  const [msgs, setMsgs] = useState([{ role:"ai", text:"Hey! I'll draft recruiting texts, follow-ups, re-engagements — whatever you need. Who are we texting?" }]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const bottom = useRef(null);
  useEffect(()=>{ bottom.current?.scrollIntoView({ behavior:"smooth" }); }, [msgs, loading]);

  const send = async (text) => {
    const msg = (text||input).trim(); if (!msg) return;
    setInput("");
    setMsgs(m=>[...m,{ role:"user", text:msg }]);
    setLoading(true);
    try {
      const res = await fetch("https://api.anthropic.com/v1/messages",{
        method:"POST", headers:{"Content-Type":"application/json"},
        body:JSON.stringify({ model:"claude-sonnet-4-20250514", max_tokens:1000,
          system:`You draft short, punchy D2D sales recruiting texts. Be casual, direct, energetic. Under 160 chars when possible. Focus on opportunity, income, growth, brotherhood. Never say "door to door." Reply with just the message draft(s), optionally a short label.`,
          messages:[...msgs.filter(m=>m.role==="user").map(m=>({role:"user",content:m.text})),{role:"user",content:msg}],
        }),
      });
      const d = await res.json();
      setMsgs(m=>[...m,{ role:"ai", text:d.content?.[0]?.text??"Error — try again." }]);
    } catch { setMsgs(m=>[...m,{ role:"ai", text:"Connection error." }]); }
    setLoading(false);
  };

  return (
    <div style={{ position:"fixed", bottom:90, right:24, width:360, background:C.surface, border:`1px solid ${C.borderL}`, borderRadius:12, overflow:"hidden", zIndex:200, boxShadow:`0 24px 60px rgba(0,0,0,0.75),0 0 0 1px ${C.gold}1A`, display:"flex", flexDirection:"column", maxHeight:480 }}>
      <div style={{ padding:"12px 16px", borderBottom:`1px solid ${C.border}`, display:"flex", alignItems:"center", justifyContent:"space-between", background:C.surface2 }}>
        <span style={{ display:"flex", alignItems:"center", gap:10 }}>
          <span style={{ width:28, height:28, borderRadius:6, background:`linear-gradient(135deg,${C.goldL},${C.goldD})`, display:"flex", alignItems:"center", justifyContent:"center", fontSize:13 }}>✦</span>
          <span>
            <div style={{ fontFamily:COND, fontSize:13, fontWeight:700, color:C.text, letterSpacing:"0.06em" }}>AI TEXT DRAFTER</div>
            <div style={{ fontFamily:MONO, fontSize:9, color:C.teal }}>● ONLINE</div>
          </span>
        </span>
        <span onClick={onClose} style={{ color:C.muted, cursor:"pointer", fontSize:18 }}>×</span>
      </div>
      <div style={{ flex:1, overflowY:"auto", padding:14, display:"flex", flexDirection:"column", gap:8 }}>
        {msgs.length===1 && STARTERS.map((s,i)=>(
          <div key={i} onClick={()=>send(s)} style={{ fontFamily:MONO, fontSize:10, color:C.gold, background:C.gold+"0E", border:`1px solid ${C.gold}22`, borderRadius:5, padding:"7px 10px", cursor:"pointer", lineHeight:1.4 }}>{s}</div>
        ))}
        {msgs.map((m,i)=>(
          <div key={i} style={{ display:"flex", justifyContent:m.role==="user"?"flex-end":"flex-start" }}>
            <div style={{ maxWidth:"85%", padding:"9px 12px", borderRadius:m.role==="user"?"10px 10px 2px 10px":"10px 10px 10px 2px", background:m.role==="user"?`linear-gradient(135deg,${C.goldL},${C.goldD})`:C.surface3, border:m.role==="ai"?`1px solid ${C.border}`:"none", fontFamily:MONO, fontSize:11, color:m.role==="user"?"#07080A":C.text, lineHeight:1.6, whiteSpace:"pre-wrap" }}>{m.text}</div>
          </div>
        ))}
        {loading && <div style={{ display:"flex", gap:4, padding:"9px 12px", background:C.surface3, border:`1px solid ${C.border}`, borderRadius:"10px 10px 10px 2px", width:"fit-content" }}>
          {[0,1,2].map(i=><span key={i} style={{ width:5, height:5, borderRadius:"50%", background:C.gold, display:"inline-block", opacity:0.6 }}/>)}
        </div>}
        <div ref={bottom}/>
      </div>
      <div style={{ padding:"10px 12px", borderTop:`1px solid ${C.border}`, display:"flex", gap:8, background:C.surface2 }}>
        <input value={input} onChange={e=>setInput(e.target.value)} onKeyDown={e=>e.key==="Enter"&&send()} placeholder="Who are we texting?" style={{ flex:1, background:C.surface, border:`1px solid ${C.border}`, borderRadius:5, padding:"7px 11px", color:C.text, fontFamily:MONO, fontSize:11, outline:"none" }}/>
        <button onClick={()=>send()} style={{ background:`linear-gradient(135deg,${C.goldL},${C.gold})`, border:"none", borderRadius:5, width:44, height:44, color:"#07080A", cursor:"pointer", fontSize:16, fontWeight:700 }} aria-label="Send message">→</button>
      </div>
    </div>
  );
}

// ── SCHEDULING LINK DROPDOWN ─────────────────────────────────────────────────
function SchedLinkDropdown({ onSelect, onClose }) {
  const [openGroup, setOpenGroup] = useState(null);
  const offices = ["Orem","Boise","Phoenix"];
  const groups = [
    { label:"All Recruiters", recruiters: [...RECRUITERS_LIST].sort((a,b)=>a.name.localeCompare(b.name)) },
    ...offices.map(o=>({ label:`${o} Recruiters`, recruiters: RECRUITERS_LIST.filter(r=>r.office===o).sort((a,b)=>a.name.localeCompare(b.name)) })),
  ];
  const portrait = isPortrait();

  return (
    <>
      <div onClick={onClose} style={{ position:"fixed", inset:0, zIndex:490 }}/>
      <div style={{ position:"absolute", top: portrait ? 42 : 42, left:0, background:C.surface, border:`1px solid ${C.borderL}`, borderRadius:8, minWidth:200, zIndex:500, boxShadow:`0 16px 40px rgba(0,0,0,0.6)`, overflow:"visible" }}>
        {groups.map((group,gi)=>(
          <div key={gi}>
            <div onClick={()=>setOpenGroup(openGroup===gi?null:gi)} style={{ display:"flex", alignItems:"center", justifyContent:"space-between", padding:"9px 14px", cursor:"pointer", background:openGroup===gi?C.surface2:"transparent", borderBottom:`1px solid ${C.border}` }}>
              <span style={{ fontFamily:COND, fontSize:13, fontWeight:700, color:openGroup===gi?C.gold:C.text, letterSpacing:"0.05em" }}>{group.label}</span>
              <span style={{ color:C.muted, fontSize:10, transition:"transform 0.15s", display:"inline-block", transform: openGroup===gi?"rotate(90deg)":"rotate(0deg)" }}>›</span>
            </div>
            {/* Sub-list — expands inline always (works on mobile) */}
            {openGroup===gi && (
              <div style={{ background:C.surface2, borderBottom:`1px solid ${C.border}` }}>
                {group.recruiters.map((r,ri)=>(
                  <div key={ri} onClick={()=>{ onSelect(r); onClose(); }} style={{ padding:"8px 14px 8px 22px", cursor:"pointer", borderBottom:`1px solid ${C.border}`, display:"flex", alignItems:"center", justifyContent:"space-between" }}
                    onMouseEnter={e=>e.currentTarget.style.background=C.surface3}
                    onMouseLeave={e=>e.currentTarget.style.background="transparent"}
                  >
                    <div>
                      <div style={{ fontFamily:COND, fontSize:13, fontWeight:700, color:C.text, letterSpacing:"0.04em" }}>{r.name}</div>
                      <div style={{ fontFamily:MONO, fontSize:9, color:C.muted }}>{r.office}</div>
                    </div>
                    <span style={{ fontFamily:MONO, fontSize:9, color:C.teal }}>📅</span>
                  </div>
                ))}
              </div>
            )}
          </div>
        ))}
      </div>
    </>
  );
}

// ── SCHEDULING LINK MODAL (MANAGER VIEW) ─────────────────────────────────────
function SchedLinkModal({ recruiter: initR, onClose, onPreview }) {
  const [r, setR] = useState({ ...initR });
  const [copied, setCopied] = useState(false);

  const copy = () => {
    navigator.clipboard?.writeText("https://"+r.link).catch(()=>{});
    setCopied(true);
    setTimeout(()=>setCopied(false), 2000);
  };

  const linkedLead = TEAM_LEADS.find(l=>l.id===r.calendar);

  // Simple QR-like grid (visual placeholder)
  const QRGrid = () => {
    const cells = Array.from({length:121},(_,i)=>Math.random()>0.45);
    return (
      <div style={{ display:"grid", gridTemplateColumns:"repeat(11,1fr)", gap:2, padding:10, background:"#fff", borderRadius:6 }}>
        {cells.map((on,i)=><div key={i} style={{ width:10, height:10, background:on?"#07080A":"#fff", borderRadius:1 }}/>)}
      </div>
    );
  };

  return (
    <div onClick={onClose} style={{ position:"fixed", top:0, right:0, bottom:0, left:ML(), background:"rgba(0,0,0,0.75)", zIndex:500, display:"flex", alignItems:"center", justifyContent:"center", padding:24 }}>
      <div onClick={e=>e.stopPropagation()} style={{ width:"min(680px,95vw)", background:C.surface, border:`1px solid ${C.borderL}`, borderRadius:12, overflow:"hidden", boxShadow:`0 32px 80px rgba(0,0,0,0.8),0 0 0 1px ${C.teal}18` }}>

        {/* Header */}
        <div style={{ padding:"16px 20px", borderBottom:`1px solid ${C.border}`, display:"flex", alignItems:"center", gap:12, background:C.surface2 }}>
          <div style={{ flex:1 }}>
            <div style={{ fontFamily:COND, fontSize:20, fontWeight:700, color:C.text, letterSpacing:"0.04em" }}>{r.name}</div>
            <div style={{ fontFamily:MONO, fontSize:10, color:C.muted, marginTop:2 }}>📍 {r.office} · Scheduling Link</div>
          </div>
          <div style={{ display:"flex", alignItems:"center", gap:4, background:C.teal+"15", border:`1px solid ${C.teal}35`, borderRadius:6, padding:"4px 10px" }}>
            <span style={{ width:6, height:6, borderRadius:"50%", background:C.teal, display:"inline-block" }}/>
            <span style={{ fontFamily:MONO, fontSize:9, color:C.teal, letterSpacing:"0.08em" }}>ACTIVE</span>
          </div>
          <button onClick={onClose} style={{ background:"transparent", border:`1px solid ${C.border}`, borderRadius:6, width:44, height:44, color:C.muted, cursor:"pointer", fontSize:16, display:"flex", alignItems:"center", justifyContent:"center" }} aria-label="Close">×</button>
        </div>

        {/* Body */}
        <div style={{ display:"flex", gap:0 }}>

          {/* Left */}
          <div style={{ flex:1, padding:20, display:"flex", flexDirection:"column", gap:16 }}>

            {/* Link */}
            <div>
              <div style={{ fontFamily:MONO, fontSize:9, color:C.muted, letterSpacing:"0.12em", marginBottom:8 }}>SCHEDULING LINK</div>
              <div style={{ display:"flex", gap:8, alignItems:"center" }}>
                <div style={{ flex:1, background:C.surface2, border:`1px solid ${C.border}`, borderRadius:6, padding:"9px 12px", fontFamily:MONO, fontSize:11, color:C.teal, overflow:"hidden", textOverflow:"ellipsis", whiteSpace:"nowrap" }}>
                  https://{r.link}
                </div>
                <button onClick={copy} style={{ background:copied?C.teal+"20":`linear-gradient(135deg,${C.goldL},${C.gold})`, border:copied?`1px solid ${C.teal}50`:"none", borderRadius:6, padding:"0 14px", height:36, color:copied?C.teal:"#07080A", fontFamily:COND, fontSize:11, fontWeight:700, letterSpacing:"0.08em", cursor:"pointer", flexShrink:0 }}>
                  {copied?"✓ COPIED":"COPY"}
                </button>
              </div>
            </div>

            {/* Auto-attribution note */}
            <div style={{ background:C.teal+"0C", border:`1px solid ${C.teal}25`, borderRadius:6, padding:"10px 14px", display:"flex", gap:10, alignItems:"flex-start" }}>
              <span style={{ fontSize:14, flexShrink:0 }}>⚡</span>
              <div>
                <div style={{ fontFamily:COND, fontSize:12, fontWeight:700, color:C.teal, letterSpacing:"0.06em", marginBottom:3 }}>AUTO-ATTRIBUTION</div>
                <div style={{ fontFamily:MONO, fontSize:10, color:C.muted, lineHeight:1.5 }}>Candidates booking through this link are automatically added as a <span style={{ color:C.text }}>Lead</span> in <span style={{ color:C.text }}>{r.name}'s</span> pipeline.</div>
              </div>
            </div>

            {/* Linked calendar */}
            <div>
              <div style={{ fontFamily:MONO, fontSize:9, color:C.muted, letterSpacing:"0.12em", marginBottom:8 }}>LINKED CALENDAR</div>
              <div style={{ background:C.surface2, border:`1px solid ${C.border}`, borderRadius:6, padding:"10px 14px", display:"flex", alignItems:"center", gap:10, marginBottom:8 }}>
                <span style={{ fontSize:16 }}>📆</span>
                <div style={{ flex:1 }}>
                  <div style={{ fontFamily:COND, fontSize:13, fontWeight:700, color:C.text }}>{linkedLead?.name ?? "—"}</div>
                  <div style={{ fontFamily:MONO, fontSize:9, color:C.muted }}>{linkedLead?.role}</div>
                </div>
                <span style={{ fontFamily:MONO, fontSize:9, color:C.teal }}>● CONNECTED</span>
              </div>
              <div style={{ fontFamily:MONO, fontSize:9, color:C.muted, letterSpacing:"0.08em", marginBottom:6 }}>CHANGE CALENDAR</div>
              <div style={{ display:"flex", flexDirection:"column", gap:4 }}>
                {TEAM_LEADS.map(lead=>(
                  <div key={lead.id} onClick={()=>setR(prev=>({...prev,calendar:lead.id}))} style={{ display:"flex", alignItems:"center", gap:10, padding:"8px 12px", borderRadius:6, border:`1px solid ${r.calendar===lead.id?C.gold+"50":C.border}`, background:r.calendar===lead.id?C.gold+"10":"transparent", cursor:"pointer" }}>
                    <div style={{ width:12, height:12, borderRadius:"50%", border:`1.5px solid ${r.calendar===lead.id?C.gold:C.borderL}`, background:r.calendar===lead.id?C.gold:"transparent", flexShrink:0 }}/>
                    <div style={{ flex:1 }}>
                      <span style={{ fontFamily:COND, fontSize:13, fontWeight:700, color:r.calendar===lead.id?C.gold:C.text, letterSpacing:"0.04em" }}>{lead.name}</span>
                      <span style={{ fontFamily:MONO, fontSize:9, color:C.muted, marginLeft:8 }}>{lead.role}</span>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Preview button */}
            <button onClick={onPreview} style={{ background:"transparent", border:`1px solid ${C.borderL}`, borderRadius:6, padding:"9px 0", color:C.muted, fontFamily:COND, fontSize:12, fontWeight:700, letterSpacing:"0.08em", cursor:"pointer", display:"flex", alignItems:"center", justifyContent:"center", gap:8 }}>
              👁 PREVIEW CANDIDATE FORM
            </button>
          </div>

          {/* Right — QR */}
          <div style={{ width:180, flexShrink:0, borderLeft:`1px solid ${C.border}`, padding:20, display:"flex", flexDirection:"column", alignItems:"center", gap:12 }}>
            <div style={{ fontFamily:MONO, fontSize:9, color:C.muted, letterSpacing:"0.12em" }}>QR CODE</div>
            <QRGrid/>
            <div style={{ fontFamily:MONO, fontSize:9, color:C.muted, textAlign:"center", lineHeight:1.5 }}>Scan to open scheduling link</div>
            <button style={{ background:"transparent", border:`1px solid ${C.border}`, borderRadius:5, padding:"6px 14px", color:C.muted, fontFamily:COND, fontSize:10, fontWeight:700, letterSpacing:"0.08em", cursor:"pointer" }}>↓ DOWNLOAD</button>
          </div>
        </div>
      </div>
    </div>
  );
}

// ── CANDIDATE FORM PREVIEW MODAL ──────────────────────────────────────────────
function CandidateFormModal({ recruiter, onClose }) {
  const [step, setStep] = useState(1); // 1=form, 2=calendar, 3=confirmed
  const [form, setForm] = useState({ name:"", phone:"", email:"", age:"", city:"", employment:"" });
  const [job, setJob] = useState("");
  const [selectedSlot, setSelectedSlot] = useState(null);

  const setF = (k,v) => setForm(f=>({...f,[k]:v}));

  // Generate next 7 days with time slots
  const today = new Date();
  const days = Array.from({length:7},(_,i)=>{
    const d = new Date(today); d.setDate(today.getDate()+i+1);
    return d;
  });
  const times = ["9:00 AM","10:00 AM","11:00 AM","1:00 PM","2:00 PM","3:00 PM","4:00 PM","5:00 PM"];
  // Randomly mark some slots unavailable (stable per day/time)
  const isAvail = (dayIdx, timeIdx) => ((dayIdx * 8 + timeIdx) * 37 % 17) > 5;

  const formValid = form.name && form.phone && form.email && form.age && form.city && form.employment;

  const dayNames = ["Sun","Mon","Tue","Wed","Thu","Fri","Sat"];
  const monthNames = ["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"];

  return (
    <div onClick={onClose} style={{ position:"fixed", top:0, right:0, bottom:0, left:ML(), background:"rgba(0,0,0,0.85)", zIndex:600, display:"flex", alignItems:"center", justifyContent:"center", padding:24 }}>
      <div onClick={e=>e.stopPropagation()} style={{ width:"min(580px,95vw)", maxHeight:"90vh", background:"#0F1015", border:`1px solid #1E2330`, borderRadius:16, display:"flex", flexDirection:"column", overflow:"hidden", boxShadow:`0 40px 100px rgba(0,0,0,0.9)` }}>

        {/* Candidate-facing header */}
        <div style={{ background:`linear-gradient(135deg,#0C1420,#0A1A12)`, padding:"24px 28px 20px", borderBottom:`1px solid #1E2330`, position:"relative" }}>
          <div style={{ position:"absolute", top:0, right:0, bottom:0, left:0, background:`radial-gradient(ellipse at top right, ${C.teal}10, transparent 60%)`, pointerEvents:"none" }}/>
          <div style={{ fontFamily:MONO, fontSize:9, color:C.teal, letterSpacing:"0.2em", marginBottom:6 }}>REVIVAL WINDOWS</div>
          <div style={{ fontFamily:COND, fontSize:22, fontWeight:700, color:"#ECEEF4", letterSpacing:"0.03em", marginBottom:4 }}>
            {step===1?"Tell us about yourself":step===2?"Choose a time":"You're all set!"}
          </div>
          <div style={{ fontFamily:MONO, fontSize:10, color:"#4A5268" }}>
            {step===1?"Interested in learning more about this summer's opportunity":"Booking with "+recruiter.name+" · "+recruiter.office}
          </div>
          {/* Progress */}
          <div style={{ display:"flex", gap:6, marginTop:14 }}>
            {[1,2,3].map(s=>(
              <div key={s} style={{ height:3, flex:1, borderRadius:2, background:s<=step?C.teal:"#1E2330", transition:"background 0.3s" }}/>
            ))}
          </div>
          {/* Preview badge */}
          <div style={{ position:"absolute", top:12, right:16, background:"#2A1A00", border:`1px solid ${C.gold}40`, borderRadius:4, padding:"3px 8px" }}>
            <span style={{ fontFamily:MONO, fontSize:9, color:C.gold, letterSpacing:"0.1em" }}>MANAGER PREVIEW</span>
          </div>
        </div>

        {/* Step 1: Application form */}
        {step===1 && (
          <div style={{ flex:1, overflowY:"auto", padding:"24px 28px" }}>
            <div style={{ display:"flex", flexDirection:"column", gap:14 }}>
              {[
                { label:"Full Name",     key:"name",  type:"text",   placeholder:"John Smith"            },
                { label:"Phone Number",  key:"phone", type:"tel",    placeholder:"(801) 555-0000"        },
                { label:"Email",         key:"email", type:"email",  placeholder:"john@email.com"        },
                { label:"Age",           key:"age",   type:"number", placeholder:"22"                   },
                { label:"City",          key:"city",  type:"text",   placeholder:"Provo, UT"             },
              ].map(field=>(
                <div key={field.key}>
                  <label style={{ fontFamily:MONO, fontSize:9, color:"#4A5268", letterSpacing:"0.12em", display:"block", marginBottom:5 }}>{field.label.toUpperCase()}</label>
                  <input type={field.type} value={form[field.key]} onChange={e=>setF(field.key,e.target.value)} placeholder={field.placeholder} style={{ width:"100%", background:"#141720", border:`1px solid #1E2330`, borderRadius:8, padding:"10px 14px", color:"#ECEEF4", fontFamily:MONO, fontSize:12, outline:"none" }}/>
                </div>
              ))}

              {/* Employment status */}
              <div>
                <label style={{ fontFamily:MONO, fontSize:9, color:"#4A5268", letterSpacing:"0.12em", display:"block", marginBottom:8 }}>EMPLOYMENT STATUS</label>
                <div style={{ display:"flex", flexDirection:"column", gap:6 }}>
                  {["School","Working","Unemployed"].map(opt=>(
                    <div key={opt} onClick={()=>setF("employment",opt)} style={{ display:"flex", alignItems:"center", gap:10, padding:"10px 14px", background:form.employment===opt?"#0D1F12":"#141720", border:`1px solid ${form.employment===opt?C.teal+"50":"#1E2330"}`, borderRadius:8, cursor:"pointer" }}>
                      <div style={{ width:14, height:14, borderRadius:"50%", border:`2px solid ${form.employment===opt?C.teal:"#2A3040"}`, background:form.employment===opt?C.teal:"transparent", flexShrink:0 }}/>
                      <span style={{ fontFamily:COND, fontSize:14, fontWeight:600, color:form.employment===opt?"#ECEEF4":"#4A5268", letterSpacing:"0.04em" }}>{opt}</span>
                    </div>
                  ))}
                </div>
                {form.employment==="Working" && (
                  <div style={{ marginTop:8 }}>
                    <label style={{ fontFamily:MONO, fontSize:9, color:"#4A5268", letterSpacing:"0.12em", display:"block", marginBottom:5 }}>CURRENT JOB</label>
                    <input value={job} onChange={e=>setJob(e.target.value)} placeholder="Where do you currently work?" style={{ width:"100%", background:"#141720", border:`1px solid #1E2330`, borderRadius:8, padding:"10px 14px", color:"#ECEEF4", fontFamily:MONO, fontSize:12, outline:"none" }}/>
                  </div>
                )}
              </div>
            </div>

            <button onClick={()=>formValid&&setStep(2)} style={{ width:"100%", marginTop:20, background:formValid?`linear-gradient(135deg,${C.teal},#009970)`:"#1E2330", border:"none", borderRadius:10, padding:"14px 0", color:formValid?"#07080A":"#2A3040", fontFamily:COND, fontSize:15, fontWeight:700, letterSpacing:"0.08em", cursor:formValid?"pointer":"not-allowed", transition:"all 0.2s" }}>
              NEXT — CHOOSE A TIME →
            </button>
          </div>
        )}

        {/* Step 2: Calendar */}
        {step===2 && (
          <div style={{ flex:1, overflowY:"auto", padding:"20px 24px" }}>
            <div style={{ overflowX:"auto" }}>
              <div style={{ display:"grid", gridTemplateColumns:`80px repeat(7,1fr)`, gap:0, minWidth:520 }}>
                {/* Day headers */}
                <div/>
                {days.map((d,di)=>(
                  <div key={di} style={{ textAlign:"center", padding:"8px 4px", borderBottom:`1px solid #1E2330` }}>
                    <div style={{ fontFamily:MONO, fontSize:9, color:"#4A5268", letterSpacing:"0.1em" }}>{dayNames[d.getDay()]}</div>
                    <div style={{ fontFamily:COND, fontSize:16, fontWeight:700, color:"#ECEEF4", lineHeight:1.2 }}>{d.getDate()}</div>
                    <div style={{ fontFamily:MONO, fontSize:9, color:"#4A5268" }}>{monthNames[d.getMonth()]}</div>
                  </div>
                ))}
                {/* Time rows */}
                {times.map((time,ti)=>(
                  <React.Fragment key={ti}>
                    <div style={{ display:"flex", alignItems:"center", padding:"0 8px 0 0", borderRight:`1px solid #1E2330` }}>
                      <span style={{ fontFamily:MONO, fontSize:9, color:"#2A3040" }}>{time}</span>
                    </div>
                    {days.map((d,di)=>{
                      const avail = isAvail(di,ti);
                      const slotKey = `${di}-${ti}`;
                      const sel = selectedSlot===slotKey;
                      return (
                        <div key={`${di}-${ti}`} onClick={()=>avail&&setSelectedSlot(sel?null:slotKey)} style={{ margin:2, borderRadius:5, background:sel?C.teal:avail?"#0D1F12":"transparent", border:`1px solid ${sel?C.teal:avail?"#1A3025":"#1E2330"}`, cursor:avail?"pointer":"default", height:32, display:"flex", alignItems:"center", justifyContent:"center" }}>
                          {avail && <div style={{ width:6, height:6, borderRadius:"50%", background:sel?"#07080A":C.teal+"80" }}/>}
                        </div>
                      );
                    })}
                  </React.Fragment>
                ))}
              </div>
            </div>
            {selectedSlot && (
              <div style={{ marginTop:16, background:"#0D1F12", border:`1px solid ${C.teal}40`, borderRadius:8, padding:"10px 14px", display:"flex", alignItems:"center", justifyContent:"space-between" }}>
                <span style={{ fontFamily:MONO, fontSize:11, color:C.teal }}>
                  {`${dayNames[days[+selectedSlot.split("-")[0]].getDay()]} ${monthNames[days[+selectedSlot.split("-")[0]].getMonth()]} ${days[+selectedSlot.split("-")[0]].getDate()} · ${times[+selectedSlot.split("-")[1]]}`}
                </span>
                <span style={{ fontFamily:MONO, fontSize:9, color:"#4A5268" }}>with {recruiter.name}</span>
              </div>
            )}
            <button onClick={()=>selectedSlot&&setStep(3)} style={{ width:"100%", marginTop:14, background:selectedSlot?`linear-gradient(135deg,${C.teal},#009970)`:"#1E2330", border:"none", borderRadius:10, padding:"14px 0", color:selectedSlot?"#07080A":"#2A3040", fontFamily:COND, fontSize:15, fontWeight:700, letterSpacing:"0.08em", cursor:selectedSlot?"pointer":"not-allowed" }}>
              CONFIRM BOOKING
            </button>
          </div>
        )}

        {/* Step 3: Confirmation */}
        {step===3 && (
          <div style={{ flex:1, display:"flex", flexDirection:"column", alignItems:"center", justifyContent:"center", padding:"32px 28px", gap:16, textAlign:"center" }}>
            <div style={{ width:60, height:60, borderRadius:"50%", background:C.teal+"20", border:`2px solid ${C.teal}`, display:"flex", alignItems:"center", justifyContent:"center", fontSize:26 }}>✓</div>
            <div style={{ fontFamily:COND, fontSize:22, fontWeight:700, color:"#ECEEF4" }}>You're booked!</div>
            <div style={{ fontFamily:MONO, fontSize:11, color:"#4A5268", lineHeight:1.7, maxWidth:320 }}>
              A calendar invite has been sent to <span style={{ color:C.teal }}>{form.email||"your email"}</span>. We're excited to connect with you!
            </div>
            <div style={{ background:"#0D1F12", border:`1px solid ${C.teal}30`, borderRadius:8, padding:"12px 20px", fontFamily:MONO, fontSize:11, color:C.teal }}>
              {selectedSlot ? `${dayNames[days[+selectedSlot.split("-")[0]].getDay()]} ${monthNames[days[+selectedSlot.split("-")[0]].getMonth()]} ${days[+selectedSlot.split("-")[0]].getDate()} · ${times[+selectedSlot.split("-")[1]]}` : "Your selected time"}
            </div>
            <div style={{ fontFamily:MONO, fontSize:10, color:"#2A3040", marginTop:8 }}>— Revival Windows —</div>
          </div>
        )}
      </div>
    </div>
  );
}


// ── LEADERBOARD DATA ──────────────────────────────────────────────────────────
// Compute stats per recruiter from CANDIDATES
const buildLeaderboard = (candidates) => {
  const recs = ["James D.","Sarah M.","Peter N.","Eli W.","Logan P.","Hunter C.","Tanner B.","Cole M.","Mason F."];
  const stageOrder = ["lead","contacted","mtg1_sched","mtg1_done","mtg2_sched","mtg2_done","start_date","bootcamp_in","bootcamp_out","active","followup","lost"];
  const atOrPast = (stage, target) => stageOrder.indexOf(stage) >= stageOrder.indexOf(target);

  return recs.map(name => {
    const mine = candidates.filter(c => c.recruiter === name);
    const totalLeads       = mine.length;
    const contacted        = mine.filter(c => atOrPast(c.stage,"contacted")).length;
    const firstMeetings    = mine.filter(c => atOrPast(c.stage,"mtg1_sched")).length;
    const secondMeetings   = mine.filter(c => atOrPast(c.stage,"mtg2_sched")).length;
    const rwsd             = mine.filter(c => atOrPast(c.stage,"start_date")).length;
    const activeReps       = mine.filter(c => c.stage === "active").length;
    // simulate direct recruits & downline with a seed
    const seed = name.charCodeAt(0) + name.charCodeAt(name.length-1);
    const activeDirect     = Math.floor((seed % 5) + activeReps);
    const activeDownline   = activeDirect + Math.floor(seed % 8);
    const assignedRevenue  = activeDownline * 18400 + activeReps * 22600;
    const office           = RECRUITERS_LIST.find(r=>r.name===name)?.office ?? "—";
    return { name, office, totalLeads, contacted, firstMeetings, secondMeetings, rwsd, activeReps, activeDirect, activeDownline, assignedRevenue };
  });
};

// Avatar initials bubble
function Avatar({ name, size=48, rank }) {
  const initials = name.split(" ").map(w=>w[0]).join("").slice(0,2);
  const medalColors = {
    1: { ring:C.gold,    glow:C.gold+"50",    bg:"linear-gradient(135deg,#3A2800,#1A1000)" },
    2: { ring:"#A8B4C0", glow:"#A8B4C050",    bg:"linear-gradient(135deg,#1A2028,#0C1018)" },
    3: { ring:"#CD7F32", glow:"#CD7F3250",    bg:"linear-gradient(135deg,#2A1400,#180A00)" },
  };
  const mc = medalColors[rank] ?? { ring:C.borderL, glow:"transparent", bg:C.surface2 };
  return (
    <div style={{ width:size, height:size, borderRadius:"50%", background:mc.bg, border:`2.5px solid ${mc.ring}`, display:"flex", alignItems:"center", justifyContent:"center", boxShadow:`0 0 18px ${mc.glow}`, flexShrink:0 }}>
      <span style={{ fontFamily:COND, fontSize:size*0.35, fontWeight:700, color:mc.ring, letterSpacing:"0.04em" }}>{initials}</span>
    </div>
  );
}

// ── LEADERBOARD PAGE ──────────────────────────────────────────────────────────
const LB_COLS = [
  { key:"totalLeads",      label:"TOTAL LEADS",       short:"LEADS",  w:46, fmt:v=>v                       },
  { key:"contacted",       label:"CONTACTED",          short:"CONT",   w:42, fmt:v=>v                       },
  { key:"firstMeetings",   label:"1ST MEETING",        short:"1MTG",   w:42, fmt:v=>v                       },
  { key:"secondMeetings",  label:"2ND MEETING",        short:"2MTG",   w:42, fmt:v=>v                       },
  { key:"rwsd",            label:"RWSD",               short:"RWSD",   w:42, fmt:v=>v                       },
  { key:"activeReps",      label:"ACTIVE REPS",        short:"ACTIVE", w:38, fmt:v=>v                       },
  { key:"activeDirect",    label:"DIRECT RECRUITS",    short:"DIR",    w:36, fmt:v=>v                       },
  { key:"activeDownline",  label:"DOWNLINE",           short:"DWN",    w:40, fmt:v=>v                       },
  { key:"assignedRevenue", label:"ASSIGNED REVENUE",   short:"REV",    w:68, fmt:v=>"$"+v.toLocaleString()  },
];

function LeaderboardPage({ candidates, isLandscape }) {
  const [sortKey, setSortKey] = useState("assignedRevenue");
  const [sortDir, setSortDir] = useState(-1); // -1 = desc
  const [officeFilter, setOfficeFilter] = useState("All");

  const rows = buildLeaderboard(candidates);
  const filtered = officeFilter==="All" ? rows : rows.filter(r=>r.office===officeFilter);
  const sorted   = [...filtered].sort((a,b)=>(a[sortKey]-b[sortKey])*sortDir);

  const top3 = [...sorted].slice(0,3);
  const tog  = k => sortKey===k ? setSortDir(d=>-d) : (setSortKey(k), setSortDir(-1));

  const activeSortCol = LB_COLS.find(c=>c.key===sortKey);

  // Podium order: 2nd, 1st, 3rd
  const podium = top3.length >= 3
    ? [{ ...top3[1], rank:2 }, { ...top3[0], rank:1 }, { ...top3[2], rank:3 }]
    : top3.map((r,i)=>({...r,rank:i+1}));

  const medalLabel = { 1:"🥇", 2:"🥈", 3:"🥉" };

  return (
    <div style={{ flex:1, overflowY:"auto", padding:"14px 16px" }}>

      {/* Title */}
      <div style={{ marginBottom:10 }}>
        <div style={{ fontFamily:COND, fontSize:20, fontWeight:700, color:C.text, letterSpacing:"0.06em", lineHeight:1 }}>RECRUITING LEADERBOARD</div>
        <div style={{ fontFamily:MONO, fontSize:9, color:C.muted, marginTop:2 }}>
          Ranked by: <span style={{ color:C.gold }}>{activeSortCol?.label ?? sortKey}</span>
          {officeFilter!=="All" && <span> · Office: <span style={{ color:C.teal }}>{officeFilter}</span></span>}
        </div>
      </div>

      {/* Office filter pills */}
      <div style={{ display:"flex", gap:4, marginBottom:10 }}>
        {["All","Orem","Boise","Phoenix"].map(o=>(
          <button key={o} onClick={()=>setOfficeFilter(o)} style={{ fontFamily:COND, fontSize:10, fontWeight:700, letterSpacing:"0.06em", padding:"3px 10px", borderRadius:4, cursor:"pointer", border:`1px solid ${officeFilter===o?C.gold+"50":C.border}`, background:officeFilter===o?C.gold+"15":"transparent", color:officeFilter===o?C.gold:C.muted }}>
            {o==="All"?"ALL":o.toUpperCase()}
          </button>
        ))}
      </div>

      {/* Hero podium — row in landscape, column in portrait */}
      {podium.length >= 1 && (
        <div style={{
          background:`linear-gradient(135deg,${C.surface2},${C.surface})`,
          border:`1px solid ${C.borderL}`, borderRadius:8,
          padding: isLandscape ? "8px 10px" : "8px 6px",
          marginBottom:10,
          display:"flex",
          flexDirection: isLandscape ? "row" : "column",
          gap: isLandscape ? 12 : 6,
          alignItems: isLandscape ? "stretch" : undefined,
        }}>
          {/* Landscape: 2nd | 1st | 3rd podium order. Portrait: 1st, 2nd, 3rd stacked */}
          {(isLandscape
            ? [podium.find(p=>p.rank===2), podium.find(p=>p.rank===1), podium.find(p=>p.rank===3)]
            : [podium.find(p=>p.rank===1), podium.find(p=>p.rank===2), podium.find(p=>p.rank===3)]
          ).filter(Boolean).map((rep)=>{
            const mc = rep.rank===1 ? { ring:C.gold } : rep.rank===2 ? { ring:"#A8B4C0" } : { ring:"#CD7F32" };
            const is1st = rep.rank===1;
            return (
              <div key={rep.rank} style={{
                display:"flex",
                flexDirection: isLandscape ? "column" : "row",
                alignItems:"center",
                gap: isLandscape ? 5 : 8,
                padding: isLandscape ? "10px 10px" : "6px 10px",
                background: is1st ? mc.ring+"14" : mc.ring+"08",
                border:`1px solid ${mc.ring}${is1st?"45":"25"}`,
                borderRadius:7,
                flex: isLandscape ? 1 : undefined,
                textAlign: isLandscape ? "center" : undefined,
                boxShadow: isLandscape && is1st ? `0 0 16px ${mc.ring}18` : undefined,
              }}>
                <span style={{ fontSize: isLandscape ? (is1st?20:16) : (is1st?16:13), flexShrink:0, lineHeight:1 }}>{medalLabel[rep.rank]}</span>
                <Avatar name={rep.name} size={isLandscape ? (is1st?36:28) : (is1st?28:24)} rank={rep.rank}/>
                <div style={{ minWidth:0, flex: isLandscape ? undefined : 1 }}>
                  <div style={{ fontFamily:COND, fontSize:isLandscape?(is1st?13:11):(is1st?13:11), fontWeight:700, color:mc.ring, letterSpacing:"0.04em", overflow:"hidden", textOverflow:"ellipsis", whiteSpace:"nowrap" }}>{rep.name}</div>
                  <div style={{ fontFamily:MONO, fontSize:7, color:C.muted }}>{rep.office}</div>
                </div>
                <div style={{ textAlign: isLandscape ? "center" : "right", flexShrink:0 }}>
                  <div style={{ fontFamily:COND, fontSize:isLandscape?(is1st?17:14):(is1st?15:12), fontWeight:700, color:mc.ring, lineHeight:1 }}>{activeSortCol?.fmt(rep[sortKey]) ?? rep[sortKey]}</div>
                  <div style={{ fontFamily:MONO, fontSize:7, color:C.muted, letterSpacing:"0.06em" }}>{activeSortCol?.short}</div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* List table — horizontally scrollable in portrait, fills width in landscape */}
      <div style={{ overflowX: isLandscape ? "visible" : "auto" }}>
      <div style={{ background:C.surface, border:`1px solid ${C.border}`, borderRadius:8, overflow:"hidden", minWidth: isLandscape ? "unset" : 534, width: isLandscape ? "100%" : "auto" }}>
        {/* Header */}
        <div style={{ display:"flex", background:C.surface2, borderBottom:`1px solid ${C.border}`, width:"100%" }}>
          <div style={{ width:isLandscape?"3%":28, flexShrink:0, padding:"6px 4px", fontFamily:MONO, fontSize:8, color:C.muted, borderRight:`1px solid ${C.border}`, textAlign:"center" }}>#</div>
          <div style={{ width:isLandscape?"15%":110, flexShrink:0, padding:"6px 8px", fontFamily:MONO, fontSize:8, color:C.muted, letterSpacing:"0.08em", borderRight:`1px solid ${C.border}` }}>NAME</div>
          {LB_COLS.map(col=>(
            <div key={col.key} onClick={()=>tog(col.key)}
              style={{ flex:isLandscape?1:undefined, width:isLandscape?"auto":col.w, minWidth:isLandscape?"0":col.w, padding:"6px 6px", cursor:"pointer", fontFamily:MONO, fontSize:isLandscape?9:7, fontWeight:600, color:sortKey===col.key?C.gold:C.muted, letterSpacing:"0.06em", display:"flex", alignItems:"center", justifyContent:"center", gap:2, borderRight:`1px solid ${C.border}`, userSelect:"none", whiteSpace:"nowrap", textAlign:"center" }}>
              {isLandscape ? col.label : col.short}{sortKey===col.key && <span style={{ fontSize:7 }}>{sortDir===-1?"↓":"↑"}</span>}
            </div>
          ))}
        </div>
        {/* Rows */}
        {sorted.map((rep,i)=>{
          const isTop = i < 3;
          const medalColors3 = ["#C8932A","#A8B4C0","#CD7F32"];
          const rankColor = isTop ? medalColors3[i] : C.muted;
          return (
            <div key={rep.name} style={{ display:"flex", alignItems:"stretch", background: i%2===0?C.surface:C.surface2, borderBottom:`1px solid ${C.border}`, width:"100%" }}
              onMouseEnter={e=>e.currentTarget.style.background=C.surface3}
              onMouseLeave={e=>e.currentTarget.style.background=i%2===0?C.surface:C.surface2}
            >
              <div style={{ width:isLandscape?"3%":28, flexShrink:0, padding:"7px 4px", borderRight:`1px solid ${C.border}`, display:"flex", alignItems:"center", justifyContent:"center" }}>
                <span style={{ fontFamily:MONO, fontSize:10, fontWeight:700, color:rankColor }}>{i+1}</span>
              </div>
              <div style={{ width:isLandscape?"15%":110, flexShrink:0, padding:"7px 8px", borderRight:`1px solid ${C.border}`, display:"flex", alignItems:"center", gap:6 }}>
                <Avatar name={rep.name} size={isLandscape?26:20} rank={i+1}/>
                <div style={{ minWidth:0 }}>
                  <div style={{ fontFamily:COND, fontSize:isLandscape?13:11, fontWeight:700, color:C.text, letterSpacing:"0.02em", whiteSpace:"nowrap", overflow:"hidden", textOverflow:"ellipsis" }}>{rep.name}</div>
                  <div style={{ fontFamily:MONO, fontSize:isLandscape?9:7, color:C.muted }}>{rep.office}</div>
                </div>
              </div>
              {LB_COLS.map(col=>{
                const val = rep[col.key];
                const isSort = col.key===sortKey;
                const isRev  = col.key==="assignedRevenue";
                return (
                  <div key={col.key} style={{ flex:isLandscape?1:undefined, width:isLandscape?"auto":col.w, minWidth:isLandscape?"0":col.w, padding:"7px 6px", borderRight:`1px solid ${C.border}`, display:"flex", alignItems:"center", justifyContent:"center" }}>
                    <span style={{ fontFamily: isRev?MONO:COND, fontSize: isRev?(isLandscape?11:8):(isLandscape?16:13), fontWeight:700, color: isSort?C.goldL:C.text, letterSpacing:"0.01em" }}>
                      {col.fmt(val)}
                    </span>
                  </div>
                );
              })}
            </div>
          );
        })}
      </div>
      </div>
    </div>
  );
}


// ── MESSAGING CENTER DATA ─────────────────────────────────────────────────────
const MERGE_FIELDS = ["<name>","<recruiter>","<stage>","<office>","<date>"];
const SCHED_LINK_TAG = "<sched_link>";

// ─── SCHEDULING LINK INFO MODAL ───────────────────────────────────────────────
function SchedLinkInfoModal({ onClose, onInsert }) {
  const [tab, setTab] = useState("how"); // "how" | "setup"
  const exUrl = `https://cal.revival.app/andrew?name=Jordan+Hale&phone=6025550391&ref=SarahM`;
  return (
    <div onClick={onClose} style={{ position:"fixed", inset:0, background:"rgba(0,0,0,0.88)", zIndex:700, display:"flex", alignItems:"center", justifyContent:"center", padding:20 }}>
      <div onClick={e=>e.stopPropagation()} style={{ width:"min(500px,96vw)", background:C.surface, border:`1px solid ${C.borderL}`, borderRadius:14, overflow:"hidden", boxShadow:`0 40px 100px rgba(0,0,0,0.9), 0 0 0 1px ${C.teal}22` }}>

        {/* Header */}
        <div style={{ padding:"14px 20px", borderBottom:`1px solid ${C.border}`, background:C.surface2, display:"flex", alignItems:"center", gap:10 }}>
          <span style={{ fontSize:20 }}>📅</span>
          <div style={{ flex:1 }}>
            <div style={{ fontFamily:COND, fontSize:17, fontWeight:700, color:C.text, letterSpacing:"0.05em", lineHeight:1 }}>SMART SCHEDULING LINK</div>
            <div style={{ fontFamily:MONO, fontSize:9, color:C.teal, marginTop:2 }}>Pre-filled · Phone-tracked · Google Calendar auto-populates</div>
          </div>
          <button onClick={onClose} style={{ background:"transparent", border:`1px solid ${C.border}`, borderRadius:6, width:44, height:44, color:C.muted, cursor:"pointer", fontSize:16 }} aria-label="Close">×</button>
        </div>

        {/* Tabs */}
        <div style={{ display:"flex", borderBottom:`1px solid ${C.border}`, background:C.surface2 }}>
          {[["how","HOW IT WORKS"],["setup","SETUP GUIDE"]].map(([id,label])=>(
            <button key={id} onClick={()=>setTab(id)} style={{ flex:1, padding:"8px 0", background:"transparent", border:"none", borderBottom:`2px solid ${tab===id?C.teal:"transparent"}`, color:tab===id?C.teal:C.muted, fontFamily:COND, fontSize:11, fontWeight:700, letterSpacing:"0.08em", cursor:"pointer", transition:"color 0.15s" }}>{label}</button>
          ))}
        </div>

        <div style={{ padding:20, display:"flex", flexDirection:"column", gap:14, maxHeight:"65vh", overflowY:"auto" }}>
          {tab==="how" ? (
            <>
              <div style={{ background:C.surface2, border:`1px solid ${C.teal}28`, borderRadius:8, padding:14 }}>
                <div style={{ fontFamily:MONO, fontSize:9, color:C.teal, letterSpacing:"0.1em", marginBottom:6 }}>WHAT THIS DOES</div>
                <div style={{ fontFamily:MONO, fontSize:11, color:C.text, lineHeight:1.7 }}>
                  When you insert <span style={{ color:C.teal, background:C.teal+"15", padding:"1px 6px", borderRadius:3 }}>&lt;sched_link&gt;</span>, each candidate gets a <strong style={{ color:C.text }}>unique URL</strong> with their name and phone baked in. When they book, your Google Calendar event auto-fills with their name.
                </div>
              </div>

              <div style={{ display:"flex", flexDirection:"column", gap:10 }}>
                {[
                  { icon:'🔗', color:C.teal,  title:'Pre-filled booking page', desc:'Opens your Cal.com/Calendly with their name already typed in — one tap to pick a time.' },
                  { icon:'📱', color:C.gold,  title:'Tracked by phone number', desc:'No login required. The phone number in the URL matches your CRM record — we always know who scheduled.' },
                  { icon:'📆', color:"#7B9CF0", title:'Google Calendar auto-pop', desc:'A webhook fires on confirmation and creates a calendar event: candidate name, phone, and your recruiter.' },
                  { icon:'⚡', color:"#E87D4B", title:'Pipeline advances automatically', desc:'Booking moves the candidate to 1st Mtg Scheduled — no manual update needed.' },
                ].map(item=>(
                  <div key={item.title} style={{ display:"flex", gap:12, alignItems:"flex-start", padding:"10px 12px", background:C.surface2, border:`1px solid ${item.color}18`, borderRadius:7 }}>
                    <span style={{ fontSize:18, flexShrink:0, marginTop:1 }}>{item.icon}</span>
                    <div>
                      <div style={{ fontFamily:COND, fontSize:13, fontWeight:700, color:item.color, letterSpacing:"0.03em", marginBottom:3 }}>{item.title}</div>
                      <div style={{ fontFamily:MONO, fontSize:10, color:C.muted, lineHeight:1.6 }}>{item.desc}</div>
                    </div>
                  </div>
                ))}
              </div>

              <div>
                <div style={{ fontFamily:MONO, fontSize:9, color:C.muted, letterSpacing:"0.1em", marginBottom:6 }}>EXAMPLE GENERATED LINK</div>
                <div style={{ background:"#0A0C10", border:`1px solid ${C.border}`, borderRadius:6, padding:"10px 14px", fontFamily:MONO, fontSize:9, color:C.teal, lineHeight:1.8, wordBreak:"break-all" }}>
                  {'https://cal.revival.app/'}<span style={{ color:C.gold }}>andrew</span>{'?name='}<span style={{ color:"#7B9CF0" }}>Jordan+Hale</span>{'&phone='}<span style={{ color:"#4EBF8F" }}>6025550391</span>{'&ref='}<span style={{ color:C.muted }}>SarahM</span>
                </div>
              </div>

              <div style={{ background:C.gold+"0D", border:`1px solid ${C.gold}28`, borderRadius:6, padding:"10px 14px" }}>
                <div style={{ fontFamily:MONO, fontSize:10, color:C.gold, lineHeight:1.6 }}>
                  <strong>Yes — fully possible.</strong> Click "SETUP GUIDE" for exact steps. Takes about 20 min to wire up end-to-end.
                </div>
              </div>
            </>
          ) : (
            <>
              <div style={{ fontFamily:MONO, fontSize:10, color:C.muted, lineHeight:1.7 }}>
                Three pieces need to be connected: your <strong style={{ color:C.text }}>booking page</strong>, a <strong style={{ color:C.text }}>webhook</strong>, and <strong style={{ color:C.text }}>Google Calendar</strong>.
              </div>
              {[
                {
                  num:"1", color:C.teal, title:"Set up Cal.com (free)",
                  steps:[
                    "Create a free account at cal.com",
                    "Create an Event Type: \"Revival Recruiting Interview\"",
                    "Connect your Google Calendar in Cal.com settings",
                    "In Advanced settings, enable \"Add to Google Calendar\" — events auto-appear with the title you set",
                  ]
                },
                {
                  num:"2", color:"#7B9CF0", title:"Enable pre-filled name + phone",
                  steps:[
                    "In your Cal.com event, go to Advanced → Pre-fill fields",
                    "Map ?name= to the Name field and ?phone= to the Phone field",
                    "Candidates open the link and see their info already filled in",
                    "The ?ref= param identifies which recruiter sent the link",
                  ]
                },
                {
                  num:"3", color:C.gold, title:"Wire the Google Calendar webhook",
                  steps:[
                    "In Cal.com → Developer → Webhooks, create a new webhook",
                    "Trigger: BOOKING_CREATED. Point it to Make.com or Zapier",
                    "In Make/Zapier: parse the phone number from the booking payload",
                    "Create a Google Calendar event with the candidate's name in the title",
                    "Optionally: call the Revival API to advance the candidate to 1st Mtg Scheduled",
                  ]
                },
              ].map(section=>(
                <div key={section.num} style={{ background:C.surface2, border:`1px solid ${section.color}25`, borderRadius:8, padding:14 }}>
                  <div style={{ display:"flex", alignItems:"center", gap:10, marginBottom:10 }}>
                    <div style={{ width:24, height:24, borderRadius:"50%", background:section.color, display:"flex", alignItems:"center", justifyContent:"center", fontFamily:MONO, fontSize:11, fontWeight:700, color:"#07080A", flexShrink:0 }}>{section.num}</div>
                    <div style={{ fontFamily:COND, fontSize:13, fontWeight:700, color:section.color, letterSpacing:"0.04em" }}>{section.title}</div>
                  </div>
                  <div style={{ display:"flex", flexDirection:"column", gap:6 }}>
                    {section.steps.map((step,i)=>(
                      <div key={i} style={{ display:"flex", gap:8, alignItems:"flex-start" }}>
                        <span style={{ fontFamily:MONO, fontSize:9, color:section.color, flexShrink:0, marginTop:1 }}>{i+1}.</span>
                        <span style={{ fontFamily:MONO, fontSize:10, color:C.text, lineHeight:1.6 }}>{step}</span>
                      </div>
                    ))}
                  </div>
                </div>
              ))}
              <div style={{ background:C.surface2, border:`1px solid ${C.borderL}`, borderRadius:6, padding:"10px 14px" }}>
                <div style={{ fontFamily:MONO, fontSize:9, color:C.muted, lineHeight:1.7 }}>
                  <strong style={{ color:C.text }}>Total setup time: ~20 min.</strong> Cal.com + Make.com (both free tiers work). No custom code needed — just webhook config.
                </div>
              </div>
            </>
          )}

          <button onClick={()=>{ onInsert && onInsert(SCHED_LINK_TAG); onClose(); }} style={{ background:`linear-gradient(135deg,${C.teal},#009970)`, border:"none", borderRadius:8, padding:"12px 0", color:"#07080A", fontFamily:COND, fontSize:13, fontWeight:700, letterSpacing:"0.08em", cursor:"pointer", boxShadow:`0 4px 20px ${C.teal}35` }}>
            📅 INSERT SCHEDULING LINK
          </button>
        </div>
      </div>
    </div>
  );
}

const DELAY_OPTIONS = ["Immediately","1 day after enrolling","3 days after enrolling","7 days after enrolling","1 day after last message","3 days after last message","7 days after last message","1 day after stage change","3 days after stage change","Specific day of week"];
const CONDITION_OPTIONS = ["Always send","No reply after 1 day","No reply after 3 days","No reply after 7 days","Candidate replied","Candidate reached Lead","Candidate reached Contacted","Candidate reached 1st Mtg Scheduled","Candidate reached Active"];

const INIT_CAMPAIGNS = [
  {
    id:1, name:"Topgolf Invite List", active:true, type:"Text",
    enrolled: [
      { id:1, name:"John Whitaker",  stage:"Lead",             timeEnrolled:"Feb 14, 2026", office:"Orem",    recruiter:"James D.", source:"Network"          },
      { id:7, name:"Jordan Hale",    stage:"Contacted",        timeEnrolled:"Feb 10, 2026", office:"Phoenix", recruiter:"Sarah M.", source:"Referral"         },
      { id:14,name:"Garrett Shaw",   stage:"1st Mtg Complete", timeEnrolled:"Feb 2, 2026",  office:"Orem",    recruiter:"James D.", source:"Referral"         },
    ],
    cadence: [
      { id:1, text:"Hey <name>! We're hosting an exclusive Topgolf event for top candidates — would love to have you join us. Interested?", delay:"Immediately", condition:"Always send" },
      { id:2, text:"<name>, just wanted to follow up on the Topgolf invite. It's going to be a great time and a great opportunity. Let me know 🏌️", delay:"3 days after last message", condition:"No reply after 3 days" },
      { id:3, text:"Last chance to RSVP for Topgolf, <name>! Spots are filling up fast. Reply YES to claim yours.", delay:"3 days after last message", condition:"No reply after 3 days" },
    ],
  },
  {
    id:2, name:"Summer Trainings", active:true, type:"Text",
    enrolled: [
      { id:11,name:"Brody Larsen",   stage:"1st Mtg Scheduled",timeEnrolled:"Feb 6, 2026",  office:"Orem",    recruiter:"James D.", source:"Referral"         },
      { id:7, name:"Jordan Hale",    stage:"Contacted",        timeEnrolled:"Feb 10, 2026", office:"Phoenix", recruiter:"Sarah M.", source:"Referral"         },
      { id:14,name:"Garrett Shaw",   stage:"1st Mtg Complete", timeEnrolled:"Feb 2, 2026",  office:"Orem",    recruiter:"James D.", source:"Referral"         },
    ],
    cadence: [
      { id:1, text:"Hey <name>! <recruiter> here. We've got an incredible summer training program starting soon — the guys who go through it absolutely crush it. Worth a quick chat?", delay:"Immediately", condition:"Always send" },
      { id:2, text:"<name>, checking back in on the summer training opportunity. It's the best way to hit the ground running. What does your schedule look like this week?", delay:"7 days after last message", condition:"No reply after 7 days" },
    ],
  },
  {
    id:3, name:"Lost - Quarterly Follow-Up", active:true, type:"Text",
    enrolled: [
      { id:24,name:"Jake Norris",    stage:"Lost",             timeEnrolled:"Feb 5, 2026",  office:"Boise",   recruiter:"Peter N.", source:"Other"            },
    ],
    cadence: [
      { id:1, text:"Hey <name>! It's been a few months — hope you're doing well. Wanted to reach back out about the opportunity with Revival. A lot has changed and I think you'd love it. Open to a quick catch-up?", delay:"Immediately", condition:"Always send" },
      { id:2, text:"<name>, just following up one more time. The team is doing incredibly well this season. If you ever want to revisit, the door is always open.", delay:"7 days after last message", condition:"No reply after 7 days" },
    ],
  },
];

// ── CADENCE MODAL ─────────────────────────────────────────────────────────────
function CadenceModal({ campaign, onClose }) {
  const [steps, setSteps] = useState(campaign.cadence.map(s=>({...s})));
  const scrollRef = useRef(null);
  const [showSchedInfo, setShowSchedInfo] = useState(false);

  const addStep = () => {
    const newStep = { id: Date.now(), text:"", delay:"3 days after last message", condition:"No reply after 3 days" };
    setSteps(prev=>[...prev, newStep]);
    setTimeout(()=>scrollRef.current?.scrollTo({ left:99999, behavior:"smooth" }), 50);
  };

  const updateStep = (id, field, val) => setSteps(prev=>prev.map(s=>s.id===id?{...s,[field]:val}:s));
  const removeStep = (id) => setSteps(prev=>prev.filter(s=>s.id!==id));

  const insertMerge = (stepId, field, merge) => {
    setSteps(prev=>prev.map(s=>{
      if (s.id!==stepId) return s;
      return { ...s, [field]: s[field] + merge };
    }));
  };

  return (
    <>
    <div onClick={onClose} style={{ position:"fixed", top:0, right:0, bottom:0, left:ML(), background:"rgba(0,0,0,0.8)", zIndex:400, display:"flex", alignItems:"center", justifyContent:"center", padding:24 }}>
      <div onClick={e=>e.stopPropagation()} style={{ width:"min(960px,96vw)", maxHeight:"82vh", background:C.surface, border:`1px solid ${C.borderL}`, borderRadius:12, display:"flex", flexDirection:"column", overflow:"hidden", boxShadow:`0 32px 80px rgba(0,0,0,0.8)` }}>

        {/* Header */}
        <div style={{ padding:"14px 20px", borderBottom:`1px solid ${C.border}`, background:C.surface2, display:"flex", alignItems:"center", gap:12, flexShrink:0 }}>
          <div style={{ flex:1 }}>
            <div style={{ fontFamily:COND, fontSize:18, fontWeight:700, color:C.text, letterSpacing:"0.05em" }}>CADENCE · {campaign.name.toUpperCase()}</div>
            <div style={{ fontFamily:MONO, fontSize:9, color:C.muted, marginTop:2 }}>{steps.length} steps · {campaign.type}</div>
          </div>
          <button onClick={onClose} style={{ background:"transparent", border:`1px solid ${C.border}`, borderRadius:6, width:44, height:44, color:C.muted, cursor:"pointer", fontSize:16 }} aria-label="Close">×</button>
        </div>

        {/* Scrollable steps */}
        <div ref={scrollRef} style={{ flex:1, overflowX:"auto", overflowY:"hidden", padding:"20px 20px 0", display:"flex", gap:14, alignItems:"flex-start" }}>
          {steps.map((step, idx)=>(
            <div key={step.id} style={{ minWidth:280, maxWidth:280, background:C.surface2, border:`1px solid ${C.border}`, borderRadius:10, padding:14, display:"flex", flexDirection:"column", gap:10, flexShrink:0 }}>
              {/* Step number + delete */}
              <div style={{ display:"flex", alignItems:"center", justifyContent:"space-between" }}>
                <div style={{ display:"flex", alignItems:"center", gap:8 }}>
                  <div style={{ width:22, height:22, borderRadius:"50%", background:C.gold+"20", border:`1px solid ${C.gold}40`, display:"flex", alignItems:"center", justifyContent:"center" }}>
                    <span style={{ fontFamily:MONO, fontSize:10, fontWeight:700, color:C.gold }}>{idx+1}</span>
                  </div>
                  <span style={{ fontFamily:COND, fontSize:11, fontWeight:700, color:C.muted, letterSpacing:"0.1em" }}>STEP {idx+1}</span>
                </div>
                {steps.length > 1 && (
                  <button onClick={()=>removeStep(step.id)} style={{ background:"transparent", border:"none", color:C.muted, cursor:"pointer", fontSize:14, padding:0 }} aria-label="Remove step">×</button>
                )}
              </div>

              {/* Text composer */}
              <div>
                <div style={{ fontFamily:MONO, fontSize:9, color:C.muted, letterSpacing:"0.1em", marginBottom:5 }}>MESSAGE</div>
                <textarea
                  value={step.text}
                  onChange={e=>updateStep(step.id,"text",e.target.value)}
                  placeholder="Write your message…"
                  style={{ width:"100%", minHeight:100, background:C.surface, border:`1px solid ${C.border}`, borderRadius:6, padding:"8px 10px", color:C.text, fontFamily:MONO, fontSize:10, resize:"vertical", outline:"none", lineHeight:1.5 }}
                />
                {/* Merge field chips + scheduling link */}
                <div style={{ display:"flex", flexWrap:"wrap", gap:4, marginTop:5, alignItems:"center" }}>
                  <span style={{ fontFamily:MONO, fontSize:8, color:C.dim, letterSpacing:"0.08em", marginRight:2 }}>INSERT:</span>
                  {MERGE_FIELDS.map(m=>(
                    <span key={m} onClick={()=>insertMerge(step.id,"text",m)} style={{ fontFamily:MONO, fontSize:9, color:C.teal, background:C.teal+"12", border:`1px solid ${C.teal}28`, padding:"2px 7px", borderRadius:4, cursor:"pointer", letterSpacing:"0.04em" }}>{m}</span>
                  ))}
                  <span onClick={()=>setShowSchedInfo({stepId:step.id})} title="Insert a personalized scheduling link — pre-filled with candidate's name, tracked by phone number" style={{ fontFamily:MONO, fontSize:9, color:"#07080A", background:`linear-gradient(135deg,${C.teal},#009970)`, border:"none", padding:"3px 9px", borderRadius:4, cursor:"pointer", letterSpacing:"0.04em", display:"flex", alignItems:"center", gap:4, fontWeight:700, boxShadow:`0 2px 8px ${C.teal}35` }}>📅 SCHED LINK</span>
                </div>
              </div>

              {/* Trigger */}
              <div style={{ background:C.surface, border:`1px solid ${C.border}`, borderRadius:7, padding:10 }}>
                <div style={{ fontFamily:MONO, fontSize:9, color:C.gold, letterSpacing:"0.1em", marginBottom:8 }}>⚡ TRIGGER</div>
                <div style={{ marginBottom:7 }}>
                  <div style={{ fontFamily:MONO, fontSize:8, color:C.muted, letterSpacing:"0.08em", marginBottom:4 }}>DELAY</div>
                  <select value={step.delay} onChange={e=>updateStep(step.id,"delay",e.target.value)} style={{ width:"100%", background:C.surface2, border:`1px solid ${C.border}`, borderRadius:4, padding:"5px 8px", color:C.text, fontFamily:MONO, fontSize:9, outline:"none", cursor:"pointer" }}>
                    {DELAY_OPTIONS.map(o=><option key={o} value={o}>{o}</option>)}
                  </select>
                </div>
                <div style={{ marginBottom:7 }}>
                  <div style={{ fontFamily:MONO, fontSize:8, color:C.muted, letterSpacing:"0.08em", marginBottom:4 }}>CONDITION</div>
                  <select value={step.condition} onChange={e=>updateStep(step.id,"condition",e.target.value)} style={{ width:"100%", background:C.surface2, border:`1px solid ${C.border}`, borderRadius:4, padding:"5px 8px", color:C.text, fontFamily:MONO, fontSize:9, outline:"none", cursor:"pointer" }}>
                    {CONDITION_OPTIONS.map(o=><option key={o} value={o}>{o}</option>)}
                  </select>
                </div>
                <div>
                  <div style={{ fontFamily:MONO, fontSize:8, color:C.muted, letterSpacing:"0.08em", marginBottom:4 }}>MANUAL SCHEDULING</div>
                  <select
                    value={step.scheduledAt ? "custom" : "disabled"}
                    onChange={e=>updateStep(step.id,"scheduledAt", e.target.value==="disabled" ? "" : new Date().toISOString().slice(0,16))}
                    style={{ width:"100%", background:C.surface2, border:`1px solid ${C.border}`, borderRadius:4, padding:"5px 8px", color: step.scheduledAt ? C.gold : C.text, fontFamily:MONO, fontSize:9, outline:"none", cursor:"pointer" }}
                  >
                    <option value="disabled">Disabled — use delay/condition</option>
                    <option value="custom">Set Specific Date & Time</option>
                  </select>
                  {step.scheduledAt && (
                    <div style={{ marginTop:6 }}>
                      <input
                        type="datetime-local"
                        value={step.scheduledAt ?? ""}
                        onChange={e=>updateStep(step.id,"scheduledAt",e.target.value)}
                        style={{ width:"100%", background:C.surface2, border:`1px solid ${C.gold}50`, borderRadius:4, padding:"5px 8px", color:C.gold, fontFamily:MONO, fontSize:9, outline:"none", cursor:"pointer", colorScheme:"dark" }}
                      />
                      <div style={{ fontFamily:MONO, fontSize:8, color:C.gold, marginTop:3 }}>📅 {new Date(step.scheduledAt).toLocaleString("en-US",{month:"short",day:"numeric",year:"numeric",hour:"numeric",minute:"2-digit"})}</div>
                    </div>
                  )}
                </div>
              </div>
            </div>
          ))}

          {/* Add step button */}
          <div onClick={addStep} style={{ minWidth:180, height:200, border:`2px dashed ${C.dim}`, borderRadius:10, display:"flex", flexDirection:"column", alignItems:"center", justifyContent:"center", gap:8, cursor:"pointer", flexShrink:0, color:C.muted }}
            onMouseEnter={e=>{e.currentTarget.style.borderColor=C.gold;e.currentTarget.style.color=C.gold;}}
            onMouseLeave={e=>{e.currentTarget.style.borderColor=C.dim;e.currentTarget.style.color=C.muted;}}>
            <span style={{ fontSize:22, lineHeight:1 }}>+</span>
            <span style={{ fontFamily:COND, fontSize:12, fontWeight:700, letterSpacing:"0.1em" }}>ADD TO SEQUENCE</span>
          </div>
        </div>

        {/* Footer */}
        <div style={{ padding:"14px 20px", borderTop:`1px solid ${C.border}`, display:"flex", justifyContent:"flex-end", gap:8, flexShrink:0 }}>
          <button onClick={onClose} style={{ background:"transparent", border:`1px solid ${C.border}`, borderRadius:6, padding:"0 16px", height:32, color:C.muted, fontFamily:COND, fontSize:11, fontWeight:700, letterSpacing:"0.07em", cursor:"pointer" }}>CANCEL</button>
          <button onClick={onClose} style={{ background:`linear-gradient(135deg,${C.goldL},${C.gold})`, border:"none", borderRadius:6, padding:"0 20px", height:32, color:"#07080A", fontFamily:COND, fontSize:11, fontWeight:700, letterSpacing:"0.07em", cursor:"pointer" }}>SAVE CADENCE</button>
        </div>
      </div>
    </div>
    {showSchedInfo && <SchedLinkInfoModal onClose={()=>setShowSchedInfo(false)} onInsert={(tag)=>{ if(showSchedInfo?.stepId) insertMerge(showSchedInfo.stepId,"text",tag); }}/>}
    </>
  );
}

// ── ENROLLED CANDIDATES MODAL ─────────────────────────────────────────────────
function EnrolledCandidatesModal({ campaign, allCandidates, onClose, onSave }) {
  const [enrolled, setEnrolled] = useState(campaign.enrolled);
  const [isDirty, setIsDirty] = useState(false);
  const [showAdd, setShowAdd] = useState(false);
  const [selected, setSelected] = useState(new Set());
  const [addOffice, setAddOffice] = useState("All");
  const [addStage, setAddStage] = useState("All");
  const [sk, setSk] = useState("name");
  const [sd, setSd] = useState(1);
  const [toast, setToast] = useState(null); // { msg, color }

  const showToast = (msg, color=C.teal) => {
    setToast({ msg, color });
    setTimeout(() => setToast(null), 2800);
  };

  const enrolled_ids = new Set(enrolled.map(e=>e.id));
  const available = allCandidates.filter(c=>!enrolled_ids.has(c.id));

  const filtered = available.filter(c=>{
    if (addOffice!=="All" && c.location!==addOffice) return false;
    const stageMeta = STAGES.find(s=>s.id===c.stage);
    if (addStage!=="All" && stageMeta?.label!==addStage) return false;
    return true;
  });

  const toggleSel = (id) => setSelected(prev=>{ const n=new Set(prev); n.has(id)?n.delete(id):n.add(id); return n; });
  const toggleAll = () => {
    if (selected.size===filtered.length) setSelected(new Set());
    else setSelected(new Set(filtered.map(c=>c.id)));
  };

  const saveSelected = () => {
    const toAdd = filtered.filter(c=>selected.has(c.id));
    const n = toAdd.length;
    const now = new Date().toLocaleDateString("en-US",{month:"short",day:"numeric",year:"numeric"});
    setEnrolled(prev=>[...prev, ...toAdd.map(c=>({
      id:c.id, name:c.name, stage:STAGES.find(s=>s.id===c.stage)?.label??"—",
      timeEnrolled:now, office:c.location, recruiter:c.recruiter, source:c.source
    }))]);
    setSelected(new Set());
    setShowAdd(false);
    setIsDirty(true);
    showToast(`✓ ${n} candidate${n!==1?"s":""} added — tap SAVE CHANGES to confirm`);
  };

  const removeEnrolled = (id) => { setEnrolled(prev=>prev.filter(e=>e.id!==id)); setIsDirty(true); };

  const handleSave = () => { onSave && onSave(enrolled); showToast("✓ Campaign saved!", C.gold); setTimeout(onClose, 700); };

  const tog = k => sk===k ? setSd(d=>-d) : (setSk(k), setSd(1));
  const sorted = [...enrolled].sort((a,b)=>{
    const av=a[sk]??"", bv=b[sk]??"";
    return typeof av==="number" ? (av-bv)*sd : av<bv?-sd:av>bv?sd:0;
  });

  const ECOLS = [
    { key:"name",         label:"NAME",     w:140 },
    { key:"stage",        label:"STAGE",    w:110 },
    { key:"timeEnrolled", label:"ENROLLED", w:110 },
    { key:"office",       label:"OFFICE",   w:76  },
    { key:"recruiter",    label:"REP",      w:90  },
    { key:"source",       label:"SRC",      w:80  },
  ];

  const offices = ["All","Orem","Boise","Phoenix"];
  const stageLabels = ["All", ...STAGES.map(s=>s.label)];

  return (
    <div onClick={onClose} style={{ position:"fixed", top:0, right:0, bottom:0, left:0, background:"rgba(0,0,0,0.8)", zIndex:4000, display:"flex", alignItems:"center", justifyContent:"center", padding:12 }}>
      <div onClick={e=>e.stopPropagation()} style={{ width:"min(860px,98vw)", maxHeight:"90vh", background:C.surface, border:`1px solid ${C.borderL}`, borderRadius:12, display:"flex", flexDirection:"column", overflow:"hidden", boxShadow:`0 32px 80px rgba(0,0,0,0.8)`, position:"relative" }}>

        {/* Toast notification */}
        {toast && (
          <div style={{ position:"absolute", top:12, left:"50%", transform:"translateX(-50%)", background:toast.color, color:"#07080A", fontFamily:COND, fontSize:12, fontWeight:700, letterSpacing:"0.06em", padding:"8px 18px", borderRadius:20, zIndex:10, whiteSpace:"nowrap", boxShadow:`0 8px 24px ${toast.color}50`, pointerEvents:"none" }}>
            {toast.msg}
          </div>
        )}

        {/* Header */}
        <div style={{ padding:"12px 16px", borderBottom:`1px solid ${C.border}`, background:C.surface2, display:"flex", alignItems:"center", gap:10, flexShrink:0 }}>
          <div style={{ flex:1, minWidth:0 }}>
            <div style={{ fontFamily:COND, fontSize:16, fontWeight:700, color:C.text, letterSpacing:"0.05em", overflow:"hidden", textOverflow:"ellipsis", whiteSpace:"nowrap" }}>ENROLLED · {campaign.name.toUpperCase()}</div>
            <div style={{ fontFamily:MONO, fontSize:9, color:C.muted, marginTop:1 }}>{enrolled.length} enrolled</div>
          </div>
          <button onClick={()=>{ setShowAdd(v=>!v); setSelected(new Set()); }} style={{ background:showAdd?C.teal+"18":"transparent", border:`1px solid ${showAdd?C.teal+"50":C.border}`, borderRadius:6, padding:"0 12px", height:28, color:showAdd?C.teal:C.muted, fontFamily:COND, fontSize:10, fontWeight:700, letterSpacing:"0.07em", cursor:"pointer", flexShrink:0 }}>+ ADD</button>
          <button onClick={onClose} style={{ background:"transparent", border:`1px solid ${C.border}`, borderRadius:6, width:44, height:44, color:C.muted, cursor:"pointer", fontSize:14, flexShrink:0 }} aria-label="Close">×</button>
        </div>

        {/* ── ADD CANDIDATES PANEL ── */}
        {showAdd && (
          <div style={{ borderBottom:`1px solid ${C.border}`, background:C.surface2, display:"flex", flexDirection:"column", maxHeight:"55%", flexShrink:0 }}>
            {/* Filter bar */}
            <div style={{ padding:"10px 14px 8px", display:"flex", alignItems:"center", gap:8, flexWrap:"wrap", borderBottom:`1px solid ${C.border}` }}>
              <span style={{ fontFamily:MONO, fontSize:9, color:C.muted, letterSpacing:"0.1em", marginRight:4 }}>FILTER:</span>
              <div style={{ display:"flex", gap:4 }}>
                {offices.map(o=>(
                  <button key={o} onClick={()=>setAddOffice(o)} style={{ fontFamily:COND, fontSize:10, fontWeight:700, padding:"2px 8px", borderRadius:4, cursor:"pointer", border:`1px solid ${addOffice===o?C.teal+"50":C.border}`, background:addOffice===o?C.teal+"15":"transparent", color:addOffice===o?C.teal:C.muted }}>{o}</button>
                ))}
              </div>
              <div style={{ display:"flex", gap:4, flexWrap:"wrap" }}>
                {["All","Lead","Contacted","1st Mtg Scheduled","Active","Lost"].map(s=>(
                  <button key={s} onClick={()=>setAddStage(s)} style={{ fontFamily:COND, fontSize:10, fontWeight:700, padding:"2px 8px", borderRadius:4, cursor:"pointer", border:`1px solid ${addStage===s?C.gold+"50":C.border}`, background:addStage===s?C.gold+"15":"transparent", color:addStage===s?C.gold:C.muted }}>{s==="All"?"All Stages":s}</button>
                ))}
              </div>
              <div style={{ marginLeft:"auto", flexShrink:0 }}>
                <span style={{ fontFamily:MONO, fontSize:9, color:C.muted }}>{filtered.length} candidates · {selected.size} selected</span>
              </div>
            </div>

            {/* Candidate list */}
            <div style={{ overflowY:"auto", flex:1 }}>
              {filtered.length===0 && <div style={{ padding:"14px 16px", fontFamily:MONO, fontSize:10, color:C.dim, fontStyle:"italic" }}>No candidates match filters</div>}
              {/* Select-all header */}
              {filtered.length>0 && (
                <div style={{ display:"flex", alignItems:"center", padding:"7px 14px", background:C.surface, borderBottom:`1px solid ${C.border}`, position:"sticky", top:0 }}>
                  <div onClick={toggleAll} style={{ width:16, height:16, borderRadius:3, border:`1.5px solid ${selected.size===filtered.length?C.teal:C.borderL}`, background:selected.size===filtered.length?C.teal:"transparent", cursor:"pointer", flexShrink:0, display:"flex", alignItems:"center", justifyContent:"center", marginRight:10 }}>
                    {selected.size===filtered.length && <span style={{ color:"#07080A", fontSize:10, fontWeight:700 }}>✓</span>}
                  </div>
                  <span style={{ fontFamily:MONO, fontSize:8, color:C.muted, letterSpacing:"0.1em" }}>SELECT ALL</span>
                  <span style={{ fontFamily:MONO, fontSize:8, color:C.muted, marginLeft:20 }}>NAME</span>
                  <span style={{ fontFamily:MONO, fontSize:8, color:C.muted, marginLeft:"auto", marginRight:80 }}>STAGE</span>
                  <span style={{ fontFamily:MONO, fontSize:8, color:C.muted, marginRight:20 }}>OFFICE</span>
                </div>
              )}
              {filtered.map((c,i)=>{
                const s = STAGES.find(x=>x.id===c.stage);
                const isSel = selected.has(c.id);
                return (
                  <div key={c.id} onClick={()=>toggleSel(c.id)} style={{ display:"flex", alignItems:"center", padding:"8px 14px", background: isSel?C.teal+"0A":i%2===0?C.surface2:C.surface, borderBottom:`1px solid ${C.border}`, cursor:"pointer" }}>
                    <div style={{ width:16, height:16, borderRadius:3, border:`1.5px solid ${isSel?C.teal:C.borderL}`, background:isSel?C.teal:"transparent", flexShrink:0, display:"flex", alignItems:"center", justifyContent:"center", marginRight:10 }}>
                      {isSel && <span style={{ color:"#07080A", fontSize:10, fontWeight:700 }}>✓</span>}
                    </div>
                    <span style={{ fontFamily:COND, fontSize:13, fontWeight:700, color:C.text, flex:1 }}>{c.name}</span>
                    <span style={{ fontFamily:MONO, fontSize:9, color:s?.color, marginLeft:12, width:110, flexShrink:0 }}>{s?.short}</span>
                    <span style={{ fontFamily:MONO, fontSize:9, color:C.muted, width:70, flexShrink:0 }}>{c.location}</span>
                    <span style={{ fontFamily:MONO, fontSize:9, color:C.muted, width:80, flexShrink:0, textAlign:"right" }}>{c.recruiter}</span>
                  </div>
                );
              })}
            </div>

            {/* Save bar */}
            <div style={{ padding:"10px 14px", borderTop:`1px solid ${C.border}`, display:"flex", justifyContent:"flex-end", gap:8, background:C.surface }}>
              <button onClick={()=>{ setShowAdd(false); setSelected(new Set()); }} style={{ background:"transparent", border:`1px solid ${C.border}`, borderRadius:6, padding:"0 14px", height:30, color:C.muted, fontFamily:COND, fontSize:11, fontWeight:700, cursor:"pointer" }}>CANCEL</button>
              <button onClick={saveSelected} disabled={selected.size===0} style={{ background:selected.size>0?`linear-gradient(135deg,${C.teal},#009970)`:"#1A1F28", border:"none", borderRadius:6, padding:"0 18px", height:30, color:selected.size>0?"#07080A":C.dim, fontFamily:COND, fontSize:11, fontWeight:700, cursor:selected.size>0?"pointer":"not-allowed" }}>
                ENROLL {selected.size>0?`${selected.size} CANDIDATES`:""}
              </button>
            </div>
          </div>
        )}

        {/* Enrolled table */}
        <div style={{ flex:1, overflow:"auto" }}>
          <div style={{ minWidth:606 }}>
            <div style={{ display:"flex", background:C.surface2, borderBottom:`1px solid ${C.border}`, position:"sticky", top:0 }}>
              {ECOLS.map(col=>(
                <div key={col.key} onClick={()=>tog(col.key)} style={{ width:col.w, minWidth:col.w, padding:"8px 10px", cursor:"pointer", fontFamily:MONO, fontSize:8, color:sk===col.key?C.gold:C.muted, letterSpacing:"0.1em", display:"flex", alignItems:"center", gap:3, borderRight:`1px solid ${C.border}`, userSelect:"none" }}>
                  {col.label}{sk===col.key&&<span>{sd===1?"↑":"↓"}</span>}
                </div>
              ))}
              <div style={{ width:34, flexShrink:0 }}/>
            </div>
            {sorted.map((e,i)=>{
              const stageMeta = STAGES.find(s=>s.label===e.stage);
              return (
                <div key={e.id} style={{ display:"flex", alignItems:"stretch", background:i%2===0?C.surface:C.surface2, borderBottom:`1px solid ${C.border}` }}>
                  {ECOLS.map(col=>(
                    <div key={col.key} style={{ width:col.w, minWidth:col.w, padding:"8px 10px", borderRight:`1px solid ${C.border}`, display:"flex", alignItems:"center" }}>
                      {col.key==="name"   && <span style={{ fontFamily:COND, fontSize:12, fontWeight:700, color:C.text }}>{e.name}</span>}
                      {col.key==="stage"  && <span style={{ display:"flex", alignItems:"center", gap:4 }}><span style={{ width:5, height:5, borderRadius:"50%", background:stageMeta?.color??C.muted, display:"inline-block", flexShrink:0 }}/><span style={{ fontFamily:MONO, fontSize:8, fontWeight:700, color:stageMeta?.color??C.muted }}>{stageMeta?.short??e.stage}</span></span>}
                      {col.key!=="name"&&col.key!=="stage" && <span style={{ fontFamily:MONO, fontSize:9, color:C.muted }}>{e[col.key]}</span>}
                    </div>
                  ))}
                  <div style={{ width:34, display:"flex", alignItems:"center", justifyContent:"center" }}>
                    <button onClick={()=>removeEnrolled(e.id)} style={{ background:"transparent", border:"none", color:C.muted, cursor:"pointer", fontSize:13, padding:0 }} title="Remove" aria-label="Remove from camp">×</button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* ── PERSISTENT FOOTER — save enrolled changes ── */}
        <div style={{ padding:"12px 16px", borderTop:`2px solid ${isDirty ? C.gold+"50" : C.border}`, background: isDirty ? C.gold+"06" : C.surface2, display:"flex", alignItems:"center", justifyContent:"space-between", flexShrink:0, transition:"all 0.2s" }}>
          <span style={{ fontFamily:MONO, fontSize:9, color: isDirty ? C.gold : C.dim }}>
            {isDirty ? "⚠ Unsaved changes — don't forget to save!" : `${enrolled.length} enrolled · no changes`}
          </span>
          <div style={{ display:"flex", gap:8 }}>
            <button onClick={onClose} style={{ background:"transparent", border:`1px solid ${C.border}`, borderRadius:6, padding:"0 14px", height:36, color:C.muted, fontFamily:COND, fontSize:11, fontWeight:700, cursor:"pointer" }}>
              {isDirty ? "DISCARD" : "CLOSE"}
            </button>
            <button onClick={isDirty ? handleSave : undefined} style={{
              background: isDirty ? `linear-gradient(135deg,${C.goldL},${C.gold})` : C.surface3,
              border: isDirty ? "none" : `1px solid ${C.borderL}`,
              borderRadius:6, padding:"0 24px", height:36,
              color: isDirty ? "#07080A" : C.muted,
              fontFamily:COND, fontSize:12, fontWeight:700, letterSpacing:"0.07em",
              cursor: isDirty ? "pointer" : "default",
              transition:"all 0.2s",
              boxShadow: isDirty ? `0 4px 20px ${C.gold}45` : "none",
              animation: isDirty ? "none" : undefined,
              outline: isDirty ? `2px solid ${C.gold}30` : "none",
              outlineOffset: 2,
            }}>
              ✓ SAVE CHANGES {isDirty && `(${enrolled.length})`}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

// ── MASS MESSAGE MODAL ────────────────────────────────────────────────────────
function MassMsgModal({ allCandidates, onClose }) {
  const [msgType, setMsgType] = useState("Text");
  const [recipients, setRecipients] = useState("All Candidates");
  const [body, setBody] = useState("");
  const [sent, setSent] = useState(false);
  const [showSchedInfo, setShowSchedInfo] = useState(false);

  const recipientGroups = ["All Candidates","Orem Office","Boise Office","Phoenix Office","Leads Only","Contacted+","Active Reps"];

  const insertMerge = (m) => setBody(prev=>prev+m);

  if (sent) return (
    <div onClick={onClose} style={{ position:"fixed", top:0, right:0, bottom:0, left:ML(), background:"rgba(0,0,0,0.8)", zIndex:400, display:"flex", alignItems:"center", justifyContent:"center", padding:24 }}>
      <div onClick={e=>e.stopPropagation()} style={{ width:420, background:C.surface, border:`1px solid ${C.borderL}`, borderRadius:12, padding:40, textAlign:"center", boxShadow:`0 32px 80px rgba(0,0,0,0.8)` }}>
        <div style={{ fontSize:40, marginBottom:12 }}>✓</div>
        <div style={{ fontFamily:COND, fontSize:20, fontWeight:700, color:C.teal, letterSpacing:"0.06em", marginBottom:8 }}>MESSAGE SENT</div>
        <div style={{ fontFamily:MONO, fontSize:11, color:C.muted, lineHeight:1.6 }}>Your {msgType.toLowerCase()} has been queued for delivery to <span style={{ color:C.text }}>{recipients}</span>.</div>
        <button onClick={onClose} style={{ marginTop:20, background:`linear-gradient(135deg,${C.goldL},${C.gold})`, border:"none", borderRadius:6, padding:"0 24px", height:34, color:"#07080A", fontFamily:COND, fontSize:12, fontWeight:700, letterSpacing:"0.07em", cursor:"pointer" }}>CLOSE</button>
      </div>
    </div>
  );

  return (
    <div onClick={onClose} style={{ position:"fixed", top:0, right:0, bottom:0, left:ML(), background:"rgba(0,0,0,0.8)", zIndex:400, display:"flex", alignItems:"center", justifyContent:"center", padding:24 }}>
      <div onClick={e=>e.stopPropagation()} style={{ width:"min(560px,96vw)", background:C.surface, border:`1px solid ${C.borderL}`, borderRadius:12, overflow:"hidden", boxShadow:`0 32px 80px rgba(0,0,0,0.8)` }}>
        <div style={{ padding:"14px 20px", borderBottom:`1px solid ${C.border}`, background:C.surface2, display:"flex", alignItems:"center" }}>
          <span style={{ fontFamily:COND, fontSize:18, fontWeight:700, color:C.text, letterSpacing:"0.05em", flex:1 }}>MASS MESSAGE</span>
          <button onClick={onClose} style={{ background:"transparent", border:`1px solid ${C.border}`, borderRadius:6, width:44, height:44, color:C.muted, cursor:"pointer", fontSize:16 }} aria-label="Close">×</button>
        </div>
        <div style={{ padding:20, display:"flex", flexDirection:"column", gap:14 }}>
          {/* Type toggle */}
          <div>
            <div style={{ fontFamily:MONO, fontSize:9, color:C.muted, letterSpacing:"0.1em", marginBottom:6 }}>TYPE</div>
            <div style={{ display:"flex", gap:6 }}>
              {["Text","Email"].map(t=>(
                <button key={t} onClick={()=>setMsgType(t)} style={{ flex:1, padding:"7px 0", borderRadius:6, border:`1px solid ${msgType===t?C.gold+"50":C.border}`, background:msgType===t?C.gold+"15":"transparent", color:msgType===t?C.gold:C.muted, fontFamily:COND, fontSize:12, fontWeight:700, letterSpacing:"0.08em", cursor:"pointer" }}>{t.toUpperCase()}</button>
              ))}
            </div>
          </div>
          {/* Recipients */}
          <div>
            <div style={{ fontFamily:MONO, fontSize:9, color:C.muted, letterSpacing:"0.1em", marginBottom:6 }}>RECIPIENTS</div>
            <select value={recipients} onChange={e=>setRecipients(e.target.value)} style={{ width:"100%", background:C.surface2, border:`1px solid ${C.border}`, borderRadius:6, padding:"8px 12px", color:C.text, fontFamily:COND, fontSize:13, fontWeight:600, outline:"none", cursor:"pointer" }}>
              {recipientGroups.map(g=><option key={g} value={g}>{g}</option>)}
            </select>
          </div>
          {/* Message body */}
          <div>
            <div style={{ fontFamily:MONO, fontSize:9, color:C.muted, letterSpacing:"0.1em", marginBottom:6 }}>MESSAGE</div>
            <textarea value={body} onChange={e=>setBody(e.target.value)} placeholder="Write your message…" style={{ width:"100%", minHeight:120, background:C.surface2, border:`1px solid ${C.border}`, borderRadius:6, padding:"10px 12px", color:C.text, fontFamily:MONO, fontSize:11, resize:"vertical", outline:"none", lineHeight:1.5 }}/>
            <div style={{ display:"flex", flexWrap:"wrap", gap:4, marginTop:6, alignItems:"center" }}>
              <span style={{ fontFamily:MONO, fontSize:8, color:C.dim, letterSpacing:"0.08em", marginRight:2 }}>INSERT:</span>
              {MERGE_FIELDS.map(m=>(
                <span key={m} onClick={()=>insertMerge(m)} style={{ fontFamily:MONO, fontSize:9, color:C.teal, background:C.teal+"12", border:`1px solid ${C.teal}28`, padding:"2px 7px", borderRadius:4, cursor:"pointer" }}>{m}</span>
              ))}
              <span onClick={()=>setShowSchedInfo(true)} title="Insert a personalized scheduling link — pre-filled with candidate's name, tracked by phone number" style={{ fontFamily:MONO, fontSize:9, color:"#07080A", background:`linear-gradient(135deg,${C.teal},#009970)`, border:"none", padding:"3px 9px", borderRadius:4, cursor:"pointer", letterSpacing:"0.04em", display:"flex", alignItems:"center", gap:4, fontWeight:700, boxShadow:`0 2px 8px ${C.teal}35` }}>📅 SCHED LINK</span>
            </div>
          </div>
          <button onClick={()=>body.trim()&&setSent(true)} style={{ background:body.trim()?`linear-gradient(135deg,${C.goldL},${C.gold})`:"#1A1F28", border:"none", borderRadius:8, padding:"11px 0", color:body.trim()?"#07080A":C.dim, fontFamily:COND, fontSize:13, fontWeight:700, letterSpacing:"0.08em", cursor:body.trim()?"pointer":"not-allowed" }}>
            SEND TO {recipients.toUpperCase()} →
          </button>
        </div>
      </div>
      {showSchedInfo && <SchedLinkInfoModal onClose={()=>setShowSchedInfo(false)} onInsert={(tag)=>setBody(prev=>prev+tag)}/>}
    </div>
  );
}

// ── NEW CAMPAIGN MODAL ────────────────────────────────────────────────────────
function NewCampaignModal({ onClose, onCreate }) {
  const [name, setName] = useState("");
  const [type, setType] = useState("Text");
  const create = () => {
    if (!name.trim()) return;
    onCreate({ id:Date.now(), name:name.trim(), active:true, type, enrolled:[], cadence:[] });
    onClose();
  };
  return (
    <div onClick={onClose} style={{ position:"fixed", top:0, right:0, bottom:0, left:ML(), background:"rgba(0,0,0,0.8)", zIndex:400, display:"flex", alignItems:"center", justifyContent:"center" }}>
      <div onClick={e=>e.stopPropagation()} style={{ width:380, background:C.surface, border:`1px solid ${C.borderL}`, borderRadius:12, overflow:"hidden", boxShadow:`0 32px 80px rgba(0,0,0,0.8)` }}>
        <div style={{ padding:"14px 20px", borderBottom:`1px solid ${C.border}`, background:C.surface2, display:"flex", alignItems:"center" }}>
          <span style={{ fontFamily:COND, fontSize:16, fontWeight:700, color:C.text, letterSpacing:"0.05em", flex:1 }}>NEW CAMPAIGN</span>
          <button onClick={onClose} style={{ background:"transparent", border:`1px solid ${C.border}`, borderRadius:6, width:44, height:44, color:C.muted, cursor:"pointer", fontSize:14 }} aria-label="Close">×</button>
        </div>
        <div style={{ padding:20, display:"flex", flexDirection:"column", gap:14 }}>
          <div>
            <div style={{ fontFamily:MONO, fontSize:9, color:C.muted, letterSpacing:"0.1em", marginBottom:5 }}>CAMPAIGN NAME</div>
            <input value={name} onChange={e=>setName(e.target.value)} onKeyDown={e=>e.key==="Enter"&&create()} placeholder="e.g. Spring 2026 Outreach" style={{ width:"100%", background:C.surface2, border:`1px solid ${C.border}`, borderRadius:6, padding:"8px 12px", color:C.text, fontFamily:MONO, fontSize:11, outline:"none" }} autoFocus/>
          </div>
          <div>
            <div style={{ fontFamily:MONO, fontSize:9, color:C.muted, letterSpacing:"0.1em", marginBottom:6 }}>TYPE</div>
            <div style={{ display:"flex", gap:6 }}>
              {["Text","Email"].map(t=>(
                <button key={t} onClick={()=>setType(t)} style={{ flex:1, padding:"7px 0", borderRadius:6, border:`1px solid ${type===t?C.gold+"50":C.border}`, background:type===t?C.gold+"15":"transparent", color:type===t?C.gold:C.muted, fontFamily:COND, fontSize:12, fontWeight:700, letterSpacing:"0.08em", cursor:"pointer" }}>{t}</button>
              ))}
            </div>
          </div>
          <button onClick={create} style={{ background:name.trim()?`linear-gradient(135deg,${C.goldL},${C.gold})`:"#1A1F28", border:"none", borderRadius:8, padding:"10px 0", color:name.trim()?"#07080A":C.dim, fontFamily:COND, fontSize:12, fontWeight:700, letterSpacing:"0.08em", cursor:name.trim()?"pointer":"not-allowed" }}>
            CREATE CAMPAIGN
          </button>
        </div>
      </div>
    </div>
  );
}

// ── MESSAGING CENTER PAGE ─────────────────────────────────────────────────────
function MessagingCenterPage({ allCandidates, onModalChange }) {
  const [campaigns, setCampaigns] = useState(INIT_CAMPAIGNS);
  const [selectedCampaign, setSelectedCampaign] = useState(null);
  const [showCadence, setShowCadence] = useState(false);
  const [showEnrolled, setShowEnrolled] = useState(false);
  const [showMassMsg, setShowMassMsg] = useState(false);
  const [showNew, setShowNew] = useState(false);

  // Notify parent whenever any modal opens or closes
  useEffect(()=>{
    onModalChange && onModalChange(showCadence || showEnrolled || showMassMsg || showNew);
  }, [showCadence, showEnrolled, showMassMsg, showNew]);

  const openCadence  = () => { setShowCadence(true);  };
  const openEnrolled = () => { setShowEnrolled(true); };
  const openMassMsg  = () => { setShowMassMsg(true);  };
  const openNew      = () => { setShowNew(true);       };

  const toggleActive = (id) => setCampaigns(prev=>prev.map(c=>c.id===id?{...c,active:!c.active}:c));

  return (
    <div style={{ flex:1, overflowY:"auto", padding:"14px 16px" }}>
      {/* Title row */}
      <div style={{ display:"flex", alignItems:"center", marginBottom:14 }}>
        <div style={{ flex:1, minWidth:0 }}>
          <div style={{ fontFamily:COND, fontSize:20, fontWeight:700, color:C.text, letterSpacing:"0.06em", lineHeight:1 }}>MESSAGING CENTER</div>
          <div style={{ fontFamily:MONO, fontSize:9, color:C.muted, marginTop:2 }}>{campaigns.length} campaigns · {campaigns.filter(c=>c.active).length} active</div>
        </div>
        <div style={{ display:"flex", gap:6, flexShrink:0 }}>
          <button onClick={openNew} style={{ background:`linear-gradient(135deg,${C.goldL},${C.gold})`, border:"none", borderRadius:5, padding:"0 12px", height:28, color:"#07080A", fontFamily:COND, fontSize:10, fontWeight:700, letterSpacing:"0.07em", cursor:"pointer" }}>NEW +</button>
          <button onClick={openMassMsg} style={{ background:"transparent", border:`1px solid ${C.border}`, borderRadius:5, padding:"0 12px", height:28, color:C.muted, fontFamily:COND, fontSize:10, fontWeight:700, letterSpacing:"0.07em", cursor:"pointer" }}>MASS MSG</button>
        </div>
      </div>

      {/* Expanded campaign detail card — portrait-safe */}
      {selectedCampaign && (
        <div style={{ background:`linear-gradient(135deg,${C.surface2},${C.surface})`, border:`1px solid ${C.gold}30`, borderRadius:10, padding:14, marginBottom:14, position:"relative", overflow:"hidden" }}>
          <div style={{ position:"absolute", top:0, left:0, right:0, height:2, background:`linear-gradient(90deg,${C.gold},${C.goldD})`, borderRadius:"10px 10px 0 0" }}/>
          {/* Close button top right */}
          <button onClick={()=>setSelectedCampaign(null)} style={{ position:"absolute", top:8, right:8, background:"transparent", border:`1px solid ${C.border}`, borderRadius:5, width:44, height:44, color:C.muted, cursor:"pointer", fontSize:13, display:"flex", alignItems:"center", justifyContent:"center" }} aria-label="Close campaign detail">×</button>

          <div style={{ fontFamily:COND, fontSize:16, fontWeight:700, color:C.text, letterSpacing:"0.04em", marginBottom:8, paddingRight:30, overflow:"hidden", textOverflow:"ellipsis", whiteSpace:"nowrap" }}>{selectedCampaign.name}</div>

          {/* Meta row */}
          <div style={{ display:"flex", gap:10, flexWrap:"wrap", marginBottom:10 }}>
            <div style={{ display:"flex", alignItems:"center", gap:6 }}>
              <span style={{ fontFamily:MONO, fontSize:8, color:C.muted, letterSpacing:"0.1em" }}>ACTIVE</span>
              <div onClick={()=>toggleActive(selectedCampaign.id)} style={{ width:30, height:16, borderRadius:8, background:selectedCampaign.active?C.teal:"#1A1F28", border:`1px solid ${selectedCampaign.active?C.teal:C.border}`, cursor:"pointer", position:"relative" }}>
                <div style={{ position:"absolute", top:1, left:selectedCampaign.active?15:1, width:12, height:12, borderRadius:"50%", background:"#fff", transition:"left 0.2s" }}/>
              </div>
            </div>
            <div style={{ display:"flex", alignItems:"center", gap:5 }}>
              <span style={{ fontFamily:MONO, fontSize:8, color:C.muted }}>TYPE</span>
              <span style={{ fontFamily:COND, fontSize:11, fontWeight:700, color:C.gold, background:C.gold+"15", border:`1px solid ${C.gold}28`, padding:"1px 7px", borderRadius:3 }}>{selectedCampaign.type}</span>
            </div>
            <div style={{ display:"flex", alignItems:"center", gap:5 }}>
              <span style={{ fontFamily:MONO, fontSize:8, color:C.muted }}>STEPS</span>
              <span style={{ fontFamily:COND, fontSize:13, fontWeight:700, color:C.text }}>{selectedCampaign.cadence.length}</span>
            </div>
            <div style={{ display:"flex", alignItems:"center", gap:5 }}>
              <span style={{ fontFamily:MONO, fontSize:8, color:C.muted }}>ENROLLED</span>
              <span style={{ fontFamily:COND, fontSize:13, fontWeight:700, color:C.text }}>{selectedCampaign.enrolled.length}</span>
            </div>
          </div>

          {/* Action buttons */}
          <div style={{ display:"flex", gap:6, flexWrap:"wrap" }}>
            <button onClick={openCadence} style={{ background:C.gold+"15", border:`1px solid ${C.gold}40`, borderRadius:5, padding:"0 12px", height:28, color:C.gold, fontFamily:COND, fontSize:10, fontWeight:700, letterSpacing:"0.06em", cursor:"pointer" }}>VIEW CADENCE</button>
            <button onClick={openEnrolled} style={{ background:C.teal+"10", border:`1px solid ${C.teal}30`, borderRadius:5, padding:"0 12px", height:28, color:C.teal, fontFamily:COND, fontSize:10, fontWeight:700, letterSpacing:"0.06em", cursor:"pointer" }}>ENROLLED</button>
          </div>
        </div>
      )}

      {/* Campaign list — horizontally scrollable */}
      <div style={{ overflowX:"auto" }}>
      <div style={{ background:C.surface, border:`1px solid ${C.border}`, borderRadius:8, overflow:"hidden", minWidth:400 }}>
        <div style={{ padding:"7px 12px", borderBottom:`1px solid ${C.border}`, background:C.surface2 }}>
          <span style={{ fontFamily:COND, fontSize:11, fontWeight:700, color:C.muted, letterSpacing:"0.1em" }}>CAMPAIGNS</span>
        </div>
        {/* Table header */}
        <div style={{ display:"flex", background:C.surface2, borderBottom:`1px solid ${C.border}` }}>
          {[["NAME",200],["STATUS",80],["TYPE",66],["#",54]].map(([lbl,w])=>(
            <div key={lbl} style={{ width:w, minWidth:w, padding:"7px 10px", fontFamily:MONO, fontSize:8, color:C.muted, letterSpacing:"0.1em", borderRight:`1px solid ${C.border}` }}>{lbl}</div>
          ))}
        </div>
        {campaigns.map((camp,i)=>{
          const isSel = selectedCampaign?.id===camp.id;
          return (
            <div key={camp.id} onClick={()=>setSelectedCampaign(isSel?null:camp)} style={{ display:"flex", alignItems:"stretch", background:isSel?C.gold+"08":i%2===0?C.surface:C.surface2, borderBottom:`1px solid ${C.border}`, cursor:"pointer", borderLeft:isSel?`3px solid ${C.gold}`:"3px solid transparent" }}
              onMouseEnter={e=>{ if(!isSel) e.currentTarget.style.background=C.surface3; }}
              onMouseLeave={e=>{ if(!isSel) e.currentTarget.style.background=i%2===0?C.surface:C.surface2; }}
            >
              <div style={{ width:200, minWidth:200, padding:"9px 10px", borderRight:`1px solid ${C.border}`, display:"flex", alignItems:"center", minWidth:0 }}>
                <span style={{ fontFamily:COND, fontSize:13, fontWeight:700, color:isSel?C.gold:C.text, letterSpacing:"0.03em", overflow:"hidden", textOverflow:"ellipsis", whiteSpace:"nowrap" }}>{camp.name}</span>
              </div>
              <div style={{ width:80, minWidth:80, padding:"9px 10px", borderRight:`1px solid ${C.border}`, display:"flex", alignItems:"center" }}>
                <span style={{ display:"flex", alignItems:"center", gap:5 }}>
                  <span style={{ width:6, height:6, borderRadius:"50%", background:camp.active?C.teal:C.muted, display:"inline-block", flexShrink:0 }}/>
                  <span style={{ fontFamily:MONO, fontSize:9, color:camp.active?C.teal:C.muted }}>{camp.active?"On":"Off"}</span>
                </span>
              </div>
              <div style={{ width:66, minWidth:66, padding:"9px 10px", borderRight:`1px solid ${C.border}`, display:"flex", alignItems:"center" }}>
                <span style={{ fontFamily:COND, fontSize:11, fontWeight:700, color:C.gold, background:C.gold+"12", border:`1px solid ${C.gold}28`, padding:"1px 6px", borderRadius:3 }}>{camp.type}</span>
              </div>
              <div style={{ width:54, minWidth:54, padding:"9px 10px", display:"flex", alignItems:"center" }}>
                <span style={{ fontFamily:COND, fontSize:14, fontWeight:700, color:C.text }}>{camp.enrolled.length}</span>
              </div>
            </div>
          );
        })}
      </div>
      </div>

      {/* Modals */}
      {showCadence  && selectedCampaign && <CadenceModal campaign={selectedCampaign} onClose={()=>setShowCadence(false)}/>}
      {showEnrolled && selectedCampaign && <EnrolledCandidatesModal
        campaign={selectedCampaign}
        allCandidates={allCandidates}
        onClose={()=>setShowEnrolled(false)}
        onSave={(newEnrolled)=>{
          setCampaigns(prev=>prev.map(c=>c.id===selectedCampaign.id ? {...c, enrolled:newEnrolled} : c));
          setSelectedCampaign(prev=>prev ? {...prev, enrolled:newEnrolled} : prev);
          setShowEnrolled(false);
        }}
      />}
      {showMassMsg  && <MassMsgModal allCandidates={allCandidates} onClose={()=>setShowMassMsg(false)}/>}
      {showNew      && <NewCampaignModal onClose={()=>setShowNew(false)} onCreate={c=>setCampaigns(prev=>[...prev,c])}/>}
    </div>
  );
}


// ── ICON COMPONENTS ───────────────────────────────────────────────────────────
const IcoPipeline  = () => <svg width="16" height="16" viewBox="0 0 16 16" fill="currentColor"><rect x="1" y="4" width="3" height="8" rx="1"/><rect x="6" y="2" width="3" height="12" rx="1"/><rect x="11" y="5" width="3" height="6" rx="1"/></svg>;
const IcoTrophy    = () => <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round"><path d="M5 2h6v5a3 3 0 01-6 0V2z"/><path d="M5 4H3a1 1 0 000 2c0 1.1.6 2 1.5 2.5"/><path d="M11 4h2a1 1 0 010 2c0 1.1-.6 2-1.5 2.5"/><line x1="8" y1="9" x2="8" y2="12"/><line x1="5" y1="12" x2="11" y2="12"/><rect x="5.5" y="12" width="5" height="2" rx="0.5"/></svg>;
const IcoMsg       = () => <svg width="16" height="16" viewBox="0 0 16 16" fill="currentColor"><path d="M2 2h12a1 1 0 011 1v8a1 1 0 01-1 1H5l-3 2V3a1 1 0 011-1z"/></svg>;
const IcoKanban    = () => <svg width="16" height="16" viewBox="0 0 16 16" fill="currentColor"><rect x="1" y="1" width="4" height="14" rx="1"/><rect x="6" y="1" width="4" height="9"  rx="1"/><rect x="11" y="1" width="4" height="11" rx="1"/></svg>;
const IcoList      = () => <svg width="16" height="16" viewBox="0 0 16 16" fill="currentColor"><circle cx="2.5" cy="4" r="1.5"/><rect x="5" y="3" width="9" height="2" rx="1"/><circle cx="2.5" cy="8" r="1.5"/><rect x="5" y="7" width="9" height="2" rx="1"/><circle cx="2.5" cy="12" r="1.5"/><rect x="5" y="11" width="9" height="2" rx="1"/></svg>;
const IcoFunnel    = () => <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round"><path d="M2 3h12l-4.5 5v5l-3-1.5V8L2 3z"/></svg>;
const IcoSched     = () => <svg width="16" height="16" viewBox="0 0 16 16" fill="currentColor"><rect x="1" y="3" width="10" height="11" rx="1" fillOpacity="0.3" stroke="currentColor" strokeWidth="1.5" fill="none"/><rect x="1" y="3" width="10" height="11" rx="1"/><rect x="1" y="3" width="10" height="3" rx="1"/><line x1="4" y1="1" x2="4" y2="5" stroke="currentColor" strokeWidth="1.5"/><line x1="8" y1="1" x2="8" y2="5" stroke="currentColor" strokeWidth="1.5"/><path d="M12 9a3 3 0 100 6 3 3 0 000-6zm0 1l1.5 1.5-1.5 1.5" stroke="currentColor" strokeWidth="1.2" fill="none"/><circle cx="12" cy="12" r="2.5" stroke="currentColor" strokeWidth="1.2" fill={C.bg}/><path d="M12 10.5v1.5l1 1" stroke="currentColor" strokeWidth="1.2" fill="none" strokeLinecap="round"/></svg>;
const IcoFilter    = () => <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round"><line x1="2" y1="4" x2="14" y2="4"/><circle cx="5" cy="4" r="1.5" fill="currentColor" stroke="none"/><line x1="2" y1="8" x2="14" y2="8"/><circle cx="10" cy="8" r="1.5" fill="currentColor" stroke="none"/><line x1="2" y1="12" x2="14" y2="12"/><circle cx="6" cy="12" r="1.5" fill="currentColor" stroke="none"/></svg>;
const IcoAdd       = () => <svg width="16" height="16" viewBox="0 0 16 16" fill="currentColor"><rect x="7" y="2" width="2" height="12" rx="1"/><rect x="2" y="7" width="12" height="2" rx="1"/></svg>;
const IcoZoomOut   = () => <svg width="16" height="16" viewBox="0 0 16 16" fill="currentColor"><circle cx="6.5" cy="6.5" r="5" stroke="currentColor" strokeWidth="1.5" fill="none"/><line x1="4" y1="6.5" x2="9" y2="6.5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"/><line x1="10.5" y1="10.5" x2="14.5" y2="14.5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"/></svg>;
const IcoZoomIn    = () => <svg width="16" height="16" viewBox="0 0 16 16" fill="currentColor"><circle cx="6.5" cy="6.5" r="5" stroke="currentColor" strokeWidth="1.5" fill="none"/><line x1="4" y1="6.5" x2="9" y2="6.5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"/><line x1="6.5" y1="4" x2="6.5" y2="9" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"/><line x1="10.5" y1="10.5" x2="14.5" y2="14.5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"/></svg>;

// ── RESPONSIVE NAV ────────────────────────────────────────────────────────────
const ZOOM_LEVELS = [1, 0.82, 0.65, 0.5];

// ── RECRUITER LOGIN SCREEN ────────────────────────────────────────────────────
const NAVY = '#0D1B35';
const NAVY2 = '#152444';
const NAVY_BORDER = '#1E3260';

function RecruiterLogin({ onSuccess, onCancel }) {
  const [user, setUser] = useState('');
  const [pass, setPass] = useState('');
  const [loading, setLoading] = useState(false);
  const [err, setErr] = useState('');

  const submit = (e) => {
    e.preventDefault();
    if (!user.trim() || !pass.trim()) { setErr('Please enter your credentials.'); return; }
    setErr('');
    setLoading(true);
    setTimeout(() => { setLoading(false); onSuccess(user.trim()); }, 1200);
  };

  return (
    <div style={{ position:'fixed', inset:0, zIndex:500, display:'flex', fontFamily:COND }}>

      {/* Left — white background with subtle pattern */}
      <div style={{ flex:1, background:'#F4F6FA', display:'flex', alignItems:'center', justifyContent:'center', position:'relative', overflow:'hidden' }}>
        {/* Decorative circles */}
        <div style={{ position:'absolute', top:-120, left:-120, width:400, height:400, borderRadius:'50%', border:'1px solid #0D1B3515' }}/>
        <div style={{ position:'absolute', top:-80, left:-80, width:300, height:300, borderRadius:'50%', border:'1px solid #0D1B3512' }}/>
        <div style={{ position:'absolute', bottom:-100, right:-80, width:360, height:360, borderRadius:'50%', border:'1px solid #0D1B3510' }}/>
        <div style={{ textAlign:'center', padding:40 }}>
          <div style={{ fontFamily:COND, fontSize:38, fontWeight:900, color:NAVY, letterSpacing:'0.12em', lineHeight:1 }}>RECRUITER</div>
          <div style={{ fontFamily:COND, fontSize:38, fontWeight:900, color:NAVY, letterSpacing:'0.12em', lineHeight:1 }}>PORTAL</div>
          <div style={{ width:48, height:3, background:NAVY, borderRadius:2, margin:'18px auto' }}/>
          <div style={{ fontFamily:'sans-serif', fontSize:14, color:'#4A5568', maxWidth:260, lineHeight:1.6 }}>
            Sign in to access your personal recruiting pipeline and scheduling tools.
          </div>
        </div>
      </div>

      {/* Right — navy card */}
      <div style={{ width:420, flexShrink:0, background:NAVY, display:'flex', flexDirection:'column', alignItems:'center', justifyContent:'center', padding:'48px 44px', position:'relative', boxShadow:'-20px 0 60px #00000030' }}>

        {/* Logo */}
        <div style={{ textAlign:'center', marginBottom:36 }}>
          <img src="/scale-logo.jpg" alt="Scale" style={{ width:200, height:'auto', borderRadius:8, marginBottom:16 }}/>
          <div style={{ width:40, height:2, background:'#FFFFFF30', borderRadius:1, margin:'0 auto' }}/>
        </div>

        <form onSubmit={submit} style={{ display:'flex', flexDirection:'column', gap:16, width:'100%' }}>
          <div>
            <label style={{ fontFamily:MONO, fontSize:9, color:'#94A3B8', letterSpacing:'0.12em', display:'block', marginBottom:7 }}>USERNAME</label>
            <input
              value={user} onChange={e=>setUser(e.target.value)}
              placeholder="your.name@scale.com"
              autoFocus
              style={{ width:'100%', background:NAVY2, border:`1px solid ${NAVY_BORDER}`, borderRadius:8, padding:'11px 14px', color:'#F1F5F9', fontFamily:MONO, fontSize:12, outline:'none', boxSizing:'border-box', transition:'border-color 0.15s' }}
              onFocus={e=>{ e.target.style.borderColor='#4A7FD4'; e.target.style.boxShadow='0 0 0 3px #4A7FD420'; }}
              onBlur={e=>{ e.target.style.borderColor=NAVY_BORDER; e.target.style.boxShadow='none'; }}
            />
          </div>
          <div>
            <label style={{ fontFamily:MONO, fontSize:9, color:'#94A3B8', letterSpacing:'0.12em', display:'block', marginBottom:7 }}>PASSWORD</label>
            <input
              type="password" value={pass} onChange={e=>setPass(e.target.value)}
              placeholder="••••••••"
              style={{ width:'100%', background:NAVY2, border:`1px solid ${NAVY_BORDER}`, borderRadius:8, padding:'11px 14px', color:'#F1F5F9', fontFamily:MONO, fontSize:12, outline:'none', boxSizing:'border-box', transition:'border-color 0.15s' }}
              onFocus={e=>{ e.target.style.borderColor='#4A7FD4'; e.target.style.boxShadow='0 0 0 3px #4A7FD420'; }}
              onBlur={e=>{ e.target.style.borderColor=NAVY_BORDER; e.target.style.boxShadow='none'; }}
            />
          </div>

          {err && <div style={{ fontFamily:MONO, fontSize:9, color:'#F87171', letterSpacing:'0.05em' }}>{err}</div>}

          <button type="submit" disabled={loading} style={{ marginTop:4, height:44, borderRadius:8, background:loading?'#2D4A7A':'#2563EB', border:'none', color:'#FFFFFF', fontFamily:COND, fontSize:15, fontWeight:800, letterSpacing:'0.1em', cursor:loading?'wait':'pointer', transition:'background 0.2s', boxShadow: loading?'none':'0 4px 16px #2563EB50' }}>
            {loading ? 'SIGNING IN...' : 'SIGN IN'}
          </button>
        </form>

        <button onClick={onCancel} style={{ marginTop:24, background:'none', border:'none', color:'#64748B', fontFamily:MONO, fontSize:9, cursor:'pointer', letterSpacing:'0.08em' }}>
          ← BACK TO MANAGER VIEW
        </button>
      </div>
    </div>
  );
}

// ── MY LINK BUTTON (recruiter mode only) ─────────────────────────────────────
const MY_RECRUITER = RECRUITERS[0]; // James D. — swap per-user when auth exists
function MyLinkBtn({ landscape }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button onClick={()=>setOpen(true)} style={{
        display:"flex", alignItems:"center", gap:5,
        padding: landscape ? "0 10px" : "0 8px",
        height: landscape ? 34 : 38,
        borderRadius:7, cursor:"pointer",
        background: open ? `${C.teal}18` : "transparent",
        border: `1px solid ${open ? C.teal+"50" : C.border}`,
        color: open ? C.teal : C.muted,
        fontFamily:MONO, fontSize:9, letterSpacing:"0.08em",
        transition:"all 0.15s", flexShrink:0,
      }}>
        🔗 MY LINK
      </button>
      {open && <SchedLinkModal recruiter={MY_RECRUITER} onClose={()=>setOpen(false)} onPreview={()=>setOpen(false)}/>}
    </>
  );
}

function NavBar({ isLandscape, page, setPage, view, setView, sortOpt, setSortOpt,
                  showFilter, setShowFilter, activeFilters,
                  showSchedDrop, setShowSchedDrop, onSelectRecruiter, hideNav, hideNavLandscape, onAddCandidate,
                  mode, setMode, onSwitchToRecruiter }) {

  const PAGE_ITEMS = mode === 'recruiter'
    ? [
        { id:"pipeline",    Icon:IcoPipeline, label:"Pipeline"    },
        { id:"leaderboard", Icon:IcoTrophy,   label:"Leaderboard" },
      ]
    : [
        { id:"pipeline",    Icon:IcoPipeline, label:"Pipeline"    },
        { id:"leaderboard", Icon:IcoTrophy,   label:"Leaderboard" },
        { id:"messaging",   Icon:IcoMsg,      label:"Messages"    },
      ];
  const VIEW_ITEMS = [
    { id:"kanban", Icon:IcoKanban, label:"Kanban" },
    { id:"list",   Icon:IcoList,   label:"List"   },
  ];

  const Divider = ({ landscape }) => (
    <div style={ landscape
      ? { width:1, height:24, background:C.border, flexShrink:0, margin:"0 2px" }
      : { width:28, height:1, background:C.border, flexShrink:0, margin:"4px 0" }
    }/>
  );

  // icon button used in both orientations
  const NavBtn = ({ Icon, label, active, onClick, badge, accent, landscape }) => (
    <button title={label} onClick={onClick} style={{
      position:"relative",
      display:"flex", alignItems:"center", justifyContent:"center",
      width: landscape ? 34 : 38,
      height: landscape ? 34 : 38,
      borderRadius:7, cursor:"pointer",
      background: active ? (accent||C.gold)+"18" : "transparent",
      border: `1px solid ${active ? (accent||C.gold)+"50" : "transparent"}`,
      color: active ? (accent||C.gold) : C.muted,
      flexShrink:0,
    }}>
      <Icon/>
      {badge>0 && (
        <span style={{ position:"absolute", top:3, right:3, width:13, height:13, borderRadius:"50%", background:C.gold, color:"#07080A", fontSize:8, fontWeight:700, display:"flex", alignItems:"center", justifyContent:"center", fontFamily:MONO }}>{badge}</span>
      )}
    </button>
  );

  if (isLandscape) {
    // ── LANDSCAPE: full-width top bar ────────────────────────────────────────
    if (hideNavLandscape) return null; // hide when modals need full screen
    return (
      <div style={{ height:48, flexShrink:0, borderBottom:`1px solid ${C.border}`, display:"flex", alignItems:"center", padding:"0 12px", gap:4, background:C.surface, zIndex:20, position:"relative" }}>
        {/* Logo */}
        <div style={{ width:26, height:26, background:`linear-gradient(135deg,${C.gold},${C.goldD})`, borderRadius:5, display:"flex", alignItems:"center", justifyContent:"center", fontSize:12, fontWeight:700, color:"#07080A", marginRight:6, flexShrink:0 }}>R</div>

        {/* Page nav */}
        <div style={{ display:"flex", gap:2, padding:2, background:C.surface2, border:`1px solid ${C.border}`, borderRadius:6, flexShrink:0 }}>
          {PAGE_ITEMS.map(({id,Icon,label})=>(
            <NavBtn key={id} Icon={Icon} label={label} active={page===id} onClick={()=>setPage(id)} landscape/>
          ))}
        </div>

        <Divider landscape/>

        {/* View controls (pipeline only) */}
        {page==="pipeline" && (
          <>
            <div style={{ display:"flex", gap:2, padding:2, background:C.surface2, border:`1px solid ${C.border}`, borderRadius:6, flexShrink:0 }}>
              {VIEW_ITEMS.map(({id,Icon,label})=>(
                <NavBtn key={id} Icon={Icon} label={label} active={view===id} onClick={()=>setView(id)} landscape/>
              ))}
            </div>
            <Divider landscape/>
          </>
        )}

        {/* Sort — kanban + pipeline only */}
        {page==="pipeline" && view==="kanban" && (
          <>
            <select value={sortOpt} onChange={e=>setSortOpt(e.target.value)} title="Sort columns" style={{ background:C.surface2, border:`1px solid ${C.border}`, borderRadius:5, padding:"4px 6px", color:C.text, fontFamily:MONO, fontSize:9, cursor:"pointer", outline:"none", maxWidth:130, flexShrink:0 }}>
              {SORT_OPTS.map(o=><option key={o} value={o}>{o}</option>)}
            </select>
            <Divider landscape/>
          </>
        )}

        {/* Sched Links */}
        {mode === 'recruiter' ? (
          <MyLinkBtn landscape/>
        ) : (
          <div style={{ position:"relative", flexShrink:0 }}>
            <NavBtn Icon={IcoSched} label="Scheduling Links" active={showSchedDrop} onClick={()=>setShowSchedDrop(v=>!v)} accent={C.teal} landscape/>
            {showSchedDrop && (
              <SchedLinkDropdown onSelect={r=>{ onSelectRecruiter(r); setShowSchedDrop(false); }} onClose={()=>setShowSchedDrop(false)}/>
            )}
          </div>
        )}

        {/* Title — absolutely centered, never pushes or bleeds into controls */}
        <div style={{ position:"absolute", left:0, right:0, top:0, bottom:0, display:"flex", alignItems:"center", justifyContent:"center", pointerEvents:"none", zIndex:0 }}>
          <div style={{ textAlign:"center" }}>
            <div style={{ fontFamily:COND, fontSize:13, fontWeight:700, color:C.text, letterSpacing:"0.08em", lineHeight:1 }}>
              {page==="leaderboard"?"LEADERBOARD":page==="messaging"?"MESSAGING CENTER":"MY PIPELINE"}
            </div>
            <div style={{ fontFamily:MONO, fontSize:8, color:C.muted, letterSpacing:"0.06em" }}>ANDREW MERRILL · OREM</div>
          </div>
        </div>

        {/* Right controls — pushed to right */}
        <div style={{ marginLeft:"auto", display:"flex", gap:4, alignItems:"center", flexShrink:0, position:"relative", zIndex:1 }}>
          {/* View mode toggle */}
          <button onClick={()=>{ if(mode==='recruiter') setMode('manager'); else onSwitchToRecruiter(); }} style={{
            display:"flex", alignItems:"center", gap:5, padding:"0 10px", height:34,
            borderRadius:7, cursor:"pointer", flexShrink:0,
            background: mode==='recruiter' ? `${C.teal}18` : "transparent",
            border: `1px solid ${mode==='recruiter' ? C.teal+"50" : C.border}`,
            color: mode==='recruiter' ? C.teal : C.muted,
            fontFamily:MONO, fontSize:9, letterSpacing:"0.07em", transition:"all 0.15s",
          }}>
            {mode==='recruiter' ? '← MANAGER VIEW' : 'RECRUITER VIEW →'}
          </button>
          {page==="pipeline" && mode !== 'recruiter' && (
            <NavBtn Icon={IcoFilter} label="Filters" active={showFilter} onClick={()=>setShowFilter(v=>!v)} badge={activeFilters} landscape/>
          )}
          <button title="Add Candidate" onClick={()=>onAddCandidate&&onAddCandidate("lead")} style={{ display:"flex", alignItems:"center", justifyContent:"center", width:34, height:34, borderRadius:7, background:`linear-gradient(135deg,${C.goldL},${C.gold})`, border:"none", color:"#07080A", cursor:"pointer", flexShrink:0 }}>
            <IcoAdd/>
          </button>
        </div>
      </div>
    );

  } else {
    // ── PORTRAIT: left sidebar ───────────────────────────────────────────────
    if (hideNav) return null; // hide when any modal is open in portrait
    return (
      <div style={{ width:48, flexShrink:0, borderRight:`1px solid ${C.border}`, display:"flex", flexDirection:"column", alignItems:"center", padding:"10px 0", gap:4, background:C.surface, zIndex:20, overflowY:"auto" }}>
        {/* Logo */}
        <div style={{ width:26, height:26, background:`linear-gradient(135deg,${C.gold},${C.goldD})`, borderRadius:5, display:"flex", alignItems:"center", justifyContent:"center", fontSize:11, fontWeight:700, color:"#07080A", marginBottom:6, flexShrink:0 }}>R</div>

        {/* Page nav */}
        {PAGE_ITEMS.map(({id,Icon,label})=>(
          <NavBtn key={id} Icon={Icon} label={label} active={page===id} onClick={()=>setPage(id)}/>
        ))}

        <Divider/>

        {/* View controls — pipeline only */}
        {page==="pipeline" && (
          <>
            {VIEW_ITEMS.map(({id,Icon,label})=>(
              <NavBtn key={id} Icon={Icon} label={label} active={view===id} onClick={()=>setView(id)}/>
            ))}
            <Divider/>
          </>
        )}

        {/* Sched Links — dropdown uses position:fixed so it breaks out of the sidebar's overflow clip */}
        {mode === 'recruiter' ? (
          <MyLinkBtn/>
        ) : (
          <div style={{ position:"relative" }}>
            <NavBtn Icon={IcoSched} label="Scheduling Links" active={showSchedDrop} onClick={()=>setShowSchedDrop(v=>!v)} accent={C.teal}/>
            {showSchedDrop && (
              <div style={{ position:"fixed", left:52, top:0, zIndex:600 }}>
                <SchedLinkDropdown onSelect={r=>{ onSelectRecruiter(r); setShowSchedDrop(false); }} onClose={()=>setShowSchedDrop(false)}/>
              </div>
            )}
          </div>
        )}

        {/* Sort pill (portrait kanban) */}
        {page==="pipeline" && view==="kanban" && (
          <select value={sortOpt} onChange={e=>setSortOpt(e.target.value)} title="Sort" style={{ width:36, background:C.surface2, border:`1px solid ${C.border}`, borderRadius:5, padding:"3px 2px", color:C.muted, fontFamily:MONO, fontSize:7, cursor:"pointer", outline:"none", textAlign:"center", writingMode:"vertical-rl" }}>
            {SORT_OPTS.map(o=><option key={o} value={o}>{o}</option>)}
          </select>
        )}

        {/* Spacer */}
        <div style={{ flex:1 }}/>

        {/* View toggle */}
        <button onClick={()=>{ if(mode==='recruiter') setMode('manager'); else onSwitchToRecruiter(); }} title={mode==='recruiter'?'Manager View':'Recruiter View'} style={{ width:38, height:38, borderRadius:7, cursor:"pointer", background:mode==='recruiter'?`${C.teal}18`:"transparent", border:`1px solid ${mode==='recruiter'?C.teal+"50":C.border}`, color:mode==='recruiter'?C.teal:C.muted, fontFamily:MONO, fontSize:8, flexShrink:0 }}>
          {mode==='recruiter'?'MGR':'REP'}
        </button>
        {/* Filter */}
        {page==="pipeline" && mode !== 'recruiter' && (
          <NavBtn Icon={IcoFilter} label="Filters" active={showFilter} onClick={()=>setShowFilter(v=>!v)} badge={activeFilters}/>
        )}

        {/* Add */}
        <button title="Add Candidate" onClick={()=>onAddCandidate&&onAddCandidate("lead")} style={{ display:"flex", alignItems:"center", justifyContent:"center", width:38, height:38, borderRadius:7, background:`linear-gradient(135deg,${C.goldL},${C.gold})`, border:"none", color:"#07080A", cursor:"pointer", flexShrink:0, marginTop:4 }}>
          <IcoAdd/>
        </button>
      </div>
    );
  }
}

// ── MAIN APP ──────────────────────────────────────────────────────────────────
export default function App() {
  const [mode, setMode] = useState('manager');
  const [showLogin, setShowLogin] = useState(false);
  // Swap color + font theme before any child renders
  Object.assign(C, mode === 'recruiter' ? LIGHT_C : DARK_C);
  MONO = mode === 'recruiter' ? LIGHT_MONO : DARK_MONO;
  COND = mode === 'recruiter' ? LIGHT_COND : DARK_COND;
  const [view, setView]             = useState("kanban");
  const [page, setPage]             = useState("pipeline");
  const [sortOpt, setSortOpt]       = useState("Days Stale ↓");
  const [showFilter, setShowFilter] = useState(false);
  const [showChat, setShowChat]     = useState(false);
  const [selected, setSelected]     = useState(null);
  const [candidates, setCandidates] = useState(CANDIDATES);
  const [recruiterCandidates, setRecruiterCandidates] = useState([]);
  const [filters, setFilters]       = useState({ location:"All Locations", recruiter:"All Recruiters", source:"All Sources", lastUpdated:"Any time" });
  const [showSchedDrop, setShowSchedDrop] = useState(false);
  const [schedRecruiter, setSchedRecruiter] = useState(null);
  const [showCandidateForm, setShowCandidateForm] = useState(false);
  const [showNewCandidate, setShowNewCandidate] = useState(false);
  const [newCandStage, setNewCandStage] = useState("lead");
  const [messagingModalOpen, setMessagingModalOpen] = useState(false);
  const [zoom, setZoom]             = useState(1);
  const [isLandscape, setIsLandscape] = useState(()=> typeof window !== "undefined" ? window.innerWidth > window.innerHeight : true);

  useEffect(()=>{
    // ── VIEWPORT LOCK + ROTATION ZOOM FIX ──────────────────────────────
    let vp = document.querySelector('meta[name="viewport"]');
    if (!vp) { vp = document.createElement('meta'); vp.name = 'viewport'; document.head.prepend(vp); }
    const VIEWPORT = 'width=device-width, initial-scale=1, maximum-scale=1, minimum-scale=1, user-scalable=no, viewport-fit=cover';
    vp.content = VIEWPORT;

    // Prevent iOS input-focus auto-zoom by bumping font-size to 16px for inputs
    const noZoomStyle = document.createElement('style');
    noZoomStyle.id = 'revival-no-zoom';
    noZoomStyle.textContent = `input, textarea, select { font-size: max(16px, 1em) !important; }`;
    if (!document.getElementById('revival-no-zoom')) document.head.appendChild(noZoomStyle);

    const handler = () => setIsLandscape(window.innerWidth > window.innerHeight);

    // visualViewport: if browser has scaled the viewport (e.g. after rotation), force it back to 1
    const vpScaleHandler = () => {
      if (window.visualViewport && Math.abs(window.visualViewport.scale - 1) > 0.01) {
        vp.content = 'width=device-width, initial-scale=1, maximum-scale=1, minimum-scale=1, user-scalable=no, viewport-fit=cover';
      }
    };
    if (window.visualViewport) window.visualViewport.addEventListener('resize', vpScaleHandler);

    const orientHandler = () => {
      // Brief unlock → re-lock forces iOS to repaint at actual physical dimensions
      vp.content = 'width=device-width, initial-scale=1, user-scalable=no';
      requestAnimationFrame(() => {
        setTimeout(() => {
          vp.content = VIEWPORT;
          window.scrollTo(0, 0);
          handler();
        }, 120);
      });
    };

    window.addEventListener("resize", handler);
    window.addEventListener("orientationchange", orientHandler);

    // Android fallback: large resize = rotation
    let prevW = window.innerWidth;
    const resizeOrient = () => {
      const newW = window.innerWidth;
      if (Math.abs(newW - prevW) > 80) { prevW = newW; orientHandler(); }
      else { prevW = newW; handler(); }
    };
    window.addEventListener("resize", resizeOrient);

    return () => {
      window.removeEventListener("resize", handler);
      window.removeEventListener("resize", resizeOrient);
      window.removeEventListener("orientationchange", orientHandler);
      if (window.visualViewport) window.visualViewport.removeEventListener('resize', vpScaleHandler);
    };
  },[]);

  const cycleZoom = (dir) => setZoom(z => {
    const idx = ZOOM_LEVELS.indexOf(z);
    const next = idx + dir;
    if (next < 0 || next >= ZOOM_LEVELS.length) return z;
    return ZOOM_LEVELS[next];
  });

  const data = mode === 'recruiter' ? recruiterCandidates : candidates.filter(c=>{
    if (filters.location  !=="All Locations"  && c.location  !==filters.location)  return false;
    if (filters.recruiter !=="All Recruiters" && c.recruiter !==filters.recruiter) return false;
    if (filters.source    !=="All Sources"    && c.source    !==filters.source)    return false;
    if (filters.lastUpdated==="Today"        && c.daysNoUpdate>0)  return false;
    if (filters.lastUpdated==="Last 3 days"  && c.daysNoUpdate>3)  return false;
    if (filters.lastUpdated==="Last 7 days"  && c.daysNoUpdate>7)  return false;
    if (filters.lastUpdated==="Stale 10d+"   && c.daysNoUpdate<10) return false;
    return true;
  });

  const activeFilters = Object.entries(filters).filter(([k,v])=>!v.startsWith("All")&&v!=="Default"&&v!=="Any time").length;

  const anyModalOpen = !!(selected || schedRecruiter || showCandidateForm || showChat || showFilter || showNewCandidate || messagingModalOpen);

  return (
    <div style={{ background:C.bg, position:"fixed", top: mode==='recruiter' ? 0 : 48, left:0, right:0, bottom:0, display:"flex", flexDirection: isLandscape ? "column" : "row", fontFamily:COND, overflow:"hidden", zIndex: mode==='recruiter' ? 103 : 101 }}>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Barlow+Condensed:wght@400;500;600;700&family=IBM+Plex+Mono:wght@400;500;600&family=Inter:wght@300;400;500;600;700&display=swap');
        *{box-sizing:border-box;}
        html{-webkit-text-size-adjust:none;text-size-adjust:none;touch-action:manipulation;}
        html,body{overflow:hidden;height:100%;width:100%;margin:0;padding:0;overscroll-behavior:none;position:fixed;}
        ::-webkit-scrollbar{width:4px;height:4px;}
        ::-webkit-scrollbar-track{background:transparent;}
        ::-webkit-scrollbar-thumb{background:${C.borderL};border-radius:2px;}
        input::placeholder{color:${C.dim};}
        button,input,select,textarea{font-family:inherit;}
        select option{background:${C.surface};}
      `}</style>

      <div style={{ position:"fixed", top:-200, right:-200, width:500, height:500, borderRadius:"50%", background:`radial-gradient(circle,${C.gold}06 0%,transparent 70%)`, pointerEvents:"none", zIndex:0 }}/>

      {/* Responsive Nav */}
      <NavBar
        isLandscape={isLandscape}
        page={page} setPage={setPage}
        view={view} setView={setView}
        sortOpt={sortOpt} setSortOpt={setSortOpt}
        showFilter={showFilter} setShowFilter={setShowFilter}
        activeFilters={activeFilters}
        showSchedDrop={showSchedDrop} setShowSchedDrop={setShowSchedDrop}
        onSelectRecruiter={r=>{ setSchedRecruiter(r); }}
        hideNav={anyModalOpen && !isLandscape}
        hideNavLandscape={anyModalOpen && isLandscape}
        onAddCandidate={(stageId)=>{ setNewCandStage(stageId||"lead"); setShowNewCandidate(true); }}
        mode={mode} setMode={setMode}
        onSwitchToRecruiter={()=>setShowLogin(true)}
      />

      {/* Main content */}
      <div style={{ flex:1, display:"flex", flexDirection:"column", overflow:"hidden", zIndex:1 }}>

        {/* Portrait title bar */}
        {!isLandscape && (
          <div style={{ height:40, flexShrink:0, borderBottom:`1px solid ${C.border}`, display:"flex", alignItems:"center", padding:"0 14px", background:C.surface }}>
            <span style={{ fontFamily:COND, fontSize:15, fontWeight:700, color:C.text, letterSpacing:"0.08em" }}>
              {page==="leaderboard"?"LEADERBOARD":page==="messaging"?"MESSAGING CENTER":"MY PIPELINE"}
            </span>
            <span style={{ fontFamily:MONO, fontSize:9, color:C.muted, marginLeft:8 }}>ANDREW MERRILL · OREM</span>
          </div>
        )}

        {/* Body */}
        <div style={{ flex:1, display:"flex", overflow:"hidden" }}>
          {page==="leaderboard" ? (
            <LeaderboardPage candidates={candidates} isLandscape={isLandscape}/>
          ) : page==="messaging" && mode !== 'recruiter' ? (
            <MessagingCenterPage allCandidates={candidates} onModalChange={setMessagingModalOpen}/>
          ) : (
            <>
              <div style={{ flex:1, overflowX: view==="kanban"?"auto":"hidden", overflowY:"auto" }}>
                {view==="kanban" && (
                  <div style={{ zoom: zoom, display:"flex", gap:12, padding:"18px 18px 40px", alignItems:"flex-start", minWidth:"max-content" }}>
                    {STAGES.map(stage=>(
                      <KanbanColumn key={stage.id} stage={stage} cards={data.filter(c=>c.stage===stage.id)} totalAll={data.length} pipelineTotal={data.filter(c=>PIPELINE_STAGES.includes(c.stage)).length} sortOpt={sortOpt} onCardClick={setSelected} onAddClick={(stageId)=>{ setNewCandStage(stageId); setShowNewCandidate(true); }}
                        onDropCard={(cardId, targetStage, insertBeforeId)=>{
                          const move = cs => {
                            const card = cs.find(c=>c.id===cardId);
                            if (!card) return cs;
                            const movedCard = { ...card, stage: targetStage };
                            const without = cs.filter(c=>c.id!==cardId);
                            if (insertBeforeId == null) return [...without, movedCard];
                            const idx = without.findIndex(c=>c.id===insertBeforeId);
                            if (idx === -1) return [...without, movedCard];
                            return [...without.slice(0,idx), movedCard, ...without.slice(idx)];
                          };
                          if(mode==='recruiter') setRecruiterCandidates(move); else setCandidates(move);
                        }}/>
                    ))}
                  </div>
                )}
                {view==="list" && <ListView data={data} onRowClick={setSelected} isLandscape={isLandscape}/>}
              </div>
            </>
          )}
        </div>
      </div>

      {/* Floating buttons */}
      {/* AI Chat */}
      <button onClick={()=>setShowChat(v=>!v)} title="AI Text Drafter" aria-label="AI Text Drafter" style={{ position:"fixed", bottom:24, right:24, width:46, height:46, borderRadius:"50%", background:`linear-gradient(135deg,${C.goldL},${C.goldD})`, border:"none", cursor:"pointer", zIndex:150, fontSize:18, boxShadow:`0 8px 28px ${C.gold}40`, display:"flex", alignItems:"center", justifyContent:"center" }}>✦</button>

      {/* Zoom controls (kanban only) */}
      {page==="pipeline" && view==="kanban" && (
        <div style={{ position:"fixed", bottom:80, right:20, display:"flex", flexDirection:"column", gap:4, zIndex:150 }}>
          <button onClick={()=>cycleZoom(-1)} disabled={zoom===ZOOM_LEVELS[0]} title="Zoom in" style={{ width:34, height:34, borderRadius:8, background: zoom===ZOOM_LEVELS[0] ? C.surface2 : C.surface3, border:`1px solid ${C.borderL}`, color: zoom===ZOOM_LEVELS[0] ? C.dim : C.muted, cursor: zoom===ZOOM_LEVELS[0]?"not-allowed":"pointer", display:"flex", alignItems:"center", justifyContent:"center", boxShadow:`0 4px 12px rgba(0,0,0,0.4)` }}>
            <IcoZoomIn/>
          </button>
          <button style={{ width:34, height:14, background:"transparent", border:"none", color:C.muted, fontFamily:MONO, fontSize:8, cursor:"default", display:"flex", alignItems:"center", justifyContent:"center" }}>{Math.round(zoom*100)}%</button>
          <button onClick={()=>cycleZoom(1)} disabled={zoom===ZOOM_LEVELS[ZOOM_LEVELS.length-1]} title="Zoom out" style={{ width:34, height:34, borderRadius:8, background: zoom===ZOOM_LEVELS[ZOOM_LEVELS.length-1] ? C.surface2 : C.surface3, border:`1px solid ${C.borderL}`, color: zoom===ZOOM_LEVELS[ZOOM_LEVELS.length-1] ? C.dim : C.muted, cursor: zoom===ZOOM_LEVELS[ZOOM_LEVELS.length-1]?"not-allowed":"pointer", display:"flex", alignItems:"center", justifyContent:"center", boxShadow:`0 4px 12px rgba(0,0,0,0.4)` }}>
            <IcoZoomOut/>
          </button>
        </div>
      )}

      {showChat && <AIChat onClose={()=>setShowChat(false)}/>}
      {/* FilterPanel at root level so it layers above portrait sidebar */}
      {showFilter && mode !== 'recruiter' && <FilterPanel filters={filters} setFilters={setFilters} onClose={()=>setShowFilter(false)}/>}
      {selected && <CandidateModal candidate={selected} onClose={()=>setSelected(null)} onUpdate={updated=>{ setCandidates(cs=>cs.map(c=>c.id===updated.id?updated:c)); setSelected(updated); }}/>}
      {showNewCandidate && <CandidateModal
        candidate={BLANK_CANDIDATE(newCandStage)}
        onClose={()=>setShowNewCandidate(false)}
        onUpdate={newC=>{ if(newC.name.trim()) { if(mode==='recruiter') setRecruiterCandidates(cs=>[...cs,newC]); else setCandidates(cs=>[...cs,newC]); } setShowNewCandidate(false); }}
        isNew
      />}
      {schedRecruiter && !showCandidateForm && <SchedLinkModal recruiter={schedRecruiter} onClose={()=>setSchedRecruiter(null)} onPreview={()=>setShowCandidateForm(true)}/>}
      {schedRecruiter && showCandidateForm && <CandidateFormModal recruiter={schedRecruiter} onClose={()=>{ setShowCandidateForm(false); }}/>}
      {showLogin && (
        <RecruiterLogin
          onSuccess={()=>{ setShowLogin(false); setMode('recruiter'); }}
          onCancel={()=>setShowLogin(false)}
        />
      )}
    </div>
  );
}
