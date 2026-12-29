import { useMemo, useState } from 'react';
import { ArrowLeft, ArrowRight, RotateCcw } from 'lucide-react';
import { bayesEveGivenError } from '../../../math/core';
import { LessonCodeLab } from '../LessonCodeLab';
import { LessonQuiz, QuizQuestion } from '../LessonQuiz';
import { MathLessonShell, SymbolTableRow } from '../MathLessonShell';
import { MathTex } from '../MathTex';
import { LessonComponentProps } from './XorParityLesson';

const SYMBOL_ROWS: SymbolTableRow[] = [
  {
    symbolTex: 'P(A \\mid B)',
    sayIt: 'probability of A given B',
    meaning: 'Updated probability of event A after learning that event B already happened.',
    example: 'P(error | wrong basis) = 0.5',
  },
  {
    symbolTex: 'P(A \\cap B)',
    sayIt: 'probability of A and B',
    meaning: 'Chance that both events occur together in the same trial.',
    example: '0.5 × 0.5 = 0.25',
  },
  {
    symbolTex: 'f',
    sayIt: 'Eve intercept fraction',
    meaning: 'Prior probability that Eve tapped a given photon before we observe Bob’s bit.',
    example: 'f = 0.5 (50%)',
  },
  {
    symbolTex: 'q_0',
    sayIt: 'natural channel noise',
    meaning: 'Baseline chance an honest photon flips even with Eve turned off.',
    example: 'q₀ = 0.02 (2%)',
  },
];

const WORKED_STEPS = [
  {
    label: 'Set up BB84 when Eve intercepts this photon',
    expr: 'P(\\text{Eve wrong basis}) = \\frac{1}{2}, \\qquad P(\\text{Bob flips} \\mid \\text{Eve wrong basis}) = \\frac{1}{2}',
    note: 'Assume zero natural channel noise (q₀ = 0) first to isolate Eve’s effect.',
  },
  {
    label: 'Compute Eve’s error probability on a matched-basis bit',
    expr: 'P(\\text{error} \\mid \\text{Eve}) = \\frac{1}{2} \\cdot 0 + \\frac{1}{2} \\cdot \\frac{1}{2} = \\frac{1}{4} = 25\\%',
    note: 'Half the time Eve guesses the right basis (0% error); half the time she guesses wrong (50% error).',
  },
  {
    label: 'Mix in Eve’s intercept fraction f = 0.5 and noise q₀ = 0.02',
    expr: 'P(\\text{error}) = 0.5 \\cdot (0.26) + 0.5 \\cdot (0.02) = 0.14',
    note: 'With q₀ = 0.02, Eve’s combined flip rate is 0.02·0.75 + 0.98·0.25 = 0.26.',
  },
  {
    label: 'Flip the conditioning with Bayes’ rule',
    expr: 'P(\\text{Eve} \\mid \\text{error}) = \\frac{0.5 \\cdot 0.26}{0.14} = \\frac{0.13}{0.14} \\approx 92.9\\%',
    note: 'When a matched-basis bit flips on a quiet fiber, Eve is overwhelmingly the culprit!',
  },
];

const QUIZ_QUESTIONS: QuizQuestion[] = [
  {
    id: 'cp-1',
    prompt: 'In BB84, given that Eve intercepted a photon AND chose the wrong basis, what is P(Bob gets the wrong bit)?',
    options: [
      { label: '0%', explanation: 'Her measurement erased the original state, so Bob is randomized.' },
      { label: '25%', explanation: '25% averages across right AND wrong bases. Here we already know she chose the wrong basis!' },
      { label: '50%', isCorrect: true, explanation: 'Correct! Once Eve projects onto the wrong basis, Bob’s matching measurement lands on 0 or 1 with 50/50 odds.' },
    ],
  },
  {
    id: 'cp-2',
    prompt: 'What does the notation P(X | Z = z) mean in privacy amplification?',
    options: [
      {
        label: 'Probability distribution of secret key X given Eve observed public message z',
        isCorrect: true,
        explanation: 'Correct! Conditioning shrinks the possible keys X down to those consistent with what Eve saw.',
      },
      { label: 'X divided by Z', explanation: 'The vertical bar | means “given that”, never division.' },
      { label: 'Probability that X equals z', explanation: 'That would be written P(X = z).' },
    ],
  },
  {
    id: 'cp-3',
    prompt: 'On a noisy line (q₀ = 10%) where Eve rarely taps (f = 10%), seeing one error makes Eve MOST likely to be:',
    options: [
      { label: 'Definitely responsible (>90%)', explanation: 'With high natural noise q₀ = 10%, most errors come from fiber noise, not Eve.' },
      { label: 'Less likely than natural noise (~24%)', isCorrect: true, explanation: 'Correct! P(error from Eve) = 0.1×0.3 = 0.03 vs P(error from honest) = 0.9×0.1 = 0.09 → 0.03/0.12 = 25%.' },
    ],
  },
];

