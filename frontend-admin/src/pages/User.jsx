import React, { useState, useEffect } from 'react';
import { api, authHeaders } from '../api';
import { showToast } from '../components/Toast';

const Users = () => {
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [deleting, setDeleting] = useState(null);

  const fetchUsers = async () => {
    try {
      const response = await api.get('/api/admin/employees', {
        headers: authHeaders(),
      });
      setUsers(response.data);
      setLoading(false);
    } catch (error) {
      showToast('Lỗi khi tải danh sách nhân viên', 'error');
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchUsers();
  }, []);

  const handleDelete = async (id, name) => {
    if (!window.confirm(`Bạn chắc chắn muốn xóa "${name}" khỏi hệ thống?\n\nHành động này sẽ xóa toàn bộ dữ liệu nhân diện của nhân viên này.`)) {
      return;
    }

    setDeleting(id);
    try {
      await api.delete(`/api/admin/employees/${id}`, {
        headers: authHeaders(),
      });
      showToast(`✓ Xóa "${name}" thành công!`, 'success');
      fetchUsers();
    } catch (error) {
      const msg = error.response?.data?.detail || 'Lỗi khi xóa';
      showToast(msg, 'error');
    } finally {
      setDeleting(null);
    }
  };

  if (loading) {
    return (
      <div className="page">
        <h2 className="page-title">👥 Quản Lý Nhân Sự</h2>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, color: 'var(--text-dim)', padding: '40px 16px', justifyContent: 'center' }}>
          <span className="spinner"></span>
          <span>Đang tải danh sách nhân viên...</span>
        </div>
      </div>
    );
  }

  return (
    <div className="page">
      <h2 className="page-title">👥 Quản Lý Nhân Sự</h2>
      <div className="table-wrap">
        <table className="table">
          <thead>
            <tr>
              <th style={{ minWidth: 100 }}>Mã NV</th>
              <th style={{ minWidth: 150 }}>Tên Nhân Viên</th>
              <th style={{ minWidth: 180 }}>ID Nhận Diện</th>
              <th className="center" style={{ minWidth: 120 }}>Hành Động</th>
            </tr>
          </thead>
          <tbody>
            {users.length === 0 ? (
              <tr>
                <td colSpan="4" style={{ padding: '40px 16px' }}>
                  <div className="empty-state">
                    <div className="empty-state-icon">👤</div>
                    <div className="empty-state-title">Chưa có nhân viên nào</div>
                    <div className="empty-state-text">Bắt đầu bằng cách đăng ký nhân viên mới ở trang Đăng Ký Mới</div>
                  </div>
                </td>
              </tr>
            ) : (
              users.map((user) => (
                <tr key={user.id}>
                  <td style={{ fontWeight: 700, color: 'var(--accent)', fontVariantNumeric: 'tabular-nums' }}>
                    {user.code}
                  </td>
                  <td style={{ fontWeight: 700 }}>{user.name}</td>
                  <td className="dim" style={{ fontFamily: 'monospace', fontSize: 11 }}>
                    {user.id}
                  </td>
                  <td className="center">
                    <button
                      className="btn btn-danger"
                      disabled={deleting === user.id}
                      onClick={() => handleDelete(user.id, user.name)}
                      style={{ fontSize: 12 }}
                    >
                      {deleting === user.id ? (
                        <>
                          <span className="spinner" style={{ width: 14, height: 14 }}></span>
                          Đang xóa
                        </>
                      ) : (
                        '🗑️ Xóa'
                      )}
                    </button>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
      {users.length > 0 && (
        <div style={{ marginTop: 16, textAlign: 'center', color: 'var(--text-dim)', fontSize: 13 }}>
          Tổng cộng <strong>{users.length}</strong> nhân viên
        </div>
      )}
    </div>
  );
};

export default Users;