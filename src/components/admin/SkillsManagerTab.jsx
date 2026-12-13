import { useMemo, useState } from 'react';
import {
  AlertCircle,
  ArrowDown,
  ArrowUp,
  CheckCircle2,
  Edit3,
  FolderPlus,
  Plus,
  Trash2,
} from 'lucide-react';
import { usePortfolio } from '../../context/PortfolioContext';
import {
  deleteCategoryRecord,
  deleteTechnologyRecord,
  saveCategoryRecord,
  saveTechnologyRecord,
  swapCategoryOrder,
  swapTechnologyOrder,
} from '../../services/portfolioService';

const ICON_OPTIONS = ['Code2', 'Server', 'Wrench', 'Sparkles', 'Cpu', 'Database', 'Globe', 'Terminal', 'BrainCircuit'];
const ACCENT_OPTIONS = ['lime', 'teal', 'chrome'];

export default function SkillsManagerTab({ onNotify }) {
  const { skillCategories, refreshPortfolio, isSupabaseConfigured } = usePortfolio();

  const sortedCategories = useMemo(
    () =>
      [...skillCategories].sort(
        (a, b) => (Number(a.displayOrder) || 0) - (Number(b.displayOrder) || 0)
      ),
    [skillCategories]
  );

  const [catFormOpen, setCatFormOpen] = useState(false);
  const [editingCat, setEditingCat] = useState(null);
  const [catForm, setCatForm] = useState({
    name: '',
    description: '',
    icon: 'Code2',
    accent: 'lime',
    displayOrder: 1,
  });

  const [techFormOpen, setTechFormOpen] = useState(false);
  const [editingTech, setEditingTech] = useState(null);
  const [techForm, setTechForm] = useState({
    name: '',
    categoryId: '',
    icon: '',
    description: '',
    displayOrder: 1,
  });

  const [busy, setBusy] = useState(false);
  const [confirmTarget, setConfirmTarget] = useState(null);
  const [feedback, setFeedback] = useState({ type: '', message: '' });

  const openNewCategory = () => {
    setEditingCat(null);
    setCatForm({
      name: '',
      description: '',
      icon: 'Code2',
      accent: 'lime',
      displayOrder: sortedCategories.length + 1,
    });
    setCatFormOpen(true);
    setTechFormOpen(false);
    setFeedback({ type: '', message: '' });
  };

  const openEditCategory = (cat) => {
    const resolvedAccent = ACCENT_OPTIONS.includes(cat.accent) ? cat.accent : 'lime';
    setEditingCat(cat);
    setCatForm({
      name: cat.title || '',
      description: cat.description || '',
      icon: cat.iconName || cat.icon || 'Code2',
      accent: resolvedAccent,
      displayOrder: Number(cat.displayOrder) || 1,
    });
    setCatFormOpen(true);
    setTechFormOpen(false);
    setFeedback({ type: '', message: '' });
  };

  const handleSaveCategory = async (e) => {
    e.preventDefault();
    if (!catForm.name.trim()) {
      setFeedback({ type: 'error', message: 'Category name is required.' });
      return;
    }
    setBusy(true);
    setFeedback({ type: '', message: '' });
    try {
      const payload = {
        name: catForm.name.trim(),
        description: catForm.description.trim(),
        icon: catForm.icon,
        accent: catForm.accent,
        displayOrder: Number(catForm.displayOrder) || 0,
      };
      await saveCategoryRecord(payload, editingCat?.dbId || null);
      await refreshPortfolio();
      setCatFormOpen(false);
      setEditingCat(null);
      setFeedback({ type: 'success', message: `Category "${payload.name}" saved cleanly.` });
      onNotify?.(`Saved category "${payload.name}".`);
    } catch (err) {
      setFeedback({ type: 'error', message: err?.message || 'Failed to save category.' });
    } finally {
      setBusy(false);
    }
  };

  const openNewTech = (defaultCategoryDbId = '') => {
    const firstDbCat = sortedCategories.find((c) => c.dbId);
    const chosenCatId = defaultCategoryDbId || firstDbCat?.dbId || '';
    const cat = sortedCategories.find((c) => c.dbId === chosenCatId);
    const currentItems = cat?.skillItems || [];

    setEditingTech(null);
    setTechForm({
      name: '',
      categoryId: chosenCatId,
      icon: '',
      description: '',
      displayOrder: currentItems.length + 1,
    });
    setTechFormOpen(true);
    setCatFormOpen(false);
    setFeedback({ type: '', message: '' });
  };

  const openEditTech = (tech, categoryDbId) => {
    setEditingTech(tech);
    setTechForm({
      name: tech.name || '',
      categoryId: tech.categoryId || categoryDbId || '',
      icon: tech.icon || '',
      description: tech.description || '',
      displayOrder: Number(tech.displayOrder) || 1,
    });
    setTechFormOpen(true);
    setCatFormOpen(false);
    setFeedback({ type: '', message: '' });
  };

  const handleSaveTech = async (e) => {
    e.preventDefault();
    if (!techForm.name.trim()) {
      setFeedback({ type: 'error', message: 'Technology name is required.' });
      return;
    }
    if (!techForm.categoryId) {
      setFeedback({
        type: 'error',
        message: 'Select a valid Supabase category before saving.',
      });
      return;
    }
    setBusy(true);
    setFeedback({ type: '', message: '' });
    try {
      const payload = {
        name: techForm.name.trim(),
        categoryId: techForm.categoryId,
        icon: techForm.icon.trim(),
        description: techForm.description.trim(),
        displayOrder: Number(techForm.displayOrder) || 0,
      };
      await saveTechnologyRecord(payload, editingTech?.dbId || null);
      await refreshPortfolio();
      setTechFormOpen(false);
      setEditingTech(null);
      setFeedback({ type: 'success', message: `Technology "${payload.name}" saved cleanly.` });
      onNotify?.(`Saved technology "${payload.name}".`);
    } catch (err) {
      setFeedback({ type: 'error', message: err?.message || 'Failed to save technology.' });
    } finally {
      setBusy(false);
    }
  };

  const handleMoveCategory = async (idx, delta) => {
    const target = idx + delta;
    if (target < 0 || target >= sortedCategories.length) return;
    setBusy(true);
    setFeedback({ type: '', message: '' });
    try {
      await swapCategoryOrder(sortedCategories, idx, target);
      await refreshPortfolio();
      onNotify?.('Category order updated.');
    } catch (err) {
      setFeedback({ type: 'error', message: err?.message || 'Failed to reorder categories.' });
    } finally {
      setBusy(false);
    }
  };

  const handleMoveTech = async (cat, idx, delta) => {
    const items = [...(cat.skillItems || [])].sort(
      (a, b) => (Number(a.displayOrder) || 0) - (Number(b.displayOrder) || 0)
    );
    const target = idx + delta;
    if (target < 0 || target >= items.length) return;
    setBusy(true);
    setFeedback({ type: '', message: '' });
    try {
      await swapTechnologyOrder(items, idx, target);
      await refreshPortfolio();
      onNotify?.('Technology order updated.');
    } catch (err) {
      setFeedback({ type: 'error', message: err?.message || 'Failed to reorder technology.' });
    } finally {
      setBusy(false);
    }
  };

  const handleConfirmDelete = async () => {
    if (!confirmTarget) return;
    setBusy(true);
    setFeedback({ type: '', message: '' });
    try {
      if (confirmTarget.kind === 'category') {
        await deleteCategoryRecord(confirmTarget.id);
        onNotify?.(`Deleted category "${confirmTarget.label}".`);
      } else {
        await deleteTechnologyRecord(confirmTarget.id);
        onNotify?.(`Deleted technology "${confirmTarget.label}".`);
      }
      await refreshPortfolio();
      setConfirmTarget(null);
      setFeedback({ type: 'success', message: 'Record deleted cleanly.' });
    } catch (err) {
      setFeedback({ type: 'error', message: err?.message || 'Delete failed.' });
    } finally {
      setBusy(false);
    }
  };

  const persistedCategories = sortedCategories.filter((c) => Boolean(c.dbId));

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
      {!isSupabaseConfigured && (
        <div className="admin-banner admin-banner--warn">
          <AlertCircle size={18} style={{ flexShrink: 0, marginTop: 2 }} />
          <span>Supabase is not configured. Fallback categories & technologies are shown below.</span>
        </div>
      )}

      {feedback.message && (
        <div className={`admin-banner admin-banner--${feedback.type === 'error' ? 'error' : 'success'}`}>
          {feedback.type === 'error' ? <AlertCircle size={17} /> : <CheckCircle2 size={17} />}
          <span>{feedback.message}</span>
        </div>
      )}

      <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: 10 }}>
        <p className="admin-row__meta">
          Manage categories, reorder pills, or move items between categories.
        </p>
        <div style={{ display: 'flex', gap: 8 }}>
          <button
            type="button"
            className="admin-btn admin-btn--secondary"
            onClick={openNewCategory}
            disabled={!isSupabaseConfigured || busy}
          >
            <FolderPlus size={15} />
            <span>Add Category</span>
          </button>
          <button
            type="button"
            className="admin-btn admin-btn--primary"
            onClick={() => openNewTech()}
            disabled={!isSupabaseConfigured || busy || persistedCategories.length === 0}
          >
            <Plus size={15} />
            <span>Add Technology</span>
          </button>
        </div>
      </div>

      {catFormOpen && (
        <form onSubmit={handleSaveCategory} className="admin-panel-card">
          <strong>{editingCat?.dbId ? `Edit Category: ${editingCat.title}` : 'New Skill Category'}</strong>
          <div className="admin-form-grid">
            <div className="admin-field">
              <label className="admin-label" htmlFor="cat-name">Category Name *</label>
              <input
                id="cat-name"
                className="admin-input"
                value={catForm.name}
                onChange={(e) => setCatForm((p) => ({ ...p, name: e.target.value }))}
                required
              />
            </div>

            <div className="admin-field">
              <label className="admin-label" htmlFor="cat-icon">Icon</label>
              <select
                id="cat-icon"
                className="admin-select"
                value={catForm.icon}
                onChange={(e) => setCatForm((p) => ({ ...p, icon: e.target.value }))}
              >
                {ICON_OPTIONS.map((ic) => (
                  <option key={ic} value={ic}>{ic}</option>
                ))}
              </select>
            </div>

            <div className="admin-field">
              <label className="admin-label" htmlFor="cat-accent">Accent Style</label>
              <select
                id="cat-accent"
                className="admin-select"
                value={catForm.accent}
                onChange={(e) => setCatForm((p) => ({ ...p, accent: e.target.value }))}
              >
                {ACCENT_OPTIONS.map((ac) => (
                  <option key={ac} value={ac}>{ac}</option>
                ))}
              </select>
            </div>

            <div className="admin-field">
              <label className="admin-label" htmlFor="cat-order">Display Order</label>
              <input
                id="cat-order"
                type="number"
                className="admin-input"
                value={catForm.displayOrder}
                onChange={(e) => setCatForm((p) => ({ ...p, displayOrder: e.target.value }))}
              />
            </div>

            <div className="admin-field admin-field--full">
              <label className="admin-label" htmlFor="cat-desc">Description</label>
              <textarea
                id="cat-desc"
                className="admin-textarea"
                value={catForm.description}
                onChange={(e) => setCatForm((p) => ({ ...p, description: e.target.value }))}
              />
            </div>
          </div>

          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8 }}>
            <button
              type="button"
              className="admin-btn admin-btn--secondary"
              onClick={() => setCatFormOpen(false)}
              disabled={busy}
            >
              Cancel
            </button>
            <button type="submit" className="admin-btn admin-btn--primary" disabled={busy}>
              {busy ? 'Saving...' : 'Save Category'}
            </button>
          </div>
        </form>
      )}

      {techFormOpen && (
        <form onSubmit={handleSaveTech} className="admin-panel-card">
          <strong>{editingTech?.dbId ? `Edit Technology: ${editingTech.name}` : 'New Technology'}</strong>
          <div className="admin-form-grid">
            <div className="admin-field">
              <label className="admin-label" htmlFor="tech-name">Technology Name *</label>
              <input
                id="tech-name"
                className="admin-input"
                value={techForm.name}
                onChange={(e) => setTechForm((p) => ({ ...p, name: e.target.value }))}
                required
              />
            </div>

            <div className="admin-field">
              <label className="admin-label" htmlFor="tech-cat">Category *</label>
              <select
                id="tech-cat"
                className="admin-select"
                value={techForm.categoryId}
                onChange={(e) => setTechForm((p) => ({ ...p, categoryId: e.target.value }))}
                required
              >
                {persistedCategories.map((c) => (
                  <option key={c.dbId} value={c.dbId}>{c.title}</option>
                ))}
              </select>
            </div>

            <div className="admin-field">
              <label className="admin-label" htmlFor="tech-icon">Badge / Short Icon Label (Optional)</label>
              <input
                id="tech-icon"
                className="admin-input"
                value={techForm.icon}
                onChange={(e) => setTechForm((p) => ({ ...p, icon: e.target.value }))}
              />
            </div>

            <div className="admin-field">
              <label className="admin-label" htmlFor="tech-order">Display Order</label>
              <input
                id="tech-order"
                type="number"
                className="admin-input"
                value={techForm.displayOrder}
                onChange={(e) => setTechForm((p) => ({ ...p, displayOrder: e.target.value }))}
              />
            </div>

            <div className="admin-field admin-field--full">
              <label className="admin-label" htmlFor="tech-desc">Description (Optional)</label>
              <input
                id="tech-desc"
                className="admin-input"
                value={techForm.description}
                onChange={(e) => setTechForm((p) => ({ ...p, description: e.target.value }))}
              />
            </div>
          </div>

          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8 }}>
            <button
              type="button"
              className="admin-btn admin-btn--secondary"
              onClick={() => setTechFormOpen(false)}
              disabled={busy}
            >
              Cancel
            </button>
            <button type="submit" className="admin-btn admin-btn--primary" disabled={busy}>
              {busy ? 'Saving...' : 'Save Technology'}
            </button>
          </div>
        </form>
      )}

      {confirmTarget && (
        <div className="admin-panel-card" style={{ borderColor: 'rgba(244,63,94,0.45)' }}>
          <strong style={{ color: '#fecdd3' }}>
            Delete {confirmTarget.kind}: &ldquo;{confirmTarget.label}&rdquo;?
          </strong>
          <p className="admin-row__meta">
            {confirmTarget.kind === 'category'
              ? 'Deleting a category also removes technologies inside it.'
              : 'This removes the technology chip from your public Skills matrix.'}
          </p>
          <div style={{ display: 'flex', gap: 8 }}>
            <button
              type="button"
              className="admin-btn admin-btn--danger"
              onClick={handleConfirmDelete}
              disabled={busy}
            >
              Yes, Delete
            </button>
            <button
              type="button"
              className="admin-btn admin-btn--secondary"
              onClick={() => setConfirmTarget(null)}
              disabled={busy}
            >
              Cancel
            </button>
          </div>
        </div>
      )}

      <div style={{ display: 'flex', flexDirection: 'column', gap: '0.85rem' }}>
        {sortedCategories.map((cat, catIdx) => {
          const items = [...(cat.skillItems || [])].sort(
            (a, b) => (Number(a.displayOrder) || 0) - (Number(b.displayOrder) || 0)
          );
          return (
            <div key={cat.dbId || cat.id} className="admin-panel-card">
              <div className="admin-row" style={{ background: 'transparent', border: 'none', padding: 0 }}>
                <div className="admin-row__main">
                  <div className="admin-row__title">{cat.title}</div>
                  <div className="admin-row__meta">{cat.description}</div>
                </div>
                <div className="admin-row__actions">
                  <button
                    type="button"
                    className="admin-icon-btn"
                    onClick={() => handleMoveCategory(catIdx, -1)}
                    disabled={catIdx === 0 || busy || !cat.dbId || !isSupabaseConfigured}
                    title="Move category up"
                  >
                    <ArrowUp size={13} />
                  </button>
                  <button
                    type="button"
                    className="admin-icon-btn"
                    onClick={() => handleMoveCategory(catIdx, 1)}
                    disabled={catIdx === sortedCategories.length - 1 || busy || !cat.dbId || !isSupabaseConfigured}
                    title="Move category down"
                  >
                    <ArrowDown size={13} />
                  </button>
                  <button
                    type="button"
                    className="admin-icon-btn"
                    onClick={() => openNewTech(cat.dbId)}
                    disabled={busy || !cat.dbId || !isSupabaseConfigured}
                  >
                    <Plus size={13} />
                    <span>Item</span>
                  </button>
                  <button
                    type="button"
                    className="admin-icon-btn"
                    onClick={() => openEditCategory(cat)}
                    disabled={busy || !cat.dbId || !isSupabaseConfigured}
                  >
                    <Edit3 size={13} />
                  </button>
                  <button
                    type="button"
                    className="admin-icon-btn admin-icon-btn--danger"
                    onClick={() =>
                      setConfirmTarget({ kind: 'category', id: cat.dbId, label: cat.title })
                    }
                    disabled={busy || !cat.dbId || !isSupabaseConfigured}
                  >
                    <Trash2 size={13} />
                  </button>
                </div>
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.4rem', marginTop: 4 }}>
                {items.map((tech, tIdx) => (
                  <div key={tech.id || tech.name} className="admin-row">
                    <div className="admin-row__main">
                      <span className="admin-row__title" style={{ fontSize: '0.86rem' }}>
                        {tech.name}
                      </span>
                      {tech.description && (
                        <div className="admin-row__meta">{tech.description}</div>
                      )}
                    </div>
                    <div className="admin-row__actions">
                      <button
                        type="button"
                        className="admin-icon-btn"
                        onClick={() => handleMoveTech(cat, tIdx, -1)}
                        disabled={tIdx === 0 || busy || !tech.dbId || !isSupabaseConfigured}
                        title="Move up"
                      >
                        <ArrowUp size={12} />
                      </button>
                      <button
                        type="button"
                        className="admin-icon-btn"
                        onClick={() => handleMoveTech(cat, tIdx, 1)}
                        disabled={tIdx === items.length - 1 || busy || !tech.dbId || !isSupabaseConfigured}
                        title="Move down"
                      >
                        <ArrowDown size={12} />
                      </button>
                      <button
                        type="button"
                        className="admin-icon-btn"
                        onClick={() => openEditTech(tech, cat.dbId)}
                        disabled={busy || !tech.dbId || !isSupabaseConfigured}
                      >
                        <Edit3 size={12} />
                      </button>
                      <button
                        type="button"
                        className="admin-icon-btn admin-icon-btn--danger"
                        onClick={() =>
                          setConfirmTarget({ kind: 'technology', id: tech.dbId, label: tech.name })
                        }
                        disabled={busy || !tech.dbId || !isSupabaseConfigured}
                      >
                        <Trash2 size={12} />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
