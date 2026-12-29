import { useState } from 'react';
import { ArrowLeft, ArrowRight, RotateCcw } from 'lucide-react';
import { buildToeplitzMatrix, matVecMulMod2, parseBits } from '../../../math/core';
import { LessonCodeLab } from '../LessonCodeLab';
import { LessonQuiz, QuizQuestion } from '../LessonQuiz';
import { MathLessonShell, SymbolTableRow } from '../MathLessonShell';
import { MathTex } from '../MathTex';
import { LessonComponentProps } from './XorParityLesson';

const SYMBOL_ROWS: SymbolTableRow[] = [
  {
    symbolTex: 'T \\in \\mathbb{F}_2^{k \\times n}',
    sayIt: 'k by n binary Toeplitz matrix',
    meaning: 'Matrix of 0s and 1s where every top-left to bottom-right diagonal repeats one constant bit.',
    example: 'T[r][c] = T[r+1][c+1]',
  },
  {
    symbolTex: 'U \\in \\{0,1\\}^{k+n-1}',
    sayIt: 'seed vector U',
    meaning: 'Random public bits that fill the first column and first row — enough to build ALL of T.',
    example: '3 + 4 − 1 = 6 seed bits',
  },
  {
    symbolTex: 'K = T x \\bmod 2',
    sayIt: 'T times x mod 2',
    meaning: 'Dot product of each row of T with the reconciled key x, keeping remainder mod 2 (XOR).',
    example: 'k-bit final secret key',
  },
];

const WORKED_STEPS = [
  {
    label: 'Count how many seed bits you need',
    expr: 'k = 3, \\; n = 4 \\implies |U| = k + n - 1 = 3 + 4 - 1 = 6',
    note: 'A completely random 3×4 matrix would need 12 bits. Toeplitz cuts that in half!',
  },
  {
    label: 'Place U along the diagonals',
    expr: 'T[r][c] = U[(k - 1 - r) + c]',
    note: 'Moving right (+1 col) and down (+1 row) leaves (c − r) unchanged — so every diagonal stays constant.',
  },
  {
    label: 'Multiply each row by x (mod 2)',
    expr: 'K_r = \\bigoplus_{c=0}^{n-1} \\bigl(T[r][c] \\cdot x_c\\bigr)',
    note: 'Just XOR the bits of x wherever row r has a 1!',
  },
  {
    label: 'Why is this 2-universal?',
    expr: 'x_1 \\ne x_2 \\implies T(x_1 \\oplus x_2) \\text{ is uniform over } \\{0,1\\}^k',
    note: 'Because the difference d = x₁ ⊕ x₂ has at least one 1, every row introduces a fresh random diagonal bit — giving collision probability exactly 1/2ᵏ!',
  },
];

const QUIZ_QUESTIONS: QuizQuestion[] = [
  {
    id: 'toep-1',
    prompt: 'How many random seed bits define a k × n binary Toeplitz matrix?',
    options: [
      {
        label: 'k + n − 1 bits',
        isCorrect: true,
        explanation: 'Correct! Just the first column (k bits) plus the remaining first row (n − 1 bits).',
      },
      {
        label: 'k × n bits',
        explanation: 'k × n is for an arbitrary matrix; constant diagonals let Toeplitz reuse bits.',
      },
      {
        label: '2ᵏ bits',
        explanation: 'That grows exponentially! Toeplitz seeds grow only linearly in k + n.',
      },
    ],
  },
  {
    id: 'toep-2',
    prompt: 'What pattern makes a matrix “Toeplitz”?',
    options: [
      {
        label: 'Every diagonal going down-right holds the exact same value',
        isCorrect: true,
        explanation: 'Right! T[r][c] depends only on c − r.',
      },
      {
        label: 'Every row is identical',
        explanation: 'Identical rows would force every output bit to be identical — terrible for hashing!',
      },
      {
        label: 'Only the main diagonal has 1s',
        explanation: 'That is the identity matrix, which does not compress n bits to k bits.',
      },
    ],
  },
  {
    id: 'toep-3',
    prompt: 'For n = 1000 input bits and k = 400 output bits, how many seed bits does Toeplitz save compared to a full random matrix?',
    options: [
      {
        label: '1,399 bits instead of 400,000 bits',
        isCorrect: true,
        explanation: 'Huge win! 400 + 1000 − 1 = 1,399 vs. 400 × 1000 = 400,000.',
      },
      {
        label: '400 bits instead of 1,000 bits',
        explanation: 'The formula is k + n − 1 = 1,399, not k.',
      },
    ],
  },
];

