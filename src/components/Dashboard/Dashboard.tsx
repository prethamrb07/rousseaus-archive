import { motion } from 'framer-motion';
import { useStore } from '../../store/useStore';
import { DashboardSection } from '../../types';
import SmartRecommendation from './SmartRecommendation';
import SectionColumn from './SectionColumn';
import './Dashboard.css';

const SECTION_ORDER: DashboardSection[] = [
  'do-now',
  'quick-wins',
  'high-impact',
  'deep-focus',
  'upcoming',
  'completed',
];

export default function Dashboard() {
  const getCategorized = useStore((s) => s.getCategorized);
  useStore((s) => s.assignments);

  const categorized = getCategorized();

  return (
    <div className="dashboard">
      {/* Hero recommendation card */}
      <motion.div
        className="dashboard__hero"
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4, ease: "easeOut" as const }}
      >
        <SmartRecommendation />
      </motion.div>

      {/* Section columns grid */}
      <div className="dashboard__grid">
        {SECTION_ORDER.map((section, i) => (
          <motion.div
            key={section}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{
              duration: 0.35,
              delay: 0.15 + i * 0.07,
              ease: "easeOut" as const,
            }}
          >
            <SectionColumn
              section={section}
              assignments={categorized[section]}
              defaultCollapsed={section === 'completed'}
            />
          </motion.div>
        ))}
      </div>
    </div>
  );
}
