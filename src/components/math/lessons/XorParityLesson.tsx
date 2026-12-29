import { useMemo, useState } from 'react';
import { ArrowLeft, ArrowRight, RotateCcw } from 'lucide-react';
import {
  computeParity,
  oddErrorProbability,
  parseBits,
  traceParity,
  xorBit,
  xorStrings,
} from '../../../math/core';
import { AlgorithmId } from '../../../types/algorithms';
import { LessonCodeLab } from '../LessonCodeLab';
import { LessonQuiz, QuizQuestion } from '../LessonQuiz';
import { MathLessonShell, SymbolTableRow } from '../MathLessonShell';
import { MathTex } from '../MathTex';

export interface LessonComponentProps {
  conceptId: string;
  isCompleted: boolean;
  bestQuizScore?: number;
  returnContext: { algorithm: AlgorithmId; stepIndex: number } | null;
  onToggleCompleted: (conceptId: string) => void;
  onQuizComplete: (conceptId: string, scoreFraction: number) => void;
  onOpenLesson: (conceptId: string) => void;
  onOpenMathHome: () => void;
  onReturnToSimulation: () => void;
  onOpenAlgorithm: (id: AlgorithmId) => void;
}

const SYMBOL_ROWS: SymbolTableRow[] = [
  {
    symbolTex: 'a, b',
    sayIt: 'bits a and b',
    meaning: 'Single binary values that can only be 0 or 1.',
    example: 'a = 1, b = 0',
  },
  {
    symbolTex: '\\oplus',
    sayIt: 'XOR (exclusive or)',
    meaning: 'Outputs 1 if two bits are different, and 0 if they match.',
    example: '1 ⊕ 1 = 0',
  },
  {
    symbolTex: '\\bmod\\,2',
    sayIt: 'mod 2',
    meaning: 'The remainder after dividing by 2 (keeps only 0 or 1).',
    example: '3 mod 2 = 1',
  },
  {
    symbolTex: 'x_i',
    sayIt: 'x sub i',
    meaning: 'The i-th bit in a block (starting from x₁).',
    example: 'In 1011, x₃ = 1',
  },
  {
    symbolTex: 'P(x)',
    sayIt: 'parity of x',
    meaning: '0 if the count of 1s is even; 1 if the count of 1s is odd.',
    example: 'P(1011) = 1',
  },
];

const WORKED_BITS = [1, 0, 1, 1];
const WORKED_TRACE = traceParity(WORKED_BITS);

const QUIZ_QUESTIONS: QuizQuestion[] = [
  {
    id: 'q1-parity-1011',
    prompt: 'What is the parity P(1011) of the 4-bit block 1011?',
    options: ['0 (even)', '1 (odd)', '3', '2'],
    correctIndex: 1,
    explanations: [
      'Count the 1s in 1011: there are three 1s, which is odd, so the remainder mod 2 is 1 — not 0.',
      'Exact match! 1 ⊕ 0 ⊕ 1 ⊕ 1 = 3 mod 2 = 1 (odd number of 1s).',
      'There are 3 ones, yes — but parity wraps around mod 2, so 3 mod 2 = 1.',
      'Parity is always a single bit (0 or 1). 1011 has three 1s, so 3 mod 2 = 1.',
    ],
  },
  {
    id: 'q2-xor-same',
    prompt: 'What does 1 ⊕ 1 equal?',
    options: ['2', '1', '0', '−1'],
    correctIndex: 2,
    explanations: [
      'In normal addition 1 + 1 = 2, but XOR drops the carry (2 mod 2 = 0).',
      'XOR only outputs 1 when the two input bits are different. Here both are 1.',
      'Yes! Both bits match, so (1 + 1) mod 2 = 2 mod 2 = 0.',
      'XOR works on bits {0, 1} only and never produces negative numbers.',
    ],
  },
  {
    id: 'q3-two-errors',
    prompt: 'Alice has 1011 and Bob gets 0111 (2 bits flipped). What happens when they compare block parity?',
    options: [
      'Parities differ — both errors are caught immediately',
      'Parities match (both 1) — the 2 errors hide from the check',
      'Parity becomes 2, alerting Alice',
      'Alice learns Bob’s exact secret bits',
    ],
    correctIndex: 1,
    explanations: [
      'Two flips cancel out mod 2 (1 + 1 = 2 ≡ 0). The block parity only changes for an odd number of flips.',
      'Correct! Alice gets P(1011) = 1 and Bob gets P(0111) = 1. That is why Cascade shuffles bits in Pass 2.',
      'Parity is always 0 or 1 — it can never be 2.',
      'Sharing one parity bit never reveals the individual bits inside a multi-bit block.',
    ],
  },
  {
    id: 'q4-toggle-bit',
    prompt: 'If Bob wants to flip a wrong bit b from 0 to 1 (or 1 to 0), which formula works for BOTH cases?',
    options: ['b ← b ⊕ 1', 'b ← b ⊕ 0', 'b ← b + 1 (without mod 2)', 'b ← b · 0'],
    correctIndex: 0,
    explanations: [
      'Spot on! 0 ⊕ 1 = 1 and 1 ⊕ 1 = 0. You will see y[i] ← y[i] ⊕ 1 in Cascade, BBBSS, and Winnow.',
      'XOR with 0 leaves any bit unchanged: 0 ⊕ 0 = 0 and 1 ⊕ 0 = 1.',
      'Without mod 2, 1 + 1 becomes 2 instead of wrapping back to 0.',
      'Multiplying by 0 always erases the bit to 0 instead of flipping 0 to 1.',
    ],
  },
];

