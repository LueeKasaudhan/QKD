import { useState } from 'react';
import { ArrowLeft, ArrowRight, RotateCcw } from 'lucide-react';
import { LessonCodeLab } from '../LessonCodeLab';
import { LessonQuiz, QuizQuestion } from '../LessonQuiz';
import { MathLessonShell, SymbolTableRow } from '../MathLessonShell';
import { MathTex } from '../MathTex';
import { LessonComponentProps } from './XorParityLesson';

const SYMBOL_ROWS: SymbolTableRow[] = [
  { symbolTex: 'U^\\dagger U = I', sayIt: 'unitary condition', meaning: 'Conjugate transpose U† is the exact inverse of U — gates are reversible and keep |α|²+|β|²=1!', example: 'H†H = I, X†X = I' },
  { symbolTex: 'X, Y, Z', sayIt: 'Pauli gates', meaning: '180° rotations around the X (bit flip), Y, and Z (phase flip) axes.', example: 'X|0⟩ = |1⟩' },
  { symbolTex: 'H', sayIt: 'Hadamard gate', meaning: 'Maps |0⟩→|+⟩ and |1⟩→|−⟩ (and reverses itself).', example: 'H·H = I' },
  { symbolTex: '\\text{CNOT}', sayIt: 'controlled-NOT', meaning: '2-qubit gate: flips target qubit iff control qubit is |1⟩.', example: '|10⟩ → |11⟩' },
];

const WORKED_STEPS = [
  { label: 'Apply H to qubit 0 of |00⟩', expr: '(H \\otimes I)|00\\rangle = \\frac{|00\\rangle + |10\\rangle}{\\sqrt{2}}', note: 'Qubit 0 enters superposition; qubit 1 stays |0⟩.' },
  { label: 'Apply CNOT (control q₀, target q₁)', expr: '\\text{CNOT}\\left(\\frac{|00\\rangle + |10\\rangle}{\\sqrt{2}}\\right) = \\frac{|00\\rangle + |11\\rangle}{\\sqrt{2}} = |\\Phi^+\\rangle', note: '|00⟩ stays |00⟩, while |10⟩ flips its target to |11⟩ — instant entanglement!' },
];

const QUIZ_QUESTIONS: QuizQuestion[] = [
  {
    id: 'ug-1',
    prompt: 'What does U†U = I guarantee for every quantum gate U?',
    options: [
      { label: 'It is reversible and preserves total probability = 100%', isCorrect: true, explanation: 'Correct! Every valid quantum gate rotates the statevector without stretching or shrinking it.' },
      { label: 'It always produces 50/50 measurement odds', explanation: 'Gates like X and Z are unitary yet keep |0⟩ at 100% probability.' },
    ],
  },
  {
    id: 'ug-2',
    prompt: 'What does CNOT do to the 2-qubit state |10⟩ (control q₀ = 1, target q₁ = 0)?',
    options: [
      { label: '|11⟩', isCorrect: true, explanation: 'Correct! Because control q₀ is 1, the target flips from 0 to 1.' },
      { label: '|00⟩', explanation: 'CNOT never flips the control qubit.' },
      { label: '|10⟩', explanation: 'It only leaves |10⟩ unchanged if control is 0.' },
    ],
  },
  {
    id: 'ug-3',
    prompt: 'Which gate leaves |0⟩ unchanged and multiplies |1⟩ by −1?',
    options: [
      { label: 'Pauli-Z', isCorrect: true, explanation: 'Correct! Z = [[1, 0], [0, −1]] flips only the phase of |1⟩.' },
      { label: 'Pauli-X', explanation: 'X swaps |0⟩ and |1⟩.' },
    ],
  },
];

const GATE_INFO = {
  X: { tex: 'X = \\begin{pmatrix}0&1\\\\1&0\\end{pmatrix}', action: 'X|0⟩ = |1⟩, X|1⟩ = |0⟩ (bit flip)' },
  H: { tex: 'H = \\frac{1}{\\sqrt{2}}\\begin{pmatrix}1&1\\\\1&-1\\end{pmatrix}', action: 'H|0⟩ = |+⟩, H|1⟩ = |−⟩ (superposition)' },
  Z: { tex: 'Z = \\begin{pmatrix}1&0\\\\0&-1\\end{pmatrix}', action: 'Z|0⟩ = |0⟩, Z|1⟩ = −|1⟩ (phase flip)' },
  CNOT: { tex: '\\text{CNOT} = \\begin{pmatrix}1&0&0&0\\\\0&1&0&0\\\\0&0&0&1\\\\0&0&1&0\\end{pmatrix}', action: 'Flips target iff control = 1' },
};

