import { useState } from 'react';
import { ArrowLeft, ArrowRight, RotateCcw } from 'lucide-react';
import { collisionEntropyH2, shannonEntropy } from '../../../math/core';
import { LessonCodeLab } from '../LessonCodeLab';
import { LessonQuiz, QuizQuestion } from '../LessonQuiz';
import { MathLessonShell, SymbolTableRow } from '../MathLessonShell';
import { MathTex } from '../MathTex';
import { LessonComponentProps } from './XorParityLesson';

const SYMBOL_ROWS: SymbolTableRow[] = [
  { symbolTex: 'H_2(X)', sayIt: 'Rényi / collision entropy', meaning: '−log₂(Σ pᵢ²). Measures how unlikely two independent draws are to collide.', example: 'uniform 4 → 2.0' },
  { symbolTex: '\\sum p_i^2', sayIt: 'collision probability', meaning: 'Chance that two random draws from X produce the exact same key.', example: 'spiky → huge Σpᵢ²' },
  { symbolTex: 'H_2 \\le H', sayIt: 'always more conservative', meaning: 'Rényi H₂ never exceeds Shannon H — equality holds only for uniform distributions.', example: 'Case 2 trap!' },
];

const WORKED_STEPS = [
  { label: 'Build a spiky “lucky guess” distribution (Ch. 6.3.1, p. 90)', expr: 'P = [0.50,\\; 0.125,\\; 0.125,\\; 0.125,\\; 0.125]', note: 'Half the time Eve gets the exact key; otherwise she picks uniformly among 4 decoys.' },
  { label: 'Compute Shannon H(X)', expr: 'H(X) = 0.5(1) + 4 \\cdot 0.125(3) = 0.5 + 1.5 = 2.00 \\text{ bits}', note: 'Shannon H looks pretty high (2.00 bits)!' },
  { label: 'Compute Rényi collision entropy H₂(X)', expr: '\\sum p_i^2 = 0.5^2 + 4(0.125^2) = 0.25 + 0.0625 = 0.3125 \\implies H_2 = -\\log_2(0.3125) \\approx 1.68 \\text{ bits}', note: 'H₂ catches the spike immediately (1.68 < 2.00) and forces a shorter, safer final key!' },
];

const QUIZ_QUESTIONS: QuizQuestion[] = [
  {
    id: 'h2-1',
    prompt: 'What does Σ pᵢ² represent physically?',
    options: [
      { label: 'The collision probability that two independent samples match', isCorrect: true, explanation: 'Correct! That is why H₂ is called “collision entropy”.' },
      { label: 'The average number of errors', explanation: 'Errors are counted by QBER, not Σ pᵢ².' },
    ],
  },
  {
    id: 'h2-2',
    prompt: 'Which inequality ALWAYS holds between Rényi H₂(X) and Shannon H(X)?',
    options: [
      { label: 'H₂(X) ≤ H(X)', isCorrect: true, explanation: 'Correct! H₂ is always at most H, punishing spiky non-uniform distributions.' },
      { label: 'H₂(X) ≥ H(X)', explanation: 'That is reversed — H₂ is the stricter, smaller bound.' },
    ],
  },
  {
    id: 'h2-3',
    prompt: 'When does H₂(X) equal H(X)?',
    options: [
      { label: 'When X is uniform over its support', isCorrect: true, explanation: 'Correct! For k equal outcomes, both equal log₂(k).' },
      { label: 'Only when X has 100% spike', explanation: 'At a 100% spike both equal 0, too — and for any uniform distribution!' },
    ],
  },
];

const CPP_CODE = `#include <cmath>
double renyiH2(const std::vector<double>& probs) {
    double sumSq = 0.0;
    for (double p : probs) sumSq += p * p;
    return (sumSq > 0.0) ? -std::log2(sumSq) : 0.0;
}`;

const JS_CODE = `function renyiH2(probs) {
  let sumSq = 0;
  for (const p of probs) sumSq += p * p;
  return sumSq > 0 ? -Math.log2(sumSq) : 0;
}`;

export function CollisionEntropyLesson(props: LessonComponentProps) {
  const [spike, setSpike] = useState(0.5);
  const rest = (1 - spike) / 4;
  const probs = [spike, rest, rest, rest, rest];
  const h1 = shannonEntropy(probs);
  const h2 = collisionEntropyH2(probs);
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
          <strong>Theorem 1</strong> in <strong>Privacy Amplification</strong> (and BB84 Phase 7) requires a lower bound on Rényi collision entropy <MathTex tex="H_2(X \mid Z' = z')" /> — never just Shannon entropy!
        </p>
      }
      pictureFirst={
        <div className="space-y-4">
          <label className="space-y-1 block">
            <div className="flex justify-between text-xs font-medium text-slate-700">
              <span>Eve’s “lucky guess” spike probability</span>
              <span className="font-mono font-semibold text-emerald-800">{(spike * 100).toFixed(0)}%</span>
            </div>
            <input type="range" min={0.2} max={0.95} step={0.05} value={spike} onChange={(e) => setSpike(Number(e.target.value))} className="w-full accent-emerald-700 cursor-pointer" />
          </label>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
            <div className="rounded-xl border border-slate-200 bg-slate-50 p-3.5">
              <div className="text-slate-600">Shannon H(X) (optimistic)</div>
              <div className="font-mono text-2xl font-bold text-slate-900 mt-1">{h1.toFixed(3)} bits</div>
            </div>
            <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-3.5">
              <div className="text-emerald-800 font-semibold">Rényi H₂(X) (safe for Thm 1)</div>
              <div className="font-mono text-2xl font-bold text-emerald-900 mt-1">{h2.toFixed(3)} bits</div>
            </div>
          </div>
          <div className="text-xs text-amber-900 font-medium">
            Gap H − H₂ = <strong>{(h1 - h2).toFixed(3)} bits</strong> — bigger spike creates a wider penalty!
          </div>
        </div>
      }
      displayFormulasTex={[
        'H_2(X) = -\\log_2\\!\\left(\\sum_i p_i^2\\right) \\le H(X)',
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
        <p className="text-xs text-slate-600">Slide the spike from <strong>20% (uniform)</strong> to <strong>95%</strong>: both drop, yet <MathTex tex="H_2" /> plunges steeply as soon as one guess becomes likely — exactly matching Chapter 6’s Case 2 warning!</p>
      }
      codeLab={
        <LessonCodeLab
          title="Collision entropy H₂(X)"
          description="Live comparison against Shannon entropy H(X)."
          cppCode={CPP_CODE}
          jsCode={JS_CODE}
          controls={<div className="text-xs font-mono text-slate-600">Spike = {(spike * 100).toFixed(0)}%, 4 decoys = {(rest * 100).toFixed(1)}% each</div>}
          outputs={[
            { label: 'Collision Σ pᵢ²', value: probs.reduce((a, p) => a + p * p, 0).toFixed(4) },
            { label: 'Rényi H₂', value: `${h2.toFixed(3)} bits`, tone: 'good' },
            { label: 'Shannon H', value: `${h1.toFixed(3)} bits` },
            { label: 'Safety gap', value: `${(h1 - h2).toFixed(3)} bits`, tone: 'warn' },
          ]}
          verificationNote="At spike = 0.20 (uniform 5 outcomes), H₂ = H = log₂(5) = 2.322 bits."
        />
      }
      quiz={<LessonQuiz questions={QUIZ_QUESTIONS} bestScore={props.bestQuizScore} onComplete={(score) => props.onQuizComplete(props.conceptId, score)} />}
    />
  );
}
