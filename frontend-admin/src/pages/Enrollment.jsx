import React, { useState } from 'react';
import axios from 'axios';
import CameraCapture from '../components/CameraCapture';
import { authHeaders, getApiBase } from '../api/client';
import './Enrollment.css';

const Enrollment = () => {
  const [name, setName] = useState('');
  const [employeeId, setEmployeeId] = useState('');
  const [mode, setMode] = useState('camera'); // 'camera' | 'file'
  const [fileList, setFileList] = useState([]);
  const [cameraFiles, setCameraFiles] = useState([]);
  const [statusMsg, setStatusMsg] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [cameraKey, setCameraKey] = useState(0);

  const handleFileChange = (e) => {
    const files = Array.from(e.target.files || []);
    setFileList(files.slice(0, 10));
  };

  const getImagesToSubmit = () => {
    if (mode === 'camera') {
      return cameraFiles;
    }
    return fileList;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const images = getImagesToSubmit();

    if (images.length === 0) {
      setStatusMsg('❌ Cần ít nhất 1 ảnh khuôn mặt (chụp camera hoặc tải file lên)');
      return;
    }

    setSubmitting(true);
    setStatusMsg('Đang gửi ảnh cho AI xử lý...');

    const formData = new FormData();
    formData.append('name', name);
    formData.append('person_id', employeeId);
    images.forEach((file) => formData.append('images', file));

    try {
      const response = await axios.post(`${getApiBase()}/api/enroll/`, formData, {
        headers: {
          ...authHeaders(),
        },
      });

      setStatusMsg(`✅ Thành công: ${response.data.message}`);
      setName('');
      setEmployeeId('');
      setFileList([]);
      setCameraFiles([]);
      setCameraKey((k) => k + 1);
    } catch (error) {
      const detail = error.response?.data?.detail;
      const message =
        typeof detail === 'string'
          ? detail
          : detail?.detail || JSON.stringify(detail) || error.message;
      setStatusMsg(`❌ Lỗi: ${message}`);
    } finally {
      setSubmitting(false);
    }
  };

  const previewFiles = mode === 'file' ? fileList : [];

  return (
    <div className="enroll-page">
      <h2>Đăng ký khuôn mặt nhân viên</h2>
      <p className="enroll-subtitle">
        Đăng ký bằng webcam hoặc tải ảnh — sau đó dùng trang nhận diện để kiểm tra.
      </p>

      <div className="mode-tabs">
        <button
          type="button"
          className={mode === 'camera' ? 'tab active' : 'tab'}
          onClick={() => setMode('camera')}
        >
          Chụp bằng camera
        </button>
        <button
          type="button"
          className={mode === 'file' ? 'tab active' : 'tab'}
          onClick={() => setMode('file')}
        >
          Tải ảnh lên
        </button>
      </div>

      <form onSubmit={handleSubmit} className="enroll-form">
        <div className="form-row">
          <label htmlFor="employeeId">Mã nhân viên</label>
          <input
            id="employeeId"
            type="text"
            value={employeeId}
            onChange={(e) => setEmployeeId(e.target.value)}
            required
            placeholder="VD: NV001"
          />
        </div>

        <div className="form-row">
          <label htmlFor="name">Tên nhân viên</label>
          <input
            id="name"
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            required
            placeholder="Nguyễn Văn A"
          />
        </div>

        <div className="capture-section">
          {mode === 'camera' ? (
            <CameraCapture key={cameraKey} onChange={setCameraFiles} disabled={submitting} />
          ) : (
            <div className="file-upload">
              <label htmlFor="images">Chọn ảnh (1–10, JPEG/PNG)</label>
              <input
                id="images"
                type="file"
                accept="image/jpeg,image/png"
                multiple
                onChange={handleFileChange}
              />
              {previewFiles.length > 0 && (
                <p className="file-count">Đã chọn {previewFiles.length} ảnh</p>
              )}
            </div>
          )}
        </div>

        <button type="submit" className="btn-submit" disabled={submitting}>
          {submitting ? 'Đang xử lý...' : 'Lưu vào hệ thống'}
        </button>
      </form>

      {statusMsg && <p className="status-msg">{statusMsg}</p>}
    </div>
  );
};

export default Enrollment;
