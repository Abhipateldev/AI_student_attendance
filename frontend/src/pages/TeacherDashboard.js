import React, { useState, useEffect, useRef } from "react";
import axios from "axios";
import { C, fonts, Icons, Card, StatCard, ProgressBar, Badge, ScanLine, LiveDot, Avatar, Sidebar } from "../theme";

const API = "http://localhost:5000";

const NAV = [
  { id: "overview",  label: "Overview",          icon: Icons.home   },
  { id: "mark",      label: "Mark Attendance",   icon: Icons.camera },
  { id: "students",  label: "Low Attendance",    icon: Icons.users  },
  { id: "alerts",    label: "Roaming Alerts",    icon: Icons.alert  },
  { id: "register",  label: "Register Student",  icon: Icons.plus   },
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

// ── Standalone outside parent so parent re-renders never unmount it ──────────

function MarkAtt({ user }) {
  const [cameraActive, setCameraActive]     = useState(false);
  const [classes, setClasses]               = useState([]);
  const [selectedClass, setSelectedClass]   = useState("");
  const [recognized, setRecognized]         = useState([]);
  const [status, setStatus]                 = useState("");

  const videoRef         = useRef(null);
  const streamRef        = useRef(null);
  const intervalRef      = useRef(null);
  const selectedClassRef = useRef("");

  // Keep ref in sync so interval callback always has the latest class
  useEffect(() => { selectedClassRef.current = selectedClass; }, [selectedClass]);

  useEffect(() => {
    const url = user?.id
      ? `${API}/api/classes?teacher_id=${user.id}`
      : `${API}/api/classes`;
    axios.get(url)
      .then(r => {
        const data = r.data || [];
        setClasses(data);
        const firstId = data[0]?.id || "";
        setSelectedClass(firstId);
        selectedClassRef.current = firstId;
      })
      .catch(() => {});
  }, [user]);

  const captureAndRecognize = async () => {
    const video = videoRef.current;
    if (!video || !video.videoWidth) return;
    const canvas = document.createElement("canvas");
    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;
    canvas.getContext("2d").drawImage(video, 0, 0);
    const image = canvas.toDataURL("image/jpeg");
    try {
      const res = await axios.post(`${API}/api/attendance/recognize`, {
        image,
        class_id: selectedClassRef.current || null,
      });
      if (res.data.faces_found === 0) { setStatus("No face in frame"); return; }
      const marked = (res.data.results || []).filter(r => r.marked);
      const others = (res.data.results || []).filter(r => !r.marked);
      if (marked.length > 0) {
        setStatus(`Marked: ${marked.map(r => r.name).join(", ")}`);
        setRecognized(prev => {
          const existing = new Set(prev.map(r => r.name));
          return [...prev, ...marked.filter(r => !existing.has(r.name))];
        });
      } else if (others.length > 0 && others[0].name !== "Unknown") {
        setStatus(`Already marked: ${others[0].name}`);
      } else {
        setStatus("Unknown face");
      }
    } catch (e) {
      setStatus(e.response?.data?.message || "Recognition error");
    }
  };

  const startCamera = async () => {
    setRecognized([]); setStatus("");
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: { width: 640, height: 480 } });
      streamRef.current = stream;
      if (videoRef.current) videoRef.current.srcObject = stream;
      setCameraActive(true);
      intervalRef.current = setInterval(captureAndRecognize, 3000);
    } catch {
      setStatus("Camera access denied. Allow camera in browser settings.");
    }
  };

  const stopCamera = () => {
    if (streamRef.current) { streamRef.current.getTracks().forEach(t => t.stop()); streamRef.current = null; }
    if (intervalRef.current) { clearInterval(intervalRef.current); intervalRef.current = null; }
    setCameraActive(false); setStatus("");
  };

  useEffect(() => { return () => stopCamera(); }, []);

  return (
    <Card delay={.1}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 18 }}>
        <div style={{ fontFamily: fonts.heading, fontSize: 17, fontWeight: 600 }}>Face Recognition — Live</div>
        <button onClick={cameraActive ? stopCamera : startCamera} style={{
          padding: "10px 24px", borderRadius: 12, border: "none", cursor: "pointer",
          background: cameraActive ? `linear-gradient(135deg, ${C.danger}, ${C.danger}CC)` : `linear-gradient(135deg, ${C.accent}, ${C.accentDim})`,
          color: cameraActive ? "#fff" : C.bg, fontSize: 13, fontWeight: 600,
          boxShadow: `0 4px 16px ${cameraActive ? C.danger : C.accent}30`,
        }}>{cameraActive ? "Stop Camera" : "Start Camera"}</button>
      </div>

      <select value={selectedClass} onChange={e => setSelectedClass(e.target.value)} style={{
        width: "100%", padding: "12px 16px", borderRadius: 12, border: `1px solid ${C.border}`,
        background: C.surfaceL, color: C.text, fontSize: 13, marginBottom: 18, outline: "none",
      }}>
        {classes.length === 0
          ? <option value="">No classes assigned</option>
          : classes.map((c, i) => <option key={i} value={c.id}>{c.subject} — Sem {c.semester}</option>)
        }
      </select>

      <div style={{
        width: "100%", aspectRatio: "16/9", borderRadius: 16,
        background: `linear-gradient(160deg, ${C.surfaceL}, ${C.bgAlt})`,
        border: `1px solid ${cameraActive ? `${C.accent}30` : C.border}`,
        display: "flex", alignItems: "center", justifyContent: "center",
        position: "relative", overflow: "hidden",
      }}>
        <video ref={videoRef} autoPlay playsInline muted
          style={{ width: "100%", height: "100%", objectFit: "cover", display: cameraActive ? "block" : "none" }} />
        {cameraActive && (
          <>
            <ScanLine />
            <div style={{
              position: "absolute", bottom: 14, left: 14, right: 14,
              display: "flex", justifyContent: "space-between", alignItems: "center",
              padding: "10px 16px", borderRadius: 12, background: "rgba(0,0,0,.7)", fontSize: 12, color: C.accent,
            }}>
              <span style={{ display: "flex", alignItems: "center", gap: 6 }}>
                <span style={{ width: 6, height: 6, borderRadius: "50%", background: C.accent, animation: "pulse 1s infinite" }} />
                {status || "Scanning..."}
              </span>
              <LiveDot color={C.accent} />
            </div>
          </>
        )}
        {!cameraActive && (
          <div style={{ textAlign: "center", color: C.dim }}>
            <div style={{ opacity: .25, transform: "scale(2.5)", marginBottom: 20 }}>{Icons.camera}</div>
            <div style={{ fontSize: 15, fontWeight: 500 }}>Camera inactive</div>
            <div style={{ fontSize: 13, marginTop: 4 }}>Select a class and click "Start Camera"</div>
          </div>
        )}
      </div>

      {recognized.length > 0 && (
        <div style={{ marginTop: 20 }}>
          <div style={{ fontSize: 13, color: C.muted, marginBottom: 10, fontWeight: 500 }}>
            Marked Present ({recognized.length})
          </div>
          {recognized.map((r, i) => (
            <div key={i} style={{
              display: "flex", justifyContent: "space-between", alignItems: "center",
              padding: "10px 14px", borderRadius: 10, marginBottom: 6,
              background: `${C.accent}08`, border: `1px solid ${C.accent}14`,
            }}>
              <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                <Avatar name={r.name} size={28} />
                <div>
                  <div style={{ fontSize: 13, fontWeight: 500 }}>{r.name}</div>
                  <div style={{ fontSize: 11, color: C.dim }}>{r.enrollment || ""}</div>
                </div>
              </div>
              <Badge text="Present" color={C.accent} />
            </div>
          ))}
        </div>
      )}
    </Card>
  );
}

