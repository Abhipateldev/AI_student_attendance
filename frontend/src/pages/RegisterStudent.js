import React, { useState, useRef, useEffect } from 'react';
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
  backBtn: {
    background: 'rgba(255,255,255,0.2)',
    border: 'none',
    color: '#fff',
    padding: '8px 16px',
    borderRadius: '8px',
    cursor: 'pointer',
  },
  content: {
    padding: '32px',
    display: 'grid',
    gridTemplateColumns: '1fr 1fr',
    gap: '24px',
    maxWidth: '1100px',
    margin: '0 auto',
  },
  card: {
    background: '#fff',
    borderRadius: '12px',
    padding: '24px',
    boxShadow: '0 2px 10px rgba(0,0,0,0.08)',
  },
  cardTitle: {
    fontSize: '16px',
    fontWeight: '700',
    color: '#b71c1c',
    marginBottom: '20px',
    borderBottom: '2px solid #ffebee',
    paddingBottom: '8px',
  },
  formGroup: { marginBottom: '16px' },
  label: { fontSize: '13px', fontWeight: '600', color: '#555', display: 'block', marginBottom: '6px' },
  input: {
    width: '100%',
    padding: '10px 14px',
    borderRadius: '8px',
    border: '2px solid #e0e0e0',
    fontSize: '14px',
    outline: 'none',
    boxSizing: 'border-box',
  },
  select: {
    width: '100%',
    padding: '10px 14px',
    borderRadius: '8px',
    border: '2px solid #e0e0e0',
    fontSize: '14px',
    outline: 'none',
    boxSizing: 'border-box',
  },
  video: {
    width: '100%',
    borderRadius: '10px',
    border: '3px solid #c62828',
    marginBottom: '12px',
    background: '#000',
  },
  progressBar: {
    background: '#e0e0e0',
    borderRadius: '10px',
    height: '12px',
    width: '100%',
    marginBottom: '12px',
  },
  progressFill: (pct) => ({
    background: pct === 100 ? '#4caf50' : '#c62828',
    width: `${pct}%`,
    height: '100%',
    borderRadius: '10px',
    transition: 'width 0.3s',
  }),
  btnRow: { display: 'flex', gap: '10px', flexWrap: 'wrap', marginBottom: '12px' },
  btn: (color, disabled) => ({
    padding: '10px 20px',
    borderRadius: '8px',
    border: 'none',
    background: disabled ? '#ccc' : color,
    color: '#fff',
    fontWeight: '700',
    cursor: disabled ? 'not-allowed' : 'pointer',
    fontSize: '13px',
    flex: 1,
  }),
  statusBox: (type) => ({
    padding: '10px 14px',
    borderRadius: '8px',
    fontSize: '13px',
    marginBottom: '12px',
    background: type === 'success' ? '#e8f5e9' : type === 'error' ? '#ffebee' : '#e3f2fd',
    color: type === 'success' ? '#2e7d32' : type === 'error' ? '#c62828' : '#1565c0',
  }),
  submitBtn: {
    width: '100%',
    padding: '14px',
    borderRadius: '10px',
    border: 'none',
    background: 'linear-gradient(135deg, #b71c1c, #c62828)',
    color: '#fff',
    fontSize: '16px',
    fontWeight: '700',
    cursor: 'pointer',
    marginTop: '8px',
  },
  photoCount: {
    textAlign: 'center',
    fontSize: '14px',
    fontWeight: '700',
    color: '#555',
    marginBottom: '8px',
  },
};

