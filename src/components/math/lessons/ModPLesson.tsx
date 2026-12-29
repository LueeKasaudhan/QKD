import { useMemo, useState } from 'react';
import { ArrowLeft, ArrowRight, RotateCcw } from 'lucide-react';
import { isPrimeSmall, modPow, modWrap } from '../../../math/core';
import { LessonCodeLab } from '../LessonCodeLab';
import { LessonQuiz, QuizQuestion } from '../LessonQuiz';
import { MathLessonShell, SymbolTableRow } from '../MathLessonShell';
import { MathTex } from '../MathTex';
import { LessonComponentProps } from './XorParityLesson';

const SYMBOL_ROWS: SymbolTableRow[] = [
  {
    symbolTex: 'p',
    sayIt: 'prime p',
    meaning: 'A prime modulus (only divisible by 1 and itself) defining a clock of size p.',
    example: 'p = 7',
  },
  {
    symbolTex: '\\mathbb{Z}_p',
    sayIt: 'Z sub p',
    meaning: 'The finite set of remainders {0, 1, ..., p − 1}.',
    example: 'Z₇ = {0,1,2,3,4,5,6}',
  },
  {
    symbolTex: 'a^e \\bmod p',
    sayIt: 'a to the e mod p',
    meaning: 'Multiply a by itself e times, wrapping around p at every step.',
    example: '3⁴ mod 7 = 4',
  },
  {
    symbolTex: 'a^{-1} \\bmod p',
    sayIt: 'inverse of a mod p',
    meaning: 'The unique number b such that a · b ≡ 1 (mod p). Exists for all a ≠ 0 when p is prime.',
    example: '3 · 5 ≡ 1 (mod 7)',
  },
];

const WORKED_STEPS = [
  {
    label: 'Compute 3² mod 7',
    expr: '3^2 = 9 = 1 \\cdot 7 + 2 \\implies 3^2 \\equiv 2 \\pmod{7}',
    note: 'Instead of computing 3⁴ = 81 right away, wrap early!',
  },
  {
    label: 'Square that result to get 3⁴',
    expr: '3^4 = (3^2)^2 \\equiv 2^2 = 4 \\pmod{7}',
    note: 'Much smaller numbers — never overflows even for huge exponents.',
  },
  {
    label: 'Double-check directly',
    expr: '81 = 11 \\cdot 7 + 4 \\implies 81 \\bmod 7 = 4',
    note: 'Both paths agree: 3⁴ mod 7 = 4.',
  },
];

const QUIZ_QUESTIONS: QuizQuestion[] = [
  {
    id: 'modp-1',
    prompt: 'What is (5 + 6) mod 7?',
    options: [
      { label: '11', explanation: '11 is larger than 6. Subtract one full clock lap of 7.' },
      { label: '4', isCorrect: true, explanation: 'Correct! 5 + 6 = 11 = 1·7 + 4, so 11 mod 7 = 4.' },
      { label: '3', explanation: '3 would come from 10 mod 7, not 11 mod 7.' },
    ],
  },
  {
    id: 'modp-2',
    prompt: 'Which number is the multiplicative inverse of 3 mod 7 (so 3 · b ≡ 1 mod 7)?',
    options: [
      { label: '2', explanation: '3 · 2 = 6 ≡ 6 (mod 7), not 1.' },
      { label: '5', isCorrect: true, explanation: 'Correct! 3 · 5 = 15 = 2·7 + 1 ≡ 1 (mod 7).' },
      { label: '4', explanation: '3 · 4 = 12 ≡ 5 (mod 7), not 1.' },
    ],
  },
  {
    id: 'modp-3',
    prompt: 'Do the 6 QKD simulations on this site require prime moduli like p = 7 or p = 2048?',
    options: [
      {
        label: 'No — all 6 simulations use mod 2',
        isCorrect: true,
        explanation: 'Correct! Mod p is optional background for classical crypto like Diffie-Hellman and RSA.',
      },
      {
        label: 'Yes — BB84 uses RSA mod p',
        explanation: 'BB84 uses quantum polarization states and mod 2 error correction/hashing.',
      },
      {
        label: 'Yes — Winnow uses mod 7',
        explanation: 'Winnow uses 7-bit blocks, but all arithmetic inside them is mod 2.',
      },
    ],
  },
];

const CPP_CODE = `int modPow(long long base, long long exp, int p) {
    long long res = 1 % p;
    base = ((base % p) + p) % p;
    while (exp > 0) {
        if (exp & 1) res = (res * base) % p;
        base = (base * base) % p;
        exp >>= 1;
    }
    return static_cast<int>(res);
}`;

const JS_CODE = `function modPow(base, exp, p) {
  let res = 1 % p;
  let b = ((base % p) + p) % p;
  let e = exp;
  while (e > 0) {
    if (e & 1) res = (res * b) % p;
    b = (b * b) % p;
    e >>= 1;
  }
  return res;
}`;

