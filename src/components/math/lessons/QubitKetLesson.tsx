import { useState } from 'react';
import { ArrowLeft, ArrowRight, RotateCcw } from 'lucide-react';
import { blochFromAngles, fmtCpx } from '../../../math/core';
import { LessonCodeLab } from '../LessonCodeLab';
import { LessonQuiz, QuizQuestion } from '../LessonQuiz';
import { MathLessonShell, SymbolTableRow } from '../MathLessonShell';
import { MathTex } from '../MathTex';
import { LessonComponentProps } from './XorParityLesson';

const SYMBOL_ROWS: SymbolTableRow[] = [
  { symbolTex: '|0\\rangle', sayIt: 'ket zero', meaning: 'Standard basis vector [1, 0]ᵀ (e.g., horizontal photon → or bit 0).', example: '[1, 0]ᵀ' },
  { symbolTex: '|1\\rangle', sayIt: 'ket one', meaning: 'Standard basis vector [0, 1]ᵀ (e.g., vertical photon ↑ or bit 1).', example: '[0, 1]ᵀ' },
  { symbolTex: '|\\psi\\rangle', sayIt: 'ket psi', meaning: 'A general single-qubit state α|0⟩ + β|1⟩ with |α|² + |β|² = 1.', example: 'α|0⟩ + β|1⟩' },
  { symbolTex: '\\alpha, \\beta', sayIt: 'alpha, beta (amplitudes)', meaning: 'Complex weights multiplying |0⟩ and |1⟩.', example: '1/√2, 1/√2' },
];

const WORKED_STEPS = [
  { label: 'Write classical bit 0 as a ket column vector', expr: '|0\\rangle = \\begin{pmatrix} 1 \\\\ 0 \\end{pmatrix}', note: '100% weight on slot 0, 0% weight on slot 1.' },
  { label: 'Write classical bit 1 as a ket column vector', expr: '|1\\rangle = \\begin{pmatrix} 0 \\\\ 1 \\end{pmatrix}', note: 'Orthogonal to |0⟩: ⟨0 | 1⟩ = 0.' },
  { label: 'Combine them into any qubit |ψ⟩', expr: '|\\psi\\rangle = \\alpha|0\\rangle + \\beta|1\\rangle = \\begin{pmatrix} \\alpha \\\\ \\beta \\end{pmatrix}', note: 'Unlike a classical bit, a qubit lives continuously between |0⟩ and |1⟩ until measured!' },
];

const QUIZ_QUESTIONS: QuizQuestion[] = [
  {
    id: 'qk-1',
    prompt: 'Which column vector represents the ket |1⟩?',
    options: [
      { label: '[1, 0]ᵀ', explanation: '[1, 0]ᵀ is |0⟩, not |1⟩.' },
      { label: '[0, 1]ᵀ', isCorrect: true, explanation: 'Correct! Top slot is |0⟩, bottom slot is |1⟩.' },
      { label: '[1, 1]ᵀ', explanation: 'That is unnormalized and mixes both states equally.' },
    ],
  },
  {
    id: 'qk-2',
    prompt: 'For α|0⟩ + β|1⟩ to be a valid normalized qubit, what must |α|² + |β|² equal?',
    options: [
      { label: '1', isCorrect: true, explanation: 'Correct! Total probability of measuring 0 or 1 must equal 100%.' },
      { label: '0', explanation: 'A zero-length vector cannot represent any quantum state.' },
      { label: '2', explanation: 'Probabilities always sum to 1, never 2.' },
    ],
  },
  {
    id: 'qk-3',
    prompt: 'In BB84, which photon polarization represents |0⟩ in the rectilinear (+) basis?',
    options: [
      { label: 'Horizontal (→, 0°)', isCorrect: true, explanation: 'Correct! In the + basis, → encodes 0 and ↑ encodes 1.' },
      { label: 'Diagonal (↗, 45°)', explanation: 'Diagonal ↗ encodes 0 in the × basis (|+⟩), not the + basis.' },
    ],
  },
];

const CPP_CODE = `struct Qubit {
    double alphaRe, alphaIm;
    double betaRe, betaIm;
    double normSq() const {
        return alphaRe*alphaRe + alphaIm*alphaIm
             + betaRe*betaRe + betaIm*betaIm;
    }
};`;

const JS_CODE = `function normSq(alpha, beta) {
  return alpha.re**2 + alpha.im**2 + beta.re**2 + beta.im**2;
}`;

