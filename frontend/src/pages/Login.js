import React, { useState } from 'react';
import axios from 'axios';
import { useNavigate } from 'react-router-dom';

const API = 'http://localhost:5000/api';

const styles = {
  container: {
    minHeight: '100vh',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    background: 'linear-gradient(135deg, #1a237e 0%, #283593 50%, #3949ab 100%)',
  },
  card: {
    background: '#fff',
    borderRadius: '16px',
    padding: '40px',
    width: '100%',
    maxWidth: '420px',
    boxShadow: '0 20px 60px rgba(0,0,0,0.3)',
  },
  logo: {
    textAlign: 'center',
    marginBottom: '30px',
  },
  logoIcon: {
    fontSize: '48px',
    marginBottom: '8px',
  },
  title: {
    fontSize: '24px',
    fontWeight: '700',
    color: '#1a237e',
    textAlign: 'center',
    marginBottom: '4px',
  },
  subtitle: {
    fontSize: '13px',
    color: '#888',
    textAlign: 'center',
    marginBottom: '30px',
  },
  roleGrid: {
    display: 'grid',
    gridTemplateColumns: '1fr 1fr',
    gap: '10px',
    marginBottom: '24px',
  },
  roleBtn: (active) => ({
    padding: '12px',
    borderRadius: '10px',
    border: active ? '2px solid #1a237e' : '2px solid #e0e0e0',
    background: active ? '#e8eaf6' : '#fff',
    color: active ? '#1a237e' : '#666',
    fontWeight: active ? '700' : '400',
    cursor: 'pointer',
    fontSize: '14px',
    transition: 'all 0.2s',
  }),
  label: {
    fontSize: '13px',
    fontWeight: '600',
    color: '#555',
    marginBottom: '6px',
    display: 'block',
  },
  input: {
    width: '100%',
    padding: '12px 16px',
    borderRadius: '10px',
    border: '2px solid #e0e0e0',
    fontSize: '14px',
    marginBottom: '16px',
    outline: 'none',
    transition: 'border 0.2s',
  },
  loginBtn: {
    width: '100%',
    padding: '14px',
    borderRadius: '10px',
    border: 'none',
    background: 'linear-gradient(135deg, #1a237e, #3949ab)',
    color: '#fff',
    fontSize: '16px',
    fontWeight: '700',
    cursor: 'pointer',
    marginTop: '8px',
  },
  error: {
    background: '#ffebee',
    color: '#c62828',
    padding: '10px 16px',
    borderRadius: '8px',
    fontSize: '13px',
    marginBottom: '16px',
    textAlign: 'center',
  },
  hint: {
    fontSize: '12px',
    color: '#aaa',
    textAlign: 'center',
    marginTop: '16px',
  }
};

export default function Login() {
  const [role, setRole]       = useState('student');
  const [email, setEmail]     = useState('');
  const [password, setPassword] = useState('');
  const [error, setError]     = useState('');
  const [loading, setLoading] = useState(false);
  const navigate              = useNavigate();

  const roles = [
    { key: 'student', label: '🎓 Student' },
    { key: 'teacher', label: '👨‍🏫 Teacher' },
    { key: 'hod',     label: '🏛️ HOD' },
    { key: 'admin',   label: '⚙️ Admin' },
  ];

  const handleLogin = async () => {
    if (!email || !password) {
      setError('Please enter all fields.');
      return;
    }
    setLoading(true);
    setError('');
    try {
      const res = await axios.post(`${API}/login`, { email, password, role }, { withCredentials: true });
      if (res.data.success) {
        localStorage.setItem('user', JSON.stringify(res.data));
        navigate(`/${res.data.role}`);
      }
    } catch (err) {
      setError('Invalid credentials. Please try again.');
    }
    setLoading(false);
  };

  return (
    <div style={styles.container}>
      <div style={styles.card}>
        <div style={styles.logo}>
          <div style={styles.logoIcon}>🎓</div>
          <div style={styles.title}>AI Attendance System</div>
          <div style={styles.subtitle}>Face Recognition Based Attendance</div>
        </div>

        {/* Role Selection */}
        <div style={styles.roleGrid}>
          {roles.map(r => (
            <button
              key={r.key}
              style={styles.roleBtn(role === r.key)}
              onClick={() => { setRole(r.key); setError(''); }}
            >
              {r.label}
            </button>
          ))}
        </div>

        {error && <div style={styles.error}>{error}</div>}

        {/* Email / Enrollment */}
        <label style={styles.label}>
          {role === 'student' ? 'Enrollment No' : 'Email'}
        </label>
        <input
          style={styles.input}
          placeholder={role === 'student' ? 'Enter enrollment no' : 'Enter email'}
          value={email}
          onChange={e => setEmail(e.target.value)}
        />

        {/* Password */}
        <label style={styles.label}>
          {role === 'student' ? 'Mobile No (Password)' : 'Password'}
        </label>
        <input
          style={styles.input}
          type="password"
          placeholder="Enter password"
          value={password}
          onChange={e => setPassword(e.target.value)}
          onKeyDown={e => e.key === 'Enter' && handleLogin()}
        />

        <button style={styles.loginBtn} onClick={handleLogin} disabled={loading}>
          {loading ? 'Logging in...' : 'Login →'}
        </button>

        <div style={styles.hint}>
          {role === 'student' ? 'Use your enrollment no & mobile number to login' : `Login as ${role}`}
        </div>
      </div>
    </div>
  );
}