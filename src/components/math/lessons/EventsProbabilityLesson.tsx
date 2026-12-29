import { useMemo, useState } from 'react';
import { ArrowLeft, ArrowRight, RotateCcw } from 'lucide-react';
import { streakMissProbability } from '../../../math/core';
import { LessonCodeLab } from '../LessonCodeLab';
import { LessonQuiz, QuizQuestion } from '../LessonQuiz';
import { MathLessonShell, SymbolTableRow } from '../MathLessonShell';
import { MathTex } from '../MathTex';
import { LessonComponentProps } from './XorParityLesson';

const SYMBOL_ROWS: SymbolTableRow[] = [
  {
    symbolTex: '\\Omega',
    sayIt: 'sample space Omega',
    meaning: 'The complete list of every possible outcome of a random experiment.',
    example: '{H, T} or {0, 1}',
  },
  {
    symbolTex: 'P(E)',
    sayIt: 'probability of E',
    meaning: 'How likely event E is, always between 0 (impossible) and 1 (certain).',
    example: 'P(same basis) = 0.5',
  },
  {
    symbolTex: '1 - P(E)',
    sayIt: 'complement rule',
    meaning: 'Probability that event E does NOT happen.',
    example: '1 − 0.25 = 0.75',
  },
  {
    symbolTex: '2^{-k}',
    sayIt: '2 to the minus k',
    meaning: 'Chance that k independent fair coin flips all land the same way.',
    example: 'k = 5 → 1/32 ≈ 3.1%',
  },
];

const WORKED_STEPS = [
  {
    label: 'List the possible outcomes for one BBBSS BICONF check',
    expr: '\\Omega = \\{\\text{catches error},\\; \\text{misses error}\\}',
    note: 'If at least one error remains in the key, a random subset grabs an odd number of errors half the time.',
  },
  {
    label: 'Write the miss probability for 1 round',
    expr: 'P(\\text{miss 1 round}) = \\frac{1}{2} = 0.5',
    note: 'Each BICONF round picks a fresh independent random subset.',
  },
  {
    label: 'Multiply across k = 4 independent rounds',
    expr: 'P(\\text{miss all 4}) = \\left(\\frac{1}{2}\\right)^4 = \\frac{1}{16} = 0.0625 = 6.25\\%',
    note: 'Independence lets us multiply probabilities directly.',
  },
  {
    label: 'Use the complement rule to get detection confidence',
    expr: 'P(\\text{caught at least once}) = 1 - \\frac{1}{16} = \\frac{15}{16} = 93.75\\%',
    note: 'By k = 10 clean rounds, failure drops below 1 in 1,000 (0.098%).',
  },
];

const QUIZ_QUESTIONS: QuizQuestion[] = [
  {
    id: 'ev-1',
    prompt: 'Two fair independent coin flips happen in BB84: Alice picks basis (+ or ×) and Bob picks basis (+ or ×). What is P(both pick the same basis)?',
    options: [
      { label: '0.25 (1/4)', explanation: '1/4 is the chance both pick a specific basis like (+, +). Add (×, ×) too!' },
      { label: '0.50 (1/2)', isCorrect: true, explanation: 'Correct! Out of {(+,+), (+,×), (×,+), (×,×)}, 2 of 4 outcomes match: 2/4 = 0.5.' },
      { label: '0.75 (3/4)', explanation: 'Only 2 of the 4 basis pairs match, not 3.' },
    ],
  },
  {
    id: 'ev-2',
    prompt: 'If each independent BICONF round misses a remaining error with probability 1/2, what is the chance that 3 consecutive clean rounds miss it?',
    options: [
      { label: '1/6 (16.7%)', explanation: 'Independent probabilities multiply, not add or multiply the denominator linearly: (1/2)³ = 1/8.' },
      { label: '1/8 (12.5%)', isCorrect: true, explanation: 'Correct! (1/2) × (1/2) × (1/2) = 2⁻³ = 1/8 = 12.5%.' },
      { label: '3/2 (150%)', explanation: 'Probabilities can never exceed 1!' },
    ],
  },
  {
    id: 'ev-3',
    prompt: 'If P(fail) = 2⁻⁵ = 1/32, what is the success probability P(succeed)?',
    options: [
      { label: '31/32 (96.9%)', isCorrect: true, explanation: 'Correct! Complement rule: 1 − 1/32 = 31/32 ≈ 96.9%.' },
      { label: '1/32 (3.1%)', explanation: '1/32 is the failure probability itself.' },
      { label: '5/32 (15.6%)', explanation: 'Complement is 1 − P(fail), not 5 · P(fail).' },
    ],
  },
];

