import { useMemo, useState } from 'react';
import {
  AlertCircle,
  ArrowDown,
  ArrowUp,
  CheckCircle2,
  Edit3,
  ImagePlus,
  Plus,
  Trash2,
} from 'lucide-react';
import { usePortfolio } from '../../context/PortfolioContext';
import {
  deleteProjectRecord,
  saveProjectRecord,
  swapProjectOrder,
  uploadProjectMediaImage,
} from '../../services/portfolioService';

const EMPTY_FORM = {
  title: '',
  shortDescription: '',
  detailedDescription: '',
  category: 'Web Engineering',
  status: 'completed',
  role: '',
  technologiesText: '',
  toolsUsedText: '',
  featuresText: '',
  highlightsText: '',
  hardwareSpecsText: '',
  softwareSpecsText: '',
  challengesText: '',
  githubUrl: '',
  sourceCodeUrl: '',
  liveUrl: '',
  documentationUrl: '',
  videoUrl: '',
  thumbnailPath: '',
  galleryPaths: [],
  externalReferences: [],
  isPlaceholderEntry: false,
  displayOrder: 0,
};

function splitList(value) {
  return String(value || '')
    .split(/[\n,]+/)
    .map((s) => s.trim())
    .filter(Boolean);
}

function splitLines(value) {
  return String(value || '')
    .split('\n')
    .map((s) => s.trim())
    .filter(Boolean);
}

