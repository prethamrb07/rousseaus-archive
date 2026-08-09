import { Assignment, CategorizedAssignments, DashboardSection, ScoringWeights } from '../types';
import { scoreAssignment } from './scorer';

/**
 * Get hours remaining until an assignment is due.
 */
function hoursUntilDue(dueDate: string): number {
  return (new Date(dueDate).getTime() - Date.now()) / (1000 * 60 * 60);
}

/**
 * Determine which dashboard section an assignment belongs to.
 * Priority order: Completed > Do Now > Quick Wins > High Impact > Deep Focus > Upcoming
 */
export function categorizeAssignment(assignment: Assignment): DashboardSection {
  // Completed tasks always go to completed
  if (assignment.status === 'completed' || assignment.progress >= 100) {
    return 'completed';
  }

  const hours = hoursUntilDue(assignment.dueDate);

  // Overdue or due within 24 hours → Do Now
  if (hours <= 24) {
    return 'do-now';
  }

  // Quick wins: short, easy tasks
  if (assignment.estimatedMinutes <= 30 && assignment.difficulty <= 4 && assignment.thinkingIntensity <= 4) {
    return 'quick-wins';
  }

  // High impact: significant grade weight
  if (assignment.gradeImpact >= 15 || assignment.priority === 'critical') {
    return 'high-impact';
  }

  // Deep focus: mentally intensive or difficult
  if (assignment.thinkingIntensity >= 7 || assignment.difficulty >= 7) {
    return 'deep-focus';
  }

  // Due within 48 hours but not categorized above → Do Now
  if (hours <= 48 && assignment.priority !== 'low') {
    return 'do-now';
  }

  // Everything else → Upcoming
  return 'upcoming';
}

/**
 * Categorize all assignments into dashboard sections.
 * Each section is sorted by score (highest first).
 */
export function categorizeAssignments(
  assignments: Assignment[],
  weights: ScoringWeights
): CategorizedAssignments {
  const categorized: CategorizedAssignments = {
    'do-now': [],
    'high-impact': [],
    'quick-wins': [],
    'deep-focus': [],
    'upcoming': [],
    'completed': [],
  };

  for (const assignment of assignments) {
    const section = categorizeAssignment(assignment);
    const scored = { ...assignment, section, score: scoreAssignment(assignment, weights) };
    categorized[section].push(scored);
  }

  // Sort each section by score (highest first), except completed (sort by completedAt)
  for (const section of Object.keys(categorized) as DashboardSection[]) {
    if (section === 'completed') {
      categorized[section].sort((a, b) =>
        new Date(b.completedAt ?? b.createdAt).getTime() - new Date(a.completedAt ?? a.createdAt).getTime()
      );
    } else {
      categorized[section].sort((a, b) => (b.score ?? 0) - (a.score ?? 0));
    }
  }

  return categorized;
}

/**
 * Get total count of active (non-completed) assignments.
 */
export function getActiveCount(categorized: CategorizedAssignments): number {
  return (
    categorized['do-now'].length +
    categorized['high-impact'].length +
    categorized['quick-wins'].length +
    categorized['deep-focus'].length +
    categorized['upcoming'].length
  );
}
