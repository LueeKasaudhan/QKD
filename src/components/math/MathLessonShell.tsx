import { ReactNode } from 'react';
import { ArrowLeft, ArrowRight, Check, Circle, GitBranch } from 'lucide-react';
import { ALGORITHM_CATALOG } from '../../algorithms/registry';
import {
  getAlgorithmsUsing,
  getDependentsOf,
  MATH_CONCEPT_BY_ID,
  MATH_GROUP_BY_ID,
} from '../../math/catalog';
import { AlgorithmId } from '../../types/algorithms';
import { MathTex } from './MathTex';

export interface SymbolTableRow {
  symbolTex: string;
  sayIt: string;
  meaning: string;
  example: string;
}

interface MathLessonShellProps {
  conceptId: string;
  isCompleted: boolean;
  returnContext: { algorithm: AlgorithmId; stepIndex: number } | null;
  onToggleCompleted: (conceptId: string) => void;
  onOpenLesson: (conceptId: string) => void;
  onOpenMathHome: () => void;
  onReturnToSimulation: () => void;
  onOpenAlgorithm: (id: AlgorithmId) => void;
  // Section 1: Why you need it
  whyYouNeedIt: ReactNode;
  // Section 2: Picture first
  pictureFirst: ReactNode;
  // Section 3: Formula + symbol table
  displayFormulasTex: string[];
  formulaNote?: string;
  symbolRows: SymbolTableRow[];
  // Section 4: Worked example
  workedExample: ReactNode;
  // Section 5: Graph lab
  graphLab: ReactNode;
  // Section 6: Code lab
  codeLab: ReactNode;
  // Section 7: Quiz
  quiz: ReactNode;
}

function SectionCard({
  number,
  title,
  kicker,
  children,
}: {
  number: number;
  title: string;
  kicker?: string;
  children: ReactNode;
}) {
  return (
    <section className="bg-white border border-slate-200 rounded-xl p-5 sm:p-6 space-y-4">
      <div className="flex flex-wrap items-baseline justify-between gap-2 pb-3 border-b border-slate-100">
        <h2 className="font-display text-lg sm:text-xl font-bold text-slate-900 flex items-center gap-2.5">
          <span className="w-7 h-7 rounded-lg bg-slate-900 text-white font-mono text-xs font-semibold inline-flex items-center justify-center shrink-0">
            {number}
          </span>
          <span>{title}</span>
        </h2>
        {kicker && <span className="text-xs text-slate-500">{kicker}</span>}
      </div>
      {children}
    </section>
  );
}

