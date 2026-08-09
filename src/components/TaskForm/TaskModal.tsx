import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X, Clock, Brain, Target, BookOpen, AlertTriangle } from 'lucide-react';
import { useStore } from '../../store/useStore';
import type { Assignment, Priority } from '../../types';
import './TaskModal.css';

/* ——— Constants ——— */
const DURATION_PRESETS = [15, 30, 45, 60, 90, 120] as const;
const MINUTE_OPTIONS = Array.from({ length: 60 }, (_, i) => i);
const MONTH_OPTIONS = [
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'May',
  'Jun',
  'Jul',
  'Aug',
  'Sep',
  'Oct',
  'Nov',
  'Dec',
] as const;

const PRIORITY_OPTIONS: { value: Priority; label: string; className: string }[] = [
  { value: 'low', label: 'Low', className: 'priority-low' },
  { value: 'medium', label: 'Medium', className: 'priority-medium' },
  { value: 'high', label: 'High', className: 'priority-high' },
  { value: 'critical', label: 'Critical', className: 'priority-critical' },
];

interface FormState {
  title: string;
  subject: string;
  dueDate: string;
  estimatedMinutes: number;
  difficulty: number;
  thinkingIntensity: number;
  gradeImpact: number;
  priority: Priority;
  notes: string;
  progress: number;
}

/* ——— Helpers ——— */

/** Returns a monochrome color for a 1-10 scale value. */
function scaleColor(value: number): string {
  if (value <= 3) return '#8f8f8f';
  if (value <= 5) return '#b5b5b5';
  if (value <= 7) return '#d8d8d8';
  return '#ffffff';
}

/** Generates a gradient string for the difficulty / thinking slider fill */
function sliderGradient(): string {
  return `linear-gradient(90deg, #7a7a7a 0%, #c7c7c7 50%, #ffffff 100%)`;
}

