import { useState } from 'react';
import { ArrowLeft, ArrowRight, RotateCcw } from 'lucide-react';
import { hadamardOnZeroProbabilities } from '../../../math/core';
import { LessonCodeLab } from '../LessonCodeLab';
import { LessonQuiz, QuizQuestion } from '../LessonQuiz';
import { MathLessonShell, SymbolTableRow } from '../MathLessonShell';
import { MathTex } from '../MathTex';
import { LessonComponentProps } from './XorParityLesson';

const SYMBOL_ROWS: SymbolTableRow[] = [
  { symbolTex: 'P(i) = |\\alpha_i|^2', sayIt: 'Born rule', meaning: 'Probability of seeing basis outcome i equals its amplitude squared.', example: '|1/√2|² = 0.5' },
  { symbolTex: '\\sum_i |\\alpha_i|^2 = 1', sayIt: 'normalization', meaning: 'All outcome probabilities always add up to exactly 100%.', example: '0.5 + 0.5 = 1' },
];

const WORKED_STEPS = [
  { label: 'Run H on |0⟩ inside our Quantum Circuits engine', expr: 'H|0\\rangle = \\frac{1}{\\sqrt{2}}|0\\rangle + \\frac{1}{\\sqrt{2}}|1\\rangle', note: 'Amplitudes are α₀ = 0.7071 and α₁ = 0.7071.' },
  { label: 'Apply the Born rule to each amplitude', expr: 'P(0) = |\\alpha_0|^2 = \\left(\\frac{1}{\\sqrt{2}}\\right)^2 = 0.50, \\qquad P(1) = |\\alpha_1|^2 = 0.50', note: 'Exact 50/50 probabilities — verified directly in our unit tests!' },
  { label: 'Collapse on measurement', expr: '\\text{Outcome } 0 \\implies |\\psi\\rangle \\text{ becomes } |0\\rangle', note: 'Once measured, the old superposition is gone forever — which is why Eve cannot copy photons silently!' },
];

const QUIZ_QUESTIONS: QuizQuestion[] = [
  {
    id: 'br-1',
    prompt: 'According to the Born rule, what is P(0) and P(1) after applying H to |0⟩?',
    options: [
      { label: '50% and 50%', isCorrect: true, explanation: 'Correct! (1/√2)² = 1/2 = 50% for both 0 and 1.' },
      { label: '70.7% and 70.7%', explanation: '0.707 is the amplitude; you must SQUARE it to get probabilities (0.707² = 0.5).' },
    ],
  },
  {
    id: 'br-2',
    prompt: 'If a qubit collapses to |1⟩ after measurement and you measure it in the same basis again, what do you get?',
    options: [
      { label: 'Always |1⟩ (100%)', isCorrect: true, explanation: 'Correct! Measurement leaves the qubit in the observed basis state.' },
      { label: '50/50 again', explanation: 'It only becomes 50/50 if you switch bases or apply H.' },
    ],
  },
  {
    id: 'br-3',
    prompt: 'For state (√3/2)|0⟩ + (1/2)|1⟩, what is P(0)?',
    options: [
      { label: '75%', isCorrect: true, explanation: 'Correct! (√3/2)² = 3/4 = 0.75 = 75%.' },
      { label: '25%', explanation: '25% is P(1) = (1/2)².' },
    ],
  },
];

const CPP_CODE = `double bornProb(double re, double im) {
    return re * re + im * im; // |alpha|^2
}`;

const JS_CODE = `function bornProb(re, im) {
  return re * re + im * im;
}`;

