import { useMemo, useState } from 'react';
import { ArrowLeft, ArrowRight, RotateCcw } from 'lucide-react';
import { parseBits, traceBinarySearchError } from '../../../math/core';
import { LessonCodeLab } from '../LessonCodeLab';
import { LessonQuiz, QuizQuestion } from '../LessonQuiz';
import { MathLessonShell, SymbolTableRow } from '../MathLessonShell';
import { MathTex } from '../MathTex';
import { LessonComponentProps } from './XorParityLesson';

const SYMBOL_ROWS: SymbolTableRow[] = [
  {
    symbolTex: 'k',
    sayIt: 'block length k',
    meaning: 'Number of bits in the odd-parity block we are searching.',
    example: 'k = 8',
  },
  {
    symbolTex: '\\lceil \\log_2 k \\rceil',
    sayIt: 'ceiling of log base 2 of k',
    meaning: 'Exact number of halving parity checks needed to reach 1 bit.',
    example: 'k = 8 → 3 checks',
  },
  {
    symbolTex: '\\text{mid}',
    sayIt: 'midpoint',
    meaning: 'Splits the current interval [low..high] into two nearly equal halves.',
    example: '⌊(0+7)/2⌋ = 3',
  },
  {
    symbolTex: 'P_{\\text{left}}',
    sayIt: 'left-half parity',
    meaning: 'If Alice and Bob disagree on the left half, recurse left; else recurse right.',
    example: 'P_A ≠ P_B → go left',
  },
];

const DEMO_ALICE = [1, 0, 1, 1, 0, 1, 0, 0];
const QUIZ_QUESTIONS: QuizQuestion[] = [
  {
    id: 'bse-1',
    prompt: 'A block of 16 bits has 1 error. How many extra parity checks does binary search need to pinpoint it?',
    options: [
      { label: '4 checks', isCorrect: true, explanation: 'Correct! 16 → 8 → 4 → 2 → 1 takes log₂(16) = 4 halvings.' },
      { label: '8 checks', explanation: '8 would be half the block — binary search cuts the size in half every check!' },
      { label: '16 checks', explanation: 'Checking one bit at a time leaks all 16 bits; halving leaks only 4.' },
    ],
  },
  {
    id: 'bse-2',
    prompt: 'If the whole block has odd parity and the LEFT half has matching parity (even errors), where must an odd number of errors be?',
    options: [
      { label: 'Still in the left half', explanation: 'No — the left half had an even number of errors (0, 2, ...).' },
      { label: 'Guaranteed in the right half', isCorrect: true, explanation: 'Correct! even + odd = odd, so the right half must contain an odd error count.' },
      { label: 'There are no errors anywhere', explanation: 'Impossible because the full block started with odd parity.' },
    ],
  },
  {
    id: 'bse-3',
    prompt: 'How many extra parity bits does binary search leak for a block of size k = 32?',
    options: [
      { label: '5 bits', isCorrect: true, explanation: 'Correct! ⌈log₂(32)⌉ = 5 public parity checks (plus the 1 initial block parity).' },
      { label: '6 bits', explanation: '2⁵ = 32 exactly, so you need 5 splits, not 6.' },
      { label: '16 bits', explanation: 'That is k/2, not log₂(k).' },
    ],
  },
];

const CPP_CODE = `int binarySearchError(const std::vector<int>& A,
                      const std::vector<int>& B) {
    int low = 0, high = static_cast<int>(A.size()) - 1;
    while (low < high) {
        int mid = (low + high) / 2;
        int pA = 0, pB = 0;
        for (int i = low; i <= mid; ++i) { pA ^= A[i]; pB ^= B[i]; }
        if (pA != pB) high = mid;   // odd error count on left
        else          low = mid + 1; // odd error count on right
    }
    return low; // 0-based index of the found error
}`;

const JS_CODE = `function binarySearchError(A, B) {
  let low = 0, high = A.length - 1;
  while (low < high) {
    const mid = Math.floor((low + high) / 2);
    let pA = 0, pB = 0;
    for (let i = low; i <= mid; i++) { pA ^= A[i]; pB ^= B[i]; }
    if (pA !== pB) high = mid;
    else           low = mid + 1;
  }
  return low;
}`;