/** Convert an ISO string to the datetime-local input format */
function toDatetimeLocalValue(iso: string): string {
  if (!iso) return '';
  const d = new Date(iso);
  const pad = (n: number) => n.toString().padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

function defaultDueDateValue(): string {
  const d = new Date();
  d.setDate(d.getDate() + 1);
  d.setHours(23, 45, 0, 0);
  return toDatetimeLocalValue(d.toISOString());
}

function createInitialFormState(): FormState {
  return {
    title: '',
    subject: '',
    dueDate: defaultDueDateValue(),
    estimatedMinutes: 30,
    difficulty: 5,
    thinkingIntensity: 5,
    gradeImpact: 50,
    priority: 'medium',
    notes: '',
    progress: 0,
  };
}

function getTimePart(value: string): { hour: number; minute: number } {
  const [, time = '23:45'] = value.split('T');
  const [hour = '23', minute = '45'] = time.split(':');
  return { hour: Number(hour), minute: Number(minute) };
}

function getDateParts(value: string): { year: number; month: number; day: number; hour: number; minute: number } {
  const fallback = defaultDueDateValue();
  const [date = fallback.split('T')[0]] = value.split('T');
  const [year, month, day] = date.split('-').map(Number);
  const { hour, minute } = getTimePart(value || fallback);

  return {
    year,
    month,
    day,
    hour,
    minute,
  };
}

function getDaysInMonth(year: number, month: number): number {
  return new Date(year, month, 0).getDate();
}

function combineDateTimeParts(year: number, month: number, day: number, hour: number, minute: number): string {
  const safeDay = Math.min(day, getDaysInMonth(year, month));
  return `${year}-${month.toString().padStart(2, '0')}-${safeDay.toString().padStart(2, '0')}T${hour.toString().padStart(2, '0')}:${minute.toString().padStart(2, '0')}`;
}

function createYearOptions(selectedYear: number) {
  const currentYear = new Date().getFullYear();
  const start = Math.min(currentYear, selectedYear);
  const end = Math.max(currentYear + 1, selectedYear);
  return Array.from({ length: end - start + 1 }, (_, i) => start + i);
}

/* ——— Sub-components ——— */

interface CustomSliderProps {
  label: string;
  icon?: React.ReactNode;
  value: number;
  min?: number;
  max?: number;
  onChange: (v: number) => void;
}

const CustomSlider: React.FC<CustomSliderProps> = ({ label, icon, value, min = 1, max = 10, onChange }) => {
  const fillPct = ((value - min) / (max - min)) * 100;
  const color = scaleColor(value);

  return (
    <div className="custom-slider">
      <div className="slider-header">
        <span className="form-label">
          {icon}
          {label}
        </span>
        <span className="slider-value" style={{ color }}>{value}</span>
      </div>

      <div className="slider-track-wrapper">
        <div
          className="slider-track-fill"
          style={{
            width: `${fillPct}%`,
            background: sliderGradient(),
            clipPath: `inset(0 ${100 - fillPct}% 0 0)`,
            /* We render the full gradient and clip it so the hue progression is consistent */
          }}
        />
        {/* Unclipped full gradient for track fill */}
        <div
          className="slider-track-fill"
          style={{
            width: '100%',
            background: sliderGradient(),
            clipPath: `inset(0 ${100 - fillPct}% 0 0)`,
          }}
        />
        <input
          type="range"
          className="slider-input"
          min={min}
          max={max}
          step={1}
          value={value}
          onChange={(e) => onChange(Number(e.target.value))}
        />
      </div>

      <div className="slider-dots">
        {Array.from({ length: max - min + 1 }, (_, i) => {
          const dotVal = min + i;
          const dotColor = scaleColor(dotVal);
          const active = dotVal <= value;
          return (
            <span
              key={dotVal}
              className={`slider-dot ${active ? '' : 'inactive'}`}
              style={{ backgroundColor: dotColor }}
            />
          );
        })}
      </div>
    </div>
  );
};

interface DueDateScrollerProps {
  value: string;
  hasError: boolean;
  onChange: (value: string) => void;
  onBlur: () => void;
}

const DueDateScroller: React.FC<DueDateScrollerProps> = ({ value, hasError, onChange, onBlur }) => {
  const { year, month, day, hour, minute } = getDateParts(value);
  const yearOptions = createYearOptions(year);
  const dayOptions = Array.from({ length: getDaysInMonth(year, month) }, (_, i) => i + 1);

  const update = (updates: Partial<{ year: number; month: number; day: number; hour: number; minute: number }>) => {
    onChange(combineDateTimeParts(
      updates.year ?? year,
      updates.month ?? month,
      updates.day ?? day,
      updates.hour ?? hour,
      updates.minute ?? minute,
    ));
  };

  return (
    <div className={`due-scroll-picker ${hasError ? 'error' : ''}`} onBlur={onBlur}>
      <div className="due-scroll-column" aria-label="Due month">
        {MONTH_OPTIONS.map((label, index) => (
          <button
            key={label}
            type="button"
            className={`due-scroll-option ${month === index + 1 ? 'active' : ''}`}
            onClick={() => update({ month: index + 1 })}
          >
            {label}
          </button>
        ))}
      </div>

      <div className="due-scroll-column" aria-label="Due day">
        {dayOptions.map((nextDay) => (
          <button
            key={nextDay}
            type="button"
            className={`due-scroll-option ${day === nextDay ? 'active' : ''}`}
            onClick={() => update({ day: nextDay })}
          >
            {nextDay}
          </button>
        ))}
      </div>

      <div className="due-scroll-column" aria-label="Due year">
        {yearOptions.map((nextYear) => (
          <button
            key={nextYear}
            type="button"
            className={`due-scroll-option ${year === nextYear ? 'active' : ''}`}
            onClick={() => update({ year: nextYear })}
          >
            {nextYear}
          </button>
        ))}
      </div>

      <div className="due-scroll-column" aria-label="Due hour">
        {Array.from({ length: 24 }, (_, i) => (
          <button
            key={i}
            type="button"
            className={`due-scroll-option ${hour === i ? 'active' : ''}`}
            onClick={() => update({ hour: i })}
          >
            {i.toString().padStart(2, '0')}
          </button>
        ))}
      </div>

      <div className="due-scroll-column" aria-label="Due minute">
        {MINUTE_OPTIONS.map((nextMinute) => (
          <button
            key={nextMinute}
            type="button"
            className={`due-scroll-option ${minute === nextMinute ? 'active' : ''}`}
            onClick={() => update({ minute: nextMinute })}
          >
            {nextMinute.toString().padStart(2, '0')}
          </button>
        ))}
      </div>
    </div>
  );
};

/* ——— Main Component ——— */

function assignmentToFormState(editingTask?: Assignment): FormState {
  if (!editingTask) return createInitialFormState();

  return {
    title: editingTask.title,
    subject: editingTask.subject,
    dueDate: toDatetimeLocalValue(editingTask.dueDate),
    estimatedMinutes: editingTask.estimatedMinutes,
    difficulty: editingTask.difficulty,
    thinkingIntensity: editingTask.thinkingIntensity,
    gradeImpact: editingTask.gradeImpact,
    priority: editingTask.priority,
    notes: editingTask.notes,
    progress: editingTask.progress,
  };
}

interface TaskModalFormProps {
  editingTask?: Assignment;
  subjects: string[];
  onSubmit: (payload: Omit<Assignment, 'id' | 'createdAt' | 'score' | 'section'>) => void;
  onClose: () => void;
}

const TaskModalForm: React.FC<TaskModalFormProps> = ({
  editingTask,
  subjects,
  onSubmit,
  onClose,
}) => {
  const [form, setForm] = useState<FormState>(() => assignmentToFormState(editingTask));
  const [touched, setTouched] = useState<Record<string, boolean>>({});

  /* ——— Field updaters ——— */
  const set = useCallback(
    <K extends keyof FormState>(key: K, value: FormState[K]) => {
      setForm((prev) => ({ ...prev, [key]: value }));
    },
    [],
  );

  const touch = useCallback((key: string) => {
    setTouched((prev) => ({ ...prev, [key]: true }));
  }, []);

  /* ——— Validation ——— */
  const errors = useMemo(() => {
    const e: Partial<Record<keyof FormState, string>> = {};
    if (!form.title.trim()) e.title = 'Title is required';
    if (!form.subject.trim()) e.subject = 'Subject is required';
    if (!form.dueDate) e.dueDate = 'Due date is required';
    return e;
  }, [form.title, form.subject, form.dueDate]);

  const isValid = Object.keys(errors).length === 0;

  /* ——— Submit ——— */
  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    // Force touch all fields to show errors
    setTouched({ title: true, subject: true, dueDate: true });

    if (!isValid) return;

    onSubmit({
      title: form.title.trim(),
      subject: form.subject.trim(),
      dueDate: new Date(form.dueDate).toISOString(),
      estimatedMinutes: form.estimatedMinutes,
      difficulty: form.difficulty,
      thinkingIntensity: form.thinkingIntensity,
      gradeImpact: form.gradeImpact,
      priority: form.priority,
      notes: form.notes.trim(),
      progress: form.progress,
      status: form.progress >= 100 ? 'completed' : form.progress > 0 ? 'in-progress' : 'todo',
    });
  };

  /* ——— Close on Escape ——— */
  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', handler);
    return () => document.removeEventListener('keydown', handler);
  }, [onClose]);

  return (
    <>
      {/* Header */}
      <div className="task-modal-header">
        <h2 className="task-modal-title">
          {editingTask ? 'Edit Assignment' : 'New Assignment'}
        </h2>
        <button className="task-modal-close" onClick={onClose} aria-label="Close">
          <X size={18} />
        </button>
      </div>

      {/* Form */}
      <form className="task-form" onSubmit={handleSubmit} noValidate>
              {/* Title */}
              <div className="form-group task-form-full">
                <label className="form-label">
                  <BookOpen size={14} />
                  Title
                </label>
                <input
                  type="text"
                  className={`form-input form-input-title ${touched.title && errors.title ? 'error' : ''}`}
                  placeholder="What's the assignment?"
                  value={form.title}
                  onChange={(e) => set('title', e.target.value)}
                  onBlur={() => touch('title')}
                  autoFocus
                />
                {touched.title && errors.title && <span className="form-error">{errors.title}</span>}
              </div>

              {/* Subject + Due Date row */}
              <div className="task-form-grid">
                <div className="form-group">
                  <label className="form-label">Subject</label>
                  <input
                    type="text"
                    className={`form-input ${touched.subject && errors.subject ? 'error' : ''}`}
                    placeholder="e.g. Mathematics"
                    value={form.subject}
                    list="subject-suggestions"
                    onChange={(e) => set('subject', e.target.value)}
                    onBlur={() => touch('subject')}
                  />
                  <datalist id="subject-suggestions">
                    {subjects.map((s) => (
                      <option key={s} value={s} />
                    ))}
                  </datalist>
                  {touched.subject && errors.subject && (
                    <span className="form-error">{errors.subject}</span>
                  )}
                </div>

                <div className="form-group">
                  <label className="form-label">
                    <Clock size={14} />
                    Due Date
                  </label>
                  <DueDateScroller
                    value={form.dueDate}
                    hasError={!!(touched.dueDate && errors.dueDate)}
                    onChange={(value) => set('dueDate', value)}
                    onBlur={() => touch('dueDate')}
                  />
                  {touched.dueDate && errors.dueDate && (
                    <span className="form-error">{errors.dueDate}</span>
                  )}
                </div>
              </div>

              {/* Duration */}
              <div className="form-group">
                <label className="form-label">
                  <Clock size={14} />
                  Estimated Duration
                </label>
                <div className="number-input-wrapper">
                  <button
                    type="button"
                    className="number-btn"
                    onClick={() => set('estimatedMinutes', Math.max(5, form.estimatedMinutes - 5))}
                  >
                    −
                  </button>
                  <input
                    type="number"
                    className="form-input"
                    min={5}
                    max={480}
                    value={form.estimatedMinutes}
                    onChange={(e) => set('estimatedMinutes', Math.max(5, Number(e.target.value)))}
                  />
                  <span className="number-suffix">min</span>
                  <button
                    type="button"
                    className="number-btn"
                    onClick={() => set('estimatedMinutes', Math.min(480, form.estimatedMinutes + 5))}
                  >
                    +
                  </button>
                </div>
                <div className="duration-presets">
                  {DURATION_PRESETS.map((d) => (
                    <button
                      key={d}
                      type="button"
                      className={`duration-pill ${form.estimatedMinutes === d ? 'active' : ''}`}
                      onClick={() => set('estimatedMinutes', d)}
                    >
                      {d}m
                    </button>
                  ))}
                </div>
              </div>

              {/* Difficulty + Thinking Intensity side-by-side */}
              <div className="task-form-grid">
                <div className="form-group">
                  <CustomSlider
                    label="Difficulty"
                    icon={<Target size={14} />}
                    value={form.difficulty}
                    onChange={(v) => set('difficulty', v)}
                  />
                </div>

                <div className="form-group">
                  <CustomSlider
                    label="Thinking Intensity"
                    icon={<Brain size={14} />}
                    value={form.thinkingIntensity}
                    onChange={(v) => set('thinkingIntensity', v)}
                  />
                </div>
              </div>

              {/* Grade Impact + Priority side-by-side */}
              <div className="task-form-grid">
                <div className="form-group">
                  <label className="form-label">
                    <AlertTriangle size={14} />
                    Grade Impact
                  </label>
                  <div className="percent-input-wrapper">
                    <input
                      type="number"
                      className="form-input"
                      min={0}
                      max={100}
                      value={form.gradeImpact}
                      onChange={(e) =>
                        set('gradeImpact', Math.min(100, Math.max(0, Number(e.target.value))))
                      }
                    />
                    <span className="percent-suffix">%</span>
                  </div>
                </div>

                <div className="form-group">
                  <label className="form-label">Priority</label>
                  <div className="priority-pills">
                    {PRIORITY_OPTIONS.map((opt) => (
                      <button
                        key={opt.value}
                        type="button"
                        className={`priority-pill ${opt.className} ${form.priority === opt.value ? 'active' : ''}`}
                        onClick={() => set('priority', opt.value)}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              {/* Progress */}
              <div className="form-group">
                <label className="form-label">Progress</label>
                <div className="progress-bar-display">
                  <div className="slider-track-wrapper" style={{ flex: 1 }}>
                    <div
                      className="slider-track-fill"
                      style={{
                        width: `${form.progress}%`,
                        background: `linear-gradient(90deg, var(--mono-muted), var(--color-primary))`,
                      }}
                    />
                    <input
                      type="range"
                      className="slider-input"
                      min={0}
                      max={100}
                      step={5}
                      value={form.progress}
                      onChange={(e) => set('progress', Number(e.target.value))}
                    />
                  </div>
                  <span className="progress-percent">{form.progress}%</span>
                </div>
              </div>

              {/* Notes */}
              <div className="form-group">
                <label className="form-label">Notes</label>
                <textarea
                  className="form-textarea"
                  placeholder="Any notes, instructions, or reminders..."
                  value={form.notes}
                  onChange={(e) => set('notes', e.target.value)}
                  rows={3}
                />
              </div>

              {/* Actions */}
              <div className="task-form-actions">
                <button type="button" className="btn-cancel" onClick={onClose}>
                  Cancel
                </button>
                <button type="submit" className="btn-submit" disabled={!isValid && Object.keys(touched).length > 0}>
                  {editingTask ? 'Save Changes' : 'Add Assignment'}
                </button>
              </div>
            </form>
    </>
  );
};

const TaskModal: React.FC = () => {
  const isOpen = useStore((s) => s.isTaskModalOpen);
  const editingTaskId = useStore((s) => s.editingTaskId);
  const assignments = useStore((s) => s.assignments);
  const subjects = useStore((s) => s.preferences.subjects);
  const addAssignment = useStore((s) => s.addAssignment);
  const updateAssignment = useStore((s) => s.updateAssignment);
  const closeTaskModal = useStore((s) => s.closeTaskModal);

  const editingTask = useMemo(
    () => (editingTaskId ? assignments.find((a) => a.id === editingTaskId) : undefined),
    [editingTaskId, assignments],
  );

  const handleSubmit = useCallback(
    (payload: Omit<Assignment, 'id' | 'createdAt' | 'score' | 'section'>) => {
      if (editingTask) {
        updateAssignment(editingTask.id, payload);
      } else {
        addAssignment(payload);
      }
      closeTaskModal();
    },
    [editingTask, updateAssignment, addAssignment, closeTaskModal],
  );

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          className="task-modal-overlay"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.2 }}
          onClick={(e) => {
            if (e.target === e.currentTarget) closeTaskModal();
          }}
        >
          <motion.div
            className="task-modal"
            initial={{ opacity: 0, scale: 0.95, y: 12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: 12 }}
            transition={{ duration: 0.25, ease: "easeOut" as const }}
            role="dialog"
            aria-modal
            aria-label={editingTask ? 'Edit Assignment' : 'New Assignment'}
          >
            <TaskModalForm
              key={editingTaskId ?? 'new'}
              editingTask={editingTask}
              subjects={subjects}
              onSubmit={handleSubmit}
              onClose={closeTaskModal}
            />
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};

export default TaskModal;
