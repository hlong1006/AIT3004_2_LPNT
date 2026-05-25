import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Lock, LogIn } from 'lucide-react';
import { api } from '../api';
import { showToast } from '../components/Toast';
import Input from '../ui/Input';
import Button from '../ui/Button';

const Login = () => {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();

  useEffect(() => {
    if (localStorage.getItem('adminToken')) {
      navigate('/dashboard', { replace: true });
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
      localStorage.setItem('adminRole', res.data.role ?? 'admin');
      localStorage.setItem('adminUsername', res.data.username ?? '');
      showToast('Đăng nhập thành công! ✓', 'success');
      setTimeout(() => {
        window.location.href = '/dashboard';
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
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8, marginBottom: 28 }}>
          <Lock size={24} color="var(--accent)" />
          <h2 className="login-title" style={{ marginBottom: 0 }}>Hệ Thống Quản Trị</h2>
        </div>
        <form onSubmit={handleLogin} style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          <Input 
            label="Tài Khoản" 
            type="text"
            value={username}
            onChange={e => setUsername(e.target.value)}
            disabled={loading}
            required
            autoComplete="username"
            placeholder="Nhập tên đăng nhập"
          />
          <Input 
            label="Mật Khẩu" 
            type="password"
            value={password}
            onChange={e => setPassword(e.target.value)}
            disabled={loading}
            required
            autoComplete="current-password"
            placeholder="Nhập mật khẩu"
          />
          <Button 
            type="submit" 
            variant="primary"
            disabled={loading} 
            style={{ marginTop: 8, padding: '12px 20px', fontSize: 15, display: 'flex', justifyContent: 'center', gap: 8 }}
          >
            {loading ? (
              <>
                <span className="spinner"></span>
                Đang đăng nhập...
              </>
            ) : (
              <>
                <LogIn size={16} />
                Đăng Nhập
              </>
            )}
          </Button>
        </form>
      </div>
    </div>
  );
};

export default Login;
