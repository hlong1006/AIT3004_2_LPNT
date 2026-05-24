import React, { useState, useEffect } from 'react';
import { Lock, Plus } from 'lucide-react';
import { api, authHeaders } from '../api';
import { showToast } from '../components/Toast';
import PageHeader from '../ui/PageHeader';
import Input from '../ui/Input';
import Button from '../ui/Button';
import Icon from '../ui/Icon';

const Admins = () => {
  const [admins, setAdmins] = useState([]);
  const [loading, setLoading] = useState(true);
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [deleting, setDeleting] = useState(null);

  const fetchAdmins = async () => {
    try {
      const res = await api.get('/api/admin/admins', { headers: authHeaders() });
      setAdmins(res.data);
    } catch (error) {
      showToast('Không tải được danh sách admin', 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAdmins();
  }, []);

  const handleCreate = async (e) => {
    e.preventDefault();
    
    if (!username.trim()) {
      showToast('Vui lòng nhập tên đăng nhập', 'warning');
      return;
    }
    if (username.trim().length < 3) {
      showToast('Tên đăng nhập tối thiểu 3 ký tự', 'warning');
      return;
    }
    if (!password || password.length < 6) {
      showToast('Mật khẩu tối thiểu 6 ký tự', 'warning');
      return;
    }

    setSubmitting(true);
    try {
      await api.post(
        '/api/admin/admins',
        { username: username.trim(), password },
        { headers: authHeaders() }
      );
      setUsername('');
      setPassword('');
      showToast('✓ Tạo tài khoản admin thành công!', 'success');
      fetchAdmins();
    } catch (error) {
      const detail = error.response?.data?.detail || 'Lỗi khi tạo tài khoản';
      showToast(detail, 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (id, name, isSelf) => {
    if (isSelf) {
      showToast('Không thể xóa tài khoản đang đăng nhập', 'warning');
      return;
    }
    
    if (!window.confirm(`Bạn chắc chắn muốn xóa tài khoản "${name}"?`)) return;

    setDeleting(id);
    try {
      await api.delete(`/api/admin/admins/${id}`, { headers: authHeaders() });
      showToast('✓ Xóa tài khoản thành công!', 'success');
      fetchAdmins();
    } catch (error) {
      const detail = error.response?.data?.detail || 'Lỗi khi xóa tài khoản';
      showToast(detail, 'error');
    } finally {
      setDeleting(null);
    }
  };

  if (loading) {
    return (
      <div className="page">
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, color: 'var(--text-dim)' }}>
          <span className="spinner"></span>
          <span>Đang tải danh sách admin...</span>
        </div>
      </div>
    );
  }

  return (
    <div className="page">
      <PageHeader icon={Lock} title="Quản Lý Tài Khoản Admin" subtitle={`${admins.length} tài khoản`} />

      <div className="card" style={{ marginBottom: 28, maxWidth: 500 }}>
        <h3 style={{ margin: '0 0 20px', fontSize: 16, fontWeight: 700, display: 'flex', alignItems: 'center', gap: 8 }}>
          <Plus size={18} />
          Tạo Tài Khoản Mới
        </h3>
        <form onSubmit={handleCreate} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          <Input 
            label="Tên Đăng Nhập"
            type="text"
            value={username}
            onChange={(e) => setUsername(e.target.value)}
            disabled={submitting}
            minLength={3}
            autoComplete="off"
            placeholder="Nhập tên đăng nhập (3+ ký tự)"
          />
          <Input 
            label="Mật Khẩu"
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            disabled={submitting}
            minLength={6}
            autoComplete="new-password"
            placeholder="Nhập mật khẩu (6+ ký tự)"
          />
          <Button type="submit" variant="primary" disabled={submitting} style={{ padding: '12px 20px', display: 'flex', justifyContent: 'center', gap: 8 }}>
            {submitting ? (
              <>
                <span className="spinner"></span>
                Đang tạo...
              </>
            ) : (
              <>
                <Plus size={16} />
                Tạo Tài Khoản
              </>
            )}
          </Button>
        </form>
      </div>

      <div className="table-wrap">
        <table className="table">
          <thead>
            <tr>
              <th style={{ minWidth: 140 }}>Tên Đăng Nhập</th>
              <th style={{ minWidth: 150 }}>Ngày Tạo</th>
              <th className="center" style={{ minWidth: 120 }}>Hành Động</th>
            </tr>
          </thead>
          <tbody>
            {admins.length === 0 ? (
              <tr>
                <td colSpan="3" style={{ padding: '40px 16px', textAlign: 'center', color: 'var(--text-dim)' }}>
                  <div className="empty-state">
                    <div className="empty-state-icon">🔒</div>
                    <div className="empty-state-title">Chưa có tài khoản admin</div>
                    <div className="empty-state-text">Tạo tài khoản admin đầu tiên bằng form ở trên</div>
                  </div>
                </td>
              </tr>
            ) : (
              admins.map((a) => (
                <tr key={a.id}>
                  <td style={{ fontWeight: 700, color: 'var(--text)' }}>
                    {a.username}
                    {a.is_self && (
                      <span style={{ 
                        marginLeft: 8, 
                        fontSize: 11, 
                        fontWeight: 700,
                        backgroundColor: 'var(--accent-light)',
                        color: 'var(--accent)',
                        padding: '2px 8px',
                        borderRadius: '4px',
                        display: 'inline-block'
                      }}>
                        (Bạn)
                      </span>
                    )}
                  </td>
                  <td className="dim">{new Date(a.created_at).toLocaleDateString('vi-VN')}</td>
                  <td className="center action-cell">
                    <Button
                      variant="danger"
                      disabled={a.is_self || deleting === a.id}
                      onClick={() => handleDelete(a.id, a.username, a.is_self)}
                      className="action-btn"
                      style={{ fontSize: 12, display: 'inline-flex', alignItems: 'center', gap: 6 }}
                    >
                      {deleting === a.id ? (
                        <>
                          <span className="spinner" style={{ width: 14, height: 14 }}></span>
                          Đang xóa
                        </>
                      ) : (
                        <>
                          <Icon name="Trash2" size={14} />
                          Xóa
                        </>
                      )}
                    </Button>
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
