import { useState } from 'react';
import { ArrowLeft, ArrowRight, RotateCcw } from 'lucide-react';
import { cpxAbsSq, innerProductCpx } from '../../../math/core';
import { LessonCodeLab } from '../LessonCodeLab';
import { LessonQuiz, QuizQuestion } from '../LessonQuiz';
import { MathLessonShell, SymbolTableRow } from '../MathLessonShell';
import { MathTex } from '../MathTex';
import { LessonComponentProps } from './XorParityLesson';

const SYMBOL_ROWS: SymbolTableRow[] = [
  { symbolTex: 'Z\\text{ basis } (+)', sayIt: 'Z (rectilinear) basis', meaning: '{|0⟩, |1⟩} — BB84 horizontal → (0) and vertical ↑ (1).', example: 'θ=0°, 180°' },
  { symbolTex: 'X\\text{ basis } (\\times)', sayIt: 'X (diagonal) basis', meaning: '{|+⟩, |−⟩} — equal blends with + or − relative sign.', example: '(|0⟩±|1⟩)/√2' },
  { symbolTex: 'Y\\text{ basis}', sayIt: 'Y (circular) basis', meaning: '{|+i⟩, |−i⟩} — equal blends with +i or −i phase.', example: '(|0⟩±i|1⟩)/√2' },
];

const S2 = 1 / Math.SQRT2;
const ALL_STATES = {
  '|0⟩': { basis: 'Z', bit: 0, vec: [{ re: 1, im: 0 }, { re: 0, im: 0 }], icon: '→' },
  '|1⟩': { basis: 'Z', bit: 1, vec: [{ re: 0, im: 0 }, { re: 1, im: 0 }], icon: '↑' },
  '|+⟩': { basis: 'X', bit: 0, vec: [{ re: S2, im: 0 }, { re: S2, im: 0 }], icon: '↗' },
  '|−⟩': { basis: 'X', bit: 1, vec: [{ re: S2, im: 0 }, { re: -S2, im: 0 }], icon: '↖' },
  '|+i⟩': { basis: 'Y', bit: 0, vec: [{ re: S2, im: 0 }, { re: 0, im: S2 }], icon: '↻' },
  '|−i⟩': { basis: 'Y', bit: 1, vec: [{ re: S2, im: 0 }, { re: 0, im: -S2 }], icon: '↺' },
};

const WORKED_STEPS = [
  { label: 'Alice prepares bit 0 in the X basis: |+⟩', expr: '|+\\rangle = \\frac{|0\\rangle + |1\\rangle}{\\sqrt{2}}', note: 'One diagonal ↗ photon.' },
  { label: 'Bob measures in the SAME X basis', expr: '|\\langle + \\mid + \\rangle|^2 = 100\\%, \\qquad |\\langle - \\mid + \\rangle|^2 = 0\\%', note: 'Exact deterministic readout: bit 0!' },
  { label: 'Bob measures in the WRONG Z basis', expr: '|\\langle 0 \\mid + \\rangle|^2 = 50\\%, \\qquad |\\langle 1 \\mid + \\rangle|^2 = 50\\%', note: 'Pure random coin flip — BB84 throws this bit away during sifting!' },
];

const QUIZ_QUESTIONS: QuizQuestion[] = [
  {
    id: 'bz-1',
    prompt: 'What is the ONLY difference between |+⟩ and |−⟩?',
    options: [
      { label: 'The relative phase sign (+ vs −) between |0⟩ and |1⟩', isCorrect: true, explanation: 'Correct! Both give 50/50 in Z, yet they are orthogonal (100% distinct) in the X basis!' },
      { label: 'Their Z-basis probabilities', explanation: 'Both |+⟩ and |−⟩ give 50% |0⟩ and 50% |1⟩ in the Z basis.' },
    ],
  },
  {
    id: 'bz-2',
    prompt: 'Which gate converts |0⟩ ↔ |+⟩ and |1⟩ ↔ |−⟩?',
    options: [
      { label: 'Hadamard gate (H)', isCorrect: true, explanation: 'Correct! H swaps the Z and X bases cleanly.' },
      { label: 'Pauli-X gate (X)', explanation: 'X swaps |0⟩ ↔ |1⟩ inside the Z basis.' },
    ],
  },
  {
    id: 'bz-3',
    prompt: 'If Eve measures |+i⟩ in the X basis, what are the probabilities of |+⟩ and |−⟩?',
    options: [
      { label: '50% / 50%', isCorrect: true, explanation: 'Correct! Z, X, and Y are mutually unbiased — measuring any state in a different basis always yields 50/50.' },
      { label: '100% / 0%', explanation: 'That only happens when measuring in the matching Y basis.' },
    ],
  },
];

const CPP_CODE = `// Overlap squared between Z and X bases is always 0.5
double basisMatchProb(char aliceBasis, char bobBasis) {
    return (aliceBasis == bobBasis) ? 1.0 : 0.5;
}`;

const JS_CODE = `function basisMatchProb(aliceBasis, bobBasis) {
  return aliceBasis === bobBasis ? 1.0 : 0.5;
}`;

