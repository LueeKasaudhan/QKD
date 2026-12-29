import { useMemo, useState } from 'react';
import { ArrowLeft, ArrowRight, RotateCcw } from 'lucide-react';
import { binomialPmf, sampleProportionStdDev } from '../../../math/core';
import { LessonCodeLab } from '../LessonCodeLab';
import { LessonQuiz, QuizQuestion } from '../LessonQuiz';
import { MathLessonShell, SymbolTableRow } from '../MathLessonShell';
import { MathTex } from '../MathTex';
import { LessonComponentProps } from './XorParityLesson';

const SYMBOL_ROWS: SymbolTableRow[] = [
  {
    symbolTex: '\\operatorname{Var}(X)',
    sayIt: 'variance of X',
    meaning: 'Average squared distance from the mean E[X]. Larger means wider random swings.',
    example: 'p(1 − p)',
  },
  {
    symbolTex: '\\sigma',
    sayIt: 'sigma (std dev)',
    meaning: 'Square root of variance — brings units back to normal (bits or %).',
    example: 'σ = √Var(X)',
  },
  {
    symbolTex: 'p(1 - p)',
    sayIt: 'Bernoulli variance',
    meaning: 'Peaks at p = 0.5 (most uncertain = 0.25); equals 0 when p = 0 or 1.',
    example: '0.1 × 0.9 = 0.09',
  },
  {
    symbolTex: '\\sigma / \\sqrt{m}',
    sayIt: 'standard error',
    meaning: 'How much a sample average bounces when you test m independent bits.',
    example: '4× more bits → ½ spread',
  },
];

const WORKED_STEPS = [
  {
    label: 'Take a sample of m = 100 bits with true error rate p = 0.10',
    expr: '\\operatorname{Var}(X_1) = p(1 - p) = 0.10 \\times 0.90 = 0.09',
    note: 'Each single bit is either 0 (match) or 1 (error).',
  },
  {
    label: 'Divide variance by sample size m = 100',
    expr: '\\operatorname{Var}(\\hat{Q}) = \\frac{p(1 - p)}{m} = \\frac{0.09}{100} = 0.0009',
    note: 'Averaging independent bits shrinks variance linearly with 1/m.',
  },
  {
    label: 'Take the square root to get standard error σ',
    expr: '\\sigma_{\\hat{Q}} = \\sqrt{0.0009} = 0.03 = 3.0\\%',
    note: 'Typical random samples bounce between 7% and 13% even when the true QBER is 10%!',
  },
];

const QUIZ_QUESTIONS: QuizQuestion[] = [
  {
    id: 'var-1',
    prompt: 'To cut the standard error of a QBER estimate in HALF, how many times more sample bits m do you need?',
    options: [
      { label: '2× more bits', explanation: 'Because of the square root √m, doubling m only cuts error by √2 ≈ 1.41.' },
      { label: '4× more bits', isCorrect: true, explanation: 'Correct! √4 = 2, so 4× the sample size cuts standard error in half.' },
      { label: '10× more bits', explanation: '10× reduces spread by √10 ≈ 3.16, not 2.' },
    ],
  },
  {
    id: 'var-2',
    prompt: 'For which probability p is a single coin flip’s variance p(1 − p) LARGEST?',
    options: [
      { label: 'p = 0.0', explanation: 'At p = 0, every outcome is 0 → variance is 0.' },
      { label: 'p = 0.5', isCorrect: true, explanation: 'Correct! 0.5 × 0.5 = 0.25 is the maximum — the exact same peak as binary entropy!' },
      { label: 'p = 0.9', explanation: '0.9 × 0.1 = 0.09, smaller than 0.25.' },
    ],
  },
  {
    id: 'var-3',
    prompt: 'Why do we take the square root σ = √Var(X)?',
    options: [
      { label: 'To put the spread back in the same units as X (bits or %)', isCorrect: true, explanation: 'Correct! Variance is squared units; standard deviation σ is directly comparable to the mean.' },
      { label: 'To always make variance equal to 1', explanation: 'Taking a square root does not normalize variance to 1.' },
    ],
  },
];

