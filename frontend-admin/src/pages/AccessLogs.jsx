import React, { useEffect, useState, useMemo } from 'react';
import { Clock } from 'lucide-react';
import { api, authHeaders } from '../api';
import PageHeader from '../ui/PageHeader';

const AccessLogs = () => {
  const [logs, setLogs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');
  const [nameSearch, setNameSearch] = useState('');

  const fetchLogs = async () => {
    try {
      const response = await api.get('/api/admin/logs?limit=100', {
        headers: authHeaders(),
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

  const filteredLogs = useMemo(() => {
    return logs.filter((log) => {
      const createdAt = new Date(log.created_at);

      if (dateFrom) {
        const from = new Date(dateFrom);
        from.setHours(0, 0, 0, 0);
        if (createdAt < from) return false;
      }

      if (dateTo) {
        const to = new Date(dateTo);
        to.setHours(23, 59, 59, 999);
        if (createdAt > to) return false;
      }

      if (nameSearch.trim()) {
        const q = nameSearch.trim().toLowerCase();
        const name = (log.employee_name || '').toLowerCase();
        const code = (log.employee_code || '').toLowerCase();
        if (!name.includes(q) && !code.includes(q)) return false;
      }

      return true;
    });
  }, [logs, dateFrom, dateTo, nameSearch]);

  const handleReset = () => {
    setDateFrom('');
    setDateTo('');
    setNameSearch('');
  };

  if (loading) return <div className="page"><p style={{ color: 'var(--text-dim)' }}>Đang tải lịch sử ra vào...</p></div>;

  return (
    <div className="page">
      <PageHeader icon={Clock} title="Lịch Sử Ra Vào" subtitle={`${filteredLogs.length} / ${logs.length} bản ghi`} />

      <div className="card" style={{ display: 'flex', flexWrap: 'wrap', gap: 12, alignItems: 'flex-end', marginBottom: 16 }}>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
          <label style={{ fontSize: 12, fontWeight: 600, color: 'var(--text-dim)', textTransform: 'uppercase', letterSpacing: '0.06em' }}>Từ ngày</label>
          <input
            className="input"
            type="date"
            value={dateFrom}
            onChange={(e) => setDateFrom(e.target.value)}
          />
        </div>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
          <label style={{ fontSize: 12, fontWeight: 600, color: 'var(--text-dim)', textTransform: 'uppercase', letterSpacing: '0.06em' }}>Đến ngày</label>
          <input
            className="input"
            type="date"
            value={dateTo}
            onChange={(e) => setDateTo(e.target.value)}
          />
        </div>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 4, flex: 1, minWidth: 180 }}>
          <label style={{ fontSize: 12, fontWeight: 600, color: 'var(--text-dim)', textTransform: 'uppercase', letterSpacing: '0.06em' }}>Tìm theo tên nhân viên</label>
          <input
            className="input"
            type="text"
            placeholder="Nhập tên hoặc mã nhân viên..."
            value={nameSearch}
            onChange={(e) => setNameSearch(e.target.value)}
          />
        </div>
        <button className="btn btn-secondary" onClick={handleReset}>Đặt lại</button>
      </div>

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
            {filteredLogs.length === 0 ? (
              <tr>
                <td colSpan="5" className="center" style={{ padding: '32px', color: 'var(--text-dim)' }}>
                  {logs.length === 0 ? 'Chưa có bản ghi nào.' : 'Không có bản ghi nào khớp với bộ lọc.'}
                </td>
              </tr>
            ) : (
              filteredLogs.map((log) => (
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