const CPP_CODE = `std::vector<int> toeplitzHash(const std::vector<int>& seed,
                              const std::vector<int>& x,
                              int k, int n) {
    std::vector<int> out(k, 0);
    for (int r = 0; r < k; ++r) {
        int acc = 0;
        for (int c = 0; c < n; ++c) {
            int entry = seed[(k - 1 - r) + c] & 1;
            acc ^= (entry & x[c]);
        }
        out[r] = acc;
    }
    return out;
}`;

const JS_CODE = `function toeplitzHash(seed, x, k, n) {
  const out = new Array(k).fill(0);
  for (let r = 0; r < k; r++) {
    let acc = 0;
    for (let c = 0; c < n; c++) {
      const entry = seed[(k - 1 - r) + c] & 1;
      acc ^= (entry & x[c]);
    }
    out[r] = acc;
  }
  return out;
}`;

const DIAGONAL_COLORS = [
  'bg-emerald-100 text-emerald-900 border-emerald-200',
  'bg-sky-100 text-sky-900 border-sky-200',
  'bg-amber-100 text-amber-900 border-amber-200',
  'bg-violet-100 text-violet-900 border-violet-200',
  'bg-rose-100 text-rose-900 border-rose-200',
  'bg-teal-100 text-teal-900 border-teal-200',
  'bg-indigo-100 text-indigo-900 border-indigo-200',
  'bg-orange-100 text-orange-900 border-orange-200',
];

