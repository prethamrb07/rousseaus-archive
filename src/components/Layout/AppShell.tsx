import { useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { useStore } from '../../store/useStore';
import { Sidebar } from './Sidebar';
import { Header } from './Header';
import { ShaderBackground } from '../ui/shader-background';
import Dashboard from '../Dashboard/Dashboard';
import AnalyticsView from '../Analytics/AnalyticsView';
import { SettingsView } from '../Settings/SettingsView';
import { FocusMode } from '../FocusMode/FocusMode';
import TaskModal from '../TaskForm/TaskModal';
import '../Dashboard/DashboardVideoGlass.css';
import './AppShell.css';
import type { LocalUser } from '../../auth/localAuth';

const viewVariants = {
  initial: { opacity: 0, y: 16, scale: 0.99 },
  animate: {
    opacity: 1,
    y: 0,
    scale: 1,
    transition: { duration: 0.35, ease: "easeOut" as const },
  },
  exit: {
    opacity: 0,
    y: -12,
    scale: 0.99,
    transition: { duration: 0.2, ease: "easeOut" as const },
  },
};

const viewComponents: Record<string, React.ComponentType> = {
  dashboard: Dashboard,
  analytics: AnalyticsView,
  settings: SettingsView,
  focus: FocusMode,
};

interface AppShellProps {
  user: LocalUser;
  onLogOut: () => void;
  onReturnToLanding: () => void;
}

export function AppShell({ user, onLogOut, onReturnToLanding }: AppShellProps) {
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);
  const activeView = useStore((s) => s.activeView);
  const focusTaskId = useStore((s) => s.focusTaskId);
  const sidebarCollapsed = useStore((s) => s.sidebarCollapsed);
  const isTaskModalOpen = useStore((s) => s.isTaskModalOpen);

  const isFocusLocked = activeView === 'focus' && !!focusTaskId;

  if (isFocusLocked) {
    return (
      <div className="app-shell app-shell--focus-lock">
        <FocusMode />
      </div>
    );
  }

  const ActiveViewComponent = viewComponents[activeView] || Dashboard;
  const showShaderBg = activeView === 'dashboard';

  return (
    <div className="app-shell">
      <Sidebar
        mobileOpen={mobileSidebarOpen}
        setMobileOpen={setMobileSidebarOpen}
        user={user}
        onLogOut={onLogOut}
        onLogoClick={onReturnToLanding}
      />

      <div
        className={`app-shell-main ${sidebarCollapsed ? 'collapsed' : ''} ${showShaderBg ? 'has-video-bg' : ''}`}
      >
        {showShaderBg && <ShaderBackground />}
        <Header onMobileMenuToggle={() => setMobileSidebarOpen((open) => !open)} />

        <main className="app-shell-content">
          <AnimatePresence mode="wait">
            <motion.div
              key={activeView}
              className="view-container"
              variants={viewVariants}
              initial="initial"
              animate="animate"
              exit="exit"
            >
              <ActiveViewComponent />
            </motion.div>
          </AnimatePresence>
        </main>
      </div>

      <AnimatePresence>
        {isTaskModalOpen && <TaskModal />}
      </AnimatePresence>
    </div>
  );
}

export default AppShell;
