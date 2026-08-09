import { motion } from 'framer-motion';
import {
  CheckCircle2,
  ListTodo,
  Flame,
  BrainCircuit,
  TrendingUp,
} from 'lucide-react';
import { useStore } from '../../store/useStore';
import WorkloadChart from './WorkloadChart';
import SubjectBalance from './SubjectBalance';
import InsightCards from './InsightCards';
import './AnalyticsView.css';

const statCardVariants = {
  hidden: { opacity: 0, y: 24, scale: 0.96 },
  visible: (i: number) => ({
    opacity: 1,
    y: 0,
    scale: 1,
    transition: {
      delay: i * 0.08,
      duration: 0.5,
      ease: "easeOut" as const,
    },
  }),
};

interface StatCardProps {
  label: string;
  value: string | number;
  sublabel?: string;
  icon: React.ReactNode;
  index: number;
}

function StatCard({ label, value, sublabel, icon, index }: StatCardProps) {
  return (
    <motion.div
      className="stat-card"
      custom={index}
      variants={statCardVariants}
      initial="hidden"
      animate="visible"
      whileHover={{ scale: 1.02 }}
    >
      <div className="stat-card-bg-icon">{icon}</div>
      <span className="stat-card-label">{label}</span>
      <span className="stat-card-value">{value}</span>
      {sublabel && <span className="stat-card-sublabel">{sublabel}</span>}
    </motion.div>
  );
}

export default function AnalyticsView() {
  const getAnalytics = useStore((state) => state.getAnalytics);
  const analytics = getAnalytics();

  return (
    <div className="analytics-view">
      {/* Header */}
      <motion.div
        className="analytics-header"
        initial={{ opacity: 0, x: -20 }}
        animate={{ opacity: 1, x: 0 }}
        transition={{ duration: 0.4, ease: "easeOut" as const }}
      >
        <TrendingUp size={26} className="analytics-header-icon" />
        <h1>Analytics</h1>
      </motion.div>

      {/* Stat Cards */}
      <div className="analytics-stats-grid">
        <StatCard
          label="Completed This Week"
          value={analytics.completedThisWeek}
          sublabel="assignments finished"
          icon={<CheckCircle2 size={56} strokeWidth={1} />}
          index={0}
        />
        <StatCard
          label="Due This Week"
          value={analytics.totalThisWeek}
          sublabel="assignments remaining"
          icon={<ListTodo size={56} strokeWidth={1} />}
          index={1}
        />
        <StatCard
          label="Current Streak"
          value={`${analytics.streak}d`}
          sublabel="consecutive days"
          icon={<Flame size={56} strokeWidth={1} />}
          index={2}
        />
        <StatCard
          label="Avg Difficulty"
          value={analytics.averageDifficulty}
          sublabel="out of 10"
          icon={<BrainCircuit size={56} strokeWidth={1} />}
          index={3}
        />
      </div>

      {/* Charts Row */}
      <div className="analytics-charts-row">
        <WorkloadChart data={analytics.weeklyWorkload} />
        <SubjectBalance data={analytics.subjectBreakdown} />
      </div>

      {/* Insights */}
      <div className="analytics-full-row">
        <InsightCards />
      </div>
    </div>
  );
}