export function ModPLesson(props: LessonComponentProps) {
  // Section 2: Clock mod p
  const [primeP, setPrimeP] = useState(7);
  const [clockVal, setClockVal] = useState(10);
  const wrapped = modWrap(clockVal, primeP);

  // Section 4: Worked example
  const [workStep, setWorkStep] = useState(0);

  // Section 5: Graph lab — powers of generator a^e mod p
  const [baseA, setBaseA] = useState(3);
  const powers = useMemo(() => {
    return Array.from({ length: primeP - 1 }, (_, i) => {
      const e = i + 1;
      return { e, val: modPow(baseA, e, primeP) };
    });
  }, [baseA, primeP]);

  // Section 6: Code lab
  const [cBase, setCBase] = useState(3);
  const [cExp, setCExp] = useState(4);
  const [cMod, setCMod] = useState(7);
  const cResult = modPow(cBase, cExp, cMod);

  const primeChoices = [5, 7, 11, 13];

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
          <strong>Optional extra:</strong> All six simulations in this app use <strong>mod 2</strong> only. This short lesson generalizes the 2-state clock to any prime <MathTex tex="p" /> — useful background if you later study classical Diffie–Hellman or RSA.
        </p>
      }
      pictureFirst={
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
            <span className="text-slate-600">Pick a prime clock size <MathTex tex="p" />:</span>
            <div className="flex gap-1.5">
              {primeChoices.map((p) => (
                <button
                  key={p}
                  type="button"
                  onClick={() => setPrimeP(p)}
                  className={`px-3 py-1.5 rounded-lg border font-mono font-semibold cursor-pointer ${
                    primeP === p
                      ? 'bg-sky-700 border-sky-700 text-white'
                      : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'
                  }`}
                >
                  p={p}
                </button>
              ))}
            </div>
          </div>

          <div className="flex flex-col sm:flex-row items-center justify-center gap-6 py-2">
            <svg viewBox="0 0 210 210" className="w-48 h-48 shrink-0" role="img" aria-label={`Modular clock with ${primeP} positions`}>
              <circle cx="105" cy="105" r="76" fill="#f8fafc" stroke="#cbd5e1" strokeWidth="2.5" />
              {Array.from({ length: primeP }, (_, i) => {
                const angle = (i / primeP) * Math.PI * 2 - Math.PI / 2;
                const x = 105 + Math.cos(angle) * 76;
                const y = 105 + Math.sin(angle) * 76;
                const active = i === wrapped;
                return (
                  <g key={i}>
                    {active && (
                      <line x1="105" y1="105" x2={x} y2={y} stroke="#0369a1" strokeWidth="3.5" strokeLinecap="round" />
                    )}
                    <circle
                      cx={x}
                      cy={y}
                      r={active ? '15' : '12'}
                      fill={active ? '#0369a1' : '#ffffff'}
                      stroke={active ? '#0369a1' : '#94a3b8'}
                      strokeWidth="1.5"
                    />
                    <text
                      x={x}
                      y={y + 4}
                      textAnchor="middle"
                      className={`text-xs font-mono font-bold ${active ? 'fill-white' : 'fill-slate-700'}`}
                    >
                      {i}
                    </text>
                  </g>
                );
              })}
              <circle cx="105" cy="105" r="5" fill="#0f172a" />
            </svg>

            <div className="space-y-3 text-center sm:text-left">
              <div className="font-mono text-sm text-slate-900">
                {clockVal} mod {primeP} = <strong className="text-sky-800">{wrapped}</strong>
              </div>
              <div className="flex flex-wrap justify-center sm:justify-start gap-2">
                <button
                  type="button"
                  onClick={() => setClockVal((v) => v - 1)}
                  className="px-3 py-1.5 text-xs font-semibold rounded-lg border border-slate-300 bg-white text-slate-800 hover:bg-slate-50 cursor-pointer"
                >
                  −1
                </button>
                <button
                  type="button"
                  onClick={() => setClockVal((v) => v + 1)}
                  className="px-3 py-1.5 text-xs font-semibold rounded-lg bg-slate-900 text-white hover:bg-slate-800 cursor-pointer"
                >
                  +1
                </button>
                <button
                  type="button"
                  onClick={() => setClockVal((v) => v + 3)}
                  className="px-3 py-1.5 text-xs font-semibold rounded-lg border border-sky-200 bg-sky-50 text-sky-800 hover:bg-sky-100 cursor-pointer"
                >
                  +3
                </button>
              </div>
            </div>
          </div>
        </div>
      }
      displayFormulasTex={[
        'a \\equiv r \\pmod{p} \\iff p \\mid (a - r)',
        'a^{p-1} \\equiv 1 \\pmod{p} \\quad (\\text{Fermat’s little theorem, } p \\text{ prime, } p \\nmid a)',
      ]}
      formulaNote="Assumption: p must be prime for every nonzero element in Z_p to have an inverse."
      symbolRows={SYMBOL_ROWS}
      workedExample={
        <div className="space-y-4">
          <p className="text-xs text-slate-600">
            Compute <MathTex tex="3^4 \bmod 7" /> using repeated squaring — the exact trick classical cryptography uses.
          </p>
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
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <label className="space-y-1.5">
              <div className="flex justify-between text-xs font-medium text-slate-700">
                <span>Base <MathTex tex="a" /></span>
                <span className="font-mono font-semibold text-sky-800">{baseA}</span>
              </div>
              <input
                type="range"
                min={2}
                max={primeP - 1}
                value={Math.min(baseA, primeP - 1)}
                onChange={(e) => setBaseA(Number(e.target.value))}
                className="w-full accent-sky-700 cursor-pointer"
              />
            </label>
            <div className="text-xs text-slate-600 flex items-end pb-1">
              Plotting <MathTex tex={`${Math.min(baseA, primeP - 1)}^e \\bmod ${primeP}`} /> for <MathTex tex={`e = 1\\ldots ${primeP - 1}`} />.
            </div>
          </div>

          <div className="rounded-xl border border-slate-200 bg-slate-50/60 p-4 overflow-x-auto">
            <svg viewBox="0 0 560 190" className="w-full min-w-[340px] h-auto" role="img" aria-label="Scatter plot of powers modulo prime p">
              <line x1="44" y1="154" x2="532" y2="154" stroke="#cbd5e1" strokeWidth="1.5" />
              <line x1="44" y1="20" x2="44" y2="154" stroke="#cbd5e1" strokeWidth="1.5" />
              {powers.map((pt, i) => {
                const x = 68 + (i / Math.max(1, powers.length - 1)) * 440;
                const y = 154 - (pt.val / primeP) * 124;
                return (
                  <g key={pt.e}>
                    <line x1={x} y1="154" x2={x} y2={y} stroke="#bae6fd" strokeWidth="2" />
                    <circle cx={x} cy={y} r="6" fill={pt.val === 1 ? '#047857' : '#0369a1'} />
                    <text x={x} y={y - 10} textAnchor="middle" className="fill-slate-800 text-xs font-mono">
                      {pt.val}
                    </text>
                    <text x={x} y="174" textAnchor="middle" className="fill-slate-500 text-xs font-mono">
                      e={pt.e}
                    </text>
                  </g>
                );
              })}
            </svg>
          </div>

          <p className="text-xs text-slate-600">
            <strong>Notice:</strong> The heights jump around unpredictably — yet the very last dot (<MathTex tex={`e=${primeP - 1}`} />) always lands on <strong>1</strong> by Fermat’s little theorem!
          </p>
        </div>
      }
      codeLab={
        <LessonCodeLab
          title="Fast modular exponentiation"
          description="Binary exponentiation wraps modulo p on every multiplication so numbers never explode."
          cppCode={CPP_CODE}
          jsCode={JS_CODE}
          controls={
            <div className="flex flex-wrap gap-4">
              <label className="space-y-1">
                <span className="text-xs font-medium text-slate-700 block">Base a</span>
                <input
                  type="number"
                  value={cBase}
                  onChange={(e) => setCBase(Number(e.target.value) || 0)}
                  className="w-24 px-3 py-2 rounded-lg border border-slate-300 bg-white font-mono text-sm"
                />
              </label>
              <label className="space-y-1">
                <span className="text-xs font-medium text-slate-700 block">Exponent e</span>
                <input
                  type="number"
                  min={0}
                  max={1000}
                  value={cExp}
                  onChange={(e) => setCExp(Math.max(0, Number(e.target.value) || 0))}
                  className="w-24 px-3 py-2 rounded-lg border border-slate-300 bg-white font-mono text-sm"
                />
              </label>
              <label className="space-y-1">
                <span className="text-xs font-medium text-slate-700 block">Modulus p</span>
                <input
                  type="number"
                  min={2}
                  max={999}
                  value={cMod}
                  onChange={(e) => setCMod(Math.max(2, Number(e.target.value) || 2))}
                  className="w-24 px-3 py-2 rounded-lg border border-slate-300 bg-white font-mono text-sm"
                />
              </label>
            </div>
          }
          outputs={[
            { label: 'a^e mod p', value: String(cResult), tone: 'good' },
            { label: 'Is p prime?', value: isPrimeSmall(cMod) ? 'Yes (prime)' : 'No (composite)', tone: isPrimeSmall(cMod) ? 'good' : 'warn' },
            { label: 'Clock size', value: `0 .. ${cMod - 1}` },
            { label: 'Note', value: cMod === 2 ? 'Same as mod 2!' : 'Optional extra' },
          ]}
          verificationNote="Try a = 3, e = 6, p = 7 → returns 1 (Fermat’s theorem). Try p = 2 to see it collapse back to bit arithmetic."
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
