import { BookOpen, Check, Sparkles } from 'lucide-react';
import { ALGORITHM_PREREQS, MATH_CONCEPT_BY_ID } from '../math/catalog';
import { AlgorithmId } from '../types/algorithms';

interface PrerequisitesPanelProps {
  algorithmId: AlgorithmId;
  completedIds: string[];
  showOptional: boolean;
  onToggleShowOptional: () => void;
  onOpenConcept: (conceptId: string) => void;
  onOpenMathHome: () => void;
}

export function PrerequisitesPanel({
  algorithmId,
  completedIds,
  showOptional,
  onToggleShowOptional,
  onOpenConcept,
  onOpenMathHome,
}: PrerequisitesPanelProps) {
  const entries = ALGORITHM_PREREQS[algorithmId] ?? [];
  const hasOptional = entries.some(
    (entry) => entry.optional || MATH_CONCEPT_BY_ID[entry.conceptId]?.optional
  );
  const completedSet = new Set(completedIds);

  const visibleEntries = entries.filter((entry) => {
    const concept = MATH_CONCEPT_BY_ID[entry.conceptId];
    if (!concept) return false;
    const isOpt = Boolean(entry.optional) || Boolean(concept.optional);
    return !isOpt || showOptional;
  });

  const doneCount = visibleEntries.filter((e) => completedSet.has(e.conceptId)).length;

  return (
    <section
      aria-label="Math prerequisites"
      className="bg-white border border-slate-200 rounded-xl px-4 py-3 space-y-2.5"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2 text-xs">
          <BookOpen className="w-3.5 h-3.5 text-sky-700 shrink-0" aria-hidden="true" />
          <span className="font-semibold text-slate-900">Prerequisites</span>
          <span className="font-mono text-slate-500 tabular-nums">
            {doneCount}/{visibleEntries.length} learned
          </span>
        </div>

        <div className="flex items-center gap-3">
          {hasOptional && (
            <button
              type="button"
              role="switch"
              aria-checked={showOptional}
              onClick={onToggleShowOptional}
              className={`inline-flex items-center gap-1.5 text-xs font-medium cursor-pointer transition-colors ${
                showOptional ? 'text-amber-800' : 'text-slate-500 hover:text-slate-800'
              }`}
            >
              <Sparkles className="w-3 h-3" aria-hidden="true" />
              <span>Optional</span>
              <span
                aria-hidden="true"
                className={`relative inline-flex h-4 w-7 items-center rounded-full transition-colors ${
                  showOptional ? 'bg-amber-600' : 'bg-slate-300'
                }`}
              >
                <span
                  className={`inline-block h-3 w-3 transform rounded-full bg-white transition-transform ${
                    showOptional ? 'translate-x-3.5' : 'translate-x-0.5'
                  }`}
                />
              </span>
            </button>
          )}
          <button
            type="button"
            onClick={onOpenMathHome}
            className="text-xs font-medium text-sky-700 hover:text-sky-900 hover:underline cursor-pointer whitespace-nowrap"
          >
            Open skill tree
          </button>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-1.5">
        {visibleEntries.map((entry) => {
          const concept = MATH_CONCEPT_BY_ID[entry.conceptId];
          if (!concept) return null;
          const isDone = completedSet.has(concept.id);
          const isOpt = Boolean(entry.optional) || Boolean(concept.optional);
          return (
            <button
              key={concept.id}
              type="button"
              title={entry.whyHere ?? concept.summary}
              onClick={() => onOpenConcept(concept.id)}
              className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md border text-xs font-medium transition-colors cursor-pointer whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-600 ${
                isDone
                  ? 'bg-emerald-50 border-emerald-200 text-emerald-900 hover:bg-emerald-100'
                  : isOpt
                    ? 'bg-amber-50/70 border-dashed border-amber-300 text-amber-900 hover:bg-amber-100/70'
                    : 'bg-slate-50 border-slate-200 text-slate-700 hover:bg-sky-50 hover:border-sky-300 hover:text-sky-900'
              }`}
            >
              {isDone && (
                <Check className="w-3 h-3 text-emerald-700 shrink-0" aria-hidden="true" />
              )}
              <span>{concept.shortTitle}</span>
              {isOpt && <span className="text-amber-700">(opt)</span>}
            </button>
          );
        })}
      </div>
    </section>
  );
}
