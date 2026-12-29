import { useState } from 'react';
import { ArrowLeft, ArrowRight, RotateCcw } from 'lucide-react';
import { fmtCpx, tensorProductCpx } from '../../../math/core';
import { LessonCodeLab } from '../LessonCodeLab';
import { LessonQuiz, QuizQuestion } from '../LessonQuiz';
import { MathLessonShell, SymbolTableRow } from '../MathLessonShell';
import { MathTex } from '../MathTex';
import { LessonComponentProps } from './XorParityLesson';

const SYMBOL_ROWS: SymbolTableRow[] = [
  { symbolTex: '\\otimes', sayIt: 'tensor product', meaning: 'Combines two spaces of sizes a and b into one space of size a · b.', example: 'ℂ² ⊗ ℂ² = ℂ⁴' },
  { symbolTex: '|00\\rangle, |01\\rangle, |10\\rangle, |11\\rangle', sayIt: '2-qubit basis states', meaning: 'The 4 entries of a joint 2-qubit statevector.', example: 'CNOT acts on ℂ⁴' },
  { symbolTex: '2^n', sayIt: 'statevector size', meaning: 'n qubits need 2ⁿ complex amplitudes — doubles with every qubit!', example: '3 qubits → 8 entries' },
];

const S2 = 1 / Math.SQRT2;
const OPTS = {
  '|0⟩': [{ re: 1, im: 0 }, { re: 0, im: 0 }],
  '|1⟩': [{ re: 0, im: 0 }, { re: 1, im: 0 }],
  '|+⟩': [{ re: S2, im: 0 }, { re: S2, im: 0 }],
  '|−⟩': [{ re: S2, im: 0 }, { re: -S2, im: 0 }],
};

const WORKED_STEPS = [
  { label: 'Combine |+⟩ on qubit 0 with |0⟩ on qubit 1', expr: '|+\\rangle \\otimes |0\\rangle = \\begin{pmatrix} 1/\\sqrt{2} \\\\ 1/\\sqrt{2} \\end{pmatrix} \\otimes \\begin{pmatrix} 1 \\\\ 0 \\end{pmatrix}', note: 'Multiply EVERY entry of the left vector by the ENTIRE right vector.' },
  { label: 'Expand the 4 entries in order [00, 01, 10, 11]', expr: '= \\begin{pmatrix} (1/\\sqrt{2})\\cdot 1 \\\\ (1/\\sqrt{2})\\cdot 0 \\\\ (1/\\sqrt{2})\\cdot 1 \\\\ (1/\\sqrt{2})\\cdot 0 \\end{pmatrix} = \\begin{pmatrix} 0.707 \\\\ 0 \\\\ 0.707 \\\\ 0 \\end{pmatrix}', note: 'This is the exact state right before CNOT creates Bell state |Φ⁺⟩!' },
];

const QUIZ_QUESTIONS: QuizQuestion[] = [
  {
    id: 'ten-1',
    prompt: 'How many entries are in the joint statevector of 3 qubits?',
    options: [
      { label: '6 entries (2 + 2 + 2)', explanation: 'Tensor products MULTIPLY dimensions, they never add them!' },
      { label: '8 entries (2 × 2 × 2)', isCorrect: true, explanation: 'Correct! 2³ = 8 complex amplitudes: |000⟩ through |111⟩.' },
      { label: '9 entries', explanation: 'Each qubit has 2 states, not 3.' },
    ],
  },
  {
    id: 'ten-2',
    prompt: 'What is |1⟩ ⊗ |0⟩ written as a 4-entry vector [|00⟩, |01⟩, |10⟩, |11⟩]?',
    options: [
      { label: '[0, 0, 1, 0]ᵀ', isCorrect: true, explanation: 'Correct! Slot 3 represents |10⟩.' },
      { label: '[0, 1, 0, 0]ᵀ', explanation: 'Slot 2 is |01⟩ = |0⟩ ⊗ |1⟩.' },
    ],
  },
  {
    id: 'ten-3',
    prompt: 'Can an entangled Bell state (|00⟩ + |11⟩)/√2 be written as u ⊗ v for ANY single-qubit vectors u and v?',
    options: [
      { label: 'No — that is the definition of entanglement!', isCorrect: true, explanation: 'Correct! Separable states factor as u ⊗ v; entangled states do not.' },
      { label: 'Yes — as |+⟩ ⊗ |+⟩', explanation: '|+⟩ ⊗ |+⟩ has nonzero |01⟩ and |10⟩ entries (all four = 0.5).' },
    ],
  },
];