function Register() {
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
export default function TeacherDashboard({ onLogout, user }) {
  const [tab, setTab]                   = useState("overview");
  const [todayAtt, setTodayAtt]         = useState([]);
  const [lowStudents, setLowStudents]   = useState([]);
  const [roamingAlerts, setRoamingAlerts] = useState([]);
  const [stats, setStats]               = useState({});

  useEffect(() => {
    Promise.all([
      axios.get(`${API}/api/attendance/today`),
      axios.get(`${API}/api/attendance/low`),
      axios.get(`${API}/api/alerts/roaming`),
      axios.get(`${API}/api/stats`),
    ])
      .then(([todayRes, lowRes, roamRes, statsRes]) => {
        setTodayAtt(todayRes.data || []);
        setLowStudents(lowRes.data || []);
        setRoamingAlerts(roamRes.data || []);
        setStats(statsRes.data || {});
      })
      .catch(err => console.error("Teacher fetch error:", err));
  }, [user]);

  useEffect(() => {
    const iv = setInterval(() => {
      axios.get(`${API}/api/alerts/roaming`).then(r => setRoamingAlerts(r.data||[])).catch(()=>{});
    }, 30000);
    return () => clearInterval(iv);
  }, []);

  const navItems = NAV.map(n => n.id==="alerts" && roamingAlerts.length>0 ? {...n, badge: roamingAlerts.length} : n);
  const thStyle = { padding: "12px 14px", textAlign: "left", color: C.dim, fontWeight: 500, fontSize: 11, letterSpacing: ".06em", textTransform: "uppercase", borderBottom: `1px solid ${C.border}`, background: `${C.surfaceL}55` };

  const Overview = () => (
    <>
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(200px,1fr))", gap: 16, marginBottom: 28 }}>
        <StatCard icon={Icons.users}  label="Total Students" value={stats.total_students||0} sub="All registered" color={C.accent} delay={.05} />
        <StatCard icon={Icons.check}  label="Present Today"  value={stats.today_present||0}  sub="Marked so far"  color={C.blue}   delay={.1}  />
        <StatCard icon={Icons.alert}  label="Low Attendance" value={lowStudents.length}       sub="Below 75%"      color={C.warn}   delay={.15} />
        <StatCard icon={Icons.camera} label="Roaming Alerts" value={stats.today_alerts||0}   sub="Today"          color={C.danger} delay={.2}  />
      </div>
      <div style={{ display: "grid", gridTemplateColumns: "1.2fr 1fr", gap: 20 }}>
        <Card delay={.25}>
          <div style={{ fontFamily: fonts.heading, fontSize: 17, fontWeight: 600, marginBottom: 18 }}>Today's Attendance</div>
          {todayAtt.length === 0 ? <div style={{ color: C.muted, padding: "14px 0" }}>No records today.</div>
          : todayAtt.map((r,i) => (
            <div key={i} style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "12px 0", borderBottom: i<todayAtt.length-1?`1px solid ${C.border}`:"none" }}>
              <div>
                <div style={{ fontSize: 14, fontWeight: 500 }}>{r.full_name || r.student_name || "Student"}</div>
                <div style={{ fontSize: 12, color: C.dim }}>{r.subject || r.class_name || ""}</div>
              </div>
              <Badge text="Present" color={C.accent} />
            </div>
          ))}
        </Card>
        <Card delay={.3}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 18 }}>
            <div style={{ fontFamily: fonts.heading, fontSize: 17, fontWeight: 600 }}>Roaming Alerts</div><LiveDot />
          </div>
          {roamingAlerts.slice(0,4).map((a,i) => (
            <div key={i} style={{ display: "flex", alignItems: "center", gap: 12, padding: "10px 0", borderBottom: i<Math.min(roamingAlerts.length,4)-1?`1px solid ${C.border}`:"none" }}>
              <div style={{ width: 8, height: 8, borderRadius: "50%", background: C.danger, animation: "pulse 1.5s infinite", boxShadow: `0 0 6px ${C.danger}55`, flexShrink: 0 }} />
              <div style={{ flex: 1 }}>
                <div style={{ fontSize: 13, fontWeight: 500 }}>{a.student_name||a.full_name||"Student"}</div>
                <div style={{ fontSize: 11, color: C.dim }}>{a.location||""} {a.detected_at ? new Date(a.detected_at).toLocaleTimeString() : ""}</div>
              </div>
            </div>
          ))}
          {roamingAlerts.length===0 && <div style={{ color: C.muted, padding: "10px 0" }}>No alerts.</div>}
        </Card>
      </div>
    </>
  );

  const Students = () => (
    <Card delay={.1}>
      <div style={{ fontFamily: fonts.heading, fontSize: 17, fontWeight: 600, marginBottom: 18 }}>Students Below 75%</div>
      <div style={{ overflowX: "auto" }}>
        <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 13 }}>
          <thead><tr>{["Student","Enrollment","Subject","Attendance"].map(h=><th key={h} style={thStyle}>{h}</th>)}</tr></thead>
          <tbody>
            {lowStudents.length===0
              ? <tr><td colSpan={4} style={{ padding: "24px 14px", color: C.muted, textAlign: "center" }}>All students above 75%.</td></tr>
              : lowStudents.map((s,i) => (
                <tr key={i} style={{ borderBottom: `1px solid ${C.border}` }}>
                  <td style={{ padding: "12px 14px" }}><div style={{ display: "flex", alignItems: "center", gap: 10 }}><Avatar name={s.full_name||s.student_name} color={C.danger} size={30} />{s.full_name||s.student_name}</div></td>
                  <td style={{ padding: "12px 14px", fontFamily: fonts.mono, color: C.muted }}>{s.enrollment_no||""}</td>
                  <td style={{ padding: "12px 14px" }}>{s.subject||s.class_name||""}</td>
                  <td style={{ padding: "12px 14px" }}>
                    <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                      <ProgressBar value={s.attendance_percentage||0} color={C.danger} style={{ width: 80 }} />
                      <span style={{ fontFamily: fonts.mono, color: C.danger, fontWeight: 600 }}>{s.attendance_percentage||0}%</span>
                    </div>
                  </td>
                </tr>
              ))}
          </tbody>
        </table>
      </div>
    </Card>
  );

  const Alerts = () => (
    <Card delay={.1}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 18 }}>
        <div style={{ fontFamily: fonts.heading, fontSize: 17, fontWeight: 600 }}>Roaming Detection Log</div><LiveDot />
      </div>
      {roamingAlerts.length===0 ? <div style={{ color: C.muted, padding: "20px 0" }}>No alerts.</div>
      : roamingAlerts.map((a,i) => (
        <div key={i} style={{ display: "flex", alignItems: "center", gap: 14, padding: "12px 0", borderBottom: i<roamingAlerts.length-1?`1px solid ${C.border}`:"none" }}>
          <div style={{ width: 10, height: 10, borderRadius: "50%", background: i<2?C.danger:C.warn, flexShrink: 0, animation: i<2?"pulse 1.5s infinite":"none", boxShadow: i<2?`0 0 8px ${C.danger}55`:"none" }} />
          <div style={{ flex: 1 }}>
            <div style={{ fontSize: 14, fontWeight: 500 }}>{a.student_name||a.full_name||"Student"}</div>
            <div style={{ fontSize: 12, color: C.dim }}>{a.location||""} {a.detected_at ? new Date(a.detected_at).toLocaleTimeString() : ""}</div>
          </div>
          <Badge text={i<2?"New":"Seen"} color={i<2?C.danger:C.dim} />
        </div>
      ))}
    </Card>
  );

  // Pass user to MarkAtt so it can filter classes by teacher
  const MarkAttPage = () => <MarkAtt user={user} />;

  const pages = { overview: Overview, mark: MarkAttPage, students: Students, alerts: Alerts, register: Register };
  const Page = pages[tab] || Overview;

  return (
    <div style={{ display: "flex", minHeight: "100vh", background: C.bg }}>
      <Sidebar items={navItems} active={tab} onSelect={setTab} role="teacher" onLogout={onLogout} />
      <div style={{ flex: 1, padding: "32px 36px", overflowY: "auto", maxHeight: "100vh",
        background: `radial-gradient(ellipse at 50% 0%, ${C.surfaceL}30 0%, transparent 55%)` }}>
        <div className="anim" style={{ marginBottom: 28 }}>
          <div style={{ fontSize: 13, color: C.muted, marginBottom: 4 }}>Welcome back</div>
          <div style={{ fontFamily: fonts.heading, fontSize: 28, fontWeight: 700 }}>{user?.name ? `Prof. ${user.name}` : "Teacher Dashboard"}</div>
        </div>
        <Page />
      </div>
    </div>
  );
}