export function ToeplitzMatricesLesson(props: LessonComponentProps) {
  const [kRows, setKRows] = useState(3);
  const [nCols, setNCols] = useState(5);
  const [seedRaw, setSeedRaw] = useState('1011001');
  const [xRaw, setXRaw] = useState('10110');
  const [hoverDiag, setHoverDiag] = useState<number | null>(null);
  const [workStep, setWorkStep] = useState(0);

  const seedNeeded = kRows + nCols - 1;
  const parsedSeed = parseBits(seedRaw);
  const seedBits = Array.from({ length: seedNeeded }, (_, i) => parsedSeed[i] ?? 0);
  const parsedX = parseBits(xRaw);
  const xBits = Array.from({ length: nCols }, (_, i) => parsedX[i] ?? 0);

  const matrix = buildToeplitzMatrix(seedBits, kRows, nCols);
  const hashedK = matVecMulMod2(matrix, xBits);

  const toggleSeed = (idx: number) => {
    const next = [...seedBits];
    next[idx] = next[idx] ^ 1;
    setSeedRaw(next.join(''));
  };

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
          <strong>Privacy Amplification</strong> uses a binary <strong>Toeplitz matrix</strong> to turn an <MathTex tex="n" />-bit reconciled key into a shorter <MathTex tex="k" />-bit secret key — using only <MathTex tex="k + n - 1" /> random public bits instead of <MathTex tex="k \cdot n" />.
        </p>
      }
      pictureFirst={
        <div className="space-y-4">
          <div className="space-y-1.5">
            <div className="text-xs font-medium text-slate-700">
              Click any seed bit <MathTex tex="U_i" /> (length {seedNeeded}) to watch its entire diagonal flip:
            </div>
            <div className="flex flex-wrap gap-1.5">
              {seedBits.map((bit, idx) => (
                <button
                  key={idx}
                  type="button"
                  onClick={() => toggleSeed(idx)}
                  onMouseEnter={() => setHoverDiag(idx)}
                  onMouseLeave={() => setHoverDiag(null)}
                  className={`px-2.5 py-1.5 rounded-lg border text-xs font-mono font-semibold cursor-pointer transition-transform ${
                    DIAGONAL_COLORS[idx % DIAGONAL_COLORS.length]
                  } ${hoverDiag === idx ? 'ring-2 ring-slate-900 scale-105' : ''}`}
                >
                  U<sub>{idx}</sub>={bit}
                </button>
              ))}
            </div>
          </div>

          <div className="overflow-x-auto">
            <div className="inline-flex items-center gap-3 p-3 rounded-xl border border-slate-200 bg-slate-50">
              <div className="grid gap-1.5" style={{ gridTemplateColumns: `repeat(${nCols}, minmax(2.2rem, 1fr))` }}>
                {matrix.map((row, r) =>
                  row.map((val, c) => {
                    const diagIdx = kRows - 1 - r + c;
                    return (
                      <div
                        key={`${r}-${c}`}
                        onMouseEnter={() => setHoverDiag(diagIdx)}
                        onMouseLeave={() => setHoverDiag(null)}
                        className={`w-9 h-9 rounded-md border flex items-center justify-center text-sm font-mono font-bold transition-all ${
                          DIAGONAL_COLORS[diagIdx % DIAGONAL_COLORS.length]
                        } ${hoverDiag === diagIdx ? 'ring-2 ring-slate-900 scale-105' : ''}`}
                        title={`T[${r}][${c}] = U[${diagIdx}]`}
                      >
                        {val}
                      </div>
                    );
                  })
                )}
              </div>
              <span className="text-slate-400 font-mono text-lg">·</span>
              <div className="flex flex-col gap-1.5">
                {xBits.slice(0, Math.min(nCols, 6)).map((b, i) => (
                  <div key={i} className="w-8 h-7 rounded bg-white border border-slate-300 flex items-center justify-center text-xs font-mono font-semibold text-slate-800">
                    {b}
                  </div>
                ))}
                {nCols > 6 && <div className="text-xs text-slate-500 text-center">…</div>}
              </div>
              <span className="text-slate-400 font-mono text-lg">=</span>
              <div className="flex flex-col gap-1.5">
                {hashedK.map((b, r) => (
                  <div key={r} className="w-9 h-9 rounded-md bg-slate-900 text-white flex items-center justify-center text-sm font-mono font-bold">
                    {b}
                  </div>
                ))}
              </div>
            </div>
          </div>
          <p className="text-xs text-slate-600">
            Hover a seed bit or cell to highlight its constant diagonal. Result mod 2: <strong className="font-mono text-slate-900">K = {hashedK.join('')}</strong>.
          </p>
        </div>
      }
      displayFormulasTex={[
        'T_{r,c} = U_{(k-1-r)+c}, \\qquad K_r = \\bigoplus_{c=0}^{n-1} \\bigl(T_{r,c} \\cdot x_c\\bigr) \\pmod{2}',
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
                <span>Output rows k</span>
                <span className="font-mono font-semibold text-slate-900">{kRows}</span>
              </div>
              <input
                type="range"
                min={1}
                max={4}
                step={1}
                value={kRows}
                onChange={(e) => setKRows(Number(e.target.value))}
                className="w-full accent-emerald-700 cursor-pointer"
              />
            </label>
            <label className="space-y-1 block">
              <div className="flex justify-between text-xs font-medium text-slate-700">
                <span>Input cols n</span>
                <span className="font-mono font-semibold text-slate-900">{nCols}</span>
              </div>
              <input
                type="range"
                min={2}
                max={6}
                step={1}
                value={nCols}
                onChange={(e) => setNCols(Number(e.target.value))}
                className="w-full accent-emerald-700 cursor-pointer"
              />
            </label>
          </div>
          <p className="text-xs text-slate-600">
            <strong>Notice:</strong> This {kRows}×{nCols} matrix needs only <strong>{seedNeeded}</strong> seed bits instead of <strong>{kRows * nCols}</strong> — saving {kRows * nCols - seedNeeded} random public bits!
          </p>
        </div>
      }
      codeLab={
        <LessonCodeLab
          title="Live Toeplitz hash (mod 2)"
          description="Edit the seed U or reconciled key x and compare the computed key K."
          cppCode={CPP_CODE}
          jsCode={JS_CODE}
          controls={
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
              <label className="space-y-1">
                <span className="text-slate-700 font-medium">Seed bits U (uses {seedNeeded})</span>
                <input
                  type="text"
                  value={seedRaw}
                  onChange={(e) => setSeedRaw(e.target.value)}
                  className="w-full px-2.5 py-1.5 rounded-lg border border-slate-200 bg-white font-mono text-slate-900"
                />
              </label>
              <label className="space-y-1">
                <span className="text-slate-700 font-medium">Reconciled key x (uses {nCols})</span>
                <input
                  type="text"
                  value={xRaw}
                  onChange={(e) => setXRaw(e.target.value)}
                  className="w-full px-2.5 py-1.5 rounded-lg border border-slate-200 bg-white font-mono text-slate-900"
                />
              </label>
            </div>
          }
          outputs={[
            { label: 'Matrix shape', value: `${kRows} × ${nCols}` },
            { label: 'Seed bits k+n−1', value: `${seedNeeded} vs ${kRows * nCols}`, tone: 'good' },
            { label: 'Input x', value: xBits.join('') },
            { label: 'Output key K', value: hashedK.join(''), tone: 'good' },
          ]}
          verificationNote="Matches buildToeplitzMatrix and matVecMulMod2 in the Privacy Amplification simulator."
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
