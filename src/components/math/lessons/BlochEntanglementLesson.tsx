import { useState } from 'react';
import { ArrowLeft, ArrowRight, RotateCcw } from 'lucide-react';
import { blochFromAngles, reducedBlochRadiusQ0 } from '../../../math/core';
import { LessonCodeLab } from '../LessonCodeLab';
import { LessonQuiz, QuizQuestion } from '../LessonQuiz';
import { MathLessonShell, SymbolTableRow } from '../MathLessonShell';
import { MathTex } from '../MathTex';
import { LessonComponentProps } from './XorParityLesson';

const SYMBOL_ROWS: SymbolTableRow[] = [
  { symbolTex: '(x, y, z)', sayIt: 'Bloch vector', meaning: '3D arrow coordinates of a single qubit: |0⟩ is north pole (0,0,1), |1⟩ is south pole (0,0,−1).', example: '|+⟩ = (1, 0, 0)' },
  { symbolTex: '|r|', sayIt: 'Bloch radius (purity)', meaning: 'Equals 1 for pure separable qubits; shrinks to 0 when maximally entangled!', example: 'Bell |Φ⁺⟩ → |r| = 0' },
  { symbolTex: '|\\Phi^+\\rangle', sayIt: 'Bell state Phi plus', meaning: 'Maximally entangled state (|00⟩ + |11⟩)/√2.', example: 'H then CNOT' },
];

const WORKED_STEPS = [
  { label: 'Take a separable product state |+0⟩ = [0.707, 0, 0.707, 0]ᵀ', expr: '|r| = \\sqrt{x^2 + y^2 + z^2} = 1.00', note: 'Qubit 0 sits cleanly on the surface of the Bloch sphere.' },
  { label: 'Apply CNOT to create Bell state |Φ⁺⟩ = [0.707, 0, 0, 0.707]ᵀ', expr: '\\rho_{00} = 0.5,\\; \\rho_{11} = 0.5,\\; \\rho_{01} = 0 \\implies (x, y, z) = (0, 0, 0)', note: 'Looking at qubit 0 ALONE looks like a completely random 50/50 coin flip — its Bloch arrow shrinks to length |r| = 0!' },
];

const QUIZ_QUESTIONS: QuizQuestion[] = [
  {
    id: 'be-1',
    prompt: 'On the Bloch sphere, where does the state |1⟩ sit?',
    options: [
      { label: 'South pole (0, 0, −1)', isCorrect: true, explanation: 'Correct! |0⟩ is north pole (0, 0, +1) and |1⟩ is south pole (0, 0, −1).' },
      { label: 'Center (0, 0, 0)', explanation: 'The center represents a maximally mixed / entangled single-qubit state.' },
    ],
  },
  {
    id: 'be-2',
    prompt: 'When two qubits enter Bell state |Φ⁺⟩ = (|00⟩ + |11⟩)/√2, what is each individual qubit’s Bloch radius |r|?',
    options: [
      { label: '|r| = 0 (maximally entangled!)', isCorrect: true, explanation: 'Correct! All correlation lives BETWEEN the two qubits, leaving each individual arrow at length 0.' },
      { label: '|r| = 1', explanation: '|r| = 1 only holds for unentangled (separable) pure qubits.' },
    ],
  },
  {
    id: 'be-3',
    prompt: 'If you measure qubit 0 of |Φ⁺⟩ and get 1, what will qubit 1 measure?',
    options: [
      { label: 'Always 1 (100%)', isCorrect: true, explanation: 'Correct! |Φ⁺⟩ only contains |00⟩ and |11⟩.' },
      { label: '50/50 random', explanation: 'Before measuring q₀ it is 50/50; once q₀ is 1, q₁ instantly locks to 1.' },
    ],
  },
];

const S2 = 1 / Math.SQRT2;
const CPP_CODE = `// Reduced Bloch radius for Bell state interpolation:
// a*|00> + b*|10> (separable) vs a*|00> + b*|11> (entangled)
double blochRadius(double x, double y, double z) {
    return std::sqrt(x*x + y*y + z*z);
}`;

const JS_CODE = `function blochRadius(x, y, z) {
  return Math.sqrt(x * x + y * y + z * z);
}`;

