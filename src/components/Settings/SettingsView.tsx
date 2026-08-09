import { useState, useMemo } from 'react';
import { motion } from 'framer-motion';
import {
  Scale,
  Trophy,
  Zap,
  Timer,
  Clock,
  Target,
  Mountain,
  Brain,
  Flag,
  Palette,
  Plus,
  BookOpen,
  Coffee,
} from 'lucide-react';
import { useStore } from '../../store/useStore';
import { ScoringWeights, WeightPreset, SUBJECT_COLORS } from '../../types';
import './SettingsView.css';

const PRESET_INFO: {
  key: Exclude<WeightPreset, 'custom'>;
  name: string;
  description: string;
  icon: React.ReactNode;
}[] = [
  { key: 'balanced', name: 'Balanced', description: 'Equal weight across all factors', icon: <Scale size={20} /> },
  { key: 'grade-hunter', name: 'Grade Hunter', description: 'Maximize academic impact', icon: <Trophy size={20} /> },
  { key: 'efficiency', name: 'Efficiency', description: 'Quick wins and fast tasks first', icon: <Zap size={20} /> },
  { key: 'deadline-fighter', name: 'Deadline Fighter', description: 'Urgency above everything', icon: <Timer size={20} /> },
];

const WEIGHT_FIELDS: {
  key: keyof ScoringWeights;
  label: string;
  icon: React.ReactNode;
  color: string;
}[] = [
  { key: 'urgency', label: 'Urgency', icon: <Clock size={16} />, color: '#f5f5f5' },
  { key: 'gradeImpact', label: 'Grade Impact', icon: <Target size={16} />, color: '#d8d8d8' },
  { key: 'difficulty', label: 'Difficulty', icon: <Mountain size={16} />, color: '#bfbfbf' },
  { key: 'cognitiveLoad', label: 'Cognitive Load', icon: <Brain size={16} />, color: '#a8a8a8' },
  { key: 'estimatedTime', label: 'Estimated Time', icon: <Timer size={16} />, color: '#909090' },
  { key: 'priority', label: 'Priority', icon: <Flag size={16} />, color: '#787878' },
];