const CPP_CODE = `double bayesEveGivenError(double eveFrac, double noiseQ0) {
    double pErrEve = noiseQ0 * 0.75 + (1.0 - noiseQ0) * 0.25;
    double pErrHonest = noiseQ0;
    double pErrTotal = eveFrac * pErrEve + (1.0 - eveFrac) * pErrHonest;
    return (pErrTotal > 0.0) ? (eveFrac * pErrEve) / pErrTotal : 0.0;
}`;

const JS_CODE = `function bayesEveGivenError(eveFrac, noiseQ0) {
  const pErrEve = noiseQ0 * 0.75 + (1 - noiseQ0) * 0.25;
  const pErrHonest = noiseQ0;
  const pErrTotal = eveFrac * pErrEve + (1 - eveFrac) * pErrHonest;
  return pErrTotal > 0 ? (eveFrac * pErrEve) / pErrTotal : 0;
}`;

export function ConditionalProbabilityLesson(props: LessonComponentProps) {
  // Section 2: Interactive 2x2 probability tree / bar
  const [evePct, setEvePct] = useState(50);
  const [noisePct, setNoisePct] = useState(2);
  const res = useMemo(() => bayesEveGivenError(evePct / 100, noisePct / 100), [evePct, noisePct]);

  // Section 4: Worked example
  const [workStep, setWorkStep] = useState(0);

  // Section 5: Graph lab — P(Eve | error) across natural noise q0
  const curve = useMemo(() => {
    const pts: { q: number; post: number }[] = [];
    for (let i = 0; i <= 40; i++) {
      const q = (i / 40) * 0.2;
      pts.push({ q, post: bayesEveGivenError(evePct / 100, q).pEveGivenError });
    }
    return pts;
  }, [evePct]);

  // Section 6: Code lab
  const [labEve, setLabEve] = useState(0.5);
  const [labQ0, setLabQ0] = useState(0.02);
  const labRes = useMemo(() => bayesEveGivenError(labEve, labQ0), [labEve, labQ0]);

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
          <strong>BB84</strong> asks: <em>given</em> Bob matched Alice’s basis, how likely is an error if Eve eavesdropped?
          <strong> Privacy Amplification</strong> measures Eve’s uncertainty <em>given</em> what she overheard: <MathTex tex="H_2(X \mid Z' = z')" />.
        </p>
      }
      pictureFirst={
        <div className="space-y-4">
          <p className="text-xs text-slate-600">
            Out of 100 matched-basis bits, drag the sliders to split who caused each observed error: <strong>Eve</strong> or <strong>honest channel noise</strong>.
          </p>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <label className="space-y-1">
              <div className="flex justify-between text-xs font-medium text-slate-700">
                <span>Eve intercepts (<MathTex tex="f" />)</span>
                <span className="font-mono font-semibold text-rose-700">{evePct}%</span>
              </div>
              <input type="range" min={0} max={100} step={5} value={evePct} onChange={(e) => setEvePct(Number(e.target.value))} className="w-full accent-rose-600 cursor-pointer" />
            </label>
            <label className="space-y-1">
              <div className="flex justify-between text-xs font-medium text-slate-700">
                <span>Natural noise (<MathTex tex="q_0" />)</span>
                <span className="font-mono font-semibold text-slate-800">{noisePct}%</span>
              </div>
              <input type="range" min={0} max={20} step={1} value={noisePct} onChange={(e) => setNoisePct(Number(e.target.value))} className="w-full accent-slate-800 cursor-pointer" />
            </label>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
            <div className="rounded-xl border border-rose-200 bg-rose-50 p-3.5 space-y-1">
              <div className="text-rose-800 font-semibold">Errors from Eve’s bits</div>
              <div className="font-mono text-lg font-bold text-rose-900">
                {((evePct / 100) * res.pErrorGivenEve * 100).toFixed(1)}%
              </div>
              <div className="text-rose-700">of all sifted bits</div>
            </div>
            <div className="rounded-xl border border-slate-200 bg-slate-50 p-3.5 space-y-1">
              <div className="text-slate-800 font-semibold">Errors from honest noise</div>
              <div className="font-mono text-lg font-bold text-slate-900">
                {((1 - evePct / 100) * res.pErrorGivenHonest * 100).toFixed(1)}%
              </div>
              <div className="text-slate-600">of all sifted bits</div>
            </div>
          </div>

          <div className="rounded-xl border border-sky-200 bg-sky-50 px-4 py-3 flex flex-wrap justify-between gap-2 text-xs text-sky-900">
            <span><strong>Given an error occurred:</strong> chance Eve tapped that photon</span>
            <span className="font-mono font-bold">P(Eve | error) = {(res.pEveGivenError * 100).toFixed(1)}%</span>
          </div>
        </div>
      }
      displayFormulasTex={[
        'P(A \\mid B) = \\frac{P(A \\cap B)}{P(B)} \\qquad (P(B) > 0)',
        'P(\\text{Eve} \\mid \\text{error}) = \\frac{P(\\text{error} \\mid \\text{Eve})\\, P(\\text{Eve})}{P(\\text{error})}',
      ]}
      formulaNote="Assumption: natural noise q₀ and Eve’s intercept-resend disturbance act independently on each qubit."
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
              <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
              Back
            </button>
            <button type="button" onClick={() => setWorkStep((s) => Math.min(WORKED_STEPS.length - 1, s + 1))} disabled={workStep === WORKED_STEPS.length - 1} className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold rounded-lg bg-slate-900 text-white hover:bg-slate-800 disabled:opacity-40 cursor-pointer disabled:cursor-not-allowed">
              Next
              <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
            </button>
            <button type="button" onClick={() => setWorkStep(0)} className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium rounded-lg border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 cursor-pointer">
              <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
              Reset
            </button>
          </div>
        </div>
      }
      graphLab={
        <div className="space-y-4">
          <div className="rounded-xl border border-slate-200 bg-slate-50/60 p-4 overflow-x-auto">
            <svg viewBox="0 0 560 195" className="w-full min-w-[340px] h-auto" role="img" aria-label="Bayes posterior probability P(Eve given error) versus channel noise q0">
              <line x1="48" y1="158" x2="532" y2="158" stroke="#cbd5e1" strokeWidth="1.5" />
              <line x1="48" y1="20" x2="48" y2="158" stroke="#cbd5e1" strokeWidth="1.5" />
              {[0, 0.5, 1].map((v) => {
                const y = 158 - v * 128;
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
                points={curve
                  .map((pt) => `${48 + (pt.q / 0.2) * 484},${158 - pt.post * 128}`)
                  .join(' ')}
              />
              {(() => {
                const x = 48 + (noisePct / 20) * 484;
                const y = 158 - res.pEveGivenError * 128;
                return <circle cx={x} cy={y} r="6" fill="#be123c" stroke="#fff" strokeWidth="2" />;
              })()}
              <text x="48" y="180" className="fill-slate-500 text-xs font-mono">q₀=0%</text>
              <text x="290" y="180" textAnchor="middle" className="fill-slate-500 text-xs font-mono">q₀=10%</text>
              <text x="532" y="180" textAnchor="end" className="fill-slate-500 text-xs font-mono">q₀=20%</text>
            </svg>
          </div>
          <p className="text-xs text-slate-600">
            <strong>Notice:</strong> As background noise <MathTex tex="q_0" /> grows, an error becomes a weaker clue of Eve — which is why QKD treats <em>all</em> errors as if Eve caused them!
          </p>
        </div>
      }
      codeLab={
        <LessonCodeLab
          title="Bayes’ rule for BB84 errors"
          description="Plug in Eve’s intercept fraction and natural fiber noise to compute P(Eve | error)."
          cppCode={CPP_CODE}
          jsCode={JS_CODE}
          controls={
            <div className="flex flex-wrap gap-4">
              <label className="space-y-1">
                <span className="text-xs font-medium text-slate-700 block">Eve fraction f (0–1)</span>
                <input type="number" step={0.1} min={0} max={1} value={labEve} onChange={(e) => setLabEve(Math.min(1, Math.max(0, Number(e.target.value) || 0)))} className="w-28 px-3 py-2 rounded-lg border border-slate-300 bg-white font-mono text-sm" />
              </label>
              <label className="space-y-1">
                <span className="text-xs font-medium text-slate-700 block">Noise q₀ (0–0.5)</span>
                <input type="number" step={0.01} min={0} max={0.5} value={labQ0} onChange={(e) => setLabQ0(Math.min(0.5, Math.max(0, Number(e.target.value) || 0)))} className="w-28 px-3 py-2 rounded-lg border border-slate-300 bg-white font-mono text-sm" />
              </label>
            </div>
          }
          outputs={[
            { label: 'P(err | Eve)', value: `${(labRes.pErrorGivenEve * 100).toFixed(1)}%` },
            { label: 'Total QBER', value: `${(labRes.pErrorTotal * 100).toFixed(1)}%`, tone: labRes.pErrorTotal > 0.11 ? 'bad' : 'good' },
            { label: 'P(Eve | err)', value: `${(labRes.pEveGivenError * 100).toFixed(1)}%`, tone: 'good' },
            { label: 'P(honest | err)', value: `${((1 - labRes.pEveGivenError) * 100).toFixed(1)}%` },
          ]}
          verificationNote="Try f = 0.5, q₀ = 0.02 → total QBER = 14.0%, P(Eve | error) ≈ 92.9%."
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
