import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { api } from '../api';
import { showToast } from '../components/Toast';

const Login = () => {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();

  useEffect(() => {
    if (localStorage.getItem('adminToken')) {
      navigate('/users', { replace: true });
    }
  }, [navigate]);

  const handleLogin = async (e) => {
    e.preventDefault();
    
    if (!username.trim() || !password.trim()) {
      showToast('Vui lòng nhập đầy đủ tài khoản và mật khẩu', 'warning');
      return;
    }

    setLoading(true);
    const formData = new FormData();
    formData.append('username', username.trim());
    formData.append('password', password);

    try {
      const res = await api.post('/api/auth/login', formData);
      localStorage.setItem('adminToken', res.data.access_token);
      showToast('Đăng nhập thành công! ✓', 'success');
      setTimeout(() => {
        window.location.href = '/users';
      }, 300);
    } catch (error) {
      const msg = error.response?.data?.detail || 'Lỗi kết nối, vui lòng thử lại';
      showToast(msg, 'error');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="login-root">
      <div className="card" style={{ width: 380 }}>
        <h2 className="login-title">🔐 Hệ Thống Quản Trị</h2>
        <form onSubmit={handleLogin} style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          <div className="form-group">
            <label className="label">Tài khoản</label>
            <input
              className="input"
              type="text"
              value={username}
              onChange={e => setUsername(e.target.value)}
              disabled={loading}
              required
              autoComplete="username"
              placeholder="Nhập tên đăng nhập"
            />
          </div>
          <div className="form-group">
            <label className="label">Mật khẩu</label>
            <input
              className="input"
              type="password"
              value={password}
              onChange={e => setPassword(e.target.value)}
              disabled={loading}
              required
              autoComplete="current-password"
              placeholder="Nhập mật khẩu"
            />
          </div>
          <button type="submit" className="btn btn-primary btn-lg" disabled={loading} style={{ marginTop: 4 }}>
            {loading ? (
              <>
                <span className="spinner"></span>
                Đang đăng nhập...
              </>
            ) : (
              '🔓 Đăng Nhập'
            )}
          </button>
        </form>
      </div>
    </div>
  );
};

export default Login;
