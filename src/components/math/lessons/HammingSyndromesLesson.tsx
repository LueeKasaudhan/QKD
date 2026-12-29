import { useMemo, useState } from 'react';
import { ArrowLeft, ArrowRight, RotateCcw } from 'lucide-react';
import { HAMMING_H } from '../../../algorithms/winnow';
import { compareHamming74, parseBits } from '../../../math/core';
import { LessonCodeLab } from '../LessonCodeLab';
import { LessonQuiz, QuizQuestion } from '../LessonQuiz';
import { MathLessonShell, SymbolTableRow } from '../MathLessonShell';
import { MathTex } from '../MathTex';
import { LessonComponentProps } from './XorParityLesson';

const SYMBOL_ROWS: SymbolTableRow[] = [
  {
    symbolTex: 'H',
    sayIt: 'parity-check matrix H',
    meaning: '3×7 binary matrix whose columns are the 3-bit binary representations of 1 through 7.',
    example: 'col 5 = [1, 0, 1]ᵀ',
  },
  {
    symbolTex: 'S_A, S_B',
    sayIt: 'Alice / Bob syndromes',
    meaning: '3-bit vectors computed as H·x mod 2. Bob receives Alice’s 3 bits publicly.',
    example: 'S_A = [1, 0, 1]',
  },
  {
    symbolTex: 'S_d',
    sayIt: 'syndrome difference',
    meaning: 'S_A ⊕ S_B. Because H is linear mod 2, S_d equals H·e (the syndrome of the error alone)!',
    example: '101₂ → pos 5',
  },
  {
    symbolTex: 'e',
    sayIt: 'error vector e',
    meaning: '7-bit mask with 1s wherever Bob disagrees with Alice.',
    example: 'e = 0000100 (pos 5)',
  },
];

const WORKED_ALICE = [1, 0, 1, 0, 1, 1, 0];
const WORKED_BOB = [1, 0, 1, 0, 0, 1, 0]; // error at 1-based position 5!

const QUIZ_QUESTIONS: QuizQuestion[] = [
  {
    id: 'ham-1',
    prompt: 'In Hamming(7,4), Bob has a single error at 1-indexed position 5. What is the syndrome difference S_d = S_A ⊕ S_B?',
    options: [
      { label: '011', explanation: '011₂ = 3, which is column 3 (position 3).' },
      { label: '101', isCorrect: true, explanation: 'Correct! Column 5 of H is [1, 0, 1]ᵀ = 101₂ = 5.' },
      { label: '110', explanation: '110₂ = 6, which is column 6 (position 6).' },
      { label: '000', explanation: '000 means zero detected syndrome difference.' },
    ],
  },
  {
    id: 'ham-2',
    prompt: 'What happens if a 7-bit Winnow block has TWO errors (say at positions 2 and 5)?',
    options: [
      { label: 'Hamming fixes both errors automatically', explanation: 'Hamming(7,4) only has distance 3 — it can fix 1 error, not 2.' },
      {
        label: 'S_d = 010 ⊕ 101 = 111₂ = 7, so Winnow flips position 7 and creates a 3rd error!',
        isCorrect: true,
        explanation: 'Correct! Two errors produce the XOR of their column indices, causing a miscorrection until the next shuffle pass.',
      },
      { label: 'S_d is always 000 for 2 errors', explanation: 'Two distinct columns never XOR to 000.' },
    ],
  },
  {
    id: 'ham-3',
    prompt: 'Why does Winnow discard 3 bits ({1, 2, 4}) after sending Alice’s 3-bit syndrome?',
    options: [
      {
        label: 'Sending 3 public linear checks leaks 3 bits of information — discarding {1, 2, 4} removes that leak cleanly',
        isCorrect: true,
        explanation: 'Correct! That is privacy maintenance (without keeping the leaked syndrome equations around).',
      },
      { label: 'Because positions 1, 2, and 4 are always 0', explanation: 'They can be 0 or 1; they are dropped for secrecy.' },
      { label: 'To make the block length prime', explanation: '7 − 3 = 4, which is not prime.' },
    ],
  },
];

const CPP_CODE = `// Exact 3x7 matrix H used in Winnow (columns 1..7 in binary)
const int H[3][7] = {
    {0, 0, 0, 1, 1, 1, 1}, // s4
    {0, 1, 1, 0, 0, 1, 1}, // s2
    {1, 0, 1, 0, 1, 0, 1}  // s1
};

int syndromeDiffDecimal(const int A[7], const int B[7]) {
    int diff[3] = {0, 0, 0};
    for (int r = 0; r < 3; ++r)
        for (int c = 0; c < 7; ++c)
            if (H[r][c]) diff[r] ^= (A[c] ^ B[c]);
    return diff[0] * 4 + diff[1] * 2 + diff[2];
}`;