export function BasesZxLesson(props: LessonComponentProps) {
  const [prep, setPrep] = useState<keyof typeof ALL_STATES>('|+⟩');
  const [measBasis, setMeasBasis] = useState<'Z' | 'X' | 'Y'>('Z');
  const st = ALL_STATES[prep];
  const m0 = measBasis === 'Z' ? ALL_STATES['|0⟩'] : measBasis === 'X' ? ALL_STATES['|+⟩'] : ALL_STATES['|+i⟩'];
  const m1 = measBasis === 'Z' ? ALL_STATES['|1⟩'] : measBasis === 'X' ? ALL_STATES['|−⟩'] : ALL_STATES['|−i⟩'];
  const p0 = cpxAbsSq(innerProductCpx(m0.vec, st.vec));
  const p1 = cpxAbsSq(innerProductCpx(m1.vec, st.vec));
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
          <strong>BB84</strong> encodes bits randomly in the <strong>Z (+)</strong> or <strong>X (×)</strong> basis. <strong>Quantum Circuits</strong> also includes the <strong>Y</strong> basis via S and Y gates.
        </p>
      }
      pictureFirst={
        <div className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
            <div className="space-y-1.5">
              <span className="font-semibold text-slate-700 block">Alice prepares state:</span>
              <div className="flex flex-wrap gap-1.5">
                {(Object.keys(ALL_STATES) as (keyof typeof ALL_STATES)[]).map((k) => (
                  <button key={k} type="button" onClick={() => setPrep(k)} className={`px-2.5 py-1 rounded-lg border font-mono cursor-pointer ${prep === k ? 'bg-violet-700 border-violet-700 text-white' : 'bg-white border-slate-200'}`}>{ALL_STATES[k].icon} {k}</button>
                ))}
              </div>
            </div>
            <div className="space-y-1.5">
              <span className="font-semibold text-slate-700 block">Bob measures in basis:</span>
              <div className="flex gap-1.5">
                {(['Z', 'X', 'Y'] as const).map((b) => (
                  <button key={b} type="button" onClick={() => setMeasBasis(b)} className={`px-3.5 py-1 rounded-lg border font-mono font-semibold cursor-pointer ${measBasis === b ? 'bg-sky-700 border-sky-700 text-white' : 'bg-white border-slate-200'}`}>{b}</button>
                ))}
              </div>
            </div>
          </div>

          <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 space-y-2 text-xs">
            <div className="flex justify-between font-mono">
              <span>Outcome 0 ({measBasis === 'Z' ? '|0⟩' : measBasis === 'X' ? '|+⟩' : '|+i⟩'}): <strong>{(p0 * 100).toFixed(0)}%</strong></span>
              <span>Outcome 1 ({measBasis === 'Z' ? '|1⟩' : measBasis === 'X' ? '|−⟩' : '|−i⟩'}): <strong>{(p1 * 100).toFixed(0)}%</strong></span>
            </div>
            <div className="h-5 rounded bg-slate-200 overflow-hidden flex">
              <div className="bg-sky-700 h-full" style={{ width: `${p0 * 100}%` }} />
              <div className="bg-violet-700 h-full" style={{ width: `${p1 * 100}%` }} />
            </div>
            <div className={st.basis === measBasis ? 'text-emerald-800 font-semibold' : 'text-amber-800 font-semibold'}>
              {st.basis === measBasis ? `Basis MATCH (${st.basis} = ${measBasis}) → 100% reliable bit ${st.bit}!` : `Basis MISMATCH (${st.basis} ≠ ${measBasis}) → pure 50/50 randomness!`}
            </div>
          </div>
        </div>
      }
      displayFormulasTex={[
        '|+\\rangle = \\frac{|0\\rangle + |1\\rangle}{\\sqrt{2}}, \\quad |-\\rangle = \\frac{|0\\rangle - |1\\rangle}{\\sqrt{2}}, \\quad |\\pm i\\rangle = \\frac{|0\\rangle \\pm i|1\\rangle}{\\sqrt{2}}',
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
        <p className="text-xs text-slate-600">
          Use the 6 prepared states × 3 measurement bases in Section 2 to test every pair — notice that <strong>every cross-basis measurement</strong> across Z, X, and Y hits exactly <strong>50% / 50%</strong>!
        </p>
      }
      codeLab={
        <LessonCodeLab
          title="Mutually unbiased basis check"
          description="Exact probability match rule used across BB84 sifting and Eve interception."
          cppCode={CPP_CODE}
          jsCode={JS_CODE}
          controls={<div className="text-xs text-slate-600">Alice basis: <strong>{st.basis}</strong> · Bob basis: <strong>{measBasis}</strong></div>}
          outputs={[
            { label: 'Alice state', value: prep },
            { label: 'Bases match?', value: st.basis === measBasis ? 'Yes' : 'No', tone: st.basis === measBasis ? 'good' : 'warn' },
            { label: 'P(outcome 0)', value: `${(p0 * 100).toFixed(0)}%` },
            { label: 'P(outcome 1)', value: `${(p1 * 100).toFixed(0)}%` },
          ]}
          verificationNote="Matches BB84’s exact 4-state (+ and ×) sifting logic in src/algorithms/bb84.ts."
        />
      }
      quiz={<LessonQuiz questions={QUIZ_QUESTIONS} bestScore={props.bestQuizScore} onComplete={(score) => props.onQuizComplete(props.conceptId, score)} />}
    />
  );
}
