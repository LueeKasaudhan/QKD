import { useMemo, useState } from 'react';
import { ArrowLeft, ArrowRight, RotateCcw } from 'lucide-react';
import {
  bb84AsymptoticRate,
  binaryEntropy,
  computeQber,
  expectedQberWithEve,
  parseBits,
} from '../../../math/core';
import { LessonCodeLab } from '../LessonCodeLab';
import { LessonQuiz, QuizQuestion } from '../LessonQuiz';
import { MathLessonShell, SymbolTableRow } from '../MathLessonShell';
import { MathTex } from '../MathTex';
import { LessonComponentProps } from './XorParityLesson';

const SYMBOL_ROWS: SymbolTableRow[] = [
  {
    symbolTex: 'Q',
    sayIt: 'QBER (quantum bit error rate)',
    meaning: 'Fraction of sampled sifted bits where Alice and Bob disagree.',
    example: '2 / 20 = 0.10 (10%)',
  },
  {
    symbolTex: 'e',
    sayIt: 'error count e',
    meaning: 'Number of mismatched bits found inside the public sample.',
    example: 'e = 2',
  },
  {
    symbolTex: 'm',
    sayIt: 'sample size m',
    meaning: 'How many sifted bits Alice and Bob compare publicly (then discard).',
    example: 'm = 20',
  },
  {
    symbolTex: 'h(Q)',
    sayIt: 'binary entropy of Q',
    meaning: 'Entropy in bits of a coin flip with bias Q (reaches 0.50 at Q ≈ 0.11).',
    example: 'h(0.11) ≈ 0.500',
  },
];

const WORKED_STEPS = [
  {
    title: 'Sample m = 12 sifted bits',
    expr: '\\text{Alice: } 101100101101 \\qquad \\text{Bob: } 100100101111',
    note: 'Alice and Bob sacrifice these 12 matched-basis bits publicly to check for Eve.',
  },
  {
    title: 'Count the disagreements',
    expr: 'e = 2 \\quad (\\text{positions } 3 \\text{ and } 11 \\text{ differ})',
    note: 'All other 10 sampled positions match.',
  },
  {
    title: 'Divide errors by sample size',
    expr: 'Q = \\frac{e}{m} = \\frac{2}{12} \\approx 0.167 = 16.7\\%',
    note: 'Now compare against the 11% Shor-Preskill asymptotic bound.',
  },
  {
    title: 'Apply the abort decision',
    expr: '16.7\\% > 11\\% \\implies \\text{ABORT (discard all keys)}',
    note: 'Even with h(0.167) ≈ 0.650, the asymptotic rate 1 − 2h(Q) = −0.30 is negative, so no secret key can be distilled.',
  },
];

const QUIZ_QUESTIONS: QuizQuestion[] = [
  {
    id: 'qber-1',
    prompt: 'Alice and Bob compare 25 sifted bits and find 2 mismatches. What is QBER?',
    options: [
      { label: '2%', explanation: '2% would be 2 mismatches out of 100 bits, not 25.' },
      { label: '8%', isCorrect: true, explanation: 'Correct! 2 / 25 = 0.08 = 8%, which is below the 11% BB84 bound.' },
      { label: '12.5%', explanation: '12.5% is 1/8 = 2/16, not 2/25.' },
    ],
  },
  {
    id: 'qber-2',
    prompt: 'If Eve performs an intercept-resend attack on 100% of photons (with zero channel noise), what QBER do Alice and Bob expect on matched bases?',
    options: [
      { label: '0%', explanation: 'Eve picks the wrong basis half the time, disturbing those qubits.' },
      { label: '11%', explanation: '11% is the security abort threshold, not Eve’s induced error rate.' },
      { label: '25%', isCorrect: true, explanation: 'Correct! 50% chance Eve chooses the wrong basis × 50% chance Bob flips = 25%.' },
      { label: '50%', explanation: 'When Eve guesses the right basis (50%), she adds 0 errors; wrong basis gives 50% errors → 0.5 × 0.5 = 25%.' },
    ],
  },
  {
    id: 'qber-3',
    prompt: 'Why is the famous BB84 asymptotic threshold about 11%?',
    options: [
      {
        label: 'Because 1 − 2·h(Q) hits zero when h(Q) = 0.5 (at Q ≈ 11.0%)',
        isCorrect: true,
        explanation: 'Correct! Error correction leaks h(Q) and privacy amplification removes another h(Q); past 11%, nothing stays secret.',
      },
      { label: 'Because fibers physically snap past 11% loss', explanation: 'QBER measures bit flips, not physical fiber damage.' },
      { label: 'Because Cascade can only fix 11 bits', explanation: 'Cascade scales to any key length; the 11% limit comes from information theory.' },
    ],
  },
  {
    id: 'qber-4',
    prompt: 'What happens to the bits Alice and Bob revealed to estimate QBER?',
    options: [
      { label: 'They are reused as the final key', explanation: 'Never! Eve heard them on the public channel.' },
      { label: 'They are discarded before error correction', isCorrect: true, explanation: 'Correct! Publicly compared sample bits are thrown away permanently.' },
    ],
  },
];

