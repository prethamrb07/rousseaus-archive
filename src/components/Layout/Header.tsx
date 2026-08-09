import { useMemo } from 'react';
import { motion } from 'framer-motion';
import { Menu } from 'lucide-react';
import { useStore } from '../../store/useStore';
import './Header.css';

interface HeaderProps {
  onMobileMenuToggle?: () => void;
}

const VIEW_TITLES: Record<string, string> = {
  dashboard: 'Dashboard',
  analytics: 'Analytics',
  settings: 'Settings',
  focus: 'Focus Mode',
};

function getGreeting(): string {
  const hour = new Date().getHours();
  if (hour < 12) return 'Good morning';
  if (hour < 17) return 'Good afternoon';
  return 'Good evening';
}

function getStressColor(level: number): string {
  if (level <= 30) return 'var(--color-success)';
  if (level <= 60) return 'var(--color-warning)';
  return 'var(--color-danger)';
}

function getStressLabel(level: number): string {
  if (level <= 20) return 'Relaxed';
  if (level <= 40) return 'Low';
  if (level <= 60) return 'Moderate';
  if (level <= 80) return 'High';
  return 'Overloaded';
}

export function Header({ onMobileMenuToggle }: HeaderProps) {
  const activeView = useStore((s) => s.activeView);
  const sidebarCollapsed = useStore((s) => s.sidebarCollapsed);
  const getStressLevel = useStore((s) => s.getStressLevel);

  const stressLevel = useMemo(() => getStressLevel(), [getStressLevel]);
  const greeting = useMemo(() => getGreeting(), []);

  const title = VIEW_TITLES[activeView] || 'Dashboard';
  const stressColor = getStressColor(stressLevel);
  const stressLabelText = getStressLabel(stressLevel);

  // SVG circle calculations for stress gauge
  const radius = 10;
  const circumference = 2 * Math.PI * radius;
  const strokeDashoffset = circumference - (stressLevel / 100) * circumference;

  return (
    <motion.header
      className={`header ${sidebarCollapsed ? 'collapsed' : ''}`}
      initial={{ y: -20, opacity: 0 }}
      animate={{ y: 0, opacity: 1 }}
      transition={{ duration: 0.35, ease: "easeOut" as const }}
    >
        {/* Left side: greeting & title */}
        <div className="header-left">
          <span className="header-greeting">{greeting}</span>
          <motion.h1
            className="header-title"
            key={activeView}
            initial={{ y: 6, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            transition={{ duration: 0.25, ease: "easeOut" as const }}
          >
            {title}
          </motion.h1>
        </div>

      {/* Right side: stress gauge & mobile menu */}
      <div className="header-right">
        <motion.div
          className="stress-gauge"
          initial={{ scale: 0.9, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          transition={{ duration: 0.3, delay: 0.15 }}
          title={`Stress Level: ${stressLevel}%`}
        >
          <div className="stress-gauge-circle">
            <svg viewBox="0 0 28 28">
              <circle
                className="stress-gauge-bg"
                cx="14"
                cy="14"
                r={radius}
              />
              <motion.circle
                className="stress-gauge-fill"
                cx="14"
                cy="14"
                r={radius}
                stroke={stressColor}
                strokeDasharray={circumference}
                initial={{ strokeDashoffset: circumference }}
                animate={{ strokeDashoffset }}
                transition={{ duration: 0.8, ease: "easeOut" as const, delay: 0.3 }}
              />
            </svg>
          </div>
          <span className="stress-gauge-label">{stressLabelText}</span>
        </motion.div>

        {/* Mobile menu toggle */}
        <button
          className="header-menu-btn"
          onClick={onMobileMenuToggle}
          aria-label="Toggle menu"
        >
          <Menu size={20} />
        </button>
      </div>
    </motion.header>
  );
}

export default Header;