const CPP_CODE = `// Read-only C++ reference
#include <string>

int parity(const std::string& bits) {
  int p = 0;
  for (char ch : bits) {
    int b = (ch == '1') ? 1 : 0;
    p = p ^ b;  // same as (p + b) % 2
  }
  return p;
}

std::string xorStrings(const std::string& a,
                       const std::string& b) {
  std::string out;
  for (size_t i = 0; i < a.size() && i < b.size(); i++) {
    int bit = (a[i] - '0') ^ (b[i] - '0');
    out.push_back(bit ? '1' : '0');
  }
  return out;
}`;

const JS_CODE = `// Equivalent JavaScript running live above
function parity(bits) {
  let p = 0;
  for (const b of bits) {
    p = p ^ b;  // same as (p + b) % 2
  }
  return p;
}

function xorStrings(a, b) {
  const out = [];
  for (let i = 0; i < a.length && i < b.length; i++) {
    out.push(a[i] ^ b[i]);
  }
  return out;
}`;

export function XorParityLesson(props: LessonComponentProps) {
  // Section 2: Picture-first interactive state
  const [aliceDemo, setAliceDemo] = useState<number[]>([1, 0, 1, 1]);
  const [flippedMask, setFlippedMask] = useState<number[]>([0, 0, 0, 0]);
  const [xorA, setXorA] = useState<0 | 1>(1);
  const [xorB, setXorB] = useState<0 | 1>(0);

  // Section 4: Worked example step (0 = intro, 1..4 = bits i=0..3, 5 = summary)
  const [workStep, setWorkStep] = useState(0);

  // Section 5: Graph lab sliders
  const [blockK, setBlockK] = useState(8);
  const [errorRatePct, setErrorRatePct] = useState(11);
  const [demoFlips, setDemoFlips] = useState(2);

  // Section 6: Code lab editable inputs
  const [codeInputA, setCodeInputA] = useState('1011');
  const [codeInputB, setCodeInputB] = useState('0111');

  const bobDemo = aliceDemo.map((bit, i) => xorBit(bit, flippedMask[i]));
  const pAlice = computeParity(aliceDemo);
  const pBob = computeParity(bobDemo);
  const flipCount = flippedMask.reduce((s, f) => s + f, 0);
  const parityDetects = pAlice !== pBob;

  // Graph lab derived curve: P(odd flips) vs error rate p for block size blockK
  const graphData = useMemo(() => {
    const svgW = 540;
    const svgH = 210;
    const padL = 44;
    const padR = 16;
    const padT = 16;
    const padB = 34;
    const plotW = svgW - padL - padR;
    const plotH = svgH - padT - padB;

    const samples = 51;
    const pts = Array.from({ length: samples }, (_, i) => {
      const p = (i / (samples - 1)) * 0.5; // 0% to 50%
      const yVal = oddErrorProbability(blockK, p);
      return {
        p,
        yVal,
        x: padL + (p / 0.5) * plotW,
        y: padT + (1 - yVal / 0.6) * plotH,
      };
    });

    const path = pts
      .map((pt, i) => `${i === 0 ? 'M' : 'L'}${pt.x.toFixed(1)},${pt.y.toFixed(1)}`)
      .join(' ');

    const curP = errorRatePct / 100;
    const curYVal = oddErrorProbability(blockK, curP);
    const curX = padL + (curP / 0.5) * plotW;
    const curY = padT + (1 - curYVal / 0.6) * plotH;
    const lineHalfY = padT + (1 - 0.5 / 0.6) * plotH;

    return { svgW, svgH, padL, padR, padT, padB, plotW, plotH, path, curP, curYVal, curX, curY, lineHalfY };
  }, [blockK, errorRatePct]);

  // Code lab live calculations
  const parsedA = parseBits(codeInputA);
  const parsedB = parseBits(codeInputB);
  const validA = parsedA.length > 0 && parsedA.length <= 32;
  const validB = parsedB.length > 0 && parsedB.length <= 32;
  const xorOut = validA && validB ? xorStrings(parsedA, parsedB) : [];
  const diffCount = xorOut.reduce((s, bit) => s + bit, 0);

  const activeTrace = workStep >= 1 && workStep <= WORKED_TRACE.length ? WORKED_TRACE[workStep - 1] : null;
  const activeSymbolHighlight =
    workStep === 0 ? 'none' : workStep <= 4 ? 'loop' : 'result';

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
          XOR checks whether a block has an odd or even number of <strong>1</strong>s without sending
          the secret bits themselves. You see it in <strong>Cascade</strong>,{' '}
          <strong>BBBSS</strong>, <strong>Winnow</strong>, <strong>BB84</strong> verification tags,
          and <strong>Privacy Amplification</strong> row dot products.
        </p>
      }
      pictureFirst={
        <div className="space-y-4">
          <p className="text-xs text-slate-600">
            Click any <strong>Alice bit</strong> to change it, or click a{' '}
            <strong>Channel flip</strong> switch to simulate noise hitting Bob’s copy. Watch what
            happens to parity!
          </p>

          <div className="grid grid-cols-1 lg:grid-cols-[1fr_240px] gap-4">
            {/* Alice / Noise / Bob bit-toggle playground */}
            <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-4 space-y-3">
              <div className="grid grid-cols-[88px_repeat(4,1fr)] gap-2 items-center text-center text-xs">
                <span className="text-left font-medium text-slate-500">Position</span>
                {[1, 2, 3, 4].map((pos) => (
                  <span key={pos} className="font-mono text-slate-500">
                    x<sub>{pos}</sub>
                  </span>
                ))}

                <span className="text-left font-semibold text-slate-800">Alice</span>
                {aliceDemo.map((bit, i) => (
                  <button
                    key={`a-${i}`}
                    type="button"
                    onClick={() =>
                      setAliceDemo((prev) => prev.map((v, idx) => (idx === i ? v ^ 1 : v)))
                    }
                    className="h-10 rounded-lg border border-slate-300 bg-white hover:border-sky-500 font-mono text-base font-bold text-slate-900 cursor-pointer tabular-nums"
                    aria-label={`Toggle Alice bit ${i + 1}`}
                  >
                    {bit}
                  </button>
                ))}

                <span className="text-left font-medium text-amber-800">Noise flip</span>
                {flippedMask.map((f, i) => (
                  <button
                    key={`f-${i}`}
                    type="button"
                    onClick={() =>
                      setFlippedMask((prev) => prev.map((v, idx) => (idx === i ? v ^ 1 : v)))
                    }
                    className={`h-8 rounded-md border font-mono text-xs font-semibold cursor-pointer ${
                      f
                        ? 'bg-rose-100 border-rose-400 text-rose-800'
                        : 'bg-slate-100 border-slate-200 text-slate-500 hover:border-amber-400'
                    }`}
                    aria-label={`Toggle noise flip on bit ${i + 1}`}
                  >
                    {f ? 'FLIP' : '—'}
                  </button>
                ))}

                <span className="text-left font-semibold text-slate-800">Bob</span>
                {bobDemo.map((bit, i) => (
                  <div
                    key={`b-${i}`}
                    className={`h-10 rounded-lg border font-mono text-base font-bold inline-flex items-center justify-center tabular-nums ${
                      flippedMask[i]
                        ? 'bg-rose-50 border-rose-300 text-rose-800'
                        : 'bg-emerald-50/60 border-emerald-200 text-emerald-900'
                    }`}
                  >
                    {bit}
                  </div>
                ))}
              </div>

              {/* Parity lamp comparison */}
              <div
                className={`rounded-lg border px-3.5 py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs ${
                  flipCount === 0
                    ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
                    : parityDetects
                      ? 'bg-sky-50 border-sky-300 text-sky-950'
                      : 'bg-amber-50 border-amber-300 text-amber-950'
                }`}
              >
                <span className="font-mono font-semibold tabular-nums">
                  P(Alice) = {pAlice} · P(Bob) = {pBob}
                </span>
                <span className="font-medium">
                  {flipCount === 0
                    ? '0 flips — keys match cleanly.'
                    : parityDetects
                      ? `${flipCount} flip${flipCount === 1 ? '' : 's'} (odd) — CAUGHT by parity!`
                      : `${flipCount} flips (even) — HIDDEN! Parities still match.`}
                </span>
              </div>
            </div>

            {/* Tiny interactive 2-bit XOR gate */}
            <div className="rounded-xl border border-slate-200 bg-white p-4 space-y-3">
              <div className="text-xs font-semibold text-slate-800">2-bit XOR switch</div>
              <div className="flex items-center justify-center gap-2 font-mono">
                <button
                  type="button"
                  onClick={() => setXorA((v) => (v === 0 ? 1 : 0))}
                  className="w-10 h-10 rounded-lg border border-slate-300 bg-slate-50 hover:border-sky-500 text-base font-bold text-slate-900 cursor-pointer"
                >
                  {xorA}
                </button>
                <span className="text-lg font-bold text-sky-700">⊕</span>
                <button
                  type="button"
                  onClick={() => setXorB((v) => (v === 0 ? 1 : 0))}
                  className="w-10 h-10 rounded-lg border border-slate-300 bg-slate-50 hover:border-sky-500 text-base font-bold text-slate-900 cursor-pointer"
                >
                  {xorB}
                </button>
                <span className="text-lg text-slate-400">=</span>
                <span className="w-10 h-10 rounded-lg bg-slate-900 text-white text-base font-bold inline-flex items-center justify-center">
                  {xorBit(xorA, xorB)}
                </span>
              </div>
              <div className="grid grid-cols-2 gap-1 text-center font-mono text-xs text-slate-600">
                {[
                  [0, 0],
                  [0, 1],
                  [1, 0],
                  [1, 1],
                ].map(([a, b]) => {
                  const active = a === xorA && b === xorB;
                  return (
                    <div
                      key={`${a}-${b}`}
                      className={`py-1 rounded border tabular-nums ${
                        active
                          ? 'bg-sky-100 border-sky-400 text-sky-950 font-semibold'
                          : 'bg-slate-50 border-slate-100'
                      }`}
                    >
                      {a}⊕{b}={xorBit(a, b)}
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      }
      displayFormulasTex={[
        'a \\oplus b = (a + b) \\bmod 2',
        'P(x) = x_1 \\oplus x_2 \\oplus \\dots \\oplus x_n = \\left(\\sum_{i=1}^{n} x_i\\right) \\bmod 2',
      ]}
      formulaNote="Useful trick: XOR is its own undo button — flipping a bit twice gives back the original value: (b ⊕ 1) ⊕ 1 = b."
      symbolRows={SYMBOL_ROWS}
      workedExample={
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="text-xs text-slate-600">
              Compute the parity of <span className="font-mono font-semibold">x = 1011</span> one
              bit at a time without skipping any step.
            </p>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => setWorkStep((s) => Math.max(0, s - 1))}
                disabled={workStep === 0}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium bg-white border border-slate-200 rounded-lg text-slate-700 hover:bg-slate-50 disabled:opacity-40 cursor-pointer"
              >
                <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
                Back
              </button>
              <button
                type="button"
                onClick={() => setWorkStep((s) => Math.min(5, s + 1))}
                disabled={workStep === 5}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-semibold bg-slate-900 text-white rounded-lg hover:bg-sky-700 disabled:opacity-40 cursor-pointer"
              >
                Next
                <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
              </button>
              <button
                type="button"
                onClick={() => setWorkStep(0)}
                className="p-1.5 text-slate-600 bg-white border border-slate-200 rounded-lg hover:bg-slate-50 cursor-pointer"
                aria-label="Reset worked example"
              >
                <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
              </button>
            </div>
          </div>

          {/* Highlighted bit row */}
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs font-medium text-slate-500 mr-1">Bits:</span>
            {WORKED_BITS.map((b, i) => {
              const isCurrent = workStep === i + 1;
              const isDone = workStep > i + 1;
              return (
                <div
                  key={i}
                  className={`w-12 py-1.5 rounded-lg border text-center font-mono transition-colors ${
                    isCurrent
                      ? 'bg-sky-700 border-sky-700 text-white font-bold'
                      : isDone
                        ? 'bg-emerald-50 border-emerald-200 text-emerald-900 font-semibold'
                        : 'bg-slate-50 border-slate-200 text-slate-600'
                  }`}
                >
                  <div className="text-xs opacity-75">x{i + 1}</div>
                  <div className="text-base tabular-nums">{b}</div>
                </div>
              );
            })}
            <span className="ml-auto text-xs font-mono text-slate-500">
              Step {workStep} / 5
            </span>
          </div>

          {/* Active symbol badge strip */}
          <div className="flex flex-wrap items-center gap-2 text-xs">
            <span className="text-slate-500">Active symbol:</span>
            <span
              className={`px-2 py-0.5 rounded border ${
                activeSymbolHighlight === 'loop'
                  ? 'bg-sky-50 border-sky-300 text-sky-900 font-semibold'
                  : 'bg-slate-50 border-slate-200 text-slate-500'
              }`}
            >
              <MathTex tex="p \leftarrow (p + x_i) \bmod 2" />
            </span>
            <span
              className={`px-2 py-0.5 rounded border ${
                activeSymbolHighlight === 'result'
                  ? 'bg-emerald-50 border-emerald-300 text-emerald-900 font-semibold'
                  : 'bg-slate-50 border-slate-200 text-slate-500'
              }`}
            >
              <MathTex tex="P(1011) = 1" />
            </span>
          </div>

          {/* Exact algebra step card */}
          <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-4 space-y-2">
            {workStep === 0 && (
              <>
                <div className="text-xs font-semibold text-slate-700">Start</div>
                <p className="text-sm text-slate-700">
                  Initialize the running parity to <span className="font-mono font-semibold">p = 0</span>.
                  Click <strong>Next</strong> to fold in each bit from left to right.
                </p>
              </>
            )}

            {activeTrace && (
              <>
                <div className="text-xs font-semibold text-sky-800">
                  Fold in x<sub>{activeTrace.index + 1}</sub> = {activeTrace.bit}
                </div>
                <MathTex
                  display
                  tex={`p = (${activeTrace.prevParity} + ${activeTrace.bit}) \\bmod 2 = ${activeTrace.rawSum} \\bmod 2 = ${activeTrace.nextParity}`}
                  className="text-base sm:text-lg text-slate-900"
                />
                <p className="text-xs text-slate-600">
                  {activeTrace.rawSum === 2
                    ? '1 + 1 = 2, and dividing 2 by 2 leaves remainder 0 — the two 1s cancelled out!'
                    : `Adding ${activeTrace.bit} to ${activeTrace.prevParity} gives ${activeTrace.rawSum}, whose remainder mod 2 is ${activeTrace.nextParity}.`}
                </p>
              </>
            )}

            {workStep === 5 && (
              <>
                <div className="text-xs font-semibold text-emerald-800">Final Answer</div>
                <MathTex
                  display
                  tex="P(1011) = 1 \oplus 0 \oplus 1 \oplus 1 = 3 \bmod 2 = 1"
                  className="text-base sm:text-lg text-emerald-900"
                />
                <p className="text-xs text-emerald-900">
                  There are <strong>three</strong> 1s (an odd count), so the parity bit of{' '}
                  <span className="font-mono font-semibold">1011</span> is{' '}
                  <span className="font-mono font-semibold">1</span>.
                </p>
              </>
            )}
          </div>
        </div>
      }
      graphLab={
        <div className="space-y-4">
          {/* Sliders */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 rounded-xl border border-slate-200 bg-slate-50/70 p-4">
            <label className="space-y-1.5 text-xs">
              <div className="flex justify-between font-medium text-slate-700">
                <span>Block size k</span>
                <span className="font-mono font-semibold text-slate-900 tabular-nums">
                  {blockK} bits
                </span>
              </div>
              <input
                type="range"
                min={2}
                max={16}
                step={1}
                value={blockK}
                onChange={(e) => {
                  const nextK = Number(e.target.value);
                  setBlockK(nextK);
                  if (demoFlips > nextK) setDemoFlips(nextK);
                }}
                className="w-full accent-sky-700 cursor-pointer"
              />
            </label>

            <label className="space-y-1.5 text-xs">
              <div className="flex justify-between font-medium text-slate-700">
                <span>Bit error rate p</span>
                <span className="font-mono font-semibold text-slate-900 tabular-nums">
                  {errorRatePct}%
                </span>
              </div>
              <input
                type="range"
                min={0}
                max={50}
                step={1}
                value={errorRatePct}
                onChange={(e) => setErrorRatePct(Number(e.target.value))}
                className="w-full accent-sky-700 cursor-pointer"
              />
            </label>

            <label className="space-y-1.5 text-xs">
              <div className="flex justify-between font-medium text-slate-700">
                <span>Exact flips e</span>
                <span className="font-mono font-semibold text-slate-900 tabular-nums">
                  {demoFlips} ({demoFlips % 2 === 1 ? 'ODD' : 'EVEN'})
                </span>
              </div>
              <input
                type="range"
                min={0}
                max={blockK}
                step={1}
                value={demoFlips}
                onChange={(e) => setDemoFlips(Number(e.target.value))}
                className="w-full accent-amber-600 cursor-pointer"
              />
            </label>
          </div>

          {/* Exact odd/even detection strip for e = 0..k */}
          <div className="space-y-1.5">
            <div className="text-xs text-slate-600">
              Parity detection for exact flip count <span className="font-mono">e</span> (0 to {blockK}):
            </div>
            <div className="flex flex-wrap gap-1.5 font-mono text-xs tabular-nums">
              {Array.from({ length: blockK + 1 }, (_, e) => {
                const odd = e % 2 === 1;
                const selected = e === demoFlips;
                return (
                  <button
                    key={e}
                    type="button"
                    onClick={() => setDemoFlips(e)}
                    className={`min-w-[44px] py-1.5 px-2 rounded-md border cursor-pointer transition-colors ${
                      selected
                        ? odd
                          ? 'bg-sky-700 border-sky-700 text-white font-bold'
                          : 'bg-amber-600 border-amber-600 text-white font-bold'
                        : odd
                          ? 'bg-sky-50 border-sky-200 text-sky-900'
                          : 'bg-slate-50 border-slate-200 text-slate-500'
                    }`}
                  >
                    {e}:{odd ? '!' : '—'}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Live SVG Graph: P(odd flips) vs p */}
          <div className="rounded-xl border border-slate-200 bg-white p-3 overflow-x-auto subtle-scroll">
            <svg
              viewBox={`0 0 ${graphData.svgW} ${graphData.svgH}`}
              className="w-full max-w-[600px] h-auto block mx-auto"
              role="img"
              aria-label={`Probability of odd errors in a block of ${blockK} bits versus error rate p`}
            >
              {/* Grid lines */}
              {[0, 0.25, 0.5].map((tick) => {
                const y = graphData.padT + (1 - tick / 0.6) * graphData.plotH;
                return (
                  <g key={tick}>
                    <line
                      x1={graphData.padL}
                      y1={y}
                      x2={graphData.svgW - graphData.padR}
                      y2={y}
                      stroke={tick === 0.5 ? '#94a3b8' : '#e2e8f0'}
                      strokeDasharray={tick === 0.5 ? '4 4' : undefined}
                      strokeWidth="1"
                    />
                    <text
                      x={graphData.padL - 8}
                      y={y + 4}
                      textAnchor="end"
                      className="text-xs font-mono"
                      fill="#64748b"
                    >
                      {Math.round(tick * 100)}%
                    </text>
                  </g>
                );
              })}

              {/* X-axis ticks */}
              {[0, 10, 20, 30, 40, 50].map((pct) => {
                const x = graphData.padL + (pct / 50) * graphData.plotW;
                return (
                  <text
                    key={pct}
                    x={x}
                    y={graphData.svgH - 10}
                    textAnchor="middle"
                    className="text-xs font-mono"
                    fill="#64748b"
                  >
                    {pct}%
                  </text>
                );
              })}

              {/* Curve */}
              <path
                d={graphData.path}
                fill="none"
                stroke="#0369a1"
                strokeWidth="2.5"
                strokeLinecap="round"
              />

              {/* Active point */}
              <line
                x1={graphData.curX}
                y1={graphData.padT}
                x2={graphData.curX}
                y2={graphData.padT + graphData.plotH}
                stroke="#cbd5e1"
                strokeDasharray="3 3"
              />
              <circle cx={graphData.curX} cy={graphData.curY} r="5.5" fill="#0369a1" stroke="#fff" strokeWidth="2" />
              <text
                x={Math.min(graphData.curX + 10, graphData.svgW - 115)}
                y={Math.max(graphData.curY - 8, graphData.padT + 12)}
                className="text-xs font-mono font-semibold"
                fill="#0c4a6e"
              >
                {(graphData.curYVal * 100).toFixed(1)}% odd
              </text>
            </svg>
          </div>

          <p className="text-xs text-slate-700 leading-relaxed">
            <strong>What to notice:</strong> As block size <span className="font-mono">k</span> grows,
            the chance of seeing an odd error count flattens out near <strong>50%</strong> — never
            100%.{' '}
            <span className="text-slate-500">
              (Assumption: independent bit flips each with probability p, using{' '}
              <MathTex tex="P(\text{odd}) = \tfrac{1}{2}(1 - (1 - 2p)^k)" />.)
            </span>
          </p>
        </div>
      }
      codeLab={
        <LessonCodeLab
          title="Parity & Bitwise XOR"
          description="Edit either binary string (1–32 bits of 0 and 1). Both the C++ reference and the live JavaScript version use the exact same bitwise XOR loop."
          cppCode={CPP_CODE}
          jsCode={JS_CODE}
          controls={
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <label className="space-y-1 text-xs">
                <span className="font-medium text-slate-700">Alice bits (A)</span>
                <input
                  type="text"
                  value={codeInputA}
                  onChange={(e) => setCodeInputA(e.target.value)}
                  className={`w-full px-3 py-2 font-mono text-sm rounded-lg border bg-white focus:outline-none focus:ring-2 focus:ring-sky-600 ${
                    validA ? 'border-slate-300 text-slate-900' : 'border-rose-400 text-rose-800'
                  }`}
                  placeholder="e.g. 1011"
                  spellCheck={false}
                />
                {!validA && (
                  <span className="text-rose-700">Enter 1 to 32 bits using only 0 and 1.</span>
                )}
              </label>

              <label className="space-y-1 text-xs">
                <span className="font-medium text-slate-700">Bob bits (B)</span>
                <input
                  type="text"
                  value={codeInputB}
                  onChange={(e) => setCodeInputB(e.target.value)}
                  className={`w-full px-3 py-2 font-mono text-sm rounded-lg border bg-white focus:outline-none focus:ring-2 focus:ring-sky-600 ${
                    validB ? 'border-slate-300 text-slate-900' : 'border-rose-400 text-rose-800'
                  }`}
                  placeholder="e.g. 0111"
                  spellCheck={false}
                />
                {!validB && (
                  <span className="text-rose-700">Enter 1 to 32 bits using only 0 and 1.</span>
                )}
              </label>
            </div>
          }
          outputs={[
            {
              label: 'parity(A)',
              value: validA ? `${computeParity(parsedA)}` : '—',
            },
            {
              label: 'parity(B)',
              value: validB ? `${computeParity(parsedB)}` : '—',
            },
            {
              label: 'A ⊕ B (error mask)',
              value: validA && validB ? xorOut.join('') : '—',
            },
            {
              label: 'Errors / Parity check',
              value:
                validA && validB
                  ? diffCount === 0
                    ? '0 (clean)'
                    : computeParity(parsedA) !== computeParity(parsedB)
                      ? `${diffCount} (caught)`
                      : `${diffCount} (hidden!)`
                  : '—',
              tone:
                !validA || !validB
                  ? 'default'
                  : diffCount === 0
                    ? 'good'
                    : computeParity(parsedA) !== computeParity(parsedB)
                      ? 'default'
                      : 'warn',
            },
          ]}
          verificationNote="Both C++ and JavaScript compute the exact same result using ^ (XOR): parity(1011) returns 1, and xorStrings(1011, 0111) returns 1100."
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
