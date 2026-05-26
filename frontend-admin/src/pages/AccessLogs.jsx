import React, { useEffect, useState, useMemo } from 'react';
import { Clock } from 'lucide-react';
import { api, authHeaders } from '../api';
import PageHeader from '../ui/PageHeader';

function StatusBadge({ isActive, recognized }) {
  if (!recognized) return null;
  return (isActive === true) ? (
    <span style={{ fontSize: 11, fontWeight: 700, padding: '2px 8px', borderRadius: 4, background: 'rgba(16,185,129,0.12)', color: '#059669', whiteSpace: 'nowrap' }}>
      Đang làm việc
    </span>
  ) : (
    <span style={{ fontSize: 11, fontWeight: 600, padding: '2px 8px', borderRadius: 4, background: 'var(--bg-dim,#f1f5f9)', color: 'var(--text-dim)', whiteSpace: 'nowrap' }}>
      Đã nghỉ việc
    </span>
  );
}

const AccessLogs = () => {
  const [logs, setLogs] = useState([]);
  const [loading, setLoading] = useState(true);

  // Draft — bound to inputs while user is editing
  const [draftFromDate, setDraftFromDate] = useState('');
  const [draftToDate, setDraftToDate]     = useState('');
  const [draftSearch, setDraftSearch]     = useState('');

  // Applied — used for table filtering, only updated on "Lọc"
  const [appliedFromDate, setAppliedFromDate] = useState('');
  const [appliedToDate, setAppliedToDate]     = useState('');
  const [appliedSearch, setAppliedSearch]     = useState('');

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

      if (appliedFromDate) {
        const from = new Date(appliedFromDate);
        from.setHours(0, 0, 0, 0);
        if (createdAt < from) return false;
      }

      if (appliedToDate) {
        const to = new Date(appliedToDate);
        to.setHours(23, 59, 59, 999);
        if (createdAt > to) return false;
      }

      if (appliedSearch.trim()) {
        const q = appliedSearch.trim().toLowerCase();
        const name = (log.employee_name || '').toLowerCase();
        const code = (log.employee_code || '').toLowerCase();
        if (!name.includes(q) && !code.includes(q)) return false;
      }

      return true;
    });
  }, [logs, appliedFromDate, appliedToDate, appliedSearch]);

  const handleApplyFilter = () => {
    setAppliedFromDate(draftFromDate);
    setAppliedToDate(draftToDate);
    setAppliedSearch(draftSearch);
    fetchLogs();
  };

  const handleReset = () => {
    setDraftFromDate(''); setAppliedFromDate('');
    setDraftToDate('');   setAppliedToDate('');
    setDraftSearch('');   setAppliedSearch('');
  };

  const hasPendingChanges =
    draftFromDate !== appliedFromDate ||
    draftToDate   !== appliedToDate   ||
    draftSearch   !== appliedSearch;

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
            value={draftFromDate}
            onChange={(e) => setDraftFromDate(e.target.value)}
          />
        </div>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
          <label style={{ fontSize: 12, fontWeight: 600, color: 'var(--text-dim)', textTransform: 'uppercase', letterSpacing: '0.06em' }}>Đến ngày</label>
          <input
            className="input"
            type="date"
            value={draftToDate}
            onChange={(e) => setDraftToDate(e.target.value)}
          />
        </div>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 4, flex: 1, minWidth: 180 }}>
          <label style={{ fontSize: 12, fontWeight: 600, color: 'var(--text-dim)', textTransform: 'uppercase', letterSpacing: '0.06em' }}>Tìm nhân viên</label>
          <input
            className="input"
            type="text"
            placeholder="Nhập tên hoặc mã nhân viên..."
            value={draftSearch}
            onChange={(e) => setDraftSearch(e.target.value)}
            onKeyDown={(e) => { if (e.key === 'Enter') handleApplyFilter(); }}
          />
        </div>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 6, alignSelf: 'flex-end' }}>
          <div style={{ display: 'flex', gap: 8 }}>
            <button className="btn btn-primary" onClick={handleApplyFilter}>Lọc</button>
            <button className="btn btn-secondary" onClick={handleReset}>Đặt lại</button>
          </div>
          {hasPendingChanges && (
            <span style={{ fontSize: 11, color: 'var(--text-dim)', textAlign: 'right' }}>
              Có thay đổi chưa áp dụng
            </span>
          )}
        </div>
      </div>

      <div className="table-wrap">
        <table className="table">
          <thead>
            <tr>
              <th>Thời gian</th>
              <th>Nhân Viên</th>
              <th>Trạng thái</th>
              <th>Nhận diện</th>
              <th>Độ tin cậy</th>
              <th>Check-in</th>
            </tr>
          </thead>
          <tbody>
            {filteredLogs.length === 0 ? (
              <tr>
                <td colSpan="6" className="center" style={{ padding: '32px', color: 'var(--text-dim)' }}>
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
                  <td><StatusBadge isActive={log.is_active} recognized={log.recognized} /></td>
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