export function QubitKetLesson(props: LessonComponentProps) {
  const [thetaDeg, setThetaDeg] = useState(0);
  const state = blochFromAngles((thetaDeg * Math.PI) / 180, 0);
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
          <strong>BB84</strong> encodes classical bits as polarized qubits (<MathTex tex="|0\rangle, |1\rangle, |+\rangle, |-\rangle" />), and <strong>Quantum Circuits</strong> tracks the full ket vector after every gate.
        </p>
      }
      pictureFirst={
        <div className="space-y-4">
          <div className="flex flex-wrap gap-2 text-xs">
            {[{ l: '|0⟩ (0°)', d: 0 }, { l: '|+⟩ (90°)', d: 90 }, { l: '|1⟩ (180°)', d: 180 }].map((b) => (
              <button key={b.d} type="button" onClick={() => setThetaDeg(b.d)} className={`px-3 py-1.5 rounded-lg border font-mono font-semibold cursor-pointer ${thetaDeg === b.d ? 'bg-violet-700 border-violet-700 text-white' : 'bg-white border-slate-200'}`}>{b.l}</button>
            ))}
          </div>
          <label className="space-y-1 block">
            <div className="flex justify-between text-xs font-medium text-slate-700">
              <span>Tilt angle <MathTex tex="\theta" /> from |0⟩ to |1⟩</span>
              <span className="font-mono font-semibold text-violet-800">{thetaDeg}°</span>
            </div>
            <input type="range" min={0} max={180} step={5} value={thetaDeg} onChange={(e) => setThetaDeg(Number(e.target.value))} className="w-full accent-violet-700 cursor-pointer" />
          </label>
          <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 flex flex-wrap justify-between gap-3 font-mono text-sm">
            <span>|ψ⟩ = <strong>{fmtCpx(state.alpha, 3)}</strong>|0⟩ + <strong>{fmtCpx(state.beta, 3)}</strong>|1⟩</span>
            <span className="text-emerald-800 font-semibold">P(0)={(state.p0 * 100).toFixed(0)}% · P(1)={(state.p1 * 100).toFixed(0)}%</span>
          </div>
        </div>
      }
      displayFormulasTex={[
        '|0\\rangle = \\begin{pmatrix} 1 \\\\ 0 \\end{pmatrix}, \\quad |1\\rangle = \\begin{pmatrix} 0 \\\\ 1 \\end{pmatrix}, \\quad |\\psi\\rangle = \\alpha|0\\rangle + \\beta|1\\rangle',
        '|\\alpha|^2 + |\\beta|^2 = 1',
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
        <div className="space-y-2 text-xs">
          <div className="flex justify-between font-mono"><span>|α|² (measure 0)</span><span>|β|² (measure 1)</span></div>
          <div className="h-6 rounded-lg overflow-hidden bg-slate-200 flex">
            <div className="bg-sky-700 h-full" style={{ width: `${state.p0 * 100}%` }} />
            <div className="bg-violet-700 h-full" style={{ width: `${state.p1 * 100}%` }} />
          </div>
          <p className="text-slate-600"><strong>Notice:</strong> At <MathTex tex="\theta = 90^\circ" /> (equator), the bar splits cleanly 50% / 50%!</p>
        </div>
      }
      codeLab={
        <LessonCodeLab
          title="Normalized qubit state"
          description="Verify |α|² + |β|² = 1 for the tilt angle above."
          cppCode={CPP_CODE}
          jsCode={JS_CODE}
          controls={<div className="text-xs text-slate-600">Angle θ = <strong>{thetaDeg}°</strong> (drag slider in Section 2).</div>}
          outputs={[
            { label: 'α = cos(θ/2)', value: state.alpha.re.toFixed(3) },
            { label: 'β = sin(θ/2)', value: state.beta.re.toFixed(3) },
            { label: '|α|² + |β|²', value: (state.p0 + state.p1).toFixed(4), tone: 'good' },
            { label: 'Valid qubit?', value: 'Yes', tone: 'good' },
          ]}
          verificationNote="Try θ = 0° (|0⟩), 90° (|+⟩), and 180° (|1⟩)."
        />
      }
      quiz={<LessonQuiz questions={QUIZ_QUESTIONS} bestScore={props.bestQuizScore} onComplete={(score) => props.onQuizComplete(props.conceptId, score)} />}
    />
  );
}
