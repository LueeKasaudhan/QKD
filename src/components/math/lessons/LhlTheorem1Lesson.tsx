import { useState } from 'react';
import { ArrowLeft, ArrowRight, RotateCcw } from 'lucide-react';
import { theorem1CachinBound } from '../../../math/core';
import { LessonCodeLab } from '../LessonCodeLab';
import { LessonQuiz, QuizQuestion } from '../LessonQuiz';
import { MathLessonShell, SymbolTableRow } from '../MathLessonShell';
import { MathTex } from '../MathTex';
import { LessonComponentProps } from './XorParityLesson';

const SYMBOL_ROWS: SymbolTableRow[] = [
  {
    symbolTex: 'H_2(X \\mid Z = z)',
    sayIt: 'initial Rényi entropy',
    meaning: 'Lower bound on Eve’s collision entropy BEFORE reconciliation chat begins.',
    example: '12 bits',
  },
  {
    symbolTex: 's',
    sayIt: 'confidence parameter',
    meaning: 'Failure risk exponent. Cachin’s bound holds with probability at least 1 − 2⁻ˢ.',
    example: 's = 2 → 75% (demo); s = 30 → 99.9999999%',
  },
  {
    symbolTex: 'c',
    sayIt: 'Cachin bound c',
    meaning: 'Remaining certified Rényi entropy: max(0, H₂ − |M| − 2s − 2).',
    example: '12 − 2 − 2(1) − 2 = 6',
  },
  {
    symbolTex: 'd',
    sayIt: 'safety margin d',
    meaning: 'Extra bits shaved off below c: d = c − (k − log₂ ε). Shrinks Eve’s leak exponentially!',
    example: 'd = 6 − 2 = 4 bits',
  },
  {
    symbolTex: '2^{-d}/\\ln 2',
    sayIt: 'Eve’s max leak bound',
    meaning: 'Upper bound on how many bits of K Eve can still infer (in Shannon bits).',
    example: '2⁻⁴ / ln 2 ≈ 0.09 bits',
  },
];

const WORKED_STEPS = [
  {
    label: 'Start with Theorem 1 (Ch. 6.3.1, p. 89)',
    expr: 'H(K \\mid U, Z\' = z\') \\ge (k - \\log_2 \\varepsilon) - \\frac{2^{(k - \\log_2 \\varepsilon) - c}}{\\ln 2}',
    note: 'Assume H₂(X | Z′ = z′) ≥ c and h_U is chosen uniformly at random from an ε/2ᵏ-almost 2-universal family.',
  },
  {
    label: 'Compute Cachin’s bound c from |M| and s',
    expr: 'c = H_2 - |M| - 2s - 2 = 16 - 3 - 2(2) - 2 = 7',
    note: 'This holds with probability at least 1 − 2⁻² = 75% (in production QKD, pick s ≥ 30–60!).',
  },
  {
    label: 'Pick output length k = 3 and ε = 1',
    expr: 'd = c - (k - \\log_2 \\varepsilon) = 7 - (3 - 0) = 4 \\text{ bits}',
    note: 'The 4-bit safety margin d separates our output key k from Eve’s remaining uncertainty c.',
  },
  {
    label: 'Evaluate the exponential leak bound',
    expr: '\\frac{2^{-4}}{\\ln 2} = \\frac{0.0625}{0.6931} \\approx 0.090 \\text{ bits}',
    note: 'Guaranteed entropy: H(K | U, Z′) ≥ 3 − 0.090 = 2.910 bits out of 3!',
  },
];

