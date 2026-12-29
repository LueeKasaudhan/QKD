import { useState } from 'react';
import { ArrowLeft, ArrowRight, RotateCcw } from 'lucide-react';
import { cpxAbsSq, cpxFromPolar, fmtCpx } from '../../../math/core';
import { LessonCodeLab } from '../LessonCodeLab';
import { LessonQuiz, QuizQuestion } from '../LessonQuiz';
import { MathLessonShell, SymbolTableRow } from '../MathLessonShell';
import { MathTex } from '../MathTex';
import { LessonComponentProps } from './XorParityLesson';

const SYMBOL_ROWS: SymbolTableRow[] = [
  { symbolTex: 'i', sayIt: 'imaginary unit i', meaning: 'Defined by i² = −1; turns a 1D number line into a 2D plane.', example: 'i² = −1' },
  { symbolTex: 'z^*', sayIt: 'z star (conjugate)', meaning: 'Flips the sign of the imaginary part: (a + bi)* = a − bi.', example: '(3 + 4i)* = 3 − 4i' },
  { symbolTex: '|z|^2', sayIt: 'modulus squared', meaning: 'z* · z = a² + b² — always a non-negative real number (Born rule probability!).', example: '|3 + 4i|² = 25' },
  { symbolTex: 'e^{i\\theta}', sayIt: 'e to the i theta', meaning: 'Euler’s circle: cos(θ) + i·sin(θ), length 1 at angle θ radians.', example: 'e^{iπ/2} = i' },
];

const WORKED_STEPS = [
  { label: 'Take complex amplitude z = (1 + i) / 2', expr: 'z = 0.5 + 0.5i', note: 'Common amplitude inside S and T gate outputs.' },
  { label: 'Find its complex conjugate z*', expr: 'z^* = 0.5 - 0.5i', note: 'Only the imaginary part flips sign.' },
  { label: 'Multiply z* · z to get probability |z|²', expr: '|z|^2 = 0.5^2 + 0.5^2 = 0.25 + 0.25 = 0.50 = 50\\%', note: 'Notice the cross-terms cancel, leaving a pure real probability!' },
];

const QUIZ_QUESTIONS: QuizQuestion[] = [
  {
    id: 'cx-1',
    prompt: 'What is e^(iπ) by Euler’s formula cos(θ) + i·sin(θ)?',
    options: [
      { label: '1', explanation: 'cos(π) = −1, not +1.' },
      { label: '−1', isCorrect: true, explanation: 'Correct! cos(π) = −1 and sin(π) = 0 — the Pauli-Z phase flip!' },
      { label: 'i', explanation: 'i is e^(iπ/2) (the S gate phase).' },
    ],
  },
  {
    id: 'cx-2',
    prompt: 'What is the modulus squared |0.6 − 0.8i|²?',
    options: [
      { label: '1.0', isCorrect: true, explanation: 'Correct! 0.6² + (−0.8)² = 0.36 + 0.64 = 1.0 (always ≥ 0!).' },
      { label: '−0.28', explanation: 'Do not square the i! Use a² + b², not a² + (bi)².' },
    ],
  },
  {
    id: 'cx-3',
    prompt: 'Which gate multiplies |1⟩ by e^(iπ/2) = i?',
    options: [
      { label: 'S gate (phase gate)', isCorrect: true, explanation: 'Correct! S rotates phase by 90° (π/2); T rotates by 45° (π/4); Z rotates by 180° (π).' },
      { label: 'X gate', explanation: 'X swaps |0⟩ and |1⟩ without adding an imaginary factor.' },
    ],
  },
];

const CPP_CODE = `#include <cmath>
double absSquared(double re, double im) {
    return re * re + im * im;
}`;

const JS_CODE = `function absSquared(re, im) {
  return re * re + im * im;
}`;

