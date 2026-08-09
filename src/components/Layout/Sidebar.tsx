import { useMemo, useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Globe,
  LayoutDashboard,
  BarChart3,
  Settings,
  Crosshair,
  Plus,
  ChevronLeft,
  ChevronRight,
  X,
  LogOut,
} from 'lucide-react';
import { useStore } from '../../store/useStore';
import type { LocalUser } from '../../auth/localAuth';
import './Sidebar.css';

interface NavItem {
  id: 'dashboard' | 'analytics' | 'settings' | 'focus';
  label: string;
  icon: React.ReactNode;
}

interface SidebarProps {
  mobileOpen: boolean;
  setMobileOpen: React.Dispatch<React.SetStateAction<boolean>>;
  user: LocalUser;
  onLogOut: () => void;
  onLogoClick: () => void;
}

const navItems: NavItem[] = [
  { id: 'dashboard', label: 'Dashboard', icon: <LayoutDashboard size={20} /> },
  { id: 'analytics', label: 'Analytics', icon: <BarChart3 size={20} /> },
  { id: 'settings', label: 'Settings', icon: <Settings size={20} /> },
  { id: 'focus', label: 'Focus Mode', icon: <Crosshair size={20} /> },
];

const labelVariants = {
  expanded: {
    opacity: 1,
    width: 'auto',
    marginLeft: 0,
    transition: { duration: 0.25, ease: "easeOut" as const, delay: 0.05 },
  },
  collapsed: {
    opacity: 0,
    width: 0,
    marginLeft: 0,
    transition: { duration: 0.2, ease: "easeOut" as const },
  },
};


