import { useMemo, useState } from 'react';
import {
  AlertCircle,
  ArrowDown,
  ArrowUp,
  CheckCircle2,
  Edit3,
  Plus,
  Trash2,
} from 'lucide-react';
import { usePortfolio } from '../../context/PortfolioContext';
import {
  deleteLearningGoalRecord,
  saveLearningGoalRecord,
  swapLearningGoalOrder,
} from '../../services/portfolioService';

export default function GoalsManagerTab({ onNotify }) {
  const { learningGoals, refreshPortfolio, isSupabaseConfigured } = usePortfolio();

  const sortedGoals = useMemo(
    () =>
      [...learningGoals].sort(
        (a, b) => (Number(a.displayOrder) || 0) - (Number(b.displayOrder) || 0)
      ),
    [learningGoals]
  );

  const [formOpen, setFormOpen] = useState(false);
  const [editingGoal, setEditingGoal] = useState(null);
  const [form, setForm] = useState({
    title: '',
    description: '',
    category: 'Engineering',
    displayOrder: 1,
  });
  const [busy, setBusy] = useState(false);
  const [confirmGoal, setConfirmGoal] = useState(null);
  const [feedback, setFeedback] = useState({ type: '', message: '' });

  const openCreate = () => {
    setEditingGoal(null);
    setForm({
      title: '',
      description: '',
      category: 'Engineering',
      displayOrder: sortedGoals.length + 1,
    });
    setFormOpen(true);
    setFeedback({ type: '', message: '' });
  };

  const openEdit = (goal) => {
    setEditingGoal(goal);
    setForm({
      title: goal.title || '',
      description: goal.description || '',
      category: goal.category || 'Engineering',
      displayOrder: Number(goal.displayOrder) || 1,
    });
    setFormOpen(true);
    setFeedback({ type: '', message: '' });
  };

  const handleSave = async (e) => {
    e.preventDefault();
    if (!form.title.trim()) {
      setFeedback({ type: 'error', message: 'Learning goal title is required.' });
      return;
    }
    setBusy(true);
    setFeedback({ type: '', message: '' });
    try {
      const payload = {
        title: form.title.trim(),
        description: form.description.trim(),
        category: form.category.trim() || 'Engineering',
        displayOrder: Number(form.displayOrder) || 0,
      };
      await saveLearningGoalRecord(payload, editingGoal?.dbId || null);
      await refreshPortfolio();
      setFormOpen(false);
      setEditingGoal(null);
      setFeedback({ type: 'success', message: `Goal "${payload.title}" saved cleanly.` });
      onNotify?.(`Saved learning goal "${payload.title}".`);
    } catch (err) {
      setFeedback({ type: 'error', message: err?.message || 'Failed to save goal.' });
    } finally {
      setBusy(false);
    }
  };

  const handleMove = async (idx, delta) => {
    const target = idx + delta;
    if (target < 0 || target >= sortedGoals.length) return;
    setBusy(true);
    setFeedback({ type: '', message: '' });
    try {
      await swapLearningGoalOrder(sortedGoals, idx, target);
      await refreshPortfolio();
      onNotify?.('Learning goals order updated.');
    } catch (err) {
      setFeedback({ type: 'error', message: err?.message || 'Failed to reorder goals.' });
    } finally {
      setBusy(false);
    }
  };

  const handleConfirmDelete = async () => {
    if (!confirmGoal?.dbId) return;
    setBusy(true);
    setFeedback({ type: '', message: '' });
    try {
      await deleteLearningGoalRecord(confirmGoal.dbId);
      await refreshPortfolio();
      setConfirmGoal(null);
      setFeedback({ type: 'success', message: 'Learning goal deleted.' });
      onNotify?.(`Removed goal "${confirmGoal.title}".`);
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
          <span>Supabase is not configured. Fallback Current Learning Goals are shown below.</span>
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
          Controls the Current Learning Goals card inside the About section.
        </p>
        <button
          type="button"
          className="admin-btn admin-btn--primary"
          onClick={openCreate}
          disabled={!isSupabaseConfigured || busy}
        >
          <Plus size={15} />
          <span>Add Goal</span>
        </button>
      </div>

      {formOpen && (
        <form onSubmit={handleSave} className="admin-panel-card">
          <strong>{editingGoal?.dbId ? `Edit Goal: ${editingGoal.title}` : 'New Learning Goal'}</strong>
          <div className="admin-form-grid">
            <div className="admin-field admin-field--full">
              <label className="admin-label" htmlFor="goal-title">Goal Title *</label>
              <input
                id="goal-title"
                className="admin-input"
                value={form.title}
                onChange={(e) => setForm((p) => ({ ...p, title: e.target.value }))}
                required
              />
            </div>

            <div className="admin-field">
              <label className="admin-label" htmlFor="goal-cat">Category Tag</label>
              <input
                id="goal-cat"
                className="admin-input"
                value={form.category}
                onChange={(e) => setForm((p) => ({ ...p, category: e.target.value }))}
              />
            </div>

            <div className="admin-field">
              <label className="admin-label" htmlFor="goal-order">Display Order</label>
              <input
                id="goal-order"
                type="number"
                className="admin-input"
                value={form.displayOrder}
                onChange={(e) => setForm((p) => ({ ...p, displayOrder: e.target.value }))}
              />
            </div>

            <div className="admin-field admin-field--full">
              <label className="admin-label" htmlFor="goal-desc">Optional Notes</label>
              <textarea
                id="goal-desc"
                className="admin-textarea"
                value={form.description}
                onChange={(e) => setForm((p) => ({ ...p, description: e.target.value }))}
              />
            </div>
          </div>

          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8 }}>
            <button
              type="button"
              className="admin-btn admin-btn--secondary"
              onClick={() => setFormOpen(false)}
              disabled={busy}
            >
              Cancel
            </button>
            <button type="submit" className="admin-btn admin-btn--primary" disabled={busy}>
              {busy ? 'Saving...' : 'Save Goal'}
            </button>
          </div>
        </form>
      )}

      {confirmGoal && (
        <div className="admin-panel-card" style={{ borderColor: 'rgba(244,63,94,0.45)' }}>
          <strong style={{ color: '#fecdd3' }}>Delete Goal: &ldquo;{confirmGoal.title}&rdquo;?</strong>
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
              onClick={() => setConfirmGoal(null)}
              disabled={busy}
            >
              Cancel
            </button>
          </div>
        </div>
      )}

      <div style={{ display: 'flex', flexDirection: 'column', gap: '0.55rem' }}>
        {sortedGoals.map((goal, idx) => (
          <div key={goal.dbId || goal.id || goal.title} className="admin-row">
            <div className="admin-row__main">
              <div className="admin-row__title">{goal.title}</div>
              <div className="admin-row__meta">
                {goal.category || 'Engineering'} • Order #{idx + 1}
              </div>
            </div>
            <div className="admin-row__actions">
              <button
                type="button"
                className="admin-icon-btn"
                onClick={() => handleMove(idx, -1)}
                disabled={idx === 0 || busy || !goal.dbId || !isSupabaseConfigured}
              >
                <ArrowUp size={13} />
              </button>
              <button
                type="button"
                className="admin-icon-btn"
                onClick={() => handleMove(idx, 1)}
                disabled={idx === sortedGoals.length - 1 || busy || !goal.dbId || !isSupabaseConfigured}
              >
                <ArrowDown size={13} />
              </button>
              <button
                type="button"
                className="admin-icon-btn"
                onClick={() => openEdit(goal)}
                disabled={busy || !goal.dbId || !isSupabaseConfigured}
              >
                <Edit3 size={13} />
                <span>Edit</span>
              </button>
              <button
                type="button"
                className="admin-icon-btn admin-icon-btn--danger"
                onClick={() => setConfirmGoal(goal)}
                disabled={busy || !goal.dbId || !isSupabaseConfigured}
              >
                <Trash2 size={13} />
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
