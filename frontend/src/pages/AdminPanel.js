import React, { useState, useEffect, useRef, useCallback } from "react";
import axios from "axios";
import { C, fonts, Icons, Card, StatCard, ProgressBar, Badge, LiveDot, Avatar, Sidebar } from "../theme";

const API = "http://localhost:5000";

const NAV = [
  { id: "dashboard", label: "Dashboard",        icon: Icons.home    },
  { id: "students",  label: "Students",         icon: Icons.users   },
  { id: "teachers",  label: "Teachers",         icon: Icons.book    },
  { id: "classes",   label: "Classes",          icon: Icons.chart   },
  { id: "register",  label: "Register Student", icon: Icons.camera  },
  { id: "addteacher",label: "Add Teacher",      icon: Icons.plus    },
  { id: "roaming",   label: "Roaming Alerts",   icon: Icons.alert   },
  { id: "settings",  label: "Settings",         icon: Icons.settings},
];

const inputStyle = {
  width: "100%", padding: "12px 16px", borderRadius: 12,
  background: C.surfaceL, border: `1px solid ${C.border}`,
  color: C.text, fontSize: 14, outline: "none",
  transition: "border-color .2s, box-shadow .2s",
};
const labelStyle = { fontSize: 12, color: C.muted, marginBottom: 6, display: "block", fontWeight: 500 };
const focusHandlers = {
  onFocus: e => { e.target.style.borderColor = C.accent; e.target.style.boxShadow = `0 0 0 3px ${C.accent}12`; },
  onBlur:  e => { e.target.style.borderColor = C.border; e.target.style.boxShadow = "none"; },
};

