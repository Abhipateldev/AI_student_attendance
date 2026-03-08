import React, { useState, useEffect, useRef } from 'react';
import axios from 'axios';
import { useNavigate } from 'react-router-dom';

const API = 'http://localhost:5000/api';

const styles = {
  container: { minHeight: '100vh', background: '#f0f2f5' },
  navbar: {
    background: 'linear-gradient(135deg, #1b5e20, #2e7d32)',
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
    background: active ? '#2e7d32' : '#fff',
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
    color: '#1b5e20',
    marginBottom: '16px',
    borderBottom: '2px solid #e8f5e9',
    paddingBottom: '8px',
  },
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
  table: { width: '100%', borderCollapse: 'collapse' },
  th: {
    textAlign: 'left',
    padding: '10px 12px',
    background: '#e8f5e9',
    color: '#1b5e20',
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
  // Face cam styles
  camContainer: { textAlign: 'center' },
  video: {
    width: '100%',
    maxWidth: '500px',
    borderRadius: '12px',
    border: '3px solid #2e7d32',
    marginBottom: '16px',
  },
  camBtn: (color) => ({
    padding: '12px 28px',
    borderRadius: '10px',
    border: 'none',
    background: color,
    color: '#fff',
    fontWeight: '700',
    cursor: 'pointer',
    fontSize: '14px',
    margin: '0 8px',
  }),
  resultBox: {
    marginTop: '16px',
    padding: '16px',
    background: '#e8f5e9',
    borderRadius: '10px',
    textAlign: 'left',
  },
  alertCard: {
    background: '#fff3e0',
    border: '1px solid #ff9800',
    borderRadius: '10px',
    padding: '12px 16px',
    marginBottom: '10px',
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  alertName: { fontWeight: '700', color: '#e65100', fontSize: '14px' },
  alertInfo: { fontSize: '12px', color: '#888', marginTop: '2px' },
};

export default function TeacherDashboard() {
  const navigate   = useNavigate();
  const user       = JSON.parse(localStorage.getItem('user') || '{}');
  const videoRef   = useRef(null);
  const streamRef  = useRef(null);

  const [activeTab,    setActiveTab]    = useState('attendance');
  const [todayList,    setTodayList]    = useState([]);
  const [students,     setStudents]     = useState([]);
  const [lowAttend,    setLowAttend]    = useState([]);
  const [alerts,       setAlerts]       = useState([]);
  const [camActive,    setCamActive]    = useState(false);
  const [recognizing,  setRecognizing]  = useState(false);
  const [results,      setResults]      = useState([]);
  const [classes,      setClasses]      = useState([]);
  const [selectedClass, setSelectedClass] = useState('');

  useEffect(() => {
    if (!user || user.role !== 'teacher') { navigate('/login'); return; }
    fetchAll();
    // Auto refresh alerts every 30 seconds
    const interval = setInterval(fetchAlerts, 30000);
    return () => clearInterval(interval);
  }, []);

  const fetchAll = async () => {
    try {
      const [todayRes, studRes, lowRes, alertRes, classRes] = await Promise.all([
        axios.get(`${API}/attendance/today`,      { withCredentials: true }),
        axios.get(`${API}/students`,              { withCredentials: true }),
        axios.get(`${API}/attendance/low`,        { withCredentials: true }),
        axios.get(`${API}/alerts/roaming`,        { withCredentials: true }),
        axios.get(`${API}/classes`,               { withCredentials: true }),
      ]);
      setTodayList(todayRes.data);
      setStudents(studRes.data);
      setLowAttend(lowRes.data);
      setAlerts(alertRes.data);
      setClasses(classRes.data);
    } catch (err) { console.error(err); }
  };

  const fetchAlerts = async () => {
    try {
      const res = await axios.get(`${API}/alerts/roaming`, { withCredentials: true });
      setAlerts(res.data);
    } catch (err) { console.error(err); }
  };

  // ── Face Cam ──────────────────────────────────────────────
  const startCamera = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: true });
      videoRef.current.srcObject = stream;
      streamRef.current = stream;
      setCamActive(true);
    } catch (err) {
      alert('Cannot access camera: ' + err.message);
    }
  };

  const stopCamera = () => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach(t => t.stop());
      setCamActive(false);
      setResults([]);
    }
  };

  const captureAndRecognize = async () => {
    if (!videoRef.current) return;
    setRecognizing(true);

    const canvas  = document.createElement('canvas');
    canvas.width  = videoRef.current.videoWidth;
    canvas.height = videoRef.current.videoHeight;
    canvas.getContext('2d').drawImage(videoRef.current, 0, 0);
    const imageData = canvas.toDataURL('image/jpeg');

    try {
      const res = await axios.post(`${API}/attendance/recognize`, {
        image: imageData,
        class_id: selectedClass || null,
      }, { withCredentials: true });
      setResults(res.data.results || []);
      fetchAll();
    } catch (err) {
      alert('Recognition failed: ' + err.message);
    }
    setRecognizing(false);
  };

  const tabs = [
    { key: 'attendance', label: '📋 Today\'s Attendance' },
    { key: 'facecam',    label: '📷 Mark Attendance' },
    { key: 'students',   label: '👥 Students' },
    { key: 'low',        label: '⚠️ Low Attendance' },
    { key: 'alerts',     label: `🚨 Roaming Alerts ${alerts.length > 0 ? `(${alerts.length})` : ''}` },
  ];

  return (
    <div style={styles.container}>
      <div style={styles.navbar}>
        <div style={styles.navTitle}>👨‍🏫 Teacher Dashboard</div>
        <div style={styles.navUser}>👤 {user.name}</div>
        <button style={styles.logoutBtn} onClick={() => { localStorage.removeItem('user'); navigate('/login'); }}>
          Logout
        </button>
      </div>

      <div style={styles.content}>
        {/* Stats */}
        <div style={styles.statsGrid}>
          <div style={styles.statCard('#2e7d32')}>
            <div style={styles.statValue('#2e7d32')}>{todayList.length}</div>
            <div style={styles.statLabel}>Present Today</div>
          </div>
          <div style={styles.statCard('#1565c0')}>
            <div style={styles.statValue('#1565c0')}>{students.length}</div>
            <div style={styles.statLabel}>Total Students</div>
          </div>
          <div style={styles.statCard('#f57f17')}>
            <div style={styles.statValue('#f57f17')}>{lowAttend.length}</div>
            <div style={styles.statLabel}>Low Attendance</div>
          </div>
          <div style={styles.statCard('#c62828')}>
            <div style={styles.statValue('#c62828')}>{alerts.length}</div>
            <div style={styles.statLabel}>Roaming Alerts</div>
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

        {/* Today's Attendance */}
        {activeTab === 'attendance' && (
          <div style={styles.card}>
            <div style={styles.cardTitle}>📋 Today's Attendance — {new Date().toLocaleDateString()}</div>
            {todayList.length === 0 ? (
              <div style={{ color: '#aaa', textAlign: 'center', padding: '20px' }}>No attendance marked yet today.</div>
            ) : (
              <table style={styles.table}>
                <thead>
                  <tr>
                    <th style={styles.th}>Name</th>
                    <th style={styles.th}>Enrollment No</th>
                    <th style={styles.th}>Semester</th>
                    <th style={styles.th}>Time In</th>
                    <th style={styles.th}>Status</th>
                  </tr>
                </thead>
                <tbody>
                  {todayList.map((s, i) => (
                    <tr key={i}>
                      <td style={styles.td}>{s.full_name}</td>
                      <td style={styles.td}>{s.enrollment_no}</td>
                      <td style={styles.td}>{s.semester}</td>
                      <td style={styles.td}>{s.time_in}</td>
                      <td style={styles.td}>
                        <span style={styles.badge('#4caf50')}>{s.status}</span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        )}

        {/* Face Cam Attendance */}
        {activeTab === 'facecam' && (
          <div style={styles.card}>
            <div style={styles.cardTitle}>📷 Mark Attendance via Face Recognition</div>
            <div style={styles.camContainer}>
              {/* Class selector */}
              <select
                value={selectedClass}
                onChange={e => setSelectedClass(e.target.value)}
                style={{ padding: '10px', borderRadius: '8px', border: '1px solid #ccc', marginBottom: '16px', fontSize: '14px' }}
              >
                <option value="">-- Select Class (Optional) --</option>
                {classes.map(c => (
                  <option key={c.id} value={c.id}>{c.subject} — Sem {c.semester}</option>
                ))}
              </select>

              <br />
              <video ref={videoRef} autoPlay playsInline style={styles.video} />
              <br />

              {!camActive ? (
                <button style={styles.camBtn('#2e7d32')} onClick={startCamera}>▶ Start Camera</button>
              ) : (
                <>
                  <button style={styles.camBtn('#1565c0')} onClick={captureAndRecognize} disabled={recognizing}>
                    {recognizing ? 'Recognizing...' : '📸 Capture & Mark'}
                  </button>
                  <button style={styles.camBtn('#c62828')} onClick={stopCamera}>⏹ Stop Camera</button>
                </>
              )}

              {/* Results */}
              {results.length > 0 && (
                <div style={styles.resultBox}>
                  <strong>Recognition Results:</strong>
                  {results.map((r, i) => (
                    <div key={i} style={{ marginTop: '8px', padding: '8px', background: '#fff', borderRadius: '8px' }}>
                      <span style={{ fontWeight: '700', color: r.name === 'Unknown' ? '#f44336' : '#2e7d32' }}>
                        {r.name}
                      </span>
                      {r.enrollment && <span style={{ color: '#888', marginLeft: '8px' }}>({r.enrollment})</span>}
                      <span style={{ marginLeft: '8px', fontSize: '12px', color: '#aaa' }}>
                        Confidence: {r.confidence}
                      </span>
                      {r.marked && <span style={{ marginLeft: '8px', color: '#4caf50', fontWeight: '700' }}>✅ Marked</span>}
                      {!r.marked && r.name !== 'Unknown' && <span style={{ marginLeft: '8px', color: '#ff9800' }}>⚠️ Already marked</span>}
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}

        {/* Students List */}
        {activeTab === 'students' && (
          <div style={styles.card}>
            <div style={styles.cardTitle}>👥 All Students</div>
            <table style={styles.table}>
              <thead>
                <tr>
                  <th style={styles.th}>Name</th>
                  <th style={styles.th}>Enrollment No</th>
                  <th style={styles.th}>Semester</th>
                  <th style={styles.th}>Mobile</th>
                  <th style={styles.th}>Gender</th>
                </tr>
              </thead>
              <tbody>
                {students.map((s, i) => (
                  <tr key={i}>
                    <td style={styles.td}>{s.full_name}</td>
                    <td style={styles.td}>{s.enrollment_no}</td>
                    <td style={styles.td}>{s.semester}</td>
                    <td style={styles.td}>{s.mobile_no}</td>
                    <td style={styles.td}>{s.gender}</td>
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

        {/* Roaming Alerts */}
        {activeTab === 'alerts' && (
          <div style={styles.card}>
            <div style={styles.cardTitle}>🚨 Roaming Alerts — Students Outside During Lecture</div>
            {alerts.length === 0 ? (
              <div style={{ color: '#4caf50', textAlign: 'center', padding: '20px' }}>
                ✅ No roaming alerts!
              </div>
            ) : (
              alerts.map((a, i) => (
                <div key={i} style={styles.alertCard}>
                  <div>
                    <div style={styles.alertName}>🚨 {a.full_name}</div>
                    <div style={styles.alertInfo}>
                      Enrollment: {a.enrollment_no} | Semester: {a.semester}
                    </div>
                    <div style={styles.alertInfo}>
                      📍 Location: {a.location} | 🕐 {new Date(a.detected_at).toLocaleString()}
                    </div>
                  </div>
                  <span style={styles.badge('#ff9800')}>Roaming</span>
                </div>
              ))
            )}
          </div>
        )}
      </div>
    </div>
  );
}