const QUIZ_QUESTIONS: QuizQuestion[] = [
  {
    id: 'lhl-1',
    prompt: 'What happens to Eve’s leak bound 2⁻ᵈ / ln 2 every time you increase the safety margin d by 1 bit?',
    options: [
      {
        label: 'It is cut in half (exponential decay)',
        isCorrect: true,
        explanation: 'Correct! 2⁻⁽ᵈ⁺¹⁾ = ½ · 2⁻ᵈ. That is why even modest safety margins wipe Eve out!',
      },
      {
        label: 'It decreases by 1 bit linearly',
        explanation: 'Look at the exponent −d: the decay is exponential, not linear.',
      },
      {
        label: 'It stays constant',
        explanation: 'Increasing d directly shrinks 2⁻ᵈ / ln 2.',
      },
    ],
  },
  {
    id: 'lhl-2',
    prompt: 'In Cachin’s bound c = H₂ − |M| − 2s − 2, what penalty comes from raising confidence parameter s by 1?',
    options: [
      {
        label: 'c drops by 2 bits, while failure probability 2⁻ˢ cuts in half',
        isCorrect: true,
        explanation: 'Spot on! The term is −2s, so +1 on s costs 2 bits of key length.',
      },
      {
        label: 'c drops by 1 bit',
        explanation: 'Watch the factor of 2 in −2s (remember Ch. 6.3.2 min-entropy uses −s, whereas H₂ uses −2s − 2).',
      },
    ],
  },
  {
    id: 'lhl-3',
    prompt: 'Using an ε = 2 almost 2-universal family instead of ε = 1 (pure 2-universal) changes the effective output term k − log₂ ε by:',
    options: [
      {
        label: 'Subtracting 1 bit (log₂ 2 = 1)',
        isCorrect: true,
        explanation: 'Correct! Theorem 1 replaces k with k − log₂ ε.',
      },
      {
        label: 'Dividing k by 2',
        explanation: 'It subtracts log₂ ε = 1 bit, rather than halving k.',
      },
    ],
  },
];

const CPP_CODE = `#include <algorithm>
#include <cmath>
double eveLeakBound(double H2, double M, double s, double k, double eps = 1.0) {
    double c = std::max(0.0, H2 - M - 2.0 * s - 2.0);
    double effK = k - std::log2(std::max(1.0, eps));
    double d = c - effK;
    return std::pow(2.0, -d) / std::log(2.0);
}`;

const JS_CODE = `function eveLeakBound(H2, M, s, k, eps = 1.0) {
  const c = Math.max(0, H2 - M - 2 * s - 2);
  const effK = k - Math.log2(Math.max(1, eps));
  const d = c - effK;
  return Math.pow(2, -d) / Math.LN2;
}`;

