import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import {
  Assignment,
  UserPreferences,
  ScoringWeights,
  WeightPreset,
  DEFAULT_WEIGHTS,
  WEIGHT_PRESETS,
  CategorizedAssignments,
  AnalyticsData,
  SUBJECT_COLORS,
} from '../types';
import { categorizeAssignments } from '../engine/categorizer';
import { rankAssignments, getBestNextTask, scoreAssignment } from '../engine/scorer';
import { generateStudyAdvice, calculateStressLevel } from '../engine/advisor';
import { sampleAssignments } from '../data/sampleData';
import { supabase } from '../lib/supabase';
import { startOfWeek, endOfWeek, isWithinInterval, format, eachDayOfInterval } from 'date-fns';

interface AppState {
  // Data
  assignments: Assignment[];
  preferences: UserPreferences;
  activeView: 'dashboard' | 'analytics' | 'settings' | 'focus';
  focusTaskId: string | null;
  isTaskModalOpen: boolean;
  editingTaskId: string | null;
  sidebarCollapsed: boolean;

  // Actions
  addAssignment: (assignment: Omit<Assignment, 'id' | 'createdAt' | 'score' | 'section'>) => void;
  updateAssignment: (id: string, updates: Partial<Assignment>) => void;
  deleteAssignment: (id: string) => void;
  completeAssignment: (id: string) => void;
  setActiveView: (view: AppState['activeView']) => void;
  setFocusTask: (id: string | null) => void;
  openTaskModal: (editId?: string) => void;
  closeTaskModal: () => void;
  toggleSidebar: () => void;
  setWeights: (weights: ScoringWeights) => void;
  setWeightPreset: (preset: WeightPreset) => void;
  setFocusDurations: (focusMinutes: number, breakMinutes: number) => void;
  addSubject: (subject: string) => void;

  // Computed (as methods)
  getCategorized: () => CategorizedAssignments;
  getRanked: () => Assignment[];
  getBestNext: () => Assignment | null;
  getStudyAdvice: () => ReturnType<typeof generateStudyAdvice>;
  getStressLevel: () => number;
  getAnalytics: () => AnalyticsData;
}

function generateId(): string {
  return Date.now().toString(36) + Math.random().toString(36).substr(2, 9);
}

function createDefaultPreferences(): UserPreferences {
  return {
    weights: DEFAULT_WEIGHTS,
    subjects: ['Math', 'English', 'Science', 'History', 'Computer Science', 'Art'],
    weightPreset: 'balanced',
    focusMinutes: 25,
    breakMinutes: 5,
  };
}

