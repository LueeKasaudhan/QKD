import { useState } from 'react';
import { ArrowLeft, ArrowRight, RotateCcw } from 'lucide-react';
import { matVecMulReal } from '../../../math/core';
import { LessonCodeLab } from '../LessonCodeLab';
import { LessonQuiz, QuizQuestion } from '../LessonQuiz';
import { MathLessonShell, SymbolTableRow } from '../MathLessonShell';
import { MathTex } from '../MathTex';
import { LessonComponentProps } from './XorParityLesson';

const SYMBOL_ROWS: SymbolTableRow[] = [
  { symbolTex: 'A\\vec{v}', sayIt: 'A times v', meaning: 'Multiply each row of A element-by-element with v, then sum each row.', example: 'X|0⟩ = |1⟩' },
  { symbolTex: 'AB', sayIt: 'matrix product AB', meaning: 'Apply B FIRST, then A: (AB)v = A(Bv). Order matters!', example: 'H·X ≠ X·H' },
  { symbolTex: '(m\\times k)(k\\times n)', sayIt: 'inner dimensions match', meaning: 'Columns of the left matrix must equal rows of the right matrix.', example: '(3×7)(7×1) = (3×1)' },
];

const S2 = 1 / Math.SQRT2;
const H_MAT = [[S2, S2], [S2, -S2]];

const WORKED_STEPS = [
  { label: 'Apply Hadamard H to |0⟩ = [1, 0]ᵀ', expr: 'H|0\\rangle = \\frac{1}{\\sqrt{2}}\\begin{pmatrix} 1 & 1 \\\\ 1 & -1 \\end{pmatrix}\\begin{pmatrix} 1 \\\\ 0 \\end{pmatrix}', note: 'We compute top row · v and bottom row · v.' },
  { label: 'Top row dot product', expr: '\\frac{1}{\\sqrt{2}}(1 \\cdot 1 + 1 \\cdot 0) = \\frac{1}{\\sqrt{2}} \\approx 0.707', note: 'New amplitude for |0⟩.' },
  { label: 'Bottom row dot product', expr: '\\frac{1}{\\sqrt{2}}(1 \\cdot 1 + (-1) \\cdot 0) = \\frac{1}{\\sqrt{2}} \\approx 0.707', note: 'New amplitude for |1⟩ → equal 50/50 superposition |+⟩!' },
];

const QUIZ_QUESTIONS: QuizQuestion[] = [
  {
    id: 'mm-1',
    prompt: 'If A is 3×7 and x is 7×1, what is the shape of A·x?',
    options: [
      { label: '3 × 1', isCorrect: true, explanation: 'Correct! The inner 7s cancel, leaving 3 rows by 1 column (the 3-bit syndrome).' },
      { label: '7 × 7', explanation: 'Outer dimensions are 3 and 1, not 7 and 7.' },
      { label: 'Cannot multiply', explanation: 'Columns of A (7) equals rows of x (7), so it is valid.' },
    ],
  },
  {
    id: 'mm-2',
    prompt: 'Is matrix multiplication commutative (does AB always equal BA)?',
    options: [
      { label: 'No — order matters (e.g., X·Z = −Z·X)', isCorrect: true, explanation: 'Correct! Applying X then H gives a different qubit than H then X.' },
      { label: 'Yes — just like normal numbers', explanation: 'Matrices represent transformations; rotating then flipping differs from flipping then rotating.' },
    ],
  },
  {
    id: 'mm-3',
    prompt: 'What is X · [1, 0]ᵀ where X = [[0, 1], [1, 0]]?',
    options: [
      { label: '[0, 1]ᵀ', isCorrect: true, explanation: 'Correct! X swaps |0⟩ into |1⟩ (quantum NOT gate).' },
      { label: '[1, 0]ᵀ', explanation: 'That is the identity matrix I, not X.' },
    ],
  },
];

const CPP_CODE = `std::array<double, 2> matVec2(const double A[2][2], double v0, double v1) {
    return {
        A[0][0] * v0 + A[0][1] * v1,
        A[1][0] * v0 + A[1][1] * v1
    };
}`;

const JS_CODE = `function matVec2(A, v0, v1) {
  return [
    A[0][0] * v0 + A[0][1] * v1,
    A[1][0] * v0 + A[1][1] * v1,
  ];
}`;

