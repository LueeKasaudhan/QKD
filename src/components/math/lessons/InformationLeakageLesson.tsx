import { useState } from 'react';
import { ArrowLeft, ArrowRight, RotateCcw } from 'lucide-react';
import { binaryEntropy } from '../../../math/core';
import { LessonCodeLab } from '../LessonCodeLab';
import { LessonQuiz, QuizQuestion } from '../LessonQuiz';
import { MathLessonShell, SymbolTableRow } from '../MathLessonShell';
import { MathTex } from '../MathTex';
import { LessonComponentProps } from './XorParityLesson';

const SYMBOL_ROWS: SymbolTableRow[] = [
  {
    symbolTex: 'M',
    sayIt: 'reconciliation transcript',
    meaning: 'Every public parity, syndrome, pre-parity, or check bit shared over the classical channel.',
    example: '1011001…',
  },
  {
    symbolTex: '|M|',
    sayIt: 'cardinality of M',
    meaning: 'Total count of leaked bits — each bit could halve Eve’s list of possible keys.',
    example: '14 bits',
  },
  {
    symbolTex: 'Z\' = (Z, M)',
    sayIt: 'Z prime',
    meaning: 'Eve’s total knowledge after reconciliation: quantum wiretap Z plus public chat M.',
    example: 'wiretap + parities',
  },
  {
    symbolTex: 'n\\,h(Q)',
    sayIt: 'Shannon limit',
    meaning: 'Minimum average bits any error-correction protocol must leak for QBER Q on n bits.',
    example: '100 · h(0.11) ≈ 50 bits',
  },
  {
    symbolTex: 'f_{\\text{EC}}',
    sayIt: 'efficiency factor',
    meaning: 'How many times worse than the Shannon limit a practical protocol leaks (f ≥ 1).',
    example: '1.16 for Cascade',
  },
];

const WORKED_STEPS = [
  {
    label: 'Count Winnow syndrome bits (7-bit block)',
    expr: '3 \\text{ syndrome bits per Hamming}(7,4) \\text{ block}',
    note: 'Alice and Bob compare 3 parity bits over the public channel for each 7-bit block.',
  },
  {
    label: 'Check the optional pre-parity bit',
    expr: '+1 \\text{ bit if pre-parity is sent before Hamming}',
    note: 'In Winnow, sending the overall parity lets you skip noisy syndrome exchanges when it matches.',
  },
  {
    label: 'Add the discarded parity positions',
    expr: '\\text{Discard } \\{1, 2, 4\\} \\implies 3 \\text{ fewer secret bits kept}',
    note: 'Even though those 3 bits sit at positions 1, 2, and 4, Eve saw their parities — Winnow drops them so no stale leak lingers.',
  },
  {
    label: 'Add Cascade & verification tag bits',
    expr: '|M| = m_{\\text{parities}} + m_{\\text{binary search}} + m_{\\text{tags}}',
    note: 'Every single public bit counts toward |M| — both block parities and final equality-check hashes.',
  },
  {
    label: 'Subtract |M| in Privacy Amplification',
    expr: 'H_2(X \\mid Z\' = zm) \\ge H_2(X \\mid Z = z) - |M| - 2s - 2',
    note: 'Cachin’s theorem lets you track reconciliation leakage independently of how Eve attacked the quantum channel!',
  },
];

