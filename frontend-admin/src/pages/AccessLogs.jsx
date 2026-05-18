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

  if (loading) return <div className="page"><p style={{ color: 'var(--text-dim)' }}>Đang tải lịch sử ra vào...</p></div>;

  return (
    <div className="page">
      <h2 className="page-title">📋 Lịch sử ra vào</h2>
      <div className="table-wrap">
        <table className="table">
          <thead>
            <tr>
              <th>Thời gian</th>
              <th>Nhân Viên</th>
              <th>Nhận diện</th>
              <th>Độ tin cậy</th>
              <th>Check-in</th>
            </tr>
          </thead>
          <tbody>
            {logs.length === 0 ? (
              <tr>
                <td colSpan="5" className="center" style={{ padding: '32px', color: 'var(--text-dim)' }}>
                  Chưa có bản ghi nào.
                </td>
              </tr>
            ) : (
              logs.map((log) => (
                <tr key={log.id}>
                  <td>{new Date(log.created_at).toLocaleString('vi-VN')}</td>
                  <td style={{ fontWeight: 500 }}>
                    {log.recognized ? `${log.employee_code} — ${log.employee_name}` : '—'}
                  </td>
                  <td>{log.recognized ? 'Có' : 'Không'}</td>
                  <td>{(Number(log.confidence) * 100).toFixed(1)}%</td>
                  <td className="center">{log.access_granted ? '✅' : '❌'}</td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
};

export default AccessLogs;