export function BinarySearchErrorLesson(props: LessonComponentProps) {
  // Section 2: Interactive 8-bit block where user moves the error
  const [errorPos, setErrorPos] = useState(5); // 0-based index 5 = bit #6
  const bobBits = useMemo(
    () => DEMO_ALICE.map((b, i) => (i === errorPos ? b ^ 1 : b)),
    [errorPos]
  );
  const trace = useMemo(() => traceBinarySearchError(DEMO_ALICE, bobBits), [bobBits]);

  // Section 4: Worked step scrubber using the live trace
  const [workStep, setWorkStep] = useState(0);
  const safeStepIdx = Math.min(workStep, trace.steps.length - 1);
  const currentStep = trace.steps[safeStepIdx];

  // Section 5: Graph lab — log2(k) vs linear k leakage comparison
  const [maxK, setMaxK] = useState(64);
  const chartPoints = useMemo(() => {
    const sizes = [2, 4, 8, 16, 32, 64, 128].filter((s) => s <= maxK);
    return sizes.map((k) => ({ k, checks: Math.ceil(Math.log2(k)) }));
  }, [maxK]);
  const maxChecks = Math.ceil(Math.log2(maxK));

  // Section 6: Code lab
  const [rawA, setRawA] = useState('10110100');
  const [rawB, setRawB] = useState('10110000');
  const aArr = useMemo(() => parseBits(rawA), [rawA]);
  const bArr = useMemo(() => parseBits(rawB), [rawB]);
  const labTrace = useMemo(() => traceBinarySearchError(aArr, bArr), [aArr, bArr]);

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
          Once <strong>Cascade</strong> or <strong>BBBSS</strong> flags an odd-parity block, it runs <strong>BINARY search</strong> to halve the block until it pins down a single flipped bit while leaking only <MathTex tex="\lceil \log_2 k \rceil" /> extra parity bits.
        </p>
      }
      pictureFirst={
        <div className="space-y-4">
          <p className="text-xs text-slate-600">
            Click any bit (#1–#8) to plant the single error there, then watch the interval halve straight onto it in just <strong>3 checks</strong>.
          </p>

          <div className="grid grid-cols-4 sm:grid-cols-8 gap-2">
            {DEMO_ALICE.map((a, i) => {
              const isErr = i === errorPos;
              return (
                <button
                  key={i}
                  type="button"
                  onClick={() => {
                    setErrorPos(i);
                    setWorkStep(0);
                  }}
                  className={`rounded-xl border py-2.5 text-center transition-colors cursor-pointer ${
                    isErr
                      ? 'bg-rose-600 border-rose-600 text-white'
                      : 'bg-white border-slate-200 text-slate-800 hover:bg-slate-50'
                  }`}
                >
                  <div className={`text-xs font-mono ${isErr ? 'text-rose-100' : 'text-slate-400'}`}>
                    #{i + 1}
                  </div>
                  <div className="text-sm font-mono font-bold mt-0.5">
                    {bobBits[i]}
                  </div>
                  <div className={`text-xs ${isErr ? 'text-rose-100' : 'text-slate-500'}`}>
                    {isErr ? 'error' : 'ok'}
                  </div>
                </button>
              );
            })}
          </div>

          <div className="rounded-xl border border-slate-200 bg-slate-50 p-3.5 text-xs space-y-1">
            {trace.steps.slice(0, -1).map((s) => (
              <div key={s.step} className="font-mono text-slate-700">
                Check {s.step}: left [{s.low + 1}..{s.mid + 1}] → P_A={s.leftAliceParity}, P_B={s.leftBobParity} →{' '}
                <strong className={s.chosenHalf === 'left' ? 'text-sky-800' : 'text-amber-800'}>
                  go {s.chosenHalf}
                </strong>
              </div>
            ))}
            <div className="font-mono text-emerald-800 font-semibold pt-1">
              Found bit #{trace.foundIndex + 1} in {trace.totalChecks} checks (= ⌈log₂ 8⌉).
            </div>
          </div>
        </div>
      }
      displayFormulasTex={[
        '\\text{Extra parity bits leaked} = \\lceil \\log_2 k \\rceil',
        '\\text{left mismatch } (P_A \\neq P_B) \\implies [\\text{low},\\, \\text{mid}], \\quad \\text{else } [\\text{mid}+1,\\, \\text{high}]',
      ]}
      formulaNote="Invariant: whenever the active interval has odd error count, at least one half also has odd error count — and BINARY always picks that half."
      symbolRows={SYMBOL_ROWS}
      workedExample={
        <div className="space-y-4">
          <div className="grid grid-cols-4 sm:grid-cols-8 gap-1.5">
            {DEMO_ALICE.map((a, i) => {
              const inActive = i >= currentStep.low && i <= currentStep.high;
              const inLeft = currentStep.chosenHalf !== 'found' && i >= currentStep.low && i <= currentStep.mid;
              const isFound = currentStep.chosenHalf === 'found' && i === currentStep.low;
              return (
                <div
                  key={i}
                  className={`rounded-lg border py-2 text-center font-mono text-xs ${
                    isFound
                      ? 'bg-emerald-600 border-emerald-600 text-white font-bold'
                      : inLeft
                        ? 'bg-sky-100 border-sky-400 text-sky-900 font-semibold'
                        : inActive
                          ? 'bg-amber-50 border-amber-300 text-amber-900'
                          : 'bg-slate-100 border-slate-200 text-slate-400'
                  }`}
                >
                  <div>#{i + 1}</div>
                  <div className="text-sm font-bold">{bobBits[i]}</div>
                </div>
              );
            })}
          </div>

          <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 space-y-1.5 text-xs">
            <div className="font-semibold text-sky-800">
              Step {safeStepIdx + 1} of {trace.steps.length}:{' '}
              {currentStep.chosenHalf === 'found'
                ? 'Error isolated!'
                : `Check left half [${currentStep.low + 1}..${currentStep.mid + 1}]`}
            </div>
            <p className="text-slate-700">{currentStep.note}</p>
          </div>

          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => setWorkStep((s) => Math.max(0, s - 1))}
              disabled={safeStepIdx === 0}
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium rounded-lg border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 disabled:opacity-40 cursor-pointer disabled:cursor-not-allowed"
            >
              <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
              Back
            </button>
            <button
              type="button"
              onClick={() => setWorkStep((s) => Math.min(trace.steps.length - 1, s + 1))}
              disabled={safeStepIdx === trace.steps.length - 1}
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
          <label className="space-y-1.5 block">
            <div className="flex justify-between text-xs font-medium text-slate-700">
              <span>Largest block size shown <MathTex tex="k" /></span>
              <span className="font-mono font-semibold text-sky-800">
                k = {maxK} → {maxChecks} checks (vs {maxK} linear!)
              </span>
            </div>
            <input
              type="range"
              min={3}
              max={7}
              value={Math.log2(maxK)}
              onChange={(e) => setMaxK(Math.pow(2, Number(e.target.value)))}
              className="w-full accent-sky-700 cursor-pointer"
            />
          </label>

          <div className="rounded-xl border border-slate-200 bg-slate-50/60 p-4 overflow-x-auto">
            <svg viewBox="0 0 560 190" className="w-full min-w-[340px] h-auto" role="img" aria-label="Bar chart showing logarithmic growth of binary search parity checks">
              <line x1="48" y1="154" x2="532" y2="154" stroke="#cbd5e1" strokeWidth="1.5" />
              <line x1="48" y1="20" x2="48" y2="154" stroke="#cbd5e1" strokeWidth="1.5" />
              {chartPoints.map((pt, i) => {
                const slot = 460 / chartPoints.length;
                const x = 60 + i * slot + slot * 0.2;
                const w = Math.min(48, slot * 0.6);
                const h = (pt.checks / 7) * 124;
                const y = 154 - h;
                return (
                  <g key={pt.k}>
                    <rect x={x} y={y} width={w} height={h} rx="4" fill="#0369a1" />
                    <text x={x + w / 2} y={y - 6} textAnchor="middle" className="fill-sky-900 text-xs font-mono font-bold">
                      {pt.checks}
                    </text>
                    <text x={x + w / 2} y="174" textAnchor="middle" className="fill-slate-600 text-xs font-mono">
                      k={pt.k}
                    </text>
                  </g>
                );
              })}
            </svg>
          </div>

          <p className="text-xs text-slate-600">
            <strong>Notice:</strong> Doubling the block size <MathTex tex="k" /> only adds <strong>1 single check</strong>! That tiny leakage keeps reconciliation near the theoretical entropy floor.
          </p>
        </div>
      }
      codeLab={
        <LessonCodeLab
          title="BINARY error locator"
          description="Give Alice and Bob equal-length strings with an odd number of differences (e.g., 1 error). Both C++ and JS converge on the flipped index."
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
            { label: 'Checks leaked', value: String(labTrace.totalChecks) },
            {
              label: 'Found position',
              value: labTrace.foundIndex >= 0 ? `#${labTrace.foundIndex + 1} (idx ${labTrace.foundIndex})` : '—',
              tone: 'good',
            },
            {
              label: 'Bits differ there?',
              value:
                labTrace.foundIndex >= 0 && aArr[labTrace.foundIndex] !== bArr[labTrace.foundIndex]
                  ? 'Yes (error fixed!)'
                  : 'No (even/clean)',
              tone:
                labTrace.foundIndex >= 0 && aArr[labTrace.foundIndex] !== bArr[labTrace.foundIndex]
                  ? 'good'
                  : 'warn',
            },
            {
              label: '⌈log₂ k⌉ bound',
              value: aArr.length > 0 ? String(Math.ceil(Math.log2(Math.max(1, aArr.length)))) : '—',
            },
          ]}
          verificationNote="Runs the exact halving rule used inside Cascade’s and BBBSS’s binary search steps."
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
