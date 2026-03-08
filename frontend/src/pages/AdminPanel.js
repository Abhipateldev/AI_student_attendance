import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { useNavigate } from 'react-router-dom';

const API = 'http://localhost:5000/api';

const styles = {
  container: { minHeight: '100vh', background: '#f0f2f5' },
  navbar: {
    background: 'linear-gradient(135deg, #b71c1c, #c62828)',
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
    background: active ? '#c62828' : '#fff',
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
    color: '#b71c1c',
    marginBottom: '16px',
    borderBottom: '2px solid #ffebee',
    paddingBottom: '8px',
  },
  table: { width: '100%', borderCollapse: 'collapse' },
  th: {
    textAlign: 'left',
    padding: '10px 12px',
    background: '#ffebee',
    color: '#b71c1c',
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
  deleteBtn: {
    background: '#f44336',
    color: '#fff',
    border: 'none',
    padding: '5px 12px',
    borderRadius: '6px',
    cursor: 'pointer',
    fontSize: '12px',
  },
  form: {
    display: 'grid',
    gridTemplateColumns: '1fr 1fr',
    gap: '16px',
    marginBottom: '16px',
  },
  formGroup: { display: 'flex', flexDirection: 'column', gap: '6px' },
  label: { fontSize: '13px', fontWeight: '600', color: '#555' },
  input: {
    padding: '10px 14px',
    borderRadius: '8px',
    border: '2px solid #e0e0e0',
    fontSize: '14px',
    outline: 'none',
  },
  select: {
    padding: '10px 14px',
    borderRadius: '8px',
    border: '2px solid #e0e0e0',
    fontSize: '14px',
    outline: 'none',
  },
  submitBtn: {
    background: '#c62828',
    color: '#fff',
    border: 'none',
    padding: '12px 28px',
    borderRadius: '10px',
    fontSize: '14px',
    fontWeight: '700',
    cursor: 'pointer',
    marginTop: '8px',
  },
  registerBtn: {
    background: 'linear-gradient(135deg, #b71c1c, #c62828)',
    color: '#fff',
    border: 'none',
    padding: '14px 28px',
    borderRadius: '10px',
    fontSize: '15px',
    fontWeight: '700',
    cursor: 'pointer',
    marginTop: '8px',
    width: '100%',
  },
  success: {
    background: '#e8f5e9',
    color: '#2e7d32',
    padding: '10px 16px',
    borderRadius: '8px',
    fontSize: '13px',
    marginBottom: '16px',
  },
  error: {
    background: '#ffebee',
    color: '#c62828',
    padding: '10px 16px',
    borderRadius: '8px',
    fontSize: '13px',
    marginBottom: '16px',
  },
};

export default function AdminPanel() {
  const navigate = useNavigate();
  const user     = JSON.parse(localStorage.getItem('user') || '{}');

  const [activeTab, setActiveTab] = useState('dashboard');
  const [stats,     setStats]     = useState({});
  const [students,  setStudents]  = useState([]);
  const [teachers,  setTeachers]  = useState([]);
  const [alerts,    setAlerts]    = useState([]);
  const [msg,       setMsg]       = useState({ type: '', text: '' });

  const [tForm, setTForm] = useState({ full_name: '', email: '', mobile_no: '', subject: '', password: '' });
  const [hForm, setHForm] = useState({ full_name: '', email: '', department: '', password: '' });
  const [cForm, setCForm] = useState({ subject: '', semester: '', teacher_id: '' });

  useEffect(() => {
    fetchAll();
  }, []);

  const fetchAll = async () => {
    try {
      const [statsRes, studRes, teachRes, alertRes] = await Promise.all([
        axios.get(`${API}/stats`,          { withCredentials: true }),
        axios.get(`${API}/students`,       { withCredentials: true }),
        axios.get(`${API}/teachers`,       { withCredentials: true }),
        axios.get(`${API}/alerts/roaming`, { withCredentials: true }),
      ]);
      setStats(statsRes.data);
      setStudents(studRes.data);
      setTeachers(teachRes.data);
      setAlerts(alertRes.data);
    } catch (err) { console.error(err); }
  };

  const showMsg = (type, text) => {
    setMsg({ type, text });
    setTimeout(() => setMsg({ type: '', text: '' }), 3000);
  };

  const handleDeleteStudent = async (id, name) => {
    if (!window.confirm(`Delete student "${name}"?`)) return;
    try {
      await axios.delete(`${API}/students/${id}`, { withCredentials: true });
      showMsg('success', `Student "${name}" deleted.`);
      fetchAll();
    } catch (err) { showMsg('error', 'Failed to delete student.'); }
  };

  const handleDeleteTeacher = async (id, name) => {
    if (!window.confirm(`Delete teacher "${name}"?`)) return;
    try {
      await axios.delete(`${API}/teachers/${id}`, { withCredentials: true });
      showMsg('success', `Teacher "${name}" deleted.`);
      fetchAll();
    } catch (err) { showMsg('error', 'Failed to delete teacher.'); }
  };

  const handleAddTeacher = async () => {
    if (!tForm.full_name || !tForm.email || !tForm.password) {
      showMsg('error', 'Please fill all required fields.'); return;
    }
    try {
      const res = await axios.post(`${API}/teachers`, tForm, { withCredentials: true });
      if (res.data.success) {
        showMsg('success', 'Teacher added successfully!');
        setTForm({ full_name: '', email: '', mobile_no: '', subject: '', password: '' });
        fetchAll();
      }
    } catch (err) { showMsg('error', 'Failed to add teacher.'); }
  };

  const handleAddHOD = async () => {
    if (!hForm.full_name || !hForm.email || !hForm.password) {
      showMsg('error', 'Please fill all required fields.'); return;
    }
    try {
      const res = await axios.post(`${API}/hods`, hForm, { withCredentials: true });
      if (res.data.success) {
        showMsg('success', 'HOD added successfully!');
        setHForm({ full_name: '', email: '', department: '', password: '' });
      }
    } catch (err) { showMsg('error', 'Failed to add HOD.'); }
  };

  const handleAddClass = async () => {
    if (!cForm.subject || !cForm.semester) {
      showMsg('error', 'Please fill subject and semester.'); return;
    }
    try {
      const res = await axios.post(`${API}/classes`, cForm, { withCredentials: true });
      if (res.data.success) {
        showMsg('success', 'Class added successfully!');
        setCForm({ subject: '', semester: '', teacher_id: '' });
      }
    } catch (err) { showMsg('error', 'Failed to add class.'); }
  };

  const tabs = [
    { key: 'dashboard',  label: '📊 Dashboard' },
    { key: 'students',   label: '🎓 Students' },
    { key: 'teachers',   label: '👨‍🏫 Teachers' },
    { key: 'addteacher', label: '➕ Add Teacher' },
    { key: 'addhod',     label: '➕ Add HOD' },
    { key: 'addclass',   label: '➕ Add Class' },
    { key: 'alerts',     label: `🚨 Alerts (${alerts.length})` },
    { key: 'register',   label: '📷 Register Student' },
  ];

  return (
    <div style={styles.container}>
      <div style={styles.navbar}>
        <div style={styles.navTitle}>⚙️ Admin Panel</div>
        <div style={styles.navUser}>👤 {user.name}</div>
        <button style={styles.logoutBtn} onClick={() => { localStorage.removeItem('user'); navigate('/login'); }}>
          Logout
        </button>
      </div>

      <div style={styles.content}>
        {/* Stats */}
        <div style={styles.statsGrid}>
          <div style={styles.statCard('#b71c1c')}>
            <div style={styles.statValue('#b71c1c')}>{stats.total_students || 0}</div>
            <div style={styles.statLabel}>Total Students</div>
          </div>
          <div style={styles.statCard('#1565c0')}>
            <div style={styles.statValue('#1565c0')}>{stats.total_teachers || 0}</div>
            <div style={styles.statLabel}>Total Teachers</div>
          </div>
          <div style={styles.statCard('#2e7d32')}>
            <div style={styles.statValue('#2e7d32')}>{stats.today_present || 0}</div>
            <div style={styles.statLabel}>Present Today</div>
          </div>
          <div style={styles.statCard('#f57f17')}>
            <div style={styles.statValue('#f57f17')}>{stats.today_alerts || 0}</div>
            <div style={styles.statLabel}>Today's Alerts</div>
          </div>
        </div>

        {/* Tabs */}
        <div style={styles.tabBar}>
          {tabs.map(t => (
            <button key={t.key} style={styles.tab(activeTab === t.key)}
              onClick={() => { setActiveTab(t.key); setMsg({ type: '', text: '' }); }}>
              {t.label}
            </button>
          ))}
        </div>

        {msg.text && <div style={msg.type === 'success' ? styles.success : styles.error}>{msg.text}</div>}

        {/* Register Student */}
        {activeTab === 'register' && (
          <div style={styles.card}>
            <div style={styles.cardTitle}>📷 Register New Student</div>
            <p style={{ color: '#555', fontSize: '14px', marginBottom: '16px' }}>
              Register a new student with their personal details and face capture.
              This will open in a new tab.
            </p>
            <button style={styles.registerBtn} onClick={() => window.open('/register', '_blank')}>
              📷 Go to Student Registration →
            </button>
          </div>
        )}

        {/* Dashboard */}
        {activeTab === 'dashboard' && (
          <div style={styles.card}>
            <div style={styles.cardTitle}>📊 System Overview</div>
            <table style={styles.table}>
              <tbody>
                {[
                  ['Total Students', stats.total_students || 0],
                  ['Total Teachers', stats.total_teachers || 0],
                  ['Present Today',  stats.today_present  || 0],
                  ["Today's Alerts", stats.today_alerts   || 0],
                ].map(([label, value]) => (
                  <tr key={label}>
                    <td style={{ ...styles.td, fontWeight: '600', color: '#b71c1c', width: '200px' }}>{label}</td>
                    <td style={styles.td}>{value}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {/* Students */}
        {activeTab === 'students' && (
          <div style={styles.card}>
            <div style={styles.cardTitle}>🎓 All Students</div>
            <table style={styles.table}>
              <thead>
                <tr>
                  <th style={styles.th}>Name</th>
                  <th style={styles.th}>Enrollment No</th>
                  <th style={styles.th}>Semester</th>
                  <th style={styles.th}>Gender</th>
                  <th style={styles.th}>Mobile</th>
                  <th style={styles.th}>Action</th>
                </tr>
              </thead>
              <tbody>
                {students.map((s, i) => (
                  <tr key={i}>
                    <td style={styles.td}>{s.full_name}</td>
                    <td style={styles.td}>{s.enrollment_no}</td>
                    <td style={styles.td}>{s.semester}</td>
                    <td style={styles.td}>{s.gender}</td>
                    <td style={styles.td}>{s.mobile_no}</td>
                    <td style={styles.td}>
                      <button style={styles.deleteBtn} onClick={() => handleDeleteStudent(s.id, s.full_name)}>
                        🗑 Delete
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {/* Teachers */}
        {activeTab === 'teachers' && (
          <div style={styles.card}>
            <div style={styles.cardTitle}>👨‍🏫 All Teachers</div>
            <table style={styles.table}>
              <thead>
                <tr>
                  <th style={styles.th}>Name</th>
                  <th style={styles.th}>Email</th>
                  <th style={styles.th}>Subject</th>
                  <th style={styles.th}>Mobile</th>
                  <th style={styles.th}>Action</th>
                </tr>
              </thead>
              <tbody>
                {teachers.map((t, i) => (
                  <tr key={i}>
                    <td style={styles.td}>{t.full_name}</td>
                    <td style={styles.td}>{t.email}</td>
                    <td style={styles.td}>{t.subject}</td>
                    <td style={styles.td}>{t.mobile_no}</td>
                    <td style={styles.td}>
                      <button style={styles.deleteBtn} onClick={() => handleDeleteTeacher(t.id, t.full_name)}>
                        🗑 Delete
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {/* Add Teacher */}
        {activeTab === 'addteacher' && (
          <div style={styles.card}>
            <div style={styles.cardTitle}>➕ Add New Teacher</div>
            <div style={styles.form}>
              {[
                ['full_name', 'Full Name *',  'text',     tForm, setTForm],
                ['email',     'Email *',      'email',    tForm, setTForm],
                ['mobile_no', 'Mobile No',    'text',     tForm, setTForm],
                ['subject',   'Subject',      'text',     tForm, setTForm],
                ['password',  'Password *',   'password', tForm, setTForm],
              ].map(([key, label, type, form, setForm]) => (
                <div key={key} style={styles.formGroup}>
                  <label style={styles.label}>{label}</label>
                  <input
                    style={styles.input}
                    type={type}
                    value={form[key]}
                    onChange={e => setForm({ ...form, [key]: e.target.value })}
                    placeholder={label}
                  />
                </div>
              ))}
            </div>
            <button style={styles.submitBtn} onClick={handleAddTeacher}>Add Teacher</button>
          </div>
        )}

        {/* Add HOD */}
        {activeTab === 'addhod' && (
          <div style={styles.card}>
            <div style={styles.cardTitle}>➕ Add New HOD</div>
            <div style={styles.form}>
              {[
                ['full_name',  'Full Name *',  'text'],
                ['email',      'Email *',      'email'],
                ['department', 'Department',   'text'],
                ['password',   'Password *',   'password'],
              ].map(([key, label, type]) => (
                <div key={key} style={styles.formGroup}>
                  <label style={styles.label}>{label}</label>
                  <input
                    style={styles.input}
                    type={type}
                    value={hForm[key]}
                    onChange={e => setHForm({ ...hForm, [key]: e.target.value })}
                    placeholder={label}
                  />
                </div>
              ))}
            </div>
            <button style={styles.submitBtn} onClick={handleAddHOD}>Add HOD</button>
          </div>
        )}

        {/* Add Class */}
        {activeTab === 'addclass' && (
          <div style={styles.card}>
            <div style={styles.cardTitle}>➕ Add New Class</div>
            <div style={styles.form}>
              <div style={styles.formGroup}>
                <label style={styles.label}>Subject *</label>
                <input style={styles.input} value={cForm.subject}
                  onChange={e => setCForm({ ...cForm, subject: e.target.value })}
                  placeholder="e.g. Data Structures" />
              </div>
              <div style={styles.formGroup}>
                <label style={styles.label}>Semester *</label>
                <select style={styles.select} value={cForm.semester}
                  onChange={e => setCForm({ ...cForm, semester: e.target.value })}>
                  <option value="">Select Semester</option>
                  {[1,2,3,4,5,6,7,8].map(s => <option key={s} value={s}>Semester {s}</option>)}
                </select>
              </div>
              <div style={styles.formGroup}>
                <label style={styles.label}>Assign Teacher</label>
                <select style={styles.select} value={cForm.teacher_id}
                  onChange={e => setCForm({ ...cForm, teacher_id: e.target.value })}>
                  <option value="">-- Select Teacher --</option>
                  {teachers.map(t => <option key={t.id} value={t.id}>{t.full_name} ({t.subject})</option>)}
                </select>
              </div>
            </div>
            <button style={styles.submitBtn} onClick={handleAddClass}>Add Class</button>
          </div>
        )}

        {/* Alerts */}
        {activeTab === 'alerts' && (
          <div style={styles.card}>
            <div style={styles.cardTitle}>🚨 All Roaming Alerts</div>
            {alerts.length === 0 ? (
              <div style={{ color: '#4caf50', textAlign: 'center', padding: '20px' }}>✅ No roaming alerts!</div>
            ) : (
              <table style={styles.table}>
                <thead>
                  <tr>
                    <th style={styles.th}>Student</th>
                    <th style={styles.th}>Enrollment No</th>
                    <th style={styles.th}>Semester</th>
                    <th style={styles.th}>Location</th>
                    <th style={styles.th}>Detected At</th>
                  </tr>
                </thead>
                <tbody>
                  {alerts.map((a, i) => (
                    <tr key={i}>
                      <td style={styles.td}>{a.full_name}</td>
                      <td style={styles.td}>{a.enrollment_no}</td>
                      <td style={styles.td}>{a.semester}</td>
                      <td style={styles.td}>📍 {a.location}</td>
                      <td style={styles.td}>{new Date(a.detected_at).toLocaleString()}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        )}
      </div>
    </div>
  );
}