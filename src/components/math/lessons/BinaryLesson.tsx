import { useMemo, useState } from 'react';
import { ArrowLeft, ArrowRight, RotateCcw } from 'lucide-react';
import { bitsToDecimal, decimalToBits, parseBits } from '../../../math/core';
import { LessonCodeLab } from '../LessonCodeLab';
import { LessonQuiz, QuizQuestion } from '../LessonQuiz';
import { MathLessonShell, SymbolTableRow } from '../MathLessonShell';
import { MathTex } from '../MathTex';
import { LessonComponentProps } from './XorParityLesson';

const SYMBOL_ROWS: SymbolTableRow[] = [
  {
    symbolTex: 'b_i',
    sayIt: 'bit b sub i',
    meaning: 'A single binary digit (0 or 1) at place value 2ⁱ.',
    example: 'In (101)₂, b₂ = 1',
  },
  {
    symbolTex: '2^i',
    sayIt: '2 to the i',
    meaning: 'Weight of column i, doubling each step left.',
    example: '2⁰=1, 2¹=2, 2²=4',
  },
  {
    symbolTex: '(x)_2',
    sayIt: 'x in base 2',
    meaning: 'Subscript 2 tells you to read the digits as binary, not decimal.',
    example: '(101)₂ = 5',
  },
  {
    symbolTex: 'n',
    sayIt: 'bit length n',
    meaning: 'How many binary digits the string holds (max value is 2ⁿ − 1).',
    example: 'n = 3 → 0 to 7',
  },
];

const WORKED_BITS = [1, 0, 1, 1]; // (1011)_2 = 11

const QUIZ_QUESTIONS: QuizQuestion[] = [
  {
    id: 'bin-1',
    prompt: 'In Winnow, a 3-bit syndrome is (101)₂. Which 1-indexed bit position did it locate?',
    options: [
      {
        label: 'Position 3',
        explanation: 'Position 3 is (011)₂ = 0·4 + 1·2 + 1·1 = 3, not (101)₂.',
      },
      {
        label: 'Position 5',
        isCorrect: true,
        explanation: 'Correct! 1·4 + 0·2 + 1·1 = 4 + 0 + 1 = 5.',
      },
      {
        label: 'Position 6',
        explanation: 'Position 6 is (110)₂ = 1·4 + 1·2 + 0·1 = 6.',
      },
      {
        label: 'Position 101',
        explanation: 'The subscript 2 means base 2 (binary), not base 10.',
      },
    ],
  },
  {
    id: 'bin-2',
    prompt: 'How many distinct numbers (including 0) can you write with 4 bits?',
    options: [
      {
        label: '8',
        explanation: '8 is 2³ (3 bits: 000 to 111). Add one more bit to double it.',
      },
      {
        label: '15',
        explanation: '15 is the largest value (1111)₂, but 0000 also counts as one state.',
      },
      {
        label: '16',
        isCorrect: true,
        explanation: 'Correct! 2⁴ = 16 distinct bitstrings, representing values 0 through 15.',
      },
      {
        label: '4',
        explanation: 'Each bit doubles the number of combinations, so it is 2⁴, not 4.',
      },
    ],
  },
  {
    id: 'bin-3',
    prompt: 'What is the binary representation of decimal 6 using 3 bits?',
    options: [
      {
        label: '101',
        explanation: '101₂ = 4 + 0 + 1 = 5.',
      },
      {
        label: '110',
        isCorrect: true,
        explanation: 'Correct! 6 = 4 + 2 + 0 = 1·2² + 1·2¹ + 0·2⁰ = (110)₂.',
      },
      {
        label: '011',
        explanation: '011₂ = 0 + 2 + 1 = 3.',
      },
      {
        label: '111',
        explanation: '111₂ = 4 + 2 + 1 = 7.',
      },
    ],
  },
  {
    id: 'bin-4',
    prompt: 'Why does adding 1 bit to a secret key double the number of guesses an attacker faces?',
    options: [
      {
        label: 'Each new bit adds 2 more guesses total',
        explanation: 'No — it multiplies the total guesses by 2, not adds 2.',
      },
      {
        label: 'Each new bit can be 0 or 1 alongside every old guess',
        isCorrect: true,
        explanation: 'Correct! 2ⁿ⁺¹ = 2 · 2ⁿ, so brute-force guesses double with every single extra bit.',
      },
      {
        label: 'Because binary digits use base 10 weights',
        explanation: 'Binary uses base 2 weights (1, 2, 4, 8, ...).',
      },
    ],
  },
];

