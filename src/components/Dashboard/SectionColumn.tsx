import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { ChevronDown } from 'lucide-react';
import { DashboardSection, Assignment, SECTION_META } from '../../types';
import { useStore } from '../../store/useStore';
import AssignmentCard from './AssignmentCard';
import { requestFocusFullscreen } from '../../utils/focusFullscreen';
import './SectionColumn.css';

interface SectionColumnProps {
  section: DashboardSection;
  assignments: Assignment[];
  defaultCollapsed?: boolean;
}

const EMPTY_MESSAGES: Record<DashboardSection, string> = {
  'do-now': "Nothing urgent — you're on top of things!",
  'high-impact': 'No high-impact tasks right now.',
  'quick-wins': 'No quick wins available.',
  'deep-focus': 'No deep focus tasks at the moment.',
  'upcoming': 'Nothing on the horizon yet.',
  'completed': 'Complete a task to see it here!',
};

export default function SectionColumn({
  section,
  assignments,
  defaultCollapsed = false,
}: SectionColumnProps) {
  const [collapsed, setCollapsed] = useState(defaultCollapsed);
  const meta = SECTION_META[section];

  const openTaskModal = useStore((s) => s.openTaskModal);
  const completeAssignment = useStore((s) => s.completeAssignment);
  const deleteAssignment = useStore((s) => s.deleteAssignment);
  const setFocusTask = useStore((s) => s.setFocusTask);

  const containerVariants = {
    hidden: { opacity: 0 },
    visible: {
      opacity: 1,
      transition: {
        staggerChildren: 0.06,
      },
    },
    exit: { opacity: 0 },
  };

  const cardVariants = {
    hidden: { opacity: 0, y: 12 },
    visible: { opacity: 1, y: 0, transition: { duration: 0.25, ease: "easeOut" as const } },
  };

  return (
    <div className="section-column">
      {/* Header */}
      <button
        className="section-column__header"
        onClick={() => setCollapsed((prev) => !prev)}
        type="button"
      >
        <div className="section-column__accent" style={{ background: meta.color }} />
        <span className="section-column__emoji">{meta.icon}</span>
        <span className="section-column__label">{meta.label}</span>
        <span className="section-column__count">{assignments.length}</span>
        <span
          className={`section-column__chevron ${!collapsed ? 'section-column__chevron--open' : ''}`}
        >
          <ChevronDown size={18} />
        </span>
      </button>

      {/* Cards list */}
      <AnimatePresence initial={false}>
        {!collapsed && (
          <motion.div
            className="section-column__list"
            initial="hidden"
            animate="visible"
            exit="exit"
            variants={containerVariants}
          >
            {assignments.length === 0 ? (
              <motion.div
                className="section-column__empty"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
              >
                <span className="section-column__empty-icon">{meta.icon}</span>
                <span className="section-column__empty-text">
                  {EMPTY_MESSAGES[section]}
                </span>
              </motion.div>
            ) : (
              assignments.map((assignment) => (
                <motion.div key={assignment.id} variants={cardVariants}>
                  <AssignmentCard
                    assignment={assignment}
                    onEdit={(id) => openTaskModal(id)}
                    onComplete={(id) => completeAssignment(id)}
                    onDelete={(id) => deleteAssignment(id)}
                    onFocus={(id) => {
                      void requestFocusFullscreen().then(() => setFocusTask(id));
                    }}
                  />
                </motion.div>
              ))
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
