import React, { useState } from 'react';
import axios from 'axios';

const Enrollment = () => {
  // Các state để lưu dữ liệu người dùng nhập
  const [name, setName] = useState('');
  const [employeeId, setEmployeeId] = useState('');
  const [imageFile, setImageFile] = useState(null);
  const [previewUrl, setPreviewUrl] = useState(null);
  const [statusMsg, setStatusMsg] = useState('');

  // Hàm xử lý khi chọn ảnh
  const handleFileChange = (e) => {
    const file = e.target.files[0];
    if (file) {
      setImageFile(file);
      setPreviewUrl(URL.createObjectURL(file)); // Hiện ảnh xem trước
    }
  };

  // Hàm bắn dữ liệu xuống con API Python của mày
  const handleSubmit = async (e) => {
    e.preventDefault();
    setStatusMsg('Đang gửi ảnh cho AI xử lý...');

    // Đóng gói Dữ liệu + Ảnh vào 1 cái form
    const formData = new FormData();
    formData.append('name', name);
    formData.append('person_id', employeeId);
    formData.append('image', imageFile);

    try {
      // Bắn thẳng xuống cái API FastAPI ở cổng 8000
      const token = localStorage.getItem('adminToken');
      const response = await axios.post('http://localhost:8000/api/enroll/', formData, {
        headers: {
          'Content-Type': 'multipart/form-data',
          Authorization: `Bearer ${token}`,
        },
      });
      
      // Báo thành công
      setStatusMsg(`✅ Thành công: ${response.data.message}`);
      // Xóa form đi để nhập người khác
      setName('');
      setEmployeeId('');
      setImageFile(null);
      setPreviewUrl(null);
    } catch (error) {
      // Báo lỗi nếu con AI không thấy mặt hoặc server sập
      setStatusMsg(`❌ Lỗi: ${error.response?.data?.detail || error.message}`);
    }
  };

  return (
    <div style={{ padding: '20px', maxWidth: '500px', margin: '0 auto' }}>
      <h2>Đăng Ký Khuôn Mặt Nhân Viên Mới</h2>
      
      <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '15px' }}>
        
        {/* Ô nhập Mã Nhân Viên */}
        <div>
          <label>Mã Nhân Viên:</label>
          <input 
            type="text" 
            value={employeeId} 
            onChange={(e) => setEmployeeId(e.target.value)} 
            required 
            style={{ width: '100%', padding: '8px' }}
          />
        </div>

        {/* Ô nhập Tên */}
        <div>
          <label>Tên Nhân Viên:</label>
          <input 
            type="text" 
            value={name} 
            onChange={(e) => setName(e.target.value)} 
            required 
            style={{ width: '100%', padding: '8px' }}
          />
        </div>

        {/* Nút chọn file ảnh */}
        <div>
          <label>Chọn Ảnh Khuôn Mặt:</label>
          <input 
            type="file" 
            accept="image/*" 
            onChange={handleFileChange} 
            required 
            style={{ width: '100%', padding: '8px' }}
          />
        </div>

        {/* Hiển thị ảnh xem trước nếu đã chọn */}
        {previewUrl && (
          <div>
            <img src={previewUrl} alt="Preview" style={{ width: '150px', borderRadius: '8px' }} />
          </div>
        )}

        {/* Nút Submit */}
        <button type="submit" style={{ padding: '10px', backgroundColor: '#007bff', color: 'white', border: 'none', borderRadius: '4px', cursor: 'pointer' }}>
          Lưu Vào Hệ Thống
        </button>

      </form>

      {/* Hiển thị thông báo thành công / thất bại */}
      {statusMsg && <p style={{ marginTop: '20px', fontWeight: 'bold' }}>{statusMsg}</p>}
    </div>
  );
};

export default Enrollment;
