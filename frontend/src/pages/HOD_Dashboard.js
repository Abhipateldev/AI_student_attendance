import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { useNavigate } from 'react-router-dom';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';

const API = 'http://localhost:5000/api';

const styles = {
  container: { minHeight: '100vh', background: '#f0f2f5' },
  navbar: {
    background: 'linear-gradient(135deg, #4a148c, #6a1b9a)',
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
  },
  content: { padding: '32px' },
  statsGrid: {
    display: 'grid',
    gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))',
    gap: '16px',
    marginBottom: '24px',
  },
  statCard: (color) => ({
    background: '#fff',
    borderRadius: '12px',
    padding: '20px',
    boxShadow: '0 2px 10px rgba(0,0,0,0.08)',
    borderLeft: `4px solid ${color}`,
  }),
  statValue: (color) => ({ fontSize: '28px', fontWeight: '800', color }),
  statLabel: { fontSize: '12px', color: '#888', marginTop: '4px' },
  tabBar: {
    display: 'flex',
    gap: '8px',
    marginBottom: '24px',
    flexWrap: 'wrap',
  },
  tab: (active) => ({
    padding: '10px 20px',
    borderRadius: '8px',
    border: 'none',
    background: active ? '#6a1b9a' : '#fff',
    color: active ? '#fff' : '#555',
    fontWeight: active ? '700' : '400',
    cursor: 'pointer',
    boxShadow: '0 2px 6px rgba(0,0,0,0.08)',
    fontSize: '14px',
  }),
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
    color: '#4a148c',
    marginBottom: '16px',
    borderBottom: '2px solid #f3e5f5',
    paddingBottom: '8px',
  },
  table: { width: '100%', borderCollapse: 'collapse' },
  th: {
    textAlign: 'left',
    padding: '10px 12px',
    background: '#f3e5f5',
    color: '#4a148c',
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
    height: '8px',
    width: '100%',
  },
  progressFill: (pct) => ({
    background: pct >= 75 ? '#4caf50' : pct >= 50 ? '#ff9800' : '#f44336',
    width: `${Math.min(pct || 0, 100)}%`,
    height: '100%',
    borderRadius: '10px',
  }),
};