export function BornRuleLesson(props: LessonComponentProps) {
  const realH = hadamardOnZeroProbabilities();
  const [counts, setCounts] = useState({ zero: 0, one: 0 });
  const [workStep, setWorkStep] = useState(0);
  const total = counts.zero + counts.one;

  const measureOnce = () => {
    const bit = Math.random() < realH.p0 ? 0 : 1;
    setCounts((prev) => ({ zero: prev.zero + (bit === 0 ? 1 : 0), one: prev.one + (bit === 1 ? 1 : 0) }));
  };

  const measureBatch = () => {
    let z = 0;
    for (let i = 0; i < 50; i++) if (Math.random() < realH.p0) z++;
    setCounts((prev) => ({ zero: prev.zero + z, one: prev.one + (50 - z) }));
  };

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
          The Born rule converts complex amplitudes into real probabilities — running every measurement bar in <strong>Quantum Circuits</strong> and every wrong-basis collapse in <strong>BB84</strong>.
        </p>
      }
      pictureFirst={
        <div className="space-y-4">
          <p className="text-xs text-slate-600">
            Repeatedly measure <MathTex tex="H|0\rangle" /> (live output from our circuit engine: <strong>P(0) = {(realH.p0 * 100).toFixed(1)}%</strong>, <strong>P(1) = {(realH.p1 * 100).toFixed(1)}%</strong>):
          </p>
          <div className="flex flex-wrap gap-2">
            <button type="button" onClick={measureOnce} className="px-3.5 py-2 text-xs font-semibold rounded-lg bg-violet-700 text-white hover:bg-violet-800 cursor-pointer">Measure 1× (collapse)</button>
            <button type="button" onClick={measureBatch} className="px-3.5 py-2 text-xs font-semibold rounded-lg bg-slate-900 text-white hover:bg-slate-800 cursor-pointer">Measure 50×</button>
            <button type="button" onClick={() => setCounts({ zero: 0, one: 0 })} className="px-3.5 py-2 text-xs font-medium rounded-lg border border-slate-200 bg-white text-slate-700 cursor-pointer">Reset</button>
          </div>
          <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 space-y-2 text-xs font-mono">
            <div className="flex justify-between">
              <span>|0⟩ count: <strong>{counts.zero}</strong> ({total > 0 ? ((counts.zero / total) * 100).toFixed(1) : '0.0'}%)</span>
              <span>|1⟩ count: <strong>{counts.one}</strong> ({total > 0 ? ((counts.one / total) * 100).toFixed(1) : '0.0'}%)</span>
            </div>
            <div className="h-5 rounded bg-slate-200 overflow-hidden flex">
              <div className="bg-sky-700 h-full transition-all" style={{ width: `${total > 0 ? (counts.zero / total) * 100 : 50}%` }} />
              <div className="bg-violet-700 h-full transition-all" style={{ width: `${total > 0 ? (counts.one / total) * 100 : 50}%` }} />
            </div>
          </div>
        </div>
      }
      displayFormulasTex={[
        'P(i) = |\\alpha_i|^2 = \\alpha_i^* \\alpha_i, \\qquad \\sum_{i} |\\alpha_i|^2 = 1',
      ]}
      symbolRows={SYMBOL_ROWS}
      workedExample={
        <div className="space-y-4">
          <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 space-y-2.5">
            <div className="text-xs font-semibold text-violet-800">Step {workStep + 1} of {WORKED_STEPS.length}: {WORKED_STEPS[workStep].label}</div>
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
        <p className="text-xs text-slate-600">Click <strong>Measure 50×</strong> a few times in Section 2 and watch the empirical bar converge right toward the theoretical 50.0% / 50.0% line (Law of Large Numbers).</p>
      }
      codeLab={
        <LessonCodeLab
          title="Born rule on H|0⟩"
          description="Live values read directly from runQuantumCircuit(1, [H]) in src/algorithms/quantum.ts."
          cppCode={CPP_CODE}
          jsCode={JS_CODE}
          controls={<div className="text-xs text-slate-600">Circuit: <strong className="font-mono">|0⟩ —[H]—</strong></div>}
          outputs={[
            { label: 'P(0)', value: `${(realH.p0 * 100).toFixed(2)}%`, tone: 'good' },
            { label: 'P(1)', value: `${(realH.p1 * 100).toFixed(2)}%`, tone: 'good' },
            { label: 'Sum P', value: (realH.p0 + realH.p1).toFixed(4) },
            { label: 'Total shots', value: String(total) },
          ]}
          verificationNote="Matches our unit test: H applied to |0⟩ gives equal 0/1 probabilities."
        />
      }
      quiz={<LessonQuiz questions={QUIZ_QUESTIONS} bestScore={props.bestQuizScore} onComplete={(score) => props.onQuizComplete(props.conceptId, score)} />}
    />
  );
}