const QUIZ_QUESTIONS: QuizQuestion[] = [
  {
    id: 'leak-1',
    prompt: 'Every time Alice announces 1 block parity bit publicly, by how much does |M| increase?',
    options: [
      {
        label: 'By 1 bit',
        isCorrect: true,
        explanation: 'Correct! Every single public bit shared during reconciliation adds 1 to |M|.',
      },
      {
        label: 'By 0 bits (parities are not raw key bits)',
        explanation: 'A parity cuts Eve’s valid key candidates in half, so it leaks up to 1 bit.',
      },
      {
        label: 'By k bits (the whole block length)',
        explanation: 'One parity bit only reveals whether the block has an even or odd sum — 1 bit, not k.',
      },
    ],
  },
  {
    id: 'leak-2',
    prompt: 'For n = 100 bits at QBER Q = 11%, roughly what is the theoretical MINIMUM leakage n·h(Q)?',
    options: [
      {
        label: 'About 50 bits',
        isCorrect: true,
        explanation: 'Right! h(0.11) ≈ 0.500, so 100 × 0.500 ≈ 50 bits minimum.',
      },
      {
        label: 'About 11 bits',
        explanation: '11 is only the expected error count — you also need to tell Bob WHERE they are!',
      },
      {
        label: 'About 100 bits',
        explanation: 'At 11% error, Bob already agrees with 89% of Alice’s bits; minimum leakage is ≈ 50 bits.',
      },
    ],
  },
  {
    id: 'leak-3',
    prompt: 'Why does Winnow typically discard bit positions {1, 2, 4} after a Hamming(7,4) pass?',
    options: [
      {
        label: 'They directly exposed the 3 syndrome parity equations to Eve',
        isCorrect: true,
        explanation: 'Exactly! Dropping those 3 parity positions shrinks the block to 4 bits and simplifies leakage accounting.',
      },
      {
        label: 'They are always corrupted by quantum noise',
        explanation: 'Noise can hit any position equally; {1, 2, 4} are dropped because they carry parity leaks.',
      },
      {
        label: 'To double the final key length',
        explanation: 'Discarding bits reduces the string length from 7 to 4 — it removes leaked info.',
      },
    ],
  },
  {
    id: 'leak-4',
    prompt: 'In the two-step distillation model (Ch. 6.1), what does Z′ = (Z, M) represent?',
    options: [
      {
        label: 'Eve’s combined quantum wiretap Z plus public reconciliation transcript M',
        isCorrect: true,
        explanation: 'Spot on! Privacy amplification must eliminate Eve’s info from both Z and M.',
      },
      {
        label: 'Alice’s corrected key minus Bob’s errors',
        explanation: 'The reconciled common key is denoted Ψ (or X), not Z′.',
      },
    ],
  },
];

const CPP_CODE = `#include <cmath>
double shannonMinLeak(int n, double qber) {
    if (qber <= 0.0 || qber >= 1.0) return 0.0;
    double h = -qber * std::log2(qber)
               - (1.0 - qber) * std::log2(1.0 - qber);
    return n * h;
}
int totalLeakage(int parities, int syndromes, int tags) {
    return parities + syndromes + tags;
}`;

const JS_CODE = `function shannonMinLeak(n, qber) {
  if (qber <= 0 || qber >= 1) return 0;
  const h = -qber * Math.log2(qber)
            - (1 - qber) * Math.log2(1 - qber);
  return n * h;
}
function totalLeakage(parities, syndromes, tags) {
  return parities + syndromes + tags;
}`;

