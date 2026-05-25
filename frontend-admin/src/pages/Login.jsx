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
  const [showForgot, setShowForgot] = useState(false);
  const navigate = useNavigate();

  useEffect(() => {
    if (localStorage.getItem('adminToken')) {
      navigate('/dashboard', { replace: true });
    }
  }, [navigate]);

  useEffect(() => {
    if (!showForgot) return;
    const onKey = (e) => { if (e.key === 'Escape') setShowForgot(false); };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [showForgot]);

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
        <div style={{ textAlign: 'center', marginTop: 14 }}>
          <button
            type="button"
            onClick={() => setShowForgot(true)}
            style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--text-dim)', fontSize: 13, textDecoration: 'underline', padding: 0 }}
          >
            Quên mật khẩu?
          </button>
        </div>
      </div>

      {showForgot && (
        <div
          style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.5)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1000 }}
          onClick={() => setShowForgot(false)}
        >
          <div
            className="card"
            style={{ width: 380, boxShadow: '0 20px 60px rgba(0,0,0,0.3)', borderRadius: 'var(--radius, 12px)' }}
            onClick={e => e.stopPropagation()}
          >
            <h3 style={{ margin: '0 0 12px', fontSize: 16, fontWeight: 700 }}>Quên mật khẩu?</h3>
            <p style={{ margin: '0 0 20px', fontSize: 14, color: 'var(--text-dim)', lineHeight: 1.6 }}>
              Vui lòng liên hệ Super Admin để được reset mật khẩu. Hãy cung cấp tên đăng nhập của bạn.
            </p>
            <Button
              type="button" variant="primary"
              onClick={() => setShowForgot(false)}
              style={{ width: '100%', padding: '11px 16px', display: 'flex', justifyContent: 'center' }}
            >
              Đã hiểu
            </Button>
          </div>
        </div>
      )}
    </div>
  );
};

export default Login;
