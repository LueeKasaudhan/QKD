import { useState } from 'react';
import { ArrowLeft, ArrowRight, RotateCcw } from 'lucide-react';
import { cpxAbsSq, fmtCpx, innerProductCpx } from '../../../math/core';
import { LessonCodeLab } from '../LessonCodeLab';
import { LessonQuiz, QuizQuestion } from '../LessonQuiz';
import { MathLessonShell, SymbolTableRow } from '../MathLessonShell';
import { MathTex } from '../MathTex';
import { LessonComponentProps } from './XorParityLesson';

const SYMBOL_ROWS: SymbolTableRow[] = [
  { symbolTex: '\\langle u \\mid v \\rangle', sayIt: 'bra-ket (inner product)', meaning: 'Measures overlap between quantum states u and v: sum of uᵢ* · vᵢ.', example: '⟨0 | 1⟩ = 0' },
  { symbolTex: '\\langle u \\mid v \\rangle = 0', sayIt: 'orthogonal', meaning: 'Zero overlap — the two vectors meet at 90° (perfectly distinguishable).', example: '⟨+ | −⟩ = 0' },
  { symbolTex: '|\\langle u \\mid v \\rangle|^2', sayIt: 'overlap probability', meaning: 'Probability that measuring |v⟩ in basis containing |u⟩ returns |u⟩.', example: '|⟨+ | 0⟩|² = 0.5' },
];

const S2 = 1 / Math.SQRT2;
const WORKED_STEPS = [
  { label: 'Take |+⟩ = [1/√2, 1/√2]ᵀ and |0⟩ = [1, 0]ᵀ', expr: '\\langle + \\mid 0 \\rangle = \\left(\\frac{1}{\\sqrt{2}}\\right)^*\\!\\cdot 1 + \\left(\\frac{1}{\\sqrt{2}}\\right)^*\\!\\cdot 0', note: 'In physics notation, conjugate the LEFT vector ⟨u|.' },
  { label: 'Simplify the sum', expr: '\\langle + \\mid 0 \\rangle = \\frac{1}{\\sqrt{2}} \\approx 0.707', note: 'Non-zero overlap means |+⟩ and |0⟩ are NOT perpendicular!' },
  { label: 'Square the magnitude to get the BB84 wrong-basis probability', expr: '|\\langle + \\mid 0 \\rangle|^2 = \\left(\\frac{1}{\\sqrt{2}}\\right)^2 = \\frac{1}{2} = 50\\%', note: 'That single number proves why wrong-basis checks in BB84 are 50/50 coin flips!' },
];

const QUIZ_QUESTIONS: QuizQuestion[] = [
  {
    id: 'ip-1',
    prompt: 'What is the inner product ⟨+ | −⟩ where |+⟩ = [1/√2, 1/√2] and |−⟩ = [1/√2, −1/√2]?',
    options: [
      { label: '0 (orthogonal!)', isCorrect: true, explanation: 'Correct! (1/√2)(1/√2) + (1/√2)(−1/√2) = 0.5 − 0.5 = 0.' },
      { label: '1', explanation: 'If they had overlap 1, they would be the same state.' },
      { label: '0.5', explanation: 'Do not forget the minus sign on the second term!' },
    ],
  },
  {
    id: 'ip-2',
    prompt: 'In the Dirac inner product ⟨u | v⟩ = Σ uᵢ* · vᵢ, which vector gets conjugated?',
    options: [
      { label: 'The left vector (bra ⟨u|)', isCorrect: true, explanation: 'Correct! Standard quantum convention conjugates the bra on the left.' },
      { label: 'Neither vector', explanation: 'Without conjugation, ⟨u|u⟩ could be negative or complex!' },
    ],
  },
  {
    id: 'ip-3',
    prompt: 'What does |⟨0 | +⟩|² = 0.5 mean physically?',
    options: [
      { label: 'Measuring |+⟩ in the Z basis returns 0 with 50% probability', isCorrect: true, explanation: 'Correct! Overlap squared equals measurement outcome probability.' },
      { label: 'The state is half-deleted', explanation: 'Probabilities reflect measurement outcomes, not deletion.' },
    ],
  },
];

const CPP_CODE = `#include <complex>
std::complex<double> innerProd(std::complex<double> u0, std::complex<double> u1,
                               std::complex<double> v0, std::complex<double> v1) {
    return std::conj(u0) * v0 + std::conj(u1) * v1;
}`;

const JS_CODE = `function innerProd(u, v) {
  return {
    re: (u[0].re * v[0].re + u[0].im * v[0].im) + (u[1].re * v[1].re + u[1].im * v[1].im),
    im: (u[0].re * v[0].im - u[0].im * v[0].re) + (u[1].re * v[1].im - u[1].im * v[1].re),
  };
}`;

const STATES = {
  '|0⟩': [{ re: 1, im: 0 }, { re: 0, im: 0 }],
  '|1⟩': [{ re: 0, im: 0 }, { re: 1, im: 0 }],
  '|+⟩': [{ re: S2, im: 0 }, { re: S2, im: 0 }],
  '|−⟩': [{ re: S2, im: 0 }, { re: -S2, im: 0 }],
  '|+i⟩': [{ re: S2, im: 0 }, { re: 0, im: S2 }],
};