export function LhlTheorem1Lesson(props: LessonComponentProps) {
  const [initialH2, setInitialH2] = useState(20);
  const [leakedM, setLeakedM] = useState(3);
  const [securityS, setSecurityS] = useState(2);
  const [outputK, setOutputK] = useState(5);
  const [epsilon, setEpsilon] = useState(1);
  const [workStep, setWorkStep] = useState(0);

  const res = theorem1CachinBound({ initialH2, leakedM, securityS, outputK, epsilon });

  // Build exponential decay curve for d from 0 to 10
  const maxD = 10;
  const maxLeakPlot = 1 / Math.LN2; // ~1.4427 at d = 0
  const svgW = 420;
  const svgH = 160;
  const padL = 42;
  const padR = 16;
  const padT = 14;
  const padB = 26;
  const plotW = svgW - padL - padR;
  const plotH = svgH - padT - padB;

  const toX = (d: number) => padL + (d / maxD) * plotW;
  const toY = (leak: number) => padT + (1 - Math.min(leak, maxLeakPlot) / maxLeakPlot) * plotH;

  const curvePoints = Array.from({ length: 41 }, (_, i) => {
    const d = (i / 40) * maxD;
    const leak = Math.pow(2, -d) / Math.LN2;
    return `${toX(d).toFixed(1)},${toY(leak).toFixed(1)}`;
  }).join(' ');

  const clampedD = Math.min(maxD, Math.max(0, res.marginD));
  const clampedLeak = Math.pow(2, -clampedD) / Math.LN2;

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
          <strong>Theorem 1</strong> (Ch. 6.3.1) is the engine behind our <strong>Privacy Amplification</strong> simulator. Together with <strong>Cachin’s bound</strong>, it turns your entropy <MathTex tex="H_2" /> and leakage <MathTex tex="|M|" /> into a provable cap on what Eve still knows.
        </p>
      }
      pictureFirst={
        <div className="space-y-4">
          <p className="text-xs text-slate-600">
            Slide the parameters below to watch <MathTex tex="c" />, safety margin <MathTex tex="d" />, and Eve’s remaining info cap <MathTex tex="2^{-d}/\ln 2" /> update live:
          </p>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            <label className="space-y-1 block">
              <div className="flex justify-between text-xs font-medium text-slate-700">
                <span>Initial H₂</span>
                <span className="font-mono font-semibold text-slate-900">{initialH2} bits</span>
              </div>
              <input type="range" min={8} max={40} step={1} value={initialH2} onChange={(e) => setInitialH2(Number(e.target.value))} className="w-full accent-emerald-700 cursor-pointer" />
            </label>
            <label className="space-y-1 block">
              <div className="flex justify-between text-xs font-medium text-slate-700">
                <span>Leaked |M|</span>
                <span className="font-mono font-semibold text-slate-900">{leakedM} bits</span>
              </div>
              <input type="range" min={0} max={20} step={1} value={leakedM} onChange={(e) => setLeakedM(Number(e.target.value))} className="w-full accent-amber-600 cursor-pointer" />
            </label>
            <label className="space-y-1 block">
              <div className="flex justify-between text-xs font-medium text-slate-700">
                <span>Security s</span>
                <span className="font-mono font-semibold text-slate-900">{securityS} ({res.confidencePct.toFixed(1)}%)</span>
              </div>
              <input type="range" min={1} max={10} step={1} value={securityS} onChange={(e) => setSecurityS(Number(e.target.value))} className="w-full accent-sky-700 cursor-pointer" />
            </label>
            <label className="space-y-1 block">
              <div className="flex justify-between text-xs font-medium text-slate-700">
                <span>Output length k</span>
                <span className="font-mono font-semibold text-slate-900">{outputK} bits</span>
              </div>
              <input type="range" min={1} max={24} step={1} value={outputK} onChange={(e) => setOutputK(Number(e.target.value))} className="w-full accent-slate-900 cursor-pointer" />
            </label>
            <label className="space-y-1 block">
              <div className="flex justify-between text-xs font-medium text-slate-700">
                <span>Hash ε</span>
                <span className="font-mono font-semibold text-slate-900">{epsilon}</span>
              </div>
              <input type="range" min={1} max={4} step={1} value={epsilon} onChange={(e) => setEpsilon(Number(e.target.value))} className="w-full accent-emerald-700 cursor-pointer" />
            </label>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs font-mono">
            <div className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-2">
              <div className="text-slate-500 font-sans">Cachin c</div>
              <div className="font-semibold text-slate-900">{res.c.toFixed(1)} bits</div>
            </div>
            <div className={`rounded-lg border px-3 py-2 ${res.marginD >= 4 ? 'border-emerald-200 bg-emerald-50' : res.marginD >= 0 ? 'border-amber-200 bg-amber-50' : 'border-rose-200 bg-rose-50'}`}>
              <div className="text-slate-600 font-sans">Margin d</div>
              <div className="font-semibold text-slate-900">{res.marginD.toFixed(2)} bits</div>
            </div>
            <div className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-2">
              <div className="text-slate-500 font-sans">2⁻ᵈ / ln 2</div>
              <div className="font-semibold text-slate-900">{res.leakBoundBits.toFixed(4)}</div>
            </div>
            <div className="rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2">
              <div className="text-emerald-800 font-sans">Certified H(K|U,Z′)</div>
              <div className="font-semibold text-emerald-900">{res.guaranteedEntropy.toFixed(3)}</div>
            </div>
          </div>
        </div>
      }
      displayFormulasTex={[
        'c = \\max\\bigl(0,\\; H_2(X \\mid Z=z) - |M| - 2s - 2\\bigr) \\quad \\text{w.p. } \\ge 1 - 2^{-s}',
        'H(K \\mid U, Z\' = z\') \\ge (k - \\log_2 \\varepsilon) - \\frac{2^{-d}}{\\ln 2}, \\qquad d = c - (k - \\log_2 \\varepsilon)',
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
        <div className="space-y-3">
          <div className="rounded-xl border border-slate-200 bg-white p-3 overflow-x-auto">
            <svg viewBox={`0 0 ${svgW} ${svgH}`} className="w-full max-w-lg mx-auto" role="img" aria-label="Exponential decay curve of Eve leak bound versus safety margin d">
              <line x1={padL} y1={padT} x2={padL} y2={svgH - padB} stroke="#cbd5e1" strokeWidth="1" />
              <line x1={padL} y1={svgH - padB} x2={svgW - padR} y2={svgH - padB} stroke="#cbd5e1" strokeWidth="1" />
              {[0, 2, 4, 6, 8, 10].map((dTick) => (
                <text key={dTick} x={toX(dTick)} y={svgH - 8} textAnchor="middle" fill="#64748b" fontSize="11" fontFamily="monospace">
                  {dTick}
                </text>
              ))}
              <text x={padL - 6} y={padT + 4} textAnchor="end" fill="#64748b" fontSize="11" fontFamily="monospace">1.44</text>
              <text x={padL - 6} y={toY(0.5) + 4} textAnchor="end" fill="#64748b" fontSize="11" fontFamily="monospace">0.5</text>
              <text x={padL - 6} y={svgH - padB + 4} textAnchor="end" fill="#64748b" fontSize="11" fontFamily="monospace">0</text>
              <polyline fill="none" stroke="#059669" strokeWidth="2.5" points={curvePoints} />
              <circle cx={toX(clampedD)} cy={toY(clampedLeak)} r="5" fill="#0f172a" />
            </svg>
          </div>
          <p className="text-xs text-slate-600">
            <strong>Notice:</strong> Every +1 bit of safety margin <MathTex tex="d" /> halves Eve’s max leak — at <MathTex tex="d = 10" /> it drops below 0.0014 bits! <em>Assumptions:</em> authenticated public channel, classical Eve knowledge <MathTex tex="Z" />, uniform random seed <MathTex tex="U" /> from an <MathTex tex="\varepsilon/2^k" />-almost 2-universal family.
          </p>
        </div>
      }
      codeLab={
        <LessonCodeLab
          title="Theorem 1 + Cachin calculator"
          description="Mirrors the exact Privacy Amplification simulator formulas."
          cppCode={CPP_CODE}
          jsCode={JS_CODE}
          controls={
            <div className="text-xs text-slate-600">
              Using live sliders above: H₂={initialH2}, |M|={leakedM}, s={securityS}, k={outputK}, ε={epsilon}.
            </div>
          }
          outputs={[
            { label: 'rawC (before clamp)', value: `${res.rawC.toFixed(2)}` },
            { label: 'effectiveK = k−log₂ε', value: `${res.effectiveK.toFixed(2)}` },
            { label: 'Leak 2⁻ᵈ / ln 2', value: `${res.leakBoundBits.toFixed(5)} bits`, tone: res.leakBoundBits < 0.1 ? 'good' : 'warn' },
            { label: 'Guaranteed entropy', value: `${res.guaranteedEntropy.toFixed(3)} bits`, tone: res.guaranteedEntropy > 0 ? 'good' : 'bad' },
          ]}
          verificationNote="Exact match with theorem1CachinBound() in src/math/core.ts and src/algorithms/privacyAmp.ts."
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