const CPP_CODE = `int bitsToDecimal(const std::string& bits) {
    int total = 0;
    for (char c : bits) {
        if (c != '0' && c != '1') continue;
        total = total * 2 + (c - '0');
    }
    return total;
}`;

const JS_CODE = `function bitsToDecimal(bits) {
  let total = 0;
  for (const b of bits) {
    total = total * 2 + (b & 1);
  }
  return total;
}`;

export function BinaryLesson(props: LessonComponentProps) {
  // Section 2: Interactive 4-bit place-value toggles
  const [toggleBits, setToggleBits] = useState<number[]>([0, 1, 0, 1]); // 5
  const toggleDecimal = bitsToDecimal(toggleBits);

  // Section 4: Worked example (1011)_2 step-by-step
  const [workStep, setWorkStep] = useState(0);
  const workDetails = useMemo(() => {
    const weights = [8, 4, 2, 1];
    const exps = [3, 2, 1, 0];
    let running = 0;
    return WORKED_BITS.map((bit, i) => {
      const term = bit * weights[i];
      const prev = running;
      running += term;
      return { idx: i, exp: exps[i], weight: weights[i], bit, term, prev, running };
    });
  }, []);
  const activeWork = workDetails[Math.min(workStep, workDetails.length - 1)];

  // Section 5: Graph lab — how keyspace 2^n grows with bit length n
  const [keyBitsN, setKeyBitsN] = useState(5);
  const graphData = useMemo(() => {
    const points = Array.from({ length: 8 }, (_, idx) => {
      const n = idx + 1;
      return { n, states: Math.pow(2, n) };
    });
    return points;
  }, []);
  const selectedStates = Math.pow(2, keyBitsN);
  const maxStates = Math.pow(2, 8); // 256

  // Section 6: Code lab
  const [rawInput, setRawInput] = useState('101');
  const parsedInput = useMemo(() => parseBits(rawInput), [rawInput]);
  const codeDecimal = useMemo(() => bitsToDecimal(parsedInput), [parsedInput]);
  const maxForLen = parsedInput.length > 0 ? Math.pow(2, parsedInput.length) - 1 : 0;

  // Map 3-bit toggle value to binary label
  const paddedBits = decimalToBits(toggleDecimal, 4).join('');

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
          Every QKD simulation stores Alice’s and Bob’s keys as strings of <strong>0s and 1s</strong>.
          In <strong>Winnow</strong>, a 3-bit syndrome like <code className="font-mono font-semibold">101</code> is read directly as a binary number to locate error position <strong>5</strong>.
        </p>
      }
      pictureFirst={
        <div className="space-y-4">
          <p className="text-xs text-slate-600">
            Click any switch below to turn that place-value lamp ON (<code className="font-mono">1</code>) or OFF (<code className="font-mono">0</code>). Only the lit weights add into the decimal total.
          </p>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            {toggleBits.map((bit, idx) => {
              const exp = 3 - idx;
              const weight = Math.pow(2, exp);
              return (
                <button
                  key={exp}
                  type="button"
                  onClick={() =>
                    setToggleBits((prev) => prev.map((b, i) => (i === idx ? b ^ 1 : b)))
                  }
                  className={`rounded-xl border p-4 text-center transition-colors cursor-pointer ${
                    bit === 1
                      ? 'bg-sky-700 border-sky-700 text-white'
                      : 'bg-slate-50 border-slate-200 text-slate-700 hover:bg-slate-100'
                  }`}
                >
                  <div className={`text-xs font-mono ${bit === 1 ? 'text-sky-100' : 'text-slate-500'}`}>
                    2^{exp} = {weight}
                  </div>
                  <div className="text-3xl font-mono font-bold mt-1">{bit}</div>
                  <div className={`text-xs mt-1 ${bit === 1 ? 'text-sky-100' : 'text-slate-500'}`}>
                    {bit === 1 ? `+${weight}` : '+0'}
                  </div>
                </button>
              );
            })}
          </div>

          <div className="rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 flex flex-wrap items-center justify-between gap-3">
            <div className="text-xs text-slate-700 font-mono">
              ({paddedBits})₂ ={' '}
              {toggleBits
                .map((b, i) => `${b}·${Math.pow(2, 3 - i)}`)
                .join(' + ')}{' '}
              = <strong>{toggleDecimal}</strong>
            </div>
            <div className="text-xs font-semibold text-sky-800">
              {toggleDecimal >= 1 && toggleDecimal <= 7
                ? `In Hamming(7,4), this points to bit #${toggleDecimal}`
                : toggleDecimal === 0
                  ? 'All zeros = no error detected'
                  : 'Needs 4 bits (beyond Hamming 7-bit range)'}
            </div>
          </div>
        </div>
      }
      displayFormulasTex={[
        '(b_{n-1}\\cdots b_1 b_0)_2 = \\sum_{i=0}^{n-1} b_i \\cdot 2^i',
        '\\text{Count of } n\\text{-bit strings} = 2^n \\quad (\\text{values } 0 \\text{ to } 2^n - 1)',
      ]}
      formulaNote="Each step to the left doubles the weight: 1, 2, 4, 8, 16, ..."
      symbolRows={SYMBOL_ROWS}
      workedExample={
        <div className="space-y-4">
          <p className="text-xs text-slate-600">
            Convert <MathTex tex="(1011)_2" /> to base 10 using the doubling rule (left to right), one bit per click.
          </p>

          <div className="flex flex-wrap items-center gap-2">
            {WORKED_BITS.map((b, idx) => {
              const isCurrent = idx === workStep;
              const isDone = idx < workStep;
              return (
                <div
                  key={idx}
                  className={`rounded-xl border px-4 py-2.5 text-center transition-colors min-w-[74px] ${
                    isCurrent
                      ? 'bg-sky-700 border-sky-700 text-white'
                      : isDone
                        ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
                        : 'bg-white border-slate-200 text-slate-500'
                  }`}
                >
                  <div className={`text-xs font-mono ${isCurrent ? 'text-sky-100' : 'text-slate-500'}`}>
                    2^{3 - idx} = {Math.pow(2, 3 - idx)}
                  </div>
                  <div className="text-xl font-mono font-bold mt-0.5">{b}</div>
                </div>
              );
            })}
          </div>

          <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 space-y-2">
            <div className="text-xs font-semibold text-slate-800">
              Step {workStep + 1} of {workDetails.length}: read bit{' '}
              <MathTex tex={`b_{${activeWork.exp}} = ${activeWork.bit}`} />
            </div>
            <div className="text-sm font-mono text-slate-900">
              {activeWork.prev} + ({activeWork.bit} × {activeWork.weight}) = {activeWork.prev} +{' '}
              {activeWork.term} = <strong>{activeWork.running}</strong>
            </div>
            {workStep === workDetails.length - 1 && (
              <div className="text-xs text-emerald-800 font-medium pt-1">
                Final result: (1011)₂ = 8 + 0 + 2 + 1 = 11.
              </div>
            )}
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
              onClick={() => setWorkStep((s) => Math.min(workDetails.length - 1, s + 1))}
              disabled={workStep === workDetails.length - 1}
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
              <span>Key length <MathTex tex="n" /> (bits)</span>
              <span className="font-mono font-semibold text-sky-800">
                {keyBitsN} bits → 2^{keyBitsN} = {selectedStates} possible keys
              </span>
            </label>
            <input
              type="range"
              min={1}
              max={8}
              value={keyBitsN}
              onChange={(e) => setKeyBitsN(Number(e.target.value))}
              className="w-full accent-sky-700 cursor-pointer"
            />
          </div>

          <div className="rounded-xl border border-slate-200 bg-slate-50/60 p-4 overflow-x-auto">
            <svg viewBox="0 0 560 200" className="w-full min-w-[340px] h-auto" role="img" aria-label="Bar chart of 2 to the n possible bitstrings for n from 1 to 8">
              <line x1="48" y1="162" x2="536" y2="162" stroke="#cbd5e1" strokeWidth="1.5" />
              <line x1="48" y1="20" x2="48" y2="162" stroke="#cbd5e1" strokeWidth="1.5" />
              {[0, 64, 128, 192, 256].map((tick) => {
                const y = 162 - (tick / maxStates) * 134;
                return (
                  <g key={tick}>
                    <line x1="44" y1={y} x2="536" y2={y} stroke="#e2e8f0" strokeDasharray="3 3" />
                    <text x="40" y={y + 4} textAnchor="end" className="fill-slate-500 text-xs font-mono">
                      {tick}
                    </text>
                  </g>
                );
              })}
              {graphData.map((d, i) => {
                const x = 68 + i * 58;
                const barH = Math.max(2, (d.states / maxStates) * 134);
                const y = 162 - barH;
                const active = d.n === keyBitsN;
                return (
                  <g key={d.n}>
                    <rect
                      x={x}
                      y={y}
                      width="36"
                      height={barH}
                      rx="4"
                      fill={active ? '#0369a1' : '#94a3b8'}
                    />
                    <text
                      x={x + 18}
                      y={Math.max(14, y - 6)}
                      textAnchor="middle"
                      className={`text-xs font-mono ${active ? 'fill-sky-900 font-bold' : 'fill-slate-600'}`}
                    >
                      {d.states}
                    </text>
                    <text
                      x={x + 18}
                      y="182"
                      textAnchor="middle"
                      className="fill-slate-600 text-xs font-mono"
                    >
                      n={d.n}
                    </text>
                  </g>
                );
              })}
            </svg>
          </div>

          <p className="text-xs text-slate-600">
            <strong>Notice:</strong> Every single bit added doubles the bar height — that is why even a 128-bit secret key has <MathTex tex="2^{128}" /> possibilities, far too many to guess.
          </p>
        </div>
      }
      codeLab={
        <LessonCodeLab
          title="Binary to decimal converter"
          description="Both C++ and JavaScript scan left to right, doubling the running total before adding the next bit."
          cppCode={CPP_CODE}
          jsCode={JS_CODE}
          controls={
            <label className="block space-y-1">
              <span className="text-xs font-medium text-slate-700">Binary input (0s and 1s)</span>
              <input
                type="text"
                value={rawInput}
                onChange={(e) => setRawInput(e.target.value)}
                placeholder="e.g. 101"
                className="w-full sm:w-72 px-3 py-2 rounded-lg border border-slate-300 bg-white font-mono text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-sky-500"
              />
            </label>
          }
          outputs={[
            {
              label: 'Valid bits',
              value: parsedInput.length > 0 ? parsedInput.join('') : 'Enter 0s & 1s',
              tone: parsedInput.length > 0 ? 'default' : 'warn',
            },
            {
              label: 'Decimal value',
              value: parsedInput.length > 0 ? String(codeDecimal) : '—',
              tone: 'good',
            },
            {
              label: 'Bit length n',
              value: String(parsedInput.length),
            },
            {
              label: 'Max n-bit value',
              value: parsedInput.length > 0 ? String(maxForLen) : '—',
            },
          ]}
          verificationNote="Try 101 (Winnow error position 5) and 1011 (11) — JavaScript executes live above and matches the C++ loop step for step."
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
