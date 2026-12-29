import { useState } from 'react';
import { ArrowLeft, ArrowRight, RotateCcw } from 'lucide-react';
import { LessonCodeLab } from '../LessonCodeLab';
import { LessonQuiz, QuizQuestion } from '../LessonQuiz';
import { MathLessonShell, SymbolTableRow } from '../MathLessonShell';
import { MathTex } from '../MathTex';
import { LessonComponentProps } from './XorParityLesson';

const SYMBOL_ROWS: SymbolTableRow[] = [
  {
    symbolTex: '\\mathcal{H}',
    sayIt: 'script H (hash family)',
    meaning: 'A finite menu of hash functions h: {0,1}ⁿ → {0,1}ᵏ that Alice and Bob agree on ahead of time.',
    example: 'All 2^{k+n−1} Toeplitz maps',
  },
  {
    symbolTex: 'h_U',
    sayIt: 'h sub U',
    meaning: 'One specific hash picked uniformly at random using a public seed U.',
    example: 'seed U = 10110',
  },
  {
    symbolTex: '\\Pr_U[h_U(x_1)=h_U(x_2)]',
    sayIt: 'collision probability',
    meaning: 'Chance two DIFFERENT inputs x₁ ≠ x₂ accidentally map to the exact same k-bit output.',
    example: '≤ 1/2ᵏ = 1/4 for k = 2',
  },
  {
    symbolTex: '\\varepsilon',
    sayIt: 'epsilon (almost factor)',
    meaning: 'Measures deviation from ideal universality. ε = 1 means pure 2-universal; ε > 1 is slightly looser.',
    example: 'ε = 1 (ideal) or ε = 2',
  },
];

const WORKED_STEPS = [
  {
    label: 'Pick two distinct inputs x₁ ≠ x₂',
    expr: 'x_1 = 1010, \\quad x_2 = 0110 \\implies x_1 \\ne x_2',
    note: 'Eve might know x₁ and x₂ are both plausible — we want them rarely to collide.',
  },
  {
    label: 'Count output slots |B| = 2ᵏ',
    expr: 'k = 2 \\implies |\\mathcal{B}| = 2^2 = 4 \\text{ buckets } \\{00, 01, 10, 11\\}',
    note: 'A totally random function would make x₁ and x₂ collide 1 out of 4 times.',
  },
  {
    label: 'Apply Definition 2 (Ch. 6.3.1)',
    expr: '\\left|\\{h \\in \\mathcal{H} : h(x_1) = h(x_2)\\}\\right| \\le \\frac{\\varepsilon \\cdot |\\mathcal{H}|}{2^k}',
    note: 'Out of all |ℋ| functions in our family, at most ε/|B| fraction may send x₁ and x₂ to the same output.',
  },
  {
    label: 'Check the pure 2-universal case (ε = 1)',
    expr: '\\varepsilon = 1 \\implies \\Pr_U[h_U(x_1) = h_U(x_2)] \\le \\frac{1}{2^k} = 0.25',
    note: 'Notice it works for ANY fixed pair x₁ ≠ x₂ — even if Eve chose them maliciously before U was picked!',
  },
];

const QUIZ_QUESTIONS: QuizQuestion[] = [
  {
    id: 'uh-1',
    prompt: 'When is a hash family called purely 2-universal (Definition 2, Ch. 6.3.1)?',
    options: [
      {
        label: 'When ε = 1, so Pr[h(x₁) = h(x₂)] ≤ 1/|B| for every x₁ ≠ x₂',
        isCorrect: true,
        explanation: 'Correct! Every distinct pair collides no more often than pure chance 1/|B|.',
      },
      {
        label: 'When it never has any collisions for any inputs',
        explanation: 'When shrinking n bits to k < n bits, collisions MUST exist by the pigeonhole principle.',
      },
      {
        label: 'When the hash seed U is kept strictly secret from Eve',
        explanation: 'The seed U is announced PUBLICLY! Security comes from picking U randomly after Eve’s attack.',
      },
    ],
  },
  {
    id: 'uh-2',
    prompt: 'With output length k = 4 bits and ε = 2, what is the maximum collision probability ε / 2ᵏ?',
    options: [
      {
        label: '2 / 16 = 1/8 (12.5%)',
        isCorrect: true,
        explanation: 'Right! 2ᵏ = 2⁴ = 16, and ε / 2ᵏ = 2 / 16 = 0.125.',
      },
      {
        label: '1 / 16 (6.25%)',
        explanation: 'That would be ε = 1; here ε = 2 doubles the bound.',
      },
      {
        label: '2 / 4 = 50%',
        explanation: 'Remember the denominator is |B| = 2ᵏ = 16, not k = 4.',
      },
    ],
  },
  {
    id: 'uh-3',
    prompt: 'Why is it SAFE for Alice to announce the chosen hash index U publicly?',
    options: [
      {
        label: 'Because U is chosen uniformly at random independently of Eve’s wiretap Z',
        isCorrect: true,
        explanation: 'Exact! Theorem 1 bounds H(K | U, Z′ = z′) — Eve already knows U and STILL cannot predict K.',
      },
      {
        label: 'Because Eve cannot read classical messages',
        explanation: 'Eve reads EVERY public classical message in QKD.',
      },
    ],
  },
];

