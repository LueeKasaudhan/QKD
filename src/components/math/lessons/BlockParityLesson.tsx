import { useMemo, useState } from 'react';
import { ArrowLeft, ArrowRight, RotateCcw } from 'lucide-react';
import {
  computeParity,
  hiddenEvenErrorProbability,
  oddErrorProbability,
  parseBits,
} from '../../../math/core';
import { LessonCodeLab } from '../LessonCodeLab';
import { LessonQuiz, QuizQuestion } from '../LessonQuiz';
import { MathLessonShell, SymbolTableRow } from '../MathLessonShell';
import { MathTex } from '../MathTex';
import { LessonComponentProps } from './XorParityLesson';

const SYMBOL_ROWS: SymbolTableRow[] = [
  {
    symbolTex: 'P_A, P_B',
    sayIt: 'Alice / Bob block parity',
    meaning: 'Single parity bit computed by XORing all bits in one block.',
    example: 'P_A = 1, P_B = 1',
  },
  {
    symbolTex: 'P_A \\oplus P_B',
    sayIt: 'parity difference',
    meaning: 'Equals 1 iff the block contains an ODD number of bit errors.',
    example: '1 ⊕ 0 = 1 (odd)',
  },
  {
    symbolTex: 'k',
    sayIt: 'block size k',
    meaning: 'Number of bits grouped together for a single public parity check.',
    example: 'k = 8',
  },
  {
    symbolTex: 'p',
    sayIt: 'bit error rate p',
    meaning: 'Probability each individual bit flipped independently.',
    example: 'p = 0.05 (5%)',
  },
];

const WORKED_ALICE = [1, 0, 1, 1, 0, 0, 1, 0]; // parity = 0
const WORKED_BOB = [1, 1, 1, 1, 0, 1, 1, 0]; // flips at #2 and #6 → parity STILL 0!

const WORKED_STEPS = [
  {
    label: 'Compute Alice’s block parity',
    expr: 'P_A = 1 \\oplus 0 \\oplus 1 \\oplus 1 \\oplus 0 \\oplus 0 \\oplus 1 \\oplus 0 = 0',
    note: 'Alice has four 1s (even) → sends a single public parity bit: 0.',
  },
  {
    label: 'Compute Bob’s block parity (with 2 flips at #2 and #6)',
    expr: 'P_B = 1 \\oplus \\mathbf{1} \\oplus 1 \\oplus 1 \\oplus 0 \\oplus \\mathbf{1} \\oplus 1 \\oplus 0 = 0',
    note: 'Bob has six 1s (still even!) → also gets 0.',
  },
  {
    label: 'Compare the two parities',
    expr: 'P_A \\oplus P_B = 0 \\oplus 0 = 0 \\implies \\text{LOOKS CLEAN!}',
    note: 'The two errors cancelled each other out mod 2. Parity says “match” even though 2 errors are hiding inside!',
  },
  {
    label: 'Why later passes still catch them',
    expr: '\\text{Split or shuffle } \\{2, 6\\} \\text{ into separate blocks} \\implies 1 \\text{ error each (ODD)}',
    note: 'Cascade, BBBSS, and Winnow all shuffle the bits between passes to tear even error pairs apart.',
  },
];

const QUIZ_QUESTIONS: QuizQuestion[] = [
  {
    id: 'bp-1',
    prompt: 'A block of 8 bits has 2 errors between Alice and Bob. What will a block parity comparison report?',
    options: [
      { label: 'Mismatch (P_A ≠ P_B)', explanation: 'Two flips add 1 + 1 = 0 mod 2, so the parity flips twice and lands back where it started.' },
      { label: 'Match (P_A = P_B) — hidden!', isCorrect: true, explanation: 'Correct! Any even number of errors (2, 4, 6, ...) cancels out mod 2.' },
      { label: 'It reveals both positions immediately', explanation: 'One parity bit can only report odd vs. even, never exact positions.' },
    ],
  },
  {
    id: 'bp-2',
    prompt: 'If a block contains exactly 3 errors, what happens to P_A ⊕ P_B?',
    options: [
      { label: '0 (missed)', explanation: '3 is odd, so parity flips three times: 1 + 1 + 1 ≡ 1 (mod 2).' },
      { label: '1 (detected!)', isCorrect: true, explanation: 'Correct! Every odd error count guarantees P_A ≠ P_B.' },
    ],
  },
  {
    id: 'bp-3',
    prompt: 'Why should Cascade’s Pass 1 block size NOT be huge (say k = 100 when QBER = 10%)?',
    options: [
      {
        label: 'A huge block almost always holds multiple errors, half of which hide as even counts',
        isCorrect: true,
        explanation: 'Correct! With ~10 errors inside, parity misses the block ~50% of the time and leaks bits while catching nothing.',
      },
      { label: 'Because XOR stops working past 32 bits', explanation: 'XOR works on blocks of any length.' },
      { label: 'Because huge blocks never contain errors', explanation: 'Larger blocks contain more errors on average, not fewer.' },
    ],
  },
];

