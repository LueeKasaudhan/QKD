import { useState } from 'react';
import { ArrowLeft, ArrowRight, RotateCcw } from 'lucide-react';
import { collisionEntropyH2, minEntropyHInf, shannonEntropy } from '../../../math/core';
import { LessonCodeLab } from '../LessonCodeLab';
import { LessonQuiz, QuizQuestion } from '../LessonQuiz';
import { MathLessonShell, SymbolTableRow } from '../MathLessonShell';
import { MathTex } from '../MathTex';
import { LessonComponentProps } from './XorParityLesson';

const SYMBOL_ROWS: SymbolTableRow[] = [
  { symbolTex: 'H_\\infty(X)', sayIt: 'min-entropy', meaning: '−log₂(maxᵢ pᵢ). Measures Eve’s single BEST guess probability.', example: 'max p=0.5 → 1.0 bit' },
  { symbolTex: 'H_\\infty \\le H_2 \\le H', sayIt: 'entropy ordering', meaning: 'Min-entropy is the most conservative of all three entropy measures.', example: '1.0 ≤ 1.68 ≤ 2.0' },
];

const WORKED_STEPS = [
  { label: 'Take P = [0.50, 0.125, 0.125, 0.125, 0.125]', expr: '\\max_i p_i = 0.50', note: 'Ignore all smaller outcomes — only the single highest peak matters!' },
  { label: 'Apply −log₂(max p)', expr: 'H_\\infty(X) = -\\log_2(0.50) = 1.00 \\text{ bit}', note: 'Compare all three: H∞ = 1.00 ≤ H₂ = 1.68 ≤ H = 2.00!' },
];

const QUIZ_QUESTIONS: QuizQuestion[] = [
  {
    id: 'min-1',
    prompt: 'If Eve’s single best guess succeeds with probability 1/8, what is H∞(X)?',
    options: [
      { label: '3 bits', isCorrect: true, explanation: 'Correct! −log₂(1/8) = 3 bits.' },
      { label: '8 bits', explanation: 'Take log₂ of 8 to get 3 bits.' },
    ],
  },
  {
    id: 'min-2',
    prompt: 'Which ordering ALWAYS holds?',
    options: [
      { label: 'H∞ ≤ H₂ ≤ H', isCorrect: true, explanation: 'Correct! Min-entropy is the strictest lower bound.' },
      { label: 'H ≤ H₂ ≤ H∞', explanation: 'That order is reversed.' },
    ],
  },
];

const CPP_CODE = `#include <cmath>
double minEntropy(const std::vector<double>& probs) {
    double maxP = 0.0;
    for (double p : probs) if (p > maxP) maxP = p;
    return (maxP > 0.0) ? -std::log2(maxP) : 0.0;
}`;

const JS_CODE = `function minEntropy(probs) {
  const maxP = Math.max(...probs);
  return maxP > 0 ? -Math.log2(maxP) : 0;
}`;