const CPP_CODE = `#include <cmath>

double missProbability(int cleanRoundsK) {
    return std::pow(0.5, cleanRoundsK); // 2^(-k)
}

double detectionConfidence(int cleanRoundsK) {
    return 1.0 - missProbability(cleanRoundsK);
}`;

const JS_CODE = `function missProbability(cleanRoundsK) {
  return Math.pow(0.5, cleanRoundsK); // 2^(-k)
}

function detectionConfidence(cleanRoundsK) {
  return 1 - missProbability(cleanRoundsK);
}`;

export function EventsProbabilityLesson(props: LessonComponentProps) {
  // Section 2: Interactive 2-basis BB84 outcome grid
  const [selectedPair, setSelectedPair] = useState<string | null>(null);
  const pairs = [
    { id: '++', alice: '+', bob: '+', match: true },
    { id: '+×', alice: '+', bob: '×', match: false },
    { id: '×+', alice: '×', bob: '+', match: false },
    { id: '××', alice: '×', bob: '×', match: true },
  ];

  // Section 4: Worked example
  const [workStep, setWorkStep] = useState(0);

  // Section 5: Graph lab — 2^-k exponential decay
  const [roundsK, setRoundsK] = useState(5);
  const missProb = streakMissProbability(roundsK);
  const barData = useMemo(
    () => Array.from({ length: 10 }, (_, i) => ({ k: i + 1, miss: streakMissProbability(i + 1) })),
    []
  );

  // Section 6: Code lab
  const [labK, setLabK] = useState(8);
  const labMiss = streakMissProbability(labK);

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
          <strong>BB84</strong> sifts ~50% of photons because bases match half the time. <strong>BBBSS</strong> stops its BICONF checks once a clean streak drives remaining-error risk down to <MathTex tex="2^{-k}" />.
        </p>
      }
      pictureFirst={
        <div className="space-y-4">
          <p className="text-xs text-slate-600">
            The sample space <MathTex tex="\Omega" /> for one BB84 photon has <strong>4 equally likely basis pairs</strong>. Click any tile to inspect whether the bit survives sifting.
          </p>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            {pairs.map((p) => {
              const active = selectedPair === p.id;
              return (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => setSelectedPair(p.id)}
                  className={`rounded-xl border p-4 text-center transition-colors cursor-pointer ${
                    p.match
                      ? active
                        ? 'bg-emerald-600 border-emerald-600 text-white'
                        : 'bg-emerald-50 border-emerald-200 text-emerald-900 hover:bg-emerald-100'
                      : active
                        ? 'bg-slate-700 border-slate-700 text-white'
                        : 'bg-slate-50 border-slate-200 text-slate-700 hover:bg-slate-100'
                  }`}
                >
                  <div className="font-mono text-lg font-bold">
                    A:{p.alice} &nbsp; B:{p.bob}
                  </div>
                  <div className={`text-xs mt-1 ${active ? 'opacity-90' : 'text-slate-600'}`}>
                    {p.match ? 'Keep (1/4 each)' : 'Discard (1/4 each)'}
                  </div>
                </button>
              );
            })}
          </div>

          <div className="rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-xs text-slate-700 flex flex-wrap justify-between gap-2">
            <span>
              <strong>Event &ldquo;bases match&rdquo;</strong> = {'{(+, +), (×, ×)}'} → 2 out of 4 outcomes
            </span>
            <span className="font-mono font-bold text-emerald-800">P(match) = 2 / 4 = 0.50 (50%)</span>
          </div>
        </div>
      }
      displayFormulasTex={[
        'P(E) = \\frac{|E|}{|\\Omega|} \\quad (\\text{equally likely outcomes}), \\qquad P(\\text{not } E) = 1 - P(E)',
        'P(E_1 \\text{ and } E_2 \\text{ and } \\cdots \\text{ and } E_k) = \\prod_{i=1}^{k} P(E_i) \\quad (\\text{if independent})',
      ]}
      formulaNote="Assumption: multiplying probabilities requires events to be independent (one outcome does not change the odds of the next)."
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
          <label className="space-y-1.5 block">
            <div className="flex justify-between text-xs font-medium text-slate-700">
              <span>Consecutive clean rounds <MathTex tex="k" /></span>
              <span className="font-mono font-semibold text-sky-800">
                k = {roundsK} → risk 2⁻^{roundsK} = {(missProb * 100).toFixed(2)}%
              </span>
            </div>
            <input
              type="range"
              min={1}
              max={10}
              value={roundsK}
              onChange={(e) => setRoundsK(Number(e.target.value))}
              className="w-full accent-sky-700 cursor-pointer"
            />
          </label>

          <div className="rounded-xl border border-slate-200 bg-slate-50/60 p-4 overflow-x-auto">
            <svg viewBox="0 0 560 190" className="w-full min-w-[340px] h-auto" role="img" aria-label="Exponential decay of 2 to the minus k">
              <line x1="48" y1="154" x2="532" y2="154" stroke="#cbd5e1" strokeWidth="1.5" />
              <line x1="48" y1="20" x2="48" y2="154" stroke="#cbd5e1" strokeWidth="1.5" />
              {[0, 0.25, 0.5].map((v) => {
                const y = 154 - (v / 0.5) * 124;
                return (
                  <g key={v}>
                    <line x1="44" y1={y} x2="532" y2={y} stroke="#e2e8f0" strokeDasharray="3 3" />
                    <text x="40" y={y + 4} textAnchor="end" className="fill-slate-500 text-xs font-mono">
                      {(v * 100).toFixed(0)}%
                    </text>
                  </g>
                );
              })}
              {barData.map((d, i) => {
                const x = 62 + i * 47;
                const h = Math.max(2, (d.miss / 0.5) * 124);
                const y = 154 - h;
                const active = d.k === roundsK;
                return (
                  <g key={d.k}>
                    <rect x={x} y={y} width="32" height={h} rx="4" fill={active ? '#0369a1' : '#94a3b8'} />
                    <text x={x + 16} y="174" textAnchor="middle" className="fill-slate-600 text-xs font-mono">
                      {d.k}
                    </text>
                  </g>
                );
              })}
            </svg>
          </div>

          <p className="text-xs text-slate-600">
            <strong>Notice:</strong> Every single extra clean round cuts remaining risk in <strong>half</strong> — that exponential drop is how both BBBSS and Privacy Amplification achieve near-zero failure odds fast.
          </p>
        </div>
      }
      codeLab={
        <LessonCodeLab
          title="Exponential risk decay calculator"
          description="Compute 2⁻ᵏ failure chance and its complement 1 − 2⁻ᵏ confidence."
          cppCode={CPP_CODE}
          jsCode={JS_CODE}
          controls={
            <label className="space-y-1 block">
              <span className="text-xs font-medium text-slate-700 block">Clean streak k (0–30)</span>
              <input
                type="number"
                min={0}
                max={30}
                value={labK}
                onChange={(e) => setLabK(Math.min(30, Math.max(0, Number(e.target.value) || 0)))}
                className="w-32 px-3 py-2 rounded-lg border border-slate-300 bg-white font-mono text-sm"
              />
            </label>
          }
          outputs={[
            { label: 'Fraction', value: `1 / ${Math.pow(2, labK).toLocaleString()}` },
            { label: 'Miss prob 2⁻ᵏ', value: `${(labMiss * 100).toFixed(4)}%`, tone: labMiss < 0.01 ? 'good' : 'warn' },
            { label: 'Confidence 1 − 2⁻ᵏ', value: `${((1 - labMiss) * 100).toFixed(4)}%`, tone: 'good' },
            { label: 'Rounds to <1%', value: '7 rounds' },
          ]}
          verificationNote="Try k = 4 (6.25% risk) and k = 10 (<0.1% risk) — matches BBBSS’s clean-streak rule."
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