export function Sidebar({ mobileOpen, setMobileOpen, user, onLogOut, onLogoClick }: SidebarProps) {
  const activeView = useStore((s) => s.activeView);
  const setActiveView = useStore((s) => s.setActiveView);
  const sidebarCollapsed = useStore((s) => s.sidebarCollapsed);
  const toggleSidebar = useStore((s) => s.toggleSidebar);
  const openTaskModal = useStore((s) => s.openTaskModal);

  const [isMobile, setIsMobile] = useState(false);

  // Detect mobile breakpoint
  useEffect(() => {
    const mql = window.matchMedia('(max-width: 768px)');
    const handler = (e: MediaQueryListEvent | MediaQueryList) => {
      setIsMobile(e.matches);
      if (!e.matches) setMobileOpen(false);
    };
    handler(mql);
    mql.addEventListener('change', handler as (e: MediaQueryListEvent) => void);
    return () => mql.removeEventListener('change', handler as (e: MediaQueryListEvent) => void);
  }, [setMobileOpen]);

  useEffect(() => {
    if (!mobileOpen) return;

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setMobileOpen(false);
    };

    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [mobileOpen, setMobileOpen]);

  const handleNavClick = (id: NavItem['id']) => {
    setActiveView(id);
    if (isMobile) setMobileOpen(false);
  };

  const handleNewTask = () => {
    openTaskModal();
    if (isMobile) setMobileOpen(false);
  };

  const sidebarClasses = useMemo(() => {
    const classes = ['sidebar'];
    if (sidebarCollapsed && !isMobile) classes.push('collapsed');
    if (mobileOpen && isMobile) classes.push('mobile-open');
    return classes.join(' ');
  }, [sidebarCollapsed, isMobile, mobileOpen]);

  const isCollapsed = sidebarCollapsed && !isMobile;

  return (
    <>
      {/* Mobile overlay */}
      <AnimatePresence>
        {isMobile && mobileOpen && (
          <motion.div
            className="sidebar-overlay"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            onClick={() => setMobileOpen(false)}
          />
        )}
      </AnimatePresence>

      <motion.aside className={sidebarClasses}>
        {isMobile && mobileOpen && (
          <button
            className="sidebar-mobile-close-btn"
            onClick={() => setMobileOpen(false)}
            aria-label="Close sidebar"
          >
            <X size={18} />
          </button>
        )}

        {/* Collapse toggle button (desktop only) */}
        {!isMobile && (
          <button
            className="sidebar-collapse-btn"
            onClick={toggleSidebar}
            aria-label={sidebarCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
          >
            {sidebarCollapsed ? <ChevronRight size={14} /> : <ChevronLeft size={14} />}
          </button>
        )}

        {/* Logo */}
        <div className="sidebar-logo" onClick={() => handleNavClick('dashboard')}>
          <motion.div
            className="sidebar-logo-icon"
            whileHover={{ scale: 1.05 }}
            whileTap={{ scale: 0.95 }}
            aria-hidden
          >
            <svg
              className="sidebar-logo-mark"
              width="18"
              height="18"
              viewBox="0 0 24 24"
              fill="none"
              xmlns="http://www.w3.org/2000/svg"
            >
              <path
                d="M4 8L12 3.5L20 8V16L12 20.5L4 16V8Z"
                stroke="currentColor"
                strokeWidth="1.5"
                strokeLinejoin="round"
              />
              <path
                d="M4 8L12 12.5L20 8"
                stroke="currentColor"
                strokeWidth="1.5"
                strokeLinejoin="round"
              />
              <path
                d="M12 12.5V20.5"
                stroke="currentColor"
                strokeWidth="1.5"
                strokeLinecap="round"
              />
            </svg>
          </motion.div>
          <AnimatePresence mode="wait">
            {!isCollapsed && (
              <motion.span
                className="sidebar-logo-text"
                initial={{ opacity: 0, width: 0 }}
                animate={{ opacity: 1, width: 'auto' }}
                exit={{ opacity: 0, width: 0 }}
                transition={{ duration: 0.25, ease: "easeOut" as const }}
              >
                Rousseau's Archive
              </motion.span>
            )}
          </AnimatePresence>
        </div>

        {/* Navigation */}
        <nav className="sidebar-nav">
          {navItems.map((item) => (
            <motion.button
              key={item.id}
              className={`sidebar-nav-item ${activeView === item.id ? 'active' : ''}`}
              onClick={() => handleNavClick(item.id)}
              whileHover={{ x: 2 }}
              whileTap={{ scale: 0.98 }}
              title={isCollapsed ? item.label : undefined}
            >
              <span className="sidebar-nav-icon">{item.icon}</span>
              <AnimatePresence mode="wait">
                {!isCollapsed && (
                  <motion.span
                    className="sidebar-nav-label"
                    variants={labelVariants}
                    initial="collapsed"
                    animate="expanded"
                    exit="collapsed"
                  >
                    {item.label}
                  </motion.span>
                )}
              </AnimatePresence>
            </motion.button>
          ))}
        </nav>

        {/* New Task Button */}
        <div className="sidebar-new-task">
          <motion.button
            className="sidebar-new-task-btn"
            onClick={handleNewTask}
            whileHover={{ scale: 1.02 }}
            whileTap={{ scale: 0.97 }}
            title={isCollapsed ? 'New Task' : undefined}
          >
            <Plus size={18} />
            <AnimatePresence mode="wait">
              {!isCollapsed && (
                <motion.span
                  variants={labelVariants}
                  initial="collapsed"
                  animate="expanded"
                  exit="collapsed"
                >
                  New Task
                </motion.span>
              )}
            </AnimatePresence>
          </motion.button>
        </div>

        <div className="sidebar-account">
          <div className="sidebar-account-avatar">{user.name.charAt(0).toUpperCase()}</div>
          {!isCollapsed && (
            <div className="sidebar-account-details">
              <span className="sidebar-account-name">{user.name}</span>
              <span className="sidebar-account-email">{user.email}</span>
            </div>
          )}
          <button
            className="sidebar-account-logout"
            onClick={onLogOut}
            aria-label="Log out"
            title="Log out"
          >
            <LogOut size={16} />
          </button>
        </div>

      </motion.aside>
    </>
  );
}

export default Sidebar;
