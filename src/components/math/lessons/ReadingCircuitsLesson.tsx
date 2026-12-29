import { useMemo, useState } from 'react';
import { ArrowLeft, ArrowRight, RotateCcw } from 'lucide-react';
import { CircuitOp, runQuantumCircuit } from '../../../algorithms/quantum';
import { LessonCodeLab } from '../LessonCodeLab';
import { LessonQuiz, QuizQuestion } from '../LessonQuiz';
import { MathLessonShell, SymbolTableRow } from '../MathLessonShell';
import { MathTex } from '../MathTex';
import { LessonComponentProps } from './XorParityLesson';

const SYMBOL_ROWS: SymbolTableRow[] = [
  { symbolTex: 'q_0, q_1', sayIt: 'qubit wires', meaning: 'Horizontal lines read left-to-right representing time passing for each qubit.', example: 'starts in |00⟩' },
  { symbolTex: '[H], [X], [Z]', sayIt: 'single-qubit gate boxes', meaning: 'Apply that 2×2 matrix to that qubit wire (leaving others unchanged).', example: 'H on q₀' },
  { symbolTex: '\\bullet\\!\\!\\!—\\!\\!\\!\\oplus', sayIt: 'CNOT symbol', meaning: 'Solid dot = control wire; circled plus ⊕ = target wire that flips when control is 1.', example: 'creates |Φ⁺⟩' },
];

const BELL_OPS: CircuitOp[] = [
  { id: 'op1', gate: 'H', target: 0 },
  { id: 'op2', gate: 'CNOT', control: 0, target: 1 },
];

const QUIZ_QUESTIONS: QuizQuestion[] = [
  {
    id: 'rc-1',
    prompt: 'In what direction do you read a quantum circuit diagram?',
    options: [
      { label: 'Left to right (time flows right)', isCorrect: true, explanation: 'Correct! Wait — when multiplying matrices, the leftmost gate acts first on |ψ⟩: (U₂·U₁)|ψ⟩.' },
      { label: 'Right to left', explanation: 'In matrix algebra U₂U₁|ψ⟩, U₁ is on the right, but on a circuit wire time runs left to right.' },
    ],
  },
  {
    id: 'rc-2',
    prompt: 'On a CNOT wire symbol •—⊕, what does the solid dot (•) mark?',
    options: [
      { label: 'The control qubit', isCorrect: true, explanation: 'Correct! The solid dot controls whether the ⊕ target qubit flips.' },
      { label: 'A measurement gate', explanation: 'Measurement is drawn as a dial/meter box, not a solid dot.' },
    ],
  },
  {
    id: 'rc-3',
    prompt: 'What 2-qubit state does [H on q₀] → [CNOT q₀→q₁] produce starting from |00⟩?',
    options: [
      { label: '(|00⟩ + |11⟩)/√2 (Bell state |Φ⁺⟩)', isCorrect: true, explanation: 'Correct! 50% |00⟩ and 50% |11⟩, never |01⟩ or |10⟩.' },
      { label: '(|00⟩ + |01⟩ + |10⟩ + |11⟩)/2', explanation: 'That comes from putting H on BOTH q₀ and q₁ without CNOT.' },
    ],
  },
];

const CPP_CODE = `// Bell state circuit on 2 qubits:
// 1. Start in |00>
// 2. Apply H to qubit 0
// 3. Apply CNOT (control=0, target=1)`;

const JS_CODE = `const steps = runQuantumCircuit(2, [
  { id: 'h0', gate: 'H', target: 0 },
  { id: 'cx', gate: 'CNOT', control: 0, target: 1 },
]);`;