export default function RegisterStudent() {
  const navigate  = useNavigate();
  
  // Store user from opener tab if not present
  useEffect(() => {
    const user = localStorage.getItem('user');
    if (!user) {
      navigate('/login');
    }
  }, []);
  const videoRef  = useRef(null);
  const streamRef = useRef(null);
  const intervalRef = useRef(null);

  const [form, setForm] = useState({
    full_name: '', enrollment_no: '', semester: '',
    birth_date: '', gender: '', mobile_no: '',
  });

  const [camActive,    setCamActive]    = useState(false);
  const [capturing,    setCapturing]    = useState(false);
  const [photoCount,   setPhotoCount]   = useState(0);
  const [status,       setStatus]       = useState({ type: 'info', text: 'Fill in student details and start the webcam.' });
  const [step,         setStep]         = useState(1); // 1=form, 2=capture, 3=done
  const [registered,   setRegistered]   = useState(false);
  const [training,     setTraining]     = useState(false);

  useEffect(() => {
    return () => {
      stopCamera();
      if (intervalRef.current) clearInterval(intervalRef.current);
    };
  }, []);

  const startCamera = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: true });
      videoRef.current.srcObject = stream;
      streamRef.current = stream;
      setCamActive(true);
      setStatus({ type: 'info', text: 'Camera started! Click "Auto Capture" or "Manual Capture".' });
    } catch (err) {
      setStatus({ type: 'error', text: 'Cannot access camera: ' + err.message });
    }
  };

  const stopCamera = () => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach(t => t.stop());
      streamRef.current = null;
    }
    if (intervalRef.current) {
      clearInterval(intervalRef.current);
      intervalRef.current = null;
    }
    setCamActive(false);
    setCapturing(false);
  };

  const capturePhoto = async (num) => {
    if (!videoRef.current) return false;

    const canvas  = document.createElement('canvas');
    canvas.width  = videoRef.current.videoWidth;
    canvas.height = videoRef.current.videoHeight;
    canvas.getContext('2d').drawImage(videoRef.current, 0, 0);
    const imageData = canvas.toDataURL('image/jpeg');

    const faceName = form.full_name.trim().split(' ')[0].toLowerCase();

    try {
      const res = await axios.post(`${API}/register/save-photo`, {
        image: imageData,
        face_folder: faceName,
        photo_num: num,
      });
      return res.data.success;
    } catch (err) {
      return false;
    }
  };

  // Auto capture — takes photo every 0.5s
  const startAutoCapture = () => {
    if (!camActive) { setStatus({ type: 'error', text: 'Start camera first!' }); return; }
    if (photoCount >= TOTAL_PHOTOS) { setStatus({ type: 'success', text: 'Already captured 30 photos!' }); return; }

    setCapturing(true);
    setStatus({ type: 'info', text: 'Auto capturing... look at the camera!' });

    let count = photoCount;
    intervalRef.current = setInterval(async () => {
      if (count >= TOTAL_PHOTOS) {
        clearInterval(intervalRef.current);
        setCapturing(false);
        setStatus({ type: 'success', text: `✅ ${TOTAL_PHOTOS} photos captured! Click "Register Student".` });
        return;
      }
      const success = await capturePhoto(count + 1);
      if (success) {
        count += 1;
        setPhotoCount(count);
        setStatus({ type: 'info', text: `Capturing... ${count}/${TOTAL_PHOTOS} photos` });
      }
    }, 500);
  };

  const stopAutoCapture = () => {
    if (intervalRef.current) clearInterval(intervalRef.current);
    setCapturing(false);
    setStatus({ type: 'info', text: `Paused at ${photoCount} photos. Resume or register.` });
  };

  // Manual capture — one photo at a time
  const manualCapture = async () => {
    if (!camActive) { setStatus({ type: 'error', text: 'Start camera first!' }); return; }
    if (photoCount >= TOTAL_PHOTOS) { setStatus({ type: 'success', text: 'Already captured 30 photos!' }); return; }

    const success = await capturePhoto(photoCount + 1);
    if (success) {
      setPhotoCount(prev => prev + 1);
      setStatus({ type: 'info', text: `📸 Photo ${photoCount + 1}/${TOTAL_PHOTOS} captured!` });
    } else {
      setStatus({ type: 'error', text: 'No face detected! Try again.' });
    }
  };

  // Register student + train
  const handleRegister = async () => {
    if (!form.full_name || !form.enrollment_no || !form.semester || !form.birth_date || !form.gender || !form.mobile_no) {
      setStatus({ type: 'error', text: 'Please fill all student details.' }); return;
    }
    if (photoCount < 10) {
      setStatus({ type: 'error', text: `Need at least 10 photos. Currently have ${photoCount}.` }); return;
    }

    const faceName = form.full_name.trim().split(' ')[0].toLowerCase();

    try {
      // Save student to DB
      const res = await axios.post(`${API}/students`, { ...form, face_folder: faceName });
      if (!res.data.success) {
        setStatus({ type: 'error', text: res.data.message || 'Failed to register student.' }); return;
      }

      setRegistered(true);
      setTraining(true);
      setStatus({ type: 'info', text: '🔄 Training face model... please wait.' });
      stopCamera();

      // Train model
      const trainRes = await axios.post(`${API}/register/train`);
      if (trainRes.data.success) {
        setStatus({ type: 'success', text: '✅ Student registered and model trained successfully!' });
        setStep(3);
      } else {
        setStatus({ type: 'error', text: 'Training failed. Try running train.py manually.' });
      }
    } catch (err) {
      setStatus({ type: 'error', text: 'Registration failed: ' + err.message });
    }
    setTraining(false);
  };

  const progressPct = Math.round((photoCount / TOTAL_PHOTOS) * 100);

  return (
    <div style={styles.container}>
      <div style={styles.navbar}>
        <div style={styles.navTitle}>🎓 Register New Student</div>
        <button style={styles.backBtn} onClick={() => { stopCamera(); navigate('/admin'); }}>
          ← Back to Admin
        </button>
      </div>

      <div style={styles.content}>
        {/* Left — Student Details Form */}
        <div style={styles.card}>
          <div style={styles.cardTitle}>📋 Student Details</div>

          {[
            ['full_name',     'Full Name *',              'text'],
            ['enrollment_no', 'Enrollment No *',          'text'],
            ['birth_date',    'Birth Date * (YYYY-MM-DD)','date'],
            ['mobile_no',     'Mobile No *',              'text'],
          ].map(([key, label, type]) => (
            <div key={key} style={styles.formGroup}>
              <label style={styles.label}>{label}</label>
              <input
                style={styles.input}
                type={type}
                value={form[key]}
                onChange={e => setForm({ ...form, [key]: e.target.value })}
                placeholder={label}
                disabled={registered}
              />
            </div>
          ))}

          <div style={styles.formGroup}>
            <label style={styles.label}>Semester *</label>
            <select style={styles.select} value={form.semester}
              onChange={e => setForm({ ...form, semester: e.target.value })} disabled={registered}>
              <option value="">Select Semester</option>
              {[1,2,3,4,5,6,7,8].map(s => <option key={s} value={s}>Semester {s}</option>)}
            </select>
          </div>

          <div style={styles.formGroup}>
            <label style={styles.label}>Gender *</label>
            <select style={styles.select} value={form.gender}
              onChange={e => setForm({ ...form, gender: e.target.value })} disabled={registered}>
              <option value="">Select Gender</option>
              <option value="Male">Male</option>
              <option value="Female">Female</option>
              <option value="Other">Other</option>
            </select>
          </div>

          {step !== 3 && (
            <button style={styles.submitBtn} onClick={handleRegister} disabled={training}>
              {training ? '🔄 Training Model...' : '✅ Register Student'}
            </button>
          )}

          {step === 3 && (
            <div style={{ textAlign: 'center', padding: '20px' }}>
              <div style={{ fontSize: '48px' }}>🎉</div>
              <div style={{ fontWeight: '700', color: '#2e7d32', fontSize: '16px' }}>
                Student Registered Successfully!
              </div>
              <button style={{ ...styles.submitBtn, background: '#2e7d32', marginTop: '16px' }}
                onClick={() => navigate('/admin')}>
                Back to Admin Panel
              </button>
            </div>
          )}
        </div>

        {/* Right — Webcam Capture */}
        <div style={styles.card}>
          <div style={styles.cardTitle}>📷 Face Capture</div>

          <div style={styles.statusBox(status.type)}>{status.text}</div>

          <video ref={videoRef} autoPlay playsInline style={styles.video} />

          <div style={styles.photoCount}>
            Photos: {photoCount} / {TOTAL_PHOTOS}
          </div>

          <div style={styles.progressBar}>
            <div style={styles.progressFill(progressPct)} />
          </div>

          <div style={styles.btnRow}>
            {!camActive ? (
              <button style={styles.btn('#1565c0', false)} onClick={startCamera}>
                ▶ Start Camera
              </button>
            ) : (
              <button style={styles.btn('#555', false)} onClick={stopCamera}>
                ⏹ Stop Camera
              </button>
            )}
          </div>

          <div style={styles.btnRow}>
            {!capturing ? (
              <button style={styles.btn('#c62828', !camActive || photoCount >= TOTAL_PHOTOS)}
                onClick={startAutoCapture} disabled={!camActive || photoCount >= TOTAL_PHOTOS}>
                🤖 Auto Capture
              </button>
            ) : (
              <button style={styles.btn('#f57f17', false)} onClick={stopAutoCapture}>
                ⏸ Pause
              </button>
            )}
            <button style={styles.btn('#2e7d32', !camActive || capturing || photoCount >= TOTAL_PHOTOS)}
              onClick={manualCapture} disabled={!camActive || capturing || photoCount >= TOTAL_PHOTOS}>
              📸 Manual Capture
            </button>
          </div>

          {photoCount > 0 && (
            <div style={{ fontSize: '12px', color: '#888', textAlign: 'center' }}>
              💡 Tip: Move head slightly for better recognition accuracy
            </div>
          )}
        </div>
      </div>
    </div>
  );
}