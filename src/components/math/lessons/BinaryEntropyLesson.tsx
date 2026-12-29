import { useMemo, useState } from 'react';
import { ArrowLeft, ArrowRight, RotateCcw } from 'lucide-react';
import { binaryEntropy } from '../../../math/core';
import { LessonCodeLab } from '../LessonCodeLab';
import { LessonQuiz, QuizQuestion } from '../LessonQuiz';
import { MathLessonShell, SymbolTableRow } from '../MathLessonShell';
import { MathTex } from '../MathTex';
import { LessonComponentProps } from './XorParityLesson';

const SYMBOL_ROWS: SymbolTableRow[] = [
  { symbolTex: 'h(p)', sayIt: 'binary entropy of p', meaning: 'Shannon entropy of a single yes/no flip with error probability p.', example: 'h(0.11) ≈ 0.500' },
  { symbolTex: 'h(0.5) = 1', sayIt: 'peak uncertainty', meaning: 'A fair 50/50 coin carries the full 1 bit of uncertainty.', example: 'h(0.5) = 1.000' },
  { symbolTex: 'h(0) = h(1) = 0', sayIt: 'zero uncertainty', meaning: 'No errors (or always wrong) carries zero surprise.', example: 'h(0) = 0' },
];

const WORKED_STEPS = [
  { label: 'Plug in p = 0.11 (the famous BB84 threshold)', expr: 'h(0.11) = -0.11 \\log_2(0.11) - 0.89 \\log_2(0.89)', note: 'Computed directly from BB84’s own binaryEntropy() function.' },
  { label: 'Evaluate both logarithms', expr: '\\log_2(0.11) \\approx -3.1844, \\qquad \\log_2(0.89) \\approx -0.1681', note: 'Multiply each by its probability and negate.' },
  { label: 'Add the two terms', expr: 'h(0.11) \\approx 0.3503 + 0.1496 = 0.4999 \\approx 0.50', note: 'Because 1 − 2·h(0.11) ≈ 1 − 1 = 0, BB84 hits zero secret key rate right at 11%!' },
];

const QUIZ_QUESTIONS: QuizQuestion[] = [
  {
    id: 'be-1',
    prompt: 'Approximately what is h(0.11)?',
    options: [
      { label: '0.11 bits', explanation: 'Binary entropy rises much faster than linear p near 0!' },
      { label: '0.50 bits', isCorrect: true, explanation: 'Correct! h(0.11) ≈ 0.4999 ≈ 0.50 — the exact reason BB84’s asymptotic limit is ~11%!' },
      { label: '0.89 bits', explanation: '0.89 is 1 − 0.11, not h(0.11).' },
    ],
  },
  {
    id: 'be-2',
    prompt: 'Compare h(0.15) and h(0.85).',
    options: [
      { label: 'They are equal (symmetric around p = 0.5)', isCorrect: true, explanation: 'Correct! h(p) = h(1 − p) because swapping 0 and 1 changes nothing about uncertainty.' },
      { label: 'h(0.85) is much larger', explanation: 'An 85% coin is just as predictable as a 15% coin (just flip the labels!).' },
    ],
  },
  {
    id: 'be-3',
    prompt: 'In Cascade (optional background), why do we compare its leaked bits per key bit to h(Q)?',
    options: [
      { label: 'Because Shannon’s limit says NO reconciliation protocol can leak less than h(Q) bits per bit', isCorrect: true, explanation: 'Correct! Cascade achieves ~1.16·h(Q) — very close to the theoretical floor!' },
      { label: 'Because Cascade always leaks exactly 0.5 bits', explanation: 'Leakage scales with the actual error rate Q.' },
    ],
  },
];

const CPP_CODE = `#include <cmath>
double binaryEntropy(double p) {
    if (p <= 0.0 || p >= 1.0) return 0.0;
    return -p * std::log2(p) - (1.0 - p) * std::log2(1.0 - p);
}`;

const JS_CODE = `function binaryEntropy(p) {
  if (p <= 0 || p >= 1) return 0;
  return -p * Math.log2(p) - (1 - p) * Math.log2(1 - p);
}`;

