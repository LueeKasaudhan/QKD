import { useMemo, useState } from 'react';
import { ArrowLeft, ArrowRight, RotateCcw, Shuffle } from 'lucide-react';
import { hypergeometricProb, makePermutation } from '../../../math/core';
import { LessonCodeLab } from '../LessonCodeLab';
import { LessonQuiz, QuizQuestion } from '../LessonQuiz';
import { MathLessonShell, SymbolTableRow } from '../MathLessonShell';
import { MathTex } from '../MathTex';
import { LessonComponentProps } from './XorParityLesson';

const SYMBOL_ROWS: SymbolTableRow[] = [
  {
    symbolTex: 'N',
    sayIt: 'population size N',
    meaning: 'Total sifted bits available before sacrificing a sample.',
    example: 'N = 12',
  },
  {
    symbolTex: 'S \\subset K',
    sayIt: 'sample S subset of K',
    meaning: 'A randomly chosen subset of size m drawn without replacement.',
    example: '|S| = 4 bits',
  },
  {
    symbolTex: 'K',
    sayIt: 'true error count K',
    meaning: 'Actual number of errors hidden across all N bits.',
    example: 'K = 2 errors',
  },
  {
    symbolTex: '\\binom{N}{m}',
    sayIt: 'N choose m',
    meaning: 'Total ways to pick m distinct bits out of N (order does not matter).',
    example: 'C(12, 4) = 495',
  },
];

const WORKED_STEPS = [
  {
    label: 'Count all ways to pick m = 4 sample bits from N = 10',
    expr: '\\binom{10}{4} = \\frac{10 \\cdot 9 \\cdot 8 \\cdot 7}{4 \\cdot 3 \\cdot 2 \\cdot 1} = 210',
    note: 'Sampling without replacement means no bit is picked twice.',
  },
  {
    label: 'Suppose K = 2 real errors exist in the 10-bit key',
    expr: '\\Pr(X = 0) = \\frac{\\binom{2}{0}\\binom{8}{4}}{\\binom{10}{4}} = \\frac{1 \\cdot 70}{210} = \\frac{1}{3} \\approx 33.3\\%',
    note: 'One-third of the time, a 4-bit sample misses BOTH errors and falsely reports QBER = 0%!',
  },
  {
    label: 'Check the probability of catching at least 1 error',
    expr: '\\Pr(X \\ge 1) = 1 - \\frac{1}{3} = \\frac{2}{3} \\approx 66.7\\%',
    note: 'That is why real QKD needs a generous sample AND confidence bounds.',
  },
];

const QUIZ_QUESTIONS: QuizQuestion[] = [
  {
    id: 'rs-1',
    prompt: 'Why must BB84 pick its QBER check sample RANDOMLY rather than always taking the first m bits?',
    options: [
      {
        label: 'If Eve knew the first m bits are checked, she could leave them untouched and tap only the rest',
        isCorrect: true,
        explanation: 'Correct! Random sampling after transmission prevents Eve from dodging the check.',
      },
      { label: 'Because the first m bits are always 0', explanation: 'Alice’s raw bits are random 0s and 1s everywhere.' },
      { label: 'To reuse the sample bits in the final key', explanation: 'Revealed sample bits must always be discarded.' },
    ],
  },
  {
    id: 'rs-2',
    prompt: 'What does “sampling without replacement” mean?',
    options: [
      { label: 'Once a bit is drawn into the sample, it cannot be picked a second time', isCorrect: true, explanation: 'Correct! That yields the hypergeometric distribution.' },
      { label: 'Every drawn bit is flipped before being put back', explanation: 'Sampled bits are compared and discarded, never put back.' },
    ],
  },
  {
    id: 'rs-3',
    prompt: 'Suppose a 10-bit key hides 2 errors and you sample 4 bits randomly. Could you see 0 errors?',
    options: [
      { label: 'Yes — with probability 33.3%', isCorrect: true, explanation: 'Correct! C(8,4)/C(10,4) = 70/210 = 1/3 ≈ 33.3%.' },
      { label: 'No — a sample always mirrors the exact true error rate', explanation: 'Small samples frequently under- or over-shoot the true rate!' },
    ],
  },
];

