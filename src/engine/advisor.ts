import { Assignment, StudyAdvice, ScoringWeights } from '../types';
import { rankAssignments } from './scorer';

/**
 * Detect burnout risk: flags when multiple consecutive tasks have high cognitive load.
 */
function detectBurnoutRisk(rankedTasks: Assignment[]): StudyAdvice | null {
  const topTasks = rankedTasks.slice(0, 5);
  const highCogCount = topTasks.filter(t => t.thinkingIntensity >= 7).length;
  const totalDifficulty = topTasks.reduce((sum, t) => sum + t.difficulty, 0);

  if (highCogCount >= 3) {
    return {
      type: 'burnout-warning',
      message: `You have ${highCogCount} mentally intensive tasks coming up. Consider mixing in some easier tasks to avoid burnout.`,
      icon: '!',
      severity: 'warning',
    };
  }

  if (totalDifficulty >= 35 && topTasks.length >= 4) {
    return {
      type: 'burnout-warning',
      message: 'Your upcoming workload is very heavy. Take breaks between tasks and tackle the hardest ones when you have the most energy.',
      icon: '!',
      severity: 'warning',
    };
  }

  return null;
}

/**
 * Suggest breaks between high-cognitive-load tasks.
 */
function suggestBreaks(rankedTasks: Assignment[]): StudyAdvice | null {
  if (rankedTasks.length < 2) return null;

  // Check if the top 2 tasks are both mentally intensive
  const first = rankedTasks[0];
  const second = rankedTasks[1];

  if (first && second && first.thinkingIntensity >= 7 && second.thinkingIntensity >= 7) {
    return {
      type: 'break-suggestion',
      message: `After finishing "${first.title}", take a 10-15 min break before starting "${second.title}". Both tasks require deep concentration.`,
      icon: '―',
      severity: 'info',
      relatedTaskId: first.id,
    };
  }

  return null;
}

/**
 * Identify the easiest uncompleted task as a "momentum starter".
 */
function findMomentumStarter(rankedTasks: Assignment[]): StudyAdvice | null {
  const easyTasks = rankedTasks.filter(
    t => t.thinkingIntensity <= 3 && t.difficulty <= 3 && t.estimatedMinutes <= 30
  );

  if (easyTasks.length > 0) {
    const starter = easyTasks[0];
    return {
      type: 'momentum-starter',
      message: `Start with "${starter.title}" — it's quick and easy. Building momentum makes harder tasks feel more manageable.`,
      icon: '→',
      severity: 'success',
      relatedTaskId: starter.id,
    };
  }

  // Fallback: find the shortest task
  const shortest = [...rankedTasks].sort((a, b) => a.estimatedMinutes - b.estimatedMinutes)[0];
  if (shortest && shortest.estimatedMinutes <= 45) {
    return {
      type: 'momentum-starter',
      message: `"${shortest.title}" is one of your shortest tasks (~${shortest.estimatedMinutes} min). Knock it out first for a quick win!`,
      icon: '→',
      severity: 'success',
      relatedTaskId: shortest.id,
    };
  }

  return null;
}

/**
 * Generate optimal work order by interleaving heavy and light tasks.
 */
function generateOptimalOrder(rankedTasks: Assignment[]): StudyAdvice | null {
  if (rankedTasks.length < 3) return null;

  const heavy = rankedTasks.filter(t => t.thinkingIntensity >= 6);
  const light = rankedTasks.filter(t => t.thinkingIntensity < 6);

  if (heavy.length >= 2 && light.length >= 1) {
    return {
      type: 'optimal-order',
      message: 'Tip: Alternate between mentally intensive and lighter tasks. This keeps your brain fresh and helps you maintain focus longer.',
      icon: '◎',
      severity: 'info',
    };
  }

  return null;
}

/**
 * Generate all study advice for the current set of assignments.
 */
export function generateStudyAdvice(
  assignments: Assignment[],
  weights: ScoringWeights
): StudyAdvice[] {
  const ranked = rankAssignments(assignments, weights);
  const advice: StudyAdvice[] = [];

  if (ranked.length === 0) {
    advice.push({
      type: 'momentum-starter',
      message: 'No assignments yet! Add your first task and let Rousseau\'s Archive help you prioritize.',
      icon: '○',
      severity: 'info',
    });
    return advice;
  }

  // Check each advisor
  const burnout = detectBurnoutRisk(ranked);
  if (burnout) advice.push(burnout);

  const breakAdvice = suggestBreaks(ranked);
  if (breakAdvice) advice.push(breakAdvice);

  const momentum = findMomentumStarter(ranked);
  if (momentum) advice.push(momentum);

  const optimalOrder = generateOptimalOrder(ranked);
  if (optimalOrder) advice.push(optimalOrder);

  // If no specific advice, give general encouragement
  if (advice.length === 0) {
    const completedCount = assignments.filter(a => a.status === 'completed').length;
    if (completedCount > 0) {
      advice.push({
        type: 'momentum-starter',
        message: `You've completed ${completedCount} assignment${completedCount > 1 ? 's' : ''}! Keep the momentum going.`,
        icon: '✓',
        severity: 'success',
      });
    } else {
      advice.push({
        type: 'optimal-order',
        message: 'Your workload looks balanced. Start from the top of your list and work your way down!',
        icon: '+',
        severity: 'info',
      });
    }
  }

  return advice;
}

/**
 * Calculate an overall "stress level" from 0–100 based on current workload.
 */
export function calculateStressLevel(assignments: Assignment[]): number {
  const active = assignments.filter(a => a.status !== 'completed');
  if (active.length === 0) return 0;

  let stress = 0;

  for (const task of active) {
    const hoursLeft = (new Date(task.dueDate).getTime() - Date.now()) / (1000 * 60 * 60);
    const timeRatio = Math.max(0, task.estimatedMinutes / 60) / Math.max(1, hoursLeft);

    // Higher stress if task takes long relative to time left
    stress += Math.min(timeRatio * 20, 25);

    // Higher stress for high cognitive load
    stress += (task.thinkingIntensity / 10) * 5;

    // Higher stress for high difficulty
    stress += (task.difficulty / 10) * 5;

    // Higher stress for high grade impact
    stress += (task.gradeImpact / 100) * 10;
  }

  return Math.min(Math.round(stress), 100);
}