export function InnerProductLesson(props: LessonComponentProps) {
  const [leftKey, setLeftKey] = useState<keyof typeof STATES>('|+⟩');
  const [rightKey, setRightKey] = useState<keyof typeof STATES>('|0⟩');
  const ip = innerProductCpx(STATES[leftKey], STATES[rightKey]);
  const overlapProb = cpxAbsSq(ip);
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
          The inner product <MathTex tex="\langle u \mid v \rangle" /> measures how much two qubit states overlap. Its squared length <MathTex tex="|\langle u \mid v \rangle|^2" /> explains <strong>BB84’s 50/50 wrong-basis results</strong>!
        </p>
      }
      pictureFirst={
        <div className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
            <div className="space-y-1.5">
              <span className="font-semibold text-slate-700 block">Left bra ⟨u|</span>
              <div className="flex flex-wrap gap-1.5">
                {(Object.keys(STATES) as (keyof typeof STATES)[]).map((k) => (
                  <button key={k} type="button" onClick={() => setLeftKey(k)} className={`px-2.5 py-1 rounded-lg border font-mono cursor-pointer ${leftKey === k ? 'bg-indigo-700 border-indigo-700 text-white' : 'bg-white border-slate-200 text-slate-700'}`}>{k}</button>
                ))}
              </div>
            </div>
            <div className="space-y-1.5">
              <span className="font-semibold text-slate-700 block">Right ket |v⟩</span>
              <div className="flex flex-wrap gap-1.5">
                {(Object.keys(STATES) as (keyof typeof STATES)[]).map((k) => (
                  <button key={k} type="button" onClick={() => setRightKey(k)} className={`px-2.5 py-1 rounded-lg border font-mono cursor-pointer ${rightKey === k ? 'bg-sky-700 border-sky-700 text-white' : 'bg-white border-slate-200 text-slate-700'}`}>{k}</button>
                ))}
              </div>
            </div>
          </div>

          <div className="rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-xs font-mono flex flex-wrap justify-between gap-2">
            <span>⟨{leftKey.slice(1, -1)} | {rightKey.slice(1, -1)}⟩ = <strong>{fmtCpx(ip, 3)}</strong></span>
            <span className={overlapProb < 1e-6 ? 'text-slate-600 font-semibold' : overlapProb > 0.99 ? 'text-emerald-800 font-semibold' : 'text-amber-800 font-semibold'}>
              |overlap|² = {(overlapProb * 100).toFixed(1)}% {overlapProb < 1e-6 ? '(orthogonal!)' : overlapProb > 0.99 ? '(identical!)' : '(50/50 split)'}
            </span>
          </div>
        </div>
      }
      displayFormulasTex={[
        '\\langle u \\mid v \\rangle = \\sum_{i} u_i^* \\, v_i, \\qquad P(\\text{measure } u \\text{ on } v) = |\\langle u \\mid v \\rangle|^2',
      ]}
      symbolRows={SYMBOL_ROWS}
      workedExample={
        <div className="space-y-4">
          <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 space-y-2.5">
            <div className="text-xs font-semibold text-indigo-800">Step {workStep + 1} of {WORKED_STEPS.length}: {WORKED_STEPS[workStep].label}</div>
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
        <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-4 space-y-2 text-xs">
          <div className="flex justify-between font-mono"><span>Overlap probability</span><strong>{(overlapProb * 100).toFixed(1)}%</strong></div>
          <div className="h-5 rounded bg-slate-200 overflow-hidden"><div className="h-full bg-indigo-700 transition-all" style={{ width: `${(overlapProb * 100).toFixed(1)}%` }} /></div>
          <p className="text-slate-600"><strong>Notice:</strong> Pick any state from Z ({'|0⟩, |1⟩'}) and any state from X ({'|+⟩, |−⟩'}) — overlap is always <strong>50%</strong>!</p>
        </div>
      }
      codeLab={
        <LessonCodeLab
          title="Complex inner product ⟨u | v⟩"
          description="Use the state buttons in Section 2 to test every pair — C++ and JS match identically."
          cppCode={CPP_CODE}
          jsCode={JS_CODE}
          controls={<div className="text-xs text-slate-600">Active pair: <strong className="font-mono">⟨{leftKey.slice(1, -1)} | {rightKey.slice(1, -1)}⟩</strong> (switch states in Section 2).</div>}
          outputs={[
            { label: '⟨u | v⟩', value: fmtCpx(ip, 3) },
            { label: '|⟨u | v⟩|²', value: `${(overlapProb * 100).toFixed(1)}%`, tone: 'good' },
            { label: 'Orthogonal?', value: overlapProb < 1e-6 ? 'Yes' : 'No' },
            { label: 'Identical?', value: overlapProb > 0.99 ? 'Yes' : 'No' },
          ]}
          verificationNote="Try ⟨+ | −⟩ = 0 (orthogonal) and ⟨+ | 0⟩ = 0.707 → 50%."
        />
      }
      quiz={<LessonQuiz questions={QUIZ_QUESTIONS} bestScore={props.bestQuizScore} onComplete={(score) => props.onQuizComplete(props.conceptId, score)} />}
    />
  );
}
