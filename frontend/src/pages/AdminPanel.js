import React, { useState, useEffect, useRef } from 'react';
import axios from 'axios';
import { useNavigate } from 'react-router-dom';

const API = 'http://localhost:5000/api';
const TOTAL_PHOTOS = 30;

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
  // Registration styles
  regGrid: { display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '24px' },
  formGroupReg: { marginBottom: '14px' },
  video: { width: '100%', borderRadius: '10px', border: '3px solid #c62828', marginBottom: '12px', background: '#000' },
  progressBar: { background: '#e0e0e0', borderRadius: '10px', height: '12px', width: '100%', marginBottom: '12px' },
  progressFill: (pct) => ({ background: pct === 100 ? '#4caf50' : '#c62828', width: `${pct}%`, height: '100%', borderRadius: '10px', transition: 'width 0.3s' }),
  btnRow: { display: 'flex', gap: '10px', flexWrap: 'wrap', marginBottom: '12px' },
  camBtn: (color, disabled) => ({ padding: '10px 20px', borderRadius: '8px', border: 'none', background: disabled ? '#ccc' : color, color: '#fff', fontWeight: '700', cursor: disabled ? 'not-allowed' : 'pointer', fontSize: '13px', flex: 1 }),
  statusBox: (type) => ({ padding: '10px 14px', borderRadius: '8px', fontSize: '13px', marginBottom: '12px', background: type === 'success' ? '#e8f5e9' : type === 'error' ? '#ffebee' : '#e3f2fd', color: type === 'success' ? '#2e7d32' : type === 'error' ? '#c62828' : '#1565c0' }),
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
  const [cForm, setCForm] = useState({ subject: '', semester: '', teacher_id: '' });

  // Registration state
  const regVideoRef  = useRef(null);
  const regStreamRef = useRef(null);
  const intervalRef  = useRef(null);
  const [regForm,     setRegForm]     = useState({ full_name: '', enrollment_no: '', semester: '', birth_date: '', gender: '', mobile_no: '' });
  const [regCamActive,setRegCamActive]= useState(false);
  const [capturing,   setCapturing]   = useState(false);
  const [photoCount,  setPhotoCount]  = useState(0);
  const [regStatus,   setRegStatus]   = useState({ type: 'info', text: 'Fill in student details and start the webcam.' });
  const [registered,  setRegistered]  = useState(false);
  const [training,    setTraining]    = useState(false);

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

  // ── Registration functions ─────────────────────────────
  const startRegCamera = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: true });
      regVideoRef.current.srcObject = stream;
      regStreamRef.current = stream;
      setRegCamActive(true);
      setRegStatus({ type: 'info', text: 'Camera started! Click Auto or Manual Capture.' });
    } catch (err) { setRegStatus({ type: 'error', text: 'Cannot access camera: ' + err.message }); }
  };

  const stopRegCamera = () => {
    if (regStreamRef.current) { regStreamRef.current.getTracks().forEach(t => t.stop()); regStreamRef.current = null; }
    if (intervalRef.current) { clearInterval(intervalRef.current); intervalRef.current = null; }
    setRegCamActive(false); setCapturing(false);
  };

  const capturePhoto = async (num) => {
    if (!regVideoRef.current) return false;
    const canvas = document.createElement('canvas');
    canvas.width  = regVideoRef.current.videoWidth;
    canvas.height = regVideoRef.current.videoHeight;
    canvas.getContext('2d').drawImage(regVideoRef.current, 0, 0);
    const imageData = canvas.toDataURL('image/jpeg');
    const faceName  = regForm.full_name.trim().split(' ')[0].toLowerCase();
    try {
      const res = await axios.post(`${API}/register/save-photo`, { image: imageData, face_folder: faceName, photo_num: num });
      return res.data.success;
    } catch { return false; }
  };

  const startAutoCapture = () => {
    if (!regCamActive) { setRegStatus({ type: 'error', text: 'Start camera first!' }); return; }
    if (photoCount >= TOTAL_PHOTOS) return;
    setCapturing(true);
    setRegStatus({ type: 'info', text: 'Auto capturing...' });
    let count = photoCount;
    intervalRef.current = setInterval(async () => {
      if (count >= TOTAL_PHOTOS) {
        clearInterval(intervalRef.current); setCapturing(false);
        setRegStatus({ type: 'success', text: `✅ ${TOTAL_PHOTOS} photos captured! Click Register Student.` }); return;
      }
      const ok = await capturePhoto(count + 1);
      if (ok) { count += 1; setPhotoCount(count); setRegStatus({ type: 'info', text: `Capturing... ${count}/${TOTAL_PHOTOS}` }); }
    }, 500);
  };

  const stopAutoCapture = () => { if (intervalRef.current) clearInterval(intervalRef.current); setCapturing(false); setRegStatus({ type: 'info', text: `Paused at ${photoCount} photos.` }); };

  const manualCapture = async () => {
    if (!regCamActive) { setRegStatus({ type: 'error', text: 'Start camera first!' }); return; }
    const ok = await capturePhoto(photoCount + 1);
    if (ok) { setPhotoCount(p => p + 1); setRegStatus({ type: 'info', text: `📸 Photo ${photoCount + 1}/${TOTAL_PHOTOS} captured!` }); }
    else setRegStatus({ type: 'error', text: 'No face detected! Try again.' });
  };

  const handleRegister = async () => {
    if (!regForm.full_name || !regForm.enrollment_no || !regForm.semester || !regForm.birth_date || !regForm.gender || !regForm.mobile_no) {
      setRegStatus({ type: 'error', text: 'Please fill all student details.' }); return;
    }
    if (photoCount < 10) { setRegStatus({ type: 'error', text: `Need at least 10 photos. Have ${photoCount}.` }); return; }
    const faceName = regForm.full_name.trim().split(' ')[0].toLowerCase();
    try {
      const res = await axios.post(`${API}/students`, { ...regForm, face_folder: faceName });
      if (!res.data.success) { setRegStatus({ type: 'error', text: res.data.message || 'Failed.' }); return; }
      setRegistered(true); setTraining(true);
      setRegStatus({ type: 'info', text: '🔄 Training face model... please wait.' });
      stopRegCamera();
      const trainRes = await axios.post(`${API}/register/train`);
      if (trainRes.data.success) {
        setRegStatus({ type: 'success', text: '✅ Student registered successfully!' });
        setRegForm({ full_name: '', enrollment_no: '', semester: '', birth_date: '', gender: '', mobile_no: '' });
        setPhotoCount(0); setRegistered(false); fetchAll();
      } else { setRegStatus({ type: 'error', text: 'Training failed.' }); }
    } catch (err) { setRegStatus({ type: 'error', text: 'Registration failed: ' + err.message }); }
    setTraining(false);
  };

  const tabs = [
    { key: 'dashboard',  label: '📊 Dashboard' },
    { key: 'students',   label: '🎓 Students' },
    { key: 'teachers',   label: '👨‍🏫 Teachers' },
    { key: 'addteacher', label: '➕ Add Teacher' },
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

        {/* Register Student — Embedded */}
        {activeTab === 'register' && (
          <div style={styles.card}>
            <div style={styles.cardTitle}>🎓 Register New Student</div>
            <div style={styles.regGrid}>
              {/* Left — Form */}
              <div>
                {[
                  ['full_name',     'Full Name *',     'text'],
                  ['enrollment_no', 'Enrollment No *', 'text'],
                  ['birth_date',    'Birth Date *',    'date'],
                  ['mobile_no',     'Mobile No *',     'text'],
                ].map(([key, label, type]) => (
                  <div key={key} style={styles.formGroupReg}>
                    <label style={styles.label}>{label}</label>
                    <input style={styles.input} type={type} value={regForm[key]}
                      onChange={e => setRegForm({ ...regForm, [key]: e.target.value })}
                      placeholder={label} disabled={registered} />
                  </div>
                ))}
                <div style={styles.formGroupReg}>
                  <label style={styles.label}>Semester *</label>
                  <select style={styles.select} value={regForm.semester}
                    onChange={e => setRegForm({ ...regForm, semester: e.target.value })} disabled={registered}>
                    <option value="">Select Semester</option>
                    {[1,2,3,4,5,6,7,8].map(s => <option key={s} value={s}>Semester {s}</option>)}
                  </select>
                </div>
                <div style={styles.formGroupReg}>
                  <label style={styles.label}>Gender *</label>
                  <select style={styles.select} value={regForm.gender}
                    onChange={e => setRegForm({ ...regForm, gender: e.target.value })} disabled={registered}>
                    <option value="">Select Gender</option>
                    <option value="Male">Male</option>
                    <option value="Female">Female</option>
                    <option value="Other">Other</option>
                  </select>
                </div>
                <button style={styles.submitBtn} onClick={handleRegister} disabled={training}>
                  {training ? '🔄 Training Model...' : '✅ Register Student'}
                </button>
              </div>
              {/* Right — Camera */}
              <div>
                <div style={styles.statusBox(regStatus.type)}>{regStatus.text}</div>
                <video ref={regVideoRef} autoPlay playsInline style={styles.video} />
                <div style={{ textAlign: 'center', fontSize: '14px', fontWeight: '700', color: '#555', marginBottom: '8px' }}>
                  Photos: {photoCount} / {TOTAL_PHOTOS}
                </div>
                <div style={styles.progressBar}><div style={styles.progressFill(Math.round((photoCount / TOTAL_PHOTOS) * 100))} /></div>
                <div style={styles.btnRow}>
                  {!regCamActive
                    ? <button style={styles.camBtn('#1565c0', false)} onClick={startRegCamera}>▶ Start Camera</button>
                    : <button style={styles.camBtn('#555', false)} onClick={stopRegCamera}>⏹ Stop Camera</button>}
                </div>
                <div style={styles.btnRow}>
                  {!capturing
                    ? <button style={styles.camBtn('#c62828', !regCamActive || photoCount >= TOTAL_PHOTOS)} onClick={startAutoCapture} disabled={!regCamActive || photoCount >= TOTAL_PHOTOS}>🤖 Auto Capture</button>
                    : <button style={styles.camBtn('#f57f17', false)} onClick={stopAutoCapture}>⏸ Pause</button>}
                  <button style={styles.camBtn('#2e7d32', !regCamActive || capturing || photoCount >= TOTAL_PHOTOS)} onClick={manualCapture} disabled={!regCamActive || capturing || photoCount >= TOTAL_PHOTOS}>📸 Manual</button>
                </div>
                {photoCount > 0 && <div style={{ fontSize: '12px', color: '#888', textAlign: 'center' }}>💡 Move head slightly for better accuracy</div>}
              </div>
            </div>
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