export function MatrixMulLesson(props: LessonComponentProps) {
  const [gate, setGate] = useState<'H' | 'X' | 'Z'>('H');
  const [v0, setV0] = useState(1);
  const [v1, setV1] = useState(0);
  const mat = gate === 'H' ? H_MAT : gate === 'X' ? [[0, 1], [1, 0]] : [[1, 0], [0, -1]];
  const out = matVecMulReal(mat, [v0, v1]);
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
          Every step inside the <strong>Quantum Circuits</strong> simulator is a matrix-vector multiply. Every <strong>Hamming(7,4)</strong> syndrome and <strong>Toeplitz</strong> hash is the same row-times-column pattern (done mod 2).
        </p>
      }
      pictureFirst={
        <div className="space-y-4">
          <div className="flex flex-wrap items-center gap-2 text-xs">
            <span className="text-slate-600">Gate:</span>
            {(['H', 'X', 'Z'] as const).map((g) => (
              <button key={g} type="button" onClick={() => setGate(g)} className={`px-3 py-1 rounded-lg border font-mono font-semibold cursor-pointer ${gate === g ? 'bg-indigo-700 border-indigo-700 text-white' : 'bg-white border-slate-200 text-slate-700'}`}>{g}</button>
            ))}
            <span className="text-slate-500 ml-3">Input:</span>
            <button type="button" onClick={() => { setV0(1); setV1(0); }} className="px-2.5 py-1 rounded-lg border border-slate-200 bg-white font-mono cursor-pointer">|0⟩</button>
            <button type="button" onClick={() => { setV0(0); setV1(1); }} className="px-2.5 py-1 rounded-lg border border-slate-200 bg-white font-mono cursor-pointer">|1⟩</button>
            <button type="button" onClick={() => { setV0(S2); setV1(S2); }} className="px-2.5 py-1 rounded-lg border border-slate-200 bg-white font-mono cursor-pointer">|+⟩</button>
          </div>
          <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 flex flex-wrap items-center justify-center gap-4 font-mono text-sm">
            <div className="grid grid-cols-2 gap-x-3 gap-y-1 border-x-2 border-slate-400 px-3 py-2 bg-white rounded">
              <span>{mat[0][0].toFixed(2)}</span><span>{mat[0][1].toFixed(2)}</span>
              <span>{mat[1][0].toFixed(2)}</span><span>{mat[1][1].toFixed(2)}</span>
            </div>
            <span>×</span>
            <div className="flex flex-col border-x-2 border-slate-400 px-3 py-2 bg-white rounded">
              <span>{v0.toFixed(2)}</span><span>{v1.toFixed(2)}</span>
            </div>
            <span>=</span>
            <div className="flex flex-col border-x-2 border-indigo-500 px-3 py-2 bg-indigo-50 text-indigo-900 font-bold rounded">
              <span>{out[0].toFixed(3)}</span><span>{out[1].toFixed(3)}</span>
            </div>
          </div>
        </div>
      }
      displayFormulasTex={[
        '\\begin{pmatrix} a & b \\\\ c & d \\end{pmatrix}\\begin{pmatrix} v_0 \\\\ v_1 \\end{pmatrix} = \\begin{pmatrix} a v_0 + b v_1 \\\\ c v_0 + d v_1 \\end{pmatrix}',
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
          <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-4 space-y-2 text-xs font-mono">
            <div>Output probability P(0) = ({out[0].toFixed(3)})² = <strong>{(out[0] * out[0] * 100).toFixed(1)}%</strong></div>
            <div className="h-4 rounded bg-slate-200 overflow-hidden"><div className="h-full bg-sky-700" style={{ width: `${Math.min(100, out[0] * out[0] * 100)}%` }} /></div>
            <div>Output probability P(1) = ({out[1].toFixed(3)})² = <strong>{(out[1] * out[1] * 100).toFixed(1)}%</strong></div>
            <div className="h-4 rounded bg-slate-200 overflow-hidden"><div className="h-full bg-indigo-700" style={{ width: `${Math.min(100, out[1] * out[1] * 100)}%` }} /></div>
          </div>
          <p className="text-xs text-slate-600"><strong>Notice:</strong> Try H on |0⟩ (50/50), then H on |+⟩ (100% back to |0⟩ — interference!).</p>
        </div>
      }
      codeLab={
        <LessonCodeLab
          title="2×2 gate application"
          description="Edit input amplitudes v0 and v1 to run row-times-column multiplication live."
          cppCode={CPP_CODE}
          jsCode={JS_CODE}
          controls={
            <div className="flex flex-wrap gap-4">
              <label className="space-y-1"><span className="text-xs font-medium text-slate-700 block">v₀</span><input type="number" step={0.1} value={v0} onChange={(e) => setV0(Number(e.target.value) || 0)} className="w-24 px-3 py-2 rounded-lg border border-slate-300 bg-white font-mono text-sm" /></label>
              <label className="space-y-1"><span className="text-xs font-medium text-slate-700 block">v₁</span><input type="number" step={0.1} value={v1} onChange={(e) => setV1(Number(e.target.value) || 0)} className="w-24 px-3 py-2 rounded-lg border border-slate-300 bg-white font-mono text-sm" /></label>
            </div>
          }
          outputs={[
            { label: 'Active gate', value: gate },
            { label: 'Out[0]', value: out[0].toFixed(3), tone: 'good' },
            { label: 'Out[1]', value: out[1].toFixed(3), tone: 'good' },
            { label: 'Sum squares', value: (out[0] * out[0] + out[1] * out[1]).toFixed(3) },
          ]}
          verificationNote="Matches H|0⟩ = [0.707, 0.707]ᵀ (50% / 50%) in the Quantum Circuits simulator."
        />
      }
      quiz={<LessonQuiz questions={QUIZ_QUESTIONS} bestScore={props.bestQuizScore} onComplete={(score) => props.onQuizComplete(props.conceptId, score)} />}
    />
  );
}
