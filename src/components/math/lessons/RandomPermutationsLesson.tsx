import { useMemo, useState } from 'react';
import { ArrowLeft, ArrowRight, RotateCcw, Shuffle } from 'lucide-react';
import { makePermutation, twoErrorSplitProbability } from '../../../math/core';
import { LessonCodeLab } from '../LessonCodeLab';
import { LessonQuiz, QuizQuestion } from '../LessonQuiz';
import { MathLessonShell, SymbolTableRow } from '../MathLessonShell';
import { MathTex } from '../MathTex';
import { LessonComponentProps } from './XorParityLesson';

const SYMBOL_ROWS: SymbolTableRow[] = [
  {
    symbolTex: '\\pi',
    sayIt: 'pi (a permutation)',
    meaning: 'A one-to-one shuffling of indices {0, 1, ..., N − 1} with no duplicates or dropped bits.',
    example: '[0,1,2,3] → [2,0,3,1]',
  },
  {
    symbolTex: 'N',
    sayIt: 'key length N',
    meaning: 'Total number of surviving bits being shuffled identically by Alice and Bob.',
    example: 'N = 8',
  },
  {
    symbolTex: 'k',
    sayIt: 'block size k',
    meaning: 'Number of adjacent positions grouped into one parity check after shuffling.',
    example: 'k = 4',
  },
  {
    symbolTex: 'P(\\text{split})',
    sayIt: 'split probability',
    meaning: 'Chance two hidden errors land in DIFFERENT blocks after a uniformly random shuffle.',
    example: '1 − 3/7 = 57.1%',
  },
];

const WORKED_ARR = [0, 1, 2, 3, 4, 5];

const QUIZ_QUESTIONS: QuizQuestion[] = [
  {
    id: 'perm-1',
    prompt: 'Why must Alice and Bob use the SAME random permutation π (shared via a public seed)?',
    options: [
      {
        label: 'So every block parity compares the exact same subset of bits on both sides',
        isCorrect: true,
        explanation: 'Correct! If Alice and Bob shuffled differently, their parity bits would compare unrelated bits.',
      },
      { label: 'To hide the seed from Eve', explanation: 'In QKD reconciliation, the permutation seed can safely be sent publicly.' },
      { label: 'To compress the key to half its length', explanation: 'A permutation only reorders indices; it keeps the exact same N bits.' },
    ],
  },
  {
    id: 'perm-2',
    prompt: 'Two hidden errors sit in an N = 16 bit key. You shuffle uniformly at random into blocks of size k = 4. What is the chance they land in DIFFERENT blocks?',
    options: [
      { label: '20% (3/15)', explanation: '3/15 = 20% is the chance they stay trapped in the SAME block.' },
      { label: '80% (12/15)', isCorrect: true, explanation: 'Correct! Once error 1 is placed, 15 seats remain and 12 of them are in other blocks: 1 − 3/15 = 80%.' },
      { label: '50%', explanation: '50% would only happen if k = 8 (approx half of 16).' },
    ],
  },
  {
    id: 'perm-3',
    prompt: 'What is the main advantage of shuffling between passes in Cascade and Winnow?',
    options: [
      { label: 'It breaks up pairs of hidden even errors so each becomes an odd, detectable error', isCorrect: true, explanation: 'Correct! Separating error pairs exposes them immediately on the next pass.' },
      { label: 'It deletes Eve’s quantum memory', explanation: 'Shuffling is purely classical reordering of surviving bits.' },
      { label: 'It eliminates the need for parity checks', explanation: 'Parity or syndrome checks still run after every shuffle.' },
    ],
  },
];

const CPP_CODE = `std::vector<int> fisherYatesShuffle(int n, uint32_t seed) {
    std::vector<int> pi(n);
    for (int i = 0; i < n; ++i) pi[i] = i;
    std::mt19937 rng(seed);
    for (int i = n - 1; i > 0; --i) {
        std::uniform_int_distribution<int> dist(0, i);
        int j = dist(rng);
        std::swap(pi[i], pi[j]);
    }
    return pi;
}`;

