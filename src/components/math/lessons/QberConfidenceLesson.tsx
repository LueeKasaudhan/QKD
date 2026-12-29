import { useMemo, useState } from 'react';
import { ArrowLeft, ArrowRight, RotateCcw } from 'lucide-react';
import { hoeffdingMargin, hoeffdingOneSidedMargin } from '../../../math/core';
import { LessonCodeLab } from '../LessonCodeLab';
import { LessonQuiz, QuizQuestion } from '../LessonQuiz';
import { MathLessonShell, SymbolTableRow } from '../MathLessonShell';
import { MathTex } from '../MathTex';
import { LessonComponentProps } from './XorParityLesson';

const SYMBOL_ROWS: SymbolTableRow[] = [
  {
    symbolTex: '\\hat{Q}',
    sayIt: 'Q-hat (sample QBER)',
    meaning: 'The error rate measured on the public sample of size m.',
    example: 'Q̂ = 0.05 (5%)',
  },
  {
    symbolTex: '\\varepsilon',
    sayIt: 'epsilon (margin)',
    meaning: 'Safety padding added to Q̂ so the true QBER rarely exceeds Q̂ + ε.',
    example: 'ε = 0.04 (4%)',
  },
  {
    symbolTex: '1 - 2^{-s}',
    sayIt: 'confidence level',
    meaning: 'Probability the bound holds, controlled by safety parameter s.',
    example: 's = 10 → 99.90%',
  },
  {
    symbolTex: 'm',
    sayIt: 'sample size m',
    meaning: 'Number of compared bits — bigger m shrinks the padding ε.',
    example: 'm = 1000 bits',
  },
];

const WORKED_STEPS = [
  {
    label: 'Pick sample size m = 1,000 and safety parameter s = 10',
    expr: '\\delta = 2^{-s} = 2^{-10} = \\frac{1}{1024} \\approx 0.098\\%',
    note: 'So we want 99.9% confidence that the true QBER is NOT worse than our padded bound.',
  },
  {
    label: 'Plug into the one-sided Hoeffding bound',
    expr: '\\varepsilon = \\sqrt{\\frac{s \\ln 2}{2m}} = \\sqrt{\\frac{10 \\cdot 0.6931}{2000}} = \\sqrt{0.003466} \\approx 0.0589',
    note: 'Because ε shrinks as 1/√m, even 1,000 sample bits still need +5.9% padding!',
  },
  {
    label: 'Form the conservative upper QBER bound',
    expr: '\\hat{Q} = 5\\% \\implies Q_{\\text{upper}} = 5\\% + 5.9\\% = 10.9\\% \\le 11\\%',
    note: 'With finite keys, you check Q̂ + ε against 11%, not just raw Q̂!',
  },
];

const QUIZ_QUESTIONS: QuizQuestion[] = [
  {
    id: 'qc-1',
    prompt: 'With safety parameter s = 10, what is the confidence 1 − 2⁻ˢ?',
    options: [
      { label: '90.0%', explanation: '2⁻¹⁰ = 1/1024, much smaller than 10%.' },
      { label: '99.90%', isCorrect: true, explanation: 'Correct! 1 − 1/1024 ≈ 0.99902 = 99.90%.' },
      { label: '100.0%', explanation: 'Random sampling always retains a tiny nonzero failure chance 2⁻ˢ.' },
    ],
  },
  {
    id: 'qc-2',
    prompt: 'Why is a small sample QBER of 6% (on just m = 15 bits) NOT enough to guarantee true QBER ≤ 11%?',
    options: [
      { label: 'Because the confidence margin ε is huge when m is small', isCorrect: true, explanation: 'Correct! For m = 15 and s = 5, ε = √(5 ln 2 / 30) ≈ 34% — way too wide!' },
      { label: 'Because Hoeffding only works when Q̂ = 0', explanation: 'Hoeffding holds for any observed proportion Q̂ ∈ [0, 1].' },
    ],
  },
  {
    id: 'qc-3',
    prompt: 'To keep the SAME confidence 1 − 2⁻ˢ while cutting margin ε in half, what must you do to sample size m?',
    options: [
      { label: 'Multiply m by 4', isCorrect: true, explanation: 'Correct! ε ∝ 1/√m, so 4× more sample bits halves the safety padding.' },
      { label: 'Multiply m by 2', explanation: 'Doubling m only shrinks ε by √2 ≈ 1.41.' },
    ],
  },
];

