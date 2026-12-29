import { useState } from 'react';
import { ArrowLeft, ArrowRight, RotateCcw } from 'lucide-react';
import { binaryEntropy, theorem1CachinBound } from '../../../math/core';
import { LessonCodeLab } from '../LessonCodeLab';
import { LessonQuiz, QuizQuestion } from '../LessonQuiz';
import { MathLessonShell, SymbolTableRow } from '../MathLessonShell';
import { MathTex } from '../MathTex';
import { LessonComponentProps } from './XorParityLesson';

const SYMBOL_ROWS: SymbolTableRow[] = [
  {
    symbolTex: 'n',
    sayIt: 'reconciled key length',
    meaning: 'Bits left after basis sifting and sacrificing the QBER sample.',
    example: '1,000 bits',
  },
  {
    symbolTex: 'Q',
    sayIt: 'QBER',
    meaning: 'Bit error rate estimated from the sacrificed sample (plus confidence margin).',
    example: '5% = 0.05',
  },
  {
    symbolTex: '|M| = f_{\\text{EC}} n h(Q)',
    sayIt: 'EC leakage',
    meaning: 'Public bits revealed during error correction (Cascade, Winnow, or BBBSS).',
    example: '≈ 332 bits',
  },
  {
    symbolTex: '2s + 2 + d',
    sayIt: 'finite-key reserve',
    meaning: 'Cachin confidence reserve (2s + 2) plus Theorem 1 safety margin d.',
    example: '62 + 10 = 72 bits',
  },
  {
    symbolTex: 'k',
    sayIt: 'final secret key length',
    meaning: 'Number of output bits produced by the Toeplitz hash K = Tx mod 2.',
    example: '310 certified bits',
  },
];

const WORKED_STEPS = [
  {
    label: 'Start with reconciled bits n = 1,000 at Q = 5%',
    expr: 'h(0.05) \\approx 0.2864',
    note: 'Assume BB84 individual attacks, so Eve’s per-bit uncertainty is at most h(Q) ≈ 0.2864 bits.',
  },
  {
    label: 'Subtract Eve’s quantum wiretap bound',
    expr: 'H_2 \\approx n\\bigl(1 - h(Q)\\bigr) = 1000(1 - 0.2864) \\approx 713.6 \\text{ bits}',
    note: 'This is how much raw randomness survived Eve’s attack on the quantum channel.',
  },
  {
    label: 'Subtract practical EC leakage |M| (f_EC = 1.16)',
    expr: '|M| = 1.16 \\times 1000 \\times 0.2864 \\approx 332.2 \\text{ bits}',
    note: 'Cascade leaks slightly above Shannon’s minimum n·h(Q) ≈ 286.4 bits.',
  },
  {
    label: 'Subtract finite-key Cachin margin & safety d',
    expr: 'k = \\lfloor 713.6 - 332.2 - (2s + 2) - d \\rfloor',
    note: 'For s = 20 and d = 10: 713.6 − 332.2 − 42 − 10 ≈ 329 certified secret bits!',
  },
  {
    label: 'Compare with asymptotic BB84 rate',
    expr: 'r_{\\infty} = \\max\\bigl(0,\\; 1 - 2h(Q)\\bigr) = 1 - 0.5728 = 42.7\\%',
    note: 'As n grows huge, the fixed overhead (2s + 2 + d) shrinks toward zero relative to n!',
  },
];

const QUIZ_QUESTIONS: QuizQuestion[] = [
  {
    id: 'fkl-1',
    prompt: 'In the asymptotic BB84 rate r = 1 − 2h(Q), why does h(Q) appear TWICE?',
    options: [
      {
        label: 'Once for Eve’s quantum info, and once for error-correction leakage',
        isCorrect: true,
        explanation: 'Correct! 1 − h(Q) survives Eve, then subtracting h(Q) for ideal EC leaves 1 − 2h(Q).',
      },
      {
        label: 'Because Alice sends every qubit twice',
        explanation: 'Each sifted bit is sent once; the factor of 2 covers Eve + reconciliation.',
      },
    ],
  },
  {
    id: 'fkl-2',
    prompt: 'Why is the finite-key output k SMALLER than the asymptotic prediction n(1 − 2h(Q))?',
    options: [
      {
        label: 'Practical EC has f_EC > 1, plus Cachin’s 2s + 2 and margin d are subtracted',
        isCorrect: true,
        explanation: 'Exactly! Real runs pay both an efficiency overhead and a finite-size security reserve.',
      },
      {
        label: 'Because Toeplitz matrices randomly delete half the output',
        explanation: 'Toeplitz outputs exactly the k bits you choose.',
      },
    ],
  },
  {
    id: 'fkl-3',
    prompt: 'At what QBER does the ideal asymptotic BB84 rate 1 − 2h(Q) hit zero?',
    options: [
      {
        label: 'About 11% (where h(Q) ≈ 0.5)',
        isCorrect: true,
        explanation: 'Yes! 1 − 2(0.5) = 0 — above 11% you cannot distill a secret key with one-way BB84.',
      },
      {
        label: 'About 25%',
        explanation: '25% is the QBER caused by full intercept-resend Eve — far past the 11% abort limit!',
      },
    ],
  },
];

