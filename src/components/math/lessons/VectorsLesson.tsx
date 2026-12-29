import { useState } from 'react';
import { ArrowLeft, ArrowRight, RotateCcw } from 'lucide-react';
import { LessonCodeLab } from '../LessonCodeLab';
import { LessonQuiz, QuizQuestion } from '../LessonQuiz';
import { MathLessonShell, SymbolTableRow } from '../MathLessonShell';
import { MathTex } from '../MathTex';
import { LessonComponentProps } from './XorParityLesson';

const SYMBOL_ROWS: SymbolTableRow[] = [
  { symbolTex: '\\vec{v}', sayIt: 'vector v', meaning: 'An ordered column of numbers describing a point, arrow, or state.', example: '[0.6, 0.8]ᵀ' },
  { symbolTex: '\\|\\vec{v}\\|', sayIt: 'norm (length) of v', meaning: 'Pythagorean length √(x² + y²). Unit vectors have length 1.', example: '√(0.36+0.64) = 1' },
  { symbolTex: 'x \\in \\{0,1\\}^n', sayIt: 'bit vector of length n', meaning: 'An n-entry list where every entry is only 0 or 1.', example: '[1, 0, 1, 1]' },
  { symbolTex: 'v_i', sayIt: 'component i', meaning: 'The i-th number inside the vector list.', example: 'v₁ = 0.6' },
];

const WORKED_STEPS = [
  { label: 'Start with vector v = (3, 4)', expr: '\\vec{v} = \\begin{pmatrix} 3 \\\\ 4 \\end{pmatrix}', note: 'Go 3 units right and 4 units up on the plane.' },
  { label: 'Find its length (Pythagoras)', expr: '\\|\\vec{v}\\| = \\sqrt{3^2 + 4^2} = \\sqrt{9 + 16} = \\sqrt{25} = 5', note: 'Quantum states always need length 1 so probabilities add up to 100%.' },
  { label: 'Normalize v by dividing by its length', expr: '\\hat{v} = \\frac{1}{5}\\begin{pmatrix} 3 \\\\ 4 \\end{pmatrix} = \\begin{pmatrix} 0.6 \\\\ 0.8 \\end{pmatrix}', note: 'Check: 0.6² + 0.8² = 0.36 + 0.64 = 1.00!' },
];

const QUIZ_QUESTIONS: QuizQuestion[] = [
  {
    id: 'vec-1',
    prompt: 'What is the length (norm) of the vector [0.6, 0.8]?',
    options: [
      { label: '1.4', explanation: '1.4 is 0.6 + 0.8 — vector length uses √(x² + y²), not plain addition.' },
      { label: '1.0', isCorrect: true, explanation: 'Correct! √(0.36 + 0.64) = √1 = 1 — a valid unit vector!' },
      { label: '0.48', explanation: '0.48 is 0.6 × 0.8, not the norm.' },
    ],
  },
  {
    id: 'vec-2',
    prompt: 'In Winnow, how is a 7-bit block x = 1010110 treated mathematically?',
    options: [
      { label: 'As a 7-entry binary column vector in {0, 1}⁷', isCorrect: true, explanation: 'Correct! Multiplying the 3×7 matrix H by column vector x gives the 3-bit syndrome.' },
      { label: 'As a single decimal number 1010110', explanation: 'Each bit stays separate inside its own vector entry.' },
    ],
  },
  {
    id: 'vec-3',
    prompt: 'What happens when you scale vector v = [1, 0] by 0.5?',
    options: [
      { label: '[0.5, 0]', isCorrect: true, explanation: 'Correct! Scalar multiplication multiplies every component by 0.5.' },
      { label: '[1.5, 0.5]', explanation: 'That adds 0.5 instead of multiplying by 0.5.' },
    ],
  },
];

const CPP_CODE = `#include <cmath>
double vecNorm(double x, double y) {
    return std::sqrt(x * x + y * y);
}`;

const JS_CODE = `function vecNorm(x, y) {
  return Math.sqrt(x * x + y * y);
}`;

