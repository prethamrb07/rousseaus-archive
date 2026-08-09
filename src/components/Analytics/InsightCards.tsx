import { motion } from 'framer-motion';
import { Lightbulb } from 'lucide-react';
import { useStore } from '../../store/useStore';
import { StudyAdvice } from '../../types';
import './InsightCards.css';

const TYPE_LABELS: Record<StudyAdvice['type'], string> = {
  'burnout-warning': 'Burnout Risk',
  'break-suggestion': 'Break Time',
  'momentum-starter': 'Momentum Tip',
  'optimal-order': 'Optimal Order',
};

const container = {
  hidden: { opacity: 0 },
  show: {
    opacity: 1,
    transition: {
      staggerChildren: 0.08,
      delayChildren: 0.5,
    },
  },
};

const item = {
  hidden: { opacity: 0, y: 16, scale: 0.97 },
  show: {
    opacity: 1,
    y: 0,
    scale: 1,
    transition: { duration: 0.4, ease: "easeOut" as const },
  },
};

export default function InsightCards() {
  const getStudyAdvice = useStore((state) => state.getStudyAdvice);
  const insights = getStudyAdvice();

  if (insights.length === 0) {
    return (
      <div className="insight-cards-section">
        <div className="insight-cards-header">
          <Lightbulb size={18} style={{ color: 'var(--color-warning)' }} />
          <div className="insight-cards-title">Study Insights</div>
        </div>
        <div className="insight-cards-empty">
          <div className="insight-cards-empty-icon">🧘</div>
          <div>No insights right now — you&apos;re on track!</div>
        </div>
      </div>
    );
  }

  return (
    <div className="insight-cards-section">
      <div className="insight-cards-header">
        <Lightbulb size={18} style={{ color: 'var(--color-warning)' }} />
        <div className="insight-cards-title">Study Insights</div>
        <span className="insight-cards-count">{insights.length}</span>
      </div>

      <motion.div
        className="insight-cards-grid"
        variants={container}
        initial="hidden"
        animate="show"
      >
        {insights.map((insight, index) => (
          <motion.div
            key={`${insight.type}-${index}`}
            className="insight-card"
            data-severity={insight.severity}
            variants={item}
            whileHover={{ scale: 1.01 }}
          >
            <div className="insight-card-top">
              <div className="insight-card-icon-wrapper">
                <span role="img" aria-label={insight.type}>
                  {insight.icon}
                </span>
              </div>
              <div className="insight-card-type">
                {TYPE_LABELS[insight.type] ?? insight.type}
              </div>
            </div>
            <div className="insight-card-message">{insight.message}</div>
            <div
              className="insight-severity-badge"
              data-severity={insight.severity}
            >
              {insight.severity === 'warning' && '⚠️'}
              {insight.severity === 'info' && 'ℹ️'}
              {insight.severity === 'success' && '✅'}
              {' '}{insight.severity}
            </div>
          </motion.div>
        ))}
      </motion.div>
    </div>
  );
}
