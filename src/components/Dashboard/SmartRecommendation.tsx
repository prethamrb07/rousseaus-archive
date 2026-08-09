import { useMemo } from 'react';
import { motion } from 'framer-motion';
import { Sparkles, Play, Clock, Lightbulb } from 'lucide-react';
import { formatDistanceToNow, isPast } from 'date-fns';
import { useStore } from '../../store/useStore';
import { getScoreExplanation } from '../../engine/scorer';
import { SUBJECT_COLORS } from '../../types';
import { requestFocusFullscreen } from '../../utils/focusFullscreen';
import './SmartRecommendation.css';

export default function SmartRecommendation() {
  const weights = useStore((s) => s.preferences.weights);
  useStore((s) => s.assignments);
  const setFocusTask = useStore((s) => s.setFocusTask);
  const getBestNext = useStore((s) => s.getBestNext);
  const getStudyAdvice = useStore((s) => s.getStudyAdvice);

  const bestTask = getBestNext();
  const reasons = useMemo(
    () => (bestTask ? getScoreExplanation(bestTask, weights) : []),
    [bestTask, weights]
  );
  const advice = getStudyAdvice();

  const dueText = bestTask
    ? isPast(new Date(bestTask.dueDate))
      ? 'Overdue!'
      : `Due ${formatDistanceToNow(new Date(bestTask.dueDate), { addSuffix: true })}`
    : '';

  return (
    <motion.div
      className="smart-rec"
      initial={{ opacity: 0, y: 24 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5, ease: "easeOut" as const }}
    >
      {/* Background glow orbs */}
      <div className="smart-rec__glow" />
      <div className="smart-rec__glow smart-rec__glow--secondary" />

      <div className="smart-rec__content">
        {/* Header */}
        <div className="smart-rec__header">
          <Sparkles size={18} className="smart-rec__sparkle" />
          <span className="smart-rec__label">Best Next Task</span>
        </div>

        {bestTask ? (
          <>
            {/* Task info */}
            <div className="smart-rec__task-section">
              <div className="smart-rec__task-title">{bestTask.title}</div>
              <div className="smart-rec__task-meta">
                <span
                  className="smart-rec__task-subject"
                  style={{
                    borderLeft: `3px solid ${SUBJECT_COLORS[bestTask.subject] ?? 'var(--mono-medium)'}`,
                  }}
                >
                  {bestTask.subject}
                </span>
                <span className="smart-rec__task-due">
                  <Clock size={14} />
                  {dueText}
                </span>
                {bestTask.score !== undefined && (
                  <span className="smart-rec__score-badge">
                    Score: {bestTask.score}
                  </span>
                )}
              </div>
            </div>

            {/* Score explanation */}
            <div className="smart-rec__reasons">
              {reasons.map((reason, i) => (
                <motion.div
                  key={i}
                  className="smart-rec__reason"
                  initial={{ opacity: 0, x: -10 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: 0.3 + i * 0.08 }}
                >
                  {reason}
                </motion.div>
              ))}
            </div>

            {/* Start button */}
            <motion.button
              className="smart-rec__start-btn"
              onClick={() => {
                void requestFocusFullscreen().then(() => setFocusTask(bestTask.id));
              }}
              whileHover={{ scale: 1.04 }}
              whileTap={{ scale: 0.97 }}
            >
              <Play size={16} />
              Start Now
            </motion.button>

            {/* AI Study Advice */}
            {advice.length > 0 && (
              <div className="smart-rec__advice">
                <div className="smart-rec__advice-title">
                  <Lightbulb size={12} style={{ display: 'inline', verticalAlign: '-2px', marginRight: 4 }} />
                  Study Advice
                </div>
                <div className="smart-rec__advice-list">
                  {advice.map((item, i) => (
                    <motion.div
                      key={i}
                      className={`smart-rec__advice-item smart-rec__advice-item--${item.severity}`}
                      initial={{ opacity: 0, y: 8 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ delay: 0.5 + i * 0.1 }}
                    >
                      <span className="smart-rec__advice-icon">{item.icon}</span>
                      <span className="smart-rec__advice-msg">{item.message}</span>
                    </motion.div>
                  ))}
                </div>
              </div>
            )}
          </>
        ) : (
          <div className="smart-rec__empty">
            <span className="smart-rec__empty-title">All Clear!</span>
            <span className="smart-rec__empty-text">
              No active assignments right now. Add a new task whenever you're ready.
            </span>
          </div>
        )}
      </div>
    </motion.div>
  );
}
