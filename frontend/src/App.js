import React from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import Login from './pages/Login';
import StudentDashboard from './pages/StudentDashboard';
import TeacherDashboard from './pages/TeacherDashboard';
import HODDashboard from './pages/HOD_Dashboard';
import AdminPanel from './pages/AdminPanel';

function App() {
  return (
    <Router>
      <Routes>
        <Route path="/"               element={<Login />} />
        <Route path="/login"          element={<Login />} />
        <Route path="/student"        element={<StudentDashboard />} />
        <Route path="/teacher"        element={<TeacherDashboard />} />
        <Route path="/hod"            element={<HODDashboard />} />
        <Route path="/admin"          element={<AdminPanel />} />
        <Route path="*"               element={<Navigate to="/" />} />
      </Routes>
    </Router>
  );
}

export default App;