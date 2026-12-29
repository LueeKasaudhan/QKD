import { ArrowLeft, ArrowRight, Check, Circle, GitBranch } from 'lucide-react';
import { ALGORITHM_CATALOG } from '../algorithms/registry';
import {
  getAlgorithmsUsing,
  getDependentsOf,
  MATH_CONCEPT_BY_ID,
  MATH_GROUP_BY_ID,
} from '../math/catalog';
import { AlgorithmId } from '../types/algorithms';

interface MathLessonPlaceholderProps {
  conceptId: string;
  isCompleted: boolean;
  returnContext: { algorithm: AlgorithmId; stepIndex: number } | null;
  onToggleCompleted: (conceptId: string) => void;
  onOpenLesson: (conceptId: string) => void;
  onOpenMathHome: () => void;
  onReturnToSimulation: () => void;
  onOpenAlgorithm: (id: AlgorithmId) => void;
}

const LESSON_TEMPLATE_STEPS = [
  '1. Why you need it',
  '2. Picture first (interactive visual)',
  '3. Formula & KaTeX symbol table',
  '4. Worked example (step-by-step)',
  '5. Graph lab with live sliders',
  '6. Code lab (C++ + live JavaScript)',
  '7. Quiz with instant feedback',
  '8. Back to the simulation',
];

