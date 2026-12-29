import { useMemo, useState } from 'react';
import { ArrowLeft, ArrowRight, RotateCcw } from 'lucide-react';
import { modWrap } from '../../../math/core';
import { LessonCodeLab } from '../LessonCodeLab';
import { LessonQuiz, QuizQuestion } from '../LessonQuiz';
import { MathLessonShell, SymbolTableRow } from '../MathLessonShell';
import { MathTex } from '../MathTex';
import { LessonComponentProps } from './XorParityLesson';

const SYMBOL_ROWS: SymbolTableRow[] = [
  {
    symbolTex: 'a \\bmod 2',
    sayIt: 'a mod 2',
    meaning: 'The remainder when integer a is divided by 2 (always 0 or 1).',
    example: '5 mod 2 = 1',
  },
  {
    symbolTex: '\\equiv',
    sayIt: 'is congruent to',
    meaning: 'Both sides land on the same remainder after dividing by 2.',
    example: '7 ≡ 1 (mod 2)',
  },
  {
    symbolTex: '\\mathbb{F}_2',
    sayIt: 'F two (or GF(2))',
    meaning: 'The two-element number system {0, 1} with arithmetic mod 2.',
    example: '1 + 1 = 0 in F₂',
  },
  {
    symbolTex: 'a \\cdot b',
    sayIt: 'a times b',
    meaning: 'Normal multiplication mod 2 — identical to logical AND.',
    example: '1 · 0 = 0',
  },
];

const WORKED_STEPS = [
  {
    label: 'Start with normal integer arithmetic',
    expr: '3 + 5 - 1 = 7',
    highlight: 'First add and subtract normally.',
  },
  {
    label: 'Divide the total by 2',
    expr: '7 = 3 \\times 2 + 1',
    highlight: 'Three full laps around the 2-state clock, plus 1 left over.',
  },
  {
    label: 'Keep only the remainder',
    expr: '7 \\bmod 2 = 1',
    highlight: 'Odd numbers always land on 1; even numbers always land on 0.',
  },
  {
    label: 'Compare with reducing each term first',
    expr: '(3 \\bmod 2) + (5 \\bmod 2) - (1 \\bmod 2) = 1 + 1 - 1 = 1 \\equiv 1 \\pmod{2}',
    highlight: 'Same answer! In mod 2, you can wrap at every step or only at the end.',
  },
];

const QUIZ_QUESTIONS: QuizQuestion[] = [
  {
    id: 'mod2-1',
    prompt: 'In F₂ (arithmetic mod 2), what is 1 + 1?',
    options: [
      { label: '2', explanation: '2 is outside {0, 1}. Wrap by dividing by 2 and keeping the remainder.' },
      { label: '0', isCorrect: true, explanation: 'Correct! 1 + 1 = 2, and 2 mod 2 = 0.' },
      { label: '1', explanation: '1 + 1 is even, so its remainder mod 2 is 0, not 1.' },
    ],
  },
  {
    id: 'mod2-2',
    prompt: 'Why is subtraction identical to addition in mod 2?',
    options: [
      {
        label: 'Because −1 ≡ 1 (mod 2)',
        isCorrect: true,
        explanation: 'Correct! Adding 1 and subtracting 1 land on the exact same spot on a 2-state clock.',
      },
      {
        label: 'Because negative numbers are forbidden',
        explanation: 'Negative numbers are allowed; they just wrap cleanly (e.g., −1 wraps to 1).',
      },
      {
        label: 'Because multiplication is always 0',
        explanation: '1 · 1 = 1 in mod 2, so multiplication is not always 0.',
      },
    ],
  },
  {
    id: 'mod2-3',
    prompt: 'What is (1 · 1) + (1 · 1) + (0 · 1) in mod 2?',
    options: [
      { label: '0', isCorrect: true, explanation: 'Correct! 1 + 1 + 0 = 2, and 2 mod 2 = 0.' },
      { label: '1', explanation: 'There are two 1s in the sum, which is even → 0 mod 2.' },
      { label: '2', explanation: 'Remember to take mod 2 at the end so the answer stays in {0, 1}.' },
    ],
  },
  {
    id: 'mod2-4',
    prompt: 'If Bob receives y = x ⊕ e (where x is Alice’s bit and e is an error bit), how do you undo the error mod 2?',
    options: [
      { label: 'Add e again (mod 2)', isCorrect: true, explanation: 'Correct! (x + e) + e = x + 2e ≡ x (mod 2). Every bit is its own inverse!' },
      { label: 'Multiply by e', explanation: 'Multiplying by e = 0 would erase x completely.' },
      { label: 'Divide by 2', explanation: 'Division by 2 is not defined in mod 2.' },
    ],
  },
];

