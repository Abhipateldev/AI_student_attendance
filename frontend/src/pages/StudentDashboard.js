import React, { useState, useEffect } from "react";
import axios from "axios";
import { C, fonts, Icons, Card, StatCard, ProgressBar, Badge, Sidebar } from "../theme";

const NAV = [
  { id: "overview",   label: "Overview",   icon: Icons.home  },
  { id: "attendance", label: "Attendance", icon: Icons.chart },
  { id: "history",    label: "History",    icon: Icons.clock },
];

export default function StudentDashboard({ onLogout, user }) {
  const [records, setRecords]   = useState([]);
  const [percData, setPercData] = useState([]);
  const [loading, setLoading]   = useState(true);
  const [tab, setTab]           = useState("overview");

  // CORRECT Flask routes:
  //   GET /api/attendance/student/<student_id>  -> attendance records
  //   GET /api/attendance/percentage            -> all student percentages
  useEffect(() => {
    const sid = user?.id;
    if (!sid) { setLoading(false); return; }
    Promise.all([
      axios.get(`http://localhost:5000/api/attendance/student/${sid}`),
      axios.get("http://localhost:5000/api/attendance/percentage"),
    ])
      .then(([recRes, percRes]) => {
        setRecords(recRes.data || []);
        setPercData(percRes.data || []);
      })
      .catch(err => console.error("Student fetch error:", err))
      .finally(() => setLoading(false));
  }, [user]);

  // Filter percentage data for this student
  const myPerc = percData.filter(p => p.student_id === user?.id);
  const overallPct = myPerc.length
    ? Math.round(myPerc.reduce((a, p) => a + (p.attendance_percentage || 0), 0) / myPerc.length)
    : 0;
  const lowCount = myPerc.filter(p => (p.attendance_percentage || 0) < 75).length;

  const Ring = ({ val, sz=130 }) => {
    const r=(sz-12)/2, circ=2*Math.PI*r, off=circ-(val/100)*circ;
    const cl = val >= 75 ? C.accent : C.danger;
    return (
      <div style={{ position: "relative", width: sz, height: sz, flexShrink: 0 }}>
        <svg width={sz} height={sz} style={{ transform: "rotate(-90deg)" }}>
          <circle cx={sz/2} cy={sz/2} r={r} fill="none" stroke={`${C.dim}1A`} strokeWidth="7"/>
          <circle cx={sz/2} cy={sz/2} r={r} fill="none" stroke={cl} strokeWidth="7"
            strokeDasharray={circ} strokeDashoffset={off} strokeLinecap="round"
            style={{ transition: "stroke-dashoffset 1.2s cubic-bezier(.4,0,.2,1)" }}/>
        </svg>
        <div style={{ position: "absolute", inset: 0, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center" }}>
          <span style={{ fontSize: 30, fontFamily: fonts.heading, fontWeight: 800, color: cl }}>{val}%</span>
          <span style={{ fontSize: 11, color: C.dim }}>Overall</span>
        </div>
      </div>
    );
  };

  const thStyle = { padding: "12px 14px", textAlign: "left", color: C.dim, fontWeight: 500, fontSize: 11, letterSpacing: ".06em", textTransform: "uppercase", borderBottom: `1px solid ${C.border}`, background: `${C.surfaceL}55` };

  // Overview
  const Overview = () => (
    <>
      <Card delay={.05} glow style={{ marginBottom: 24 }}>
        <div style={{ display: "flex", alignItems: "center", gap: 36, flexWrap: "wrap" }}>
          <Ring val={overallPct} />
          <div style={{ display: "flex", gap: 32, flexWrap: "wrap" }}>
            <div>
              <div style={{ fontSize: 11, color: C.dim, textTransform: "uppercase", letterSpacing: ".08em", marginBottom: 4 }}>Subjects</div>
              <div style={{ fontSize: 24, fontFamily: fonts.heading, fontWeight: 700 }}>{myPerc.length}</div>
            </div>
            <div>
              <div style={{ fontSize: 11, color: C.dim, textTransform: "uppercase", letterSpacing: ".08em", marginBottom: 4 }}>Low (&lt;75%)</div>
              <div style={{ fontSize: 24, fontFamily: fonts.heading, fontWeight: 700, color: lowCount ? C.danger : C.accent }}>{lowCount}</div>
            </div>
            <div>
              <div style={{ fontSize: 11, color: C.dim, textTransform: "uppercase", letterSpacing: ".08em", marginBottom: 4 }}>Status</div>
              <Badge text={overallPct >= 75 ? "Safe" : "At Risk"} color={overallPct >= 75 ? C.accent : C.danger} />
            </div>
          </div>
        </div>
      </Card>

      <Card delay={.15} style={{ marginBottom: 20 }}>
        <div style={{ fontFamily: fonts.heading, fontSize: 17, fontWeight: 600, marginBottom: 22 }}>Subject-wise Attendance</div>
        {loading ? <div style={{ color: C.muted, padding: "16px 0" }}>Loading...</div>
        : myPerc.length === 0 ? <div style={{ color: C.muted, padding: "16px 0" }}>No data found.</div>
        : <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
            {myPerc.map((s, i) => {
              const p = s.attendance_percentage || 0;
              const cl = p < 75 ? C.danger : p < 85 ? C.warn : C.accent;
              return (
                <div key={i} style={{ display: "flex", alignItems: "center", gap: 14 }}>
                  <div style={{
                    width: 38, height: 38, borderRadius: 11,
                    background: `${cl}10`, border: `1px solid ${cl}14`,
                    display: "flex", alignItems: "center", justifyContent: "center",
                    fontSize: 14, fontWeight: 700, color: cl, fontFamily: fonts.heading, flexShrink: 0,
                  }}>{(s.subject || s.class_name || "?")[0]}</div>
                  <div style={{ flex: 1 }}>
                    <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 6 }}>
                      <span style={{ fontSize: 14, fontWeight: 500 }}>{s.subject || s.class_name || "Subject"}</span>
                      <span style={{ fontSize: 13, fontFamily: fonts.mono, fontWeight: 600, color: cl }}>{p}%</span>
                    </div>
                    <ProgressBar value={p} color={cl} />
                  </div>
                </div>
              );
            })}
          </div>}
      </Card>

      {lowCount > 0 && (
        <Card delay={.3} style={{ background: C.dangerBg, borderColor: `${C.danger}16` }}>
          <div style={{ display: "flex", alignItems: "flex-start", gap: 14 }}>
            <div style={{ width: 40, height: 40, borderRadius: 12, background: `${C.danger}14`, display: "flex", alignItems: "center", justifyContent: "center", color: C.danger, flexShrink: 0 }}>{Icons.alert}</div>
            <div>
              <div style={{ fontSize: 15, fontWeight: 600, color: C.danger, marginBottom: 4 }}>Low Attendance Warning</div>
              <div style={{ fontSize: 13, color: C.muted, lineHeight: 1.6 }}>
                {myPerc.filter(s => (s.attendance_percentage||0) < 75).map(s => `${s.subject||s.class_name} (${s.attendance_percentage}%)`).join(" / ")} — attend more classes to reach 75%.
              </div>
            </div>
          </div>
        </Card>
      )}
    </>
  );

  // Attendance table
  const Attendance = () => (
    <Card delay={.1}>
      <div style={{ fontFamily: fonts.heading, fontSize: 17, fontWeight: 600, marginBottom: 22 }}>Detailed Attendance</div>
      <div style={{ overflowX: "auto" }}>
        <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 13 }}>
          <thead><tr>{["Subject","Percentage","Status"].map(h=><th key={h} style={thStyle}>{h}</th>)}</tr></thead>
          <tbody>
            {myPerc.map((s,i) => {
              const p = s.attendance_percentage||0;
              const cl = p < 75 ? C.danger : C.accent;
              return (
                <tr key={i} style={{ borderBottom: `1px solid ${C.border}` }}>
                  <td style={{ padding: "12px 14px", fontWeight: 500 }}>{s.subject||s.class_name||"Subject"}</td>
                  <td style={{ padding: "12px 14px" }}>
                    <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                      <ProgressBar value={p} color={cl} style={{ width: 90 }} />
                      <span style={{ fontFamily: fonts.mono, color: cl, fontWeight: 600 }}>{p}%</span>
                    </div>
                  </td>
                  <td style={{ padding: "12px 14px" }}><Badge text={p >= 75 ? "Safe" : "Alert"} color={cl} /></td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </Card>
  );

  // History
  const History = () => (
    <Card delay={.1}>
      <div style={{ fontFamily: fonts.heading, fontSize: 17, fontWeight: 600, marginBottom: 22 }}>Attendance History</div>
      {loading ? <div style={{ color: C.muted, padding: "16px 0" }}>Loading...</div>
      : records.length === 0 ? <div style={{ color: C.muted, padding: "16px 0" }}>No history available.</div>
      : records.map((h,i) => (
          <div key={i} style={{
            display: "flex", justifyContent: "space-between", alignItems: "center",
            padding: "13px 0", borderBottom: i < records.length-1 ? `1px solid ${C.border}` : "none",
          }}>
            <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
              <div style={{ width: 8, height: 8, borderRadius: "50%", background: C.accent, boxShadow: `0 0 6px ${C.accent}44`, flexShrink: 0 }} />
              <div>
                <div style={{ fontSize: 14, fontWeight: 500 }}>{h.subject || h.class_name || "Class"}</div>
                <div style={{ fontSize: 12, color: C.dim }}>{h.date || ""}{h.time ? ` / ${h.time}` : ""}</div>
              </div>
            </div>
            <Badge text="Present" color={C.accent} />
          </div>
        ))}
    </Card>
  );

  const pages = { overview: Overview, attendance: Attendance, history: History };
  const Page = pages[tab] || Overview;

  return (
    <div style={{ display: "flex", minHeight: "100vh", background: C.bg }}>
      <Sidebar items={NAV} active={tab} onSelect={setTab} role="student" onLogout={onLogout} />
      <div style={{ flex: 1, padding: "32px 36px", overflowY: "auto", maxHeight: "100vh",
        background: `radial-gradient(ellipse at 50% 0%, ${C.surfaceL}30 0%, transparent 55%)` }}>
        <div className="anim" style={{ marginBottom: 28 }}>
          <div style={{ fontSize: 13, color: C.muted, marginBottom: 4 }}>Good day</div>
          <div style={{ fontFamily: fonts.heading, fontSize: 28, fontWeight: 700 }}>{user?.name || "Student"}</div>
        </div>
        <Page />
      </div>
    </div>
  );
}
