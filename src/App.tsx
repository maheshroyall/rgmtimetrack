import { useState, useEffect, useCallback } from "react";

// ─── Types ───────────────────────────────────────────────────────────────────

interface UserProfile {
  name: string;
  rollNo: string;
  branch: string;
  section: string;
  semester: string;
  email: string;
}

interface ClassEntry {
  id: string;
  day: string;
  period: number;
  subject: string;
  faculty: string;
  room: string;
  color: string;
}

type View = "dashboard" | "add" | "weekly" | "day" | "profile";

// ─── Constants ────────────────────────────────────────────────────────────────

const DAYS = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];

const PERIODS = [
  { id: 1, label: "1st Period", short: "P1", time: "9:00 – 10:40", start: 9, end: 10.67, type: "class" },
  { id: -1, label: "Break", short: "BRK", time: "10:40 – 11:00", start: 10.67, end: 11, type: "break" },
  { id: 2, label: "2nd Period", short: "P2", time: "11:00 – 12:40", start: 11, end: 12.67, type: "class" },
  { id: -2, label: "Lunch", short: "LCH", time: "12:40 – 1:50", start: 12.67, end: 13.83, type: "break" },
  { id: 3, label: "3rd Period", short: "P3", time: "1:50 – 3:30", start: 13.83, end: 15.5, type: "class" },
  { id: 4, label: "4th Period", short: "P4", time: "3:30 – 4:20", start: 15.5, end: 16.33, type: "class" },
];

const CLASS_PERIODS = PERIODS.filter((p) => p.type === "class");

const COLORS = [
  { hex: "#4F6EF7", name: "Indigo" },
  { hex: "#10B981", name: "Emerald" },
  { hex: "#F59E0B", name: "Amber" },
  { hex: "#EF4444", name: "Red" },
  { hex: "#8B5CF6", name: "Violet" },
  { hex: "#EC4899", name: "Pink" },
  { hex: "#06B6D4", name: "Cyan" },
  { hex: "#F97316", name: "Orange" },
  { hex: "#84CC16", name: "Lime" },
  { hex: "#6366F1", name: "Purple" },
];

const BRANCHES = ["CSE", "ECE", "EEE", "MECH", "CIVIL", "IT", "AIDS", "AIML", "MBA", "MCA"];
const SEMESTERS = ["I", "II", "III", "IV", "V", "VI", "VII", "VIII"];
const SECTIONS = ["A", "B", "C", "D", "E"];
const STORAGE_KEYS = { user: "rgm_user_v2", classes: "rgm_classes_v2" };

// ─── Helpers ──────────────────────────────────────────────────────────────────

const uid = () => Math.random().toString(36).slice(2, 9);
const todayName = () => {
  const d = new Date().getDay();
  if (d === 0) return DAYS[0];
  if (d === 6) return DAYS[5];
  return DAYS[d - 1];
};
const nowHour = () => {
  const n = new Date();
  return n.getHours() + n.getMinutes() / 60;
};
const currentPeriodId = () => {
  const h = nowHour();
  for (const p of PERIODS) {
    if (p.type === "class" && h >= p.start && h < p.end) return p.id;
  }
  return null;
};

// ─── Global Styles ────────────────────────────────────────────────────────────

const GLOBAL_STYLE = `
  @import url('https://fonts.googleapis.com/css2?family=Syne:wght@400;500;600;700;800&family=DM+Sans:ital,wght@0,300;0,400;0,500;0,600;1,400&display=swap');

  *, *::before, *::after { box-sizing: border-box; margin: 0; padding: 0; }

  :root {
    --bg: #0F1117;
    --bg2: #161B27;
    --bg3: #1E2535;
    --bg4: #252D40;
    --border: rgba(255,255,255,0.07);
    --border2: rgba(255,255,255,0.13);
    --text: #F0F2F8;
    --text2: #8B92A8;
    --text3: #5A6378;
    --accent: #4F6EF7;
    --accent2: #7B94FF;
    --success: #10B981;
    --warn: #F59E0B;
    --danger: #EF4444;
    --radius: 10px;
    --radius-lg: 16px;
    --sidebar: 240px;
    --header: 64px;
    --font-head: 'Syne', sans-serif;
    --font-body: 'DM Sans', sans-serif;
    --trans: 0.18s cubic-bezier(0.4,0,0.2,1);
  }

  html, body, #root { height: 100%; }
  body {
    font-family: var(--font-body);
    background: var(--bg);
    color: var(--text);
    line-height: 1.6;
    overflow-x: hidden;
  }
  input, select, textarea, button { font-family: var(--font-body); }

  ::-webkit-scrollbar { width: 5px; height: 5px; }
  ::-webkit-scrollbar-track { background: transparent; }
  ::-webkit-scrollbar-thumb { background: var(--bg4); border-radius: 3px; }

  .fade-in { animation: fadeIn 0.3s ease; }
  @keyframes fadeIn { from { opacity:0; transform:translateY(6px); } to { opacity:1; transform:translateY(0); } }

  .field-label {
    font-size: 11px;
    font-weight: 600;
    color: var(--text3);
    margin-bottom: 6px;
    text-transform: uppercase;
    letter-spacing: 0.07em;
    display: block;
  }

  .input-base {
    width: 100%;
    background: var(--bg3);
    border: 1px solid var(--border2);
    border-radius: var(--radius);
    color: var(--text);
    font-size: 14px;
    padding: 10px 14px;
    outline: none;
    transition: border-color var(--trans), box-shadow var(--trans);
    appearance: none;
    -webkit-appearance: none;
  }
  .input-base:focus { border-color: var(--accent); box-shadow: 0 0 0 3px rgba(79,110,247,0.15); }
  .input-base::placeholder { color: var(--text3); }
  select.input-base { background-image: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='12' height='8' viewBox='0 0 12 8'%3E%3Cpath fill='%235A6378' d='M1 1l5 5 5-5'/%3E%3C/svg%3E"); background-repeat: no-repeat; background-position: right 12px center; padding-right: 32px; }

  .btn-primary {
    background: var(--accent);
    color: #fff;
    border: none;
    border-radius: var(--radius);
    font-size: 14px;
    font-weight: 600;
    padding: 11px 20px;
    cursor: pointer;
    transition: opacity var(--trans), transform var(--trans);
    font-family: var(--font-body);
  }
  .btn-primary:hover { opacity: 0.88; }
  .btn-primary:active { transform: scale(0.98); }

  .card {
    background: var(--bg2);
    border: 1px solid var(--border);
    border-radius: var(--radius-lg);
    padding: 22px 26px;
  }

  .metric-card {
    background: var(--bg3);
    border: 1px solid var(--border);
    border-radius: var(--radius-lg);
    padding: 20px 22px;
  }

  .tag {
    display: inline-flex;
    align-items: center;
    padding: 3px 9px;
    border-radius: 20px;
    font-size: 11px;
    font-weight: 600;
    letter-spacing: 0.03em;
  }

  .nav-item {
    display: flex;
    align-items: center;
    gap: 10px;
    padding: 10px 14px;
    border-radius: var(--radius);
    cursor: pointer;
    transition: background var(--trans), color var(--trans);
    font-size: 14px;
    font-weight: 500;
    color: var(--text2);
    border: none;
    background: none;
    width: 100%;
    text-align: left;
    font-family: var(--font-body);
  }
  .nav-item:hover { background: var(--bg3); color: var(--text); }
  .nav-item.active { background: rgba(79,110,247,0.14); color: var(--accent2); }

  .class-chip {
    border-radius: 8px;
    padding: 9px 12px;
    font-size: 12px;
    line-height: 1.4;
    transition: transform var(--trans);
  }
  .class-chip:hover { transform: scale(1.02); }

  .day-pill {
    padding: 7px 18px;
    border-radius: 22px;
    font-size: 13px;
    font-weight: 500;
    cursor: pointer;
    border: 1px solid var(--border2);
    background: var(--bg3);
    color: var(--text2);
    transition: all var(--trans);
    font-family: var(--font-body);
    white-space: nowrap;
  }
  .day-pill:hover { border-color: var(--accent); color: var(--accent2); }
  .day-pill.active { background: var(--accent); border-color: var(--accent); color: #fff; font-weight: 600; }

  .del-btn {
    opacity: 0;
    background: rgba(239,68,68,0.12);
    border: none;
    color: var(--danger);
    border-radius: 6px;
    padding: 4px 8px;
    font-size: 13px;
    cursor: pointer;
    transition: opacity var(--trans);
    font-family: var(--font-body);
    line-height: 1;
    flex-shrink: 0;
  }
  .entry-row { border-radius: 8px; transition: background var(--trans); }
  .entry-row:hover { background: var(--bg3); }
  .entry-row:hover .del-btn { opacity: 1; }

  .grid-cell {
    border-right: 1px solid var(--border);
    border-bottom: 1px solid var(--border);
    padding: 8px 10px;
    min-height: 88px;
    vertical-align: top;
    transition: background var(--trans);
  }
  .grid-cell:hover { background: rgba(79,110,247,0.04); }

  .stat-bar { height: 4px; border-radius: 2px; background: var(--bg4); overflow: hidden; margin-top: 10px; }
  .stat-bar-fill { height: 100%; border-radius: 2px; transition: width 0.9s cubic-bezier(0.4,0,0.2,1); }

  .now-badge {
    display: inline-flex; align-items: center; gap: 5px;
    background: rgba(16,185,129,0.14); color: var(--success);
    border-radius: 20px; padding: 3px 10px;
    font-size: 11px; font-weight: 600; letter-spacing: 0.04em;
  }
  .now-dot { width: 6px; height: 6px; border-radius: 50%; background: var(--success); animation: pulse 1.4s infinite; }
  @keyframes pulse { 0%,100%{opacity:1;} 50%{opacity:0.25;} }

  .avatar {
    border-radius: 50%;
    display: flex; align-items: center; justify-content: center;
    font-weight: 700; font-family: var(--font-head);
    background: rgba(79,110,247,0.14); color: var(--accent2);
    flex-shrink: 0;
  }

  @media (max-width: 960px) {
    .sidebar { display: none !important; }
    .main-wrap { margin-left: 0 !important; }
    .top-bar { left: 0 !important; }
  }
`;

