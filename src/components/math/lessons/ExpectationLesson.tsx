import { useMemo, useState } from 'react';
import { ArrowLeft, ArrowRight, RotateCcw } from 'lucide-react';
import { binomialPmf, discreteExpectation } from '../../../math/core';
import { LessonCodeLab } from '../LessonCodeLab';
import { LessonQuiz, QuizQuestion } from '../LessonQuiz';
import { MathLessonShell, SymbolTableRow } from '../MathLessonShell';
import { MathTex } from '../MathTex';
import { LessonComponentProps } from './XorParityLesson';

const SYMBOL_ROWS: SymbolTableRow[] = [
  {
    symbolTex: 'E[X]',
    sayIt: 'expectation of X',
    meaning: 'The probability-weighted average value of random variable X.',
    example: 'E[sifted] = 0.5 · N',
  },
  {
    symbolTex: '\\mu',
    sayIt: 'mu',
    meaning: 'Short Greek letter often used as another name for E[X].',
    example: 'μ = 12 bits',
  },
  {
    symbolTex: 'x_i, p_i',
    sayIt: 'outcome x_i and prob p_i',
    meaning: 'Each possible numeric outcome multiplied by its probability.',
    example: '1 × 0.5 + 0 × 0.5',
  },
  {
    symbolTex: 'n \\cdot p',
    sayIt: 'n times p',
    meaning: 'Shortcut for expected successes in n independent trials with chance p.',
    example: '24 × 0.5 = 12',
  },
];

const WORKED_STEPS = [
  {
    label: 'Define X = number of bits matched for one photon',
    expr: 'X \\in \\{0, 1\\}, \\qquad P(X = 1) = 0.5, \\quad P(X = 0) = 0.5',
    note: 'A single matched-basis indicator is a Bernoulli coin flip.',
  },
  {
    label: 'Compute expectation for 1 photon',
    expr: 'E[X] = 0 \\cdot 0.5 + 1 \\cdot 0.5 = 0.5',
    note: 'On average, each sent photon contributes half a sifted bit.',
  },
  {
    label: 'Scale to N = 24 photons (linearity of expectation)',
    expr: 'E[X_1 + X_2 + \\cdots + X_{24}] = 24 \\cdot E[X] = 24 \\cdot 0.5 = 12 \\text{ bits}',
    note: 'In BB84, 24 raw photons yield ~12 sifted bits on average — though random runs bounce around 12.',
  },
];

const QUIZ_QUESTIONS: QuizQuestion[] = [
  {
    id: 'exp-1',
    prompt: 'If Alice sends N = 40 photons in BB84, what is the expected number of sifted bits?',
    options: [
      { label: '10 bits', explanation: '10 would be N/4; bases match 50% of the time, not 25%.' },
      { label: '20 bits', isCorrect: true, explanation: 'Correct! E[X] = N · p = 40 · 0.5 = 20 sifted bits.' },
      { label: '40 bits', explanation: 'Bob picks the wrong basis half the time, discarding ~20 bits.' },
    ],
  },
  {
    id: 'exp-2',
    prompt: 'Suppose a 20-bit sifted key has true QBER = 10%. How many errors do we expect in that key?',
    options: [
      { label: '2 errors', isCorrect: true, explanation: 'Correct! E[errors] = 20 × 0.10 = 2 errors.' },
      { label: '10 errors', explanation: '10 is the percentage (10%), not the count out of 20.' },
      { label: '0.1 errors', explanation: '0.1 is the expected error per single bit — multiply by 20 bits.' },
    ],
  },
  {
    id: 'exp-3',
    prompt: 'Does E[X] always have to be an outcome you can actually observe on a single run?',
    options: [
      { label: 'Yes — every run hits E[X]', explanation: 'A single flip is 0 or 1, never 0.5!' },
      { label: 'No — it is the long-run average (e.g., 0.5 for a coin flip)', isCorrect: true, explanation: 'Correct! E[X] is the center of balance, even when it is fractional like 1.5 errors.' },
    ],
  },
];

const CPP_CODE = `double expectation(const std::vector<double>& vals,
                   const std::vector<double>& probs) {
    double sum = 0.0;
    for (size_t i = 0; i < vals.size(); ++i)
        sum += vals[i] * probs[i];
    return sum;
}`;

const JS_CODE = `function expectation(vals, probs) {
  let sum = 0;
  for (let i = 0; i < vals.length; i++) {
    sum += vals[i] * probs[i];
  }
  return sum;
}`;