const JS_CODE = `function fisherYatesShuffle(n, seed) {
  const pi = Array.from({ length: n }, (_, i) => i);
  const rand = seededRandom(seed);
  for (let i = n - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [pi[i], pi[j]] = [pi[j], pi[i]];
  }
  return pi;
}`;

export function RandomPermutationsLesson(props: LessonComponentProps) {
  // Section 2: Interactive 8-bit key with 2 hidden errors in block 0
  const [seed, setSeed] = useState(11);
  const N = 8;
  const hiddenErrors = [1, 3]; // Both start in Block 0: {0,1,2,3}
  const perm = useMemo(() => makePermutation(N, seed), [seed]);
  const block0Errors = perm.slice(0, 4).filter((origIdx) => hiddenErrors.includes(origIdx)).length;
  const block1Errors = perm.slice(4, 8).filter((origIdx) => hiddenErrors.includes(origIdx)).length;
  const isSplit = block0Errors === 1 && block1Errors === 1;

  // Section 4: Worked Fisher-Yates trace on 6 items
  const [workStep, setWorkStep] = useState(0);
  const fySteps = useMemo(() => {
    const arr = [...WORKED_ARR];
    const swapJs = [2, 1, 3, 0, 1]; // fixed small demonstration swaps from i=5 down to i=1
    const trace = [
      { i: 5, j: 5, before: [...arr], after: [...arr], note: 'Start with the identity order [0, 1, 2, 3, 4, 5].' },
    ];
    for (let step = 0; step < 5; step++) {
      const i = 5 - step;
      const j = swapJs[step] % (i + 1);
      const before = [...arr];
      [arr[i], arr[j]] = [arr[j], arr[i]];
      trace.push({
        i,
        j,
        before,
        after: [...arr],
        note: `i = ${i}: pick random j ∈ [0..${i}] → j = ${j}. Swap positions ${i} and ${j}.`,
      });
    }
    return trace;
  }, []);

  // Section 5: Graph lab — P(split) = 1 - (k-1)/(N-1)
  const [keyN, setKeyN] = useState(16);
  const [blockK, setBlockK] = useState(4);
  const safeK = Math.min(keyN, blockK);
  const splitProb = twoErrorSplitProbability(keyN, safeK);
  const curvePts = useMemo(() => {
    const pts: { k: number; p: number }[] = [];
    for (let k = 1; k <= keyN; k++) {
      pts.push({ k, p: twoErrorSplitProbability(keyN, k) });
    }
    return pts;
  }, [keyN]);

  // Section 6: Code lab
  const [labN, setLabN] = useState(8);
  const [labSeed, setLabSeed] = useState(42);
  const labPerm = useMemo(() => makePermutation(Math.min(20, Math.max(2, labN)), labSeed), [labN, labSeed]);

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
          <strong>Cascade</strong> (Passes 2 &amp; 3), <strong>BBBSS</strong> (Pass 2), and <strong>Winnow</strong> (between rounds) all shuffle bit positions identically on Alice’s and Bob’s sides so hidden error pairs get split into separate odd-parity blocks.
        </p>
      }
      pictureFirst={
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
            <span className="text-slate-600">
              Errors <strong>#2</strong> and <strong>#4</strong> start trapped together in Block A (hidden even pair). Shuffle to break them apart!
            </span>
            <button
              type="button"
              onClick={() => setSeed((s) => s + 1)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-900 text-white text-xs font-semibold hover:bg-slate-800 cursor-pointer"
            >
              <Shuffle className="w-3.5 h-3.5" aria-hidden="true" />
              Shuffle (seed {seed})
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {[
              { name: 'Block A (first 4)', items: perm.slice(0, 4), count: block0Errors },
              { name: 'Block B (last 4)', items: perm.slice(4, 8), count: block1Errors },
            ].map((blk) => (
              <div
                key={blk.name}
                className={`rounded-xl border p-3 space-y-2 ${
                  blk.count === 1
                    ? 'bg-emerald-50 border-emerald-200'
                    : blk.count === 2
                      ? 'bg-amber-50 border-amber-300'
                      : 'bg-slate-50 border-slate-200'
                }`}
              >
                <div className="flex justify-between text-xs font-semibold">
                  <span className="text-slate-800">{blk.name}</span>
                  <span className={blk.count === 1 ? 'text-emerald-800' : blk.count === 2 ? 'text-amber-900' : 'text-slate-500'}>
                    {blk.count === 1 ? '1 error (CAUGHT)' : blk.count === 2 ? '2 errors (HIDDEN)' : '0 errors'}
                  </span>
                </div>
                <div className="grid grid-cols-4 gap-1.5">
                  {blk.items.map((origIdx) => {
                    const isErr = hiddenErrors.includes(origIdx);
                    return (
                      <div
                        key={origIdx}
                        className={`rounded-lg border py-2 text-center font-mono text-xs font-bold ${
                          isErr
                            ? 'bg-rose-600 border-rose-600 text-white'
                            : 'bg-white border-slate-200 text-slate-700'
                        }`}
                      >
                        #{origIdx + 1}
                      </div>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>

          <div className={`text-xs font-semibold ${isSplit ? 'text-emerald-800' : 'text-amber-800'}`}>
            {isSplit
              ? 'Success! Both blocks now hold 1 odd error — parity flags both immediately.'
              : 'Still paired together in the same block! Click Shuffle again.'}
          </div>
        </div>
      }
      displayFormulasTex={[
        'P(\\text{two errors land in different blocks}) = 1 - \\frac{k - 1}{N - 1}',
        '\\pi : \\{0, 1, \\ldots, N - 1\\} \\to \\{0, 1, \\ldots, N - 1\\} \\quad (\\text{bijection})',
      ]}
      formulaNote="Assumption: uniformly random permutation (Fisher–Yates) over N positions partitioned into equal blocks of size k."
      symbolRows={SYMBOL_ROWS}
      workedExample={
        <div className="space-y-4">
          <div className="flex flex-wrap gap-2">
            {fySteps[workStep].after.map((val, idx) => {
              const swapped = workStep > 0 && (idx === fySteps[workStep].i || idx === fySteps[workStep].j);
              return (
                <div
                  key={idx}
                  className={`rounded-xl border px-3.5 py-2.5 text-center font-mono ${
                    swapped
                      ? 'bg-sky-700 border-sky-700 text-white'
                      : 'bg-white border-slate-200 text-slate-800'
                  }`}
                >
                  <div className={`text-xs ${swapped ? 'text-sky-100' : 'text-slate-400'}`}>idx {idx}</div>
                  <div className="text-lg font-bold">{val}</div>
                </div>
              );
            })}
          </div>
          <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 text-xs text-slate-700">
            <strong>Step {workStep + 1} of {fySteps.length}:</strong> {fySteps[workStep].note}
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
              onClick={() => setWorkStep((s) => Math.min(fySteps.length - 1, s + 1))}
              disabled={workStep === fySteps.length - 1}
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
                <span>Key length <MathTex tex="N" /></span>
                <span className="font-mono font-semibold text-slate-900">{keyN} bits</span>
              </div>
              <input
                type="range"
                min={6}
                max={48}
                step={2}
                value={keyN}
                onChange={(e) => setKeyN(Number(e.target.value))}
                className="w-full accent-slate-800 cursor-pointer"
              />
            </label>
            <label className="space-y-1.5">
              <div className="flex justify-between text-xs font-medium text-slate-700">
                <span>Block size <MathTex tex="k" /></span>
                <span className="font-mono font-semibold text-sky-800">{safeK} bits</span>
              </div>
              <input
                type="range"
                min={2}
                max={keyN}
                value={safeK}
                onChange={(e) => setBlockK(Number(e.target.value))}
                className="w-full accent-sky-700 cursor-pointer"
              />
            </label>
          </div>

          <div className="rounded-xl border border-slate-200 bg-slate-50/60 p-4 overflow-x-auto">
            <svg viewBox="0 0 560 190" className="w-full min-w-[340px] h-auto" role="img" aria-label="Line graph of probability two errors split into different blocks versus block size k">
              <line x1="48" y1="154" x2="532" y2="154" stroke="#cbd5e1" strokeWidth="1.5" />
              <line x1="48" y1="20" x2="48" y2="154" stroke="#cbd5e1" strokeWidth="1.5" />
              {[0, 0.5, 1].map((v) => {
                const y = 154 - v * 124;
                return (
                  <g key={v}>
                    <line x1="44" y1={y} x2="532" y2={y} stroke="#e2e8f0" strokeDasharray="3 3" />
                    <text x="40" y={y + 4} textAnchor="end" className="fill-slate-500 text-xs font-mono">
                      {(v * 100).toFixed(0)}%
                    </text>
                  </g>
                );
              })}
              <polyline
                fill="none"
                stroke="#0369a1"
                strokeWidth="2.5"
                points={curvePts
                  .map((pt) => `${48 + ((pt.k - 1) / Math.max(1, keyN - 1)) * 484},${154 - pt.p * 124}`)
                  .join(' ')}
              />
              {(() => {
                const x = 48 + ((safeK - 1) / Math.max(1, keyN - 1)) * 484;
                const y = 154 - splitProb * 124;
                return (
                  <g>
                    <circle cx={x} cy={y} r="6" fill="#047857" stroke="#fff" strokeWidth="2" />
                    <text x={Math.min(470, Math.max(88, x))} y={Math.max(18, y - 10)} textAnchor="middle" className="fill-emerald-900 text-xs font-mono font-bold">
                      k={safeK}: {(splitProb * 100).toFixed(1)}%
                    </text>
                  </g>
                );
              })()}
              <text x="48" y="176" className="fill-slate-500 text-xs font-mono">k=1</text>
              <text x="532" y="176" textAnchor="end" className="fill-slate-500 text-xs font-mono">k={keyN}</text>
            </svg>
          </div>

          <p className="text-xs text-slate-600">
            <strong>Notice:</strong> For any reasonable block size <MathTex tex="k \ll N" />, a random shuffle splits a hidden error pair with high probability — {(splitProb * 100).toFixed(1)}% right now!
          </p>
        </div>
      }
      codeLab={
        <LessonCodeLab
          title="Seeded Fisher–Yates permutation"
          description="Both C++ and JavaScript generate a uniformly random unbiased permutation in O(N) time using a single shared seed."
          cppCode={CPP_CODE}
          jsCode={JS_CODE}
          controls={
            <div className="flex flex-wrap gap-4">
              <label className="space-y-1">
                <span className="text-xs font-medium text-slate-700 block">Length N (2–20)</span>
                <input
                  type="number"
                  min={2}
                  max={20}
                  value={labN}
                  onChange={(e) => setLabN(Math.min(20, Math.max(2, Number(e.target.value) || 2)))}
                  className="w-28 px-3 py-2 rounded-lg border border-slate-300 bg-white font-mono text-sm"
                />
              </label>
              <label className="space-y-1">
                <span className="text-xs font-medium text-slate-700 block">Shared seed</span>
                <input
                  type="number"
                  value={labSeed}
                  onChange={(e) => setLabSeed(Number(e.target.value) || 0)}
                  className="w-28 px-3 py-2 rounded-lg border border-slate-300 bg-white font-mono text-sm"
                />
              </label>
            </div>
          }
          outputs={[
            { label: 'Permutation π', value: `[${labPerm.join(', ')}]`, tone: 'good' },
            { label: 'Unique items', value: `${new Set(labPerm).size} / ${labPerm.length}` },
            { label: 'P(split, k=4)', value: `${(twoErrorSplitProbability(Math.max(4, labPerm.length), Math.min(4, labPerm.length)) * 100).toFixed(1)}%` },
            { label: 'Total N!', value: labPerm.length <= 12 ? String(Array.from({ length: labPerm.length }, (_, i) => i + 1).reduce((a, b) => a * b, 1)) : 'huge' },
          ]}
          verificationNote="Notice every index appears exactly once — guaranteed by Fisher–Yates swapping."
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