export default function ProjectsManagerTab({ onNotify }) {
  const { projects, refreshPortfolio, isSupabaseConfigured } = usePortfolio();

  const sortedProjects = useMemo(
    () =>
      [...projects].sort(
        (a, b) => (Number(a.displayOrder) || 0) - (Number(b.displayOrder) || 0)
      ),
    [projects]
  );

  const [editingProject, setEditingProject] = useState(null);
  const [formOpen, setFormOpen] = useState(false);
  const [form, setForm] = useState(EMPTY_FORM);
  const [busy, setBusy] = useState(false);
  const [uploadingMedia, setUploadingMedia] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(null);
  const [deleteTitleInput, setDeleteTitleInput] = useState('');
  const [feedback, setFeedback] = useState({ type: '', message: '' });

  const openCreate = () => {
    setEditingProject(null);
    setForm({
      ...EMPTY_FORM,
      displayOrder: sortedProjects.length + 1,
    });
    setFormOpen(true);
    setFeedback({ type: '', message: '' });
  };

  const openEdit = (project) => {
    setEditingProject(project);
    setForm({
      title: project.title || '',
      shortDescription: project.description || '',
      detailedDescription: project.detailedDescription || '',
      category: project.category || 'Web Engineering',
      status: project.status || 'completed',
      role: project.role || '',
      technologiesText: (project.technologies || []).join(', '),
      toolsUsedText: (project.toolsUsed || []).join(', '),
      featuresText: (project.features || []).join('\n'),
      highlightsText: (project.highlights || []).join('\n'),
      hardwareSpecsText: (project.hardwareSpecs || []).join('\n'),
      softwareSpecsText: (project.softwareSpecs || []).join('\n'),
      challengesText: (project.challenges || []).join('\n'),
      githubUrl: project.rawGithubUrl ?? project.githubUrl ?? '',
      sourceCodeUrl: project.rawSourceCodeUrl ?? project.sourceCodeUrl ?? '',
      liveUrl: project.rawLiveUrl ?? project.liveUrl ?? '',
      documentationUrl: project.rawDocumentationUrl ?? project.documentationUrl ?? '',
      videoUrl: project.video || '',
      thumbnailPath: project.thumbnailPath || '',
      galleryPaths: Array.isArray(project.rawGalleryPaths)
        ? project.rawGalleryPaths
        : Array.isArray(project.galleryPaths)
          ? project.galleryPaths
          : [],
      externalReferences: Array.isArray(project.externalReferences)
        ? project.externalReferences
        : [],
      isPlaceholderEntry: Boolean(project.isPlaceholderEntry),
      displayOrder: Number(project.displayOrder) || 1,
    });
    setFormOpen(true);
    setFeedback({ type: '', message: '' });
  };

  const handleImageUpload = async (e, targetField) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingMedia(true);
    setFeedback({ type: '', message: '' });
    try {
      const storedPath = await uploadProjectMediaImage(file);
      if (targetField === 'thumbnail') {
        setForm((prev) => ({ ...prev, thumbnailPath: storedPath }));
      } else {
        setForm((prev) => ({
          ...prev,
          galleryPaths: [...prev.galleryPaths, storedPath],
        }));
      }
      setFeedback({ type: 'success', message: 'Image uploaded safely to Supabase Storage.' });
    } catch (err) {
      setFeedback({ type: 'error', message: err?.message || 'Image upload failed.' });
    } finally {
      setUploadingMedia(false);
    }
  };

  const handleSave = async (e) => {
    e.preventDefault();
    if (!form.title.trim()) {
      setFeedback({ type: 'error', message: 'Project title is required.' });
      return;
    }
    if (!form.shortDescription.trim()) {
      setFeedback({ type: 'error', message: 'Short description is required.' });
      return;
    }

    setBusy(true);
    setFeedback({ type: '', message: '' });

    try {
      const payload = {
        title: form.title.trim(),
        shortDescription: form.shortDescription.trim(),
        detailedDescription: form.detailedDescription.trim(),
        category: form.category.trim() || 'Web Engineering',
        thumbnailPath: form.thumbnailPath || null,
        galleryPaths: form.galleryPaths,
        technologies: splitList(form.technologiesText),
        toolsUsed: splitList(form.toolsUsedText),
        features: splitLines(form.featuresText),
        role: form.role.trim(),
        highlights: splitLines(form.highlightsText),
        hardwareSpecs: splitLines(form.hardwareSpecsText),
        softwareSpecs: splitLines(form.softwareSpecsText),
        challenges: splitLines(form.challengesText),
        githubUrl: form.githubUrl.trim(),
        sourceCodeUrl: form.sourceCodeUrl.trim(),
        liveUrl: form.liveUrl.trim(),
        documentationUrl: form.documentationUrl.trim(),
        videoUrl: form.videoUrl.trim(),
        externalReferences: form.externalReferences,
        status: form.status,
        isPlaceholderEntry: form.isPlaceholderEntry,
        displayOrder: Number(form.displayOrder) || 0,
      };

      const editingDbId = editingProject?.dbId || null;
      await saveProjectRecord(payload, editingDbId);
      await refreshPortfolio();
      setFormOpen(false);
      setEditingProject(null);
      setFeedback({
        type: 'success',
        message: `Project "${payload.title}" saved cleanly.`,
      });
      onNotify?.(`Saved project "${payload.title}".`);
    } catch (err) {
      setFeedback({
        type: 'error',
        message: err?.message || 'Failed to save project.',
      });
    } finally {
      setBusy(false);
    }
  };

  const handleMove = async (index, delta) => {
    const target = index + delta;
    if (target < 0 || target >= sortedProjects.length) return;
    const targetA = sortedProjects[index];
    const targetB = sortedProjects[target];
    if (!targetA.dbId || !targetB.dbId) {
      setFeedback({
        type: 'error',
        message: 'Seed projects into Supabase before reordering persisted records.',
      });
      return;
    }
    setBusy(true);
    setFeedback({ type: '', message: '' });
    try {
      await swapProjectOrder(sortedProjects, index, target);
      await refreshPortfolio();
      onNotify?.('Project order updated.');
    } catch (err) {
      setFeedback({ type: 'error', message: err?.message || 'Reorder failed.' });
    } finally {
      setBusy(false);
    }
  };

  const handleConfirmDelete = async () => {
    if (!confirmDelete) return;
    if (deleteTitleInput.trim() !== confirmDelete.title.trim()) {
      setFeedback({
        type: 'error',
        message: 'Type the exact project title to confirm permanent deletion.',
      });
      return;
    }
    setBusy(true);
    setFeedback({ type: '', message: '' });
    try {
      await deleteProjectRecord(confirmDelete);
      await refreshPortfolio();
      setConfirmDelete(null);
      setDeleteTitleInput('');
      setFeedback({ type: 'success', message: 'Project deleted cleanly.' });
      onNotify?.(`Removed project "${confirmDelete.title}".`);
    } catch (err) {
      setFeedback({ type: 'error', message: err?.message || 'Delete failed.' });
    } finally {
      setBusy(false);
    }
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
      {!isSupabaseConfigured && (
        <div className="admin-banner admin-banner--warn">
          <AlertCircle size={18} style={{ flexShrink: 0, marginTop: 2 }} />
          <span>Supabase is not configured. Read-only fallback projects are shown below.</span>
        </div>
      )}

      {feedback.message && (
        <div className={`admin-banner admin-banner--${feedback.type === 'error' ? 'error' : 'success'}`}>
          {feedback.type === 'error' ? <AlertCircle size={17} /> : <CheckCircle2 size={17} />}
          <span>{feedback.message}</span>
        </div>
      )}

      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12 }}>
        <p className="admin-row__meta">
          Status options control dynamic placement and automatic Upcoming Build slot visibility.
        </p>
        <button
          type="button"
          className="admin-btn admin-btn--primary"
          onClick={openCreate}
          disabled={!isSupabaseConfigured || busy}
        >
          <Plus size={15} />
          <span>Add Project</span>
        </button>
      </div>

      {formOpen && (
        <form onSubmit={handleSave} className="admin-panel-card">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <strong style={{ fontSize: '0.96rem' }}>
              {editingProject?.dbId ? `Edit: ${editingProject.title}` : 'Create New Project'}
            </strong>
            <button
              type="button"
              className="admin-icon-btn"
              onClick={() => setFormOpen(false)}
              disabled={busy}
            >
              Cancel
            </button>
          </div>

          <div className="admin-form-grid">
            <div className="admin-field">
              <label className="admin-label" htmlFor="proj-title">Title *</label>
              <input
                id="proj-title"
                className="admin-input"
                value={form.title}
                onChange={(e) => setForm((p) => ({ ...p, title: e.target.value }))}
                required
              />
            </div>

            <div className="admin-field">
              <label className="admin-label" htmlFor="proj-category">Category *</label>
              <input
                id="proj-category"
                className="admin-input"
                value={form.category}
                onChange={(e) => setForm((p) => ({ ...p, category: e.target.value }))}
                required
              />
            </div>

            <div className="admin-field">
              <label className="admin-label" htmlFor="proj-status">Status *</label>
              <select
                id="proj-status"
                className="admin-select"
                value={form.status}
                onChange={(e) => setForm((p) => ({ ...p, status: e.target.value }))}
              >
                <option value="completed">Completed</option>
                <option value="ongoing">Ongoing</option>
                <option value="upcoming">Upcoming</option>
              </select>
            </div>

            <div className="admin-field">
              <label className="admin-label" htmlFor="proj-role">Role</label>
              <input
                id="proj-role"
                className="admin-input"
                placeholder="e.g., Full-Stack Developer & Designer"
                value={form.role}
                onChange={(e) => setForm((p) => ({ ...p, role: e.target.value }))}
              />
            </div>

            <div className="admin-field admin-field--full">
              <label className="admin-label" htmlFor="proj-short">Short Summary Description *</label>
              <textarea
                id="proj-short"
                className="admin-textarea"
                value={form.shortDescription}
                onChange={(e) => setForm((p) => ({ ...p, shortDescription: e.target.value }))}
                required
              />
            </div>

            <div className="admin-field admin-field--full">
              <label className="admin-label" htmlFor="proj-detail">Detailed Description (Optional)</label>
              <textarea
                id="proj-detail"
                className="admin-textarea"
                value={form.detailedDescription}
                onChange={(e) => setForm((p) => ({ ...p, detailedDescription: e.target.value }))}
              />
            </div>

            <div className="admin-field">
              <label className="admin-label" htmlFor="proj-tech">Technologies (comma-separated)</label>
              <input
                id="proj-tech"
                className="admin-input"
                placeholder="React.js, Supabase, GSAP"
                value={form.technologiesText}
                onChange={(e) => setForm((p) => ({ ...p, technologiesText: e.target.value }))}
              />
            </div>

            <div className="admin-field">
              <label className="admin-label" htmlFor="proj-tools">Tools Used (comma-separated)</label>
              <input
                id="proj-tools"
                className="admin-input"
                placeholder="VS Code, Vite, Blender"
                value={form.toolsUsedText}
                onChange={(e) => setForm((p) => ({ ...p, toolsUsedText: e.target.value }))}
              />
            </div>

            <div className="admin-field">
              <label className="admin-label" htmlFor="proj-highlights">Key Highlights (one per line)</label>
              <textarea
                id="proj-highlights"
                className="admin-textarea"
                value={form.highlightsText}
                onChange={(e) => setForm((p) => ({ ...p, highlightsText: e.target.value }))}
              />
            </div>

            <div className="admin-field">
              <label className="admin-label" htmlFor="proj-features">Core Features (one per line)</label>
              <textarea
                id="proj-features"
                className="admin-textarea"
                value={form.featuresText}
                onChange={(e) => setForm((p) => ({ ...p, featuresText: e.target.value }))}
              />
            </div>

            <div className="admin-field">
              <label className="admin-label" htmlFor="proj-github">GitHub URL</label>
              <input
                id="proj-github"
                type="url"
                className="admin-input"
                placeholder="https://github.com/..."
                value={form.githubUrl}
                onChange={(e) => setForm((p) => ({ ...p, githubUrl: e.target.value }))}
              />
            </div>

            <div className="admin-field">
              <label className="admin-label" htmlFor="proj-live">Live Demo URL</label>
              <input
                id="proj-live"
                type="url"
                className="admin-input"
                placeholder="https://..."
                value={form.liveUrl}
                onChange={(e) => setForm((p) => ({ ...p, liveUrl: e.target.value }))}
              />
            </div>

              <div className="admin-field">
              <label className="admin-label" htmlFor="proj-source">View Source Code URL</label>
              <input
                id="proj-source"
                type="url"
                className="admin-input"
                placeholder="https://github.com/..."
                value={form.sourceCodeUrl}
                onChange={(e) => setForm((p) => ({ ...p, sourceCodeUrl: e.target.value }))}
              />
            </div>

            <div className="admin-field">
              <label className="admin-label" htmlFor="proj-doc">Documentation URL</label>
              <input
                id="proj-doc"
                type="url"
                className="admin-input"
                placeholder="https://..."
                value={form.documentationUrl}
                onChange={(e) => setForm((p) => ({ ...p, documentationUrl: e.target.value }))}
              />
            </div>

            <div className="admin-field">
              <label className="admin-label" htmlFor="proj-video">Video Path / URL</label>
              <input
                id="proj-video"
                className="admin-input"
                placeholder="/videos/lego-ev3-robot.mp4"
                value={form.videoUrl}
                onChange={(e) => setForm((p) => ({ ...p, videoUrl: e.target.value }))}
              />
            </div>

            <div className="admin-field">
              <label className="admin-label" htmlFor="proj-thumb-file">Thumbnail Image Upload (PNG/JPG/WEBP)</label>
              <input
                id="proj-thumb-file"
                type="file"
                accept="image/png,image/jpeg,image/webp"
                className="admin-input"
                disabled={uploadingMedia || busy}
                onChange={(e) => handleImageUpload(e, 'thumbnail')}
              />
              {form.thumbnailPath && (
                <span className="admin-row__meta">Stored: {form.thumbnailPath}</span>
              )}
            </div>

            <div className="admin-field">
              <label className="admin-label" htmlFor="proj-gallery-file">Add Gallery Image</label>
              <input
                id="proj-gallery-file"
                type="file"
                accept="image/png,image/jpeg,image/webp"
                className="admin-input"
                disabled={uploadingMedia || busy}
                onChange={(e) => handleImageUpload(e, 'gallery')}
              />
              {form.galleryPaths.length > 0 && (
                <span className="admin-row__meta">
                  {form.galleryPaths.length} gallery image(s) attached
                </span>
              )}
            </div>
          </div>

          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10 }}>
            <button
              type="button"
              className="admin-btn admin-btn--secondary"
              onClick={() => setFormOpen(false)}
              disabled={busy}
            >
              Cancel
            </button>
            <button
              type="submit"
              className="admin-btn admin-btn--primary"
              disabled={busy || uploadingMedia}
            >
              <ImagePlus size={15} />
              <span>{busy ? 'Saving...' : 'Save Project'}</span>
            </button>
          </div>
        </form>
      )}

      {confirmDelete && (
        <div className="admin-panel-card" style={{ borderColor: 'rgba(244,63,94,0.45)' }}>
          <strong style={{ color: '#fecdd3' }}>Confirm Permanent Deletion</strong>
          <p className="admin-row__meta">
            Type <strong>{confirmDelete.title}</strong> below to permanently delete this project.
          </p>
          <input
            type="text"
            className="admin-input"
            placeholder="Exact project title"
            value={deleteTitleInput}
            onChange={(e) => setDeleteTitleInput(e.target.value)}
            disabled={busy}
          />
          <div style={{ display: 'flex', gap: 8 }}>
            <button
              type="button"
              className="admin-btn admin-btn--danger"
              onClick={handleConfirmDelete}
              disabled={busy}
            >
              Confirm Delete
            </button>
            <button
              type="button"
              className="admin-btn admin-btn--secondary"
              onClick={() => {
                setConfirmDelete(null);
                setDeleteTitleInput('');
              }}
              disabled={busy}
            >
              Cancel
            </button>
          </div>
        </div>
      )}

      <div style={{ display: 'flex', flexDirection: 'column', gap: '0.55rem' }}>
        {sortedProjects.map((proj, idx) => (
          <div key={proj.dbId || proj.id} className="admin-row">
            <div className="admin-row__main">
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                <span className="admin-row__title">{proj.title}</span>
                <span className={`admin-status-pill admin-status-pill--${proj.status || 'completed'}`}>
                  {proj.status || 'completed'}
                </span>
              </div>
              <div className="admin-row__meta" style={{ marginTop: 3 }}>
                {proj.category} • Order #{idx + 1} {!proj.dbId ? '• Fallback seed item' : ''}
              </div>
            </div>
            <div className="admin-row__actions">
              <button
                type="button"
                className="admin-icon-btn"
                title="Move up"
                onClick={() => handleMove(idx, -1)}
                disabled={idx === 0 || busy || !isSupabaseConfigured}
              >
                <ArrowUp size={13} />
              </button>
              <button
                type="button"
                className="admin-icon-btn"
                title="Move down"
                onClick={() => handleMove(idx, 1)}
                disabled={idx === sortedProjects.length - 1 || busy || !isSupabaseConfigured}
              >
                <ArrowDown size={13} />
              </button>
              <button
                type="button"
                className="admin-icon-btn"
                onClick={() => openEdit(proj)}
                disabled={busy || !isSupabaseConfigured}
              >
                <Edit3 size={13} />
                <span>Edit</span>
              </button>
              {!proj.isPlaceholderEntry && (
                <button
                  type="button"
                  className="admin-icon-btn admin-icon-btn--danger"
                  onClick={() => {
                    setConfirmDelete(proj);
                    setDeleteTitleInput('');
                  }}
                  disabled={busy || !proj.dbId || !isSupabaseConfigured}
                >
                  <Trash2 size={13} />
                </button>
              )}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