const CPP_CODE = `int mod2(int value) {
    return ((value % 2) + 2) % 2; // handles negatives safely
}

int addMod2(int a, int b) {
    return mod2(a + b);
}

int mulMod2(int a, int b) {
    return mod2(a * b);
}`;

const JS_CODE = `function mod2(value) {
  return ((Math.floor(value) % 2) + 2) % 2;
}

function addMod2(a, b) {
  return mod2(a + b);
}

function mulMod2(a, b) {
  return mod2(a * b);
}`;

export function Mod2Lesson(props: LessonComponentProps) {
  // Section 2: 2-state clock stepper
  const [clockCount, setClockCount] = useState(3);
  const clockState = modWrap(clockCount, 2);

  // Section 4: Worked example
  const [workStep, setWorkStep] = useState(0);

  // Section 5: Graph lab — integers from -n..n mapped onto {0,1}
  const [rangeMax, setRangeMax] = useState(6);
  const numberLine = useMemo(() => {
    return Array.from({ length: rangeMax * 2 + 1 }, (_, idx) => {
      const v = idx - rangeMax;
      return { v, m: modWrap(v, 2) };
    });
  }, [rangeMax]);

  // Section 6: Code lab
  const [numA, setNumA] = useState(5);
  const [numB, setNumB] = useState(3);
  const resAdd = modWrap(numA + numB, 2);
  const resSub = modWrap(numA - numB, 2);
  const resMul = modWrap(numA * numB, 2);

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
          <strong>Winnow</strong> and <strong>Privacy Amplification</strong> both do matrix multiplication inside <MathTex tex="\mathbb{F}_2" /> (arithmetic mod 2). Knowing that <MathTex tex="1 + 1 = 0" /> and <MathTex tex="-1 = 1" /> makes every syndrome and Toeplitz hash row effortless to read.
        </p>
      }
      pictureFirst={
        <div className="space-y-4">
          <p className="text-xs text-slate-600">
            Imagine a clock with only two numbers: <strong>0</strong> at the top and <strong>1</strong> at the bottom. Every <code className="font-mono">+1</code> or <code className="font-mono">-1</code> takes you to the opposite side!
          </p>

          <div className="flex flex-col sm:flex-row items-center gap-6 justify-center py-2">
            <svg viewBox="0 0 180 180" className="w-40 h-40 shrink-0" role="img" aria-label="2-state modular clock showing 0 at top and 1 at bottom">
              <circle cx="90" cy="90" r="64" fill="#f8fafc" stroke="#cbd5e1" strokeWidth="3" />
              <circle cx="90" cy="26" r="20" fill={clockState === 0 ? '#0369a1' : '#ffffff'} stroke={clockState === 0 ? '#0369a1' : '#94a3b8'} strokeWidth="2" />
              <text x="90" y="32" textAnchor="middle" className={`font-mono text-sm font-bold ${clockState === 0 ? 'fill-white' : 'fill-slate-700'}`}>0</text>
              <circle cx="90" cy="154" r="20" fill={clockState === 1 ? '#b45309' : '#ffffff'} stroke={clockState === 1 ? '#b45309' : '#94a3b8'} strokeWidth="2" />
              <text x="90" y="160" textAnchor="middle" className={`font-mono text-sm font-bold ${clockState === 1 ? 'fill-white' : 'fill-slate-700'}`}>1</text>
              <line x1="90" y1="90" x2="90" y2={clockState === 0 ? '48' : '132'} stroke="#0f172a" strokeWidth="4" strokeLinecap="round" />
              <circle cx="90" cy="90" r="6" fill="#0f172a" />
            </svg>

            <div className="space-y-3 text-center sm:text-left">
              <div className="font-mono text-sm text-slate-800">
                Normal count: <strong>{clockCount}</strong> →{' '}
                <span className="text-sky-800 font-bold">{clockCount} mod 2 = {clockState}</span>
              </div>
              <div className="text-xs text-slate-600">
                {clockState === 0 ? 'Even number → top of the clock (0).' : 'Odd number → bottom of the clock (1).'}
              </div>
              <div className="flex flex-wrap justify-center sm:justify-start gap-2">
                <button
                  type="button"
                  onClick={() => setClockCount((c) => c - 1)}
                  className="px-3.5 py-2 text-xs font-semibold rounded-lg border border-slate-300 bg-white text-slate-800 hover:bg-slate-50 cursor-pointer"
                >
                  −1 step
                </button>
                <button
                  type="button"
                  onClick={() => setClockCount((c) => c + 1)}
                  className="px-3.5 py-2 text-xs font-semibold rounded-lg bg-slate-900 text-white hover:bg-slate-800 cursor-pointer"
                >
                  +1 step
                </button>
                <button
                  type="button"
                  onClick={() => setClockCount(0)}
                  className="px-3.5 py-2 text-xs font-medium rounded-lg border border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100 cursor-pointer"
                >
                  Reset
                </button>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
            <div className="rounded-xl border border-slate-200 bg-slate-50 p-3 space-y-1.5">
              <div className="font-semibold text-slate-800">Addition mod 2 (= XOR)</div>
              <div className="font-mono text-slate-700">0 + 0 = 0 &nbsp;|&nbsp; 0 + 1 = 1 &nbsp;|&nbsp; 1 + 0 = 1 &nbsp;|&nbsp; 1 + 1 = <strong>0</strong></div>
            </div>
            <div className="rounded-xl border border-slate-200 bg-slate-50 p-3 space-y-1.5">
              <div className="font-semibold text-slate-800">Multiplication mod 2 (= AND)</div>
              <div className="font-mono text-slate-700">0 · 0 = 0 &nbsp;|&nbsp; 0 · 1 = 0 &nbsp;|&nbsp; 1 · 0 = 0 &nbsp;|&nbsp; 1 · 1 = <strong>1</strong></div>
            </div>
          </div>
        </div>
      }
      displayFormulasTex={[
        'a +_{\\mathbb{F}_2} b = (a + b) \\bmod 2 = a \\oplus b',
        'a - b \\equiv a + b \\pmod{2} \\qquad (\\text{because } -1 \\equiv 1 \\bmod 2)',
      ]}
      formulaNote="All rows of Hamming(7,4) and Toeplitz matrices live inside F₂."
      symbolRows={SYMBOL_ROWS}
      workedExample={
        <div className="space-y-4">
          <p className="text-xs text-slate-600">
            Simplify <MathTex tex="(3 + 5 - 1) \bmod 2" /> step by step — and check that reducing early gives the exact same bit.
          </p>
          <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 space-y-2.5">
            <div className="text-xs font-semibold text-sky-800">
              Step {workStep + 1} of {WORKED_STEPS.length}: {WORKED_STEPS[workStep].label}
            </div>
            <MathTex tex={WORKED_STEPS[workStep].expr} display className="text-slate-900" />
            <p className="text-xs text-slate-600">{WORKED_STEPS[workStep].highlight}</p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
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
          <div className="space-y-2">
            <label className="flex items-center justify-between text-xs font-medium text-slate-700">
              <span>Integer range <MathTex tex="[-R, +R]" /></span>
              <span className="font-mono font-semibold text-sky-800">−{rangeMax} to +{rangeMax}</span>
            </label>
            <input
              type="range"
              min={3}
              max={9}
              value={rangeMax}
              onChange={(e) => setRangeMax(Number(e.target.value))}
              className="w-full accent-sky-700 cursor-pointer"
            />
          </div>

          <div className="rounded-xl border border-slate-200 bg-slate-50/60 p-4 overflow-x-auto">
            <svg viewBox="0 0 560 150" className="w-full min-w-[360px] h-auto" role="img" aria-label="Sawtooth wave showing integers alternating cleanly between 0 and 1 mod 2">
              <line x1="36" y1="110" x2="534" y2="110" stroke="#cbd5e1" strokeWidth="1.5" />
              <line x1="36" y1="40" x2="534" y2="40" stroke="#e2e8f0" strokeDasharray="3 3" />
              <text x="26" y="114" textAnchor="end" className="fill-slate-600 text-xs font-mono">0</text>
              <text x="26" y="44" textAnchor="end" className="fill-slate-600 text-xs font-mono">1</text>
              <polyline
                fill="none"
                stroke="#0369a1"
                strokeWidth="2"
                points={numberLine
                  .map((pt, i) => {
                    const x = 48 + (i / Math.max(1, numberLine.length - 1)) * 474;
                    const y = pt.m === 1 ? 40 : 110;
                    return `${x},${y}`;
                  })
                  .join(' ')}
              />
              {numberLine.map((pt, i) => {
                const x = 48 + (i / Math.max(1, numberLine.length - 1)) * 474;
                const y = pt.m === 1 ? 40 : 110;
                return (
                  <g key={pt.v}>
                    <circle cx={x} cy={y} r="5" fill={pt.m === 1 ? '#b45309' : '#0369a1'} />
                    <text x={x} y="135" textAnchor="middle" className="fill-slate-600 text-xs font-mono">
                      {pt.v}
                    </text>
                  </g>
                );
              })}
            </svg>
          </div>

          <p className="text-xs text-slate-600">
            <strong>Notice:</strong> Negative integers follow the exact same zig-zag — for example, <code className="font-mono">−1 mod 2 = 1</code>, never <code className="font-mono">−1</code>.
          </p>
        </div>
      }
      codeLab={
        <LessonCodeLab
          title="Safe mod 2 arithmetic"
          description="Notice the ((value % 2) + 2) % 2 pattern: in C++ and JS, (-1) % 2 returns -1 instead of +1, so wrapping twice keeps results in {0, 1}."
          cppCode={CPP_CODE}
          jsCode={JS_CODE}
          controls={
            <div className="flex flex-wrap gap-4">
              <label className="space-y-1">
                <span className="text-xs font-medium text-slate-700 block">Integer a</span>
                <input
                  type="number"
                  value={numA}
                  onChange={(e) => setNumA(Number(e.target.value) || 0)}
                  className="w-28 px-3 py-2 rounded-lg border border-slate-300 bg-white font-mono text-sm text-slate-900"
                />
              </label>
              <label className="space-y-1">
                <span className="text-xs font-medium text-slate-700 block">Integer b</span>
                <input
                  type="number"
                  value={numB}
                  onChange={(e) => setNumB(Number(e.target.value) || 0)}
                  className="w-28 px-3 py-2 rounded-lg border border-slate-300 bg-white font-mono text-sm text-slate-900"
                />
              </label>
            </div>
          }
          outputs={[
            { label: 'a mod 2', value: String(modWrap(numA, 2)) },
            { label: '(a + b) mod 2', value: String(resAdd), tone: 'good' },
            { label: '(a − b) mod 2', value: String(resSub), tone: 'good' },
            { label: '(a · b) mod 2', value: String(resMul) },
          ]}
          verificationNote="Try negative values like a = -3, b = 4 — (a + b) mod 2 and (a − b) mod 2 always match."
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