export function InformationLeakageLesson(props: LessonComponentProps) {
  const [nBits, setNBits] = useState(64);
  const [qberPct, setQberPct] = useState(11);
  const [effF, setEffF] = useState(1.16);
  const [winnowBlocks, setWinnowBlocks] = useState(4);
  const [cascadeParities, setCascadeParities] = useState(12);
  const [tags, setTags] = useState(4);
  const [workStep, setWorkStep] = useState(0);

  const q = qberPct / 100;
  const minLeak = nBits * binaryEntropy(q);
  const practicalLeak = minLeak * effF;
  const winnowSynLeak = winnowBlocks * 3;
  const countedM = cascadeParities + winnowSynLeak + tags;
  const remainingFraction = Math.max(0, 1 - practicalLeak / nBits);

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
          <strong>BBBSS</strong>, <strong>Cascade</strong>, <strong>Winnow</strong>, and <strong>Privacy Amplification</strong> all chat in public to fix errors. Every public bit you send increases <MathTex tex="|M|" /> — and must be subtracted before you call the final key secret.
        </p>
      }
      pictureFirst={
        <div className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
            <div className="rounded-xl border border-slate-200 bg-slate-50 p-3 space-y-1">
              <div className="font-semibold text-slate-800">1. Before EC</div>
              <p className="text-slate-600">Eve only holds wiretap <MathTex tex="Z" /> from the quantum channel.</p>
              <div className="font-mono text-slate-900 font-semibold">Secret pool: {nBits} bits</div>
            </div>
            <div className="rounded-xl border border-amber-200 bg-amber-50 p-3 space-y-1">
              <div className="font-semibold text-amber-900">2. Public chat M</div>
              <p className="text-amber-800">Parities, syndromes, and check tags fly over the open wire.</p>
              <div className="font-mono text-amber-900 font-semibold">Leaked |M|: {practicalLeak.toFixed(1)} bits</div>
            </div>
            <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-3 space-y-1">
              <div className="font-semibold text-emerald-900">3. After EC</div>
              <p className="text-emerald-800">Eve now knows <MathTex tex="Z' = (Z, M)" />. Privacy amp cleans it up.</p>
              <div className="font-mono text-emerald-900 font-semibold">
                Left: {Math.max(0, nBits - practicalLeak).toFixed(1)} bits
              </div>
            </div>
          </div>

          <div className="space-y-1.5">
            <div className="flex justify-between text-xs text-slate-600">
              <span>Share of key budget consumed by public leakage</span>
              <span className="font-mono font-semibold text-slate-900">
                {((1 - remainingFraction) * 100).toFixed(1)}%
              </span>
            </div>
            <div className="h-5 rounded-lg bg-slate-200 overflow-hidden flex text-xs font-mono font-semibold text-white">
              <div
                className="bg-amber-600 flex items-center justify-center transition-all"
                style={{ width: `${Math.min(100, (practicalLeak / nBits) * 100)}%` }}
              >
                {practicalLeak >= nBits * 0.16 ? '|M|' : ''}
              </div>
              <div
                className="bg-emerald-600 flex items-center justify-center transition-all"
                style={{ width: `${remainingFraction * 100}%` }}
              >
                {remainingFraction >= 0.2 ? 'Remaining' : ''}
              </div>
            </div>
          </div>
        </div>
      }
      displayFormulasTex={[
        'Z\' = (Z, M), \\qquad |M| = \\sum \\text{public bits announced}',
        '\\text{leak}_{\\text{EC}} = f_{\\text{EC}} \\cdot n \\cdot h(Q) \\ge n \\cdot h(Q)',
      ]}
      symbolRows={SYMBOL_ROWS}
      workedExample={
        <div className="space-y-4">
          <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 space-y-2.5">
            <div className="text-xs font-semibold text-emerald-800">
              Step {workStep + 1} of {WORKED_STEPS.length}: {WORKED_STEPS[workStep].label}
            </div>
            <MathTex tex={WORKED_STEPS[workStep].expr} display className="text-slate-900" />
            <p className="text-xs text-slate-600">{WORKED_STEPS[workStep].note}</p>
          </div>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => setWorkStep((s) => Math.max(0, s - 1))}
              disabled={workStep === 0}
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium rounded-lg border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 disabled:opacity-40 cursor-pointer disabled:cursor-not-allowed"
            >
              <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
              Back
            </button>
            <button
              type="button"
              onClick={() => setWorkStep((s) => Math.min(WORKED_STEPS.length - 1, s + 1))}
              disabled={workStep === WORKED_STEPS.length - 1}
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold rounded-lg bg-slate-900 text-white hover:bg-slate-800 disabled:opacity-40 cursor-pointer disabled:cursor-not-allowed"
            >
              Next
              <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={() => setWorkStep(0)}
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium rounded-lg border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
              Reset
            </button>
          </div>
        </div>
      }
      graphLab={
        <div className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <label className="space-y-1 block">
              <div className="flex justify-between text-xs font-medium text-slate-700">
                <span>Sifted length n</span>
                <span className="font-mono font-semibold text-slate-900">{nBits} bits</span>
              </div>
              <input
                type="range"
                min={16}
                max={256}
                step={8}
                value={nBits}
                onChange={(e) => setNBits(Number(e.target.value))}
                className="w-full accent-emerald-700 cursor-pointer"
              />
            </label>
            <label className="space-y-1 block">
              <div className="flex justify-between text-xs font-medium text-slate-700">
                <span>QBER Q</span>
                <span className="font-mono font-semibold text-slate-900">{qberPct}%</span>
              </div>
              <input
                type="range"
                min={0}
                max={25}
                step={1}
                value={qberPct}
                onChange={(e) => setQberPct(Number(e.target.value))}
                className="w-full accent-emerald-700 cursor-pointer"
              />
            </label>
            <label className="space-y-1 block">
              <div className="flex justify-between text-xs font-medium text-slate-700">
                <span>Efficiency f_EC</span>
                <span className="font-mono font-semibold text-slate-900">{effF.toFixed(2)}×</span>
              </div>
              <input
                type="range"
                min={1.0}
                max={1.8}
                step={0.04}
                value={effF}
                onChange={(e) => setEffF(Number(e.target.value))}
                className="w-full accent-emerald-700 cursor-pointer"
              />
            </label>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs font-mono">
            <div className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-2">
              <div className="text-slate-500 font-sans">h(Q)</div>
              <div className="font-semibold text-slate-900">{binaryEntropy(q).toFixed(3)}</div>
            </div>
            <div className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-2">
              <div className="text-slate-500 font-sans">Shannon min</div>
              <div className="font-semibold text-slate-900">{minLeak.toFixed(1)} bits</div>
            </div>
            <div className="rounded-lg border border-amber-200 bg-amber-50 px-3 py-2">
              <div className="text-amber-800 font-sans">Practical leak</div>
              <div className="font-semibold text-amber-900">{practicalLeak.toFixed(1)} bits</div>
            </div>
            <div className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-2">
              <div className="text-slate-500 font-sans">Overhead vs min</div>
              <div className="font-semibold text-slate-900">+{(practicalLeak - minLeak).toFixed(1)} bits</div>
            </div>
          </div>
          <p className="text-xs text-slate-600">
            <strong>Notice:</strong> Doubling Q from 5% to 10% nearly doubles the required leakage because <MathTex tex="h(Q)" /> rises steeply near 0. Assumption: independent, identically distributed bit flips at rate <MathTex tex="Q" />.
          </p>
        </div>
      }
      codeLab={
        <LessonCodeLab
          title="Exact transcript bit counter"
          description="Sum every public bit from Cascade, Winnow, and verification tags."
          cppCode={CPP_CODE}
          jsCode={JS_CODE}
          controls={
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
              <label className="space-y-1">
                <span className="text-slate-700 font-medium">Cascade parity bits</span>
                <input
                  type="number"
                  min={0}
                  max={200}
                  value={cascadeParities}
                  onChange={(e) => setCascadeParities(Math.max(0, Number(e.target.value) || 0))}
                  className="w-full px-2.5 py-1.5 rounded-lg border border-slate-200 bg-white font-mono text-slate-900"
                />
              </label>
              <label className="space-y-1">
                <span className="text-slate-700 font-medium">Winnow 7-bit blocks (×3 syn.)</span>
                <input
                  type="number"
                  min={0}
                  max={100}
                  value={winnowBlocks}
                  onChange={(e) => setWinnowBlocks(Math.max(0, Number(e.target.value) || 0))}
                  className="w-full px-2.5 py-1.5 rounded-lg border border-slate-200 bg-white font-mono text-slate-900"
                />
              </label>
              <label className="space-y-1">
                <span className="text-slate-700 font-medium">Verification tag bits</span>
                <input
                  type="number"
                  min={0}
                  max={128}
                  value={tags}
                  onChange={(e) => setTags(Math.max(0, Number(e.target.value) || 0))}
                  className="w-full px-2.5 py-1.5 rounded-lg border border-slate-200 bg-white font-mono text-slate-900"
                />
              </label>
            </div>
          }
          outputs={[
            { label: 'Winnow syndromes', value: `${winnowSynLeak} bits` },
            { label: 'Exact |M|', value: `${countedM} bits`, tone: 'warn' },
            { label: 'Shannon min n·h(Q)', value: `${minLeak.toFixed(1)} bits` },
            {
              label: 'Vs. Shannon limit',
              value: countedM >= minLeak ? 'At or above min' : 'Below min (lucky run)',
              tone: countedM >= minLeak ? 'good' : 'default',
            },
          ]}
          verificationNote="Matches exact transcript accounting in Ch. 6.1 and our Privacy Amp simulator's |M| input."
        />
      }
      quiz={
        <LessonQuiz
          questions={QUIZ_QUESTIONS}
          bestScore={props.bestQuizScore}
          onComplete={(score) => props.onQuizComplete(props.conceptId, score)}
        />
      }
    />
  );
}