// ─── Icons ────────────────────────────────────────────────────────────────────

const Ic = {
  home: (s=18) => <svg width={s} height={s} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="m3 9 9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/><polyline points="9 22 9 12 15 12 15 22"/></svg>,
  plus: (s=18) => <svg width={s} height={s} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>,
  grid: (s=18) => <svg width={s} height={s} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect x="3" y="3" width="7" height="7"/><rect x="14" y="3" width="7" height="7"/><rect x="14" y="14" width="7" height="7"/><rect x="3" y="14" width="7" height="7"/></svg>,
  cal: (s=18) => <svg width={s} height={s} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect x="3" y="4" width="18" height="18" rx="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/></svg>,
  user: (s=18) => <svg width={s} height={s} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/></svg>,
  clock: (s=15) => <svg width={s} height={s} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/></svg>,
  trash: (s=14) => <svg width={s} height={s} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polyline points="3 6 5 6 21 6"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2"/></svg>,
  check: (s=13) => <svg width={s} height={s} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><polyline points="20 6 9 17 4 12"/></svg>,
  alert: (s=13) => <svg width={s} height={s} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="12"/><line x1="12" y1="16" x2="12.01" y2="16"/></svg>,
  book: (s=15) => <svg width={s} height={s} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20"/><path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z"/></svg>,
  out: (s=15) => <svg width={s} height={s} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><polyline points="16 17 21 12 16 7"/><line x1="21" y1="12" x2="9" y2="12"/></svg>,
};

// ─── Onboarding ───────────────────────────────────────────────────────────────

