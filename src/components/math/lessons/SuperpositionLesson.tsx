import { useState } from 'react';
import { ArrowLeft, ArrowRight, RotateCcw } from 'lucide-react';
import { blochFromAngles, cpxAbsSq, fmtCpx } from '../../../math/core';
import { LessonCodeLab } from '../LessonCodeLab';
import { LessonQuiz, QuizQuestion } from '../LessonQuiz';
import { MathLessonShell, SymbolTableRow } from '../MathLessonShell';
import { MathTex } from '../MathTex';
import { LessonComponentProps } from './XorParityLesson';

const SYMBOL_ROWS: SymbolTableRow[] = [
  { symbolTex: '\\alpha|0\\rangle + \\beta|1\\rangle', sayIt: 'superposition state', meaning: 'A coherent complex blend of |0⟩ and |1⟩ before measurement.', example: '(|0⟩+|1⟩)/√2' },
  { symbolTex: '\\phi', sayIt: 'relative phase phi', meaning: 'Angle between the |0⟩ and |1⟩ amplitudes (drives interference!).', example: 'φ=0 (|+⟩), φ=π (|−⟩)' },
];

const WORKED_STEPS = [
  { label: 'Apply H to |0⟩ → creates superposition |+⟩', expr: 'H|0\\rangle = \\frac{|0\\rangle + |1\\rangle}{\\sqrt{2}}', note: 'Amplitudes are +0.707 and +0.707.' },
  { label: 'Apply a SECOND H gate (interference!)', expr: 'H|+\\rangle = \\frac{1}{2}\\bigl((|0\\rangle+|1\\rangle) + (|0\\rangle-|1\\rangle)\\bigr) = |0\\rangle', note: 'The |1⟩ paths CANCEL (+0.5 − 0.5 = 0), while |0⟩ paths REINFORCE (+0.5 + 0.5 = 1)!' },
];

const QUIZ_QUESTIONS: QuizQuestion[] = [
  {
    id: 'sup-1',
    prompt: 'What happens when you apply Hadamard TWICE to |0⟩ (H·H|0⟩)?',
    options: [
      { label: 'You get |0⟩ back with 100% certainty!', isCorrect: true, explanation: 'Correct! Interference cancels |1⟩ and restores |0⟩ — proving superposition is NOT a simple classical coin flip.' },
      { label: 'Still 50/50 random', explanation: 'If it were just a classical coin flip, applying it twice would stay 50/50. Quantum amplitudes cancel!' },
    ],
  },
  {
    id: 'sup-2',
    prompt: 'What is the probability of measuring 1 for |ψ⟩ = 0.6|0⟩ + 0.8i|1⟩?',
    options: [
      { label: '64%', isCorrect: true, explanation: 'Correct! |0.8i|² = 0.64 = 64%.' },
      { label: '80%', explanation: 'Remember to SQUARE the magnitude!' },
    ],
  },
  {
    id: 'sup-3',
    prompt: 'Does changing the relative phase φ between |0⟩ and |1⟩ change Z-basis probabilities?',
    options: [
      { label: 'No — |e^(iφ)β|² = |β|²', isCorrect: true, explanation: 'Correct! Phase only shows up when you apply another gate like H (interference) or measure in X/Y.' },
      { label: 'Yes — it flips |0⟩ into |1⟩', explanation: 'Only changing θ (like an X gate) swaps Z-basis probabilities.' },
    ],
  },
];

const CPP_CODE = `// Relative phase phi flips H(|0> + e^{i*phi}|1>)/sqrt(2) smoothly from |0> to |1>
double p0AfterH(double phiRad) {
    return 0.5 * (1.0 + std::cos(phiRad)); // cos^2(phi/2)
}`;

const JS_CODE = `function p0AfterH(phiRad) {
  return 0.5 * (1 + Math.cos(phiRad));
}`;