export function ComplexNumbersLesson(props: LessonComponentProps) {
  const [angleDeg, setAngleDeg] = useState(90);
  const rad = (angleDeg * Math.PI) / 180;
  const pt = cpxFromPolar(1, rad);
  const [workStep, setWorkStep] = useState(0);
  const [labRe, setLabRe] = useState(0.5);
  const [labIm, setLabIm] = useState(0.5);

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
          Quantum amplitudes in <strong>Y, S, T, and rotation gates</strong> are complex numbers. Phase <MathTex tex="e^{i\theta}" /> rotates qubits around the equator of the Bloch sphere without changing Z-basis probabilities.
        </p>
      }
      pictureFirst={
        <div className="space-y-4">
          <label className="space-y-1 block">
            <div className="flex justify-between text-xs font-medium text-slate-700">
              <span>Phase angle <MathTex tex="\theta" /> (degrees)</span>
              <span className="font-mono font-semibold text-indigo-800">{angleDeg}° → e^(iθ) = {fmtCpx(pt)}</span>
            </div>
            <input type="range" min={0} max={360} step={15} value={angleDeg} onChange={(e) => setAngleDeg(Number(e.target.value))} className="w-full accent-indigo-700 cursor-pointer" />
          </label>
          <div className="flex flex-wrap justify-center gap-2 text-xs">
            {[{ l: '1 (0°)', d: 0 }, { l: 'T: e^{iπ/4} (45°)', d: 45 }, { l: 'S: i (90°)', d: 90 }, { l: 'Z: −1 (180°)', d: 180 }, { l: '−i (270°)', d: 270 }].map((b) => (
              <button key={b.d} type="button" onClick={() => setAngleDeg(b.d)} className="px-2.5 py-1 rounded-lg border border-slate-200 bg-white font-mono hover:bg-indigo-50 cursor-pointer">{b.l}</button>
            ))}
          </div>
          <div className="flex justify-center">
            <svg viewBox="0 0 210 210" className="w-48 h-48" role="img" aria-label="Euler unit circle in the complex plane">
              <line x1="105" y1="12" x2="105" y2="198" stroke="#cbd5e1" strokeWidth="1.2" />
              <line x1="12" y1="105" x2="198" y2="105" stroke="#cbd5e1" strokeWidth="1.2" />
              <circle cx="105" cy="105" r="72" fill="none" stroke="#94a3b8" strokeDasharray="4 4" strokeWidth="1.5" />
              <line x1="105" y1="105" x2={105 + pt.re * 72} y2={105 - pt.im * 72} stroke="#4338ca" strokeWidth="3.5" strokeLinecap="round" />
              <circle cx={105 + pt.re * 72} cy={105 - pt.im * 72} r="6" fill="#4338ca" />
              <text x="192" y="100" textAnchor="end" className="fill-slate-500 text-xs font-mono">Re</text>
              <text x="112" y="22" className="fill-slate-500 text-xs font-mono">Im</text>
            </svg>
          </div>
        </div>
      }
      displayFormulasTex={[
        'z = a + bi, \\qquad z^* = a - bi, \\qquad |z|^2 = z^* z = a^2 + b^2',
        'e^{i\\theta} = \\cos\\theta + i\\sin\\theta \\qquad (|e^{i\\theta}|^2 = \\cos^2\\theta + \\sin^2\\theta = 1)',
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
        <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-4 text-xs font-mono space-y-1.5">
          <div>cos({angleDeg}°) = <strong>{pt.re.toFixed(3)}</strong> &nbsp;|&nbsp; sin({angleDeg}°) = <strong>{pt.im.toFixed(3)}</strong></div>
          <div>|e^(iθ)|² = ({pt.re.toFixed(3)})² + ({pt.im.toFixed(3)})² = <strong className="text-emerald-800">{cpxAbsSq(pt).toFixed(3)}</strong></div>
          <p className="text-slate-600 font-sans pt-1"><strong>Notice:</strong> Rotating the phase angle <MathTex tex="\theta" /> changes <code className="font-mono">Re</code> and <code className="font-mono">Im</code>, yet total probability <MathTex tex="|e^{i\theta}|^2" /> stays locked at <strong>1.000</strong>!</p>
        </div>
      }
      codeLab={
        <LessonCodeLab
          title="Complex modulus squared |z|²"
          description="Edit real and imaginary parts to compute the Born-rule probability weight."
          cppCode={CPP_CODE}
          jsCode={JS_CODE}
          controls={
            <div className="flex flex-wrap gap-4">
              <label className="space-y-1"><span className="text-xs font-medium text-slate-700 block">Real (a)</span><input type="number" step={0.1} value={labRe} onChange={(e) => setLabRe(Number(e.target.value) || 0)} className="w-24 px-3 py-2 rounded-lg border border-slate-300 bg-white font-mono text-sm" /></label>
              <label className="space-y-1"><span className="text-xs font-medium text-slate-700 block">Imag (b)</span><input type="number" step={0.1} value={labIm} onChange={(e) => setLabIm(Number(e.target.value) || 0)} className="w-24 px-3 py-2 rounded-lg border border-slate-300 bg-white font-mono text-sm" /></label>
            </div>
          }
          outputs={[
            { label: 'z', value: fmtCpx({ re: labRe, im: labIm }) },
            { label: 'Conjugate z*', value: fmtCpx({ re: labRe, im: -labIm }) },
            { label: '|z|²', value: cpxAbsSq({ re: labRe, im: labIm }).toFixed(3), tone: 'good' },
            { label: '|z|', value: Math.sqrt(cpxAbsSq({ re: labRe, im: labIm })).toFixed(3) },
          ]}
          verificationNote="Try a = 0.5, b = 0.5 → |z|² = 0.500 (50% probability)."
        />
      }
      quiz={<LessonQuiz questions={QUIZ_QUESTIONS} bestScore={props.bestQuizScore} onComplete={(score) => props.onQuizComplete(props.conceptId, score)} />}
    />
  );
}