function Onboarding({ onSave }: { onSave: (u: UserProfile) => void }) {
  const [form, setForm] = useState<UserProfile>({ name: "", rollNo: "", branch: "CSE", section: "A", semester: "I", email: "" });
  const [err, setErr] = useState("");
  const set = (k: keyof UserProfile, v: string) => setForm(f => ({ ...f, [k]: v }));

  const submit = () => {
    if (!form.name.trim() || !form.rollNo.trim()) { setErr("Name and Roll Number are required."); return; }
    onSave(form);
  };

  return (
    <>
      <style>{GLOBAL_STYLE}</style>
      <div style={{ minHeight: "100vh", background: "var(--bg)", display: "flex", alignItems: "center", justifyContent: "center", padding: 40 }}>
        <div style={{ display: "flex", gap: 80, alignItems: "center", maxWidth: 1000, width: "100%" }}>

          {/* Left hero */}
          <div style={{ flex: 1 }}>
            <div style={{ display: "inline-flex", alignItems: "center", gap: 8, marginBottom: 36, padding: "7px 16px", background: "rgba(79,110,247,0.1)", borderRadius: 30, border: "1px solid rgba(79,110,247,0.22)" }}>
              <div style={{ width: 7, height: 7, borderRadius: "50%", background: "#4F6EF7" }} />
              <span style={{ fontSize: 12, color: "#7B94FF", fontWeight: 600, letterSpacing: "0.06em" }}>RGM TIMETRACK</span>
            </div>
            <h1 style={{ fontFamily: "var(--font-head)", fontSize: 54, fontWeight: 800, lineHeight: 1.08, color: "var(--text)", marginBottom: 20 }}>
              Your timetable,<br />
              <span style={{ color: "#4F6EF7" }}>perfectly tracked.</span>
            </h1>
            <p style={{ fontSize: 16, color: "var(--text2)", lineHeight: 1.9, maxWidth: 380, marginBottom: 40 }}>
              Add your class schedule once. Get a full weekly grid, day-by-day timeline, live class detection, and conflict prevention — all in one place.
            </p>
            <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
              {["Smart conflict detection — no double bookings", "Real-time 'Happening Now' class indicator", "Weekly grid + daily timeline views", "Saved locally — no login, no server"].map(f => (
                <div key={f} style={{ display: "flex", alignItems: "center", gap: 12, fontSize: 14, color: "var(--text2)" }}>
                  <div style={{ width: 22, height: 22, borderRadius: "50%", background: "rgba(16,185,129,0.14)", display: "flex", alignItems: "center", justifyContent: "center", color: "#10B981", flexShrink: 0 }}>{Ic.check(11)}</div>
                  {f}
                </div>
              ))}
            </div>
          </div>

          {/* Right form */}
          <div style={{ width: 400, background: "var(--bg2)", border: "1px solid var(--border2)", borderRadius: 20, padding: 40 }} className="fade-in">
            <div style={{ fontFamily: "var(--font-head)", fontSize: 22, fontWeight: 700, marginBottom: 4 }}>Create your profile</div>
            <p style={{ fontSize: 13, color: "var(--text2)", marginBottom: 28 }}>One-time setup. Data is saved to this browser.</p>
            <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
              <div><label className="field-label">Full Name</label><input className="input-base" placeholder="e.g. Ravi Kumar" value={form.name} onChange={e => set("name", e.target.value)} /></div>
              <div><label className="field-label">Roll Number</label><input className="input-base" placeholder="e.g. 21VV1A0501" value={form.rollNo} onChange={e => set("rollNo", e.target.value)} /></div>
              <div><label className="field-label">Email (optional)</label><input className="input-base" placeholder="student@rgmcet.edu.in" type="email" value={form.email} onChange={e => set("email", e.target.value)} /></div>
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: 10 }}>
                <div><label className="field-label">Branch</label><select className="input-base" value={form.branch} onChange={e => set("branch", e.target.value)}>{BRANCHES.map(b => <option key={b}>{b}</option>)}</select></div>
                <div><label className="field-label">Section</label><select className="input-base" value={form.section} onChange={e => set("section", e.target.value)}>{SECTIONS.map(s => <option key={s}>{s}</option>)}</select></div>
                <div><label className="field-label">Semester</label><select className="input-base" value={form.semester} onChange={e => set("semester", e.target.value)}>{SEMESTERS.map(s => <option key={s}>{s}</option>)}</select></div>
              </div>
              {err && <div style={{ display: "flex", alignItems: "center", gap: 8, padding: "10px 14px", background: "rgba(239,68,68,0.1)", border: "1px solid rgba(239,68,68,0.2)", borderRadius: "var(--radius)", fontSize: 13, color: "var(--danger)" }}>{Ic.alert()} {err}</div>}
              <button className="btn-primary" onClick={submit} style={{ width: "100%", padding: 13, fontSize: 15, marginTop: 4 }}>Get Started →</button>
            </div>
          </div>

        </div>
      </div>
    </>
  );
}

// ─── Sidebar ──────────────────────────────────────────────────────────────────

