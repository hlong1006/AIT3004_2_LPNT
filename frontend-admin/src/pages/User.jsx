import React, { useState, useEffect } from 'react';
import axios from 'axios';

const Users = () => {
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);

  // 1. Hàm gọi API lấy danh sách từ Backend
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

  // Vừa vào trang là tự động chạy hàm lấy danh sách
  useEffect(() => {
    fetchUsers();
  }, []);

  // 2. Hàm chạy khi HR bấm nút "Đuổi Việc"
  const handleDelete = async (id, name) => {
    // Hỏi lại
    if (window.confirm(`Bạn có chắc chắn muốn đuổi việc ${name} và xóa nhận diện khuôn mặt không?`)) {
      try {
        const token = localStorage.getItem('adminToken');
        await axios.delete(`http://localhost:8000/api/admin/employees/${id}`, {
          headers: { Authorization: `Bearer ${token}` },
        });
        alert(`✅ Đã đuổi việc ${name} thành công!`);
        
        // Gọi lại hàm fetchUsers để bảng tự động cập nhật lại danh sách mới
        fetchUsers();
      } catch (error) {
        alert("Lỗi khi xóa: " + error.message);
      }
    }
  };

  // Màn hình chờ
  if (loading) return <h3>Đang tải danh sách nhân sự...</h3>;

  return (
    <div style={{ padding: '20px', maxWidth: '800px', margin: '0 auto', fontFamily: 'sans-serif' }}>
      <h2>👥 Quản Lý Nhân Sự (Admin)</h2>
      
      <table style={{ width: '100%', borderCollapse: 'collapse', marginTop: '20px', boxShadow: '0 4px 8px rgba(0,0,0,0.1)' }}>
        <thead>
          <tr style={{ backgroundColor: '#f2f2f2', borderBottom: '2px solid #ddd' }}>
            <th style={{ padding: '12px', textAlign: 'left' }}>Mã NV</th>
            <th style={{ padding: '12px', textAlign: 'left' }}>Tên Nhân Viên</th>
            <th style={{ padding: '12px', textAlign: 'left' }}>Qdrant ID (Ẩn)</th>
            <th style={{ padding: '12px', textAlign: 'center' }}>Hành Động</th>
          </tr>
        </thead>
        <tbody>
          {users.length === 0 ? (
            <tr>
              <td colSpan="4" style={{ textAlign: 'center', padding: '30px', color: 'gray' }}>
                Hệ thống trống trơn.
              </td>
            </tr>
          ) : (
            users.map((user) => (
              <tr key={user.id} style={{ borderBottom: '1px solid #ddd' }}>
                <td style={{ padding: '12px' }}>{user.code}</td>
                <td style={{ padding: '12px', fontWeight: 'bold' }}>{user.name}</td>
                <td style={{ padding: '12px', fontSize: '11px', color: '#999' }}>{user.id}</td>
                <td style={{ padding: '12px', textAlign: 'center' }}>
                  <button
                    onClick={() => handleDelete(user.id, user.name)}
                    style={{ backgroundColor: '#dc3545', color: 'white', border: 'none', padding: '8px 15px', borderRadius: '4px', cursor: 'pointer', fontWeight: 'bold' }}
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
  );
};

export default Users;