const CPP_CODE = `#include <cmath>

double sampleStdError(double p, int m) {
    return std::sqrt(p * (1.0 - p) / m);
}`;

const JS_CODE = `function sampleStdError(p, m) {
  return Math.sqrt((p * (1 - p)) / m);
}`;

export function VarianceLesson(props: LessonComponentProps) {
  // Section 2: Compare narrow vs wide binomial distributions
  const [sampleM, setSampleM] = useState(16);
  const stdSmall = sampleProportionStdDev(0.25, sampleM);

  const distSmall = useMemo(
    () => Array.from({ length: sampleM + 1 }, (_, k) => ({ frac: k / sampleM, prob: binomialPmf(sampleM, k, 0.25) })),
    [sampleM]
  );

  // Section 4: Worked example
  const [workStep, setWorkStep] = useState(0);

  // Section 5: Graph lab — std error vs m curve
  const [pPct, setPPct] = useState(11);
  const curve = useMemo(() => {
    const pts: { m: number; sd: number }[] = [];
    for (let m = 5; m <= 200; m += 5) {
      pts.push({ m, sd: sampleProportionStdDev(pPct / 100, m) });
    }
    return pts;
  }, [pPct]);
  const maxSd = curve[0]?.sd ?? 0.2;

  // Section 6: Code lab
  const [labP, setLabP] = useState(0.11);
  const [labM, setLabM] = useState(100);
  const labSd = sampleProportionStdDev(labP, labM);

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
          Two runs of <strong>BB84</strong> with the exact same fiber noise will yield different sample QBERs. <strong>Variance</strong> tells you how wide those random swings are — and why tiny samples can accidentally trip (or miss!) the 11% gate.
        </p>
      }
      pictureFirst={
        <div className="space-y-4">
          <label className="space-y-1 block">
            <div className="flex justify-between text-xs font-medium text-slate-700">
              <span>Sample size <MathTex tex="m" /> (true error rate = 25%)</span>
              <span className="font-mono font-semibold text-sky-800">
                m = {sampleM} → σ = ±{(stdSmall * 100).toFixed(1)}%
              </span>
            </div>
            <input type="range" min={8} max={64} step={4} value={sampleM} onChange={(e) => setSampleM(Number(e.target.value))} className="w-full accent-sky-700 cursor-pointer" />
          </label>

          <div className="rounded-xl border border-slate-200 bg-slate-50/60 p-4 overflow-x-auto">
            <svg viewBox="0 0 560 175" className="w-full min-w-[340px] h-auto" role="img" aria-label="Distribution of sample error rate narrowing as sample size m increases">
              <line x1="40" y1="142" x2="532" y2="142" stroke="#cbd5e1" strokeWidth="1.5" />
              {distSmall.map((d, i) => {
                if (d.frac > 0.6) return null;
                const x = 44 + (d.frac / 0.6) * 484;
                const maxP = Math.max(...distSmall.map((z) => z.prob), 0.01);
                const h = (d.prob / maxP) * 108;
                return <rect key={i} x={x - 3} y={142 - h} width="6" height={h} rx="1.5" fill="#0369a1" />;
              })}
              <line x1={44 + (0.25 / 0.6) * 484} y1="18" x2={44 + (0.25 / 0.6) * 484} y2="142" stroke="#047857" strokeWidth="2" strokeDasharray="4 4" />
              <text x="44" y="164" className="fill-slate-500 text-xs font-mono">0%</text>
              <text x={44 + (0.25 / 0.6) * 484} y="164" textAnchor="middle" className="fill-emerald-800 text-xs font-mono font-bold">25%</text>
              <text x="528" y="164" textAnchor="end" className="fill-slate-500 text-xs font-mono">60%</text>
            </svg>
          </div>
          <p className="text-xs text-slate-600">
            Slide <MathTex tex="m" /> from 8 to 64 and watch the blue spikes squeeze tightly around the true 25% mean!
          </p>
        </div>
      }
      displayFormulasTex={[
        '\\operatorname{Var}(X) = E\\bigl[(X - \\mu)^2\\bigr], \\qquad \\sigma = \\sqrt{\\operatorname{Var}(X)}',
        '\\sigma_{\\hat{Q}} = \\sqrt{\\frac{p(1 - p)}{m}} \\quad (\\text{independent draws})',
      ]}
      formulaNote="Assumption: independent Bernoulli trials (with replacement). Sampling without replacement is even slightly tighter."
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
          <label className="space-y-1 block">
            <div className="flex justify-between text-xs font-medium text-slate-700">
              <span>True error rate <MathTex tex="p" /></span>
              <span className="font-mono font-semibold text-sky-800">{pPct}%</span>
            </div>
            <input type="range" min={1} max={50} value={pPct} onChange={(e) => setPPct(Number(e.target.value))} className="w-full accent-sky-700 cursor-pointer" />
          </label>
          <div className="rounded-xl border border-slate-200 bg-slate-50/60 p-4 overflow-x-auto">
            <svg viewBox="0 0 560 185" className="w-full min-w-[340px] h-auto" role="img" aria-label="1 over square root of m decay of QBER standard error">
              <line x1="48" y1="150" x2="532" y2="150" stroke="#cbd5e1" strokeWidth="1.5" />
              <line x1="48" y1="20" x2="48" y2="150" stroke="#cbd5e1" strokeWidth="1.5" />
              <polyline
                fill="none"
                stroke="#0369a1"
                strokeWidth="2.5"
                points={curve
                  .map((pt) => `${48 + (pt.m / 200) * 484},${150 - (pt.sd / Math.max(0.05, maxSd)) * 120}`)
                  .join(' ')}
              />
              <text x="44" y="34" textAnchor="end" className="fill-slate-500 text-xs font-mono">
                {(maxSd * 100).toFixed(0)}%
              </text>
              <text x="44" y="154" textAnchor="end" className="fill-slate-500 text-xs font-mono">0%</text>
              <text x="58" y="170" className="fill-slate-500 text-xs font-mono">m=5</text>
              <text x="290" y="170" textAnchor="middle" className="fill-slate-500 text-xs font-mono">m=100</text>
              <text x="532" y="170" textAnchor="end" className="fill-slate-500 text-xs font-mono">m=200</text>
            </svg>
          </div>
          <p className="text-xs text-slate-600">
            <strong>Notice:</strong> Spread drops sharply at first, then flattens into diminishing returns (<MathTex tex="1/\sqrt{m}" />).
          </p>
        </div>
      }
      codeLab={
        <LessonCodeLab
          title="Standard error of QBER"
          description="Compute how noisy a sample estimate is for any error rate p and sample size m."
          cppCode={CPP_CODE}
          jsCode={JS_CODE}
          controls={
            <div className="flex flex-wrap gap-4">
              <label className="space-y-1">
                <span className="text-xs font-medium text-slate-700 block">True error rate p</span>
                <input type="number" step={0.01} min={0} max={1} value={labP} onChange={(e) => setLabP(Math.min(1, Math.max(0, Number(e.target.value) || 0)))} className="w-28 px-3 py-2 rounded-lg border border-slate-300 bg-white font-mono text-sm" />
              </label>
              <label className="space-y-1">
                <span className="text-xs font-medium text-slate-700 block">Sample size m</span>
                <input type="number" min={1} max={100000} value={labM} onChange={(e) => setLabM(Math.max(1, Number(e.target.value) || 1))} className="w-28 px-3 py-2 rounded-lg border border-slate-300 bg-white font-mono text-sm" />
              </label>
            </div>
          }
          outputs={[
            { label: 'Var(single bit)', value: (labP * (1 - labP)).toFixed(4) },
            { label: 'Std error σ', value: `±${(labSd * 100).toFixed(2)}%`, tone: labSd < 0.03 ? 'good' : 'warn' },
            { label: '±2σ range', value: `[${Math.max(0, (labP - 2 * labSd) * 100).toFixed(1)}%, ${Math.min(100, (labP + 2 * labSd) * 100).toFixed(1)}%]` },
            { label: '4× sample σ', value: `±${((labSd / 2) * 100).toFixed(2)}%` },
          ]}
          verificationNote="Try p = 0.10, m = 100 → σ = ±3.00%, matching the worked example above."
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