export function BlochEntanglementLesson(props: LessonComponentProps) {
  const [thetaDeg, setThetaDeg] = useState(90);
  const [phiDeg, setPhiDeg] = useState(0);
  const bloch = blochFromAngles((thetaDeg * Math.PI) / 180, (phiDeg * Math.PI) / 180);

  // Entanglement slider: 0 = separable |+0>, 1 = Bell |Phi+>
  const [entangleT, setEntangleT] = useState(0);
  const c = Math.cos((entangleT * Math.PI) / 2);
  const s = Math.sin((entangleT * Math.PI) / 2);
  const joint = [
    { re: S2, im: 0 }, // |00>
    { re: 0, im: 0 },  // |01>
    { re: S2 * c, im: 0 }, // |10>
    { re: S2 * s, im: 0 }, // |11>
  ];
  const rInfo = reducedBlochRadiusQ0(joint);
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
          The <strong>Quantum Circuits</strong> simulator plots a live 3D Bloch sphere for every qubit and flags <strong>Entangled</strong> whenever a qubit’s Bloch arrow shrinks below <MathTex tex="|r| = 1" />.
        </p>
      }
      pictureFirst={
        <div className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <label className="space-y-1">
              <div className="flex justify-between text-xs font-medium text-slate-700"><span>Latitude θ</span><span className="font-mono font-semibold text-violet-800">{thetaDeg}°</span></div>
              <input type="range" min={0} max={180} value={thetaDeg} onChange={(e) => setThetaDeg(Number(e.target.value))} className="w-full accent-violet-700 cursor-pointer" />
            </label>
            <label className="space-y-1">
              <div className="flex justify-between text-xs font-medium text-slate-700"><span>Longitude φ</span><span className="font-mono font-semibold text-indigo-800">{phiDeg}°</span></div>
              <input type="range" min={0} max={360} value={phiDeg} onChange={(e) => setPhiDeg(Number(e.target.value))} className="w-full accent-indigo-700 cursor-pointer" />
            </label>
          </div>

          <div className="flex flex-col sm:flex-row items-center justify-center gap-6">
            <svg viewBox="0 0 210 210" className="w-48 h-48 shrink-0" role="img" aria-label="Projected Bloch sphere showing qubit state arrow">
              <circle cx="105" cy="105" r="74" fill="#f8fafc" stroke="#94a3b8" strokeWidth="1.8" />
              <ellipse cx="105" cy="105" rx="74" ry="22" fill="none" stroke="#cbd5e1" strokeDasharray="4 4" strokeWidth="1.4" />
              <line x1="105" y1="22" x2="105" y2="188" stroke="#cbd5e1" strokeWidth="1.2" />
              <text x="105" y="16" textAnchor="middle" className="fill-slate-700 text-xs font-mono font-bold">|0⟩</text>
              <text x="105" y="203" textAnchor="middle" className="fill-slate-700 text-xs font-mono font-bold">|1⟩</text>
              {(() => {
                // Simple orthographic projection
                const px = 105 + (bloch.y * 0.9 - bloch.x * 0.32) * 74;
                const py = 105 - (bloch.z * 0.92 - bloch.x * 0.25) * 74;
                return (
                  <g>
                    <line x1="105" y1="105" x2={px} y2={py} stroke="#6d28d9" strokeWidth="3.5" strokeLinecap="round" />
                    <circle cx={px} cy={py} r="6" fill="#6d28d9" />
                  </g>
                );
              })()}
            </svg>
            <div className="text-xs font-mono space-y-1.5 text-slate-700">
              <div>x = sin θ cos φ = <strong>{bloch.x.toFixed(2)}</strong></div>
              <div>y = sin θ sin φ = <strong>{bloch.y.toFixed(2)}</strong></div>
              <div>z = cos θ = <strong>{bloch.z.toFixed(2)}</strong></div>
              <div className="text-emerald-800 font-semibold pt-1">|r| = 1.00 (pure qubit)</div>
            </div>
          </div>
        </div>
      }
      displayFormulasTex={[
        '(x, y, z) = (\\sin\\theta\\cos\\phi,\\; \\sin\\theta\\sin\\phi,\\; \\cos\\theta), \\qquad |r| = \\sqrt{x^2 + y^2 + z^2}',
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
        <div className="space-y-3">
          <label className="space-y-1 block">
            <div className="flex justify-between text-xs font-medium text-slate-700">
              <span>Morph from separable |+0⟩ → entangled Bell |Φ⁺⟩</span>
              <span className="font-mono font-semibold text-amber-800">radius |r| = {rInfo.radius.toFixed(3)}</span>
            </div>
            <input type="range" min={0} max={1} step={0.05} value={entangleT} onChange={(e) => setEntangleT(Number(e.target.value))} className="w-full accent-amber-600 cursor-pointer" />
          </label>
          <div className="h-5 rounded bg-slate-200 overflow-hidden">
            <div className={`h-full transition-all ${rInfo.radius < 0.2 ? 'bg-rose-600' : rInfo.radius > 0.95 ? 'bg-emerald-600' : 'bg-amber-500'}`} style={{ width: `${rInfo.radius * 100}%` }} />
          </div>
          <p className="text-xs text-slate-600"><strong>Notice:</strong> As entanglement grows, qubit 0’s individual Bloch arrow shrinks straight toward <strong>0</strong>!</p>
        </div>
      }
      codeLab={
        <LessonCodeLab
          title="Reduced Bloch radius"
          description="Computed from the reduced density matrix of qubit 0 (exact same formula as Quantum Circuits)."
          cppCode={CPP_CODE}
          jsCode={JS_CODE}
          controls={<div className="text-xs text-slate-600">Entanglement mix: <strong>{Math.round(entangleT * 100)}%</strong> (slide above).</div>}
          outputs={[
            { label: 'Bloch x', value: rInfo.x.toFixed(3) },
            { label: 'Bloch z', value: rInfo.z.toFixed(3) },
            { label: 'Radius |r|', value: rInfo.radius.toFixed(3), tone: rInfo.radius < 0.99 ? 'warn' : 'good' },
            { label: 'State', value: rInfo.radius > 0.99 ? 'Separable' : rInfo.radius < 0.05 ? 'Max Entangled' : 'Entangled' },
          ]}
          verificationNote="At 0% → |r| = 1.000 (separable). At 100% → |r| = 0.000 (Bell state |Φ⁺⟩)."
        />
      }
      quiz={<LessonQuiz questions={QUIZ_QUESTIONS} bestScore={props.bestQuizScore} onComplete={(score) => props.onQuizComplete(props.conceptId, score)} />}
    />
  );
}
