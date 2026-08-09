import { useState, useEffect, useCallback, useMemo, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Play,
  Pause,
  RotateCcw,
  CheckCircle2,
  Clock,
  ChevronRight,
  FileText,
  Crosshair,
  Maximize2,
  Lock,
  Timer,
  Coffee,
  Minus,
  Plus,
} from 'lucide-react';
import { useStore } from '../../store/useStore';
import { Waves } from '../ui/wave-background';
import { formatDistanceToNow } from 'date-fns';
import { useFocusLock } from '../../hooks/useFocusLock';
import './FocusMode.css';

const MOTIVATIONAL_QUOTES = [
  "You've got this.",
  'Stay focused, stay sharp.',
  'One step at a time.',
  'Almost there. Keep going.',
  'Deep work creates deep results.',
  'Progress, not perfection.',
  "You're building momentum.",
  'Great focus session.',
];

export function FocusMode() {
  const focusTaskId = useStore((s) => s.focusTaskId);
  const assignments = useStore((s) => s.assignments);
  const updateAssignment = useStore((s) => s.updateAssignment);
  const completeAssignment = useStore((s) => s.completeAssignment);
  const setFocusTask = useStore((s) => s.setFocusTask);
  const setFocusDurations = useStore((s) => s.setFocusDurations);
  const focusMinutes = useStore((s) => s.preferences.focusMinutes ?? 25);
  const breakMinutes = useStore((s) => s.preferences.breakMinutes ?? 5);
  const workDuration = focusMinutes * 60;
  const breakDuration = breakMinutes * 60;

  const containerRef = useRef<HTMLDivElement>(null);

  const task = useMemo(
    () => assignments.find((a) => a.id === focusTaskId),
    [assignments, focusTaskId]
  );

  const { needsReentry, enterFullscreen, releaseLock } = useFocusLock(!!task, containerRef);

  const [timeRemaining, setTimeRemaining] = useState(workDuration);
  const [isRunning, setIsRunning] = useState(false);
  const [isBreak, setIsBreak] = useState(false);
  const [showNotes, setShowNotes] = useState(false);
  const [timerComplete, setTimerComplete] = useState(false);
  const [quoteIndex, setQuoteIndex] = useState(0);
  // Focus time left when the user interrupts a session to take a break
  const [pausedFocusRemaining, setPausedFocusRemaining] = useState<number | null>(null);
  const pausedFocusRemainingRef = useRef<number | null>(null);

  const savePausedFocusRemaining = useCallback((seconds: number | null) => {
    pausedFocusRemainingRef.current = seconds;
    setPausedFocusRemaining(seconds);
  }, []);

  const updateFocusMinutes = useCallback((nextMinutes: number) => {
    const clampedMinutes = Math.min(90, Math.max(5, nextMinutes));
    setFocusDurations(clampedMinutes, breakMinutes);
    setIsRunning(false);
    setIsBreak(false);
    savePausedFocusRemaining(null);
    setTimeRemaining(clampedMinutes * 60);
  }, [breakMinutes, savePausedFocusRemaining, setFocusDurations]);

  const updateBreakMinutes = useCallback((nextMinutes: number) => {
    const clampedMinutes = Math.min(30, Math.max(1, nextMinutes));
    setFocusDurations(focusMinutes, clampedMinutes);
    setIsRunning(false);
    setIsBreak(true);
    setTimeRemaining(clampedMinutes * 60);
  }, [focusMinutes, setFocusDurations]);

  // Rotate motivational quotes
  useEffect(() => {
    const interval = setInterval(() => {
      setQuoteIndex((prev) => (prev + 1) % MOTIVATIONAL_QUOTES.length);
    }, 8000);
    return () => clearInterval(interval);
  }, []);

  // Timer logic — focus ↔ break cycles automatically while running
  useEffect(() => {
    if (!isRunning) return;

    const interval = setInterval(() => {
      setTimeRemaining((prev) => {
        if (prev > 1) return prev - 1;

        setTimerComplete(true);
        setTimeout(() => setTimerComplete(false), 1500);

        if (isBreak) {
          // Break finished → resume paused focus, or start a fresh session
          setIsBreak(false);
          const resumeAt = pausedFocusRemainingRef.current;
          pausedFocusRemainingRef.current = null;
          setPausedFocusRemaining(null);
          return resumeAt ?? workDuration;
        }

        // Focus finished → start break (session complete; nothing to resume)
        pausedFocusRemainingRef.current = null;
        setPausedFocusRemaining(null);
        setIsBreak(true);
        return breakDuration;
      });
    }, 1000);

    return () => clearInterval(interval);
  }, [breakDuration, isRunning, isBreak, workDuration]);

  const handleReset = useCallback(() => {
    setIsRunning(false);
    if (!isBreak) {
      savePausedFocusRemaining(null);
    }
    setTimeRemaining(isBreak ? breakDuration : workDuration);
  }, [breakDuration, isBreak, savePausedFocusRemaining, workDuration]);

  const handleStartBreak = useCallback(() => {
    if (!isBreak) {
      savePausedFocusRemaining(timeRemaining);
    }
    setIsBreak(true);
    setTimeRemaining(breakDuration);
    setIsRunning(true);
  }, [breakDuration, isBreak, savePausedFocusRemaining, timeRemaining]);

  const handleStartFocus = useCallback(() => {
    setIsBreak(false);
    setTimeRemaining(pausedFocusRemaining ?? workDuration);
    savePausedFocusRemaining(null);
    setIsRunning(true);
  }, [pausedFocusRemaining, savePausedFocusRemaining, workDuration]);

  const handleProgressUpdate = useCallback(
    (increment: number) => {
      if (!task) return;
      const newProgress = Math.min(100, task.progress + increment);
      updateAssignment(task.id, {
        progress: newProgress,
        status: newProgress >= 100 ? 'completed' : 'in-progress',
        ...(newProgress >= 100 ? { completedAt: new Date().toISOString() } : {}),
      });
    },
    [task, updateAssignment]
  );

  const handleComplete = useCallback(async () => {
    if (!task) return;

    completeAssignment(task.id);
    await releaseLock();
    setFocusTask(null);
  }, [completeAssignment, releaseLock, setFocusTask, task]);

  const totalDuration = isBreak ? breakDuration : workDuration;
  const circumference = 2 * Math.PI * 100;
  const progress = ((totalDuration - timeRemaining) / totalDuration);
  const strokeDashoffset = circumference * (1 - progress);

  const minutes = Math.floor(timeRemaining / 60);
  const seconds = timeRemaining % 60;
  const timeDisplay = `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;

  // Empty state
  if (!task) {
    return (
      <div className="focus-mode">
        <Waves className="focus-wave-bg" strokeColor="#ffffff" backgroundColor="#000000" pointerSize={0} />

        <motion.div
          className="focus-empty"
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.4 }}
        >
          <div className="focus-empty-icon">
            <Crosshair size={32} />
          </div>
          <h2>No Task Selected</h2>
          <p>Select a task from your dashboard to enter Focus Mode</p>
          <button className="focus-empty-btn" onClick={() => setFocusTask(null)}>
            Go to Dashboard
          </button>
        </motion.div>
      </div>
    );
  }

  return (
    <div className="focus-mode focus-mode--locked" ref={containerRef}>
      <Waves className="focus-wave-bg" strokeColor="#ffffff" backgroundColor="#000000" pointerSize={0} />

      <AnimatePresence>
        {needsReentry && (
          <motion.div
            className="focus-lock-overlay"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
          >
            <div className="focus-lock-card">
              <Lock size={28} />
              <h3>Fullscreen required</h3>
              <p>Focus Mode stays locked until this assignment is complete.</p>
              <button type="button" className="focus-lock-resume-btn" onClick={() => void enterFullscreen()}>
                <Maximize2 size={16} />
                Resume fullscreen
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      <div className="focus-lock-badge">
        <Lock size={12} />
        Fullscreen locked
      </div>
      {/* Timer complete flash */}
      <AnimatePresence>
        {timerComplete && (
          <motion.div
            className="focus-timer-complete-flash"
            initial={{ opacity: 0 }}
            animate={{ opacity: 0.3 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.8 }}
          />
        )}
      </AnimatePresence>

      {/* Main content */}
      <motion.div
        className="focus-content"
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5, ease: "easeOut" as const }}
      >
        {/* Timer ring */}
        <div className="focus-timer-container">
          <svg className="focus-timer-svg" viewBox="0 0 220 220">
            <defs>
              <linearGradient id="timerGradient" x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="var(--mono-medium)" />
                <stop offset="100%" stopColor="var(--color-primary)" />
              </linearGradient>
            </defs>
            <circle
              className="focus-timer-bg-ring"
              cx="110"
              cy="110"
              r="100"
            />
            <circle
              className="focus-timer-ring"
              cx="110"
              cy="110"
              r="100"
              stroke="url(#timerGradient)"
              strokeDasharray={circumference}
              strokeDashoffset={strokeDashoffset}
            />
          </svg>

          <div className="focus-timer-display">
            <span className="focus-timer-time">{timeDisplay}</span>
            <span className={`focus-timer-label ${isBreak ? 'break-label' : ''}`}>
              {isBreak ? 'Break Time' : 'Focus Session'}
            </span>
          </div>
        </div>

        {/* Controls */}
        <div className="focus-controls">
          <motion.button
            className="focus-control-btn secondary"
            onClick={handleReset}
            aria-label="Reset timer"
            title="Reset timer"
            whileHover={{ scale: 1.08 }}
            whileTap={{ scale: 0.92 }}
          >
            <RotateCcw size={18} />
          </motion.button>

          <motion.button
            className="focus-control-btn primary"
            onClick={() => setIsRunning(!isRunning)}
            aria-label={isRunning ? 'Pause timer' : 'Start timer'}
            title={isRunning ? 'Pause timer' : 'Start timer'}
            whileHover={{ scale: 1.05 }}
            whileTap={{ scale: 0.92 }}
          >
            {isRunning ? <Pause size={24} /> : <Play size={24} />}
          </motion.button>

          <motion.button
            className="focus-control-btn secondary"
            onClick={() => void handleComplete()}
            aria-label="Complete task"
            whileHover={{ scale: 1.08 }}
            whileTap={{ scale: 0.92 }}
            title="Mark complete"
          >
            <CheckCircle2 size={18} />
          </motion.button>
        </div>

        <motion.button
          type="button"
          className={`focus-phase-btn ${isBreak ? 'is-break' : ''}`}
          onClick={isBreak ? handleStartFocus : handleStartBreak}
          aria-label={isBreak ? 'Start focus' : 'Start break'}
          whileHover={{ scale: 1.02 }}
          whileTap={{ scale: 0.97 }}
        >
          {isBreak ? <Timer size={16} /> : <Coffee size={16} />}
          {isBreak ? 'Start Focus' : 'Start Break'}
        </motion.button>

        <div className="focus-duration-panel" aria-label="Timer duration controls">
          <div className="focus-duration-row">
            <span className="focus-duration-label">
              <Timer size={15} aria-hidden />
              <span>Focus</span>
            </span>
            <div className="focus-duration-stepper">
              <button
                type="button"
                onClick={() => updateFocusMinutes(focusMinutes - 5)}
                disabled={focusMinutes <= 5}
                aria-label="Decrease focus timer"
              >
                <Minus size={14} />
              </button>
              <span>{focusMinutes} min</span>
              <button
                type="button"
                onClick={() => updateFocusMinutes(focusMinutes + 5)}
                disabled={focusMinutes >= 90}
                aria-label="Increase focus timer"
              >
                <Plus size={14} />
              </button>
            </div>
          </div>

          <div className="focus-duration-row">
            <span className="focus-duration-label">
              <Coffee size={15} aria-hidden />
              <span>Break</span>
            </span>
            <div className="focus-duration-stepper">
              <button
                type="button"
                onClick={() => updateBreakMinutes(breakMinutes - 1)}
                disabled={breakMinutes <= 1}
                aria-label="Decrease break timer"
              >
                <Minus size={14} />
              </button>
              <span>{breakMinutes} min</span>
              <button
                type="button"
                onClick={() => updateBreakMinutes(breakMinutes + 1)}
                disabled={breakMinutes >= 30}
                aria-label="Increase break timer"
              >
                <Plus size={14} />
              </button>
            </div>
          </div>
        </div>

        {/* Task info */}
        <div className="focus-task-info">
          <h2 className="focus-task-title">{task.title}</h2>
          <div className="focus-task-meta">
            <span className="focus-subject-badge">
              {task.subject}
            </span>
            <span className="focus-due-date">
              <Clock size={14} />
              Due {formatDistanceToNow(new Date(task.dueDate), { addSuffix: true })}
            </span>
          </div>
        </div>

        {/* Progress */}
        <div className="focus-progress-section">
          <div className="focus-progress-header">
            <span className="focus-progress-label">Progress</span>
            <span className="focus-progress-value">{task.progress}%</span>
          </div>
          <div className="focus-progress-bar">
            <motion.div
              className="focus-progress-fill"
              initial={{ width: 0 }}
              animate={{ width: `${task.progress}%` }}
              transition={{ duration: 0.5, ease: "easeOut" as const }}
            />
          </div>
          <div className="focus-progress-btns">
            <button className="focus-progress-quick-btn" onClick={() => handleProgressUpdate(10)}>
              +10%
            </button>
            <button className="focus-progress-quick-btn" onClick={() => handleProgressUpdate(25)}>
              +25%
            </button>
            <button
              className="focus-progress-quick-btn complete-btn"
              onClick={() => void handleComplete()}
            >
              Complete ✓
            </button>
          </div>
        </div>

        {/* Motivational text */}
        <AnimatePresence mode="wait">
          <motion.p
            key={quoteIndex}
            className="focus-motivation"
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.3 }}
          >
            {MOTIVATIONAL_QUOTES[quoteIndex]}
          </motion.p>
        </AnimatePresence>

        {/* Notes */}
        {task.notes && (
          <div className="focus-notes-section">
            <button
              className={`focus-notes-toggle ${showNotes ? 'open' : ''}`}
              onClick={() => setShowNotes(!showNotes)}
            >
              <FileText size={14} />
              Assignment Notes
              <ChevronRight size={14} />
            </button>
            <AnimatePresence>
              {showNotes && (
                <motion.div
                  className="focus-notes-content"
                  initial={{ height: 0, opacity: 0 }}
                  animate={{ height: 'auto', opacity: 1 }}
                  exit={{ height: 0, opacity: 0 }}
                  transition={{ duration: 0.25 }}
                >
                  {task.notes}
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        )}
      </motion.div>
    </div>
  );
}

export default FocusMode;