function Sidebar({ view, setView, user }: { view: View; setView: (v: View) => void; user: UserProfile }) {
  const initials = user.name.split(" ").map(w => w[0]).slice(0, 2).join("").toUpperCase();
  const nav = [
    { id: "dashboard" as View, label: "Dashboard", icon: Ic.home() },
    { id: "add" as View, label: "Add Class", icon: Ic.plus() },
    { id: "weekly" as View, label: "Weekly View", icon: Ic.grid() },
    { id: "day" as View, label: "Day View", icon: Ic.cal() },
    { id: "profile" as View, label: "Profile", icon: Ic.user() },
  ];
  return (
    <aside className="sidebar" style={{ width: "var(--sidebar)", background: "var(--bg2)", borderRight: "1px solid var(--border)", position: "fixed", top: 0, left: 0, bottom: 0, display: "flex", flexDirection: "column", zIndex: 100, padding: "0 12px" }}>
      <div style={{ padding: "22px 4px 22px", borderBottom: "1px solid var(--border)" }}>
        <div style={{ fontFamily: "var(--font-head)", fontSize: 18, fontWeight: 800, letterSpacing: -0.4 }}><span style={{ color: "#4F6EF7" }}>RGM</span> TimeTrack</div>
        <div style={{ fontSize: 10, color: "var(--text3)", marginTop: 3, letterSpacing: "0.07em", fontWeight: 600 }}>STUDENT PORTAL</div>
      </div>
      <nav style={{ flex: 1, padding: "14px 0", display: "flex", flexDirection: "column", gap: 3 }}>
        {nav.map(item => (
          <button key={item.id} className={`nav-item${view === item.id ? " active" : ""}`} onClick={() => setView(item.id)}>
            <span style={{ opacity: view === item.id ? 1 : 0.55, color: view === item.id ? "#4F6EF7" : "inherit" }}>{item.icon}</span>
            {item.label}
          </button>
        ))}
      </nav>
      <div style={{ padding: "14px 4px", borderTop: "1px solid var(--border)" }}>
        <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
          <div className="avatar" style={{ width: 34, height: 34, fontSize: 13 }}>{initials}</div>
          <div style={{ minWidth: 0 }}>
            <div style={{ fontSize: 13, fontWeight: 600, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{user.name}</div>
            <div style={{ fontSize: 11, color: "var(--text3)" }}>{user.branch} · Sec {user.section}</div>
          </div>
        </div>
      </div>
    </aside>
  );
}

// ─── Top Bar ──────────────────────────────────────────────────────────────────

function TopBar({ title, sub }: { title: string; sub?: string }) {
  const [time, setTime] = useState(new Date());
  useEffect(() => { const t = setInterval(() => setTime(new Date()), 30000); return () => clearInterval(t); }, []);
  return (
    <header className="top-bar" style={{ height: "var(--header)", background: "rgba(15,17,23,0.9)", backdropFilter: "blur(14px)", borderBottom: "1px solid var(--border)", position: "fixed", top: 0, left: "var(--sidebar)", right: 0, display: "flex", alignItems: "center", justifyContent: "space-between", padding: "0 32px", zIndex: 99 }}>
      <div>
        <div style={{ fontFamily: "var(--font-head)", fontSize: 18, fontWeight: 700 }}>{title}</div>
        {sub && <div style={{ fontSize: 12, color: "var(--text3)", marginTop: 1 }}>{sub}</div>}
      </div>
      <div style={{ display: "flex", alignItems: "center", gap: 8, fontSize: 13, color: "var(--text2)" }}>
        {Ic.clock()}
        <span style={{ fontWeight: 600 }}>{time.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}</span>
        <span style={{ color: "var(--text3)", margin: "0 2px" }}>·</span>
        <span>{time.toLocaleDateString("en-IN", { weekday: "long", month: "short", day: "numeric" })}</span>
      </div>
    </header>
  );
}

const PAGE = { padding: "calc(var(--header) + 30px) 32px 40px" };

// ─── Dashboard ────────────────────────────────────────────────────────────────

function Dashboard({ user, classes }: { user: UserProfile; classes: ClassEntry[] }) {
  const today = todayName();
  const todayClasses = classes.filter(c => c.day === today);
  const totalSubjects = [...new Set(classes.map(c => c.subject))].length;
  const pid = currentPeriodId();
  const currentClass = pid !== null ? todayClasses.find(c => c.period === pid) : null;
  const filled = CLASS_PERIODS.filter(p => todayClasses.find(c => c.period === p.id)).length;
  const pct = Math.round((filled / 4) * 100);
  const h = nowHour();
  const greeting = h < 12 ? "Good morning" : h < 17 ? "Good afternoon" : "Good evening";

  return (
    <div className="fade-in">
      <TopBar title={`${greeting}, ${user.name.split(" ")[0]} 👋`} sub={`${user.branch} · Semester ${user.semester} · Section ${user.section} · ${today}`} />
      <div style={PAGE}>

        {/* Metric cards */}
        <div style={{ display: "grid", gridTemplateColumns: "repeat(4, 1fr)", gap: 16, marginBottom: 28 }}>
          {[
            { label: "Today's classes", value: todayClasses.length, max: 4, color: "#4F6EF7", icon: Ic.cal(16) },
            { label: "Total subjects", value: totalSubjects, max: 12, color: "#10B981", icon: Ic.book(16) },
            { label: "Total entries", value: classes.length, max: 24, color: "#F59E0B", icon: Ic.grid(16) },
            { label: "Today filled", value: pct + "%", maxPct: pct, color: "#8B5CF6", icon: Ic.clock(16) },
          ].map(m => (
            <div className="metric-card" key={m.label}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 12 }}>
                <div style={{ fontSize: 12, color: "var(--text2)", fontWeight: 500 }}>{m.label}</div>
                <div style={{ color: m.color, opacity: 0.65 }}>{m.icon}</div>
              </div>
              <div style={{ fontSize: 34, fontWeight: 700, fontFamily: "var(--font-head)", color: m.color, lineHeight: 1 }}>{m.value}</div>
              <div className="stat-bar"><div className="stat-bar-fill" style={{ width: `${m.maxPct !== undefined ? m.maxPct : Math.min(100, ((m.value as number) / m.max!) * 100)}%`, background: m.color }} /></div>
            </div>
          ))}
        </div>

        <div style={{ display: "grid", gridTemplateColumns: "1fr 360px", gap: 24 }}>

          {/* Today schedule */}
          <div className="card">
            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 22 }}>
              <div style={{ fontFamily: "var(--font-head)", fontSize: 16, fontWeight: 700 }}>Today — {today}</div>
              {currentClass && <div className="now-badge"><div className="now-dot" />Live now</div>}
            </div>
            {PERIODS.map(p => {
              if (p.type === "break") return (
                <div key={p.id} style={{ display: "flex", alignItems: "center", gap: 16, padding: "5px 0", opacity: 0.35 }}>
                  <div style={{ width: 82, fontSize: 11, color: "var(--text3)", textAlign: "right", flexShrink: 0 }}>{p.time}</div>
                  <div style={{ flex: 1, height: 1, background: "var(--border2)", position: "relative" }}>
                    <span style={{ position: "absolute", left: "50%", top: "50%", transform: "translate(-50%,-50%)", background: "var(--bg2)", padding: "0 10px", fontSize: 10, color: "var(--text3)", letterSpacing: "0.07em", whiteSpace: "nowrap" }}>{p.label.toUpperCase()}</span>
                  </div>
                </div>
              );
              const cls = todayClasses.find(c => c.period === p.id);
              const isNow = p.id === pid;
              return (
                <div key={p.id} style={{ display: "flex", alignItems: "center", gap: 16, padding: "12px 0", borderBottom: "1px solid var(--border)" }}>
                  <div style={{ width: 82, textAlign: "right", flexShrink: 0 }}>
                    <div style={{ fontSize: 11, color: isNow ? "var(--accent2)" : "var(--text3)" }}>{p.time}</div>
                    <div style={{ fontSize: 12, fontWeight: 600, color: isNow ? "var(--accent2)" : "var(--text2)", marginTop: 2 }}>{p.label}</div>
                  </div>
                  <div style={{ width: 3, height: 54, borderRadius: 2, background: cls ? cls.color : "var(--bg4)", flexShrink: 0 }} />
                  <div style={{ flex: 1, minWidth: 0 }}>
                    {cls ? (
                      <div>
                        <div style={{ fontWeight: 600, fontSize: 14, color: isNow ? cls.color : "var(--text)" }}>{cls.subject}</div>
                        <div style={{ fontSize: 12, color: "var(--text2)", marginTop: 3 }}>
                          {cls.faculty}{cls.faculty && cls.room && <span style={{ margin: "0 6px", color: "var(--text3)" }}>·</span>}{cls.room && `Room ${cls.room}`}
                        </div>
                      </div>
                    ) : <div style={{ fontSize: 13, color: "var(--text3)", fontStyle: "italic" }}>Free slot</div>}
                  </div>
                  {isNow && cls && <div className="now-badge"><div className="now-dot" />Now</div>}
                </div>
              );
            })}
          </div>

          {/* Right column */}
          <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
            {currentClass ? (
              <div style={{ background: currentClass.color + "16", border: `1px solid ${currentClass.color}40`, borderRadius: "var(--radius-lg)", padding: "20px 22px" }}>
                <div style={{ fontSize: 11, fontWeight: 600, letterSpacing: "0.08em", color: "var(--text2)", marginBottom: 10 }}>HAPPENING NOW</div>
                <div style={{ fontSize: 22, fontWeight: 700, fontFamily: "var(--font-head)", color: currentClass.color, marginBottom: 10 }}>{currentClass.subject}</div>
                <div style={{ fontSize: 13, color: "var(--text2)", display: "flex", flexDirection: "column", gap: 5 }}>
                  {currentClass.faculty && <span>👨‍🏫 {currentClass.faculty}</span>}
                  {currentClass.room && <span>🏫 Room {currentClass.room}</span>}
                </div>
              </div>
            ) : (
              <div className="metric-card" style={{ textAlign: "center", padding: "30px 20px" }}>
                <div style={{ fontSize: 36, marginBottom: 8 }}>☕</div>
                <div style={{ fontSize: 14, fontWeight: 500 }}>No class right now</div>
                <div style={{ fontSize: 12, color: "var(--text3)", marginTop: 4 }}>Enjoy the break!</div>
              </div>
            )}

            <div className="card" style={{ flex: 1 }}>
              <div style={{ fontFamily: "var(--font-head)", fontSize: 14, fontWeight: 700, marginBottom: 14 }}>All Subjects</div>
              {[...new Set(classes.map(c => c.subject))].length === 0
                ? <div style={{ fontSize: 13, color: "var(--text3)", fontStyle: "italic" }}>No subjects added yet. Go to "Add Class" to get started.</div>
                : [...new Set(classes.map(c => c.subject))].map(sub => {
                  const e = classes.filter(c => c.subject === sub);
                  const col = e[0].color;
                  return (
                    <div key={sub} style={{ display: "flex", alignItems: "center", justifyContent: "space-between", padding: "9px 0", borderBottom: "1px solid var(--border)" }}>
                      <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                        <div style={{ width: 8, height: 8, borderRadius: "50%", background: col, flexShrink: 0 }} />
                        <span style={{ fontSize: 13, fontWeight: 500 }}>{sub}</span>
                      </div>
                      <span className="tag" style={{ background: col + "20", color: col }}>{e.length}/wk</span>
                    </div>
                  );
                })}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

// ─── Add Class ────────────────────────────────────────────────────────────────