const CPP_CODE = `// Exact hypergeometric: ways to draw x errors in m picks from N bits with K errors
double nCr(int n, int k) {
    if (k < 0 || k > n) return 0.0;
    int r = std::min(k, n - k);
    double res = 1.0;
    for (int i = 1; i <= r; ++i) res = res * (n - r + i) / i;
    return res;
}

double hypergeo(int N, int K, int m, int x) {
    return (nCr(K, x) * nCr(N - K, m - x)) / nCr(N, m);
}`;

const JS_CODE = `function hypergeo(N, K, m, x) {
  return (nCr(K, x) * nCr(N - K, m - x)) / nCr(N, m);
}`;

export function RandomSamplingLesson(props: LessonComponentProps) {
  // Section 2: Interactive 12-bit population with 2 hidden errors
  const [seed, setSeed] = useState(5);
  const N = 12;
  const hiddenErrs = [2, 8];
  const drawn = useMemo(() => makePermutation(N, seed).slice(0, 4), [seed]);
  const caught = drawn.filter((i) => hiddenErrs.includes(i)).length;

  // Section 4: Worked example
  const [workStep, setWorkStep] = useState(0);

  // Section 5: Graph lab — hypergeometric PMF for drawing x errors
  const [trueK, setTrueK] = useState(2);
  const [sampleM, setSampleM] = useState(4);
  const pmf = useMemo(() => {
    const out: { x: number; p: number }[] = [];
    for (let x = 0; x <= Math.min(trueK, sampleM); x++) {
      out.push({ x, p: hypergeometricProb(12, trueK, sampleM, x) });
    }
    return out;
  }, [trueK, sampleM]);

  // Section 6: Code lab
  const [labN, setLabN] = useState(10);
  const [labK, setLabK] = useState(2);
  const [labM, setLabM] = useState(4);
  const pZero = hypergeometricProb(labN, labK, labM, 0);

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
          <strong>BB84</strong> sacrifices a random subset <MathTex tex="S" /> to estimate QBER without peeking at the rest of the key. <strong>BBBSS</strong> picks random subsets in BICONF to catch hidden error pairs.
        </p>
      }
      pictureFirst={
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
            <span className="text-slate-600">
              12 sifted bits hide <strong>2 red errors</strong> (#3 and #9). Draw a fresh random sample of 4 bits (blue):
            </span>
            <button
              type="button"
              onClick={() => setSeed((s) => s + 1)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-900 text-white text-xs font-semibold hover:bg-slate-800 cursor-pointer"
            >
              <Shuffle className="w-3.5 h-3.5" aria-hidden="true" />
              Draw new sample
            </button>
          </div>

          <div className="grid grid-cols-6 sm:grid-cols-12 gap-1.5">
            {Array.from({ length: N }, (_, i) => {
              const inSample = drawn.includes(i);
              const isErr = hiddenErrs.includes(i);
              return (
                <div
                  key={i}
                  className={`rounded-lg border py-2.5 text-center font-mono text-xs font-bold ${
                    inSample && isErr
                      ? 'bg-rose-600 border-rose-600 text-white'
                      : inSample
                        ? 'bg-sky-600 border-sky-600 text-white'
                        : isErr
                          ? 'bg-rose-50 border-rose-300 text-rose-800'
                          : 'bg-white border-slate-200 text-slate-500'
                  }`}
                >
                  <div>#{i + 1}</div>
                  <div className="text-xs font-normal">{inSample ? 'S' : '·'}</div>
                </div>
              );
            })}
          </div>

          <div className={`rounded-xl border px-4 py-2.5 text-xs font-semibold ${caught === 0 ? 'bg-amber-50 border-amber-300 text-amber-900' : 'bg-emerald-50 border-emerald-200 text-emerald-900'}`}>
            Sample saw {caught} / 4 errors ({((caught / 4) * 100).toFixed(0)}%) — true rate across all 12 bits is 16.7%!
            {caught === 0 ? ' (Missed both errors this draw!)' : ''}
          </div>
        </div>
      }
      displayFormulasTex={[
        '\\Pr(X = x) = \\frac{\\binom{K}{x}\\binom{N - K}{m - x}}{\\binom{N}{m}}',
      ]}
      formulaNote="Assumption: every m-bit subset is equally likely (sampling without replacement from N bits containing K errors)."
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
                <span>Hidden errors <MathTex tex="K" /> (out of 12)</span>
                <span className="font-mono font-semibold text-rose-700">{trueK}</span>
              </div>
              <input type="range" min={1} max={5} value={trueK} onChange={(e) => setTrueK(Number(e.target.value))} className="w-full accent-rose-600 cursor-pointer" />
            </label>
            <label className="space-y-1">
              <div className="flex justify-between text-xs font-medium text-slate-700">
                <span>Sample size <MathTex tex="m" /></span>
                <span className="font-mono font-semibold text-sky-800">{sampleM}</span>
              </div>
              <input type="range" min={1} max={8} value={sampleM} onChange={(e) => setSampleM(Number(e.target.value))} className="w-full accent-sky-700 cursor-pointer" />
            </label>
          </div>

          <div className="rounded-xl border border-slate-200 bg-slate-50/60 p-4 space-y-2">
            {pmf.map((row) => (
              <div key={row.x} className="space-y-1">
                <div className="flex justify-between text-xs font-mono">
                  <span>Draw x = {row.x} error{row.x === 1 ? '' : 's'}</span>
                  <strong>{(row.p * 100).toFixed(1)}%</strong>
                </div>
                <div className="h-4 rounded bg-slate-200 overflow-hidden">
                  <div className={`h-full rounded ${row.x === 0 ? 'bg-amber-500' : 'bg-sky-700'}`} style={{ width: `${(row.p * 100).toFixed(1)}%` }} />
                </div>
              </div>
            ))}
          </div>
          <p className="text-xs text-slate-600">
            <strong>Notice:</strong> When <MathTex tex="m" /> is small, the amber <code className="font-mono">x = 0</code> “blind spot” bar stays surprisingly tall!
          </p>
        </div>
      }
      codeLab={
        <LessonCodeLab
          title="Hypergeometric blind-spot calculator"
          description="Compute the exact probability of missing ALL K hidden errors inside a random m-bit sample."
          cppCode={CPP_CODE}
          jsCode={JS_CODE}
          controls={
            <div className="flex flex-wrap gap-4">
              <label className="space-y-1">
                <span className="text-xs font-medium text-slate-700 block">Population N</span>
                <input type="number" min={2} max={100} value={labN} onChange={(e) => setLabN(Math.min(100, Math.max(2, Number(e.target.value) || 2)))} className="w-24 px-3 py-2 rounded-lg border border-slate-300 bg-white font-mono text-sm" />
              </label>
              <label className="space-y-1">
                <span className="text-xs font-medium text-slate-700 block">Errors K</span>
                <input type="number" min={0} max={labN} value={Math.min(labK, labN)} onChange={(e) => setLabK(Math.min(labN, Math.max(0, Number(e.target.value) || 0)))} className="w-24 px-3 py-2 rounded-lg border border-slate-300 bg-white font-mono text-sm" />
              </label>
              <label className="space-y-1">
                <span className="text-xs font-medium text-slate-700 block">Sample m</span>
                <input type="number" min={1} max={labN} value={Math.min(labM, labN)} onChange={(e) => setLabM(Math.min(labN, Math.max(1, Number(e.target.value) || 1)))} className="w-24 px-3 py-2 rounded-lg border border-slate-300 bg-white font-mono text-sm" />
              </label>
            </div>
          }
          outputs={[
            { label: 'P(miss all K)', value: `${(pZero * 100).toFixed(2)}%`, tone: pZero > 0.1 ? 'warn' : 'good' },
            { label: 'P(catch ≥ 1)', value: `${((1 - pZero) * 100).toFixed(2)}%`, tone: 'good' },
            { label: 'Remaining bits', value: String(labN - Math.min(labM, labN)) },
            { label: 'True rate K/N', value: `${((Math.min(labK, labN) / labN) * 100).toFixed(1)}%` },
          ]}
          verificationNote="Try N = 10, K = 2, m = 4 → P(miss all) = 33.33% (exact 1/3)."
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