export const useStore = create<AppState>()(
  persist(
    (set, get) => ({
      // Initial data
      assignments: sampleAssignments,
      preferences: createDefaultPreferences(),
      activeView: 'dashboard',
      focusTaskId: null,
      isTaskModalOpen: false,
      editingTaskId: null,
      sidebarCollapsed: false,

      // Actions
      addAssignment: (assignment) => {
        const newAssignment: Assignment = {
          ...assignment,
          id: generateId(),
          createdAt: new Date().toISOString(),
          score: 0,
        };
        newAssignment.score = scoreAssignment(newAssignment, get().preferences.weights);

        set((state) => {
          const subjects = state.preferences.subjects;
          const updatedSubjects = subjects.includes(assignment.subject)
            ? subjects
            : [...subjects, assignment.subject];

          return {
            assignments: [...state.assignments, newAssignment],
            preferences: { ...state.preferences, subjects: updatedSubjects },
          };
        });
      },

      updateAssignment: (id, updates) => {
        set((state) => ({
          assignments: state.assignments.map((a) =>
            a.id === id ? { ...a, ...updates, score: scoreAssignment({ ...a, ...updates }, state.preferences.weights) } : a
          ),
        }));
      },

      deleteAssignment: (id) => {
        set((state) => ({
          assignments: state.assignments.filter((a) => a.id !== id),
        }));
      },

      completeAssignment: (id) => {
        set((state) => ({
          assignments: state.assignments.map((a) =>
            a.id === id && a.status === 'completed'
              ? { ...a, status: 'todo' as const, progress: 0, completedAt: undefined }
              : a.id === id
                ? { ...a, status: 'completed' as const, progress: 100, completedAt: new Date().toISOString() }
                : a
          ),
        }));
      },

      setActiveView: (view) => set({ activeView: view }),
      setFocusTask: (id) => set({ focusTaskId: id, activeView: id ? 'focus' : 'dashboard' }),

      openTaskModal: (editId) => set({ isTaskModalOpen: true, editingTaskId: editId ?? null }),
      closeTaskModal: () => set({ isTaskModalOpen: false, editingTaskId: null }),
      toggleSidebar: () => set((state) => ({ sidebarCollapsed: !state.sidebarCollapsed })),

      setWeights: (weights) =>
        set((state) => ({
          preferences: { ...state.preferences, weights, weightPreset: 'custom' },
        })),

      setWeightPreset: (preset) => {
        if (preset === 'custom') {
          set((state) => ({ preferences: { ...state.preferences, weightPreset: preset } }));
        } else {
          set((state) => ({
            preferences: {
              ...state.preferences,
              weights: WEIGHT_PRESETS[preset],
              weightPreset: preset,
            },
          }));
        }
      },

      setFocusDurations: (focusMinutes, breakMinutes) =>
        set((state) => ({
          preferences: { ...state.preferences, focusMinutes, breakMinutes },
        })),

      addSubject: (subject) =>
        set((state) => ({
          preferences: {
            ...state.preferences,
            subjects: state.preferences.subjects.includes(subject)
              ? state.preferences.subjects
              : [...state.preferences.subjects, subject],
          },
        })),

      // Computed
      getCategorized: () => {
        const state = get();
        return categorizeAssignments(state.assignments, state.preferences.weights);
      },

      getRanked: () => {
        const state = get();
        return rankAssignments(state.assignments, state.preferences.weights);
      },

      getBestNext: () => {
        const state = get();
        return getBestNextTask(state.assignments, state.preferences.weights);
      },

      getStudyAdvice: () => {
        const state = get();
        return generateStudyAdvice(state.assignments, state.preferences.weights);
      },

      getStressLevel: () => {
        const state = get();
        return calculateStressLevel(state.assignments);
      },

      getAnalytics: (): AnalyticsData => {
        const state = get();
        const now = new Date();
        const weekStart = startOfWeek(now, { weekStartsOn: 1 });
        const weekEnd = endOfWeek(now, { weekStartsOn: 1 });

        const completedThisWeek = state.assignments.filter(
          (a) => a.completedAt && isWithinInterval(new Date(a.completedAt), { start: weekStart, end: weekEnd })
        ).length;

        const dueThisWeek = state.assignments.filter(
          (a) => isWithinInterval(new Date(a.dueDate), { start: weekStart, end: weekEnd })
        ).length;

        // Weekly workload by day
        const days = eachDayOfInterval({ start: weekStart, end: weekEnd });
        const weeklyWorkload = days.map((day) => {
          const dayStr = format(day, 'EEE');
          const dayTasks = state.assignments.filter((a) =>
            format(new Date(a.dueDate), 'yyyy-MM-dd') === format(day, 'yyyy-MM-dd')
          );
          return {
            day: dayStr,
            hours: Math.round(dayTasks.reduce((sum, t) => sum + t.estimatedMinutes, 0) / 60 * 10) / 10,
            tasks: dayTasks.length,
          };
        });

        // Subject breakdown
        const subjectMap = new Map<string, { minutes: number; count: number }>();
        for (const a of state.assignments.filter((a) => a.status !== 'completed')) {
          const existing = subjectMap.get(a.subject) ?? { minutes: 0, count: 0 };
          subjectMap.set(a.subject, {
            minutes: existing.minutes + a.estimatedMinutes,
            count: existing.count + 1,
          });
        }
        const subjectBreakdown = Array.from(subjectMap.entries()).map(([subject, data]) => ({
          subject,
          minutes: data.minutes,
          count: data.count,
          color: SUBJECT_COLORS[subject] ?? '#6366f1',
        }));

        // Calculate streak (consecutive days with completed tasks)
        let streak = 0;
        const today = new Date();
        for (let i = 0; i < 30; i++) {
          const checkDate = new Date(today);
          checkDate.setDate(checkDate.getDate() - i);
          const dateStr = format(checkDate, 'yyyy-MM-dd');
          const hasCompleted = state.assignments.some(
            (a) => a.completedAt && format(new Date(a.completedAt), 'yyyy-MM-dd') === dateStr
          );
          if (hasCompleted) streak++;
          else if (i > 0) break; // Don't break on today if nothing completed yet today
        }

        const active = state.assignments.filter((a) => a.status !== 'completed');
        const avgDifficulty = active.length > 0
          ? Math.round(active.reduce((s, a) => s + a.difficulty, 0) / active.length * 10) / 10
          : 0;
        const avgCognitive = active.length > 0
          ? Math.round(active.reduce((s, a) => s + a.thinkingIntensity, 0) / active.length * 10) / 10
          : 0;

        return {
          weeklyWorkload,
          subjectBreakdown,
          completedThisWeek,
          totalThisWeek: dueThisWeek,
          streak,
          averageDifficulty: avgDifficulty,
          averageCognitiveLoad: avgCognitive,
        };
      },
    }),
    {
      name: 'rousseaus-archives',
      partialize: (state) => ({
        assignments: state.assignments,
        preferences: state.preferences,
      }),
    }
  )
);

