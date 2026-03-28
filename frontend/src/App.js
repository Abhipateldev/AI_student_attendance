import React, { useState } from "react";
import Login from "./pages/Login";
import StudentDashboard from "./pages/StudentDashboard";
import TeacherDashboard from "./pages/TeacherDashboard";
import AdminPanel from "./pages/AdminPanel";

const GlobalStyles = () => (
  <style>{`
    @import url('https://fonts.googleapis.com/css2?family=Outfit:wght@300;400;500;600;700;800&family=DM+Sans:ital,wght@0,300;0,400;0,500;0,600;0,700;1,400&family=JetBrains+Mono:wght@400;500&display=swap');
    *, *::before, *::after { margin:0; padding:0; box-sizing:border-box; }
    body { background:#050810; color:#EDF2FA; font-family:'DM Sans',sans-serif; overflow-x:hidden; -webkit-font-smoothing:antialiased; }
    ::-webkit-scrollbar { width:5px; }
    ::-webkit-scrollbar-track { background:transparent; }
    ::-webkit-scrollbar-thumb { background:#3A4660; border-radius:4px; }
    input, select, button, textarea { font-family:inherit; }
    @keyframes fadeUp   { from{opacity:0;transform:translateY(18px)} to{opacity:1;transform:translateY(0)} }
    @keyframes fadeIn   { from{opacity:0} to{opacity:1} }
    @keyframes pulse    { 0%,100%{opacity:1} 50%{opacity:.3} }
    @keyframes scan     { 0%{top:0} 100%{top:100%} }
    @keyframes glow     { 0%,100%{box-shadow:0 0 20px rgba(34,217,160,.1)} 50%{box-shadow:0 0 44px rgba(34,217,160,.28)} }
    @keyframes float    { 0%,100%{transform:translateY(0)} 50%{transform:translateY(-10px)} }
    @keyframes ripple   { 0%{transform:scale(.8);opacity:.5} 100%{transform:scale(2.5);opacity:0} }
    @keyframes breathe  { 0%,100%{opacity:.5} 50%{opacity:1} }
    .anim { animation:fadeUp .55s cubic-bezier(.22,1,.36,1) forwards; opacity:0; }
  `}</style>
);

export default function App() {
  const [page, setPage] = useState("login");
  const [userData, setUserData] = useState(null);

  const handleLogin = (role, data) => {
    setUserData(data);
    setPage(role);
  };
  const handleLogout = () => {
    setUserData(null);
    setPage("login");
  };

  return (
    <>
      <GlobalStyles />
      {page === "login"   && <Login            onLogin={handleLogin} />}
      {page === "student" && <StudentDashboard onLogout={handleLogout} user={userData} />}
      {page === "teacher" && <TeacherDashboard onLogout={handleLogout} user={userData} />}
      {page === "admin"   && <AdminPanel       onLogout={handleLogout} user={userData} />}
    </>
  );
}
