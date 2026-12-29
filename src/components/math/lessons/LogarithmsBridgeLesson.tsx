import { useMemo, useState } from 'react';
import { ArrowLeft, ArrowRight, RotateCcw } from 'lucide-react';
import { LessonCodeLab } from '../LessonCodeLab';
import { LessonQuiz, QuizQuestion } from '../LessonQuiz';
import { MathLessonShell, SymbolTableRow } from '../MathLessonShell';
import { MathTex } from '../MathTex';
import { LessonComponentProps } from './XorParityLesson';

const SYMBOL_ROWS: SymbolTableRow[] = [
  { symbolTex: '\\log_2(x)', sayIt: 'log base 2 of x', meaning: 'Asks: “2 to WHAT power equals x?” Measures uncertainty in bits.', example: 'log₂(8) = 3' },
  { symbolTex: '\\ln 2', sayIt: 'natural log of 2', meaning: 'Constant ≈ 0.6931 connecting base-e (eˣ) to base-2 (2ˣ).', example: '1 / ln 2 ≈ 1.4427' },
  { symbolTex: '2^{-d}', sayIt: '2 to the minus d', meaning: 'Exponentially tiny leak size — drops in half every time margin d increases by 1.', example: '2⁻¹⁰ ≈ 0.00098' },
];

const WORKED_STEPS = [
  { label: 'Ask: how many bits are in 16 equal choices?', expr: '\\log_2(16) = 4 \\quad (\\text{because } 2^4 = 16)', note: 'A random 4-bit key holds 4 bits of entropy.' },
  { label: 'Convert negative log for a probability p = 1/8', expr: '-\\log_2\\!\\left(\\frac{1}{8}\\right) = -(-3) = 3 \\text{ bits of surprise}', note: 'Rarer outcomes carry MORE surprise (more bits)!' },
  { label: 'Shrink Eve’s leak in Theorem 1 with margin d = 10', expr: '\\frac{2^{-10}}{\\ln 2} = \\frac{1/1024}{0.6931} \\approx 0.0014 \\text{ bits}', note: 'Every +1 bit of safety margin cuts Theorem 1’s leak bound in half!' },
];

const QUIZ_QUESTIONS: QuizQuestion[] = [
  {
    id: 'log-1',
    prompt: 'What is −log₂(1/4)?',
    options: [
      { label: '2 bits', isCorrect: true, explanation: 'Correct! 2⁻² = 1/4, so −log₂(1/4) = 2 bits.' },
      { label: '4 bits', explanation: '2⁴ = 16, not 4.' },
      { label: '−2 bits', explanation: 'The minus sign in front flips −2 into +2.' },
    ],
  },
  {
    id: 'log-2',
    prompt: 'What happens to 2⁻ᵈ / ln 2 when you increase margin d by 1 bit?',
    options: [
      { label: 'It gets cut in half!', isCorrect: true, explanation: 'Correct! 2⁻⁽ᵈ⁺¹⁾ = (1/2) · 2⁻ᵈ.' },
      { label: 'It decreases by a flat 1 bit', explanation: 'Exponentials shrink multiplicatively, not linearly.' },
    ],
  },
  {
    id: 'log-3',
    prompt: 'Why does Theorem 1 divide by ln 2 (≈ 0.6931)?',
    options: [
      { label: 'To convert natural-log calculus bounds (nats) into bits', isCorrect: true, explanation: 'Correct! 1 nat = 1 / ln 2 ≈ 1.4427 bits.' },
      { label: 'Because ln 2 is the QBER threshold', explanation: 'The QBER threshold is 11%, not ln 2.' },
    ],
  },
];

const CPP_CODE = `#include <cmath>
double surpriseBits(double p) { return -std::log2(p); }
double leakTerm(double marginD) { return std::pow(2.0, -marginD) / std::log(2.0); }`;

const JS_CODE = `function surpriseBits(p) { return -Math.log2(p); }
function leakTerm(marginD) { return Math.pow(2, -marginD) / Math.LN2; }`;

