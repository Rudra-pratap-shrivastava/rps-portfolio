import { useEffect, useRef, useState } from 'react';
import { AlertCircle, CheckCircle2, FileText, Trash2, Upload } from 'lucide-react';
import { usePortfolio } from '../../context/PortfolioContext';
import {
  deleteActiveResume,
  uploadAndActivateResume,
  validatePdfFile,
} from '../../services/portfolioService';

export default function ResumeManagerTab({ onNotify, initialIntent = null }) {
  const { resume, refreshPortfolio } = usePortfolio();
  const fileInputRef = useRef(null);

  const [selectedFile, setSelectedFile] = useState(null);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [busy, setBusy] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [feedback, setFeedback] = useState({ type: '', message: '' });

  useEffect(() => {
    if (initialIntent === 'delete' && resume.isAvailable && resume.id && resume.id !== 'local-default') {
      setConfirmDelete(true);
    } else if (initialIntent === 'update') {
      setConfirmDelete(false);
      window.setTimeout(() => fileInputRef.current?.focus(), 60);
    }
  }, [initialIntent, resume.id, resume.isAvailable]);

  const handleFileChange = async (e) => {
    const file = e.target.files?.[0] || null;
    setFeedback({ type: '', message: '' });
    if (!file) {
      setSelectedFile(null);
      return;
    }
    try {
      await validatePdfFile(file);
      setSelectedFile(file);
    } catch (err) {
      setSelectedFile(null);
      setFeedback({ type: 'error', message: err.message });
    }
  };

  const handleUpload = async (e) => {
    e.preventDefault();
    if (!selectedFile) {
      setFeedback({ type: 'error', message: 'Please select a valid PDF file first.' });
      return;
    }
    setBusy(true);
    setUploadProgress(5);
    setFeedback({ type: '', message: '' });

    try {
      await uploadAndActivateResume(selectedFile, setUploadProgress);
      await refreshPortfolio();
      setSelectedFile(null);
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
      setFeedback({
        type: 'success',
        message: 'New resume PDF uploaded, verified, and published cleanly.',
      });
      onNotify?.('Portfolio resume updated successfully.');
    } catch (err) {
      setFeedback({
        type: 'error',
        message: err?.message || 'Upload failed. Existing active resume was kept safe.',
      });
    } finally {
      setBusy(false);
    }
  };

  const handleConfirmDelete = async () => {
    setBusy(true);
    setFeedback({ type: '', message: '' });
    try {
      await deleteActiveResume(resume);
      await refreshPortfolio();
      setConfirmDelete(false);
      setFeedback({
        type: 'success',
        message: 'Resume removed. Public button now displays an unavailable state.',
      });
      onNotify?.('Active resume deleted cleanly.');
    } catch (err) {
      setFeedback({ type: 'error', message: err?.message || 'Failed to delete resume.' });
    } finally {
      setBusy(false);
    }
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
      <div className="admin-panel-card">
        <div className="admin-row">
          <div className="admin-row__main">
            <div className="admin-row__title" style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <FileText size={16} color="#bfff00" />
              <span>
                {resume.isAvailable
                  ? resume.originalFilename || 'Active Resume PDF'
                  : 'No Resume Currently Active'}
              </span>
            </div>
            <p className="admin-row__meta" style={{ marginTop: 4 }}>
              {!resume.isAvailable
                ? 'Visitors currently see a "Resume Unavailable" notice.'
                : resume.id === 'local-default'
                  ? 'Baseline static PDF active until replaced via Supabase Storage upload.'
                  : `Uploaded ${resume.uploadedAt ? new Date(resume.uploadedAt).toLocaleString() : ''}`}
            </p>
          </div>

          {resume.isAvailable && resume.id && resume.id !== 'local-default' && (
            <button
              type="button"
              className="admin-btn admin-btn--danger"
              disabled={busy}
              onClick={() => setConfirmDelete((prev) => !prev)}
            >
              <Trash2 size={15} />
              <span>Delete Resume</span>
            </button>
          )}
        </div>

        {confirmDelete && (
          <div className="admin-banner admin-banner--error" role="alert" style={{ flexDirection: 'column' }}>
            <div>
              <strong>Confirm Resume Deletion:</strong>{' '}
              <code>{resume.originalFilename}</code>
              <p style={{ marginTop: 4 }}>
                Deleting this file removes the PDF from Supabase Storage and changes the public portfolio button to an unavailable state.
              </p>
            </div>
            <div style={{ display: 'flex', gap: '0.5rem', marginTop: 4 }}>
              <button
                type="button"
                className="admin-btn admin-btn--danger"
                disabled={busy}
                onClick={handleConfirmDelete}
              >
                {busy ? 'Deleting...' : 'Yes, Delete Permanently'}
              </button>
              <button
                type="button"
                className="admin-btn admin-btn--secondary"
                disabled={busy}
                onClick={() => setConfirmDelete(false)}
              >
                Cancel
              </button>
            </div>
          </div>
        )}
      </div>

      <form onSubmit={handleUpload} className="admin-panel-card">
        <h3 className="admin-row__title">Upload / Replace Resume PDF</h3>
        <p className="admin-row__meta">
          Maximum size: 10 MB • PDF only • Active resume is only replaced after upload and metadata succeed.
        </p>

        <div className="admin-field">
          <label htmlFor="admin-resume-file" className="admin-label">
            Select PDF Document
          </label>
          <input
            ref={fileInputRef}
            id="admin-resume-file"
            type="file"
            accept="application/pdf,.pdf"
            onChange={handleFileChange}
            className="admin-input"
          />
        </div>

        {selectedFile && (
          <div className="admin-row__meta" style={{ color: '#bfff00' }}>
            Selected: {selectedFile.name} ({(selectedFile.size / 1024).toFixed(1)} KB)
          </div>
        )}

        {busy && uploadProgress > 0 && (
          <div className="admin-progress" aria-label={`Upload progress ${uploadProgress}%`}>
            <div className="admin-progress__fill" style={{ width: `${uploadProgress}%` }} />
          </div>
        )}

        {feedback.message && (
          <div
            className={`admin-banner ${
              feedback.type === 'error' ? 'admin-banner--error' : 'admin-banner--success'
            }`}
            role={feedback.type === 'error' ? 'alert' : 'status'}
          >
            {feedback.type === 'error' ? <AlertCircle size={16} /> : <CheckCircle2 size={16} />}
            <span>{feedback.message}</span>
          </div>
        )}

        <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
          <button
            type="submit"
            className="admin-btn admin-btn--primary"
            disabled={busy || !selectedFile}
          >
            <Upload size={15} />
            <span>{busy ? 'Uploading...' : 'Upload & Publish Resume'}</span>
          </button>
        </div>
      </form>
    </div>
  );
}