export default function HODDashboard() {
  const navigate   = useNavigate();
  const user       = JSON.parse(localStorage.getItem('user') || '{}');
  const [activeTab,  setActiveTab]  = useState('overview');
  const [students,   setStudents]   = useState([]);
  const [teachers,   setTeachers]   = useState([]);
  const [lowAttend,  setLowAttend]  = useState([]);
  const [percentage, setPercentage] = useState([]);
  const [todayList,  setTodayList]  = useState([]);
  const [loading,    setLoading]    = useState(true);

  useEffect(() => {
    if (!user || user.role !== 'hod') { navigate('/login'); return; }
    fetchAll();
  }, []);

  const fetchAll = async () => {
    try {
      const [studRes, teachRes, lowRes, pctRes, todayRes] = await Promise.all([
        axios.get(`${API}/students`,             { withCredentials: true }),
        axios.get(`${API}/teachers`,             { withCredentials: true }),
        axios.get(`${API}/attendance/low`,       { withCredentials: true }),
        axios.get(`${API}/attendance/percentage`,{ withCredentials: true }),
        axios.get(`${API}/attendance/today`,     { withCredentials: true }),
      ]);
      setStudents(studRes.data);
      setTeachers(teachRes.data);
      setLowAttend(lowRes.data);
      setPercentage(pctRes.data);
      setTodayList(todayRes.data);
    } catch (err) { console.error(err); }
    setLoading(false);
  };

  const avgAttendance = percentage.length > 0
    ? (percentage.reduce((sum, s) => sum + (parseFloat(s.percentage) || 0), 0) / percentage.length).toFixed(1)
    : 0;

  // Chart data — semester wise attendance
  const semesterData = () => {
    const sems = {};
    percentage.forEach(s => {
      const sem = `Sem ${s.semester}`;
      if (!sems[sem]) sems[sem] = { total: 0, count: 0 };
      sems[sem].total += parseFloat(s.percentage) || 0;
      sems[sem].count += 1;
    });
    return Object.entries(sems).map(([sem, val]) => ({
      semester: sem,
      avg: parseFloat((val.total / val.count).toFixed(1)),
    }));
  };

  const tabs = [
    { key: 'overview',  label: '📊 Overview' },
    { key: 'attendance',label: '📅 Department Attendance' },
    { key: 'low',       label: `⚠️ Low Attendance (${lowAttend.length})` },
    { key: 'teachers',  label: '👨‍🏫 Teachers' },
  ];

  if (loading) return <div style={{ padding: 40, textAlign: 'center' }}>Loading...</div>;

  return (
    <div style={styles.container}>
      <div style={styles.navbar}>
        <div style={styles.navTitle}>🏛️ HOD Dashboard</div>
        <div style={styles.navUser}>👤 {user.name}</div>
        <button style={styles.logoutBtn} onClick={() => { localStorage.removeItem('user'); navigate('/login'); }}>
          Logout
        </button>
      </div>

      <div style={styles.content}>
        {/* Stats */}
        <div style={styles.statsGrid}>
          <div style={styles.statCard('#4a148c')}>
            <div style={styles.statValue('#4a148c')}>{students.length}</div>
            <div style={styles.statLabel}>Total Students</div>
          </div>
          <div style={styles.statCard('#1565c0')}>
            <div style={styles.statValue('#1565c0')}>{teachers.length}</div>
            <div style={styles.statLabel}>Total Teachers</div>
          </div>
          <div style={styles.statCard('#2e7d32')}>
            <div style={styles.statValue('#2e7d32')}>{todayList.length}</div>
            <div style={styles.statLabel}>Present Today</div>
          </div>
          <div style={styles.statCard('#f57f17')}>
            <div style={styles.statValue('#f57f17')}>{lowAttend.length}</div>
            <div style={styles.statLabel}>Low Attendance</div>
          </div>
          <div style={styles.statCard('#00838f')}>
            <div style={styles.statValue('#00838f')}>{avgAttendance}%</div>
            <div style={styles.statLabel}>Avg Attendance</div>
          </div>
        </div>

        {/* Tabs */}
        <div style={styles.tabBar}>
          {tabs.map(t => (
            <button key={t.key} style={styles.tab(activeTab === t.key)} onClick={() => setActiveTab(t.key)}>
              {t.label}
            </button>
          ))}
        </div>

        {/* Overview */}
        {activeTab === 'overview' && (
          <>
            <div style={styles.card}>
              <div style={styles.cardTitle}>📊 Semester-wise Attendance Chart</div>
              <ResponsiveContainer width="100%" height={300}>
                <BarChart data={semesterData()}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="semester" />
                  <YAxis domain={[0, 100]} unit="%" />
                  <Tooltip formatter={(v) => `${v}%`} />
                  <Bar dataKey="avg" fill="#6a1b9a" radius={[6, 6, 0, 0]} name="Avg Attendance" />
                </BarChart>
              </ResponsiveContainer>
            </div>

            <div style={styles.card}>
              <div style={styles.cardTitle}>📅 Today's Attendance Summary</div>
              <p style={{ color: '#555', fontSize: '14px' }}>
                <strong>{todayList.length}</strong> out of <strong>{students.length}</strong> students present today
                ({students.length > 0 ? ((todayList.length / students.length) * 100).toFixed(1) : 0}%)
              </p>
              <div style={{ ...styles.progressBar, marginTop: '12px', height: '12px' }}>
                <div style={styles.progressFill(students.length > 0 ? (todayList.length / students.length) * 100 : 0)} />
              </div>
            </div>
          </>
        )}

        {/* Department Attendance */}
        {activeTab === 'attendance' && (
          <div style={styles.card}>
            <div style={styles.cardTitle}>📅 All Students Attendance</div>
            <table style={styles.table}>
              <thead>
                <tr>
                  <th style={styles.th}>Name</th>
                  <th style={styles.th}>Enrollment No</th>
                  <th style={styles.th}>Semester</th>
                  <th style={styles.th}>Present Days</th>
                  <th style={styles.th}>Attendance %</th>
                  <th style={styles.th}>Progress</th>
                </tr>
              </thead>
              <tbody>
                {percentage.map((s, i) => (
                  <tr key={i}>
                    <td style={styles.td}>{s.full_name}</td>
                    <td style={styles.td}>{s.enrollment_no}</td>
                    <td style={styles.td}>{s.semester}</td>
                    <td style={styles.td}>{s.total_present}</td>
                    <td style={styles.td}>
                      <span style={styles.badge(
                        s.percentage >= 75 ? '#4caf50' : s.percentage >= 50 ? '#ff9800' : '#f44336'
                      )}>
                        {s.percentage || 0}%
                      </span>
                    </td>
                    <td style={{ ...styles.td, minWidth: '120px' }}>
                      <div style={styles.progressBar}>
                        <div style={styles.progressFill(s.percentage || 0)} />
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {/* Low Attendance */}
        {activeTab === 'low' && (
          <div style={styles.card}>
            <div style={styles.cardTitle}>⚠️ Low Attendance Students (Below 75%)</div>
            {lowAttend.length === 0 ? (
              <div style={{ color: '#4caf50', textAlign: 'center', padding: '20px' }}>
                ✅ All students have attendance above 75%!
              </div>
            ) : (
              <table style={styles.table}>
                <thead>
                  <tr>
                    <th style={styles.th}>Name</th>
                    <th style={styles.th}>Enrollment No</th>
                    <th style={styles.th}>Semester</th>
                    <th style={styles.th}>Mobile</th>
                    <th style={styles.th}>Attendance %</th>
                  </tr>
                </thead>
                <tbody>
                  {lowAttend.map((s, i) => (
                    <tr key={i}>
                      <td style={styles.td}>{s.full_name}</td>
                      <td style={styles.td}>{s.enrollment_no}</td>
                      <td style={styles.td}>{s.semester}</td>
                      <td style={styles.td}>{s.mobile_no}</td>
                      <td style={styles.td}>
                        <span style={styles.badge('#f44336')}>{s.percentage}%</span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        )}

        {/* Teachers Report */}
        {activeTab === 'teachers' && (
          <div style={styles.card}>
            <div style={styles.cardTitle}>👨‍🏫 Teachers Report</div>
            <table style={styles.table}>
              <thead>
                <tr>
                  <th style={styles.th}>Name</th>
                  <th style={styles.th}>Email</th>
                  <th style={styles.th}>Subject</th>
                  <th style={styles.th}>Mobile</th>
                </tr>
              </thead>
              <tbody>
                {teachers.map((t, i) => (
                  <tr key={i}>
                    <td style={styles.td}>{t.full_name}</td>
                    <td style={styles.td}>{t.email}</td>
                    <td style={styles.td}>{t.subject}</td>
                    <td style={styles.td}>{t.mobile_no}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}