import React, { useState, useEffect } from 'react';
import axios from 'axios';

const Users = () => {
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);

  const fetchUsers = async () => {
    try {
      const token = localStorage.getItem('adminToken');
      const response = await axios.get('http://localhost:8000/api/admin/employees', {
        headers: { Authorization: `Bearer ${token}` },
      });
      setUsers(response.data);
      setLoading(false);
    } catch (error) {
      console.error("Lỗi khi tải danh sách:", error);
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchUsers();
  }, []);

  const handleDelete = async (id, name) => {
    if (window.confirm(`Bạn có chắc chắn muốn đuổi việc ${name} và xóa nhận diện khuôn mặt không?`)) {
      try {
        const token = localStorage.getItem('adminToken');
        await axios.delete(`http://localhost:8000/api/admin/employees/${id}`, {
          headers: { Authorization: `Bearer ${token}` },
        });
        alert(`✅ Đã đuổi việc ${name} thành công!`);
        fetchUsers();
      } catch (error) {
        alert("Lỗi khi xóa: " + error.message);
      }
    }
  };

  if (loading) return <div className="page"><p style={{ color: 'var(--text-dim)' }}>Đang tải danh sách nhân sự...</p></div>;

  return (
    <div className="page">
      <h2 className="page-title">👥 Quản Lý Nhân Sự</h2>
      <div className="table-wrap">
        <table className="table">
          <thead>
            <tr>
              <th>Mã NV</th>
              <th>Tên Nhân Viên</th>
              <th>Qdrant ID</th>
              <th className="center">Hành Động</th>
            </tr>
          </thead>
          <tbody>
            {users.length === 0 ? (
              <tr>
                <td colSpan="4" className="center" style={{ padding: '32px', color: 'var(--text-dim)' }}>
                  Chưa có nhân viên nào trong hệ thống.
                </td>
              </tr>
            ) : (
              users.map((user) => (
                <tr key={user.id}>
                  <td style={{ fontWeight: 500 }}>{user.code}</td>
                  <td style={{ fontWeight: 600 }}>{user.name}</td>
                  <td className="dim">{user.id}</td>
                  <td className="center">
                    <button
                      className="btn btn-danger"
                      onClick={() => handleDelete(user.id, user.name)}
                    >
                      🗑️ Đuổi Việc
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

export default Users;
