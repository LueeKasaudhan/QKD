import { useState } from 'react';
import { ArrowLeft, ArrowRight, RotateCcw } from 'lucide-react';
import { cpxAbsSq, fmtCpx, innerProductCpx } from '../../../math/core';
import { LessonCodeLab } from '../LessonCodeLab';
import { LessonQuiz, QuizQuestion } from '../LessonQuiz';
import { MathLessonShell, SymbolTableRow } from '../MathLessonShell';
import { MathTex } from '../MathTex';
import { LessonComponentProps } from './XorParityLesson';

const SYMBOL_ROWS: SymbolTableRow[] = [
  { symbolTex: '\\{e_1, e_2\\}', sayIt: 'basis set', meaning: 'Pair of vectors that can build every vector in the space.', example: '{|0⟩, |1⟩}' },
  { symbolTex: '\\delta_{ij}', sayIt: 'Kronecker delta', meaning: 'Equals 1 if i = j (unit length) and 0 if i ≠ j (perpendicular).', example: 'δ₁₁=1, δ₁₂=0' },
  { symbolTex: 'MUB', sayIt: 'mutually unbiased bases', meaning: 'Two bases where every cross-overlap squared equals 1/d (= 50% for qubits).', example: 'Z and X bases' },
];

const S2 = 1 / Math.SQRT2;
const WORKED_STEPS = [
  { label: 'Check unit length of |+⟩', expr: '\\langle + \\mid + \\rangle = \\left(\\frac{1}{\\sqrt{2}}\\right)^2 + \\left(\\frac{1}{\\sqrt{2}}\\right)^2 = 1', note: 'First requirement of “ortho-normal”: length = 1.' },
  { label: 'Check unit length of |−⟩', expr: '\\langle - \\mid - \\rangle = \\left(\\frac{1}{\\sqrt{2}}\\right)^2 + \\left(-\\frac{1}{\\sqrt{2}}\\right)^2 = 1', note: 'Both vectors sit on the unit circle.' },
  { label: 'Check perpendicularity (orthogonal)', expr: '\\langle + \\mid - \\rangle = \\frac{1}{2} - \\frac{1}{2} = 0', note: 'Angle between them is 90°, so {|+⟩, |−⟩} is a valid orthonormal measurement basis!' },
];

const QUIZ_QUESTIONS: QuizQuestion[] = [
  {
    id: 'onb-1',
    prompt: 'What are the two requirements for {e₁, e₂} to be an orthonormal basis?',
    options: [
      { label: 'Each has length 1 AND they are perpendicular (⟨e₁ | e₂⟩ = 0)', isCorrect: true, explanation: 'Correct! “Ortho” = perpendicular; “normal” = length 1.' },
      { label: 'Both entries must be positive integers', explanation: 'Quantum basis vectors often use ±1/√2 or ±i/√2.' },
    ],
  },
  {
    id: 'onb-2',
    prompt: 'Why can BB84 cleanly distinguish |+⟩ from |−⟩ when measuring in the X basis?',
    options: [
      { label: 'Because ⟨+ | −⟩ = 0 (they are orthogonal!)', isCorrect: true, explanation: 'Correct! Orthogonal states never overlap, giving 100% reliable readout in their own basis.' },
      { label: 'Because |+⟩ and |−⟩ have different lengths', explanation: 'Both have length 1.' },
    ],
  },
  {
    id: 'onb-3',
    prompt: 'What is δ₁₂ (Kronecker delta for i = 1, j = 2)?',
    options: [
      { label: '0', isCorrect: true, explanation: 'Correct! i ≠ j gives 0.' },
      { label: '1', explanation: '1 only occurs when i = j.' },
    ],
  },
];

const CPP_CODE = `bool isOrthonormal(double u0, double u1, double v0, double v1) {
    double n1 = u0*u0 + u1*u1;
    double n2 = v0*v0 + v1*v1;
    double dot = u0*v0 + u1*v1;
    return std::abs(n1 - 1.0) < 1e-6 &&
           std::abs(n2 - 1.0) < 1e-6 &&
           std::abs(dot) < 1e-6;
}`;

const JS_CODE = `function isOrthonormal(u, v) {
  const n1 = u[0]*u[0] + u[1]*u[1];
  const n2 = v[0]*v[0] + v[1]*v[1];
  const dot = u[0]*v[0] + u[1]*v[1];
  return Math.abs(n1 - 1) < 1e-6 && Math.abs(n2 - 1) < 1e-6 && Math.abs(dot) < 1e-6;
}`;