const JS_CODE = `const H = [
  [0, 0, 0, 1, 1, 1, 1], // s4
  [0, 1, 1, 0, 0, 1, 1], // s2
  [1, 0, 1, 0, 1, 0, 1], // s1
];

function syndromeDiffDecimal(A, B) {
  const diff = [0, 0, 0];
  for (let r = 0; r < 3; r++)
    for (let c = 0; c < 7; c++)
      if (H[r][c]) diff[r] ^= (A[c] ^ B[c]);
  return diff[0] * 4 + diff[1] * 2 + diff[2];
}`;

export function HammingSyndromesLesson(props: LessonComponentProps) {
  // Section 2: Interactive 7-bit block where clicking flips Bob's bit
  const [errors, setErrors] = useState<boolean[]>([false, false, false, false, true, false, false]); // pos 5!
  const bobBits = useMemo(
    () => WORKED_ALICE.map((b, i) => (errors[i] ? b ^ 1 : b)),
    [errors]
  );
  const info = useMemo(() => compareHamming74(WORKED_ALICE, bobBits), [bobBits]);

  // Section 4: Worked step scrubber for pos 5
  const [workStep, setWorkStep] = useState(0);
  const workInfo = useMemo(() => compareHamming74(WORKED_ALICE, WORKED_BOB), []);
  const workedSteps = [
    {
      row: 0,
      title: 'Row s₄ (covers positions 4, 5, 6, 7)',
      expr: `s_{4,A} = ${WORKED_ALICE[3]}\\oplus${WORKED_ALICE[4]}\\oplus${WORKED_ALICE[5]}\\oplus${WORKED_ALICE[6]} = ${workInfo.sA[0]}, \\quad s_{4,B} = ${WORKED_BOB[3]}\\oplus${WORKED_BOB[4]}\\oplus${WORKED_BOB[5]}\\oplus${WORKED_BOB[6]} = ${workInfo.sB[0]} \\implies d_4 = ${workInfo.diff[0]}`,
      note: 'Position 5 IS inside {4, 5, 6, 7}, so row s₄ notices the mismatch!',
    },
    {
      row: 1,
      title: 'Row s₂ (covers positions 2, 3, 6, 7)',
      expr: `s_{2,A} = ${WORKED_ALICE[1]}\\oplus${WORKED_ALICE[2]}\\oplus${WORKED_ALICE[5]}\\oplus${WORKED_ALICE[6]} = ${workInfo.sA[1]}, \\quad s_{2,B} = ${WORKED_BOB[1]}\\oplus${WORKED_BOB[2]}\\oplus${WORKED_BOB[5]}\\oplus${WORKED_BOB[6]} = ${workInfo.sB[1]} \\implies d_2 = ${workInfo.diff[1]}`,
      note: 'Position 5 is NOT inside {2, 3, 6, 7}, so row s₂ sees no change.',
    },
    {
      row: 2,
      title: 'Row s₁ (covers positions 1, 3, 5, 7)',
      expr: `s_{1,A} = ${WORKED_ALICE[0]}\\oplus${WORKED_ALICE[2]}\\oplus${WORKED_ALICE[4]}\\oplus${WORKED_ALICE[6]} = ${workInfo.sA[2]}, \\quad s_{1,B} = ${WORKED_BOB[0]}\\oplus${WORKED_BOB[2]}\\oplus${WORKED_BOB[4]}\\oplus${WORKED_BOB[6]} = ${workInfo.sB[2]} \\implies d_1 = ${workInfo.diff[2]}`,
      note: 'Position 5 IS inside {1, 3, 5, 7}, so row s₁ catches it too.',
    },
    {
      row: null,
      title: 'Read the syndrome difference as binary!',
      expr: `S_d = (d_4 d_2 d_1)_2 = (${workInfo.diffStr})_2 = 1\\cdot 4 + 0\\cdot 2 + 1\\cdot 1 = 5`,
      note: 'Flip position #5 — Alice and Bob now match on all 7 bits in ONE round trip!',
    },
  ];

  // Section 5: Graph/Matrix lab — pick 1 or 2 errors to watch H column XOR
  const [singlePos, setSinglePos] = useState(5);
  const [secondPos, setSecondPos] = useState(0); // 0 = off
  const labResult = useMemo(() => {
    const b = WORKED_ALICE.map((bit, i) =>
      i + 1 === singlePos || (secondPos > 0 && i + 1 === secondPos) ? bit ^ 1 : bit
    );
    return compareHamming74(WORKED_ALICE, b);
  }, [singlePos, secondPos]);

  // Section 6: Code lab
  const [rawA, setRawA] = useState('1010110');
  const [rawB, setRawB] = useState('1010010');
  const aArr = useMemo(() => parseBits(rawA).slice(0, 7), [rawA]);
  const bArr = useMemo(() => parseBits(rawB).slice(0, 7), [rawB]);
  const valid7 = aArr.length === 7 && bArr.length === 7;
  const codeInfo = useMemo(() => (valid7 ? compareHamming74(aArr, bArr) : null), [aArr, bArr, valid7]);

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
          <strong>Winnow</strong> replaces Cascade’s multi-step binary search with a single 3×7 matrix multiply <MathTex tex="S = Hx \bmod 2" />.
          Every column of <MathTex tex="H" /> is its own position written in binary — so <MathTex tex="S_d" /> literally spells out the flipped bit index!
        </p>
      }
      pictureFirst={
        <div className="space-y-4">
          <p className="text-xs text-slate-600">
            Click positions #1–#7 to inject errors in Bob’s copy. Try <strong>1 error</strong> (pinpointed exactly!) and then <strong>2 errors</strong> (watch it miscorrect!).
          </p>

          <div className="grid grid-cols-7 gap-1.5 sm:gap-2">
            {WORKED_ALICE.map((a, i) => {
              const isErr = errors[i];
              const isTarget = info.decimal === i + 1;
              return (
                <button
                  key={i}
                  type="button"
                  onClick={() => setErrors((prev) => prev.map((v, idx) => (idx === i ? !v : v)))}
                  className={`rounded-xl border py-2.5 text-center transition-colors cursor-pointer ${
                    isErr
                      ? 'bg-rose-600 border-rose-600 text-white'
                      : isTarget
                        ? 'bg-amber-100 border-amber-400 text-amber-900'
                        : 'bg-white border-slate-200 text-slate-800 hover:bg-slate-50'
                  }`}
                >
                  <div className={`text-xs font-mono ${isErr ? 'text-rose-100' : 'text-slate-400'}`}>
                    #{i + 1}
                  </div>
                  <div className="text-base font-mono font-bold">{bobBits[i]}</div>
                  <div className={`text-xs font-mono ${isErr ? 'text-rose-100' : 'text-slate-500'}`}>
                    {(i + 1).toString(2).padStart(3, '0')}
                  </div>
                </button>
              );
            })}
          </div>

          <div
            className={`rounded-xl border px-4 py-3 flex flex-wrap items-center justify-between gap-2 text-xs ${
              info.errorPositions.length === 0
                ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
                : info.errorPositions.length === 1
                  ? 'bg-sky-50 border-sky-200 text-sky-900'
                  : 'bg-amber-50 border-amber-300 text-amber-900'
            }`}
          >
            <span className="font-mono">
              S_d = {info.sA.join('')} ⊕ {info.sB.join('')} = <strong>{info.diffStr}</strong> (= {info.decimal})
            </span>
            <span className="font-semibold">
              {info.errorPositions.length === 0
                ? 'No errors — match!'
                : info.errorPositions.length === 1
                  ? `Exact fix: flip #${info.decimal}`
                  : `2+ errors! Syndrome points to #${info.decimal} (miscorrection trap)`}
            </span>
          </div>
        </div>
      }
      displayFormulasTex={[
        'H = \\begin{pmatrix} 0 & 0 & 0 & 1 & 1 & 1 & 1 \\\\ 0 & 1 & 1 & 0 & 0 & 1 & 1 \\\\ 1 & 0 & 1 & 0 & 1 & 0 & 1 \\end{pmatrix}',
        'S_d = S_A \\oplus S_B = H(x_A \\oplus x_B) \\bmod 2 = H e \\bmod 2',
      ]}
      formulaNote="Because matrix multiplication mod 2 is linear, the syndrome difference depends ONLY on where Bob disagrees with Alice."
      symbolRows={SYMBOL_ROWS}
      workedExample={
        <div className="space-y-4">
          <div className="overflow-x-auto subtle-scroll rounded-xl border border-slate-200">
            <table className="w-full text-center font-mono text-xs border-collapse">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-slate-600">
                  <th className="py-2 px-2 text-left">Row</th>
                  {[1, 2, 3, 4, 5, 6, 7].map((p) => (
                    <th key={p} className={`py-2 px-2 ${p === 5 ? 'bg-rose-50 text-rose-800' : ''}`}>
                      #{p}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {HAMMING_H.map((row, rIdx) => {
                  const active = workedSteps[workStep].row === rIdx;
                  return (
                    <tr key={rIdx} className={active ? 'bg-sky-50 font-bold text-sky-900' : 'text-slate-600'}>
                      <td className="py-2 px-2 text-left font-semibold border-t border-slate-100">
                        s{rIdx === 0 ? '₄' : rIdx === 1 ? '₂' : '₁'}
                      </td>
                      {row.map((val, cIdx) => (
                        <td
                          key={cIdx}
                          className={`py-2 px-2 border-t border-slate-100 ${
                            cIdx === 4 && active ? 'bg-rose-200 text-rose-950' : cIdx === 4 ? 'bg-rose-50' : ''
                          }`}
                        >
                          {val}
                        </td>
                      ))}
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 space-y-2">
            <div className="text-xs font-semibold text-sky-800">
              Step {workStep + 1} of {workedSteps.length}: {workedSteps[workStep].title}
            </div>
            <MathTex tex={workedSteps[workStep].expr} display className="text-slate-900" />
            <p className="text-xs text-slate-600">{workedSteps[workStep].note}</p>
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
              onClick={() => setWorkStep((s) => Math.min(workedSteps.length - 1, s + 1))}
              disabled={workStep === workedSteps.length - 1}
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
                <span>Error #1 position</span>
                <span className="font-mono font-semibold text-rose-700">#{singlePos}</span>
              </div>
              <input
                type="range"
                min={1}
                max={7}
                value={singlePos}
                onChange={(e) => setSinglePos(Number(e.target.value))}
                className="w-full accent-rose-600 cursor-pointer"
              />
            </label>
            <label className="space-y-1.5">
              <div className="flex justify-between text-xs font-medium text-slate-700">
                <span>Optional Error #2 (0 = off)</span>
                <span className="font-mono font-semibold text-amber-800">
                  {secondPos === 0 ? 'off' : `#${secondPos}`}
                </span>
              </div>
              <input
                type="range"
                min={0}
                max={7}
                value={secondPos}
                onChange={(e) => setSecondPos(Number(e.target.value))}
                className="w-full accent-amber-600 cursor-pointer"
              />
            </label>
          </div>

          <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-4 space-y-2 text-xs font-mono">
            <div>
              col({singlePos}) = {singlePos.toString(2).padStart(3, '0')}
              {secondPos > 0 && secondPos !== singlePos && (
                <> ⊕ col({secondPos}) = {secondPos.toString(2).padStart(3, '0')}</>
              )}
              {' '}→ <strong>S_d = {labResult.diffStr} ({labResult.decimal})</strong>
            </div>
            <div className={labResult.errorPositions.length === 1 ? 'text-emerald-800 font-semibold' : 'text-amber-900 font-semibold'}>
              {labResult.errorPositions.length === 0
                ? 'Both sliders on same bit cancel out → 0 errors!'
                : labResult.errorPositions.length === 1
                  ? `Single error → syndrome ${labResult.diffStr} locates #${labResult.decimal} with 100% accuracy.`
                  : `Two errors → Winnow flips #${labResult.decimal}, leaving 3 errors until the next shuffle pass!`}
            </div>
          </div>

          <p className="text-xs text-slate-600">
            <strong>Notice:</strong> Try Error #1 = 2 and Error #2 = 5: <code className="font-mono">010 ⊕ 101 = 111</code> (position 7) — Hamming miscorrects!
          </p>
        </div>
      }
      codeLab={
        <LessonCodeLab
          title="Hamming(7,4) syndrome difference"
          description="Uses the exact matrix HAMMING_H from src/algorithms/winnow.ts. Enter two 7-bit blocks."
          cppCode={CPP_CODE}
          jsCode={JS_CODE}
          controls={
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <label className="space-y-1">
                <span className="text-xs font-medium text-slate-700 block">Alice (7 bits)</span>
                <input
                  type="text"
                  value={rawA}
                  onChange={(e) => setRawA(e.target.value)}
                  maxLength={7}
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 bg-white font-mono text-sm"
                />
              </label>
              <label className="space-y-1">
                <span className="text-xs font-medium text-slate-700 block">Bob (7 bits)</span>
                <input
                  type="text"
                  value={rawB}
                  onChange={(e) => setRawB(e.target.value)}
                  maxLength={7}
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 bg-white font-mono text-sm"
                />
              </label>
            </div>
          }
          outputs={[
            { label: 'S_A / S_B', value: codeInfo ? `${codeInfo.sA.join('')} / ${codeInfo.sB.join('')}` : 'Need 7 bits' },
            { label: 'S_d (binary)', value: codeInfo ? codeInfo.diffStr : '—', tone: 'good' },
            { label: 'Flip position', value: codeInfo ? (codeInfo.decimal === 0 ? 'None' : `#${codeInfo.decimal}`) : '—' },
            {
              label: 'Actual errors',
              value: codeInfo ? String(codeInfo.errorPositions.length) : '—',
              tone: codeInfo && codeInfo.errorPositions.length >= 2 ? 'warn' : 'default',
            },
          ]}
          verificationNote="Default input flips bit #5 (1010110 vs 1010010) and produces syndrome 101 → position 5."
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
