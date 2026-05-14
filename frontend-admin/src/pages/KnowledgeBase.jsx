import React, { useState, useEffect } from 'react';
import axios from 'axios';

const KnowledgeBase = () => {
  const [pdfFile, setPdfFile] = useState(null);
  const [documents, setDocuments] = useState([]);
  const [statusMsg, setStatusMsg] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  // Lấy danh sách tài liệu
  const fetchDocs = async () => {
    try {
      const res = await axios.get('http://localhost:8000/api/knowledge/documents');
      setDocuments(res.data.data);
    } catch (err) { console.error("Lỗi tải danh sách"); }
  };

  useEffect(() => { fetchDocs(); }, []);

  const handleUpload = async (e) => {
    e.preventDefault();
    if (!pdfFile) return alert("Yêu cầu chọn file PDF!");
    setIsLoading(true);
    setStatusMsg('Đang băm nhỏ tài liệu... ');
    
    const formData = new FormData();
    formData.append('file', pdfFile);
    try {
      await axios.post('http://localhost:8000/api/knowledge/upload', formData);
      setStatusMsg(`✅ Tải lên thành công!`);
      setPdfFile(null);
      fetchDocs();
    } catch (err) { setStatusMsg("❌ Lỗi tải lên!"); }
    setIsLoading(false);
  };

  const handleDelete = async (filename) => {
    if (window.confirm(`Xóa tri thức file ${filename}?`)) {
      await axios.delete(`http://localhost:8000/api/knowledge/documents/${filename}`);
      fetchDocs();
    }
  };

  return (
    <div style={{ padding: '20px', maxWidth: '800px', margin: '0 auto', fontFamily: 'sans-serif' }}>
      <h2>📚 Quản lý tài liệu (RAG Management)</h2>
      
      {/* Khu vực Upload */}
      <div style={{ border: '2px dashed #007bff', padding: '20px', borderRadius: '10px', marginBottom: '30px', textAlign: 'center' }}>
        <input type="file" accept=".pdf" onChange={e => setPdfFile(e.target.files[0])} disabled={isLoading} />
        <button onClick={handleUpload} disabled={isLoading} style={{ padding: '8px 20px', background: '#007bff', color: '#fff', border: 'none', borderRadius: '5px', cursor: 'pointer', marginLeft: '10px' }}>
          {isLoading ? 'Đang Ingest...' : 'Tải Lên PDF'}
        </button>
        {statusMsg && <p>{statusMsg}</p>}
      </div>

      {/* Bảng Quản lý */}
      <h3>📜 Danh sách tri thức đã nạp</h3>
      <table style={{ width: '100%', borderCollapse: 'collapse', boxShadow: '0 2px 10px rgba(0,0,0,0.1)' }}>
        <thead>
          <tr style={{ background: '#f4f4f4' }}>
            <th style={{ padding: '10px', textAlign: 'left' }}>Tên Tài Liệu</th>
            <th style={{ padding: '10px', textAlign: 'center' }}>Hành Động</th>
          </tr>
        </thead>
        <tbody>
          {documents.map((doc, index) => (
            <tr key={index} style={{ borderBottom: '1px solid #ddd' }}>
              <td style={{ padding: '10px' }}>{doc}</td>
              <td style={{ padding: '10px', textAlign: 'center' }}>
                <button onClick={() => handleDelete(doc)} style={{ color: 'red', border: 'none', background: 'none', cursor: 'pointer', marginRight: '15px' }}>🗑️ Xóa</button>
                <button onClick={() => alert("Chạy lại luồng Ingest cho " + doc)} style={{ color: '#007bff', border: 'none', background: 'none', cursor: 'pointer' }}>🔄 Tái Index</button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
};

export default KnowledgeBase;
