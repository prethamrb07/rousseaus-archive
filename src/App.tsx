import { useState, useCallback, useEffect, useRef } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { AppShell } from './components/Layout/AppShell';
import { LandingPage } from './components/Landing/LandingPage';
import { CustomCursor } from './components/Layout/CustomCursor';
import { AuthModal, type AuthMode } from './components/Auth/AuthModal';
import { getCurrentUser, logOut, onAuthStateChange, type LocalUser } from './auth/localAuth';
import { loadPlannerForUser, resetPlannerUser } from './store/useStore';

const pageTransition = {
  initial: { opacity: 0 },
  animate: { opacity: 1, transition: { duration: 0.7, ease: [0.16, 1, 0.3, 1] as const } },
  exit: { opacity: 0, transition: { duration: 0.5, ease: [0.4, 0, 1, 1] as const } },
};

function App() {
  const [previewAppShell, setPreviewAppShell] = useState(() => (
    import.meta.env.DEV
    && new URLSearchParams(window.location.search).has('previewAppShell')
  ));
  const [currentUser, setCurrentUser] = useState<LocalUser | null>(null);
  const [showApp, setShowApp] = useState(false);
  const [forceLanding, setForceLanding] = useState(false);
  const [returnToPreviewApp, setReturnToPreviewApp] = useState(false);
  const [authMode, setAuthMode] = useState<AuthMode | null>(null);
  const [authEmail, setAuthEmail] = useState('');
  const stayOnLandingRef = useRef(false);

  useEffect(() => {
    let mounted = true;

    void getCurrentUser().then((user) => {
      if (!mounted || !user) return;
      setCurrentUser(user);
      if (!stayOnLandingRef.current) setShowApp(true);
    });

    const { data: { subscription } } = onAuthStateChange((event, user) => {
      if (!mounted) return;

      if (event === 'PASSWORD_RECOVERY') {
        setCurrentUser(user);
        setShowApp(false);
        setAuthMode('update-password');
        return;
      }

      if (event === 'SIGNED_OUT') {
        stayOnLandingRef.current = false;
        resetPlannerUser();
        setCurrentUser(null);
        setShowApp(false);
        return;
      }

      if (user) {
        setCurrentUser(user);
        if (!stayOnLandingRef.current) setShowApp(true);
      }
    });

    return () => {
      mounted = false;
      subscription.unsubscribe();
    };
  }, []);

  useEffect(() => {
    if (currentUser) void loadPlannerForUser(currentUser.id);
  }, [currentUser]);

  const handleEnterApp = useCallback(() => {
    stayOnLandingRef.current = false;
    setForceLanding(false);
    if (returnToPreviewApp) {
      setReturnToPreviewApp(false);
      setPreviewAppShell(true);
      if (import.meta.env.DEV) {
        const url = new URL(window.location.href);
        url.searchParams.set('previewAppShell', '');
        window.history.replaceState(null, '', `${url.pathname}${url.search}${url.hash}`);
      }
      return;
    }

    if (currentUser) {
      setShowApp(true);
      return;
    }

    setAuthMode('login');
  }, [currentUser, returnToPreviewApp]);

  const handleAuthOpen = useCallback((mode: AuthMode, email = '') => {
    setAuthEmail(email);
    setAuthMode(mode);
  }, []);

  const handleAuthenticated = useCallback((user: LocalUser) => {
    stayOnLandingRef.current = false;
    setForceLanding(false);
    setCurrentUser(user);
    setAuthMode(null);
    setShowApp(true);
  }, []);

  const handleLogOut = useCallback(() => {
    void logOut();
  }, []);

  const handleReturnToLanding = useCallback(() => {
    stayOnLandingRef.current = true;
    setForceLanding(true);
    setReturnToPreviewApp(previewAppShell);
    setPreviewAppShell(false);
    setShowApp(false);

    if (!import.meta.env.DEV) return;

    const url = new URL(window.location.href);
    if (!url.searchParams.has('previewAppShell')) return;

    url.searchParams.delete('previewAppShell');
    window.history.replaceState(null, '', `${url.pathname}${url.search}${url.hash}`);
  }, [previewAppShell]);

  return (
    <div className="app-root">
      <CustomCursor />
      <AnimatePresence mode="wait">
        {previewAppShell && !forceLanding ? (
          <motion.div key="app-preview" className="app-page" {...pageTransition}>
            <AppShell
              user={{ id: 'preview-user', name: 'Preview Student', email: 'preview@example.com' }}
              onLogOut={() => undefined}
              onReturnToLanding={handleReturnToLanding}
            />
          </motion.div>
        ) : forceLanding || !showApp ? (
          <motion.div key="landing" className="app-page" {...pageTransition}>
            <LandingPage
              onEnterApp={handleEnterApp}
              onAuthOpen={handleAuthOpen}
              isAuthenticated={!!currentUser || forceLanding}
            />
          </motion.div>
        ) : (
          <motion.div key="app" className="app-page" {...pageTransition}>
            <AppShell
              user={currentUser!}
              onLogOut={handleLogOut}
              onReturnToLanding={handleReturnToLanding}
            />
          </motion.div>
        )}
      </AnimatePresence>
      <AuthModal
        key={`${authMode}-${authEmail}`}
        mode={authMode}
        initialEmail={authEmail}
        onClose={() => setAuthMode(null)}
        onAuthenticated={handleAuthenticated}
        onModeChange={handleAuthOpen}
      />
    </div>
  );
}

export default App;
