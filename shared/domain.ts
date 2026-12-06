// Domain rules shared by the server and the UI. Terms follow GLOSSARY.md.

export const ACTIVITY_TYPES = ['course', 'project', 'other'] as const;
export type ActivityType = (typeof ACTIVITY_TYPES)[number];

export const ACTIVITY_STATUSES = [
  'planned',
  'in_progress',
  'deferred',
  'completed',
  'abandoned',
] as const;
export type ActivityStatus = (typeof ACTIVITY_STATUSES)[number];

export const WEIGHTS = ['low', 'medium', 'high'] as const;
export type Weight = (typeof WEIGHTS)[number];

export const WEIGHT_POINTS: Record<Weight, number> = { low: 6, medium: 12, high: 18 };

export const INITIAL_SCORE_MIN = 0;
export const INITIAL_SCORE_MAX = 100;

export const TYPE_LABELS: Record<ActivityType, string> = {
  course: 'Course',
  project: 'Project',
  other: 'Other',
};

export const STATUS_LABELS: Record<ActivityStatus, string> = {
  planned: 'Planned',
  in_progress: 'In Progress',
  deferred: 'Deferred',
  completed: 'Completed',
  abandoned: 'Abandoned',
};

export const WEIGHT_LABELS: Record<Weight, string> = {
  low: 'Low (6)',
  medium: 'Medium (12)',
  high: 'High (18)',
};

// ---- Score and Level (ADR 0001: Score is derived, never stored) ----

export interface ScoreInput {
  weight: Weight;
  status: ActivityStatus;
}

export function computeScore(initialScore: number, links: ScoreInput[]): number {
  return links.reduce(
    (sum, link) => (link.status === 'completed' ? sum + WEIGHT_POINTS[link.weight] : sum),
    initialScore,
  );
}

export type Level = 'beginner' | 'intermediate' | 'advanced' | 'expert';

export const LEVEL_LABELS: Record<Level, string> = {
  beginner: 'Beginner',
  intermediate: 'Intermediate',
  advanced: 'Advanced',
  expert: 'Expert',
};

// Each band starts at `min`; the next band's min is where this one ends.
const LEVEL_BANDS: { level: Level; min: number }[] = [
  { level: 'beginner', min: 0 },
  { level: 'intermediate', min: 51 },
  { level: 'advanced', min: 81 },
  { level: 'expert', min: 101 },
];

export interface LevelInfo {
  level: Level;
  /** 0–1 progress through the current band towards the next Level; 1 for Expert. */
  progress: number;
  /** Points still needed to reach the next Level; null for Expert. */
  pointsToNext: number | null;
}

export function levelFor(score: number): LevelInfo {
  let i = LEVEL_BANDS.length - 1;
  while (i > 0 && score < LEVEL_BANDS[i].min) i--;
  const band = LEVEL_BANDS[i];
  const next = LEVEL_BANDS[i + 1];
  if (!next) return { level: band.level, progress: 1, pointsToNext: null };
  return {
    level: band.level,
    progress: (score - band.min) / (next.min - band.min),
    pointsToNext: next.min - score,
  };
}

// ---- Activity Status dates ----

export interface ActivityDates {
  startedDate: string | null; // YYYY-MM-DD
  finishedDate: string | null; // YYYY-MM-DD
}

const FINISHED: ActivityStatus[] = ['completed', 'abandoned'];

export function isFinishedStatus(status: ActivityStatus): boolean {
  return FINISHED.includes(status);
}

/**
 * Dates an Activity should have after moving from `from` to `to`.
 * - Planned clears both dates.
 * - Started Date is set the first time the Activity leaves Planned, then kept.
 * - Finished Date is set on entering Completed/Abandoned (kept when moving between them)
 *   and cleared on leaving them.
 */
export function datesAfterStatusChange(
  from: ActivityStatus,
  to: ActivityStatus,
  current: ActivityDates,
  today: string,
): ActivityDates {
  if (from === to) return current;
  if (to === 'planned') return { startedDate: null, finishedDate: null };
  const startedDate = current.startedDate ?? today;
  if (!isFinishedStatus(to)) return { startedDate, finishedDate: null };
  const finishedDate = isFinishedStatus(from) ? (current.finishedDate ?? today) : today;
  return { startedDate, finishedDate };
}

/** Returns an error message if the dates are inconsistent with the status, else null. */
export function validateDates(status: ActivityStatus, dates: ActivityDates): string | null {
  const { startedDate, finishedDate } = dates;
  if (status === 'planned') {
    return startedDate || finishedDate ? 'A Planned activity has no dates.' : null;
  }
  if (!startedDate) return 'A started activity needs a Started Date.';
  if (!isFinishedStatus(status)) {
    return finishedDate ? `A ${STATUS_LABELS[status]} activity has no Finished Date.` : null;
  }
  if (!finishedDate) return `A ${STATUS_LABELS[status]} activity needs a Finished Date.`;
  if (finishedDate < startedDate) return 'Finished Date cannot be before Started Date.';
  return null;
}

export function todayISO(now: Date = new Date()): string {
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

// ---- API shapes ----

export interface SkillSummary {
  id: number;
  name: string;
  description: string;
  initialScore: number;
  topPriority: boolean;
  score: number;
  levelInfo: LevelInfo;
  activityCount: number;
}

export interface SkillActivity {
  id: number;
  name: string;
  type: ActivityType;
  status: ActivityStatus;
  weight: Weight;
  topPriority: boolean;
}

export interface SkillDetail extends SkillSummary {
  activities: SkillActivity[];
}

export interface ActivityLink {
  skillId: number;
  skillName: string;
  weight: Weight;
}

export interface ActivityRecord extends ActivityDates {
  id: number;
  name: string;
  type: ActivityType;
  status: ActivityStatus;
  description: string;
  outcomes: string;
  link: string | null;
  topPriority: boolean;
  skills: ActivityLink[];
}