interface PlannerDataRow {
  assignments: Assignment[];
  preferences: UserPreferences;
}

let activeCloudUserId: string | null = null;
let cloudSaveTimer: ReturnType<typeof setTimeout> | null = null;
let ignoreCloudSave = false;

function readCachedPlanner(storageKey: string): PlannerDataRow | null {
  try {
    const stored = localStorage.getItem(storageKey);
    if (!stored) return null;

    const parsed = JSON.parse(stored) as {
      state?: Pick<AppState, 'assignments' | 'preferences'>;
    };

    if (parsed.state?.assignments && parsed.state.preferences) {
      return parsed.state;
    }
  } catch {
    // Ignore malformed browser cache and continue with fresh defaults.
  }

  return null;
}

async function savePlannerToCloud(userId: string, planner: PlannerDataRow) {
  const { error } = await supabase
    .from('planner_data')
    .upsert({
      user_id: userId,
      assignments: planner.assignments,
      preferences: planner.preferences,
      updated_at: new Date().toISOString(),
    });

  if (error) {
    console.warn('Planner cloud sync is waiting for Supabase database setup.', error.message);
  }
}

useStore.subscribe((state, previousState) => {
  if (
    ignoreCloudSave ||
    !activeCloudUserId ||
    (
      state.assignments === previousState.assignments &&
      state.preferences === previousState.preferences
    )
  ) {
    return;
  }

  if (cloudSaveTimer) clearTimeout(cloudSaveTimer);
  const userId = activeCloudUserId;
  cloudSaveTimer = setTimeout(() => {
    void savePlannerToCloud(userId, {
      assignments: useStore.getState().assignments,
      preferences: useStore.getState().preferences,
    });
  }, 350);
});

export async function loadPlannerForUser(userId: string) {
  const storageKey = `rousseaus-archives:${userId}`;
  activeCloudUserId = userId;
  useStore.persist.setOptions({ name: storageKey });

  const cachedPlanner = readCachedPlanner(storageKey);
  const fallbackPlanner = cachedPlanner ?? {
    assignments: sampleAssignments,
    preferences: createDefaultPreferences(),
  };

  ignoreCloudSave = true;
  useStore.setState(fallbackPlanner);
  ignoreCloudSave = false;

  const { data, error } = await supabase
    .from('planner_data')
    .select('assignments, preferences')
    .eq('user_id', userId)
    .maybeSingle<PlannerDataRow>();

  if (activeCloudUserId !== userId) return;

  if (error) {
    console.warn('Planner cloud sync is waiting for Supabase database setup.', error.message);
    return;
  }

  if (data) {
    ignoreCloudSave = true;
    useStore.setState({
      assignments: data.assignments,
      preferences: data.preferences,
    });
    ignoreCloudSave = false;
    return;
  }

  await savePlannerToCloud(userId, fallbackPlanner);
}

export function resetPlannerUser() {
  activeCloudUserId = null;
  if (cloudSaveTimer) clearTimeout(cloudSaveTimer);
  cloudSaveTimer = null;
}
