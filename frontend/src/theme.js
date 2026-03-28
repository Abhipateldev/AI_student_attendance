import React from "react";

export const C = {
  bg:         "#050810",
  bgAlt:      "#0A1020",
  surface:    "#0E1628",
  surfaceL:   "#14203A",
  surfaceH:   "#1A2848",
  border:     "rgba(255,255,255,0.055)",
  borderA:    "rgba(34,217,160,0.14)",
  accent:     "#22D9A0",
  accentDim:  "#18B683",
  text:       "#EDF2FA",
  muted:      "#8494AE",
  dim:        "#4B5B78",
  danger:     "#FF6B6B",
  dangerBg:   "rgba(255,107,107,0.07)",
  warn:       "#FFB347",
  warnBg:     "rgba(255,179,71,0.07)",
  blue:       "#5B9DFF",
  blueBg:     "rgba(91,157,255,0.07)",
  purple:     "#A78BFA",
};

// backward-compat
export const COLORS = {
  primary: C.bg, accent: C.accent, accentDim: C.accentDim,
  surface: C.surface, surfaceLight: C.surfaceL, surfaceHover: C.surfaceH,
  border: C.border, text: C.text, textMuted: C.muted, textDim: C.dim,
  danger: C.danger, dangerBg: C.dangerBg,
  warning: C.warn, warningBg: C.warnBg,
  blue: C.blue, blueBg: C.blueBg, purple: C.purple,
};

export const fonts = {
  heading: "'Outfit', sans-serif",
  body:    "'DM Sans', sans-serif",
  mono:    "'JetBrains Mono', monospace",
};

const I = (d, s=20) => <svg width={s} height={s} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">{d}</svg>;

