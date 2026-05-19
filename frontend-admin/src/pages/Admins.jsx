import React, { useState, useEffect } from 'react';
import { api, authHeaders } from '../api';

const Admins = () => {
  const [admins, setAdmins] = useState([]);
  const [loading, setLoading] = useState(true);
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const fetchAdmins = async () => {
    try {
      const res = await api.get('/api/admin/admins', { headers: authHeaders() });
      setAdmins(res.data);
    } catch (error) {
      alert('Không tải được danh sách admin: ' + (error.response?.data?.detail || error.message));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAdmins();
  }, []);

  const handleCreate = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      await api.post(
        '/api/admin/admins',
        { username: username.trim(), password },
        { headers: authHeaders() }
      );
      setUsername('');
      setPassword('');
      alert('Đã tạo tài khoản admin mới!');
      fetchAdmins();
    } catch (error) {
      const detail = error.response?.data?.detail;
      alert('Lỗi: ' + (typeof detail === 'string' ? detail : error.message));
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (id, name, isSelf) => {
    if (isSelf) {
      alert('Không thể xóa tài khoản đang đăng nhập.');
      return;
    }
    if (!window.confirm(`Xóa tài khoản admin "${name}"?`)) return;

    try {
      await api.delete(`/api/admin/admins/${id}`, { headers: authHeaders() });
      alert('Đã xóa tài khoản.');
      fetchAdmins();
    } catch (error) {
      const detail = error.response?.data?.detail;
      alert('Lỗi: ' + (typeof detail === 'string' ? detail : error.message));
    }
  };

  if (loading) {
    return (
      <div className="page">
        <p style={{ color: 'var(--text-dim)' }}>Đang tải...</p>
      </div>
    );
  }

  return (
    <div className="page">
      <h2 className="page-title">🔐 Quản lý tài khoản Admin</h2>

      <div className="card" style={{ marginBottom: 24, maxWidth: 480 }}>
        <h3 style={{ margin: '0 0 16px', fontSize: 16 }}>Tạo tài khoản mới</h3>
        <form onSubmit={handleCreate} style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          <div className="form-group">
            <label className="label">Tên đăng nhập</label>
            <input
              className="input"
              type="text"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              required
              minLength={3}
              autoComplete="off"
              placeholder="vd: admin2"
            />
          </div>
          <div className="form-group">
            <label className="label">Mật khẩu</label>
            <input
              className="input"
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
              minLength={6}
              autoComplete="new-password"
              placeholder="Tối thiểu 6 ký tự"
            />
          </div>
          <button type="submit" className="btn btn-primary" disabled={submitting}>
            {submitting ? 'Đang tạo...' : '➕ Tạo tài khoản'}
          </button>
        </form>
      </div>

      <div className="table-wrap">
        <table className="table">
          <thead>
            <tr>
              <th>Tên đăng nhập</th>
              <th>Ngày tạo</th>
              <th className="center">Hành động</th>
            </tr>
          </thead>
          <tbody>
            {admins.length === 0 ? (
              <tr>
                <td colSpan="3" className="center" style={{ padding: 24, color: 'var(--text-dim)' }}>
                  Chưa có tài khoản admin.
                </td>
              </tr>
            ) : (
              admins.map((a) => (
                <tr key={a.id}>
                  <td style={{ fontWeight: 600 }}>
                    {a.username}
                    {a.is_self && (
                      <span style={{ marginLeft: 8, fontSize: 12, color: 'var(--accent)' }}>
                        (bạn)
                      </span>
                    )}
                  </td>
                  <td className="dim">{a.created_at}</td>
                  <td className="center">
                    <button
                      className="btn btn-danger"
                      disabled={a.is_self}
                      onClick={() => handleDelete(a.id, a.username, a.is_self)}
                    >
                      🗑️ Xóa
                    </button>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
};

export default Admins;