const CPP_CODE = `// Apply CNOT (control q0, target q1) on a 4-entry state [00, 01, 10, 11]
void applyCNOT(double state[4]) {
    std::swap(state[2], state[3]); // swaps |10> and |11>
}`;

const JS_CODE = `function applyCNOT(state) {
  return [state[0], state[1], state[3], state[2]];
}`;

export function UnitaryGatesLesson(props: LessonComponentProps) {
  const [selected, setSelected] = useState<keyof typeof GATE_INFO>('H');
  const [workStep, setWorkStep] = useState(0);
  const [cnotCtrl, setCnotCtrl] = useState(1);
  const [cnotTarg, setCnotTarg] = useState(0);
  const cnotOutTarg = cnotCtrl === 1 ? cnotTarg ^ 1 : cnotTarg;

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
          Every clickable block in the <strong>Quantum Circuits</strong> simulator (<strong>X, Y, Z, H, S, T, CNOT</strong>) is a unitary matrix that rotates or entangles qubits without losing probability.
        </p>
      }
      pictureFirst={
        <div className="space-y-4">
          <div className="flex flex-wrap gap-2 text-xs">
            {(Object.keys(GATE_INFO) as (keyof typeof GATE_INFO)[]).map((g) => (
              <button key={g} type="button" onClick={() => setSelected(g)} className={`px-3.5 py-2 rounded-lg border font-mono font-semibold cursor-pointer ${selected === g ? 'bg-violet-700 border-violet-700 text-white' : 'bg-white border-slate-200'}`}>{g}</button>
            ))}
          </div>
          <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 space-y-2 text-center">
            <MathTex tex={GATE_INFO[selected].tex} display className="text-slate-900" />
            <div className="text-xs font-mono text-violet-900 font-semibold">{GATE_INFO[selected].action}</div>
          </div>
        </div>
      }
      displayFormulasTex={[
        'U^\\dagger U = I \\implies \\|U|\\psi\\rangle\\| = \\||\\psi\\rangle\\| = 1',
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
        <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-4 space-y-2 text-xs">
          <div className="font-semibold text-slate-800">CNOT truth table interactive toggle:</div>
          <div className="flex flex-wrap items-center gap-3 font-mono">
            <button type="button" onClick={() => setCnotCtrl((c) => c ^ 1)} className="px-3 py-1.5 rounded-lg border bg-white cursor-pointer">Control q₀: <strong>{cnotCtrl}</strong></button>
            <button type="button" onClick={() => setCnotTarg((t) => t ^ 1)} className="px-3 py-1.5 rounded-lg border bg-white cursor-pointer">Target q₁: <strong>{cnotTarg}</strong></button>
            <span className="text-violet-900 font-bold">→ Output: |{cnotCtrl}{cnotOutTarg}⟩</span>
          </div>
          <p className="text-slate-600"><strong>Notice:</strong> Target simply computes <code className="font-mono">q₁ ⊕ q₀</code> (quantum XOR)!</p>
        </div>
      }
      codeLab={
        <LessonCodeLab
          title="CNOT swaps |10⟩ and |11⟩"
          description="Matches src/algorithms/quantum.ts CNOT execution directly."
          cppCode={CPP_CODE}
          jsCode={JS_CODE}
          controls={<div className="text-xs text-slate-600">Input basis state: <strong className="font-mono">|{cnotCtrl}{cnotTarg}⟩</strong></div>}
          outputs={[
            { label: 'Input', value: `|${cnotCtrl}${cnotTarg}⟩` },
            { label: 'Output', value: `|${cnotCtrl}${cnotOutTarg}⟩`, tone: 'good' },
            { label: 'Target flipped?', value: cnotCtrl === 1 ? 'Yes' : 'No' },
            { label: 'Reversible?', value: 'Yes (CNOT² = I)', tone: 'good' },
          ]}
          verificationNote="Apply CNOT twice to any state to get the exact original state back."
        />
      }
      quiz={<LessonQuiz questions={QUIZ_QUESTIONS} bestScore={props.bestQuizScore} onComplete={(score) => props.onQuizComplete(props.conceptId, score)} />}
    />
  );
}
