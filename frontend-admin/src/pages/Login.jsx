import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { api } from '../api';

const Login = () => {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const navigate = useNavigate();

  useEffect(() => {
    if (localStorage.getItem('adminToken')) {
      navigate('/users', { replace: true });
    }
  }, [navigate]);

  const handleLogin = async (e) => {
    e.preventDefault();
    const formData = new FormData();
    formData.append('username', username);
    formData.append('password', password);

    try {
      const res = await api.post('/api/auth/login', formData);
      localStorage.setItem('adminToken', res.data.access_token);
      alert('Đăng nhập thành công!');
      window.location.href = '/users';
    } catch (error) {
      alert('Đăng nhập thất bại: ' + (error.response?.data?.detail || error.message));
    }
  };

  return (
    <div className="login-root">
      <div className="card" style={{ width: 360 }}>
        <h2 className="login-title">Hệ Thống Quản Trị</h2>
        <form onSubmit={handleLogin} style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          <div className="form-group">
            <label className="label">Tài khoản</label>
            <input
              className="input"
              type="text"
              value={username}
              onChange={e => setUsername(e.target.value)}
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
              required
              autoComplete="current-password"
              placeholder="Nhập mật khẩu"
            />
          </div>
          <button type="submit" className="btn btn-primary btn-lg" style={{ marginTop: 4 }}>
            Đăng Nhập
          </button>
        </form>
      </div>
    </div>
  );
};

export default Login;