export function MathLessonPlaceholder({
  conceptId,
  isCompleted,
  returnContext,
  onToggleCompleted,
  onOpenLesson,
  onOpenMathHome,
  onReturnToSimulation,
  onOpenAlgorithm,
}: MathLessonPlaceholderProps) {
  const concept = MATH_CONCEPT_BY_ID[conceptId];
  if (!concept) return null;

  const group = MATH_GROUP_BY_ID[concept.group];
  const prereqs = concept.prerequisites
    .map((id) => MATH_CONCEPT_BY_ID[id])
    .filter(Boolean);
  const dependents = getDependentsOf(concept.id);
  const usedIn = getAlgorithmsUsing(concept.id);
  const returnAlgoMeta = returnContext
    ? ALGORITHM_CATALOG.find((a) => a.id === returnContext.algorithm)
    : null;

  return (
    <div className="max-w-[920px] mx-auto px-6 py-8 space-y-6">
      {/* Top Navigation Row */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          {returnContext && returnAlgoMeta && (
            <button
              type="button"
              onClick={onReturnToSimulation}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-sky-700 hover:bg-sky-800 rounded-lg transition-colors cursor-pointer"
            >
              <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
              <span>
                Back to {returnAlgoMeta.shortTitle} (Step {returnContext.stepIndex + 1})
              </span>
            </button>
          )}
          <button
            type="button"
            onClick={onOpenMathHome}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-200 hover:bg-slate-50 rounded-lg transition-colors cursor-pointer"
          >
            <GitBranch className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Skill Tree</span>
          </button>
        </div>

        <button
          type="button"
          onClick={() => onToggleCompleted(concept.id)}
          className={`inline-flex items-center gap-2 px-3.5 py-2 text-xs font-semibold rounded-lg border transition-colors cursor-pointer ${
            isCompleted
              ? 'bg-emerald-600 border-emerald-600 text-white hover:bg-emerald-700'
              : 'bg-white border-slate-300 text-slate-800 hover:bg-slate-50'
          }`}
        >
          {isCompleted ? (
            <>
              <Check className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Learned</span>
            </>
          ) : (
            <>
              <Circle className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Mark as learned</span>
            </>
          )}
        </button>
      </div>

      {/* Lesson Header Card */}
      <article className="bg-white border border-slate-200 rounded-xl p-6 space-y-5">
        <div className="space-y-2">
          <div className="flex flex-wrap items-center gap-2 text-xs">
            <span
              className={`px-2.5 py-0.5 rounded-md border font-semibold ${group.accentBg} ${group.accentText} ${group.accentBorder}`}
            >
              {group.shortTitle}
            </span>
            <span className="text-slate-500">~{concept.estMinutes} min</span>
            {concept.optional && (
              <span className="px-2 py-0.5 rounded-md bg-amber-50 border border-dashed border-amber-300 text-amber-800 font-medium">
                Optional topic
              </span>
            )}
          </div>
          <h1 className="font-display text-3xl font-bold tracking-tight text-slate-900">
            {concept.title}
          </h1>
          <p className="text-sm text-slate-600 leading-relaxed max-w-2xl">
            {concept.summary}
          </p>
          {concept.optionalNote && (
            <p className="text-xs text-amber-800 bg-amber-50 border border-amber-200 rounded-lg px-3 py-2">
              {concept.optionalNote}
            </p>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2 pt-1">
          <span className="text-xs font-medium text-slate-500">Key symbols:</span>
          {concept.symbols.map((sym) => (
            <span
              key={sym}
              className="px-2.5 py-1 rounded-md bg-slate-100 text-slate-800 font-mono text-xs"
            >
              {sym}
            </span>
          ))}
        </div>

        {/* Phase 1 Template Preview */}
        <div className="rounded-xl border border-dashed border-slate-300 bg-slate-50/70 p-4 space-y-3">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <h2 className="text-sm font-semibold text-slate-900">
              Full interactive lesson coming in the next phase
            </h2>
            <span className="text-xs text-slate-500">8-section lesson template</span>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 text-xs text-slate-600">
            {LESSON_TEMPLATE_STEPS.map((label) => (
              <div
                key={label}
                className="bg-white border border-slate-200/80 rounded-md px-2.5 py-1.5"
              >
                {label}
              </div>
            ))}
          </div>
        </div>

        {/* Connections: Learn First, Used In, Unlocks Next */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-2 border-t border-slate-100">
          <div className="space-y-2">
            <h3 className="text-xs font-semibold text-slate-500">Learn this first</h3>
            {prereqs.length === 0 ? (
              <p className="text-xs text-slate-500">Starting point — no prerequisites!</p>
            ) : (
              <div className="flex flex-wrap gap-1.5">
                {prereqs.map((pre) => (
                  <button
                    key={pre.id}
                    type="button"
                    onClick={() => onOpenLesson(pre.id)}
                    className="px-2.5 py-1 rounded-md bg-sky-50 border border-sky-200 text-xs font-medium text-sky-900 hover:bg-sky-100 cursor-pointer"
                  >
                    {pre.shortTitle}
                  </button>
                ))}
              </div>
            )}
          </div>

          <div className="space-y-2">
            <h3 className="text-xs font-semibold text-slate-500">Used in simulations</h3>
            {usedIn.length === 0 ? (
              <p className="text-xs text-slate-500">Background theory</p>
            ) : (
              <div className="flex flex-wrap gap-1.5">
                {usedIn.map(({ algorithmId, optional }) => {
                  const meta = ALGORITHM_CATALOG.find((a) => a.id === algorithmId);
                  if (!meta) return null;
                  return (
                    <button
                      key={algorithmId}
                      type="button"
                      onClick={() => onOpenAlgorithm(algorithmId)}
                      className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-md border text-xs font-medium cursor-pointer ${
                        optional
                          ? 'bg-amber-50 border-dashed border-amber-300 text-amber-900 hover:bg-amber-100'
                          : 'bg-slate-100 border-slate-200 text-slate-800 hover:bg-slate-200'
                      }`}
                    >
                      <span>{meta.shortTitle}</span>
                      {optional && <span>(opt)</span>}
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          <div className="space-y-2">
            <h3 className="text-xs font-semibold text-slate-500">Unlocks next</h3>
            {dependents.length === 0 ? (
              <p className="text-xs text-slate-500">Top-level concept in the tree</p>
            ) : (
              <div className="flex flex-wrap gap-1.5">
                {dependents.map((dep) => (
                  <button
                    key={dep.id}
                    type="button"
                    onClick={() => onOpenLesson(dep.id)}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-amber-50 border border-amber-200 text-xs font-medium text-amber-900 hover:bg-amber-100 cursor-pointer"
                  >
                    <span>{dep.shortTitle}</span>
                    <ArrowRight className="w-3 h-3" aria-hidden="true" />
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>
      </article>

      {/* Bottom Return Button */}
      {returnContext && returnAlgoMeta && (
        <div className="flex justify-end">
          <button
            type="button"
            onClick={onReturnToSimulation}
            className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-semibold text-white bg-slate-900 hover:bg-sky-700 rounded-lg transition-colors cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" aria-hidden="true" />
            <span>Back to {returnAlgoMeta.shortTitle}</span>
          </button>
        </div>
      )}
    </div>
  );
}