function AddClass({ classes, onAdd, onDelete }: { classes: ClassEntry[]; onAdd: (c: ClassEntry) => void; onDelete: (id: string) => void }) {
  const [day, setDay] = useState(DAYS[0]);
  const [period, setPeriod] = useState(1);
  const [subject, setSubject] = useState("");
  const [faculty, setFaculty] = useState("");
  const [room, setRoom] = useState("");
  const [color, setColor] = useState(COLORS[0].hex);
  const [err, setErr] = useState("");
  const [ok, setOk] = useState(false);

  const handleAdd = () => {
    if (!subject.trim()) { setErr("Subject name is required."); return; }
    const conflict = classes.find(c => c.day === day && c.period === period);
    if (conflict) { setErr(`${day} – ${CLASS_PERIODS.find(p => p.id === period)?.label} already has "${conflict.subject}". Delete it first.`); return; }
    setErr("");
    onAdd({ id: uid(), day, period, subject: subject.trim(), faculty: faculty.trim(), room: room.trim(), color });
    setSubject(""); setFaculty(""); setRoom("");
    setOk(true); setTimeout(() => setOk(false), 2200);
  };

  const dayEntries = classes.filter(c => c.day === day);

  return (
    <div className="fade-in">
      <TopBar title="Add Class" sub="Fill details and pick a slot" />
      <div style={PAGE}>
        <div style={{ display: "grid", gridTemplateColumns: "400px 1fr", gap: 28, alignItems: "start" }}>

          {/* Form */}
          <div className="card">
            <div style={{ fontFamily: "var(--font-head)", fontSize: 16, fontWeight: 700, marginBottom: 20 }}>Class Details</div>
            <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
                <div><label className="field-label">Day</label><select className="input-base" value={day} onChange={e => setDay(e.target.value)}>{DAYS.map(d => <option key={d}>{d}</option>)}</select></div>
                <div><label className="field-label">Period</label><select className="input-base" value={period} onChange={e => setPeriod(+e.target.value)}>{CLASS_PERIODS.map(p => <option key={p.id} value={p.id}>{p.label}</option>)}</select></div>
              </div>
              <div style={{ fontSize: 12, color: "var(--text3)", marginTop: -8 }}>Selected: {CLASS_PERIODS.find(p => p.id === period)?.time}</div>
              <div><label className="field-label">Subject Name</label><input className="input-base" placeholder="e.g. Data Structures" value={subject} onChange={e => setSubject(e.target.value)} onKeyDown={e => e.key === "Enter" && handleAdd()} /></div>
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
                <div><label className="field-label">Faculty</label><input className="input-base" placeholder="e.g. Dr. Rao" value={faculty} onChange={e => setFaculty(e.target.value)} /></div>
                <div><label className="field-label">Room / Hall</label><input className="input-base" placeholder="e.g. 301-A" value={room} onChange={e => setRoom(e.target.value)} /></div>
              </div>
              <div>
                <label className="field-label">Color Tag</label>
                <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
                  {COLORS.map(c => <div key={c.hex} onClick={() => setColor(c.hex)} title={c.name} style={{ width: 26, height: 26, borderRadius: "50%", background: c.hex, cursor: "pointer", border: color === c.hex ? "3px solid var(--text)" : "3px solid transparent", transition: "all 0.15s", transform: color === c.hex ? "scale(1.18)" : "scale(1)" }} />)}
                </div>
              </div>
              {err && <div style={{ display: "flex", alignItems: "center", gap: 8, padding: "10px 14px", background: "rgba(239,68,68,0.1)", border: "1px solid rgba(239,68,68,0.2)", borderRadius: "var(--radius)", fontSize: 13, color: "var(--danger)" }}>{Ic.alert()} {err}</div>}
              {ok && <div style={{ display: "flex", alignItems: "center", gap: 8, padding: "10px 14px", background: "rgba(16,185,129,0.1)", border: "1px solid rgba(16,185,129,0.2)", borderRadius: "var(--radius)", fontSize: 13, color: "var(--success)" }}>{Ic.check()} Class added!</div>}
              <button className="btn-primary" onClick={handleAdd} style={{ width: "100%", marginTop: 4 }}>+ Add Class</button>
            </div>
          </div>

          {/* Right: day preview + all entries */}
          <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>
            <div className="card">
              <div style={{ fontFamily: "var(--font-head)", fontSize: 15, fontWeight: 700, marginBottom: 18 }}>{day}'s Schedule Preview</div>
              {PERIODS.map(p => {
                if (p.type === "break") return (
                  <div key={p.id} style={{ display: "flex", alignItems: "center", gap: 14, padding: "5px 0", opacity: 0.35 }}>
                    <div style={{ width: 88, fontSize: 11, color: "var(--text3)", flexShrink: 0 }}>{p.time}</div>
                    <div style={{ flex: 1, borderTop: "1px dashed var(--border2)", position: "relative" }}>
                      <span style={{ position: "absolute", left: "40%", top: "50%", transform: "translate(-50%,-50%)", background: "var(--bg2)", padding: "0 8px", fontSize: 10, color: "var(--text3)", letterSpacing: "0.06em" }}>{p.label.toUpperCase()}</span>
                    </div>
                  </div>
                );
                const cls = dayEntries.find(c => c.period === p.id);
                return (
                  <div key={p.id} className="entry-row" style={{ display: "flex", alignItems: "center", gap: 14, padding: "10px 8px", marginBottom: 2 }}>
                    <div style={{ width: 88, flexShrink: 0 }}>
                      <div style={{ fontSize: 12, fontWeight: 600, color: "var(--text2)" }}>{p.label}</div>
                      <div style={{ fontSize: 11, color: "var(--text3)" }}>{p.time}</div>
                    </div>
                    <div style={{ width: 3, height: 46, borderRadius: 2, background: cls ? cls.color : "var(--bg4)", flexShrink: 0 }} />
                    <div style={{ flex: 1, minWidth: 0 }}>
                      {cls ? (
                        <div>
                          <div style={{ fontWeight: 600, fontSize: 14, color: cls.color }}>{cls.subject}</div>
                          <div style={{ fontSize: 12, color: "var(--text2)", marginTop: 2 }}>{cls.faculty}{cls.faculty && cls.room && " · "}{cls.room && `Room ${cls.room}`}</div>
                        </div>
                      ) : <div style={{ fontSize: 13, color: "var(--text3)", fontStyle: "italic" }}>Free</div>}
                    </div>
                    {cls && <button className="del-btn" onClick={() => onDelete(cls.id)}>{Ic.trash()}</button>}
                  </div>
                );
              })}
            </div>

            {/* All entries compact */}
            {classes.length > 0 && (
              <div className="card">
                <div style={{ fontFamily: "var(--font-head)", fontSize: 15, fontWeight: 700, marginBottom: 16 }}>All Added Entries</div>
                <div style={{ display: "flex", flexDirection: "column", gap: 4, maxHeight: 320, overflowY: "auto" }}>
                  {DAYS.map(d => {
                    const dc = classes.filter(c => c.day === d);
                    if (!dc.length) return null;
                    return (
                      <div key={d} style={{ marginBottom: 8 }}>
                        <div style={{ fontSize: 11, fontWeight: 600, color: "var(--text3)", letterSpacing: "0.07em", marginBottom: 6, padding: "0 8px" }}>{d.toUpperCase()}</div>
                        {dc.map(cls => (
                          <div key={cls.id} className="entry-row" style={{ display: "flex", alignItems: "center", gap: 10, padding: "7px 8px", marginBottom: 1 }}>
                            <div style={{ width: 8, height: 8, borderRadius: "50%", background: cls.color, flexShrink: 0 }} />
                            <div style={{ flex: 1, minWidth: 0 }}>
                              <span style={{ fontWeight: 500, fontSize: 13 }}>{cls.subject}</span>
                              <span style={{ fontSize: 11, color: "var(--text3)", marginLeft: 8 }}>{CLASS_PERIODS.find(p => p.id === cls.period)?.label} · {CLASS_PERIODS.find(p => p.id === cls.period)?.time}</span>
                            </div>
                            <button className="del-btn" onClick={() => onDelete(cls.id)}>{Ic.trash()}</button>
                          </div>
                        ))}
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

// ─── Weekly View ──────────────────────────────────────────────────────────────

function WeeklyView({ classes }: { classes: ClassEntry[] }) {
  const today = todayName();
  const subjects = [...new Set(classes.map(c => c.subject))];

  return (
    <div className="fade-in">
      <TopBar title="Weekly Timetable" sub="Your full week at a glance" />
      <div style={PAGE}>
        <div className="card" style={{ padding: 0, marginBottom: 24, overflowX: "auto" }}>
          <table style={{ width: "100%", borderCollapse: "collapse", minWidth: 760 }}>
            <thead>
              <tr>
                <th style={{ padding: "16px 20px", textAlign: "left", fontSize: 11, fontWeight: 600, color: "var(--text3)", letterSpacing: "0.08em", borderBottom: "1px solid var(--border)", background: "var(--bg3)", width: 130, borderRadius: "16px 0 0 0" }}>PERIOD</th>
                {DAYS.map(d => (
                  <th key={d} style={{ padding: "14px 10px", textAlign: "center", fontFamily: "var(--font-head)", fontSize: 13, fontWeight: 700, color: d === today ? "#4F6EF7" : "var(--text2)", borderBottom: "1px solid var(--border)", background: d === today ? "rgba(79,110,247,0.08)" : "var(--bg3)", borderLeft: "1px solid var(--border)", minWidth: 120 }}>
                    {d.slice(0, 3).toUpperCase()}
                    {d === today && <div style={{ fontSize: 9, color: "#4F6EF7", fontWeight: 600, marginTop: 3, fontFamily: "var(--font-body)", letterSpacing: "0.06em" }}>TODAY</div>}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {PERIODS.map(p => {
                const isBreak = p.type === "break";
                return (
                  <tr key={p.id}>
                    <td style={{ padding: "12px 20px", background: isBreak ? "rgba(255,255,255,0.015)" : "transparent", borderBottom: "1px solid var(--border)", verticalAlign: "middle" }}>
                      <div style={{ fontSize: 12, fontWeight: isBreak ? 400 : 600, color: isBreak ? "var(--text3)" : "var(--text2)" }}>{p.label}</div>
                      <div style={{ fontSize: 11, color: "var(--text3)", marginTop: 2 }}>{p.time}</div>
                    </td>
                    {isBreak
                      ? DAYS.map(d => <td key={d} style={{ borderLeft: "1px solid var(--border)", borderBottom: "1px solid var(--border)", background: d === today ? "rgba(79,110,247,0.03)" : "rgba(255,255,255,0.01)", textAlign: "center", fontSize: 11, color: "var(--text3)", padding: 8 }}>{p.label === "Break" ? "— break —" : "— lunch —"}</td>)
                      : DAYS.map(d => {
                        const cls = classes.find(c => c.day === d && c.period === p.id);
                        return (
                          <td key={d} className="grid-cell" style={{ background: d === today ? "rgba(79,110,247,0.04)" : "transparent" }}>
                            {cls ? (
                              <div className="class-chip" style={{ background: cls.color + "18", borderLeft: `3px solid ${cls.color}` }}>
                                <div style={{ fontWeight: 600, fontSize: 13, color: cls.color }}>{cls.subject}</div>
                                {cls.faculty && <div style={{ fontSize: 11, color: "var(--text2)", marginTop: 3 }}>{cls.faculty}</div>}
                                {cls.room && <div style={{ fontSize: 11, color: "var(--text3)", marginTop: 1 }}>Rm {cls.room}</div>}
                              </div>
                            ) : <div style={{ fontSize: 11, color: "var(--border2)", textAlign: "center", paddingTop: 22 }}>—</div>}
                          </td>
                        );
                      })}
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        {subjects.length > 0 && (
          <>
            <div style={{ fontFamily: "var(--font-head)", fontSize: 15, fontWeight: 700, marginBottom: 16 }}>Subject Summary</div>
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(210px, 1fr))", gap: 14 }}>
              {subjects.map(sub => {
                const entries = classes.filter(c => c.subject === sub);
                const col = entries[0].color;
                const daySet = [...new Set(entries.map(e => e.day))];
                return (
                  <div key={sub} style={{ background: col + "12", border: `1px solid ${col}30`, borderRadius: "var(--radius-lg)", padding: "16px 18px" }}>
                    <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 8 }}>
                      <div style={{ width: 10, height: 10, borderRadius: "50%", background: col, flexShrink: 0 }} />
                      <div style={{ fontWeight: 600, fontSize: 14, color: "var(--text)" }}>{sub}</div>
                    </div>
                    <div style={{ fontSize: 12, color: "var(--text2)", marginBottom: 10 }}>{entries.length} class{entries.length > 1 ? "es" : ""} · {daySet.length} day{daySet.length > 1 ? "s" : ""}/week</div>
                    <div style={{ display: "flex", gap: 5, flexWrap: "wrap" }}>
                      {entries.map(e => <span key={e.id} className="tag" style={{ background: col + "22", color: col, fontSize: 10 }}>{e.day.slice(0, 3)} {CLASS_PERIODS.find(p => p.id === e.period)?.short}</span>)}
                    </div>
                  </div>
                );
              })}
            </div>
          </>
        )}
      </div>
    </div>
  );
}

// ─── Day View ─────────────────────────────────────────────────────────────────

function DayView({ classes }: { classes: ClassEntry[] }) {
  const [selDay, setSelDay] = useState(todayName());
  const dayClasses = classes.filter(c => c.day === selDay);
  const pid = currentPeriodId();

  return (
    <div className="fade-in">
      <TopBar title="Day View" sub="Detailed timeline for any day" />
      <div style={PAGE}>
        <div style={{ display: "flex", gap: 10, marginBottom: 28, flexWrap: "wrap" }}>
          {DAYS.map(d => {
            const cnt = classes.filter(c => c.day === d).length;
            const isToday = d === todayName();
            return (
              <button key={d} className={`day-pill${selDay === d ? " active" : ""}`} onClick={() => setSelDay(d)}>
                {d}
                {cnt > 0 && <span style={{ marginLeft: 7, background: selDay === d ? "rgba(255,255,255,0.22)" : "rgba(79,110,247,0.14)", color: selDay === d ? "#fff" : "#7B94FF", borderRadius: 10, fontSize: 10, padding: "1px 6px", fontWeight: 700 }}>{cnt}</span>}
                {isToday && selDay !== d && <span style={{ marginLeft: 5, fontSize: 13, color: "#4F6EF7", lineHeight: 1 }}>•</span>}
              </button>
            );
          })}
        </div>

        <div style={{ display: "grid", gridTemplateColumns: "1fr 280px", gap: 24, alignItems: "start" }}>
          {/* Timeline */}
          <div className="card">
            <div style={{ fontFamily: "var(--font-head)", fontSize: 16, fontWeight: 700, marginBottom: 26 }}>
              {selDay}
              {selDay === todayName() && <span style={{ marginLeft: 10, fontSize: 12, fontWeight: 400, fontFamily: "var(--font-body)", color: "var(--text3)" }}>— Today</span>}
            </div>
            {PERIODS.map(p => {
              if (p.type === "break") return (
                <div key={p.id} style={{ display: "flex", gap: 20, padding: "4px 0", alignItems: "center", opacity: 0.35 }}>
                  <div style={{ width: 72, textAlign: "right", fontSize: 11, color: "var(--text3)", flexShrink: 0 }}>{p.time}</div>
                  <div style={{ display: "flex", flexDirection: "column", alignItems: "center", width: 20, flexShrink: 0 }}><div style={{ flex: 1, width: 1, background: "var(--border2)", minHeight: 24 }} /></div>
                  <div style={{ fontSize: 11, color: "var(--text3)", letterSpacing: "0.07em" }}>{p.label.toUpperCase()}</div>
                </div>
              );
              const cls = dayClasses.find(c => c.period === p.id);
              const isNow = p.id === pid && selDay === todayName();
              return (
                <div key={p.id} style={{ display: "flex", gap: 20, paddingBottom: 14, alignItems: "flex-start" }}>
                  <div style={{ width: 72, textAlign: "right", flexShrink: 0, paddingTop: 14 }}>
                    <div style={{ fontSize: 11, color: isNow ? "var(--accent2)" : "var(--text3)", fontWeight: isNow ? 600 : 400 }}>{p.time.split("–")[0].trim()}</div>
                  </div>
                  <div style={{ display: "flex", flexDirection: "column", alignItems: "center", width: 20, flexShrink: 0 }}>
                    <div style={{ width: 13, height: 13, borderRadius: "50%", background: cls ? cls.color : "var(--bg4)", border: isNow ? `3px solid ${cls?.color || "var(--accent)"}` : "2px solid var(--bg4)", marginTop: 10, boxShadow: isNow ? `0 0 0 4px ${cls?.color || "#4F6EF7"}22` : "none", transition: "all 0.3s", flexShrink: 0 }} />
                    <div style={{ flex: 1, width: 2, background: "var(--border)", minHeight: 58, marginTop: 4 }} />
                  </div>
                  <div style={{ flex: 1, minWidth: 0, paddingTop: 6 }}>
                    <div style={{ fontSize: 12, fontWeight: 600, color: isNow ? "var(--accent2)" : "var(--text2)", marginBottom: 8, display: "flex", alignItems: "center", gap: 8 }}>
                      {p.label}
                      {isNow && <span className="now-badge"><div className="now-dot" />Now</span>}
                    </div>
                    {cls ? (
                      <div style={{ background: cls.color + "14", border: `1px solid ${cls.color}30`, borderRadius: "var(--radius-lg)", padding: "16px 20px", borderLeft: `4px solid ${cls.color}` }}>
                        <div style={{ fontWeight: 700, fontSize: 17, fontFamily: "var(--font-head)", color: cls.color, marginBottom: 10 }}>{cls.subject}</div>
                        <div style={{ display: "flex", gap: 22, fontSize: 13, color: "var(--text2)", flexWrap: "wrap" }}>
                          {cls.faculty && <span>👨‍🏫 {cls.faculty}</span>}
                          {cls.room && <span>🏫 Room {cls.room}</span>}
                          <span style={{ display: "flex", alignItems: "center", gap: 5 }}>{Ic.clock(12)} {p.time}</span>
                        </div>
                      </div>
                    ) : (
                      <div style={{ background: "var(--bg3)", borderRadius: "var(--radius-lg)", padding: "16px 20px", fontSize: 13, color: "var(--text3)", fontStyle: "italic" }}>
                        No class — free slot
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>

          {/* Stats panel */}
          <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
            <div className="metric-card">
              <div style={{ fontSize: 11, fontWeight: 600, letterSpacing: "0.07em", color: "var(--text3)", marginBottom: 14 }}>DAY STATS</div>
              {[
                { label: "Classes scheduled", value: dayClasses.length, color: "#4F6EF7" },
                { label: "Free periods", value: 4 - dayClasses.length, color: "#10B981" },
                { label: "Slot fill rate", value: Math.round((dayClasses.length / 4) * 100) + "%", color: "#F59E0B" },
              ].map(s => (
                <div key={s.label} style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "9px 0", borderBottom: "1px solid var(--border)" }}>
                  <span style={{ fontSize: 13, color: "var(--text2)" }}>{s.label}</span>
                  <span style={{ fontSize: 20, fontWeight: 700, fontFamily: "var(--font-head)", color: s.color }}>{s.value}</span>
                </div>
              ))}
            </div>
            {dayClasses.length > 0 && (
              <div className="card">
                <div style={{ fontSize: 11, fontWeight: 600, letterSpacing: "0.07em", color: "var(--text3)", marginBottom: 12 }}>TODAY'S CLASSES</div>
                {dayClasses.map(cls => (
                  <div key={cls.id} style={{ display: "flex", alignItems: "center", gap: 10, padding: "9px 0", borderBottom: "1px solid var(--border)" }}>
                    <div style={{ width: 8, height: 8, borderRadius: "50%", background: cls.color, flexShrink: 0 }} />
                    <div style={{ minWidth: 0 }}>
                      <div style={{ fontSize: 13, fontWeight: 500, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{cls.subject}</div>
                      <div style={{ fontSize: 11, color: "var(--text3)" }}>{CLASS_PERIODS.find(p => p.id === cls.period)?.time}</div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

// ─── Profile ──────────────────────────────────────────────────────────────────

function Profile({ user, classes, onReset }: { user: UserProfile; classes: ClassEntry[]; onReset: () => void }) {
  const initials = user.name.split(" ").map(w => w[0]).slice(0, 2).join("").toUpperCase();
  const totalSubjects = [...new Set(classes.map(c => c.subject))].length;
  const byDay = DAYS.map(d => ({ day: d.slice(0, 3), count: classes.filter(c => c.day === d).length }));
  const maxDay = Math.max(...byDay.map(d => d.count), 1);

  return (
    <div className="fade-in">
      <TopBar title="Profile" sub="Your academic details and stats" />
      <div style={PAGE}>
        <div style={{ display: "grid", gridTemplateColumns: "380px 1fr", gap: 24, alignItems: "start" }}>

          {/* Profile card */}
          <div className="card">
            <div style={{ display: "flex", alignItems: "center", gap: 18, marginBottom: 26, paddingBottom: 22, borderBottom: "1px solid var(--border)" }}>
              <div className="avatar" style={{ width: 68, height: 68, fontSize: 24 }}>{initials}</div>
              <div>
                <div style={{ fontFamily: "var(--font-head)", fontSize: 22, fontWeight: 700 }}>{user.name}</div>
                <div style={{ fontSize: 13, color: "var(--text2)", marginTop: 4 }}>{user.rollNo}</div>
                {user.email && <div style={{ fontSize: 12, color: "var(--text3)", marginTop: 3 }}>{user.email}</div>}
              </div>
            </div>
            {[["Branch", user.branch], ["Section", user.section], ["Semester", user.semester]].map(([k, v]) => (
              <div key={k} style={{ display: "flex", justifyContent: "space-between", padding: "13px 0", borderBottom: "1px solid var(--border)", fontSize: 14 }}>
                <span style={{ color: "var(--text2)" }}>{k}</span>
                <span style={{ fontWeight: 600 }}>{v}</span>
              </div>
            ))}
            <div style={{ marginTop: 26, padding: "16px", background: "rgba(239,68,68,0.06)", border: "1px solid rgba(239,68,68,0.18)", borderRadius: "var(--radius-lg)" }}>
              <div style={{ fontFamily: "var(--font-head)", fontSize: 14, fontWeight: 700, color: "var(--danger)", marginBottom: 6 }}>Danger Zone</div>
              <div style={{ fontSize: 13, color: "var(--text2)", marginBottom: 14 }}>Permanently deletes all timetable data and your profile.</div>
              <button onClick={onReset} style={{ display: "flex", alignItems: "center", gap: 8, background: "rgba(239,68,68,0.12)", color: "var(--danger)", border: "1px solid rgba(239,68,68,0.28)", borderRadius: "var(--radius)", padding: "9px 16px", fontSize: 13, fontWeight: 600, cursor: "pointer", fontFamily: "var(--font-body)" }}>
                {Ic.out()} Reset all data
              </button>
            </div>
          </div>

          {/* Stats */}
          <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: 14 }}>
              {[
                { label: "Subjects", value: totalSubjects, color: "#4F6EF7" },
                { label: "Total entries", value: classes.length, color: "#10B981" },
                { label: "Days covered", value: DAYS.filter(d => classes.find(c => c.day === d)).length, color: "#F59E0B" },
              ].map(s => (
                <div key={s.label} className="metric-card">
                  <div style={{ fontSize: 11, color: "var(--text2)", marginBottom: 8 }}>{s.label}</div>
                  <div style={{ fontSize: 40, fontWeight: 700, fontFamily: "var(--font-head)", color: s.color, lineHeight: 1 }}>{s.value}</div>
                </div>
              ))}
            </div>

            <div className="card">
              <div style={{ fontFamily: "var(--font-head)", fontSize: 14, fontWeight: 700, marginBottom: 18 }}>Classes per day</div>
              <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
                {byDay.map(({ day, count }) => (
                  <div key={day} style={{ display: "flex", alignItems: "center", gap: 14 }}>
                    <div style={{ width: 36, fontSize: 12, fontWeight: 600, color: "var(--text2)" }}>{day}</div>
                    <div style={{ flex: 1, height: 8, background: "var(--bg4)", borderRadius: 4, overflow: "hidden" }}>
                      <div style={{ height: "100%", width: `${(count / maxDay) * 100}%`, background: "#4F6EF7", borderRadius: 4, transition: "width 0.9s ease" }} />
                    </div>
                    <div style={{ width: 18, fontSize: 13, fontWeight: 600, color: count > 0 ? "var(--text)" : "var(--text3)", textAlign: "right" }}>{count}</div>
                  </div>
                ))}
              </div>
            </div>

            {totalSubjects > 0 && (
              <div className="card">
                <div style={{ fontFamily: "var(--font-head)", fontSize: 14, fontWeight: 700, marginBottom: 16 }}>Subjects breakdown</div>
                <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(160px, 1fr))", gap: 10 }}>
                  {[...new Set(classes.map(c => c.subject))].map(sub => {
                    const e = classes.filter(c => c.subject === sub);
                    const col = e[0].color;
                    return (
                      <div key={sub} style={{ background: col + "14", border: `1px solid ${col}28`, borderRadius: "var(--radius)", padding: "10px 12px" }}>
                        <div style={{ display: "flex", alignItems: "center", gap: 7, marginBottom: 5 }}>
                          <div style={{ width: 7, height: 7, borderRadius: "50%", background: col, flexShrink: 0 }} />
                          <div style={{ fontWeight: 600, fontSize: 12, color: "var(--text)", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{sub}</div>
                        </div>
                        <div style={{ fontSize: 11, color: "var(--text2)" }}>{e.length} class{e.length > 1 ? "es" : ""}/week</div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

// ─── App Root ─────────────────────────────────────────────────────────────────

export default function App() {
  const [user, setUser] = useState<UserProfile | null>(() => {
    try { const s = localStorage.getItem(STORAGE_KEYS.user); return s ? JSON.parse(s) : null; } catch { return null; }
  });
  const [classes, setClasses] = useState<ClassEntry[]>(() => {
    try { const s = localStorage.getItem(STORAGE_KEYS.classes); return s ? JSON.parse(s) : []; } catch { return []; }
  });
  const [view, setView] = useState<View>("dashboard");

  useEffect(() => { if (user) localStorage.setItem(STORAGE_KEYS.user, JSON.stringify(user)); }, [user]);
  useEffect(() => { localStorage.setItem(STORAGE_KEYS.classes, JSON.stringify(classes)); }, [classes]);

  const saveUser = useCallback((u: UserProfile) => { setUser(u); setView("dashboard"); }, []);
  const addClass = useCallback((c: ClassEntry) => setClasses(prev => [...prev, c]), []);
  const deleteClass = useCallback((id: string) => setClasses(prev => prev.filter(c => c.id !== id)), []);
  const resetAll = () => {
    if (window.confirm("Delete ALL data permanently? This cannot be undone.")) {
      localStorage.clear(); setUser(null); setClasses([]);
    }
  };

  if (!user) return <Onboarding onSave={saveUser} />;

  return (
    <>
      <style>{GLOBAL_STYLE}</style>
      <div style={{ display: "flex", minHeight: "100vh" }}>
        <Sidebar view={view} setView={setView} user={user} />
        <main className="main-wrap" style={{ marginLeft: "var(--sidebar)", flex: 1, minWidth: 0 }}>
          {view === "dashboard" && <Dashboard user={user} classes={classes} />}
          {view === "add" && <AddClass classes={classes} onAdd={addClass} onDelete={deleteClass} />}
          {view === "weekly" && <WeeklyView classes={classes} />}
          {view === "day" && <DayView classes={classes} />}
          {view === "profile" && <Profile user={user} classes={classes} onReset={resetAll} />}
        </main>
      </div>
    </>
  );
}