// ── Defined OUTSIDE AdminPanel so re-renders never unmount it ─────────────────
function Register({ fetchAll }) {
  const [form, setForm] = useState({
    full_name: "", enrollment_no: "", semester: "",
    birth_date: "", gender: "Male", mobile_no: "",
  });
  const [step, setStep]             = useState("form");
  const [photoCount, setPhotoCount] = useState(0);
  const [capturing, setCapturing]   = useState(false);
  const [training, setTraining]     = useState(false);
  const [msg, setMsg]               = useState("");
  const [err, setErr]               = useState("");
  const videoRef  = useRef(null);
  const streamRef = useRef(null);
  const MAX_PHOTOS = 30;

  const faceFolder = form.full_name.trim().toLowerCase().replace(/\s+/g, "_");

  const startCamera = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: { width: 640, height: 480 } });
      streamRef.current = stream;
      if (videoRef.current) videoRef.current.srcObject = stream;
    } catch { setErr("Camera access denied."); }
  };

  const stopCamera = () => {
    if (streamRef.current) { streamRef.current.getTracks().forEach(t => t.stop()); streamRef.current = null; }
  };

  const captureFrame = () => {
    const video = videoRef.current;
    if (!video) return null;
    const canvas = document.createElement("canvas");
    canvas.width = video.videoWidth; canvas.height = video.videoHeight;
    canvas.getContext("2d").drawImage(video, 0, 0);
    return canvas.toDataURL("image/jpeg");
  };

  const handleAutoCapture = async () => {
    setCapturing(true); setErr(""); setMsg("");
    let count = photoCount;
    for (let i = count + 1; i <= MAX_PHOTOS; i++) {
      const image = captureFrame();
      if (!image) { setErr("Camera not ready."); break; }
      try {
        const res = await axios.post(`${API}/api/register/save-photo`, { image, face_folder: faceFolder, photo_num: i });
        if (res.data.success) { count = i; setPhotoCount(i); setMsg(`Captured ${i}/${MAX_PHOTOS}`); }
        else { setMsg(`Photo ${i}: ${res.data.message || "No face detected"} - retrying...`); i--; }
      } catch (e) { setErr(`Error at photo ${i}: ${e.message}`); break; }
      await new Promise(r => setTimeout(r, 300));
    }
    setCapturing(false);
    if (count >= MAX_PHOTOS) setMsg(`All ${MAX_PHOTOS} photos captured!`);
  };

  const handleRegister = async () => {
    setErr("");
    try {
      const res = await axios.post(`${API}/api/students`, { ...form, face_folder: faceFolder });
      if (!res.data.success) { setErr(res.data.message || "Registration failed."); return; }
    } catch (e) { setErr(e.response?.data?.message || "Failed to save student."); return; }
    setTraining(true);
    setMsg("Training face model... this may take a minute.");
    try {
      await axios.post(`${API}/api/register/train`);
      setMsg("Student registered and model trained successfully!");
      setStep("done");
      stopCamera();
      fetchAll?.();
    } catch (e) { setErr("Training failed: " + e.message); }
    finally { setTraining(false); }
  };

  useEffect(() => { return () => stopCamera(); }, []);

  if (step === "done") return (
    <Card delay={.1}>
      <div style={{ textAlign: "center", padding: "40px 20px" }}>
        <div style={{ color: C.accent, marginBottom: 16, transform: "scale(2)" }}>{Icons.check}</div>
        <div style={{ fontFamily: fonts.heading, fontSize: 20, fontWeight: 700, marginBottom: 8 }}>Registration Complete!</div>
        <div style={{ color: C.muted, marginBottom: 24 }}>{form.full_name} has been registered successfully.</div>
        <button onClick={() => { setStep("form"); setForm({ full_name:"", enrollment_no:"", semester:"", birth_date:"", gender:"Male", mobile_no:"" }); setPhotoCount(0); setMsg(""); }}
          style={{ padding: "10px 24px", borderRadius: 12, border: "none", cursor: "pointer",
            background: `linear-gradient(135deg, ${C.accent}, ${C.accentDim})`, color: C.bg, fontSize: 13, fontWeight: 600 }}>
          Register Another
        </button>
      </div>
    </Card>
  );

  if (step === "capture") return (
    <Card delay={.1}>
      <div style={{ fontFamily: fonts.heading, fontSize: 17, fontWeight: 600, marginBottom: 4 }}>Capture Face Photos</div>
      <div style={{ fontSize: 13, color: C.muted, marginBottom: 20 }}>
        For: <strong style={{ color: C.text }}>{form.full_name}</strong> — need {MAX_PHOTOS} photos
      </div>
      <div style={{ width: "100%", maxWidth: 500, aspectRatio: "4/3", borderRadius: 16,
        background: C.surfaceL, overflow: "hidden", position: "relative",
        border: `1px solid ${C.border}`, margin: "0 auto 20px" }}>
        <video ref={videoRef} autoPlay playsInline muted style={{ width: "100%", height: "100%", objectFit: "cover" }} />
        <div style={{ position: "absolute", bottom: 12, left: 12, right: 12,
          display: "flex", justifyContent: "space-between", alignItems: "center",
          padding: "8px 14px", borderRadius: 10, background: "rgba(0,0,0,.7)", fontSize: 12, color: C.accent }}>
          <span>{photoCount}/{MAX_PHOTOS} photos</span>
          <ProgressBar value={(photoCount / MAX_PHOTOS) * 100} color={C.accent} style={{ width: 120 }} />
        </div>
      </div>
      {msg && <div style={{ padding: "10px 14px", borderRadius: 10, background: `${C.accent}08`, color: C.accent, fontSize: 13, marginBottom: 12, border: `1px solid ${C.accent}14` }}>{msg}</div>}
      {err && <div style={{ padding: "10px 14px", borderRadius: 10, background: C.dangerBg, color: C.danger, fontSize: 13, marginBottom: 12, border: `1px solid ${C.danger}14` }}>{err}</div>}
      <div style={{ display: "flex", gap: 12 }}>
        <button onClick={startCamera} style={{ padding: "10px 20px", borderRadius: 12, border: `1px solid ${C.blue}28`,
          background: `${C.blue}0A`, color: C.blue, fontSize: 13, fontWeight: 600, cursor: "pointer" }}>Start Camera</button>
        <button onClick={handleAutoCapture} disabled={capturing} style={{ padding: "10px 20px", borderRadius: 12, border: "none",
          cursor: capturing ? "not-allowed" : "pointer",
          background: capturing ? C.dim : `linear-gradient(135deg, ${C.accent}, ${C.accentDim})`,
          color: capturing ? C.muted : C.bg, fontSize: 13, fontWeight: 600 }}>
          {capturing ? `Capturing... (${photoCount}/${MAX_PHOTOS})` : "Auto Capture 30 Photos"}
        </button>
        {photoCount >= 10 && (
          <button onClick={handleRegister} disabled={training} style={{ padding: "10px 20px", borderRadius: 12, border: "none",
            cursor: training ? "not-allowed" : "pointer",
            background: training ? C.dim : `linear-gradient(135deg, ${C.warn}, ${C.warn}CC)`,
            color: training ? C.muted : C.bg, fontSize: 13, fontWeight: 600 }}>
            {training ? "Training model..." : "Register Student"}
          </button>
        )}
      </div>
      <button onClick={() => { stopCamera(); setStep("form"); }} style={{ marginTop: 16, padding: "8px 16px",
        borderRadius: 10, border: "none", background: "transparent", color: C.dim, fontSize: 13, cursor: "pointer" }}>
        Back to form
      </button>
    </Card>
  );

  return (
    <Card delay={.1}>
      <div style={{ fontFamily: fonts.heading, fontSize: 17, fontWeight: 600, marginBottom: 6 }}>Register New Student</div>
      <div style={{ fontSize: 13, color: C.muted, marginBottom: 24 }}>Fill in details, then capture face photos.</div>
      {err && <div style={{ padding: "10px 14px", borderRadius: 10, background: C.dangerBg, color: C.danger, fontSize: 13, marginBottom: 16, border: `1px solid ${C.danger}14` }}>{err}</div>}
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 16, marginBottom: 16 }}>
        <div>
          <label style={labelStyle}>Full Name *</label>
          <input style={inputStyle} placeholder="John Doe" value={form.full_name}
            onChange={e => setForm({...form, full_name: e.target.value})} {...focusHandlers} />
        </div>
        <div>
          <label style={labelStyle}>Enrollment No *</label>
          <input style={inputStyle} placeholder="EN2024001" value={form.enrollment_no}
            onChange={e => setForm({...form, enrollment_no: e.target.value})} {...focusHandlers} />
        </div>
        <div>
          <label style={labelStyle}>Semester *</label>
          <select style={inputStyle} value={form.semester} onChange={e => setForm({...form, semester: e.target.value})}>
            <option value="">Select</option>
            {[1,2,3,4,5,6,7,8].map(s => <option key={s} value={s}>Semester {s}</option>)}
          </select>
        </div>
        <div>
          <label style={labelStyle}>Date of Birth *</label>
          <input type="date" style={inputStyle} value={form.birth_date}
            onChange={e => setForm({...form, birth_date: e.target.value})} {...focusHandlers} />
        </div>
        <div>
          <label style={labelStyle}>Gender *</label>
          <select style={inputStyle} value={form.gender} onChange={e => setForm({...form, gender: e.target.value})}>
            <option value="Male">Male</option>
            <option value="Female">Female</option>
            <option value="Other">Other</option>
          </select>
        </div>
        <div>
          <label style={labelStyle}>Mobile No *</label>
          <input style={inputStyle} placeholder="+91 98765 43210" value={form.mobile_no}
            onChange={e => setForm({...form, mobile_no: e.target.value})} {...focusHandlers} />
        </div>
      </div>
      <button onClick={() => {
        setErr("");
        if (!form.full_name || !form.enrollment_no || !form.semester || !form.birth_date || !form.mobile_no) {
          setErr("Please fill all required fields."); return;
        }
        setStep("capture");
      }} style={{ padding: "12px 28px", borderRadius: 12, border: "none", cursor: "pointer",
        background: `linear-gradient(135deg, ${C.accent}, ${C.accentDim})`,
        color: C.bg, fontSize: 14, fontWeight: 700, boxShadow: `0 4px 16px ${C.accent}30` }}>
        Next: Capture Face Photos
      </button>
    </Card>
  );
}