const CPP_CODE = `#include <cmath>
double maxCollisionProb(int kBits, double epsilon) {
    return epsilon / std::pow(2.0, kBits);
}
double log2EpsPenalty(double epsilon) {
    return std::log2(epsilon); // subtracted from k in Thm 1
}`;

const JS_CODE = `function maxCollisionProb(kBits, epsilon) {
  return epsilon / Math.pow(2, kBits);
}
function log2EpsPenalty(epsilon) {
  return Math.log2(epsilon); // subtracted from k in Thm 1
}`;

export function UniversalHashingLesson(props: LessonComponentProps) {
  const [kBits, setKBits] = useState(3);
  const [epsilon, setEpsilon] = useState(1);
  const [workStep, setWorkStep] = useState(0);

  // Small concrete demo family: h_u(x) = (x + u) mod 2^k? No, (x+u) gives 0 collisions for same n=k.
  // Better: linear hashes mod 2 from {0,1}^2 -> {0,1}^1: h_0(ab)=0, h_1(ab)=a, h_2(ab)=b, h_3(ab)=a^b.
  // Every x1 != x2 collides on EXACTLY 2 out of 4 functions = 2/4 = 1/2 = 1/2^1!
  const [x1Idx, setX1Idx] = useState(1); // 01
  const [x2Idx, setX2Idx] = useState(3); // 11
  const inputs2 = [
    [0, 0],
    [0, 1],
    [1, 0],
    [1, 1],
  ];
  const hashFns = [
    { name: 'h₀₀(a,b) = 0', fn: (_a: number, _b: number) => 0 },
    { name: 'h₁₀(a,b) = a', fn: (a: number, _b: number) => a },
    { name: 'h₀₁(a,b) = b', fn: (_a: number, b: number) => b },
    { name: 'h₁₁(a,b) = a⊕b', fn: (a: number, b: number) => a ^ b },
  ];
  const x1 = inputs2[x1Idx];
  const x2 = inputs2[x2Idx];
  const collisions = hashFns.filter((h) => h.fn(x1[0], x1[1]) === h.fn(x2[0], x2[1])).length;
  const maxAllowed = Math.pow(2, kBits);
  const collProb = epsilon / maxAllowed;
  const penalty = Math.log2(epsilon);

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
          <strong>Privacy Amplification</strong> needs a way to scramble Alice’s raw key so that any guess Eve kept becomes useless. A <strong>universal hash family</strong> guarantees low collision odds even when the chosen hash seed <MathTex tex="U" /> is shouted in public.
        </p>
      }
      pictureFirst={
        <div className="space-y-4">
          <p className="text-xs text-slate-600">
            Tiny 2-universal family <MathTex tex="\mathcal{H}" /> mapping 2 bits to 1 bit. Pick any two <strong>different</strong> inputs and count how many rows collide:
          </p>
          <div className="flex flex-wrap gap-3 text-xs">
            <label className="flex items-center gap-2">
              <span className="font-medium text-slate-700">x₁ =</span>
              <select
                value={x1Idx}
                onChange={(e) => setX1Idx(Number(e.target.value))}
                className="px-2 py-1.5 rounded-lg border border-slate-200 bg-white font-mono text-slate-900"
              >
                {inputs2.map((b, i) => (
                  <option key={i} value={i}>{b.join('')}</option>
                ))}
              </select>
            </label>
            <label className="flex items-center gap-2">
              <span className="font-medium text-slate-700">x₂ =</span>
              <select
                value={x2Idx}
                onChange={(e) => setX2Idx(Number(e.target.value))}
                className="px-2 py-1.5 rounded-lg border border-slate-200 bg-white font-mono text-slate-900"
              >
                {inputs2.map((b, i) => (
                  <option key={i} value={i}>{b.join('')}</option>
                ))}
              </select>
            </label>
          </div>
          <div className="overflow-x-auto rounded-xl border border-slate-200">
            <table className="w-full text-xs font-mono">
              <thead className="bg-slate-50 text-slate-600 border-b border-slate-200">
                <tr>
                  <th className="px-3 py-2 text-left font-sans font-semibold">Hash function h ∈ ℋ</th>
                  <th className="px-3 py-2 text-center">h({x1.join('')})</th>
                  <th className="px-3 py-2 text-center">h({x2.join('')})</th>
                  <th className="px-3 py-2 text-center font-sans font-semibold">Collision?</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {hashFns.map((h) => {
                  const y1 = h.fn(x1[0], x1[1]);
                  const y2 = h.fn(x2[0], x2[1]);
                  const same = y1 === y2;
                  return (
                    <tr key={h.name} className={same ? 'bg-amber-50/70' : 'bg-white'}>
                      <td className="px-3 py-2 text-slate-800">{h.name}</td>
                      <td className="px-3 py-2 text-center font-semibold">{y1}</td>
                      <td className="px-3 py-2 text-center font-semibold">{y2}</td>
                      <td className="px-3 py-2 text-center font-sans">
                        {same ? (
                          <span className="text-amber-800 font-semibold">Yes</span>
                        ) : (
                          <span className="text-emerald-700">No</span>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          <div className="rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs text-emerald-900">
            {x1Idx === x2Idx ? (
              <span>Pick two <strong>different</strong> inputs (x₁ ≠ x₂) to test Definition 2.</span>
            ) : (
              <span>
                Collisions: <strong>{collisions} / 4 = {(collisions / 4).toFixed(2)}</strong> — exact match to <MathTex tex="1 / 2^1 = 0.50" />! So this family is <strong>2-universal (ε = 1)</strong>.
              </span>
            )}
          </div>
        </div>
      }
      displayFormulasTex={[
        '\\left|\\{h \\in \\mathcal{H} : h(x_1) = h(x_2)\\}\\right| \\le \\frac{\\varepsilon\\,|\\mathcal{H}|}{2^k} \\qquad (\\forall\\, x_1 \\ne x_2)',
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
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <label className="space-y-1 block">
              <div className="flex justify-between text-xs font-medium text-slate-700">
                <span>Output key length k</span>
                <span className="font-mono font-semibold text-slate-900">{kBits} bits ({maxAllowed} buckets)</span>
              </div>
              <input
                type="range"
                min={1}
                max={8}
                step={1}
                value={kBits}
                onChange={(e) => setKBits(Number(e.target.value))}
                className="w-full accent-emerald-700 cursor-pointer"
              />
            </label>
            <label className="space-y-1 block">
              <div className="flex justify-between text-xs font-medium text-slate-700">
                <span>Almost-universal factor ε</span>
                <span className="font-mono font-semibold text-slate-900">{epsilon}</span>
              </div>
              <input
                type="range"
                min={1}
                max={4}
                step={0.5}
                value={epsilon}
                onChange={(e) => setEpsilon(Number(e.target.value))}
                className="w-full accent-emerald-700 cursor-pointer"
              />
            </label>
          </div>
          <div className="space-y-1.5 text-xs">
            <div className="flex justify-between">
              <span className="text-slate-600">Collision probability cap ε / 2ᵏ</span>
              <span className="font-mono font-semibold text-slate-900">{(collProb * 100).toFixed(2)}%</span>
            </div>
            <div className="h-4 rounded bg-slate-200 overflow-hidden">
              <div
                className="h-full bg-emerald-600 transition-all"
                style={{ width: `${Math.min(100, collProb * 100)}%` }}
              />
            </div>
          </div>
          <p className="text-xs text-slate-600">
            <strong>Notice:</strong> Each extra output bit cuts the collision cap in half. Raising ε from 1 to 2 costs exactly <MathTex tex="\log_2 2 = 1" /> bit in Theorem 1.
          </p>
        </div>
      }
      codeLab={
        <LessonCodeLab
          title="Definition 2 bound calculator"
          description="Live collision bound and ε penalty matching our Privacy Amp simulator."
          cppCode={CPP_CODE}
          jsCode={JS_CODE}
          controls={
            <div className="flex flex-wrap gap-2 text-xs">
              {[1, 2, 4].map((epsOpt) => (
                <button
                  key={epsOpt}
                  type="button"
                  onClick={() => setEpsilon(epsOpt)}
                  className={`px-3 py-1.5 rounded-lg border font-mono cursor-pointer ${
                    epsilon === epsOpt
                      ? 'bg-slate-900 text-white border-slate-900'
                      : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                  }`}
                >
                  ε = {epsOpt}
                </button>
              ))}
            </div>
          }
          outputs={[
            { label: 'Buckets |B| = 2ᵏ', value: `${maxAllowed}` },
            { label: 'Max collision prob', value: `${epsilon} / ${maxAllowed} = ${collProb.toFixed(4)}`, tone: collProb <= 0.25 ? 'good' : 'warn' },
            { label: 'log₂(ε) penalty', value: `${penalty.toFixed(2)} bits`, tone: penalty === 0 ? 'good' : 'warn' },
            { label: 'Family type', value: epsilon === 1 ? 'Pure 2-universal' : `${epsilon}/2ᵏ-almost 2-univ.` },
          ]}
          verificationNote="Matches Definition 2 in Ch. 6.3.1 (p. 88–89). Note: strong universality is NOT required for privacy amplification."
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