export function ReadingCircuitsLesson(props: LessonComponentProps) {
  const steps = useMemo(() => runQuantumCircuit(2, BELL_OPS), []);
  const [stepIdx, setStepIdx] = useState(0);
  const current = steps[Math.min(stepIdx, steps.length - 1)];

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
          Now you can read every wire, gate box, and control dot in the <strong>Quantum Circuits</strong> simulator — and match each step directly to the exact matrix multiply running behind it!
        </p>
      }
      pictureFirst={
        <div className="space-y-4">
          <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 overflow-x-auto">
            <svg viewBox="0 0 460 130" className="w-full max-w-md mx-auto h-auto" role="img" aria-label="2-qubit Bell state circuit diagram with H on q0 followed by CNOT">
              {/* Wires */}
              <line x1="60" y1="38" x2="400" y2="38" stroke="#475569" strokeWidth="2.5" />
              <line x1="60" y1="92" x2="400" y2="92" stroke="#475569" strokeWidth="2.5" />
              <text x="16" y="42" className="fill-slate-800 text-xs font-mono font-bold">q₀ |0⟩</text>
              <text x="16" y="96" className="fill-slate-800 text-xs font-mono font-bold">q₁ |0⟩</text>

              {/* Step highlight band */}
              {stepIdx > 0 && (
                <rect
                  x={stepIdx === 1 ? 140 : 258}
                  y="14"
                  width="64"
                  height="104"
                  rx="8"
                  fill="#ede9fe"
                  stroke="#7c3aed"
                  strokeDasharray="4 3"
                />
              )}

              {/* H gate */}
              <rect x="150" y="18" width="44" height="40" rx="6" fill={stepIdx === 1 ? '#6d28d9' : '#ffffff'} stroke="#6d28d9" strokeWidth="2" />
              <text x="172" y="44" textAnchor="middle" className={`font-mono font-bold text-sm ${stepIdx === 1 ? 'fill-white' : 'fill-violet-900'}`}>H</text>

              {/* CNOT gate */}
              <line x1="290" y1="38" x2="290" y2="106" stroke="#0369a1" strokeWidth="2.5" />
              <circle cx="290" cy="38" r="7" fill="#0369a1" />
              <circle cx="290" cy="92" r="14" fill={stepIdx === 2 ? '#0369a1' : '#ffffff'} stroke="#0369a1" strokeWidth="2.5" />
              <line x1="281" y1="92" x2="299" y2="92" stroke={stepIdx === 2 ? '#ffffff' : '#0369a1'} strokeWidth="2.5" />
              <line x1="290" y1="83" x2="290" y2="101" stroke={stepIdx === 2 ? '#ffffff' : '#0369a1'} strokeWidth="2.5" />

              <text x="410" y="42" className="fill-slate-500 text-xs font-mono">out</text>
              <text x="410" y="96" className="fill-slate-500 text-xs font-mono">out</text>
            </svg>
          </div>
          <div className="flex flex-wrap gap-2 justify-center">
            {steps.map((s, idx) => (
              <button key={idx} type="button" onClick={() => setStepIdx(idx)} className={`px-3 py-1.5 rounded-lg border text-xs font-semibold cursor-pointer ${stepIdx === idx ? 'bg-violet-700 border-violet-700 text-white' : 'bg-white border-slate-200 text-slate-700'}`}>
                {idx === 0 ? 'Start |00⟩' : idx === 1 ? 'After H' : 'After CNOT'}
              </button>
            ))}
          </div>
        </div>
      }
      displayFormulasTex={[
        '|\\psi_{\\text{final}}\\rangle = \\text{CNOT}\\,(H \\otimes I)\\,|00\\rangle = \\frac{|00\\rangle + |11\\rangle}{\\sqrt{2}}',
      ]}
      formulaNote="Careful with order: left-to-right on a wire equals right-to-left in matrix multiplication!"
      symbolRows={SYMBOL_ROWS}
      workedExample={
        <div className="space-y-4">
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 font-mono text-xs">
            {current.amplitudes.map((amp) => (
              <div key={amp.label} className={`rounded-xl border p-3 text-center ${amp.prob > 0.01 ? 'bg-violet-50 border-violet-300 text-violet-950 font-bold' : 'bg-white border-slate-200 text-slate-400'}`}>
                <div>{amp.label}</div>
                <div className="text-sm mt-0.5">{(amp.prob * 100).toFixed(0)}%</div>
              </div>
            ))}
          </div>
          <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 text-xs text-slate-700">
            <strong>Step {stepIdx + 1} of {steps.length}:</strong> {current.appliedOp ? `Applied ${current.appliedOp.gate} gate.` : 'Initialized both qubits to |00⟩.'} Entangled: <strong>{current.isEntangled ? 'Yes!' : 'No'}</strong>
          </div>
          <div className="flex flex-wrap gap-2">
            <button type="button" onClick={() => setStepIdx((s) => Math.max(0, s - 1))} disabled={stepIdx === 0} className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium rounded-lg border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 disabled:opacity-40 cursor-pointer disabled:cursor-not-allowed"><ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />Back</button>
            <button type="button" onClick={() => setStepIdx((s) => Math.min(steps.length - 1, s + 1))} disabled={stepIdx === steps.length - 1} className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold rounded-lg bg-slate-900 text-white hover:bg-slate-800 disabled:opacity-40 cursor-pointer disabled:cursor-not-allowed">Next<ArrowRight className="w-3.5 h-3.5" aria-hidden="true" /></button>
            <button type="button" onClick={() => setStepIdx(0)} className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium rounded-lg border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 cursor-pointer"><RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />Reset</button>
          </div>
        </div>
      }
      graphLab={
        <div className="space-y-2 text-xs">
          {current.amplitudes.map((amp) => (
            <div key={amp.label} className="flex items-center gap-2 font-mono">
              <span className="w-12">{amp.label}</span>
              <div className="flex-1 h-4 rounded bg-slate-200 overflow-hidden"><div className="h-full bg-violet-700 transition-all" style={{ width: `${amp.prob * 100}%` }} /></div>
              <span className="w-12 text-right">{(amp.prob * 100).toFixed(0)}%</span>
            </div>
          ))}
          <p className="text-slate-600 pt-1"><strong>Notice:</strong> After CNOT, all probability locks onto <strong>|00⟩ (50%)</strong> and <strong>|11⟩ (50%)</strong>!</p>
        </div>
      }
      codeLab={
        <LessonCodeLab
          title="Live circuit statevector"
          description="Powered directly by runQuantumCircuit(2, [H, CNOT]) from src/algorithms/quantum.ts."
          cppCode={CPP_CODE}
          jsCode={JS_CODE}
          controls={<div className="text-xs text-slate-600">Viewing circuit step <strong>{stepIdx + 1} / {steps.length}</strong></div>}
          outputs={current.amplitudes.map((a) => ({
            label: a.label,
            value: `${(a.prob * 100).toFixed(0)}%`,
            tone: a.prob > 0.01 ? 'good' : 'default',
          }))}
          verificationNote="Matches the Bell State preset in the Quantum Circuits simulator exactly."
        />
      }
      quiz={<LessonQuiz questions={QUIZ_QUESTIONS} bestScore={props.bestQuizScore} onComplete={(score) => props.onQuizComplete(props.conceptId, score)} />}
    />
  );
}
