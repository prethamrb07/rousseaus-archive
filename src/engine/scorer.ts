import { Assignment, ScoringWeights } from '../types';

/**
 * Calculate urgency score based on hours until due.
 * Uses exponential decay: tasks due sooner get dramatically higher scores.
 */
function calculateUrgencyScore(dueDate: string): number {
  const now = new Date();
  const due = new Date(dueDate);
  const hoursUntilDue = (due.getTime() - now.getTime()) / (1000 * 60 * 60);

  if (hoursUntilDue <= 0) return 1.0; // Overdue
  if (hoursUntilDue <= 6) return 0.95;
  if (hoursUntilDue <= 12) return 0.9;
  if (hoursUntilDue <= 24) return 0.85;
  if (hoursUntilDue <= 48) return 0.7;
  if (hoursUntilDue <= 72) return 0.5;
  if (hoursUntilDue <= 168) return 0.3; // 1 week
  if (hoursUntilDue <= 336) return 0.15; // 2 weeks
  return 0.05;
}

/**
 * Calculate grade impact score (linear 0–1).
 */
function calculateGradeImpactScore(gradeImpact: number): number {
  return Math.min(gradeImpact / 100, 1.0);
}

/**
 * Calculate priority score from priority level.
 */
function calculatePriorityScore(priority: Assignment['priority']): number {
  const map = { critical: 1.0, high: 0.75, medium: 0.5, low: 0.25 };
  return map[priority];
}

function isLateAssignment(assignment: Assignment): boolean {
  return assignment.status !== 'completed' && new Date(assignment.dueDate).getTime() < Date.now();
}

/**
 * Calculate efficiency score (inverse of time — shorter tasks rank higher).
 * Normalized: 15min → 1.0, 240min+ → 0.1
 */
function calculateEfficiencyScore(estimatedMinutes: number): number {
  if (estimatedMinutes <= 15) return 1.0;
  if (estimatedMinutes <= 30) return 0.85;
  if (estimatedMinutes <= 60) return 0.65;
  if (estimatedMinutes <= 120) return 0.4;
  if (estimatedMinutes <= 180) return 0.25;
  return 0.1;
}

/**
 * Calculate cognitive load score (inverse — lighter tasks score higher for "easy start").
 */
function calculateCognitiveLoadScore(thinkingIntensity: number): number {
  return 1.0 - (thinkingIntensity - 1) / 9; // 1 → 1.0, 10 → 0.0
}

/**
 * Calculate difficulty score (inverse — easier tasks get a slight boost).
 */
function calculateDifficultyScore(difficulty: number): number {
  return 1.0 - (difficulty - 1) / 9; // 1 → 1.0, 10 → 0.0
}

/**
 * Normalize weights so they sum to 1.
 */
function normalizeWeights(weights: ScoringWeights): ScoringWeights {
  const total = weights.urgency + weights.gradeImpact + weights.difficulty +
    weights.cognitiveLoad + weights.estimatedTime + weights.priority;

  if (total === 0) {
    return { urgency: 1 / 6, gradeImpact: 1 / 6, difficulty: 1 / 6, cognitiveLoad: 1 / 6, estimatedTime: 1 / 6, priority: 1 / 6 };
  }

  return {
    urgency: weights.urgency / total,
    gradeImpact: weights.gradeImpact / total,
    difficulty: weights.difficulty / total,
    cognitiveLoad: weights.cognitiveLoad / total,
    estimatedTime: weights.estimatedTime / total,
    priority: weights.priority / total,
  };
}

/**
 * Score a single assignment. Returns a value between 0 and 100.
 */
export function scoreAssignment(assignment: Assignment, weights: ScoringWeights): number {
  const norm = normalizeWeights(weights);

  const urgency = calculateUrgencyScore(assignment.dueDate);
  const gradeImpact = calculateGradeImpactScore(assignment.gradeImpact);
  const priority = isLateAssignment(assignment) ? calculatePriorityScore('high') : calculatePriorityScore(assignment.priority);
  const efficiency = calculateEfficiencyScore(assignment.estimatedMinutes);
  const cognitive = calculateCognitiveLoadScore(assignment.thinkingIntensity);
  const difficulty = calculateDifficultyScore(assignment.difficulty);

  const rawScore =
    urgency * norm.urgency +
    gradeImpact * norm.gradeImpact +
    priority * norm.priority +
    efficiency * norm.estimatedTime +
    cognitive * norm.cognitiveLoad +
    difficulty * norm.difficulty;

  // Scale to 0–100 and factor in progress (incomplete tasks rank higher)
  const progressPenalty = 1 - (assignment.progress / 100) * 0.5;
  return Math.round(rawScore * 100 * progressPenalty);
}

/**
 * Score and sort all assignments. Returns assignments sorted by score (highest first).
 */
export function rankAssignments(assignments: Assignment[], weights: ScoringWeights): Assignment[] {
  return assignments
    .filter(a => a.status !== 'completed')
    .map(a => ({ ...a, score: scoreAssignment(a, weights) }))
    .sort((a, b) => (b.score ?? 0) - (a.score ?? 0));
}

/**
 * Get the single best next task to work on.
 */
export function getBestNextTask(assignments: Assignment[], weights: ScoringWeights): Assignment | null {
  const ranked = rankAssignments(assignments, weights);
  return ranked[0] ?? null;
}

/**
 * Get a human-readable explanation for why a task ranked highly.
 */
export function getScoreExplanation(assignment: Assignment, weights: ScoringWeights): string[] {
  const reasons: string[] = [];
  const norm = normalizeWeights(weights);

  const urgency = calculateUrgencyScore(assignment.dueDate);
  if (urgency >= 0.85 && norm.urgency > 0.1) {
    const hoursLeft = Math.max(0, (new Date(assignment.dueDate).getTime() - Date.now()) / (1000 * 60 * 60));
    if (hoursLeft <= 0) reasons.push('This assignment is overdue');
    else if (hoursLeft <= 24) reasons.push(`Due in ${Math.round(hoursLeft)} hours`);
    else reasons.push(`Due in ${Math.round(hoursLeft / 24)} days`);
  }

  if (assignment.gradeImpact >= 20 && norm.gradeImpact > 0.1) {
    reasons.push(`Worth ${assignment.gradeImpact}% of your grade`);
  }

  if (isLateAssignment(assignment)) {
    reasons.push('Late — treated as high priority until completed');
  } else if (assignment.priority === 'critical') {
    reasons.push('Marked as critical priority');
  } else if (assignment.priority === 'high') {
    reasons.push('High priority');
  }

  if (assignment.estimatedMinutes <= 30 && norm.estimatedTime > 0.1) {
    reasons.push(`Quick task (~${assignment.estimatedMinutes} min)`);
  }

  if (assignment.thinkingIntensity <= 3 && norm.cognitiveLoad > 0.1) {
    reasons.push('Low mental effort — easy momentum builder');
  }

  if (assignment.thinkingIntensity >= 8) {
    reasons.push('Requires deep focus — plan accordingly');
  }

  return reasons.length > 0 ? reasons : ['Balanced priority based on your settings'];
}
