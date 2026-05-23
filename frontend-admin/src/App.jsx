import React from 'react';
import { Routes, Route, NavLink, Navigate } from 'react-router-dom';
import Login from './pages/Login';
import Enrollment from './pages/Enrollment';
import Users from './pages/User';
import Settings from './pages/Settings';
import AccessLogs from './pages/AccessLogs';
import Admins from './pages/Admins';
import { Toast } from './components/Toast';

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

  const navClass = ({ isActive }) =>
    isActive ? 'nav-link nav-link-active' : 'nav-link';

  return (
    <div>
      <Toast />
      {isLoggedIn && (
        <nav className="nav">
          <NavLink to="/users"      className={navClass}>👥 Danh Sách</NavLink>
          <NavLink to="/enrollment" className={navClass}>➕ Đăng Ký Mới</NavLink>
          <NavLink to="/logs"       className={navClass}>📋 Lịch sử ra vào</NavLink>
          <NavLink to="/settings"   className={navClass}>⚙️ Cài Đặt</NavLink>
          <NavLink to="/admins"     className={navClass}>🔐 Tài Khoản</NavLink>
          <button onClick={handleLogout} className="nav-logout">Đăng Xuất</button>
        </nav>
      )}

      <Routes>
        <Route path="/"           element={<Login />} />
        <Route path="/login"      element={<Login />} />
        <Route path="/enrollment" element={<ProtectedRoute><Enrollment /></ProtectedRoute>} />
        <Route path="/users"      element={<ProtectedRoute><Users /></ProtectedRoute>} />
        <Route path="/logs"       element={<ProtectedRoute><AccessLogs /></ProtectedRoute>} />
        <Route path="/settings"   element={<ProtectedRoute><Settings /></ProtectedRoute>} />
        <Route path="/admins"     element={<ProtectedRoute><Admins /></ProtectedRoute>} />

      </Routes>
    </div>
  );
}

export default App;
