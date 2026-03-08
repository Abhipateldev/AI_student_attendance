import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { useNavigate } from 'react-router-dom';

const API = 'http://localhost:5000/api';

const styles = {
  container: {
    minHeight: '100vh',
    background: '#f0f2f5',
  },
  navbar: {
    background: 'linear-gradient(135deg, #1a237e, #3949ab)',
    padding: '16px 32px',
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    color: '#fff',
    boxShadow: '0 2px 10px rgba(0,0,0,0.2)',
  },
  navTitle: { fontSize: '20px', fontWeight: '700' },
  navUser:  { fontSize: '14px', opacity: 0.85 },
  logoutBtn: {
    background: 'rgba(255,255,255,0.2)',
    border: 'none',
    color: '#fff',
    padding: '8px 16px',
    borderRadius: '8px',
    cursor: 'pointer',
    fontSize: '13px',
  },
  content: { padding: '32px' },
  greeting: {
    fontSize: '24px',
    fontWeight: '700',
    color: '#1a237e',
    marginBottom: '8px',
  },
  subtext: { fontSize: '14px', color: '#888', marginBottom: '32px' },
  statsGrid: {
    display: 'grid',
    gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
    gap: '20px',
    marginBottom: '32px',
  },
  statCard: (color) => ({
    background: '#fff',
    borderRadius: '12px',
    padding: '24px',
    boxShadow: '0 2px 10px rgba(0,0,0,0.08)',
    borderLeft: `4px solid ${color}`,
  }),
  statValue: (color) => ({
    fontSize: '32px',
    fontWeight: '800',
    color: color,
    marginBottom: '4px',
  }),
  statLabel: { fontSize: '13px', color: '#888' },
  card: {
    background: '#fff',
    borderRadius: '12px',
    padding: '24px',
    boxShadow: '0 2px 10px rgba(0,0,0,0.08)',
    marginBottom: '24px',
  },
  cardTitle: {
    fontSize: '16px',
    fontWeight: '700',
    color: '#1a237e',
    marginBottom: '16px',
    borderBottom: '2px solid #e8eaf6',
    paddingBottom: '8px',
  },
  table: { width: '100%', borderCollapse: 'collapse' },
  th: {
    textAlign: 'left',
    padding: '10px 12px',
    background: '#e8eaf6',
    color: '#1a237e',
    fontSize: '13px',
    fontWeight: '600',
  },
  td: {
    padding: '10px 12px',
    borderBottom: '1px solid #f0f0f0',
    fontSize: '13px',
    color: '#444',
  },
  badge: (color) => ({
    background: color,
    color: '#fff',
    padding: '3px 10px',
    borderRadius: '20px',
    fontSize: '11px',
    fontWeight: '600',
  }),
  progressBar: {
    background: '#e0e0e0',
    borderRadius: '10px',
    height: '10px',
    width: '100%',
    marginTop: '8px',
  },
  progressFill: (pct) => ({
    background: pct >= 75 ? '#4caf50' : pct >= 50 ? '#ff9800' : '#f44336',
    width: `${Math.min(pct, 100)}%`,
    height: '100%',
    borderRadius: '10px',
    transition: 'width 0.5s',
  }),
};