export function ExpectationLesson(props: LessonComponentProps) {
  // Section 2: Balance-beam discrete weights
  const [pFlip, setPFlip] = useState(0.25);
  const muSingle = discreteExpectation([0, 1], [1 - pFlip, pFlip]);

  // Section 4: Worked example
  const [workStep, setWorkStep] = useState(0);

  // Section 5: Graph lab — Binomial PMF showing E[X] = n * p fulcrum
  const [numN, setNumN] = useState(24);
  const [probPct, setProbPct] = useState(50);
  const p = probPct / 100;
  const dist = useMemo(
    () => Array.from({ length: numN + 1 }, (_, k) => ({ k, prob: binomialPmf(numN, k, p) })),
    [numN, p]
  );
  const maxP = Math.max(...dist.map((d) => d.prob), 0.01);
  const meanVal = numN * p;

  // Section 6: Code lab
  const [rawN, setRawN] = useState(24);
  const [rawP, setRawP] = useState(0.5);
  const labMean = rawN * rawP;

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
          Expectation predicts <strong>~50% sifting yield</strong> in BB84, expected error counts in <strong>Cascade/BBBSS</strong>, and directly defines <strong>Shannon entropy</strong> (the expected surprise of a bit!).
        </p>
      }
      pictureFirst={
        <div className="space-y-4">
          <p className="text-xs text-slate-600">
            Think of <MathTex tex="E[X]" /> as the <strong>balance point (fulcrum)</strong> of a seesaw holding weights <MathTex tex="1 - p" /> at 0 and <MathTex tex="p" /> at 1.
          </p>

          <label className="space-y-1 block">
            <div className="flex justify-between text-xs font-medium text-slate-700">
              <span>Probability of outcome 1 (<MathTex tex="p" />)</span>
              <span className="font-mono font-semibold text-sky-800">{(pFlip * 100).toFixed(0)}%</span>
            </div>
            <input type="range" min={0} max={100} step={5} value={pFlip * 100} onChange={(e) => setPFlip(Number(e.target.value) / 100)} className="w-full accent-sky-700 cursor-pointer" />
          </label>

          <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-4">
            <svg viewBox="0 0 460 110" className="w-full max-w-lg mx-auto h-auto" role="img" aria-label="Balance beam showing expectation between 0 and 1">
              <line x1="60" y1="62" x2="400" y2="62" stroke="#334155" strokeWidth="4" strokeLinecap="round" />
              <circle cx="60" cy="40" r={10 + (1 - pFlip) * 14} fill="#94a3b8" />
              <text x="60" y="88" textAnchor="middle" className="fill-slate-700 text-xs font-mono">0 ({((1 - pFlip) * 100).toFixed(0)}%)</text>
              <circle cx="400" cy="40" r={10 + pFlip * 14} fill="#0369a1" />
              <text x="400" y="88" textAnchor="middle" className="fill-slate-700 text-xs font-mono">1 ({(pFlip * 100).toFixed(0)}%)</text>
              {(() => {
                const fx = 60 + muSingle * 340;
                return (
                  <g>
                    <polygon points={`${fx},64 ${fx - 12},86 ${fx + 12},86`} fill="#047857" />
                    <text x={fx} y="104" textAnchor="middle" className="fill-emerald-900 text-xs font-mono font-bold">
                      E[X]={muSingle.toFixed(2)}
                    </text>
                  </g>
                );
              })()}
            </svg>
          </div>
        </div>
      }
      displayFormulasTex={[
        'E[X] = \\mu = \\sum_i x_i \\, P(X = x_i)',
        '\\text{Binomial}(n, p): \\qquad E[X] = n \\cdot p',
      ]}
      formulaNote="Linearity holds always: E[X + Y] = E[X] + E[Y], even if X and Y are NOT independent."
      symbolRows={SYMBOL_ROWS}
      workedExample={
        <div className="space-y-4">
          <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 space-y-2.5">
            <div className="text-xs font-semibold text-sky-800">
              Step {workStep + 1} of {WORKED_STEPS.length}: {WORKED_STEPS[workStep].label}
            </div>
            <MathTex tex={WORKED_STEPS[workStep].expr} display className="text-slate-900" />
            <p className="text-xs text-slate-600">{WORKED_STEPS[workStep].note}</p>
          </div>
          <div className="flex flex-wrap gap-2">
            <button type="button" onClick={() => setWorkStep((s) => Math.max(0, s - 1))} disabled={workStep === 0} className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium rounded-lg border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 disabled:opacity-40 cursor-pointer disabled:cursor-not-allowed">
              <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" /> Back
            </button>
            <button type="button" onClick={() => setWorkStep((s) => Math.min(WORKED_STEPS.length - 1, s + 1))} disabled={workStep === WORKED_STEPS.length - 1} className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold rounded-lg bg-slate-900 text-white hover:bg-slate-800 disabled:opacity-40 cursor-pointer disabled:cursor-not-allowed">
              Next <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
            </button>
            <button type="button" onClick={() => setWorkStep(0)} className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium rounded-lg border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 cursor-pointer">
              <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" /> Reset
            </button>
          </div>
        </div>
      }
      graphLab={
        <div className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <label className="space-y-1">
              <div className="flex justify-between text-xs font-medium text-slate-700">
                <span>Trials <MathTex tex="n" /> (photons sent)</span>
                <span className="font-mono font-semibold text-slate-900">{numN}</span>
              </div>
              <input type="range" min={8} max={40} step={2} value={numN} onChange={(e) => setNumN(Number(e.target.value))} className="w-full accent-slate-800 cursor-pointer" />
            </label>
            <label className="space-y-1">
              <div className="flex justify-between text-xs font-medium text-slate-700">
                <span>Success rate <MathTex tex="p" /></span>
                <span className="font-mono font-semibold text-sky-800">{probPct}%</span>
              </div>
              <input type="range" min={5} max={90} step={5} value={probPct} onChange={(e) => setProbPct(Number(e.target.value))} className="w-full accent-sky-700 cursor-pointer" />
            </label>
          </div>

          <div className="rounded-xl border border-slate-200 bg-slate-50/60 p-4 overflow-x-auto">
            <svg viewBox="0 0 560 190" className="w-full min-w-[340px] h-auto" role="img" aria-label="Binomial distribution bars with dashed vertical line at expectation E[X] = n times p">
              <line x1="40" y1="154" x2="532" y2="154" stroke="#cbd5e1" strokeWidth="1.5" />
              {dist.map((d) => {
                const slot = 480 / (numN + 1);
                const x = 46 + d.k * slot;
                const h = (d.prob / maxP) * 118;
                const y = 154 - h;
                return (
                  <rect
                    key={d.k}
                    x={x}
                    y={y}
                    width={Math.max(3, slot - 2)}
                    height={h}
                    rx="2"
                    fill="#94a3b8"
                  />
                );
              })}
              {(() => {
                const slot = 480 / (numN + 1);
                const mx = 46 + meanVal * slot + slot / 2;
                return (
                  <g>
                    <line x1={mx} y1="22" x2={mx} y2="154" stroke="#047857" strokeWidth="2.5" strokeDasharray="4 4" />
                    <text x={mx} y="16" textAnchor="middle" className="fill-emerald-900 text-xs font-mono font-bold">
                      E[X]={meanVal.toFixed(1)}
                    </text>
                  </g>
                );
              })()}
              <text x="46" y="175" className="fill-slate-500 text-xs font-mono">0</text>
              <text x="526" y="175" textAnchor="end" className="fill-slate-500 text-xs font-mono">{numN}</text>
            </svg>
          </div>
          <p className="text-xs text-slate-600">
            <strong>Notice:</strong> The green dashed line sits right at the peak — <MathTex tex={`E[X] = ${numN} \\times ${p.toFixed(2)} = ${meanVal.toFixed(1)}`} />.
          </p>
        </div>
      }
      codeLab={
        <LessonCodeLab
          title="Weighted average & Binomial mean"
          description="Compute E[X] = n · p directly for any trial count and probability."
          cppCode={CPP_CODE}
          jsCode={JS_CODE}
          controls={
            <div className="flex flex-wrap gap-4">
              <label className="space-y-1">
                <span className="text-xs font-medium text-slate-700 block">Count n</span>
                <input type="number" min={1} max={10000} value={rawN} onChange={(e) => setRawN(Math.max(1, Number(e.target.value) || 1))} className="w-28 px-3 py-2 rounded-lg border border-slate-300 bg-white font-mono text-sm" />
              </label>
              <label className="space-y-1">
                <span className="text-xs font-medium text-slate-700 block">Probability p (0–1)</span>
                <input type="number" step={0.05} min={0} max={1} value={rawP} onChange={(e) => setRawP(Math.min(1, Math.max(0, Number(e.target.value) || 0)))} className="w-28 px-3 py-2 rounded-lg border border-slate-300 bg-white font-mono text-sm" />
              </label>
            </div>
          }
          outputs={[
            { label: 'E[X] = n · p', value: labMean.toFixed(2), tone: 'good' },
            { label: 'E[misses] = n(1−p)', value: (rawN * (1 - rawP)).toFixed(2) },
            { label: 'Single flip mean', value: rawP.toFixed(2) },
            { label: 'Sum of probs', value: '1.00' },
          ]}
          verificationNote="Try n = 24, p = 0.5 → expects 12 sifted bits in BB84."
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
