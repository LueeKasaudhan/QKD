import { useState } from 'react';
import { ArrowLeft, ArrowRight, RotateCcw } from 'lucide-react';
import { shannonEntropy } from '../../../math/core';
import { LessonCodeLab } from '../LessonCodeLab';
import { LessonQuiz, QuizQuestion } from '../LessonQuiz';
import { MathLessonShell, SymbolTableRow } from '../MathLessonShell';
import { MathTex } from '../MathTex';
import { LessonComponentProps } from './XorParityLesson';

const SYMBOL_ROWS: SymbolTableRow[] = [
  { symbolTex: 'H(X)', sayIt: 'Shannon entropy of X', meaning: 'Expected surprise in bits across all outcomes of X.', example: 'fair coin = 1.0 bit' },
  { symbolTex: '-\\log_2 p_i', sayIt: 'surprise of outcome i', meaning: 'Bits needed to describe outcome i when it occurs with probability pᵢ.', example: 'p=1/4 → 2 bits' },
  { symbolTex: '0 \\log_2 0', sayIt: 'defined as 0', meaning: 'Impossible outcomes contribute zero average surprise.', example: 'lim p→0 p log p = 0' },
];

const WORKED_STEPS = [
  { label: 'Take a 4-outcome biased distribution', expr: 'P = [0.5,\\; 0.25,\\; 0.125,\\; 0.125]', note: 'Notice the probabilities sum to 1.000.' },
  { label: 'Compute each outcome’s surprise −log₂(pᵢ)', expr: '\\text{surprise} = [1,\\; 2,\\; 3,\\; 3] \\text{ bits}', note: 'Half-likely = 1 bit; eighth-likely = 3 bits.' },
  { label: 'Take the expected (average) surprise', expr: 'H(X) = 0.5(1) + 0.25(2) + 0.125(3) + 0.125(3) = 0.5 + 0.5 + 0.375 + 0.375 = 1.75 \\text{ bits}', note: 'Compare to a uniform 4-outcome key (log₂ 4 = 2.00 bits): bias lowers entropy!' },
];

const QUIZ_QUESTIONS: QuizQuestion[] = [
  {
    id: 'sh-1',
    prompt: 'What is the Shannon entropy of a uniform 4-outcome key [0.25, 0.25, 0.25, 0.25]?',
    options: [
      { label: '2 bits', isCorrect: true, explanation: 'Correct! H = log₂(4) = 2.0 bits (maximum possible for 4 outcomes).' },
      { label: '4 bits', explanation: '4 is the number of outcomes; take log₂(4) = 2 bits.' },
    ],
  },
  {
    id: 'sh-2',
    prompt: 'If outcome A has probability 1.0 (completely predictable), what is H(X)?',
    options: [
      { label: '0 bits', isCorrect: true, explanation: 'Correct! −1 · log₂(1) = 0 — zero surprise, zero secrecy.' },
      { label: '1 bit', explanation: '1 bit requires a fair 50/50 coin.' },
    ],
  },
  {
    id: 'sh-3',
    prompt: 'Why is Shannon entropy ALONE unsafe for privacy amplification (Ch. 6.3.1, p. 90)?',
    options: [
      { label: 'It can look high even when Eve has a spiky chance of guessing the exact key', isCorrect: true, explanation: 'Correct! Case 2 gives Eve the whole key with prob p and random otherwise — H stays high while H₂ crashes!' },
      { label: 'Because Shannon entropy can be negative', explanation: 'Discrete Shannon entropy is always ≥ 0.' },
    ],
  },
];

const CPP_CODE = `#include <cmath>
double shannonH(const std::vector<double>& probs) {
    double h = 0.0;
    for (double p : probs)
        if (p > 0.0) h -= p * std::log2(p);
    return h;
}`;

const JS_CODE = `function shannonH(probs) {
  let h = 0;
  for (const p of probs) {
    if (p > 0) h -= p * Math.log2(p);
  }
  return h;
}`;

export function ShannonEntropyLesson(props: LessonComponentProps) {
  const [spike, setSpike] = useState(0.25); // prob of outcome 0; rest split evenly across 3 outcomes
  const rest = (1 - spike) / 3;
  const probs = [spike, rest, rest, rest];
  const hVal = shannonEntropy(probs);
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
          <strong>Privacy Amplification</strong> compares Shannon entropy <MathTex tex="H(X)" /> against Rényi collision entropy <MathTex tex="H_2(X)" /> to show why QKD requires a stricter worst-case measure than average surprise.
        </p>
      }
      pictureFirst={
        <div className="space-y-4">
          <label className="space-y-1 block">
            <div className="flex justify-between text-xs font-medium text-slate-700">
              <span>Bias probability of outcome #1</span>
              <span className="font-mono font-semibold text-emerald-800">{(spike * 100).toFixed(0)}% → H(X) = {hVal.toFixed(3)} / 2.000 bits</span>
            </div>
            <input type="range" min={0.25} max={1} step={0.05} value={spike} onChange={(e) => setSpike(Number(e.target.value))} className="w-full accent-emerald-700 cursor-pointer" />
          </label>
          <div className="grid grid-cols-4 gap-2 text-xs font-mono">
            {probs.map((p, i) => (
              <div key={i} className="rounded-xl border border-slate-200 bg-slate-50 p-3 text-center space-y-1">
                <div className="text-slate-500">x{i + 1}</div>
                <div className="h-16 bg-slate-200 rounded flex items-end overflow-hidden">
                  <div className="w-full bg-emerald-600 transition-all" style={{ height: `${p * 100}%` }} />
                </div>
                <div className="font-bold">{(p * 100).toFixed(1)}%</div>
              </div>
            ))}
          </div>
        </div>
      }
      displayFormulasTex={[
        'H(X) = -\\sum_{i} p_i \\log_2 p_i = E\\bigl[-\\log_2 P(X)\\bigr]',
      ]}
      formulaNote="Always bounded by 0 ≤ H(X) ≤ log₂|X|, with equality at the maximum only when X is uniform."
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
        <p className="text-xs text-slate-600">Drag the bias slider from <strong>25% (uniform)</strong> to <strong>100% (certain)</strong> — watch <MathTex tex="H(X)" /> drop smoothly from <strong>2.000 bits</strong> down to <strong>0.000 bits</strong>!</p>
      }
      codeLab={
        <LessonCodeLab
          title="Shannon entropy H(X)"
          description="Computed live from the 4 probabilities shown above."
          cppCode={CPP_CODE}
          jsCode={JS_CODE}
          controls={<div className="text-xs text-slate-600 font-mono">P = [{probs.map((p) => p.toFixed(2)).join(', ')}]</div>}
          outputs={[
            { label: 'H(X)', value: `${hVal.toFixed(3)} bits`, tone: 'good' },
            { label: 'Max possible', value: '2.000 bits' },
            { label: 'Efficiency', value: `${((hVal / 2) * 100).toFixed(1)}%` },
            { label: 'Redundancy', value: `${(2 - hVal).toFixed(3)} bits` },
          ]}
          verificationNote="Uniform distribution hits exactly log₂(4) = 2.000 bits."
        />
      }
      quiz={<LessonQuiz questions={QUIZ_QUESTIONS} bestScore={props.bestQuizScore} onComplete={(score) => props.onQuizComplete(props.conceptId, score)} />}
    />
  );
}