const CPP_CODE = `std::vector<double> tensorProd(const std::vector<double>& u,
                               const std::vector<double>& v) {
    std::vector<double> out;
    for (double a : u)
        for (double b : v)
            out.push_back(a * b);
    return out;
}`;

const JS_CODE = `function tensorProd(u, v) {
  const out = [];
  for (const a of u) {
    for (const b of v) out.push(a * b);
  }
  return out;
}`;

export function TensorProductLesson(props: LessonComponentProps) {
  const [q0, setQ0] = useState<keyof typeof OPTS>('|+⟩');
  const [q1, setQ1] = useState<keyof typeof OPTS>('|0⟩');
  const joint = tensorProductCpx(OPTS[q0], OPTS[q1]);
  const [workStep, setWorkStep] = useState(0);
  const [nQubits, setNQubits] = useState(3);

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
          <strong>Quantum Circuits</strong> simulates 2- and 3-qubit circuits by combining separate 2-entry qubits into one <MathTex tex="2^n" />-entry joint statevector via the tensor product <MathTex tex="\otimes" />.
        </p>
      }
      pictureFirst={
        <div className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
            <div className="space-y-1.5">
              <span className="font-semibold text-slate-700 block">Qubit q₀</span>
              <div className="flex gap-1.5">{(Object.keys(OPTS) as (keyof typeof OPTS)[]).map((k) => (
                <button key={k} type="button" onClick={() => setQ0(k)} className={`px-2.5 py-1 rounded-lg border font-mono cursor-pointer ${q0 === k ? 'bg-indigo-700 border-indigo-700 text-white' : 'bg-white border-slate-200'}`}>{k}</button>
              ))}</div>
            </div>
            <div className="space-y-1.5">
              <span className="font-semibold text-slate-700 block">Qubit q₁</span>
              <div className="flex gap-1.5">{(Object.keys(OPTS) as (keyof typeof OPTS)[]).map((k) => (
                <button key={k} type="button" onClick={() => setQ1(k)} className={`px-2.5 py-1 rounded-lg border font-mono cursor-pointer ${q1 === k ? 'bg-sky-700 border-sky-700 text-white' : 'bg-white border-slate-200'}`}>{k}</button>
              ))}</div>
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs font-mono">
            {['|00⟩', '|01⟩', '|10⟩', '|11⟩'].map((lbl, i) => (
              <div key={lbl} className="rounded-xl border border-slate-200 bg-slate-50 p-3 text-center">
                <div className="text-slate-500">{lbl}</div>
                <div className="text-base font-bold text-indigo-900 mt-0.5">{fmtCpx(joint[i], 3)}</div>
              </div>
            ))}
          </div>
        </div>
      }
      displayFormulasTex={[
        '\\begin{pmatrix} a \\\\ b \\end{pmatrix} \\otimes \\begin{pmatrix} c \\\\ d \\end{pmatrix} = \\begin{pmatrix} ac \\\\ ad \\\\ bc \\\\ bd \\end{pmatrix}',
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
        <div className="space-y-3">
          <label className="space-y-1 block">
            <div className="flex justify-between text-xs font-medium text-slate-700">
              <span>Number of qubits <MathTex tex="n" /></span>
              <span className="font-mono font-semibold text-indigo-800">{nQubits} qubits → {Math.pow(2, nQubits)} amplitudes</span>
            </div>
            <input type="range" min={1} max={10} value={nQubits} onChange={(e) => setNQubits(Number(e.target.value))} className="w-full accent-indigo-700 cursor-pointer" />
          </label>
          <p className="text-xs text-slate-600"><strong>Notice:</strong> At just 30 qubits, a classical simulator needs <MathTex tex="2^{30}" /> ≈ 1 billion complex numbers (16 GB of RAM)!</p>
        </div>
      }
      codeLab={
        <LessonCodeLab
          title="2-qubit tensor product"
          description="Live output for the two qubits selected in Section 2."
          cppCode={CPP_CODE}
          jsCode={JS_CODE}
          controls={<div className="text-xs text-slate-600">Active product: <strong className="font-mono">{q0} ⊗ {q1}</strong></div>}
          outputs={joint.map((val, i) => ({
            label: `|${i.toString(2).padStart(2, '0')}⟩`,
            value: fmtCpx(val, 3),
            tone: Math.abs(val.re) > 0.01 ? 'good' : 'default',
          }))}
          verificationNote="Try |+⟩ ⊗ |0⟩ → [0.707, 0, 0.707, 0]ᵀ — apply CNOT next to get Bell state |Φ⁺⟩."
        />
      }
      quiz={<LessonQuiz questions={QUIZ_QUESTIONS} bestScore={props.bestQuizScore} onComplete={(score) => props.onQuizComplete(props.conceptId, score)} />}
    />
  );
}
