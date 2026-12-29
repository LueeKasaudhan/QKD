export interface MathProgressState {
  completedIds: string[];
  quizBestScores: Record<string, number>; // conceptId -> best score (0..1)
  showOptional: boolean;
}

const STORAGE_KEY = 'algoframes-math-progress-v1';

const DEFAULT_PROGRESS: MathProgressState = {
  completedIds: [],
  quizBestScores: {},
  showOptional: false,
};

export function loadMathProgress(): MathProgressState {
  if (typeof window === 'undefined') return DEFAULT_PROGRESS;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_PROGRESS;
    const parsed = JSON.parse(raw) as Partial<MathProgressState>;
    return {
      completedIds: Array.isArray(parsed.completedIds)
        ? parsed.completedIds.filter((id): id is string => typeof id === 'string')
        : [],
      quizBestScores:
        parsed.quizBestScores && typeof parsed.quizBestScores === 'object'
          ? parsed.quizBestScores
          : {},
      showOptional: Boolean(parsed.showOptional),
    };
  } catch {
    return DEFAULT_PROGRESS;
  }
}

export function saveMathProgress(state: MathProgressState): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore storage quota or privacy-mode errors gracefully
  }
}

export function toggleConceptCompleted(
  prev: MathProgressState,
  conceptId: string
): MathProgressState {
  const exists = prev.completedIds.includes(conceptId);
  return {
    ...prev,
    completedIds: exists
      ? prev.completedIds.filter((id) => id !== conceptId)
      : [...prev.completedIds, conceptId],
  };
}

export function recordQuizScore(
  prev: MathProgressState,
  conceptId: string,
  scoreFraction: number,
  markCompleteThreshold = 0.75
): MathProgressState {
  const best = Math.max(prev.quizBestScores[conceptId] ?? 0, scoreFraction);
  const completedIds =
    scoreFraction >= markCompleteThreshold && !prev.completedIds.includes(conceptId)
      ? [...prev.completedIds, conceptId]
      : prev.completedIds;
  return {
    ...prev,
    completedIds,
    quizBestScores: {
      ...prev.quizBestScores,
      [conceptId]: best,
    },
  };
}
