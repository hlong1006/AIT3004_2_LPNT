import React, { useEffect, useState } from 'react';
import axios from 'axios';

const AccessLogs = () => {
  const [logs, setLogs] = useState([]);
  const [loading, setLoading] = useState(true);

  const fetchLogs = async () => {
    try {
      const token = localStorage.getItem('adminToken');
      const response = await axios.get('http://localhost:8000/api/admin/logs?limit=100', {
        headers: { Authorization: `Bearer ${token}` },
      });
      setLogs(response.data);
    } catch (error) {
      console.error('Lỗi tải logs', error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchLogs();
  }, []);

  if (loading) return <h3>Đang tải lịch sử ra vào...</h3>;

  return (
    <div style={{ padding: '20px', maxWidth: '1000px', margin: '0 auto', fontFamily: 'sans-serif' }}>
      <h2>📜 Lịch sử ra vào</h2>
      <table style={{ width: '100%', borderCollapse: 'collapse', marginTop: '20px' }}>
        <thead>
          <tr style={{ backgroundColor: '#f2f2f2' }}>
            <th style={{ padding: '10px', textAlign: 'left' }}>Thời gian</th>
            <th style={{ padding: '10px', textAlign: 'left' }}>Person ID</th>
            <th style={{ padding: '10px', textAlign: 'left' }}>Nhận diện</th>
            <th style={{ padding: '10px', textAlign: 'left' }}>Độ tin cậy</th>
            <th style={{ padding: '10px', textAlign: 'left' }}>Camera</th>
            <th style={{ padding: '10px', textAlign: 'left' }}>Mở cửa</th>
          </tr>
        </thead>
        <tbody>
          {logs.map((log) => (
            <tr key={log.id} style={{ borderBottom: '1px solid #ddd' }}>
              <td style={{ padding: '10px' }}>{new Date(log.created_at).toLocaleString()}</td>
              <td style={{ padding: '10px' }}>{log.person_id || '-'}</td>
              <td style={{ padding: '10px' }}>{log.recognized ? 'Có' : 'Không'}</td>
              <td style={{ padding: '10px' }}>{(Number(log.confidence) * 100).toFixed(1)}%</td>
              <td style={{ padding: '10px' }}>{log.camera_id}</td>
              <td style={{ padding: '10px' }}>{log.access_granted ? '✅' : '❌'}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
};

export default AccessLogs;