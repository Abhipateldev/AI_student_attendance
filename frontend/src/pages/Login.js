import React, { useState } from "react";
import axios from "axios";
import { C, fonts, Icons } from "../theme";

export default function Login({ onLogin }) {
  const [role, setRole]       = useState("student");
  const [email, setEmail]     = useState("");
  const [password, setPass]   = useState("");
  const [showPw, setShowPw]   = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError]     = useState("");

  const roles = [
    { id: "student", label: "Student", icon: Icons.users  },
    { id: "teacher", label: "Teacher", icon: Icons.book   },
    { id: "admin",   label: "Admin",   icon: Icons.shield },
  ];

  const handleLogin = async () => {
    setError("");
    setLoading(true);
    try {
      // Matches: POST /api/login  { email, password, role }
      // For students: email = enrollment_no, password = mobile_no
      const res = await axios.post("http://localhost:5000/api/login", {
        email,
        password,
        role,
      });
      if (res.data.success) {
        // Flask returns: { success, role, name, id }
        onLogin(res.data.role, res.data);
      } else {
        setError(res.data.message || "Invalid credentials");
      }
    } catch (err) {
      if (err.response && err.response.data && err.response.data.message) {
        setError(err.response.data.message);
      } else {
        setError("Could not connect to server. Is Flask running?");
      }
    } finally {
      setLoading(false);
    }
  };

  const inp = {
    width: "100%", padding: "14px 16px", borderRadius: 13,
    background: C.surfaceL, border: `1px solid ${C.border}`,
    color: C.text, fontSize: 14, outline: "none",
    transition: "border-color .25s, box-shadow .25s",
  };

  return (
    <div style={{
      minHeight: "100vh", display: "flex", alignItems: "center", justifyContent: "center",
      background: C.bg, padding: 24, position: "relative", overflow: "hidden",
    }}>
      {/* Background */}
      <div style={{ position: "absolute", inset: 0, opacity: .03, pointerEvents: "none",
        backgroundImage: `radial-gradient(${C.accent} 1px, transparent 1px)`, backgroundSize: "30px 30px" }} />
      <div style={{ position: "absolute", inset: 0, pointerEvents: "none",
        background: `radial-gradient(ellipse 70% 50% at 25% 35%, ${C.accent}06 0%, transparent 60%),
                     radial-gradient(ellipse 50% 40% at 75% 65%, ${C.blue}04 0%, transparent 50%)` }} />
      {[0,1,2,3].map(i => (
        <div key={i} style={{
          position: "absolute", width: 160+i*110, height: 160+i*110,
          borderRadius: "50%", border: `1px solid ${C.accent}04`,
          top: `${8+i*14}%`, left: `${-2+i*22}%`,
          animation: `float ${5+i*1.6}s ease-in-out infinite`, animationDelay: `${i*.7}s`,
          pointerEvents: "none",
        }} />
      ))}

      <div style={{
        display: "flex", gap: 72, alignItems: "center", position: "relative", zIndex: 1,
        maxWidth: 1060, width: "100%", flexWrap: "wrap", justifyContent: "center",
      }}>
        {/* LEFT — branding */}
        <div className="anim" style={{ flex: "1 1 340px", maxWidth: 460, minWidth: 280 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 14, marginBottom: 38 }}>
            <div style={{
              width: 54, height: 54, borderRadius: 15,
              background: `linear-gradient(135deg, ${C.accent}, ${C.accentDim})`,
              display: "flex", alignItems: "center", justifyContent: "center",
              boxShadow: `0 8px 28px ${C.accent}30`, animation: "glow 4s ease-in-out infinite",
            }}>
              <span style={{ color: "#fff", transform: "scale(1.15)" }}>{Icons.face}</span>
            </div>
            <div>
              <div style={{ fontFamily: fonts.heading, fontSize: 24, fontWeight: 800, letterSpacing: "-.03em" }}>AI Attend</div>
              <div style={{ fontSize: 11, color: C.muted, letterSpacing: ".12em", textTransform: "uppercase", fontWeight: 500 }}>Smart Surveillance</div>
            </div>
          </div>

          <h1 style={{
            fontFamily: fonts.heading, fontSize: 50, fontWeight: 800,
            lineHeight: 1.06, letterSpacing: "-.04em", marginBottom: 22,
          }}>
            Face-powered<br/>
            <span style={{
              background: `linear-gradient(90deg, ${C.accent}, ${C.blue})`,
              WebkitBackgroundClip: "text", WebkitTextFillColor: "transparent",
            }}>attendance</span><br/>system
          </h1>
          <p style={{ fontSize: 16, color: C.muted, lineHeight: 1.7, maxWidth: 380 }}>
            LBPH face recognition, multi-camera roaming detection, and real-time analytics — all in one platform.
          </p>

          <div style={{ display: "flex", gap: 8, flexWrap: "wrap", marginTop: 28 }}>
            {["Face Recognition", "Live Monitoring", "Role-based Access", "Roaming Detection"].map((f, i) => (
              <span key={i} className="anim" style={{
                padding: "7px 15px", borderRadius: 22, fontSize: 12, fontWeight: 500,
                background: `${C.surfaceL}AA`, border: `1px solid ${C.border}`, color: C.muted,
                animationDelay: `${.6+i*.08}s`,
              }}>{f}</span>
            ))}
          </div>

          <div style={{ display: "flex", gap: 36, marginTop: 38, paddingTop: 28, borderTop: `1px solid ${C.border}` }}>
            {[{v:"500+",l:"Students"},{v:"32",l:"Teachers"},{v:"99.2%",l:"Accuracy"}].map((s,i) => (
              <div key={i} className="anim" style={{ animationDelay: `${.8+i*.1}s` }}>
                <div style={{ fontSize: 22, fontFamily: fonts.heading, fontWeight: 700, color: C.accent }}>{s.v}</div>
                <div style={{ fontSize: 12, color: C.dim, marginTop: 2 }}>{s.l}</div>
              </div>
            ))}
          </div>
        </div>

        {/* RIGHT — form */}
        <div className="anim" style={{ animationDelay: ".12s", flex: "1 1 380px", maxWidth: 430 }}>
          <div style={{
            background: `linear-gradient(160deg, ${C.surface}F0, ${C.surfaceL}DD)`,
            borderRadius: 26, border: `1px solid ${C.border}`, padding: "42px 38px",
            boxShadow: `0 20px 60px rgba(0,0,0,.45), inset 0 1px 0 rgba(255,255,255,.035)`,
          }}>
            <div style={{ fontFamily: fonts.heading, fontSize: 22, fontWeight: 700, marginBottom: 6 }}>Welcome back</div>
            <div style={{ fontSize: 14, color: C.muted, marginBottom: 32 }}>Sign in to your dashboard</div>

            {/* Role selector */}
            <div style={{
              display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: 6,
              marginBottom: 28, background: C.bgAlt, borderRadius: 14, padding: 5,
              border: `1px solid ${C.border}`,
            }}>
              {roles.map(r => (
                <button key={r.id} onClick={() => { setRole(r.id); setError(""); }} style={{
                  display: "flex", flexDirection: "column", alignItems: "center",
                  gap: 4, padding: "11px 6px", borderRadius: 10, border: "none", cursor: "pointer",
                  fontSize: 12, fontWeight: role === r.id ? 600 : 400,
                  background: role === r.id ? `linear-gradient(135deg, ${C.accent}, ${C.accentDim})` : "transparent",
                  color: role === r.id ? C.bg : C.dim, transition: "all .25s",
                  boxShadow: role === r.id ? `0 4px 14px ${C.accent}30` : "none",
                }}>
                  <span style={{ transform: "scale(.85)" }}>{r.icon}</span>{r.label}
                </button>
              ))}
            </div>

            {/* Email / Enrollment field */}
            <div style={{ marginBottom: 16 }}>
              <label style={{ fontSize: 12, color: C.muted, marginBottom: 8, display: "block", fontWeight: 500 }}>
                {role === "student" ? "Enrollment Number" : "Email Address"}
              </label>
              <input
                type="text"
                placeholder={role === "student" ? "EN2024001" : "you@college.edu"}
                value={email} onChange={e => setEmail(e.target.value)}
                onKeyDown={e => e.key === "Enter" && handleLogin()}
                style={inp}
                onFocus={e => { e.target.style.borderColor = C.accent; e.target.style.boxShadow = `0 0 0 3px ${C.accent}12`; }}
                onBlur={e  => { e.target.style.borderColor = C.border; e.target.style.boxShadow = "none"; }}
              />
            </div>

            {/* Password / Mobile field */}
            <div style={{ marginBottom: 8 }}>
              <label style={{ fontSize: 12, color: C.muted, marginBottom: 8, display: "block", fontWeight: 500 }}>
                {role === "student" ? "Mobile Number" : "Password"}
              </label>
              <div style={{ position: "relative" }}>
                <input
                  type={showPw ? "text" : "password"}
                  placeholder={role === "student" ? "+91 98765 43210" : "Enter password"}
                  value={password} onChange={e => setPass(e.target.value)}
                  onKeyDown={e => e.key === "Enter" && handleLogin()}
                  style={{ ...inp, paddingRight: 46 }}
                  onFocus={e => { e.target.style.borderColor = C.accent; e.target.style.boxShadow = `0 0 0 3px ${C.accent}12`; }}
                  onBlur={e  => { e.target.style.borderColor = C.border; e.target.style.boxShadow = "none"; }}
                />
                <button onClick={() => setShowPw(!showPw)} style={{
                  position: "absolute", right: 14, top: "50%", transform: "translateY(-50%)",
                  background: "none", border: "none", color: C.dim, cursor: "pointer",
                }}>{showPw ? Icons.eyeOff : Icons.eye}</button>
              </div>
            </div>

            {error && (
              <div style={{
                marginTop: 12, padding: "11px 16px", borderRadius: 12,
                background: C.dangerBg, color: C.danger, fontSize: 13,
                border: `1px solid ${C.danger}14`,
              }}>{error}</div>
            )}

            <button onClick={handleLogin} disabled={loading} style={{
              width: "100%", padding: "15px 0", borderRadius: 14, border: "none",
              background: loading ? C.dim : `linear-gradient(135deg, ${C.accent}, ${C.accentDim})`,
              color: loading ? C.muted : C.bg,
              fontSize: 15, fontWeight: 700, cursor: loading ? "not-allowed" : "pointer",
              marginTop: 22, transition: "all .2s",
              boxShadow: loading ? "none" : `0 6px 24px ${C.accent}30`,
            }}
              onMouseEnter={e => { if(!loading){e.target.style.transform="translateY(-2px)";e.target.style.boxShadow=`0 8px 32px ${C.accent}40`;}}}
              onMouseLeave={e => { e.target.style.transform="";e.target.style.boxShadow=loading?"none":`0 6px 24px ${C.accent}30`; }}
            >{loading ? "Signing in..." : "Sign In"}</button>

            <div style={{
              textAlign: "center", marginTop: 22, fontSize: 12, color: C.dim,
              display: "flex", alignItems: "center", justifyContent: "center", gap: 6,
            }}>
              <span style={{ width: 6, height: 6, borderRadius: "50%", background: C.accent, animation: "breathe 3s ease-in-out infinite" }} />
              Protected by AI face verification
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
