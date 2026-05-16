import React, { useState } from 'react';
import GuidedEnrollmentCapture from '../components/GuidedEnrollmentCapture';
import { api } from '../api/client';
import './Enrollment.css';

const Enrollment = () => {
  const [wizardStep, setWizardStep] = useState(1);
  const [name, setName] = useState('');
  const [employeeId, setEmployeeId] = useState('');
  const [mode, setMode] = useState('camera');
  const [fileList, setFileList] = useState([]);
  const [cameraFiles, setCameraFiles] = useState([]);
  const [statusMsg, setStatusMsg] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [cameraKey, setCameraKey] = useState(0);

  const handleFileChange = (e) => {
    const files = Array.from(e.target.files || []);
    setFileList(files.slice(0, 10));
  };

  const getImagesToSubmit = () => (mode === 'camera' ? cameraFiles : fileList);

  const canGoToScan = name.trim() && employeeId.trim();
  const scanComplete = cameraFiles.length >= 3;

  const handleSubmit = async (e) => {
    e.preventDefault();
    const images = getImagesToSubmit();

    if (images.length === 0) {
      setStatusMsg('❌ Cần ít nhất 1 ảnh khuôn mặt');
      return;
    }

    setSubmitting(true);
    setStatusMsg('Đang gửi ảnh cho AI xử lý...');

    const formData = new FormData();
    formData.append('name', name);
    formData.append('person_id', employeeId);
    images.forEach((file) => formData.append('images', file));

    try {
      const response = await api.post('/api/enroll/', formData, {
        transformRequest: [
          (data, headers) => {
            if (headers) {
              delete headers['Content-Type'];
            }
            return data;
          },
        ],
      });

      setStatusMsg(`✅ Thành công: ${response.data.message}`);
      setName('');
      setEmployeeId('');
      setFileList([]);
      setCameraFiles([]);
      setCameraKey((k) => k + 1);
      setWizardStep(1);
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

  return (
    <div className="enroll-page">
      <h2>Đăng ký khuôn mặt nhân viên</h2>
      <p className="enroll-subtitle">
        Quy trình 3 bước: nhập thông tin → quét mặt tự động → lưu hệ thống
      </p>

      <ol className="wizard-steps">
        <li className={wizardStep === 1 ? 'active' : wizardStep > 1 ? 'done' : ''}>Thông tin</li>
        <li className={wizardStep === 2 ? 'active' : wizardStep > 2 ? 'done' : ''}>Quét khuôn mặt</li>
        <li className={wizardStep === 3 ? 'active' : ''}>Lưu</li>
      </ol>

      <form onSubmit={handleSubmit} className="enroll-form">
        {wizardStep === 1 && (
          <div className="wizard-panel">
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
            <button
              type="button"
              className="btn-submit"
              disabled={!canGoToScan}
              onClick={() => setWizardStep(2)}
            >
              Tiếp theo — Quét khuôn mặt
            </button>
          </div>
        )}

        {wizardStep === 2 && (
          <div className="wizard-panel">
            <div className="mode-tabs">
              <button
                type="button"
                className={mode === 'camera' ? 'tab active' : 'tab'}
                onClick={() => setMode('camera')}
              >
                Quét tự động (khuyên dùng)
              </button>
              <button
                type="button"
                className={mode === 'file' ? 'tab active' : 'tab'}
                onClick={() => setMode('file')}
              >
                Tải ảnh thủ công
              </button>
            </div>

            <div className="capture-section">
              {mode === 'camera' ? (
                <GuidedEnrollmentCapture
                  key={cameraKey}
                  onChange={setCameraFiles}
                  disabled={submitting}
                />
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
                  {fileList.length > 0 && (
                    <p className="file-count">Đã chọn {fileList.length} ảnh</p>
                  )}
                </div>
              )}
            </div>

            <div className="wizard-nav">
              <button type="button" className="btn btn-secondary" onClick={() => setWizardStep(1)}>
                Quay lại
              </button>
              <button
                type="button"
                className="btn-submit"
                disabled={
                  mode === 'camera'
                    ? cameraFiles.length === 0
                    : fileList.length === 0
                }
                onClick={() => setWizardStep(3)}
              >
                {mode === 'camera' && !scanComplete
                  ? `Tiếp tục (${cameraFiles.length}/3 ảnh)`
                  : 'Tiếp theo — Xác nhận'}
              </button>
            </div>
          </div>
        )}

        {wizardStep === 3 && (
          <div className="wizard-panel confirm-panel">
            <h3>Xác nhận đăng ký</h3>
            <p>
              <strong>{name}</strong> — Mã <strong>{employeeId}</strong>
            </p>
            <p>
              Số ảnh khuôn mặt: <strong>{getImagesToSubmit().length}</strong>
            </p>
            <div className="wizard-nav">
              <button type="button" className="btn btn-secondary" onClick={() => setWizardStep(2)}>
                Quay lại quét
              </button>
              <button type="submit" className="btn-submit" disabled={submitting}>
                {submitting ? 'Đang xử lý...' : 'Lưu vào hệ thống'}
              </button>
            </div>
          </div>
        )}
      </form>

      {statusMsg && <p className="status-msg">{statusMsg}</p>}
    </div>
  );
};

export default Enrollment;