const CPP_CODE = `double computeQber(const std::string& alice, const std::string& bob) {
    int n = std::min(alice.size(), bob.size());
    if (n == 0) return 0.0;
    int errors = 0;
    for (int i = 0; i < n; ++i) {
        if (alice[i] != bob[i]) errors++;
    }
    return static_cast<double>(errors) / n;
}`;

const JS_CODE = `function computeQber(alice, bob) {
  const n = Math.min(alice.length, bob.length);
  if (n === 0) return 0;
  let errors = 0;
  for (let i = 0; i < n; i++) {
    if (alice[i] !== bob[i]) errors++;
  }
  return errors / n;
}`;

export function QberLesson(props: LessonComponentProps) {
  // Section 2: Interactive 12-bit sample strip
  const [aliceSample] = useState([1, 0, 1, 1, 0, 0, 1, 0, 1, 1, 0, 1]);
  const [flippedMask, setFlippedMask] = useState<boolean[]>(
    [false, false, true, false, false, false, false, false, false, false, false, false]
  );
  const sampleErrors = flippedMask.filter(Boolean).length;
  const sampleQber = computeQber(sampleErrors, aliceSample.length);
  const sampleAbort = sampleQber > 0.11;

  // Section 4: Worked example
  const [workStep, setWorkStep] = useState(0);

  // Section 5: Graph lab — asymptotic rate 1 - 2h(Q) + Eve intercept slider
  const [channelNoisePct, setChannelNoisePct] = useState(3);
  const [evePct, setEvePct] = useState(0);
  const combinedQ = expectedQberWithEve(channelNoisePct / 100, evePct / 100);
  const currentRate = bb84AsymptoticRate(combinedQ);

  const curvePoints = useMemo(() => {
    const pts: { q: number; r: number }[] = [];
    for (let i = 0; i <= 50; i++) {
      const q = (i / 50) * 0.28;
      pts.push({ q, r: bb84AsymptoticRate(q) });
    }
    return pts;
  }, []);

  // Section 6: Code lab
  const [rawA, setRawA] = useState('101100101101');
  const [rawB, setRawB] = useState('100100101101');
  const bitsA = useMemo(() => parseBits(rawA), [rawA]);
  const bitsB = useMemo(() => parseBits(rawB), [rawB]);
  const comparedLen = Math.min(bitsA.length, bitsB.length);
  const diffCount = useMemo(() => {
    let c = 0;
    for (let i = 0; i < comparedLen; i++) if (bitsA[i] !== bitsB[i]) c++;
    return c;
  }, [bitsA, bitsB, comparedLen]);
  const labQber = computeQber(diffCount, comparedLen);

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
          <strong>BB84</strong> estimates QBER on a random sample of sifted bits and immediately <strong>aborts</strong> if it crosses <strong>11%</strong>.
          <strong> Cascade</strong> and <strong>BBBSS</strong> also use QBER to pick starting block sizes.
        </p>
      }
      pictureFirst={
        <div className="space-y-4">
          <p className="text-xs text-slate-600">
            Click any bit in Bob’s 12-bit sample to inject or remove a transmission flip. Watch QBER cross the 11% safety gate!
          </p>

          <div className="grid grid-cols-6 sm:grid-cols-12 gap-1.5">
            {aliceSample.map((aBit, i) => {
              const flipped = flippedMask[i];
              const bBit = flipped ? aBit ^ 1 : aBit;
              return (
                <button
                  key={i}
                  type="button"
                  onClick={() =>
                    setFlippedMask((prev) => prev.map((v, idx) => (idx === i ? !v : v)))
                  }
                  className={`rounded-lg border py-2 text-center transition-colors cursor-pointer ${
                    flipped
                      ? 'bg-rose-50 border-rose-300 text-rose-900'
                      : 'bg-white border-slate-200 text-slate-800 hover:bg-slate-50'
                  }`}
                >
                  <div className="text-xs text-slate-400 font-mono">A:{aBit}</div>
                  <div className={`text-sm font-mono font-bold ${flipped ? 'text-rose-700' : 'text-emerald-700'}`}>
                    B:{bBit}
                  </div>
                </button>
              );
            })}
          </div>

          <div
            className={`rounded-xl border px-4 py-3 flex flex-wrap items-center justify-between gap-2 text-xs ${
              sampleAbort
                ? 'bg-rose-50 border-rose-200 text-rose-900'
                : 'bg-emerald-50 border-emerald-200 text-emerald-900'
            }`}
          >
            <div className="font-mono">
              QBER = {sampleErrors} / {aliceSample.length} ={' '}
              <strong>{(sampleQber * 100).toFixed(1)}%</strong>
            </div>
            <div className="font-semibold">
              {sampleAbort ? 'ABORT: Above 11% BB84 bound' : 'SAFE: Below 11% — proceed to reconciliation'}
            </div>
          </div>
        </div>
      }
      displayFormulasTex={[
        'Q = \\frac{\\#\\{\\text{mismatched sample bits}\\}}{|\\text{sample}|} = \\frac{e}{m}',
        'R_{\\text{asymp}}(Q) = \\max\\bigl(0,\\; 1 - 2h(Q)\\bigr) \\quad \\bigl(\\text{hits } 0 \\text{ at } Q \\approx 11.0\\%\\bigr)',
      ]}
      formulaNote="Assumption: Shor–Preskill bound assumes asymptotic (very long) keys and independent errors; real finite keys require an even tighter margin."
      symbolRows={SYMBOL_ROWS}
      workedExample={
        <div className="space-y-4">
          <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 space-y-2.5">
            <div className="text-xs font-semibold text-sky-800">
              Step {workStep + 1} of {WORKED_STEPS.length}: {WORKED_STEPS[workStep].title}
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
                <span>Channel noise <MathTex tex="q_0" /></span>
                <span className="font-mono font-semibold text-slate-900">{channelNoisePct}%</span>
              </div>
              <input
                type="range"
                min={0}
                max={15}
                step={0.5}
                value={channelNoisePct}
                onChange={(e) => setChannelNoisePct(Number(e.target.value))}
                className="w-full accent-slate-800 cursor-pointer"
              />
            </label>
            <label className="space-y-1.5">
              <div className="flex justify-between text-xs font-medium text-slate-700">
                <span>Eve intercept fraction</span>
                <span className="font-mono font-semibold text-rose-700">{evePct}%</span>
              </div>
              <input
                type="range"
                min={0}
                max={100}
                step={5}
                value={evePct}
                onChange={(e) => setEvePct(Number(e.target.value))}
                className="w-full accent-rose-600 cursor-pointer"
              />
            </label>
          </div>

          <div className="rounded-xl border border-slate-200 bg-slate-50/60 p-4 overflow-x-auto">
            <svg viewBox="0 0 560 210" className="w-full min-w-[360px] h-auto" role="img" aria-label="BB84 asymptotic secret key rate versus QBER">
              {/* Axes */}
              <line x1="52" y1="168" x2="532" y2="168" stroke="#cbd5e1" strokeWidth="1.5" />
              <line x1="52" y1="20" x2="52" y2="168" stroke="#cbd5e1" strokeWidth="1.5" />
              {/* 11% threshold line */}
              <line
                x1={52 + (0.11 / 0.28) * 480}
                y1="20"
                x2={52 + (0.11 / 0.28) * 480}
                y2="168"
                stroke="#e11d48"
                strokeDasharray="4 4"
                strokeWidth="1.5"
              />
              <text
                x={52 + (0.11 / 0.28) * 480 + 5}
                y="34"
                className="fill-rose-700 text-xs font-mono font-semibold"
              >
                11% bound
              </text>
              {/* Y ticks */}
              {[0, 0.5, 1.0].map((v) => {
                const y = 168 - v * 140;
                return (
                  <g key={v}>
                    <line x1="48" y1={y} x2="532" y2={y} stroke="#e2e8f0" strokeDasharray="3 3" />
                    <text x="44" y={y + 4} textAnchor="end" className="fill-slate-500 text-xs font-mono">
                      {v.toFixed(1)}
                    </text>
                  </g>
                );
              })}
              {/* X ticks */}
              {[0, 0.05, 0.11, 0.2, 0.25].map((q) => {
                const x = 52 + (q / 0.28) * 480;
                return (
                  <text key={q} x={x} y="188" textAnchor="middle" className="fill-slate-600 text-xs font-mono">
                    {(q * 100).toFixed(0)}%
                  </text>
                );
              })}
              {/* Curve */}
              <polyline
                fill="none"
                stroke="#0369a1"
                strokeWidth="2.5"
                points={curvePoints
                  .map((pt) => `${52 + (pt.q / 0.28) * 480},${168 - pt.r * 140}`)
                  .join(' ')}
              />
              {/* Active dot */}
              {(() => {
                const clampedQ = Math.min(0.28, combinedQ);
                const x = 52 + (clampedQ / 0.28) * 480;
                const y = 168 - currentRate * 140;
                return (
                  <g>
                    <circle cx={x} cy={y} r="6.5" fill={combinedQ > 0.11 ? '#e11d48' : '#047857'} stroke="#fff" strokeWidth="2" />
                    <text x={Math.min(485, Math.max(70, x))} y={Math.max(18, y - 12)} textAnchor="middle" className="fill-slate-900 text-xs font-mono font-bold">
                      Q={(combinedQ * 100).toFixed(1)}% · R={currentRate.toFixed(2)}
                    </text>
                  </g>
                );
              })()}
            </svg>
          </div>

          <p className="text-xs text-slate-600">
            <strong>Notice:</strong> Slide Eve up to 50% (like BB84’s Eve preset): QBER jumps to{' '}
            <span className="font-mono font-semibold">{(expectedQberWithEve(channelNoisePct / 100, 0.5) * 100).toFixed(1)}%</span>, crashing past 11% where <MathTex tex={`1 - 2h(Q) = 0`} />! (Currently <MathTex tex={`h(Q) = ${binaryEntropy(combinedQ).toFixed(3)}`} />.)
          </p>
        </div>
      }
      codeLab={
        <LessonCodeLab
          title="Sample QBER calculator"
          description="Edit Alice’s and Bob’s revealed sample strings to compute QBER and check the 11% BB84 abort gate."
          cppCode={CPP_CODE}
          jsCode={JS_CODE}
          controls={
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <label className="space-y-1">
                <span className="text-xs font-medium text-slate-700 block">Alice sample</span>
                <input
                  type="text"
                  value={rawA}
                  onChange={(e) => setRawA(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 bg-white font-mono text-sm"
                />
              </label>
              <label className="space-y-1">
                <span className="text-xs font-medium text-slate-700 block">Bob sample</span>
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
            { label: 'Compared bits (m)', value: String(comparedLen) },
            { label: 'Mismatches (e)', value: String(diffCount) },
            {
              label: 'QBER',
              value: `${(labQber * 100).toFixed(1)}%`,
              tone: labQber > 0.11 ? 'bad' : 'good',
            },
            {
              label: 'Status',
              value: comparedLen === 0 ? 'Need bits' : labQber > 0.11 ? 'ABORT (>11%)' : 'SAFE (≤11%)',
              tone: comparedLen === 0 ? 'warn' : labQber > 0.11 ? 'bad' : 'good',
            },
          ]}
          verificationNote="Matches BB84’s exact 11% threshold constant (QBER_THRESHOLD = 0.11) in src/algorithms/bb84.ts."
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
