export type Priority = 'low' | 'medium' | 'high' | 'critical';
export type AssignmentStatus = 'todo' | 'in-progress' | 'completed';
export type DashboardSection = 'do-now' | 'high-impact' | 'quick-wins' | 'deep-focus' | 'upcoming' | 'completed';

export interface Assignment {
  id: string;
  title: string;
  subject: string;
  dueDate: string; // ISO datetime
  estimatedMinutes: number;
  difficulty: number; // 1–10
  thinkingIntensity: number; // 1–10
  gradeImpact: number; // 0–100 (percentage)
  priority: Priority;
  notes: string;
  progress: number; // 0–100
  status: AssignmentStatus;
  createdAt: string;
  completedAt?: string;
  section?: DashboardSection; // auto-assigned by categorizer
  score?: number; // computed ranking score
}

export interface ScoringWeights {
  urgency: number; // 0–100
  gradeImpact: number;
  difficulty: number;
  cognitiveLoad: number;
  estimatedTime: number;
  priority: number;
}

export interface UserPreferences {
  weights: ScoringWeights;
  subjects: string[];
  weightPreset: WeightPreset;
  focusMinutes?: number;
  breakMinutes?: number;
}

export type WeightPreset = 'balanced' | 'grade-hunter' | 'efficiency' | 'deadline-fighter' | 'custom';

export interface StudyAdvice {
  type: 'burnout-warning' | 'break-suggestion' | 'momentum-starter' | 'optimal-order';
  message: string;
  icon: string;
  severity: 'info' | 'warning' | 'success';
  relatedTaskId?: string;
}

export interface AnalyticsData {
  weeklyWorkload: { day: string; hours: number; tasks: number }[];
  subjectBreakdown: { subject: string; minutes: number; count: number; color: string }[];
  completedThisWeek: number;
  totalThisWeek: number;
  streak: number;
  averageDifficulty: number;
  averageCognitiveLoad: number;
}

export interface CategorizedAssignments {
  'do-now': Assignment[];
  'high-impact': Assignment[];
  'quick-wins': Assignment[];
  'deep-focus': Assignment[];
  'upcoming': Assignment[];
  'completed': Assignment[];
}

export const SECTION_META: Record<DashboardSection, { label: string; icon: string; color: string; description: string }> = {
  'do-now':      { label: 'Do Now',      icon: '!',  color: 'var(--mono-strong)',            description: 'Due soon — tackle these first' },
  'high-impact': { label: 'High Impact', icon: '★',  color: 'var(--mono-bright)',            description: 'Big grade boosters' },
  'quick-wins':  { label: 'Quick Wins', icon: '→',  color: 'var(--mono-medium)',            description: 'Fast tasks for momentum' },
  'deep-focus':  { label: 'Deep Focus', icon: '◎',  color: 'var(--color-primary)',          description: 'Needs concentration' },
  'upcoming':    { label: 'Upcoming',   icon: '○',  color: 'var(--color-text-secondary)',   description: 'On your radar' },
  'completed':   { label: 'Completed',  icon: '✓',  color: 'var(--mono-muted)',             description: 'Great work!' },
};

export const SUBJECT_COLORS: Record<string, string> = {
  'Math': '#f5f5f5',
  'English': '#e8e8e8',
  'Science': '#d9d9d9',
  'History': '#cfcfcf',
  'Art': '#c2c2c2',
  'Music': '#b8b8b8',
  'Computer Science': '#adadad',
  'Physical Education': '#a3a3a3',
  'Foreign Language': '#999999',
  'Social Studies': '#8f8f8f',
  'Economics': '#858585',
  'Psychology': '#7a7a7a',
  'Biology': '#707070',
  'Chemistry': '#666666',
  'Physics': '#5c5c5c',
  'Literature': '#525252',
};

export const DEFAULT_WEIGHTS: ScoringWeights = {
  urgency: 30,
  gradeImpact: 25,
  difficulty: 10,
  cognitiveLoad: 10,
  estimatedTime: 10,
  priority: 15,
};

export const WEIGHT_PRESETS: Record<Exclude<WeightPreset, 'custom'>, ScoringWeights> = {
  'balanced': { urgency: 30, gradeImpact: 25, difficulty: 10, cognitiveLoad: 10, estimatedTime: 10, priority: 15 },
  'grade-hunter': { urgency: 15, gradeImpact: 40, difficulty: 5, cognitiveLoad: 5, estimatedTime: 10, priority: 25 },
  'efficiency': { urgency: 20, gradeImpact: 15, difficulty: 5, cognitiveLoad: 10, estimatedTime: 35, priority: 15 },
  'deadline-fighter': { urgency: 45, gradeImpact: 15, difficulty: 5, cognitiveLoad: 5, estimatedTime: 15, priority: 15 },
};
