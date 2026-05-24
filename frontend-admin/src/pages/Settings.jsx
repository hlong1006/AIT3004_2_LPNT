import React, { useState, useEffect } from 'react';
import { Settings as SettingsIcon, Save } from 'lucide-react';
import { api, authHeaders } from '../api';
import PageHeader from '../ui/PageHeader';
import Button from '../ui/Button';

function thresholdColor(val) {
  const v = parseFloat(val);
  if (v < 0.5)   return '#ef4444';
  if (v <= 0.65) return '#f59e0b';
  return '#10b981';
}

const Settings = () => {
  const [threshold, setThreshold] = useState(0.5);
  const [livenessEnabled, setLivenessEnabled] = useState(true);

  useEffect(() => {
    if (!localStorage.getItem('adminToken')) {
      alert("Hãy đăng nhập để có thể xem!");
      window.location.href = '/login';
      return;
    }

    api
      .get('/api/admin/settings', {
        headers: authHeaders(),
      })
      .then((res) => {
        setThreshold(res.data.ai_threshold ?? 0.5);
        setLivenessEnabled(res.data.liveness_enabled ?? true);
      })
      .catch(() => null);
  }, []);

  const handleSave = async () => {
    try {
      await api.put(
        '/api/admin/settings',
        { ai_threshold: parseFloat(threshold), liveness_enabled: livenessEnabled },
        { headers: authHeaders() }
      );
      alert('Đã lưu cấu hình mới thành công!');
    } catch (error) {
      alert('Lỗi lưu cấu hình!');
    }
  };

  return (
    <div className="page-sm">
      <PageHeader icon={SettingsIcon} title="Cấu Hình Hệ Thống" />

      <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
        <div style={{ display: 'flex', alignItems: 'baseline', gap: 12 }}>
          <span style={{ fontSize: 15, fontWeight: 600 }}>Ngưỡng nhận diện</span>
          <span className="settings-value" style={{ color: thresholdColor(threshold), transition: 'color 0.15s' }}>{parseFloat(threshold).toFixed(2)}</span>
        </div>

        <p className="settings-hint">
          <strong>Số nhỏ:</strong> dễ nhận ra nhân viên hơn, nhưng dễ nhận nhầm người lạ.<br />
          <strong>Số lớn:</strong> kiểm tra kỹ hơn, có thể không nhận ra nhân viên nếu điều kiện ảnh không tốt.<br />
          <em>Mặc định an toàn: 0.75</em>
        </p>

        <input
          className="settings-slider"
          type="range"
          min="0.1" max="1.0" step="0.05"
          value={threshold}
          onChange={(e) => setThreshold(e.target.value)}
          style={{ accentColor: thresholdColor(threshold) }}
        />

        <label className="toggle-row">
          <input
            type="checkbox"
            checked={livenessEnabled}
            onChange={(e) => setLivenessEnabled(e.target.checked)}
          />
          Bật chống giả mạo (liveness)
        </label>

        <Button variant="primary" onClick={handleSave} style={{ marginTop: 20, alignSelf: 'flex-start', display: 'flex', alignItems: 'center', gap: 8 }}>
          <Save size={16} />
          Lưu Cài Đặt
        </Button>
      </div>
    </div>
  );
};

export default Settings;