export function OrthonormalBasisLesson(props: LessonComponentProps) {
  const [angleDeg, setAngleDeg] = useState(45); // 0 = Z basis, 45 = X basis
  const rad = (angleDeg * Math.PI) / 180;
  const e1 = [{ re: Math.cos(rad), im: 0 }, { re: Math.sin(rad), im: 0 }];
  const e2 = [{ re: -Math.sin(rad), im: 0 }, { re: Math.cos(rad), im: 0 }];
  const ip12 = innerProductCpx(e1, e2);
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
          In <strong>BB84</strong>, the rectilinear (+) and diagonal (×) bases are two perpendicular coordinate frames rotated by <strong>45°</strong>. Because each frame is orthonormal, measurement cleanly separates 0 from 1.
        </p>
      }
      pictureFirst={
        <div className="space-y-4">
          <label className="space-y-1 block">
            <div className="flex justify-between text-xs font-medium text-slate-700">
              <span>Rotate basis frame</span>
              <span className="font-mono font-semibold text-indigo-800">{angleDeg}° {angleDeg === 0 ? '(Z basis +)' : angleDeg === 45 ? '(X basis ×)' : ''}</span>
            </div>
            <input type="range" min={0} max={90} step={5} value={angleDeg} onChange={(e) => setAngleDeg(Number(e.target.value))} className="w-full accent-indigo-700 cursor-pointer" />
          </label>
          <div className="flex justify-center">
            <svg viewBox="0 0 210 210" className="w-48 h-48" role="img" aria-label="Rotating pair of perpendicular unit basis vectors">
              <circle cx="105" cy="105" r="72" fill="none" stroke="#cbd5e1" strokeDasharray="4 4" strokeWidth="1.5" />
              <line x1="105" y1="105" x2={105 + e1[0].re * 72} y2={105 - e1[1].re * 72} stroke="#0369a1" strokeWidth="3.5" strokeLinecap="round" />
              <line x1="105" y1="105" x2={105 + e2[0].re * 72} y2={105 - e2[1].re * 72} stroke="#4338ca" strokeWidth="3.5" strokeLinecap="round" />
              <text x={105 + e1[0].re * 86} y={105 - e1[1].re * 86 + 4} textAnchor="middle" className="fill-sky-900 text-xs font-mono font-bold">e₁</text>
              <text x={105 + e2[0].re * 86} y={105 - e2[1].re * 86 + 4} textAnchor="middle" className="fill-indigo-900 text-xs font-mono font-bold">e₂</text>
            </svg>
          </div>
          <div className="text-center text-xs font-mono text-slate-700">
            ⟨e₁ | e₂⟩ = <strong>{fmtCpx(ip12, 3)}</strong> &nbsp;·&nbsp; |e₁|² = {cpxAbsSq(e1[0]) + cpxAbsSq(e1[1]) > 0.99 ? '1.00' : '?'} &nbsp;·&nbsp; |e₂|² = 1.00
          </div>
        </div>
      }
      displayFormulasTex={[
        '\\langle e_i \\mid e_j \\rangle = \\delta_{ij} = \\begin{cases} 1 & i = j \\\\ 0 & i \\neq j \\end{cases}',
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
        <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-4 text-xs space-y-1.5">
          <div>Projection of <MathTex tex="|0\rangle" /> onto rotated basis: <strong>cos²({angleDeg}°) = {(Math.cos(rad) ** 2 * 100).toFixed(1)}%</strong> and <strong>sin²({angleDeg}°) = {(Math.sin(rad) ** 2 * 100).toFixed(1)}%</strong>.</div>
          <p className="text-slate-600"><strong>Notice:</strong> At <strong>45°</strong> (BB84’s diagonal X basis), both outcomes hit exactly <strong>50.0%</strong>!</p>
        </div>
      }
      codeLab={
        <LessonCodeLab
          title="Orthonormality checker"
          description="Verify that both Z ({|0⟩, |1⟩}) and X ({|+⟩, |−⟩}) satisfy δᵢⱼ."
          cppCode={CPP_CODE}
          jsCode={JS_CODE}
          controls={<div className="text-xs text-slate-600">Using current rotated basis at <strong>{angleDeg}°</strong> (e₁ = [{e1[0].re.toFixed(3)}, {e1[1].re.toFixed(3)}]).</div>}
          outputs={[
            { label: '⟨e₁|e₁⟩', value: (e1[0].re ** 2 + e1[1].re ** 2).toFixed(3), tone: 'good' },
            { label: '⟨e₂|e₂⟩', value: (e2[0].re ** 2 + e2[1].re ** 2).toFixed(3), tone: 'good' },
            { label: '⟨e₁|e₂⟩', value: fmtCpx(ip12, 3), tone: 'good' },
            { label: 'Orthonormal?', value: 'Yes (all angles!)', tone: 'good' },
          ]}
          verificationNote={`Check X basis at 45°: 1/√2 ≈ ${S2.toFixed(3)}.`}
        />
      }
      quiz={<LessonQuiz questions={QUIZ_QUESTIONS} bestScore={props.bestQuizScore} onComplete={(score) => props.onQuizComplete(props.conceptId, score)} />}
    />
  );
}