const CPP_CODE = `int blockParityCheck(const std::vector<int>& alice,
                     const std::vector<int>& bob) {
    int pA = 0, pB = 0;
    for (int x : alice) pA ^= (x & 1);
    for (int y : bob)   pB ^= (y & 1);
    return pA ^ pB; // 1 = odd errors detected, 0 = even/none
}`;

const JS_CODE = `function blockParityCheck(alice, bob) {
  let pA = 0, pB = 0;
  for (const x of alice) pA ^= (x & 1);
  for (const y of bob)   pB ^= (y & 1);
  return pA ^ pB; // 1 = odd errors detected, 0 = even/none
}`;

export function BlockParityLesson(props: LessonComponentProps) {
  // Section 2: Interactive 8-bit error-toggle block
  const [errors, setErrors] = useState<boolean[]>([false, true, false, false, false, true, false, false]);
  const errorCount = errors.filter(Boolean).length;
  const aliceBits = WORKED_ALICE;
  const bobBits = aliceBits.map((b, i) => (errors[i] ? b ^ 1 : b));
  const pA = computeParity(aliceBits);
  const pB = computeParity(bobBits);
  const isMasked = errorCount > 0 && pA === pB;

  // Section 4: Worked example
  const [workStep, setWorkStep] = useState(0);

  // Section 5: Graph lab — clean vs detected (odd) vs hidden (even > 0)
  const [blockK, setBlockK] = useState(12);
  const [qberPct, setQberPct] = useState(8);
  const p = qberPct / 100;
  const bars = useMemo(() => {
    const pZero = Math.pow(1 - p, blockK);
    const pOdd = oddErrorProbability(blockK, p);
    const pHiddenEven = hiddenEvenErrorProbability(blockK, p);
    return [
      { label: '0 errors (clean)', prob: pZero, color: '#047857' },
      { label: 'Odd errors (caught)', prob: pOdd, color: '#0369a1' },
      { label: 'Even ≥ 2 (hidden!)', prob: pHiddenEven, color: '#d97706' },
    ];
  }, [blockK, p]);

  // Section 6: Code lab
  const [rawA, setRawA] = useState('10110010');
  const [rawB, setRawB] = useState('11110110');
  const aArr = useMemo(() => parseBits(rawA), [rawA]);
  const bArr = useMemo(() => parseBits(rawB), [rawB]);
  const len = Math.min(aArr.length, bArr.length);
  const realErrors = useMemo(() => {
    let c = 0;
    for (let i = 0; i < len; i++) if (aArr[i] !== bArr[i]) c++;
    return c;
  }, [aArr, bArr, len]);
  const paLab = computeParity(aArr.slice(0, len));
  const pbLab = computeParity(bArr.slice(0, len));
  const diffLab = paLab ^ pbLab;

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
          <strong>Cascade</strong>, <strong>BBBSS</strong>, and <strong>Winnow</strong> (optional pre-parity) all compare one parity bit per block instead of exposing the actual key bits. Knowing when even errors hide explains why every reconciliation algorithm needs multiple passes.
        </p>
      }
      pictureFirst={
        <div className="space-y-4">
          <p className="text-xs text-slate-600">
            Click bits to flip them in Bob’s copy. Start with <strong>2 flipped bits</strong> (#2 and #6) — notice how the parity alarm stays silent!
          </p>

          <div className="grid grid-cols-4 sm:grid-cols-8 gap-2">
            {aliceBits.map((a, i) => {
              const flipped = errors[i];
              return (
                <button
                  key={i}
                  type="button"
                  onClick={() => setErrors((prev) => prev.map((v, idx) => (idx === i ? !v : v)))}
                  className={`rounded-xl border py-2.5 text-center transition-colors cursor-pointer ${
                    flipped
                      ? 'bg-amber-50 border-amber-400 text-amber-900'
                      : 'bg-white border-slate-200 text-slate-800 hover:bg-slate-50'
                  }`}
                >
                  <div className="text-xs text-slate-400 font-mono">#{i + 1}</div>
                  <div className="text-xs font-mono text-slate-600">A:{a}</div>
                  <div className={`text-sm font-mono font-bold ${flipped ? 'text-amber-800' : 'text-emerald-700'}`}>
                    B:{bobBits[i]}
                  </div>
                </button>
              );
            })}
          </div>

          <div
            className={`rounded-xl border px-4 py-3 flex flex-wrap items-center justify-between gap-2 text-xs ${
              isMasked
                ? 'bg-amber-50 border-amber-300 text-amber-900'
                : errorCount === 0
                  ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
                  : 'bg-sky-50 border-sky-200 text-sky-900'
            }`}
          >
            <span className="font-mono">
              P_A = {pA} &nbsp;|&nbsp; P_B = {pB} &nbsp;|&nbsp; Real errors = <strong>{errorCount}</strong>
            </span>
            <span className="font-semibold">
              {isMasked
                ? 'HIDDEN! Even errors masked parity'
                : errorCount === 0
                  ? 'Clean block — no errors'
                  : 'CAUGHT! Odd error count detected'}
            </span>
          </div>
        </div>
      }
      displayFormulasTex={[
        'P_A \\oplus P_B = \\bigoplus_{i=1}^{k} (A_i \\oplus B_i) = (\\text{number of errors}) \\bmod 2',
        '\\Pr(\\text{hidden even} \\ge 2) = 1 - (1 - p)^k - \\tfrac{1}{2}\\bigl(1 - (1 - 2p)^k\\bigr)',
      ]}
      formulaNote="Assumption: independent bit flips each with probability p across a k-bit block."
      symbolRows={SYMBOL_ROWS}
      workedExample={
        <div className="space-y-4">
          <div className="flex flex-wrap gap-1.5">
            {WORKED_ALICE.map((a, i) => {
              const diff = a !== WORKED_BOB[i];
              return (
                <div
                  key={i}
                  className={`px-2.5 py-1.5 rounded-lg border font-mono text-xs ${
                    diff ? 'bg-amber-50 border-amber-300 text-amber-900 font-bold' : 'bg-white border-slate-200 text-slate-600'
                  }`}
                >
                  #{i + 1}: {a}→{WORKED_BOB[i]}
                </div>
              );
            })}
          </div>
          <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 space-y-2">
            <div className="text-xs font-semibold text-sky-800">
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
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <label className="space-y-1.5">
              <div className="flex justify-between text-xs font-medium text-slate-700">
                <span>Block size <MathTex tex="k" /></span>
                <span className="font-mono font-semibold text-sky-800">{blockK} bits</span>
              </div>
              <input
                type="range"
                min={2}
                max={40}
                value={blockK}
                onChange={(e) => setBlockK(Number(e.target.value))}
                className="w-full accent-sky-700 cursor-pointer"
              />
            </label>
            <label className="space-y-1.5">
              <div className="flex justify-between text-xs font-medium text-slate-700">
                <span>Error rate <MathTex tex="p" /></span>
                <span className="font-mono font-semibold text-amber-800">{qberPct}%</span>
              </div>
              <input
                type="range"
                min={1}
                max={20}
                value={qberPct}
                onChange={(e) => setQberPct(Number(e.target.value))}
                className="w-full accent-amber-600 cursor-pointer"
              />
            </label>
          </div>

          <div className="rounded-xl border border-slate-200 bg-slate-50/60 p-4 space-y-3">
            {bars.map((bar) => (
              <div key={bar.label} className="space-y-1">
                <div className="flex justify-between text-xs">
                  <span className="text-slate-700 font-medium">{bar.label}</span>
                  <span className="font-mono font-semibold text-slate-900">
                    {(bar.prob * 100).toFixed(1)}%
                  </span>
                </div>
                <div className="h-5 rounded-md bg-slate-200 overflow-hidden">
                  <div
                    className="h-full rounded-md transition-all"
                    style={{ width: `${(bar.prob * 100).toFixed(1)}%`, backgroundColor: bar.color }}
                  />
                </div>
              </div>
            ))}
          </div>

          <p className="text-xs text-slate-600">
            <strong>Notice:</strong> As <MathTex tex="k" /> grows, the amber <strong>hidden even errors</strong> bar surges — approaching ~50%! That is why Cascade recommends <MathTex tex="k_1 \approx 0.73 / Q" />.
          </p>
        </div>
      }
      codeLab={
        <LessonCodeLab
          title="Block parity comparator"
          description="Returns 1 if the block has an odd number of errors, or 0 if it has zero OR an even number of hidden errors."
          cppCode={CPP_CODE}
          jsCode={JS_CODE}
          controls={
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <label className="space-y-1">
                <span className="text-xs font-medium text-slate-700 block">Alice block</span>
                <input
                  type="text"
                  value={rawA}
                  onChange={(e) => setRawA(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 bg-white font-mono text-sm"
                />
              </label>
              <label className="space-y-1">
                <span className="text-xs font-medium text-slate-700 block">Bob block</span>
                <input
                  type="text"
                  value={rawB}
                  onChange={(e) => setRawB(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 bg-white font-mono text-sm"
                />
              </label>
            </div>
          }
          outputs={[
            { label: 'P_A / P_B', value: `${paLab} / ${pbLab}` },
            { label: 'P_A ⊕ P_B', value: String(diffLab), tone: diffLab === 1 ? 'good' : 'default' },
            { label: 'Actual errors', value: String(realErrors) },
            {
              label: 'Verdict',
              value:
                realErrors === 0
                  ? 'Clean'
                  : diffLab === 1
                    ? 'Caught (odd)'
                    : 'Hidden (even!)',
              tone: realErrors === 0 ? 'good' : diffLab === 1 ? 'good' : 'warn',
            },
          ]}
          verificationNote="Try changing one bit in Bob (caught) versus two bits (hidden even!)."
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
