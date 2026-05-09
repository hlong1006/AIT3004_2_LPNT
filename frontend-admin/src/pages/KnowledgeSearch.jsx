import React, { useState } from 'react';
import axios from 'axios';

const KnowledgeSearch = () => {
  const [query, setQuery] = useState('');
  const [answer, setAnswer] = useState('');
  const [loading, setLoading] = useState(false);

  const handleAsk = async () => {
    if (!query) return;
    setLoading(true);
    try {
      const res = await axios.get(`http://localhost:8000/api/knowledge/ask?question=${query}`);
      setAnswer(res.data.answer);
    } catch (err) { setAnswer("Lỗi khi hỏi AI!"); }
    setLoading(false);
  };

  return (
    <div style={{ padding: '20px', maxWidth: '600px', margin: '0 auto', textAlign: 'center' }}>
      <h2>🤖 TRỢ LÝ TRI THỨC</h2>
      <input 
        type="text" 
        placeholder="Nhập câu hỏi về quy định công ty..." 
        value={query} 
        onChange={e => setQuery(e.target.value)}
        style={{ width: '80%', padding: '10px', borderRadius: '5px', border: '1px solid #ccc' }}
      />
      <button onClick={handleAsk} style={{ padding: '10px 20px', marginLeft: '10px', background: '#28a745', color: '#fff', border: 'none', borderRadius: '5px' }}>
        {loading ? 'Đang tìm...' : 'Hỏi AI'}
      </button>

      {answer && (
        <div style={{ marginTop: '30px', padding: '20px', background: '#f0f9ff', borderRadius: '10px', textAlign: 'left', borderLeft: '5px solid #007bff' }}>
          <strong>Phản hồi từ tri thức nạp:</strong>
          <p>{answer}</p>
        </div>
      )}
    </div>
  );
};

export default KnowledgeSearch;