export function BinaryEntropyLesson(props: LessonComponentProps) {
  const [pPct, setPPct] = useState(11);
  const p = pPct / 100;
  const hVal = binaryEntropy(p);
  const curve = useMemo(() => Array.from({ length: 101 }, (_, i) => ({ x: i / 100, y: binaryEntropy(i / 100) })), []);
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
          <strong>BB84</strong> computes <MathTex tex="h(\text{QBER})" /> to price both error-correction leakage and Eve’s disturbance. (It is also an optional reference topic on <strong>Cascade</strong>.)
        </p>
      }
      pictureFirst={
        <div className="space-y-4">
          <label className="space-y-1 block">
            <div className="flex justify-between text-xs font-medium text-slate-700">
              <span>Error probability <MathTex tex="p" /></span>
              <span className="font-mono font-semibold text-emerald-800">p = {p.toFixed(2)} → h(p) = {hVal.toFixed(4)} bits</span>
            </div>
            <input type="range" min={0} max={100} value={pPct} onChange={(e) => setPPct(Number(e.target.value))} className="w-full accent-emerald-700 cursor-pointer" />
          </label>
          <div className="rounded-xl border border-slate-200 bg-slate-50/60 p-4 overflow-x-auto">
            <svg viewBox="0 0 560 205" className="w-full min-w-[340px] h-auto" role="img" aria-label="Binary entropy arch curve h(p) highlighting p=0.11 at h≈0.50">
              <line x1="48" y1="164" x2="532" y2="164" stroke="#cbd5e1" strokeWidth="1.5" />
              <line x1="48" y1="20" x2="48" y2="164" stroke="#cbd5e1" strokeWidth="1.5" />
              <line x1="48" y1={164 - 0.5 * 134} x2="532" y2={164 - 0.5 * 134} stroke="#f59e0b" strokeDasharray="4 4" strokeWidth="1.2" />
              <line x1={48 + 0.11 * 484} y1="20" x2={48 + 0.11 * 484} y2="164" stroke="#e11d48" strokeDasharray="4 4" strokeWidth="1.2" />
              <text x={48 + 0.11 * 484 + 5} y="34" className="fill-rose-700 text-xs font-mono">p=0.11 (h≈0.50)</text>
              <polyline fill="none" stroke="#047857" strokeWidth="2.5" points={curve.map((pt) => `${48 + pt.x * 484},${164 - pt.y * 134}`).join(' ')} />
              <circle cx={48 + p * 484} cy={164 - hVal * 134} r="6.5" fill="#0369a1" stroke="#fff" strokeWidth="2" />
              <text x="48" y="186" className="fill-slate-500 text-xs font-mono">0.0</text>
              <text x="290" y="186" textAnchor="middle" className="fill-slate-500 text-xs font-mono">0.5</text>
              <text x="532" y="186" textAnchor="end" className="fill-slate-500 text-xs font-mono">1.0</text>
            </svg>
          </div>
        </div>
      }
      displayFormulasTex={[
        'h(p) = -p\\log_2(p) - (1 - p)\\log_2(1 - p)',
      ]}
      formulaNote="Reuses the exact binaryEntropy() function exported from src/algorithms/bb84.ts."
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
        <p className="text-xs text-slate-600"><strong>Notice:</strong> Near 0, the curve shoots almost straight up — even a tiny <strong>5%</strong> error rate costs <strong>0.286 bits</strong> per bit in entropy!</p>
      }
      codeLab={
        <LessonCodeLab
          title="Binary entropy h(p)"
          description="Live output matching BB84’s threshold check."
          cppCode={CPP_CODE}
          jsCode={JS_CODE}
          controls={<div className="text-xs text-slate-600">Error rate p = <strong>{p.toFixed(2)}</strong> (drag slider above).</div>}
          outputs={[
            { label: 'h(p)', value: hVal.toFixed(4), tone: 'good' },
            { label: '1 − 2h(p)', value: (1 - 2 * hVal).toFixed(4), tone: 1 - 2 * hVal > 0 ? 'good' : 'bad' },
            { label: 'h(1 − p)', value: binaryEntropy(1 - p).toFixed(4) },
            { label: 'BB84 rate > 0?', value: 1 - 2 * hVal > 0 ? 'Yes' : 'No (abort)' },
          ]}
          verificationNote="Matches unit test: h(0.11) = 0.4999 ≈ 0.50."
        />
      }
      quiz={<LessonQuiz questions={QUIZ_QUESTIONS} bestScore={props.bestQuizScore} onComplete={(score) => props.onQuizComplete(props.conceptId, score)} />}
    />
  );
}