export const Icons = {
  face:    I(<><circle cx="12" cy="12" r="10"/><path d="M8 14s1.5 2 4 2 4-2 4-2"/><line x1="9" y1="9" x2="9.01" y2="9"/><line x1="15" y1="9" x2="15.01" y2="9"/></>, 22),
  chart:   I(<path d="M18 20V10M12 20V4M6 20v-6"/>),
  users:   I(<><path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75"/></>),
  shield:  I(<path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/>),
  camera:  I(<><path d="M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2z"/><circle cx="12" cy="13" r="4"/></>),
  alert:   I(<><path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"/><line x1="12" y1="9" x2="12" y2="13"/><line x1="12" y1="17" x2="12.01" y2="17"/></>),
  clock:   I(<><circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/></>),
  book:    I(<><path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20"/><path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z"/></>),
  settings:I(<><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83-2.83l.06-.06A1.65 1.65 0 0 0 4.68 15a1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 2.83-2.83l.06.06A1.65 1.65 0 0 0 9 4.68a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 2.83l-.06.06A1.65 1.65 0 0 0 19.4 9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z"/></>),
  logout:  I(<><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><polyline points="16 17 21 12 16 7"/><line x1="21" y1="12" x2="9" y2="12"/></>),
  check:   I(<polyline points="20 6 9 17 4 12"/>, 16),
  plus:    I(<><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></>, 16),
  home:    I(<><path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/><polyline points="9 22 9 12 15 12 15 22"/></>),
  eye:     I(<><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/></>, 18),
  eyeOff:  I(<><path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19m-6.72-1.07a3 3 0 1 1-4.24-4.24"/><line x1="1" y1="1" x2="23" y2="23"/></>, 18),
};

// ─── SHARED COMPONENTS ───
export function Card({ children, style, delay=0, glow=false }) {
  return (
    <div className="anim" style={{
      background: `linear-gradient(160deg, ${C.surface}F5, ${C.surfaceL}CC)`,
      border: `1px solid ${C.border}`, borderRadius: 20, padding: 28,
      animationDelay: `${delay}s`,
      boxShadow: glow
        ? `0 0 32px rgba(34,217,160,0.08), inset 0 1px 0 rgba(255,255,255,.035)`
        : `0 2px 16px rgba(0,0,0,.25), inset 0 1px 0 rgba(255,255,255,.03)`,
      ...style,
    }}>{children}</div>
  );
}

export function StatCard({ icon, label, value, sub, color=C.accent, delay=0 }) {
  return (
    <Card delay={delay} style={{ padding: 22, position: "relative", overflow: "hidden" }}>
      <div style={{ position: "absolute", top: -25, right: -25, width: 80, height: 80,
        borderRadius: "50%", background: `${color}06`, filter: "blur(22px)", pointerEvents: "none" }} />
      <div style={{ display: "flex", gap: 16, alignItems: "center", position: "relative" }}>
        <div style={{
          width: 50, height: 50, borderRadius: 14,
          background: `linear-gradient(135deg, ${color}1C, ${color}08)`,
          border: `1px solid ${color}14`,
          display: "flex", alignItems: "center", justifyContent: "center",
          color, flexShrink: 0,
        }}>{icon}</div>
        <div>
          <div style={{ fontSize: 11, color: C.muted, marginBottom: 5, letterSpacing: ".07em", textTransform: "uppercase" }}>{label}</div>
          <div style={{ fontSize: 28, fontFamily: fonts.heading, fontWeight: 700, color, lineHeight: 1 }}>{value}</div>
          {sub && <div style={{ fontSize: 12, color: C.dim, marginTop: 5 }}>{sub}</div>}
        </div>
      </div>
    </Card>
  );
}

export function ProgressBar({ value, color=C.accent, height=5, style }) {
  return (
    <div style={{ background: `${C.dim}1A`, borderRadius: 10, height, overflow: "hidden", ...style }}>
      <div style={{
        width: `${Math.min(value,100)}%`, height: "100%",
        background: `linear-gradient(90deg, ${color}BB, ${color})`,
        borderRadius: 10, transition: "width 1s cubic-bezier(.4,0,.2,1)",
        boxShadow: `0 0 10px ${color}30`,
      }} />
    </div>
  );
}

export function Badge({ text, color=C.accent }) {
  return (
    <span style={{
      display: "inline-flex", alignItems: "center",
      padding: "4px 11px", borderRadius: 20, fontSize: 11, fontWeight: 600,
      background: `${color}12`, color, border: `1px solid ${color}14`,
    }}>{text}</span>
  );
}

export function MiniChart({ data, color=C.accent, height=38 }) {
  const max=Math.max(...data), min=Math.min(...data), range=max-min||1, w=110;
  const pts = data.map((v,i) => `${(i/(data.length-1))*w},${height-((v-min)/range)*(height-6)-3}`);
  const gid = `mc${Math.random().toString(36).slice(2,7)}`;
  return (
    <svg width={w} height={height} style={{ display: "block" }}>
      <defs><linearGradient id={gid} x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor={color} stopOpacity=".15"/><stop offset="100%" stopColor={color} stopOpacity="0"/></linearGradient></defs>
      <polygon points={`0,${height} ${pts.join(" ")} ${w},${height}`} fill={`url(#${gid})`} />
      <polyline points={pts.join(" ")} fill="none" stroke={color} strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export function ScanLine() {
  return <div style={{
    position: "absolute", left: 0, right: 0, height: 2,
    background: `linear-gradient(90deg, transparent, ${C.accent}, transparent)`,
    animation: "scan 2.5s linear infinite", opacity: .45, boxShadow: `0 0 14px ${C.accent}55`,
  }} />;
}

export function LiveDot({ color=C.danger }) {
  return (
    <span style={{ display: "inline-flex", alignItems: "center", gap: 6, fontSize: 11, color, fontWeight: 600, letterSpacing: ".06em" }}>
      <span style={{ width: 7, height: 7, borderRadius: "50%", background: color, animation: "pulse 1.5s infinite", boxShadow: `0 0 6px ${color}77` }} />
      LIVE
    </span>
  );
}

export function Avatar({ name, color=C.accent, size=36 }) {
  return (
    <div style={{
      width: size, height: size, borderRadius: size*.28,
      background: `linear-gradient(135deg, ${color}20, ${color}08)`,
      border: `1px solid ${color}14`,
      display: "flex", alignItems: "center", justifyContent: "center",
      fontSize: size*.38, fontWeight: 700, color, fontFamily: fonts.heading, flexShrink: 0,
    }}>{(name||"?")[0].toUpperCase()}</div>
  );
}

// ─── SIDEBAR ───
export function Sidebar({ items, active, onSelect, role, onLogout }) {
  const rc = { student: C.blue, teacher: C.accent, admin: C.warn };
  const c = rc[role] || C.accent;
  return (
    <div style={{
      width: 264, minHeight: "100vh",
      background: `linear-gradient(180deg, ${C.surface} 0%, ${C.bgAlt} 100%)`,
      borderRight: `1px solid ${C.border}`,
      display: "flex", flexDirection: "column", padding: "26px 14px", flexShrink: 0,
    }}>
      <div style={{ display: "flex", alignItems: "center", gap: 12, padding: "0 10px", marginBottom: 38 }}>
        <div style={{
          width: 40, height: 40, borderRadius: 11,
          background: `linear-gradient(135deg, ${c}, ${c}88)`,
          display: "flex", alignItems: "center", justifyContent: "center",
          boxShadow: `0 4px 18px ${c}30`,
        }}><span style={{ color: "#fff" }}>{Icons.face}</span></div>
        <div>
          <div style={{ fontFamily: fonts.heading, fontSize: 17, fontWeight: 700 }}>AI Attend</div>
          <div style={{ fontSize: 10, color: c, textTransform: "uppercase", letterSpacing: ".1em", fontWeight: 600 }}>{role} panel</div>
        </div>
      </div>
      <div style={{ fontSize: 10, color: C.dim, letterSpacing: ".1em", textTransform: "uppercase", padding: "0 12px", marginBottom: 8 }}>Navigation</div>
      <div style={{ flex: 1, display: "flex", flexDirection: "column", gap: 2 }}>
        {items.map((it,i) => {
          const on = active === it.id;
          return (
            <button key={i} onClick={() => onSelect(it.id)} style={{
              display: "flex", alignItems: "center", gap: 11,
              padding: "11px 12px", borderRadius: 11, border: "none", cursor: "pointer",
              background: on ? `linear-gradient(90deg, ${c}16, ${c}06)` : "transparent",
              color: on ? c : C.muted, fontSize: 14, fontWeight: on ? 600 : 400,
              transition: "all .2s", textAlign: "left", width: "100%",
              borderLeft: on ? `3px solid ${c}` : "3px solid transparent",
            }}>
              {it.icon}<span style={{ flex: 1 }}>{it.label}</span>
              {it.badge && <span style={{
                background: `${C.danger}1C`, color: C.danger,
                fontSize: 10, fontWeight: 700, padding: "2px 7px", borderRadius: 7,
              }}>{it.badge}</span>}
            </button>
          );
        })}
      </div>
      <div style={{ borderTop: `1px solid ${C.border}`, paddingTop: 14, marginTop: 6 }}>
        <button onClick={onLogout} style={{
          display: "flex", alignItems: "center", gap: 10,
          padding: "10px 12px", borderRadius: 11, border: "none", cursor: "pointer",
          background: "transparent", color: C.dim, fontSize: 14, width: "100%", transition: "all .2s",
        }}
          onMouseEnter={e => { e.currentTarget.style.color=C.danger; e.currentTarget.style.background=C.dangerBg; }}
          onMouseLeave={e => { e.currentTarget.style.color=C.dim; e.currentTarget.style.background="transparent"; }}>
          {Icons.logout}<span>Sign Out</span>
        </button>
      </div>
    </div>
  );
}