const CPP_CODE = `#include <cmath>

double hoeffdingUpperMargin(int m, double securityS) {
    return std::sqrt(securityS * std::log(2.0) / (2.0 * m));
}`;

const JS_CODE = `function hoeffdingUpperMargin(m, securityS) {
  return Math.sqrt((securityS * Math.LN2) / (2 * m));
}`;

export function QberConfidenceLesson(props: LessonComponentProps) {
  // Section 2: Interactive confidence interval visualizer
  const [qHatPct, setQHatPct] = useState(5);
  const [sampleM, setSampleM] = useState(1000);
  const [secS, setSecS] = useState(10);
  const epsOne = hoeffdingOneSidedMargin(sampleM, secS);
  const upperPct = Math.min(100, qHatPct + epsOne * 100);
  const passesBound = upperPct <= 11;

  // Section 4: Worked example
  const [workStep, setWorkStep] = useState(0);

  // Section 5: Graph lab — margin vs sample size m
  const curve = useMemo(() => {
    const pts: { m: number; eps: number }[] = [];
    for (let m = 100; m <= 5000; m += 150) {
      pts.push({ m, eps: hoeffdingOneSidedMargin(m, secS) });
    }
    return pts;
  }, [secS]);
  const maxEps = Math.max(...curve.map((c) => c.eps), 0.1);

  // Section 6: Code lab
  const [labM, setLabM] = useState(1000);
  const [labS, setLabS] = useState(10);
  const labEps1 = hoeffdingOneSidedMargin(labM, labS);
  const labEps2 = hoeffdingMargin(labM, Math.pow(2, -labS));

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
          <strong>BB84</strong> and <strong>Privacy Amplification</strong> display confidence <MathTex tex="1 - 2^{-s}" />. Confidence bounds tell you how much padding <MathTex tex="\varepsilon" /> to add to a sample QBER so an eavesdropper cannot hide inside lucky randomness.
        </p>
      }
      pictureFirst={
        <div className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <label className="space-y-1">
              <div className="flex justify-between text-xs font-medium text-slate-700">
                <span>Observed Q̂</span>
                <span className="font-mono font-semibold">{qHatPct}%</span>
              </div>
              <input type="range" min={0} max={12} step={0.5} value={qHatPct} onChange={(e) => setQHatPct(Number(e.target.value))} className="w-full accent-slate-800 cursor-pointer" />
            </label>
            <label className="space-y-1">
              <div className="flex justify-between text-xs font-medium text-slate-700">
                <span>Sample m</span>
                <span className="font-mono font-semibold text-sky-800">{sampleM}</span>
              </div>
              <input type="range" min={100} max={5000} step={100} value={sampleM} onChange={(e) => setSampleM(Number(e.target.value))} className="w-full accent-sky-700 cursor-pointer" />
            </label>
            <label className="space-y-1">
              <div className="flex justify-between text-xs font-medium text-slate-700">
                <span>Safety s</span>
                <span className="font-mono font-semibold text-emerald-800">{secS}</span>
              </div>
              <input type="range" min={2} max={20} value={secS} onChange={(e) => setSecS(Number(e.target.value))} className="w-full accent-emerald-700 cursor-pointer" />
            </label>
          </div>

          <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-4 space-y-2">
            <div className="relative h-9 rounded-lg bg-white border border-slate-200 overflow-hidden">
              <div
                className={`absolute top-0 bottom-0 left-0 ${passesBound ? 'bg-emerald-100' : 'bg-rose-100'}`}
                style={{ width: `${Math.min(100, (upperPct / 25) * 100)}%` }}
              />
              <div
                className="absolute top-0 bottom-0 w-0.5 bg-slate-900"
                style={{ left: `${Math.min(100, (qHatPct / 25) * 100)}%` }}
              />
              <div
                className="absolute top-0 bottom-0 w-0.5 bg-rose-600"
                style={{ left: `${(11 / 25) * 100}%` }}
              />
            </div>
            <div className="flex flex-wrap justify-between gap-2 text-xs font-mono">
              <span>Q̂ = {qHatPct.toFixed(1)}% · +ε = {(epsOne * 100).toFixed(1)}% → upper = <strong>{upperPct.toFixed(1)}%</strong></span>
              <span className={passesBound ? 'text-emerald-800 font-bold' : 'text-rose-800 font-bold'}>
                {passesBound ? '≤ 11% CERTIFIED' : '> 11% NEEDS MORE SAMPLE'}
              </span>
            </div>
          </div>
        </div>
      }
      displayFormulasTex={[
        '\\Pr\\bigl[Q_{\\text{true}} \\ge \\hat{Q} + \\varepsilon\\bigr] \\le e^{-2m\\varepsilon^2} = 2^{-s}',
        '\\varepsilon = \\sqrt{\\frac{s \\ln 2}{2m}} \\qquad \\bigl(\\text{confidence } 1 - 2^{-s}\\bigr)',
      ]}
      formulaNote="Assumption: Hoeffding’s inequality assumes bounded independent samples in [0, 1] (and also safely upper-bounds sampling without replacement, by Serfling/Hoeffding)."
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
          <div className="rounded-xl border border-slate-200 bg-slate-50/60 p-4 overflow-x-auto">
            <svg viewBox="0 0 560 185" className="w-full min-w-[340px] h-auto" role="img" aria-label="Hoeffding margin epsilon versus sample size m">
              <line x1="48" y1="150" x2="532" y2="150" stroke="#cbd5e1" strokeWidth="1.5" />
              <line x1="48" y1="20" x2="48" y2="150" stroke="#cbd5e1" strokeWidth="1.5" />
              <polyline
                fill="none"
                stroke="#047857"
                strokeWidth="2.5"
                points={curve
                  .map((pt) => `${48 + ((pt.m - 100) / 4900) * 484},${150 - (pt.eps / maxEps) * 120}`)
                  .join(' ')}
              />
              <text x="44" y="34" textAnchor="end" className="fill-slate-500 text-xs font-mono">
                {(maxEps * 100).toFixed(0)}%
              </text>
              <text x="44" y="154" textAnchor="end" className="fill-slate-500 text-xs font-mono">0%</text>
              <text x="48" y="170" className="fill-slate-500 text-xs font-mono">m=100</text>
              <text x="290" y="170" textAnchor="middle" className="fill-slate-500 text-xs font-mono">m=2500</text>
              <text x="532" y="170" textAnchor="end" className="fill-slate-500 text-xs font-mono">m=5000</text>
            </svg>
          </div>
          <p className="text-xs text-slate-600">
            <strong>Notice:</strong> Toy simulations with 12–24 bits skip this margin for clarity — real QKD systems sample thousands of bits so <MathTex tex="\varepsilon" /> drops below 1%!
          </p>
        </div>
      }
      codeLab={
        <LessonCodeLab
          title="Hoeffding safety margin"
          description="Compare the one-sided upper bound used for abort checks against the two-sided interval."
          cppCode={CPP_CODE}
          jsCode={JS_CODE}
          controls={
            <div className="flex flex-wrap gap-4">
              <label className="space-y-1">
                <span className="text-xs font-medium text-slate-700 block">Sample m</span>
                <input type="number" min={1} max={1000000} value={labM} onChange={(e) => setLabM(Math.max(1, Number(e.target.value) || 1))} className="w-28 px-3 py-2 rounded-lg border border-slate-300 bg-white font-mono text-sm" />
              </label>
              <label className="space-y-1">
                <span className="text-xs font-medium text-slate-700 block">Safety s</span>
                <input type="number" min={1} max={60} value={labS} onChange={(e) => setLabS(Math.min(60, Math.max(1, Number(e.target.value) || 1)))} className="w-24 px-3 py-2 rounded-lg border border-slate-300 bg-white font-mono text-sm" />
              </label>
            </div>
          }
          outputs={[
            { label: 'One-sided ε', value: `+${(labEps1 * 100).toFixed(2)}%`, tone: 'good' },
            { label: 'Two-sided ±ε', value: `±${(labEps2 * 100).toFixed(2)}%` },
            { label: 'Confidence 1 − 2⁻ˢ', value: `${((1 - Math.pow(2, -labS)) * 100).toFixed(3)}%` },
            { label: 'Failure δ = 2⁻ˢ', value: Math.pow(2, -labS).toExponential(2) },
          ]}
          verificationNote="Try m = 1000, s = 10 → one-sided ε = +5.89%, confidence = 99.902%."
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