export function MathLessonShell({
  conceptId,
  isCompleted,
  returnContext,
  onToggleCompleted,
  onOpenLesson,
  onOpenMathHome,
  onReturnToSimulation,
  onOpenAlgorithm,
  whyYouNeedIt,
  pictureFirst,
  displayFormulasTex,
  formulaNote,
  symbolRows,
  workedExample,
  graphLab,
  codeLab,
  quiz,
}: MathLessonShellProps) {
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
    <div className="max-w-[980px] mx-auto px-4 sm:px-6 py-8 space-y-5">
      {/* Top Bar */}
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

      {/* Title Header */}
      <header className="space-y-2 pb-2">
        <div className="flex flex-wrap items-center gap-2 text-xs">
          <span
            className={`px-2.5 py-0.5 rounded-md border font-semibold ${group.accentBg} ${group.accentText} ${group.accentBorder}`}
          >
            {group.shortTitle}
          </span>
          <span className="text-slate-500">~{concept.estMinutes} min</span>
          {prereqs.length > 0 && (
            <span className="inline-flex items-center gap-1.5 text-slate-500">
              <span>· Learn first:</span>
              {prereqs.map((pre) => (
                <button
                  key={pre.id}
                  type="button"
                  onClick={() => onOpenLesson(pre.id)}
                  className="font-medium text-sky-700 hover:underline cursor-pointer"
                >
                  {pre.shortTitle}
                </button>
              ))}
            </span>
          )}
        </div>
        <h1 className="font-display text-3xl sm:text-4xl font-bold tracking-tight text-slate-900">
          {concept.title}
        </h1>
      </header>

      {/* 1. Why you need it */}
      <SectionCard number={1} title="Why you need it" kicker="Used directly in simulations">
        <div className="space-y-3">
          <div className="text-sm text-slate-700 leading-relaxed">{whyYouNeedIt}</div>
          {usedIn.length > 0 && (
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="text-xs font-medium text-slate-500 mr-1">Open in simulator:</span>
              {usedIn.map(({ algorithmId, optional }) => {
                const meta = ALGORITHM_CATALOG.find((a) => a.id === algorithmId);
                if (!meta) return null;
                return (
                  <button
                    key={algorithmId}
                    type="button"
                    onClick={() => onOpenAlgorithm(algorithmId)}
                    className={`px-2.5 py-1 rounded-md border text-xs font-medium cursor-pointer ${
                      optional
                        ? 'bg-amber-50 border-dashed border-amber-300 text-amber-900 hover:bg-amber-100'
                        : 'bg-slate-100 border-slate-200 text-slate-800 hover:bg-sky-50 hover:border-sky-300 hover:text-sky-900'
                    }`}
                  >
                    {meta.shortTitle}
                    {optional ? ' (opt)' : ''}
                  </button>
                );
              })}
            </div>
          )}
        </div>
      </SectionCard>

      {/* 2. Picture first */}
      <SectionCard number={2} title="Picture first" kicker="Play with it">
        {pictureFirst}
      </SectionCard>

      {/* 3. Formula & symbol table */}
      <SectionCard number={3} title="Formula & symbols" kicker="KaTeX notation">
        <div className="space-y-4">
          <div className="rounded-xl border border-slate-200 bg-slate-50/70 px-4 py-3 space-y-2">
            {displayFormulasTex.map((tex) => (
              <MathTex key={tex} tex={tex} display className="text-slate-900 text-base sm:text-lg" />
            ))}
            {formulaNote && <p className="text-xs text-slate-600 pt-1">{formulaNote}</p>}
          </div>

          <div className="overflow-x-auto subtle-scroll rounded-xl border border-slate-200">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-slate-600">
                  <th className="py-2.5 px-3 font-semibold">Symbol</th>
                  <th className="py-2.5 px-3 font-semibold">How to say it</th>
                  <th className="py-2.5 px-3 font-semibold">Meaning</th>
                  <th className="py-2.5 px-3 font-semibold">Example</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {symbolRows.map((row) => (
                  <tr key={row.symbolTex + row.sayIt} className="hover:bg-slate-50/60">
                    <td className="py-2.5 px-3 font-medium text-slate-900 whitespace-nowrap">
                      <MathTex tex={row.symbolTex} />
                    </td>
                    <td className="py-2.5 px-3 text-slate-700 whitespace-nowrap">{row.sayIt}</td>
                    <td className="py-2.5 px-3 text-slate-600">{row.meaning}</td>
                    <td className="py-2.5 px-3 font-mono text-slate-800 whitespace-nowrap">
                      {row.example}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </SectionCard>

      {/* 4. Worked example */}
      <SectionCard number={4} title="Worked example" kicker="One step at a time">
        {workedExample}
      </SectionCard>

      {/* 5. Graph lab */}
      <SectionCard number={5} title="Graph lab" kicker="Drag sliders to see live math">
        {graphLab}
      </SectionCard>

      {/* 6. Code lab */}
      <SectionCard number={6} title="Code lab" kicker="C++ reading · JS live">
        {codeLab}
      </SectionCard>

      {/* 7. Quiz */}
      <SectionCard number={7} title="Quick quiz" kicker="Instant feedback">
        {quiz}
      </SectionCard>

      {/* 8. Back to the simulation */}
      <SectionCard number={8} title="Back to the simulation">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="space-y-1.5">
            {returnContext && returnAlgoMeta ? (
              <p className="text-sm text-slate-700">
                Ready to see this in action? Jump right back to{' '}
                <strong>{returnAlgoMeta.shortTitle}</strong> at step{' '}
                <span className="font-mono font-semibold">{returnContext.stepIndex + 1}</span> —
                all your inputs are still there.
              </p>
            ) : (
              <p className="text-sm text-slate-700">
                Done with <strong>{concept.title}</strong>? Explore the next concept in the skill tree or jump into a simulation.
              </p>
            )}

            {dependents.length > 0 && (
              <div className="flex flex-wrap items-center gap-1.5 text-xs">
                <span className="text-slate-500">Unlocks next:</span>
                {dependents.slice(0, 4).map((dep) => (
                  <button
                    key={dep.id}
                    type="button"
                    onClick={() => onOpenLesson(dep.id)}
                    className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-amber-50 border border-amber-200 text-amber-900 font-medium hover:bg-amber-100 cursor-pointer"
                  >
                    <span>{dep.shortTitle}</span>
                    <ArrowRight className="w-3 h-3" aria-hidden="true" />
                  </button>
                ))}
              </div>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {returnContext && returnAlgoMeta && (
              <button
                type="button"
                onClick={onReturnToSimulation}
                className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-semibold text-white bg-sky-700 hover:bg-sky-800 rounded-lg transition-colors cursor-pointer"
              >
                <ArrowLeft className="w-4 h-4" aria-hidden="true" />
                <span>Back to {returnAlgoMeta.shortTitle}</span>
              </button>
            )}
            <button
              type="button"
              onClick={onOpenMathHome}
              className="inline-flex items-center gap-1.5 px-4 py-2.5 text-sm font-medium text-slate-800 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors cursor-pointer"
            >
              <GitBranch className="w-4 h-4" aria-hidden="true" />
              <span>Skill Tree</span>
            </button>
          </div>
        </div>
      </SectionCard>
    </div>
  );
}
