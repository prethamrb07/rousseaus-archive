import { useState, useRef, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  MoreHorizontal,
  CheckCircle2,
  Circle,
  Clock,
  Brain,
  Pencil,
  Trash2,
  Crosshair,
  TrendingUp,
} from 'lucide-react';
import { formatDistanceToNow, isPast } from 'date-fns';
import { Assignment, SUBJECT_COLORS } from '../../types';
import './AssignmentCard.css';

interface AssignmentCardProps {
  assignment: Assignment;
  onEdit: (id: string) => void;
  onComplete: (id: string) => void;
  onDelete: (id: string) => void;
  onFocus: (id: string) => void;
}

const PRIORITY_COLORS: Record<string, string> = {
  critical: 'var(--color-priority-critical)',
  high: 'var(--color-priority-high)',
  medium: 'var(--color-priority-medium)',
  low: 'var(--color-priority-low)',
};

function getDueText(dueDate: string): { text: string; className: string } {
  const due = new Date(dueDate);
  if (isPast(due)) {
    return { text: 'Overdue!', className: 'assignment-card__due--overdue' };
  }

  const hoursLeft = (due.getTime() - Date.now()) / (1000 * 60 * 60);

  if (hoursLeft <= 24) {
    return {
      text: `Due in ${formatDistanceToNow(due)}`,
      className: 'assignment-card__due--urgent',
    };
  }

  return {
    text: `Due ${formatDistanceToNow(due, { addSuffix: true })}`,
    className: '',
  };
}

function getSubjectColor(subject: string): string {
  return SUBJECT_COLORS[subject] ?? 'var(--mono-medium)';
}

export default function AssignmentCard({
  assignment,
  onEdit,
  onComplete,
  onDelete,
  onFocus,
}: AssignmentCardProps) {
  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  const isCompleted = assignment.status === 'completed';
  const isLate = !isCompleted && isPast(new Date(assignment.dueDate));
  const dueInfo = getDueText(assignment.dueDate);
  const subjectColor = getSubjectColor(assignment.subject);
  const effectivePriority = isLate ? 'high' : assignment.priority;

  // Close menu on outside click
  useEffect(() => {
    if (!menuOpen) return;
    function handleClick(e: MouseEvent) {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setMenuOpen(false);
      }
    }
    document.addEventListener('mousedown', handleClick);
    return () => document.removeEventListener('mousedown', handleClick);
  }, [menuOpen]);

  // Difficulty dots (show 10, fill up to difficulty value)
  const difficultyDots = Array.from({ length: 10 }, (_, i) => (
    <span
      key={i}
      className={`assignment-card__dot ${i < assignment.difficulty ? 'assignment-card__dot--filled' : ''}`}
    />
  ));

  return (
    <motion.div
      layout
      layoutId={`card-${assignment.id}`}
      className={`assignment-card ${isCompleted ? 'assignment-card--completed' : ''} ${isLate ? 'assignment-card--late' : ''} ${menuOpen ? 'assignment-card--menu-open' : ''}`}
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, scale: 0.95 }}
      whileHover={{ scale: 1.01 }}
      transition={{ duration: 0.2, ease: "easeOut" as const }}
    >
      {/* Priority strip */}
      <div
        className="assignment-card__priority-strip"
        style={{ background: PRIORITY_COLORS[effectivePriority] }}
      />

      <div className="assignment-card__body">
        {/* Top row */}
        <div className="assignment-card__top-row">
          <button
            className={`assignment-card__checkbox ${isCompleted ? 'assignment-card__checkbox--done' : ''}`}
            onClick={(e) => {
              e.stopPropagation();
              onComplete(assignment.id);
            }}
            aria-label={isCompleted ? 'Mark incomplete' : 'Mark complete'}
            title={isCompleted ? 'Mark incomplete' : 'Mark complete'}
          >
            {isCompleted ? <CheckCircle2 size={18} /> : <Circle size={18} />}
          </button>

          <span
            className="assignment-card__subject"
            style={{ background: subjectColor }}
          >
            {assignment.subject}
          </span>

          {assignment.gradeImpact > 10 && (
            <span className="assignment-card__grade-badge">
              <TrendingUp size={11} />
              {assignment.gradeImpact}%
            </span>
          )}

          {isLate && (
            <span className="assignment-card__late-badge">
              Late · High priority
            </span>
          )}

          {/* Three-dot menu */}
          <div className="assignment-card__menu-wrapper" ref={menuRef}>
            <button
              className="assignment-card__menu-btn"
              onClick={(e) => {
                e.stopPropagation();
                setMenuOpen((prev) => !prev);
              }}
            >
              <MoreHorizontal size={16} />
            </button>

            <AnimatePresence>
              {menuOpen && (
                <motion.div
                  className="assignment-card__menu"
                  initial={{ opacity: 0, scale: 0.9, y: -4 }}
                  animate={{ opacity: 1, scale: 1, y: 0 }}
                  exit={{ opacity: 0, scale: 0.9, y: -4 }}
                  transition={{ duration: 0.15 }}
                >
                  <button
                    className="assignment-card__menu-item"
                    onClick={(e) => {
                      e.stopPropagation();
                      setMenuOpen(false);
                      onEdit(assignment.id);
                    }}
                  >
                    <Pencil size={14} /> Edit
                  </button>
                  <button
                    className="assignment-card__menu-item"
                    onClick={(e) => {
                      e.stopPropagation();
                      setMenuOpen(false);
                      onFocus(assignment.id);
                    }}
                  >
                    <Crosshair size={14} /> Focus
                  </button>
                  <button
                    className="assignment-card__menu-item assignment-card__menu-item--danger"
                    onClick={(e) => {
                      e.stopPropagation();
                      setMenuOpen(false);
                      onDelete(assignment.id);
                    }}
                  >
                    <Trash2 size={14} /> Delete
                  </button>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </div>

        {/* Title */}
        <div className="assignment-card__title" title={assignment.title}>
          {assignment.title}
        </div>

        {/* Due date */}
        <div className={`assignment-card__due ${dueInfo.className}`}>
          <Clock size={12} />
          {dueInfo.text}
        </div>

        {/* Metadata pills */}
        <div className="assignment-card__meta">
          <span className="assignment-card__meta-pill" title={`Difficulty: ${assignment.difficulty}/10`}>
            <span className="assignment-card__difficulty-dots">{difficultyDots}</span>
          </span>

          <span className="assignment-card__meta-pill" title={`Thinking intensity: ${assignment.thinkingIntensity}/10`}>
            <Brain size={11} />
            {assignment.thinkingIntensity}/10
          </span>

          <span className="assignment-card__meta-pill" title={`Estimated: ${assignment.estimatedMinutes} min`}>
            <Clock size={11} />
            {assignment.estimatedMinutes}m
          </span>
        </div>
      </div>

      {/* Progress bar */}
      <div className="assignment-card__progress-wrap">
        <motion.div
          className="assignment-card__progress-bar"
          initial={{ width: 0 }}
          animate={{ width: `${assignment.progress}%` }}
          transition={{ duration: 0.6, ease: 'easeOut' }}
        />
      </div>
    </motion.div>
  );
}