export function MinEntropyLesson(props: LessonComponentProps) {
  const [spike, setSpike] = useState(0.5);
  const rest = (1 - spike) / 4;
  const probs = [spike, rest, rest, rest, rest];
  const h1 = shannonEntropy(probs);
  const h2 = collisionEntropyH2(probs);
  const hInf = minEntropyHInf(probs);
  const [workStep, setWorkStep] = useState(0);

  return (
    <MathLessonShell
      conceptId={props.conceptId}
      isCompleted={props.isCompleted}
      returnContext={props.returnContext}
      onToggleCompleted={props.onToggleCompleted}
      onOpenLesson={props.onOpenLesson}
      onOpenMathHome={props.onOpenMathHome}
      onReturnToSimulation={props.onReturnToSimulation}
      onOpenAlgorithm={props.onOpenAlgorithm}
      whyYouNeedIt={
        <p>
          <strong>Optional extra (Ch. 6.3.2):</strong> Extractors use min-entropy <MathTex tex="H_\infty" /> instead of Rényi <MathTex tex="H_2" />. Our Privacy Amplification simulator uses <strong>H₂</strong> (Ch. 6.3.1), so treat this as optional bonus context!
        </p>
      }
      pictureFirst={
        <div className="space-y-4">
          <label className="space-y-1 block">
            <div className="flex justify-between text-xs font-medium text-slate-700">
              <span>Largest single guess probability</span>
              <span className="font-mono font-semibold text-emerald-800">{(spike * 100).toFixed(0)}%</span>
            </div>
            <input type="range" min={0.2} max={0.95} step={0.05} value={spike} onChange={(e) => setSpike(Number(e.target.value))} className="w-full accent-emerald-700 cursor-pointer" />
          </label>
          <div className="space-y-2 text-xs font-mono">
            {[
              { label: 'Min-entropy H∞ (strictest)', val: hInf, color: 'bg-rose-600' },
              { label: 'Rényi H₂ (used in sims)', val: h2, color: 'bg-emerald-600' },
              { label: 'Shannon H (average)', val: h1, color: 'bg-slate-600' },
            ].map((row) => (
              <div key={row.label} className="space-y-1">
                <div className="flex justify-between"><span>{row.label}</span><strong>{row.val.toFixed(3)} bits</strong></div>
                <div className="h-4 rounded bg-slate-200 overflow-hidden"><div className={`h-full ${row.color}`} style={{ width: `${(row.val / 2.33) * 100}%` }} /></div>
              </div>
            ))}
          </div>
        </div>
      }
      displayFormulasTex={[
        'H_\\infty(X) = -\\log_2\\!\\left(\\max_i p_i\\right), \\qquad H_\\infty(X) \\le H_2(X) \\le H(X)',
      ]}
      symbolRows={SYMBOL_ROWS}
      workedExample={
        <div className="space-y-4">
          <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 space-y-2.5">
            <div className="text-xs font-semibold text-emerald-800">Step {workStep + 1} of {WORKED_STEPS.length}: {WORKED_STEPS[workStep].label}</div>
            <MathTex tex={WORKED_STEPS[workStep].expr} display className="text-slate-900" />
            <p className="text-xs text-slate-600">{WORKED_STEPS[workStep].note}</p>
          </div>
          <div className="flex flex-wrap gap-2">
            <button type="button" onClick={() => setWorkStep((s) => Math.max(0, s - 1))} disabled={workStep === 0} className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium rounded-lg border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 disabled:opacity-40 cursor-pointer disabled:cursor-not-allowed"><ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />Back</button>
            <button type="button" onClick={() => setWorkStep((s) => Math.min(WORKED_STEPS.length - 1, s + 1))} disabled={workStep === WORKED_STEPS.length - 1} className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold rounded-lg bg-slate-900 text-white hover:bg-slate-800 disabled:opacity-40 cursor-pointer disabled:cursor-not-allowed">Next<ArrowRight className="w-3.5 h-3.5" aria-hidden="true" /></button>
            <button type="button" onClick={() => setWorkStep(0)} className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium rounded-lg border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 cursor-pointer"><RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />Reset</button>
          </div>
        </div>
      }
      graphLab={
        <p className="text-xs text-slate-600"><strong>Notice:</strong> Notice the three bars always stay stacked in order <MathTex tex="H_\infty \le H_2 \le H" /> — equal only at 20% (uniform).</p>
      }
      codeLab={
        <LessonCodeLab
          title="Entropy triad comparison"
          description="Live values for the slider above."
          cppCode={CPP_CODE}
          jsCode={JS_CODE}
          controls={<div className="text-xs text-slate-600">max p = <strong>{(spike * 100).toFixed(0)}%</strong></div>}
          outputs={[
            { label: 'H∞(X)', value: `${hInf.toFixed(3)} bits`, tone: 'warn' },
            { label: 'H₂(X)', value: `${h2.toFixed(3)} bits`, tone: 'good' },
            { label: 'H(X)', value: `${h1.toFixed(3)} bits` },
            { label: 'Ordering OK?', value: hInf <= h2 + 1e-9 && h2 <= h1 + 1e-9 ? 'Yes' : 'No', tone: 'good' },
          ]}
          verificationNote="Matches Ch. 6.3.2 (optional extractor bound: H∞ − |M| − s)."
        />
      }
      quiz={<LessonQuiz questions={QUIZ_QUESTIONS} bestScore={props.bestQuizScore} onComplete={(score) => props.onQuizComplete(props.conceptId, score)} />}
    />
  );
}
