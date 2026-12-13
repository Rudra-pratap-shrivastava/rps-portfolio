import { useEffect, useRef, useState } from 'react';
import { AlertCircle, KeyRound, Lock, ShieldCheck, X } from 'lucide-react';
import { usePortfolio } from '../../context/PortfolioContext';
import { reverifyAdminPassword, signInPortfolioAdmin } from '../../services/portfolioService';
import './AdminModals.css';

const MAX_ATTEMPTS = 5;
const COOLDOWN_MS = 30000;

export default function AdminAuthModal() {
  const {
    isSupabaseConfigured,
    adminState,
    authModalOpen,
    setAuthModalOpen,
    handleAuthSuccess,
  } = usePortfolio();

  const isReverifyOnly = adminState.isAuthenticated && adminState.isAdmin;
  const [email, setEmail] = useState(adminState.user?.email || '');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [failCount, setFailCount] = useState(0);
  const [lockedUntil, setLockedUntil] = useState(0);
  const pwRef = useRef(null);

  useEffect(() => {
    if (authModalOpen) {
      setError('');
      setPassword('');
      if (adminState.user?.email) {
        setEmail(adminState.user.email);
      }
      window.setTimeout(() => pwRef.current?.focus(), 60);
    }
  }, [authModalOpen, adminState.user]);

  useEffect(() => {
    if (!authModalOpen) return undefined;
    const onKey = (e) => {
      if (e.key === 'Escape') setAuthModalOpen(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [authModalOpen, setAuthModalOpen]);

  if (!authModalOpen) return null;

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (lockedUntil > Date.now()) {
      const secs = Math.ceil((lockedUntil - Date.now()) / 1000);
      setError(`Too many failed attempts. Please wait ${secs}s before trying again.`);
      return;
    }

    if (!password) {
      setError('Please enter your administrator password.');
      return;
    }

    setSubmitting(true);
    try {
      const verifiedUser = isReverifyOnly
        ? await reverifyAdminPassword(password)
        : await signInPortfolioAdmin(email, password);
      setFailCount(0);
      setPassword('');
      handleAuthSuccess(verifiedUser);
    } catch (err) {
      const nextFails = failCount + 1;
      setFailCount(nextFails);
      if (nextFails >= MAX_ATTEMPTS) {
        setLockedUntil(Date.now() + COOLDOWN_MS);
        setFailCount(0);
        setError('Maximum login attempts reached. Verification temporarily paused for 30 seconds.');
      } else {
        setError(err?.message || 'Verification failed.');
      }
      setPassword('');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="admin-modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-labelledby="admin-auth-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) setAuthModalOpen(false);
      }}
    >
      <div className="admin-modal">
        <div className="admin-modal__header">
          <div className="admin-modal__title-group">
            <span className="admin-modal__badge" aria-hidden="true">
              {isReverifyOnly ? <KeyRound size={17} /> : <Lock size={17} />}
            </span>
            <div>
              <h2 id="admin-auth-title" className="admin-modal__title">
                {isReverifyOnly ? 'Verify Admin Password' : 'Administrator Sign In'}
              </h2>
              <p className="admin-modal__subtitle">
                Supabase Single-Admin Verification
              </p>
            </div>
          </div>

          <button
            type="button"
            className="admin-icon-btn"
            onClick={() => setAuthModalOpen(false)}
            aria-label="Close authentication modal"
          >
            <X size={16} />
          </button>
        </div>

        <div className="admin-modal__body">
          {!isSupabaseConfigured ? (
            <div className="admin-banner admin-banner--warn" role="alert">
              <AlertCircle size={18} style={{ flexShrink: 0, marginTop: 2 }} />
              <div>
                <strong>Supabase backend is not configured yet.</strong>
                <p style={{ marginTop: 6 }}>
                  Create a dedicated Supabase project (<code>rudra-portfolio</code>), run{' '}
                  <code>supabase/schema.sql</code> and <code>supabase/seed.sql</code>, insert your admin user UID into{' '}
                  <code>portfolio_admins</code>, and configure <code>VITE_SUPABASE_URL</code> &amp;{' '}
                  <code>VITE_SUPABASE_ANON_KEY</code> in your environment.
                </p>
              </div>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="admin-panel-card" noValidate>
              <div className="admin-banner admin-banner--info">
                <ShieldCheck size={17} style={{ flexShrink: 0, marginTop: 2 }} />
                <span>
                  {isReverifyOnly
                    ? 'Protected operation requires fresh password verification via Supabase Auth.'
                    : 'Access is restricted to the single designated administrator account in Supabase.'}
                </span>
              </div>

              {!isReverifyOnly && (
                <div className="admin-field">
                  <label htmlFor="admin-auth-email" className="admin-label">
                    Admin Email
                  </label>
                  <input
                    id="admin-auth-email"
                    type="email"
                    autoComplete="username"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="admin@example.com"
                    className="admin-input"
                    required
                  />
                </div>
              )}

              <div className="admin-field">
                <label htmlFor="admin-auth-password" className="admin-label">
                  Password
                </label>
                <input
                  id="admin-auth-password"
                  ref={pwRef}
                  type="password"
                  autoComplete="current-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter admin password"
                  className="admin-input"
                  required
                />
              </div>

              {error && (
                <div className="admin-banner admin-banner--error" role="alert">
                  <AlertCircle size={16} style={{ flexShrink: 0, marginTop: 2 }} />
                  <span>{error}</span>
                </div>
              )}

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.6rem', marginTop: 4 }}>
                <button
                  type="button"
                  className="admin-btn admin-btn--secondary"
                  onClick={() => setAuthModalOpen(false)}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="admin-btn admin-btn--primary"
                  disabled={submitting}
                >
                  {submitting
                    ? 'Verifying...'
                    : isReverifyOnly
                      ? 'Verify & Continue'
                      : 'Sign In'}
                </button>
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