export function SettingsView() {
  const preferences = useStore((s) => s.preferences);
  const setWeights = useStore((s) => s.setWeights);
  const setWeightPreset = useStore((s) => s.setWeightPreset);
  const setFocusDurations = useStore((s) => s.setFocusDurations);
  const addSubject = useStore((s) => s.addSubject);

  const [newSubject, setNewSubject] = useState('');

  const weightsTotal = useMemo(() => {
    const w = preferences.weights;
    return w.urgency + w.gradeImpact + w.difficulty + w.cognitiveLoad + w.estimatedTime + w.priority;
  }, [preferences.weights]);

  const handleWeightChange = (key: keyof ScoringWeights, value: number) => {
    setWeights({ ...preferences.weights, [key]: value });
  };

  const handleAddSubject = () => {
    const trimmed = newSubject.trim();
    if (trimmed && !preferences.subjects.includes(trimmed)) {
      addSubject(trimmed);
      setNewSubject('');
    }
  };

  const focusMinutes = preferences.focusMinutes ?? 25;
  const breakMinutes = preferences.breakMinutes ?? 5;

  return (
    <div className="settings-view">
      <div className="settings-header">
        <h1>Settings</h1>
        <p>Customize how Rousseau's Archive ranks your assignments</p>
      </div>

      {/* Presets */}
      <div className="settings-section">
        <h2 className="section-title">
          <Palette size={18} />
          Scoring Presets
        </h2>
        <p className="section-subtitle">Choose a strategy or customize weights below</p>

        <div className="presets-grid">
          {PRESET_INFO.map((preset, i) => (
            <motion.button
              key={preset.key}
              className={`preset-card ${preferences.weightPreset === preset.key ? 'active' : ''}`}
              onClick={() => setWeightPreset(preset.key)}
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: i * 0.05, duration: 0.3 }}
              whileHover={{ y: -2 }}
              whileTap={{ scale: 0.97 }}
            >
              {preferences.weightPreset === preset.key && (
                <div className="preset-active-badge" />
              )}
              <div className="preset-icon-wrapper">{preset.icon}</div>
              <p className="preset-name">{preset.name}</p>
              <p className="preset-description">{preset.description}</p>
            </motion.button>
          ))}
        </div>
      </div>

      <hr className="settings-divider" />

      {/* Custom Weights */}
      <div className="settings-section">
        <h2 className="section-title">
          <Scale size={18} />
          Custom Weights
        </h2>
        <p className="section-subtitle">Fine-tune how each factor affects task priority</p>

        <div className="weights-grid">
          {WEIGHT_FIELDS.map((field) => (
            <div key={field.key} className="weight-slider-row">
              <div className="weight-slider-header">
                <span className="weight-slider-label" style={{ color: field.color }}>
                  {field.icon}
                  {field.label}
                </span>
                <span className="weight-slider-value" style={{ color: field.color }}>
                  {preferences.weights[field.key]}
                </span>
              </div>
              <div className="weight-slider-track">
                <div
                  className="weight-slider-fill"
                  style={{
                    width: `${preferences.weights[field.key]}%`,
                    background: `linear-gradient(90deg, ${field.color}, ${field.color}88)`,
                  }}
                />
                <input
                  type="range"
                  className="weight-slider-input"
                  min={0}
                  max={100}
                  value={preferences.weights[field.key]}
                  onChange={(e) => handleWeightChange(field.key, Number(e.target.value))}
                />
              </div>
            </div>
          ))}

          <div className="weights-total">
            <span className="weights-total-label">Total (auto-normalized)</span>
            <span className="weights-total-value">{weightsTotal}</span>
          </div>
        </div>
      </div>

      <hr className="settings-divider" />

      {/* Focus Mode */}
      <div className="settings-section">
        <h2 className="section-title">
          <Timer size={18} />
          Focus Mode
        </h2>
        <p className="section-subtitle">Choose the timer lengths used for new focus sessions</p>

        <div className="focus-settings-grid">
          <label className="focus-setting-row">
            <span className="focus-setting-header">
              <span className="focus-setting-label">
                <Timer size={16} />
                Focus session
              </span>
              <span className="focus-setting-value">{focusMinutes} min</span>
            </span>
            <input
              type="range"
              min={5}
              max={90}
              step={5}
              value={focusMinutes}
              onChange={(e) => setFocusDurations(Number(e.target.value), breakMinutes)}
            />
          </label>

          <label className="focus-setting-row">
            <span className="focus-setting-header">
              <span className="focus-setting-label">
                <Coffee size={16} />
                Break
              </span>
              <span className="focus-setting-value">{breakMinutes} min</span>
            </span>
            <input
              type="range"
              min={1}
              max={30}
              step={1}
              value={breakMinutes}
              onChange={(e) => setFocusDurations(focusMinutes, Number(e.target.value))}
            />
          </label>
        </div>
      </div>

      <hr className="settings-divider" />

      {/* Subjects */}
      <div className="settings-section">
        <h2 className="section-title">
          <BookOpen size={18} />
          Subjects
        </h2>
        <p className="section-subtitle">Your saved subjects for quick assignment entry</p>

        <div className="subjects-list">
          {preferences.subjects.map((subject) => (
            <div key={subject} className="subject-pill">
              <span
                className="subject-pill-dot"
                style={{ background: SUBJECT_COLORS[subject] ?? 'var(--mono-medium)' }}
              />
              {subject}
            </div>
          ))}
        </div>

        <form
          className="add-subject-form"
          onSubmit={(e) => {
            e.preventDefault();
            handleAddSubject();
          }}
        >
          <input
            type="text"
            className="add-subject-input"
            placeholder="Add a subject..."
            value={newSubject}
            onChange={(e) => setNewSubject(e.target.value)}
          />
          <button type="submit" className="add-subject-btn">
            <Plus size={16} />
          </button>
        </form>
      </div>
    </div>
  );
}

export default SettingsView;