export function VectorsLesson(props: LessonComponentProps) {
  const [vx, setVx] = useState(0.6);
  const [vy, setVy] = useState(0.8);
  const norm = Math.sqrt(vx * vx + vy * vy);
  const [workStep, setWorkStep] = useState(0);

  const [labX, setLabX] = useState(3);
  const [labY, setLabY] = useState(4);
  const labNorm = Math.sqrt(labX * labX + labY * labY);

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
          Every qubit in <strong>Quantum Circuits</strong> is a 2-entry unit vector <MathTex tex="[\alpha, \beta]^T" />. Every key block in <strong>Winnow</strong> and <strong>Privacy Amplification</strong> is an n-entry binary vector in <MathTex tex="\{0,1\}^n" />.
        </p>
      }
      pictureFirst={
        <div className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <label className="space-y-1">
              <div className="flex justify-between text-xs font-medium text-slate-700">
                <span>x component</span><span className="font-mono font-semibold text-sky-800">{vx.toFixed(2)}</span>
              </div>
              <input type="range" min={-1} max={1} step={0.1} value={vx} onChange={(e) => setVx(Number(e.target.value))} className="w-full accent-sky-700 cursor-pointer" />
            </label>
            <label className="space-y-1">
              <div className="flex justify-between text-xs font-medium text-slate-700">
                <span>y component</span><span className="font-mono font-semibold text-indigo-700">{vy.toFixed(2)}</span>
              </div>
              <input type="range" min={-1} max={1} step={0.1} value={vy} onChange={(e) => setVy(Number(e.target.value))} className="w-full accent-indigo-700 cursor-pointer" />
            </label>
          </div>

          <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-4 flex flex-col sm:flex-row items-center justify-center gap-6">
            <svg viewBox="0 0 200 200" className="w-44 h-44 shrink-0" role="img" aria-label="2D vector arrow plotted against the unit circle">
              <line x1="100" y1="12" x2="100" y2="188" stroke="#cbd5e1" strokeWidth="1.2" />
              <line x1="12" y1="100" x2="188" y2="100" stroke="#cbd5e1" strokeWidth="1.2" />
              <circle cx="100" cy="100" r="68" fill="none" stroke="#94a3b8" strokeDasharray="4 4" strokeWidth="1.5" />
              <line x1="100" y1="100" x2={100 + vx * 68} y2={100 - vy * 68} stroke="#4338ca" strokeWidth="3.5" strokeLinecap="round" />
              <circle cx={100 + vx * 68} cy={100 - vy * 68} r="5.5" fill="#4338ca" />
            </svg>
            <div className="text-xs font-mono space-y-1.5 text-slate-700">
              <div>v = [{vx.toFixed(2)}, {vy.toFixed(2)}]ᵀ</div>
              <div>‖v‖ = <strong>{norm.toFixed(3)}</strong></div>
              <div className={Math.abs(norm - 1) < 0.03 ? 'text-emerald-800 font-semibold' : 'text-amber-800'}>
                {Math.abs(norm - 1) < 0.03 ? 'On unit circle! Valid qubit length.' : 'Tip: aim for the dashed circle (‖v‖ = 1).'}
              </div>
            </div>
          </div>
        </div>
      }
      displayFormulasTex={[
        '\\vec{v} = \\begin{pmatrix} v_1 \\\\ v_2 \\end{pmatrix}, \\qquad \\|\\vec{v}\\| = \\sqrt{v_1^2 + v_2^2}',
        '\\hat{v} = \\frac{\\vec{v}}{\\|\\vec{v}\\|} \\quad (\\text{unit vector: } \\|\\hat{v}\\| = 1)',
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
          <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-4 space-y-2">
            <div className="text-xs text-slate-700">Comparing <MathTex tex="v_1^2 + v_2^2" /> against the required qubit total <strong>1.00</strong>:</div>
            <div className="h-5 rounded bg-slate-200 overflow-hidden flex">
              <div className="bg-sky-600 h-full" style={{ width: `${Math.min(100, (vx * vx / Math.max(1, norm * norm)) * 100)}%` }} />
              <div className="bg-indigo-600 h-full" style={{ width: `${Math.min(100, (vy * vy / Math.max(1, norm * norm)) * 100)}%` }} />
            </div>
            <div className="flex justify-between text-xs font-mono text-slate-600">
              <span>x² = {(vx * vx).toFixed(2)}</span>
              <span>y² = {(vy * vy).toFixed(2)}</span>
              <strong>sum = {(norm * norm).toFixed(2)}</strong>
            </div>
          </div>
          <p className="text-xs text-slate-600"><strong>Notice:</strong> Move the sliders until <code className="font-mono">x² + y² = 1.00</code> — the squared components are literally probabilities!</p>
        </div>
      }
      codeLab={
        <LessonCodeLab
          title="Vector norm & normalizer"
          description="Compute Pythagorean length and unit-normalized coordinates."
          cppCode={CPP_CODE}
          jsCode={JS_CODE}
          controls={
            <div className="flex flex-wrap gap-4">
              <label className="space-y-1"><span className="text-xs font-medium text-slate-700 block">x</span><input type="number" step={0.5} value={labX} onChange={(e) => setLabX(Number(e.target.value) || 0)} className="w-24 px-3 py-2 rounded-lg border border-slate-300 bg-white font-mono text-sm" /></label>
              <label className="space-y-1"><span className="text-xs font-medium text-slate-700 block">y</span><input type="number" step={0.5} value={labY} onChange={(e) => setLabY(Number(e.target.value) || 0)} className="w-24 px-3 py-2 rounded-lg border border-slate-300 bg-white font-mono text-sm" /></label>
            </div>
          }
          outputs={[
            { label: 'Length ‖v‖', value: labNorm.toFixed(3), tone: 'good' },
            { label: 'Unit x̂', value: labNorm > 0 ? (labX / labNorm).toFixed(3) : '0.000' },
            { label: 'Unit ŷ', value: labNorm > 0 ? (labY / labNorm).toFixed(3) : '0.000' },
            { label: 'x̂² + ŷ²', value: labNorm > 0 ? '1.000' : '0.000' },
          ]}
          verificationNote="Try (3, 4) → length 5, unit vector (0.600, 0.800)."
        />
      }
      quiz={<LessonQuiz questions={QUIZ_QUESTIONS} bestScore={props.bestQuizScore} onComplete={(score) => props.onQuizComplete(props.conceptId, score)} />}
    />
  );
}