export function LogarithmsBridgeLesson(props: LessonComponentProps) {
  const [nChoices, setNChoices] = useState(16);
  const [marginD, setMarginD] = useState(6);
  const [workStep, setWorkStep] = useState(0);
  const leakVal = Math.pow(2, -marginD) / Math.LN2;
  const curve = useMemo(() => Array.from({ length: 13 }, (_, d) => ({ d, l: Math.pow(2, -d) / Math.LN2 })), []);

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
          Every formula in <strong>Information Theory &amp; Privacy Amplification</strong> uses <MathTex tex="\log_2" /> (to measure uncertainty in bits), <MathTex tex="\ln 2" /> (unit conversion), and <MathTex tex="2^{-d}" /> (exponentially shrinking leaks).
        </p>
      }
      pictureFirst={
        <div className="space-y-4">
          <label className="space-y-1 block">
            <div className="flex justify-between text-xs font-medium text-slate-700">
              <span>Number of equally likely keys <MathTex tex="|\mathcal{X}|" /></span>
              <span className="font-mono font-semibold text-emerald-800">{nChoices} keys = log₂({nChoices}) = {Math.log2(nChoices).toFixed(2)} bits</span>
            </div>
            <input type="range" min={2} max={1024} step={2} value={nChoices} onChange={(e) => setNChoices(Number(e.target.value))} className="w-full accent-emerald-700 cursor-pointer" />
          </label>
          <div className="rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-xs font-mono flex flex-wrap justify-between gap-2">
            <span>Single outcome probability: p = 1/{nChoices} ({(100 / nChoices).toFixed(2)}%)</span>
            <strong>Surprise: −log₂(p) = {Math.log2(nChoices).toFixed(2)} bits</strong>
          </div>
        </div>
      }
      displayFormulasTex={[
        'y = \\log_2(x) \\iff 2^y = x, \\qquad \\log_2(x) = \\frac{\\ln x}{\\ln 2}',
      ]}
      symbolRows={SYMBOL_ROWS}
      workedExample={
        <div className="space-y-4">
          <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 space-y-2.5">
            <div className="text-xs font-semibold text-emerald-800">Step {workStep + 1} of {WORKED_STEPS.length}: {WORKED_STEPS[workStep].label}</div>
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
        <div className="space-y-3">
          <label className="space-y-1 block">
            <div className="flex justify-between text-xs font-medium text-slate-700">
              <span>Theorem 1 safety margin <MathTex tex="d" /> (bits sacrificed)</span>
              <span className="font-mono font-semibold text-emerald-800">d = {marginD} → leak ≤ {leakVal.toFixed(4)} bits</span>
            </div>
            <input type="range" min={0} max={12} value={marginD} onChange={(e) => setMarginD(Number(e.target.value))} className="w-full accent-emerald-700 cursor-pointer" />
          </label>
          <svg viewBox="0 0 560 170" className="w-full min-w-[340px] h-auto" role="img" aria-label="Exponential decay of 2^-d / ln 2">
            <line x1="48" y1="140" x2="532" y2="140" stroke="#cbd5e1" strokeWidth="1.5" />
            {curve.map((pt, i) => {
              const x = 58 + i * 38;
              const h = Math.max(2, (pt.l / curve[0].l) * 112);
              return <rect key={pt.d} x={x} y={140 - h} width="26" height={h} rx="3" fill={pt.d === marginD ? '#047857' : '#94a3b8'} />;
            })}
            <text x="71" y="160" textAnchor="middle" className="fill-slate-500 text-xs font-mono">d=0</text>
            <text x="299" y="160" textAnchor="middle" className="fill-slate-500 text-xs font-mono">d=6</text>
            <text x="527" y="160" textAnchor="end" className="fill-slate-500 text-xs font-mono">d=12</text>
          </svg>
          <p className="text-xs text-slate-600"><strong>Notice:</strong> Sacrificing just 10 extra bits shrinks Eve’s remaining information below <strong>0.002 bits</strong>!</p>
        </div>
      }
      codeLab={
        <LessonCodeLab
          title="Log₂ & exponential leak helper"
          description="Live conversion between keyspace size, surprise bits, and Theorem 1’s leak bound."
          cppCode={CPP_CODE}
          jsCode={JS_CODE}
          controls={<div className="text-xs text-slate-600">Current margin: <strong>d = {marginD} bits</strong> · Keyspace: <strong>{nChoices}</strong></div>}
          outputs={[
            { label: 'log₂(|X|)', value: Math.log2(nChoices).toFixed(3) },
            { label: 'ln 2', value: Math.LN2.toFixed(4) },
            { label: '2⁻ᵈ / ln 2', value: leakVal.toFixed(5), tone: leakVal < 0.01 ? 'good' : 'warn' },
            { label: '1 / ln 2', value: (1 / Math.LN2).toFixed(4) },
          ]}
          verificationNote="Used directly inside src/algorithms/privacyAmp.ts for Theorem 1."
        />
      }
      quiz={<LessonQuiz questions={QUIZ_QUESTIONS} bestScore={props.bestQuizScore} onComplete={(score) => props.onQuizComplete(props.conceptId, score)} />}
    />
  );
}