// ── Main component ────────────────────────────────────────────────────────────
export default function AdminPanel({ onLogout }) {
  const [tab, setTab]                     = useState("dashboard");
  const [students, setStudents]           = useState([]);
  const [teachers, setTeachers]           = useState([]);
  const [classes, setClasses]             = useState([]);
  const [roamingAlerts, setRoamingAlerts] = useState([]);
  const [stats, setStats]                 = useState({});

  const fetchAll = useCallback(() => {
    Promise.all([
      axios.get(`${API}/api/students`),
      axios.get(`${API}/api/teachers`),
      axios.get(`${API}/api/classes`),
      axios.get(`${API}/api/alerts/roaming`),
      axios.get(`${API}/api/stats`),
    ])
      .then(([stuRes, tchRes, clsRes, roamRes, statsRes]) => {
        setStudents(stuRes.data || []);
        setTeachers(tchRes.data || []);
        setClasses(clsRes.data || []);
        setRoamingAlerts(roamRes.data || []);
        setStats(statsRes.data || {});
      })
      .catch(err => console.error("Admin fetch error:", err));
  }, []);

  useEffect(() => { fetchAll(); }, [fetchAll]);

  const navItems = NAV.map(n => n.id === "roaming" && roamingAlerts.length > 0 ? { ...n, badge: roamingAlerts.length } : n);

  const thStyle = {
    padding: "12px 14px", textAlign: "left", color: C.dim, fontWeight: 500,
    fontSize: 11, letterSpacing: ".06em", textTransform: "uppercase",
    borderBottom: `1px solid ${C.border}`, background: `${C.surfaceL}55`,
  };

  const Dashboard = () => (
    <>
      <div style={{ display: "flex", justifyContent: "flex-end", marginBottom: 24, gap: 10 }}>
        <button onClick={() => setTab("register")} style={{
          display: "flex", alignItems: "center", gap: 8, padding: "11px 24px", borderRadius: 12,
          border: "none", cursor: "pointer",
          background: `linear-gradient(135deg, ${C.accent}, ${C.accentDim})`,
          color: C.bg, fontSize: 13, fontWeight: 700, boxShadow: `0 4px 16px ${C.accent}30`,
        }}>{Icons.plus} Register Student</button>
        <button onClick={() => setTab("addteacher")} style={{
          display: "flex", alignItems: "center", gap: 8, padding: "11px 24px", borderRadius: 12,
          border: `1px solid ${C.blue}28`, cursor: "pointer",
          background: `${C.blue}0A`, color: C.blue, fontSize: 13, fontWeight: 600,
        }}>{Icons.plus} Add Teacher</button>
      </div>
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(190px,1fr))", gap: 16, marginBottom: 28 }}>
        <StatCard icon={Icons.users}  label="Students"      value={stats.total_students || 0} color={C.accent} delay={.05} />
        <StatCard icon={Icons.book}   label="Teachers"      value={stats.total_teachers || 0} color={C.blue}   delay={.1}  />
        <StatCard icon={Icons.check}  label="Present Today" value={stats.today_present || 0}  color={C.accent} delay={.15} />
        <StatCard icon={Icons.alert}  label="Roaming Today" value={stats.today_alerts || 0}   color={C.danger} delay={.2}  />
      </div>
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 20 }}>
        <Card delay={.25}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 18 }}>
            <div style={{ fontFamily: fonts.heading, fontSize: 17, fontWeight: 600 }}>Roaming Log</div><LiveDot />
          </div>
          {roamingAlerts.slice(0, 5).map((a, i) => (
            <div key={i} style={{ display: "flex", alignItems: "center", gap: 12, padding: "10px 0",
              borderBottom: i < Math.min(roamingAlerts.length, 5) - 1 ? `1px solid ${C.border}` : "none" }}>
              <div style={{ width: 10, height: 10, borderRadius: "50%", background: i < 2 ? C.danger : C.warn,
                animation: i < 2 ? "pulse 1.5s infinite" : "none", flexShrink: 0 }} />
              <div style={{ flex: 1 }}>
                <div style={{ fontSize: 13, fontWeight: 500 }}>{a.student_name || a.full_name || "Student"}</div>
                <div style={{ fontSize: 11, color: C.dim }}>{a.location || ""} {a.detected_at ? new Date(a.detected_at).toLocaleTimeString() : ""}</div>
              </div>
              <Badge text={i < 2 ? "New" : "Seen"} color={i < 2 ? C.danger : C.dim} />
            </div>
          ))}
          {roamingAlerts.length === 0 && <div style={{ color: C.muted, padding: "10px 0" }}>No alerts today.</div>}
        </Card>
        <Card delay={.3}>
          <div style={{ fontFamily: fonts.heading, fontSize: 17, fontWeight: 600, marginBottom: 18 }}>Recent Students</div>
          {students.slice(-5).reverse().map((s, i) => (
            <div key={i} style={{ display: "flex", alignItems: "center", justifyContent: "space-between", padding: "12px 0",
              borderBottom: i < 4 ? `1px solid ${C.border}` : "none" }}>
              <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
                <Avatar name={s.full_name} color={C.accent} size={36} />
                <div>
                  <div style={{ fontSize: 14, fontWeight: 500 }}>{s.full_name}</div>
                  <div style={{ fontSize: 12, color: C.dim }}>{s.enrollment_no} / Sem {s.semester}</div>
                </div>
              </div>
            </div>
          ))}
        </Card>
      </div>
    </>
  );

  const AddTeacher = () => {
    const [tForm, setTForm] = useState({ full_name: "", email: "", mobile_no: "", subject: "", password: "" });
    const [tMsg, setTMsg]   = useState("");
    const [tErr, setTErr]   = useState("");
    const [tLoading, setTLoading] = useState(false);

    const handleAddTeacher = async () => {
      setTErr(""); setTMsg("");
      if (!tForm.full_name || !tForm.email || !tForm.password) { setTErr("Name, email and password are required."); return; }
      setTLoading(true);
      try {
        const res = await axios.post(`${API}/api/teachers`, tForm);
        if (res.data.success) {
          setTMsg("Teacher added successfully!");
          setTForm({ full_name: "", email: "", mobile_no: "", subject: "", password: "" });
          fetchAll();
        } else { setTErr(res.data.message || "Failed to add teacher."); }
      } catch (e) { setTErr(e.response?.data?.message || "Error adding teacher."); }
      finally { setTLoading(false); }
    };

    return (
      <Card delay={.1}>
        <div style={{ fontFamily: fonts.heading, fontSize: 17, fontWeight: 600, marginBottom: 6 }}>Add New Teacher</div>
        <div style={{ fontSize: 13, color: C.muted, marginBottom: 24 }}>Teacher can login with their email and password.</div>
        {tMsg && <div style={{ padding: "10px 14px", borderRadius: 10, background: `${C.accent}08`, color: C.accent, fontSize: 13, marginBottom: 16, border: `1px solid ${C.accent}14` }}>{tMsg}</div>}
        {tErr && <div style={{ padding: "10px 14px", borderRadius: 10, background: C.dangerBg, color: C.danger, fontSize: 13, marginBottom: 16, border: `1px solid ${C.danger}14` }}>{tErr}</div>}
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 16, marginBottom: 16 }}>
          <div>
            <label style={labelStyle}>Full Name *</label>
            <input style={inputStyle} placeholder="Prof. Sharma" value={tForm.full_name}
              onChange={e => setTForm({...tForm, full_name: e.target.value})} {...focusHandlers} />
          </div>
          <div>
            <label style={labelStyle}>Email *</label>
            <input type="email" style={inputStyle} placeholder="sharma@college.edu" value={tForm.email}
              onChange={e => setTForm({...tForm, email: e.target.value})} {...focusHandlers} />
          </div>
          <div>
            <label style={labelStyle}>Mobile No</label>
            <input style={inputStyle} placeholder="+91 98765 43210" value={tForm.mobile_no}
              onChange={e => setTForm({...tForm, mobile_no: e.target.value})} {...focusHandlers} />
          </div>
          <div>
            <label style={labelStyle}>Subject</label>
            <input style={inputStyle} placeholder="Data Structures" value={tForm.subject}
              onChange={e => setTForm({...tForm, subject: e.target.value})} {...focusHandlers} />
          </div>
          <div style={{ gridColumn: "1 / -1" }}>
            <label style={labelStyle}>Password *</label>
            <input type="password" style={inputStyle} placeholder="Set a password" value={tForm.password}
              onChange={e => setTForm({...tForm, password: e.target.value})} {...focusHandlers} />
          </div>
        </div>
        <button onClick={handleAddTeacher} disabled={tLoading} style={{
          padding: "12px 28px", borderRadius: 12, border: "none",
          cursor: tLoading ? "not-allowed" : "pointer",
          background: tLoading ? C.dim : `linear-gradient(135deg, ${C.blue}, ${C.blue}CC)`,
          color: tLoading ? C.muted : "#fff", fontSize: 14, fontWeight: 700,
          boxShadow: `0 4px 16px ${C.blue}30`,
        }}>{tLoading ? "Adding..." : "Add Teacher"}</button>
      </Card>
    );
  };

  const StudentsPage = () => (
    <Card delay={.1}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 18 }}>
        <div style={{ fontFamily: fonts.heading, fontSize: 17, fontWeight: 600 }}>All Students ({students.length})</div>
        <button onClick={() => setTab("register")} style={{
          display: "flex", alignItems: "center", gap: 6, padding: "9px 18px", borderRadius: 10, border: "none", cursor: "pointer",
          background: `linear-gradient(135deg, ${C.accent}, ${C.accentDim})`, color: C.bg, fontSize: 13, fontWeight: 600,
        }}>{Icons.plus} Add</button>
      </div>
      <div style={{ overflowX: "auto" }}>
        <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 13 }}>
          <thead><tr>{["Name","Enrollment","Semester","Gender","Mobile"].map(h=><th key={h} style={thStyle}>{h}</th>)}</tr></thead>
          <tbody>
            {students.length === 0 ? <tr><td colSpan={5} style={{ padding: "24px 14px", color: C.muted, textAlign: "center" }}>No students.</td></tr>
            : students.map((s, i) => (
              <tr key={i} style={{ borderBottom: `1px solid ${C.border}` }}>
                <td style={{ padding: "12px 14px" }}><div style={{ display: "flex", alignItems: "center", gap: 10 }}><Avatar name={s.full_name} size={30} />{s.full_name}</div></td>
                <td style={{ padding: "12px 14px", fontFamily: fonts.mono, color: C.muted }}>{s.enrollment_no}</td>
                <td style={{ padding: "12px 14px", color: C.muted }}>Sem {s.semester}</td>
                <td style={{ padding: "12px 14px", color: C.muted }}>{s.gender || "--"}</td>
                <td style={{ padding: "12px 14px", fontFamily: fonts.mono, color: C.muted }}>{s.mobile_no || "--"}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </Card>
  );

  const TeachersPage = () => (
    <Card delay={.1}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 18 }}>
        <div style={{ fontFamily: fonts.heading, fontSize: 17, fontWeight: 600 }}>All Teachers ({teachers.length})</div>
        <button onClick={() => setTab("addteacher")} style={{
          display: "flex", alignItems: "center", gap: 6, padding: "9px 18px", borderRadius: 10, border: "none", cursor: "pointer",
          background: `linear-gradient(135deg, ${C.blue}, ${C.blue}CC)`, color: "#fff", fontSize: 13, fontWeight: 600,
        }}>{Icons.plus} Add</button>
      </div>
      <div style={{ overflowX: "auto" }}>
        <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 13 }}>
          <thead><tr>{["Name","Email","Subject","Mobile"].map(h=><th key={h} style={thStyle}>{h}</th>)}</tr></thead>
          <tbody>
            {teachers.length === 0 ? <tr><td colSpan={4} style={{ padding: "24px 14px", color: C.muted, textAlign: "center" }}>No teachers.</td></tr>
            : teachers.map((t, i) => (
              <tr key={i} style={{ borderBottom: `1px solid ${C.border}` }}>
                <td style={{ padding: "12px 14px" }}><div style={{ display: "flex", alignItems: "center", gap: 10 }}><Avatar name={t.full_name} color={C.blue} size={30} />{t.full_name}</div></td>
                <td style={{ padding: "12px 14px", color: C.muted }}>{t.email}</td>
                <td style={{ padding: "12px 14px" }}>{t.subject || "--"}</td>
                <td style={{ padding: "12px 14px", fontFamily: fonts.mono, color: C.muted }}>{t.mobile_no || "--"}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </Card>
  );

  const ClassesPage = () => (
    <Card delay={.1}>
      <div style={{ fontFamily: fonts.heading, fontSize: 17, fontWeight: 600, marginBottom: 18 }}>All Classes ({classes.length})</div>
      <div style={{ overflowX: "auto" }}>
        <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 13 }}>
          <thead><tr>{["Subject","Semester","Teacher"].map(h=><th key={h} style={thStyle}>{h}</th>)}</tr></thead>
          <tbody>
            {classes.length === 0 ? <tr><td colSpan={3} style={{ padding: "24px 14px", color: C.muted, textAlign: "center" }}>No classes.</td></tr>
            : classes.map((c, i) => (
              <tr key={i} style={{ borderBottom: `1px solid ${C.border}` }}>
                <td style={{ padding: "12px 14px", fontWeight: 500 }}>{c.subject}</td>
                <td style={{ padding: "12px 14px", color: C.muted }}>Sem {c.semester}</td>
                <td style={{ padding: "12px 14px", color: C.muted }}>{c.teacher_name || "--"}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </Card>
  );

  const Roaming = () => (
    <Card delay={.1}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 18 }}>
        <div style={{ fontFamily: fonts.heading, fontSize: 17, fontWeight: 600 }}>Roaming Detection Log</div><LiveDot />
      </div>
      {roamingAlerts.length === 0 ? <div style={{ color: C.muted, padding: "20px 0" }}>No alerts.</div>
      : roamingAlerts.map((a, i) => (
        <div key={i} style={{ display: "flex", alignItems: "center", gap: 14, padding: "12px 0",
          borderBottom: i < roamingAlerts.length - 1 ? `1px solid ${C.border}` : "none" }}>
          <div style={{ width: 10, height: 10, borderRadius: "50%", background: i < 3 ? C.danger : C.warn,
            animation: i < 3 ? "pulse 1.5s infinite" : "none", flexShrink: 0 }} />
          <div style={{ flex: 1 }}>
            <div style={{ fontSize: 14, fontWeight: 500 }}>{a.student_name || a.full_name || "Student"}</div>
            <div style={{ fontSize: 12, color: C.dim }}>{a.location || ""} {a.detected_at ? new Date(a.detected_at).toLocaleTimeString() : ""}</div>
          </div>
          <Badge text={i < 3 ? "New" : "Seen"} color={i < 3 ? C.danger : C.dim} />
        </div>
      ))}
    </Card>
  );

  const Settings = () => (
    <Card delay={.1}>
      <div style={{ fontFamily: fonts.heading, fontSize: 17, fontWeight: 600, marginBottom: 18 }}>System Settings</div>
      <div style={{ padding: 40, borderRadius: 14, border: `2px dashed ${C.border}`, textAlign: "center", color: C.dim }}>
        <div style={{ opacity: .25, transform: "scale(2)", marginBottom: 16 }}>{Icons.settings}</div>
        <div style={{ fontSize: 14, marginTop: 16 }}>Settings panel — add your config here</div>
      </div>
    </Card>
  );

  // Pass fetchAll so Register can refresh the student list after registering
  const RegisterPage = () => <Register fetchAll={fetchAll} />;

  const pages = {
    dashboard: Dashboard, students: StudentsPage, teachers: TeachersPage,
    classes: ClassesPage, register: RegisterPage, addteacher: AddTeacher,
    roaming: Roaming, settings: Settings,
  };
  const Page = pages[tab] || Dashboard;

  return (
    <div style={{ display: "flex", minHeight: "100vh", background: C.bg }}>
      <Sidebar items={navItems} active={tab} onSelect={setTab} role="admin" onLogout={onLogout} />
      <div style={{ flex: 1, padding: "32px 36px", overflowY: "auto", maxHeight: "100vh",
        background: `radial-gradient(ellipse at 50% 0%, ${C.surfaceL}30 0%, transparent 55%)` }}>
        <div className="anim" style={{ marginBottom: 28 }}>
          <div style={{ fontSize: 13, color: C.muted, marginBottom: 4 }}>Administration</div>
          <div style={{ fontFamily: fonts.heading, fontSize: 28, fontWeight: 700 }}>Control Panel</div>
          <div style={{ fontSize: 13, color: C.dim, marginTop: 4 }}>
            {stats.total_students || 0} students / {stats.total_teachers || 0} teachers / {classes.length} classes
          </div>
        </div>
        <Page />
      </div>
    </div>
  );
}