export function SuperpositionLesson(props: LessonComponentProps) {
  const [phiDeg, setPhiDeg] = useState(0);
  const phiRad = (phiDeg * Math.PI) / 180;
  const st = blochFromAngles(Math.PI / 2, phiRad);
  const p0Interf = 0.5 * (1 + Math.cos(phiRad));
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
          Superposition is why a single qubit can behave like both 0 and 1 at once <em>and interfere with itself</em> — powering <strong>H·H = I</strong> in <strong>Quantum Circuits</strong> and Eve’s disturbance in <strong>BB84</strong>.
        </p>
      }
      pictureFirst={
        <div className="space-y-4">
          <label className="space-y-1 block">
            <div className="flex justify-between text-xs font-medium text-slate-700">
              <span>Relative phase <MathTex tex="\phi" /> in <MathTex tex="(|0\rangle + e^{i\phi}|1\rangle)/\sqrt{2}" /></span>
              <span className="font-mono font-semibold text-violet-800">{phiDeg}°</span>
            </div>
            <input type="range" min={0} max={360} step={15} value={phiDeg} onChange={(e) => setPhiDeg(Number(e.target.value))} className="w-full accent-violet-700 cursor-pointer" />
          </label>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
            <div className="rounded-xl border border-slate-200 bg-slate-50 p-3.5 space-y-1.5">
              <div className="font-semibold text-slate-800">Measure directly in Z basis</div>
              <div className="font-mono">P(0) = {(st.p0 * 100).toFixed(0)}% · P(1) = {(st.p1 * 100).toFixed(0)}%</div>
              <div className="text-slate-500">Phase is invisible here!</div>
            </div>
            <div className="rounded-xl border border-violet-200 bg-violet-50 p-3.5 space-y-1.5">
              <div className="font-semibold text-violet-900">Apply H first, then measure Z</div>
              <div className="font-mono">P(0) = {(p0Interf * 100).toFixed(1)}% · P(1) = {((1 - p0Interf) * 100).toFixed(1)}%</div>
              <div className="text-violet-700">Phase controls interference!</div>
            </div>
          </div>
        </div>
      }
      displayFormulasTex={[
        '|\\psi\\rangle = \\frac{|0\\rangle + e^{i\\phi}|1\\rangle}{\\sqrt{2}} \\xrightarrow{\\;H\\;} P(0) = \\cos^2(\\phi/2) = \\frac{1 + \\cos\\phi}{2}',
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
        <div className="rounded-xl border border-slate-200 bg-slate-50/60 p-4 overflow-x-auto">
          <svg viewBox="0 0 560 175" className="w-full min-w-[340px] h-auto" role="img" aria-label="Interference cosine curve of P(0) after Hadamard versus phase phi">
            <line x1="48" y1="142" x2="532" y2="142" stroke="#cbd5e1" strokeWidth="1.5" />
            <polyline fill="none" stroke="#6d28d9" strokeWidth="2.5" points={Array.from({ length: 49 }, (_, i) => {
              const deg = (i / 48) * 360;
              const p0 = 0.5 * (1 + Math.cos((deg * Math.PI) / 180));
              return `${48 + (deg / 360) * 484},${142 - p0 * 116}`;
            }).join(' ')} />
            <circle cx={48 + (phiDeg / 360) * 484} cy={142 - p0Interf * 116} r="6" fill="#047857" stroke="#fff" strokeWidth="2" />
            <text x="48" y="164" className="fill-slate-500 text-xs font-mono">0° (|+⟩)</text>
            <text x="290" y="164" textAnchor="middle" className="fill-slate-500 text-xs font-mono">180° (|−⟩)</text>
            <text x="532" y="164" textAnchor="end" className="fill-slate-500 text-xs font-mono">360°</text>
          </svg>
          <p className="text-xs text-slate-600 pt-1"><strong>Notice:</strong> At 0° (|+⟩) H gives <strong>100% |0⟩</strong>; at 180° (|−⟩) H flips completely to <strong>100% |1⟩</strong>!</p>
        </div>
      }
      codeLab={
        <LessonCodeLab
          title="Phase-to-interference curve"
          description="Live output for the relative phase slider φ above."
          cppCode={CPP_CODE}
          jsCode={JS_CODE}
          controls={<div className="text-xs text-slate-600">Phase φ = <strong>{phiDeg}°</strong> · β = <span className="font-mono">{fmtCpx(st.beta, 3)}</span></div>}
          outputs={[
            { label: '|β|² (no H)', value: `${(cpxAbsSq(st.beta) * 100).toFixed(0)}%` },
            { label: 'P(0) after H', value: `${(p0Interf * 100).toFixed(1)}%`, tone: 'good' },
            { label: 'P(1) after H', value: `${((1 - p0Interf) * 100).toFixed(1)}%` },
            { label: 'φ in rad', value: phiRad.toFixed(3) },
          ]}
          verificationNote="Try φ = 0° (100% |0⟩), 90° (50/50), and 180° (0% |0⟩)."
        />
      }
      quiz={<LessonQuiz questions={QUIZ_QUESTIONS} bestScore={props.bestQuizScore} onComplete={(score) => props.onQuizComplete(props.conceptId, score)} />}
    />
  );
}
