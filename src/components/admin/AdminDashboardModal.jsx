import { useEffect } from 'react';
import {
  Cpu,
  FileText,
  FolderKanban,
  KeyRound,
  LogOut,
  ShieldCheck,
  Target,
  X,
} from 'lucide-react';
import { usePortfolio } from '../../context/PortfolioContext';
import GoalsManagerTab from './GoalsManagerTab';
import ProjectsManagerTab from './ProjectsManagerTab';
import ResumeManagerTab from './ResumeManagerTab';
import SkillsManagerTab from './SkillsManagerTab';
import './AdminModals.css';

const TABS = [
  { id: 'resume', label: 'Resume', icon: FileText },
  { id: 'projects', label: 'Projects', icon: FolderKanban },
  { id: 'skills', label: 'Tools & Tech', icon: Cpu },
  { id: 'goals', label: 'Learning Goals', icon: Target },
];

export default function AdminDashboardModal({ onNotify }) {
  const {
    adminState,
    dashboardModal,
    setDashboardModal,
    setAuthModalOpen,
    handleLogout,
    hasFreshPasswordVerification,
  } = usePortfolio();

  const closeDashboard = () =>
    setDashboardModal((prev) => ({ ...prev, open: false, intent: null }));

  useEffect(() => {
    if (!dashboardModal.open) return undefined;
    const onKey = (e) => {
      if (e.key === 'Escape') {
        setDashboardModal((prev) => ({ ...prev, open: false, intent: null }));
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [dashboardModal.open, setDashboardModal]);

  if (!dashboardModal.open) return null;

  const isAuthorized = adminState.isAuthenticated && adminState.isAdmin;
  const isFresh = hasFreshPasswordVerification();

  if (!isAuthorized || !isFresh) {
    return null;
  }

  const activeTab = dashboardModal.tab || 'projects';

  return (
    <div
      className="admin-modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-labelledby="admin-dashboard-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) closeDashboard();
      }}
    >
      <div className="admin-modal admin-modal--wide">
        <div className="admin-modal__header">
          <div className="admin-modal__title-group">
            <div className="admin-modal__badge" aria-hidden="true">
              <ShieldCheck size={17} />
            </div>
            <div style={{ minWidth: 0 }}>
              <h3 id="admin-dashboard-title" className="admin-modal__title">
                Portfolio Content Manager
              </h3>
              <p className="admin-modal__subtitle">
                Verified Admin: {adminState.user?.email || 'Authenticated'}
              </p>
            </div>
          </div>

          <div className="admin-modal__header-actions">
            <button
              type="button"
              className="admin-icon-btn"
              onClick={() => setAuthModalOpen(true)}
              title="Re-verify administrator password"
            >
              <KeyRound size={13} />
              <span>Re-verify</span>
            </button>
            <button
              type="button"
              className="admin-icon-btn admin-icon-btn--danger"
              onClick={async () => {
                await handleLogout();
                onNotify?.('Signed out of administrator session.');
              }}
              title="Sign out"
            >
              <LogOut size={13} />
              <span>Logout</span>
            </button>
            <button
              type="button"
              className="admin-icon-btn"
              onClick={closeDashboard}
              aria-label="Close Portfolio Content Manager"
            >
              <X size={16} />
            </button>
          </div>
        </div>

        <div className="admin-tabs" role="tablist" aria-label="Portfolio manager sections">
          {TABS.map((tab) => {
            const Icon = tab.icon;
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={active}
                className={`admin-tab ${active ? 'is-active' : ''}`}
                onClick={() =>
                  setDashboardModal((prev) => ({ ...prev, tab: tab.id, intent: null }))
                }
              >
                <Icon size={14} />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>

        <div className="admin-modal__body">
          {activeTab === 'resume' && (
            <ResumeManagerTab onNotify={onNotify} initialIntent={dashboardModal.intent} />
          )}
          {activeTab === 'projects' && <ProjectsManagerTab onNotify={onNotify} />}
          {activeTab === 'skills' && <SkillsManagerTab onNotify={onNotify} />}
          {activeTab === 'goals' && <GoalsManagerTab onNotify={onNotify} />}
        </div>
      </div>
    </div>
  );
}