const CPP_CODE = `#include <algorithm>
#include <cmath>
int finalKeyLength(int n, double qber, double effEC, int s, int d) {
    double h = (qber <= 0 || qber >= 1) ? 0.0
        : -qber * std::log2(qber) - (1 - qber) * std::log2(1 - qber);
    double h2Est = n * (1.0 - h);
    double leakM = effEC * n * h;
    double raw = h2Est - leakM - (2.0 * s + 2.0) - d;
    return std::max(0, static_cast<int>(std::floor(raw)));
}`;

const JS_CODE = `function finalKeyLength(n, qber, effEC, s, d) {
  const h = (qber <= 0 || qber >= 1) ? 0
    : -qber * Math.log2(qber) - (1 - qber) * Math.log2(1 - qber);
  const h2Est = n * (1 - h);
  const leakM = effEC * n * h;
  return Math.max(0, Math.floor(h2Est - leakM - (2 * s + 2) - d));
}`;

export function FinalKeyLengthLesson(props: LessonComponentProps) {
  const [nBits, setNBits] = useState(1000);
  const [qberPct, setQberPct] = useState(5);
  const [effEC, setEffEC] = useState(1.16);
  const [securityS, setSecurityS] = useState(20);
  const [marginD, setMarginD] = useState(10);
  const [workStep, setWorkStep] = useState(0);

  const q = qberPct / 100;
  const hQ = binaryEntropy(q);
  const h2Est = nBits * (1 - hQ);
  const leakM = effEC * nBits * hQ;
  const cachinReserve = 2 * securityS + 2;
  const certifiedK = Math.max(0, Math.floor(h2Est - leakM - cachinReserve - marginD));
  const asymptoticK = Math.max(0, Math.floor(nBits * (1 - 2 * hQ)));

  const thmCheck = theorem1CachinBound({
    initialH2: h2Est,
    leakedM: leakM,
    securityS,
    outputK: certifiedK,
    epsilon: 1,
  });

  const segments = [
    { label: 'Eve quantum h(Q)', val: nBits * hQ, color: 'bg-rose-500' },
    { label: 'EC leak |M|', val: leakM, color: 'bg-amber-500' },
    { label: '2s + 2 + d reserve', val: cachinReserve + marginD, color: 'bg-sky-500' },
    { label: 'Secret key k', val: certifiedK, color: 'bg-emerald-600' },
  ];
  const barTotal = Math.max(nBits, segments.reduce((a, b) => a + b.val, 0));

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
          This is the grand finale of QKD: combining everything from <strong>BB84</strong>, <strong>error correction</strong>, and <strong>Privacy Amplification</strong> into one subtraction ledger that tells you how many certified secret bits <MathTex tex="k" /> you actually get.
        </p>
      }
      pictureFirst={
        <div className="space-y-4">
          <div className="space-y-1.5">
            <div className="flex justify-between text-xs text-slate-600">
              <span>Where every single one of your {nBits.toLocaleString()} reconciled bits goes</span>
              <span className="font-mono font-semibold text-emerald-800">{certifiedK} secret bits</span>
            </div>
            <div className="h-7 rounded-xl bg-slate-200 overflow-hidden flex text-xs font-mono font-semibold text-white">
              {segments.map((seg) => (
                <div
                  key={seg.label}
                  className={`${seg.color} flex items-center justify-center transition-all`}
                  style={{ width: `${(seg.val / barTotal) * 100}%` }}
                  title={`${seg.label}: ${seg.val.toFixed(0)} bits`}
                >
                  {seg.val / barTotal >= 0.14 ? Math.round(seg.val) : ''}
                </div>
              ))}
            </div>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs">
            {segments.map((seg) => (
              <div key={seg.label} className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 flex items-center gap-2">
                <span className={`w-2.5 h-2.5 rounded-sm shrink-0 ${seg.color}`} />
                <div className="min-w-0">
                  <div className="text-slate-500 truncate">{seg.label}</div>
                  <div className="font-mono font-semibold text-slate-900">{Math.round(seg.val)} bits</div>
                </div>
              </div>
            ))}
          </div>
        </div>
      }
      displayFormulasTex={[
        'k = \\Bigl\\lfloor \\underbrace{n\\bigl(1 - h(Q)\\bigr)}_{\\text{survives Eve}} - \\underbrace{f_{\\text{EC}}\\,n\\,h(Q)}_{|M|} - \\underbrace{(2s + 2)}_{\\text{Cachin}} - \\underbrace{d}_{\\text{safety}} \\Bigr\\rfloor',
        'r_{\\infty} = \\max\\bigl(0,\\; 1 - 2h(Q)\\bigr)',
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
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            <label className="space-y-1 block">
              <div className="flex justify-between text-xs font-medium text-slate-700">
                <span>Reconciled n</span>
                <span className="font-mono font-semibold text-slate-900">{nBits}</span>
              </div>
              <input type="range" min={200} max={5000} step={100} value={nBits} onChange={(e) => setNBits(Number(e.target.value))} className="w-full accent-emerald-700 cursor-pointer" />
            </label>
            <label className="space-y-1 block">
              <div className="flex justify-between text-xs font-medium text-slate-700">
                <span>QBER Q</span>
                <span className="font-mono font-semibold text-slate-900">{qberPct}%</span>
              </div>
              <input type="range" min={0} max={14} step={0.5} value={qberPct} onChange={(e) => setQberPct(Number(e.target.value))} className="w-full accent-rose-600 cursor-pointer" />
            </label>
            <label className="space-y-1 block">
              <div className="flex justify-between text-xs font-medium text-slate-700">
                <span>EC efficiency f</span>
                <span className="font-mono font-semibold text-slate-900">{effEC.toFixed(2)}×</span>
              </div>
              <input type="range" min={1.0} max={1.6} step={0.02} value={effEC} onChange={(e) => setEffEC(Number(e.target.value))} className="w-full accent-amber-600 cursor-pointer" />
            </label>
            <label className="space-y-1 block">
              <div className="flex justify-between text-xs font-medium text-slate-700">
                <span>Confidence s</span>
                <span className="font-mono font-semibold text-slate-900">{securityS}</span>
              </div>
              <input type="range" min={5} max={50} step={5} value={securityS} onChange={(e) => setSecurityS(Number(e.target.value))} className="w-full accent-sky-700 cursor-pointer" />
            </label>
            <label className="space-y-1 block">
              <div className="flex justify-between text-xs font-medium text-slate-700">
                <span>Safety margin d</span>
                <span className="font-mono font-semibold text-slate-900">{marginD}</span>
              </div>
              <input type="range" min={2} max={40} step={2} value={marginD} onChange={(e) => setMarginD(Number(e.target.value))} className="w-full accent-slate-900 cursor-pointer" />
            </label>
          </div>
          <p className="text-xs text-slate-600">
            <strong>Notice:</strong> Slide <MathTex tex="n" /> up to 5,000 and watch finite-key <MathTex tex="k/n" /> climb toward the asymptotic ideal <MathTex tex="1 - 2h(Q)" />! <em>Assumption:</em> authenticated classical channel and accurate QBER upper bound.
          </p>
        </div>
      }
      codeLab={
        <LessonCodeLab
          title="End-to-end key length ledger"
          description="Live comparison of finite-key certified output vs asymptotic limit."
          cppCode={CPP_CODE}
          jsCode={JS_CODE}
          controls={
            <div className="text-xs text-slate-600">
              n={nBits}, Q={qberPct}%, f={effEC.toFixed(2)}, s={securityS}, d={marginD}.
            </div>
          }
          outputs={[
            { label: 'Certified key k', value: `${certifiedK} bits`, tone: certifiedK > 0 ? 'good' : 'bad' },
            { label: 'Finite rate k/n', value: `${((certifiedK / nBits) * 100).toFixed(1)}%` },
            { label: 'Asymptotic n(1−2h(Q))', value: `${asymptoticK} bits` },
            { label: 'Eve leak 2⁻ᵈ/ln 2', value: `${thmCheck.leakBoundBits.toExponential(2)}`, tone: certifiedK > 0 ? 'good' : 'warn' },
          ]}
          verificationNote="Combines binaryEntropy() and theorem1CachinBound() — note that real composable finite-key proofs add sample-estimation uncertainty on Q."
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
