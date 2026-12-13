import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
} from 'react';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { isSupabaseConfigured, supabase } from '../lib/supabaseClient';
import {
  checkServerAdminAuth,
  fetchPublicPortfolioData,
  getBaselinePortfolioState,
  signOutPortfolioAdmin,
} from '../services/portfolioService';

const PortfolioContext = createContext(null);

const REVERIFY_WINDOW_MS = 10 * 60 * 1000; // Require fresh password verification after 10 min

export function PortfolioProvider({ children }) {
  const [data, setData] = useState(() => ({
    ...getBaselinePortfolioState(),
    source: 'local-baseline',
  }));
  const [isLoadingData, setIsLoadingData] = useState(isSupabaseConfigured);

  const [adminState, setAdminState] = useState({
    isAuthenticated: false,
    isAdmin: false,
    user: null,
    lastPasswordVerifiedAt: 0,
  });

  // Modal orchestration: { open: bool, tab: 'resume'|'projects'|'skills'|'goals', pendingAction: string|null }
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [dashboardModal, setDashboardModal] = useState({
    open: false,
    tab: 'resume',
    intent: null,
  });

  const refreshPortfolio = useCallback(async () => {
    const next = await fetchPublicPortfolioData();
    setData(next);
    setIsLoadingData(false);
    window.requestAnimationFrame(() => {
      ScrollTrigger.refresh();
    });
    return next;
  }, []);

  const refreshAdminStatus = useCallback(async () => {
    const status = await checkServerAdminAuth();
    setAdminState((prev) => ({
      ...prev,
      isAuthenticated: status.isAuthenticated,
      isAdmin: status.isAdmin,
      user: status.user,
    }));
    return status;
  }, []);

  useEffect(() => {
    let active = true;
    fetchPublicPortfolioData().then((res) => {
      if (!active) return;
      setData(res);
      setIsLoadingData(false);
    });
    checkServerAdminAuth().then((status) => {
      if (!active) return;
      setAdminState((prev) => ({ ...prev, ...status }));
    });

    if (!supabase) {
      return () => {
        active = false;
      };
    }

    const { data: sub } = supabase.auth.onAuthStateChange((event) => {
      if (event === 'INITIAL_SESSION') return;
      checkServerAdminAuth().then((status) => {
        if (!active) return;
        setAdminState((prev) => ({
          ...prev,
          ...status,
          lastPasswordVerifiedAt: status.isAdmin ? prev.lastPasswordVerifiedAt : 0,
        }));
      });
    });

    return () => {
      active = false;
      sub?.subscription?.unsubscribe();
    };
  }, []);

  const hasFreshPasswordVerification = useCallback(() => {
    if (!adminState.isAuthenticated || !adminState.isAdmin) return false;
    if (!adminState.lastPasswordVerifiedAt) return false;
    return Date.now() - adminState.lastPasswordVerifiedAt <= REVERIFY_WINDOW_MS;
  }, [adminState.isAuthenticated, adminState.isAdmin, adminState.lastPasswordVerifiedAt]);

  const needsFreshVerification = useCallback(
    () => !hasFreshPasswordVerification(),
    [hasFreshPasswordVerification]
  );

  useEffect(() => {
    if (dashboardModal.open && adminState.isAdmin && !hasFreshPasswordVerification()) {
      setAuthModalOpen(true);
    }
  }, [dashboardModal.open, adminState.isAdmin, hasFreshPasswordVerification]);

  /**
   * Entry point for all 4 management areas:
   * - Requires active admin AND fresh password verification before opening protected workspace.
   */
  const openProtectedManager = useCallback(
    (tab = 'resume', intent = null) => {
      if (adminState.isAdmin && hasFreshPasswordVerification()) {
        setDashboardModal({ open: true, tab, intent });
      } else {
        setDashboardModal({ open: false, tab, intent });
        setAuthModalOpen(true);
      }
    },
    [adminState.isAdmin, hasFreshPasswordVerification]
  );

  const handleAuthSuccess = useCallback((user) => {
    setAdminState({
      isAuthenticated: true,
      isAdmin: true,
      user,
      lastPasswordVerifiedAt: Date.now(),
    });
    setAuthModalOpen(false);
    setDashboardModal((prev) => ({ ...prev, open: true }));
  }, []);

  const handleLogout = useCallback(async () => {
    await signOutPortfolioAdmin();
    setAdminState({
      isAuthenticated: false,
      isAdmin: false,
      user: null,
      lastPasswordVerifiedAt: 0,
    });
    setDashboardModal((prev) => ({ ...prev, open: false }));
    await refreshPortfolio();
  }, [refreshPortfolio]);

  return (
    <PortfolioContext.Provider
      value={{
        ...data,
        isLoadingData,
        isSupabaseConfigured,
        adminState,
        authModalOpen,
        setAuthModalOpen,
        dashboardModal,
        setDashboardModal,
        openProtectedManager,
        hasFreshPasswordVerification,
        needsFreshVerification,
        handleAuthSuccess,
        handleLogout,
        refreshPortfolio,
        refreshAdminStatus,
        markPasswordVerified: () =>
          setAdminState((prev) => ({ ...prev, lastPasswordVerifiedAt: Date.now() })),
      }}
    >
      {children}
    </PortfolioContext.Provider>
  );
}

export function usePortfolio() {
  const ctx = useContext(PortfolioContext);
  if (!ctx) {
    throw new Error('usePortfolio must be used within a PortfolioProvider');
  }
  return ctx;
}