export default function StudentDashboard() {
  const navigate  = useNavigate();
  const user      = JSON.parse(localStorage.getItem('user') || '{}');
  const [profile,    setProfile]    = useState(null);
  const [attendance, setAttendance] = useState([]);
  const [percentage, setPercentage] = useState(0);
  const [loading,    setLoading]    = useState(true);

  useEffect(() => {
    if (!user || user.role !== 'student') { navigate('/login'); return; }
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      const [profRes, attRes, pctRes] = await Promise.all([
        axios.get(`${API}/students/${user.id}`, { withCredentials: true }),
        axios.get(`${API}/attendance/student/${user.id}`, { withCredentials: true }),
        axios.get(`${API}/attendance/percentage`, { withCredentials: true }),
      ]);
      setProfile(profRes.data);
      setAttendance(attRes.data);
      const myPct = pctRes.data.find(s => s.id === user.id);
      setPercentage(myPct ? myPct.percentage : 0);
    } catch (err) {
      console.error(err);
    }
    setLoading(false);
  };

  const handleLogout = () => {
    localStorage.removeItem('user');
    navigate('/login');
  };

  if (loading) return <div style={{ padding: 40, textAlign: 'center' }}>Loading...</div>;

  const totalDays    = attendance.length;
  const presentDays  = attendance.filter(a => a.status === 'Present').length;

  return (
    <div style={styles.container}>
      {/* Navbar */}
      <div style={styles.navbar}>
        <div style={styles.navTitle}>🎓 AI Attendance System</div>
        <div style={styles.navUser}>👤 {user.name}</div>
        <button style={styles.logoutBtn} onClick={handleLogout}>Logout</button>
      </div>

      <div style={styles.content}>
        <div style={styles.greeting}>Welcome, {user.name}! 👋</div>
        <div style={styles.subtext}>Here's your attendance overview</div>

        {/* Stats */}
        <div style={styles.statsGrid}>
          <div style={styles.statCard('#1a237e')}>
            <div style={styles.statValue('#1a237e')}>{profile?.enrollment_no}</div>
            <div style={styles.statLabel}>Enrollment No</div>
          </div>
          <div style={styles.statCard('#4caf50')}>
            <div style={styles.statValue('#4caf50')}>{presentDays}</div>
            <div style={styles.statLabel}>Days Present</div>
          </div>
          <div style={styles.statCard('#ff9800')}>
            <div style={styles.statValue('#ff9800')}>{totalDays - presentDays}</div>
            <div style={styles.statLabel}>Days Absent</div>
          </div>
          <div style={styles.statCard(percentage >= 75 ? '#4caf50' : '#f44336')}>
            <div style={styles.statValue(percentage >= 75 ? '#4caf50' : '#f44336')}>
              {percentage}%
            </div>
            <div style={styles.statLabel}>Attendance %</div>
          </div>
        </div>

        {/* Attendance Progress */}
        <div style={styles.card}>
          <div style={styles.cardTitle}>📊 Attendance Progress</div>
          <div style={{ fontSize: '14px', color: '#555', marginBottom: '8px' }}>
            Overall: <strong>{percentage}%</strong>
            {percentage < 75 && (
              <span style={{ color: '#f44336', marginLeft: '12px' }}>
                ⚠️ Below 75% — Attendance shortage!
              </span>
            )}
          </div>
          <div style={styles.progressBar}>
            <div style={styles.progressFill(percentage)} />
          </div>
        </div>

        {/* Profile */}
        {profile && (
          <div style={styles.card}>
            <div style={styles.cardTitle}>👤 My Profile</div>
            <table style={styles.table}>
              <tbody>
                {[
                  ['Full Name',      profile.full_name],
                  ['Enrollment No',  profile.enrollment_no],
                  ['Semester',       profile.semester],
                  ['Gender',         profile.gender],
                  ['Mobile No',      profile.mobile_no],
                  ['Date of Birth',  profile.birth_date?.split('T')[0]],
                ].map(([label, value]) => (
                  <tr key={label}>
                    <td style={{ ...styles.td, fontWeight: '600', color: '#1a237e', width: '160px' }}>{label}</td>
                    <td style={styles.td}>{value}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {/* Attendance History */}
        <div style={styles.card}>
          <div style={styles.cardTitle}>📅 Attendance History</div>
          {attendance.length === 0 ? (
            <div style={{ color: '#aaa', textAlign: 'center', padding: '20px' }}>No attendance records yet.</div>
          ) : (
            <table style={styles.table}>
              <thead>
                <tr>
                  <th style={styles.th}>Date</th>
                  <th style={styles.th}>Time In</th>
                  <th style={styles.th}>Subject</th>
                  <th style={styles.th}>Status</th>
                </tr>
              </thead>
              <tbody>
                {attendance.map((a, i) => (
                  <tr key={i}>
                    <td style={styles.td}>{a.date}</td>
                    <td style={styles.td}>{a.time_in}</td>
                    <td style={styles.td}>{a.subject || '—'}</td>
                    <td style={styles.td}>
                      <span style={styles.badge(a.status === 'Present' ? '#4caf50' : '#f44336')}>
                        {a.status}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>
    </div>
  );
}
