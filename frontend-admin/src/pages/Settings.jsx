import React, { useState, useEffect } from 'react';
import axios from 'axios';

const Settings = () => {
  const [threshold, setThreshold] = useState(0.5);
  const [livenessEnabled, setLivenessEnabled] = useState(true);

  useEffect(() => {
    // 🛡️ BẢO MẬT: Kiểm tra xem có vé (Token) chưa? Chưa có thì cút ra ngoài!
    if (!localStorage.getItem('adminToken')) {
      alert("Hãy đăng nhập để có thể xem!");
      window.location.href = '/login';
      return;
    }

    // Nếu có vé rồi thì tải thông số về
    const token = localStorage.getItem('adminToken');
    axios
      .get('http://localhost:8000/api/admin/settings', {
        headers: { Authorization: `Bearer ${token}` },
      })
      .then((res) => {
        setThreshold(res.data.ai_threshold ?? 0.5);
        setLivenessEnabled(res.data.liveness_enabled ?? true);
      })
      .catch(() => null);
  }, []);

  const handleSave = async () => {
    try {
      const token = localStorage.getItem('adminToken');
      await axios.put(
        'http://localhost:8000/api/admin/settings',
        { ai_threshold: parseFloat(threshold), liveness_enabled: livenessEnabled },
        { headers: { Authorization: `Bearer ${token}` } }
      );
      alert('Đã lưu cấu hình mới thành công!');
    } catch (error) {
      alert('Lỗi lưu cấu hình!');
    }
  };

  return (
    <div style={{ padding: '20px', maxWidth: '500px', margin: '0 auto', fontFamily: 'sans-serif' }}>
      <h2>⚙️ Cấu Hình Hệ Thống</h2>
      
      <div style={{ border: '1px solid #ccc', padding: '20px', borderRadius: '8px', backgroundColor: '#f9f9f9' }}>
        <label style={{ fontSize: '18px' }}><b>Ngưỡng Threshold: <span style={{ color: 'red' }}>{threshold}</span> </b></label>
        
        <p style={{ fontSize: '13px', color: 'gray', marginTop: '10px' }}>
          * <b>Số nhỏ:</b> Máy dễ nhận ra nhân viên hơn, nhưng coi chừng nhận nhầm người lạ.<br/>
          * <b>Số lớn:</b> Khắt khe hơn, soi từng lỗ chân lông mới mở cửa.<br/>
          <i>Mặc định an toàn: 0.6</i>
        </p>
        
        {/* Thanh trượt */}
        <input 
          type="range" 
          min="0.1" max="1.0" step="0.05" 
          value={threshold} 
          onChange={(e) => setThreshold(e.target.value)} 
          style={{ width: '100%', cursor: 'pointer', marginTop: '15px' }}
        />
        <label style={{ display: 'flex', gap: '8px', marginTop: '16px' }}>
          <input
            type="checkbox"
            checked={livenessEnabled}
            onChange={(e) => setLivenessEnabled(e.target.checked)}
          />
          Bật chống giả mạo (liveness)
        </label>
        
        <button onClick={handleSave} style={{ marginTop: '20px', padding: '10px 20px', background: '#007bff', color: '#fff', border: 'none', borderRadius: '4px', cursor: 'pointer', fontWeight: 'bold' }}>
          💾 Lưu Cài Đặt
        </button>
      </div>
    </div>
  );
};

export default Settings;
