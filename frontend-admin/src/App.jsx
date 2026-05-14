import React from 'react';
import { Routes, Route, Link, Navigate } from 'react-router-dom';
// Import các trang
import Login from './pages/Login';
import Enrollment from './pages/Enrollment';
import Users from './pages/User'; 
import Settings from './pages/Settings';
import AccessLogs from './pages/AccessLogs';
import KnowledgeBase from './pages/KnowledgeBase';
import KnowledgeSearch from './pages/KnowledgeSearch';

function ProtectedRoute({ children }) {
  const token = localStorage.getItem('adminToken');
  return token ? children : <Navigate to="/login" replace />;
}

function App() {
  const isLoggedIn = !!localStorage.getItem('adminToken');

  const handleLogout = () => {
    localStorage.removeItem('adminToken');
    window.location.href = '/login';
  };

  return (
    // XÓA THẺ <Router> Ở ĐÂY
    <div>
      {isLoggedIn && (
        <nav style={{ background: '#343a40', padding: '15px', marginBottom: '20px', display: 'flex', gap: '20px' }}>
          <Link to="/users" style={{ color: 'white', textDecoration: 'none', fontWeight: 'bold' }}>👥 Danh Sách</Link>
          <Link to="/enrollment" style={{ color: 'white', textDecoration: 'none', fontWeight: 'bold' }}>➕ Đăng Ký Mới</Link>
          <Link to="/logs" style={{ color: 'white', textDecoration: 'none', fontWeight: 'bold' }}>📜 Access Logs</Link>
          <Link to="/settings" style={{ color: 'white', textDecoration: 'none', fontWeight: 'bold' }}>⚙️ Cài Đặt</Link>
          <button onClick={handleLogout} style={{ marginLeft: 'auto', background: '#dc3545', color: 'white', border: 'none', borderRadius: '4px', cursor: 'pointer', padding: '5px 10px' }}>
            Đăng Xuất
          </button>
        </nav>
      )}

      <Routes>
        <Route path="/" element={<Login />} />
        <Route path="/login" element={<Login />} />
        <Route path="/enrollment" element={<ProtectedRoute><Enrollment /></ProtectedRoute>} />
        <Route path="/users" element={<ProtectedRoute><Users /></ProtectedRoute>} />
        <Route path="/logs" element={<ProtectedRoute><AccessLogs /></ProtectedRoute>} />
        <Route path="/settings" element={<ProtectedRoute><Settings /></ProtectedRoute>} />
        <Route path="/knowledge" element={<ProtectedRoute><KnowledgeBase /></ProtectedRoute>} />
        <Route path="/ask" element={<ProtectedRoute><KnowledgeSearch /></ProtectedRoute>} />
      </Routes>
    </div>
    // XÓA THẺ </Router> Ở ĐÂY
  );
}

export default App;