import { useMemo, useState } from 'react';
import { ArrowLeft, ArrowRight, RotateCcw } from 'lucide-react';
import { HAMMING_H } from '../../../algorithms/winnow';
import { matVecMulMod2, parseBits } from '../../../math/core';
import { LessonCodeLab } from '../LessonCodeLab';
import { LessonQuiz, QuizQuestion } from '../LessonQuiz';
import { MathLessonShell, SymbolTableRow } from '../MathLessonShell';
import { MathTex } from '../MathTex';
import { LessonComponentProps } from './XorParityLesson';

const SYMBOL_ROWS: SymbolTableRow[] = [
  { symbolTex: 'M \\in \\mathbb{F}_2^{m\\times n}', sayIt: 'binary matrix M', meaning: 'An m×n matrix holding only 0s and 1s.', example: 'Hamming H, Toeplitz T' },
  { symbolTex: 'Mx \\bmod 2', sayIt: 'M times x mod 2', meaning: 'Replace multiply with AND, and replace sum with XOR.', example: 'row · x mod 2' },
  { symbolTex: 'r_i \\cdot x', sayIt: 'row i dot x', meaning: 'Parity of only the bit positions where row i has a 1.', example: 'selects subset' },
];

const WORKED_ROW = [1, 0, 1, 1];
const WORKED_VEC = [1, 1, 0, 1];

const WORKED_STEPS = [
  { label: 'Multiply each pair (AND)', expr: '(1\\cdot 1,\\; 0\\cdot 1,\\; 1\\cdot 0,\\; 1\\cdot 1) = (1, 0, 0, 1)', note: 'Only positions where BOTH row and vector are 1 survive.' },
  { label: 'XOR all products together (mod 2 sum)', expr: '1 \\oplus 0 \\oplus 0 \\oplus 1 = 0', note: 'Two 1s → even count → 0 mod 2!' },
];

const QUIZ_QUESTIONS: QuizQuestion[] = [
  {
    id: 'm2-1',
    prompt: 'In matrix multiplication mod 2, what replaces normal × and +?',
    options: [
      { label: 'AND replaces ×, and XOR replaces +', isCorrect: true, explanation: 'Correct! That keeps every output bit cleanly inside {0, 1}.' },
      { label: 'OR replaces ×, and subtraction replaces +', explanation: 'OR would give 1 whenever either bit is 1, breaking linearity mod 2.' },
    ],
  },
  {
    id: 'm2-2',
    prompt: 'Compute [1, 1, 0, 1] · [1, 0, 1, 1]ᵀ mod 2.',
    options: [
      { label: '0', isCorrect: true, explanation: 'Correct! 1·1 + 1·0 + 0·1 + 1·1 = 1 + 0 + 0 + 1 = 2 ≡ 0 (mod 2).' },
      { label: '1', explanation: 'Two pairs are (1,1), giving 2 mod 2 = 0.' },
      { label: '2', explanation: 'Remember mod 2 wraps 2 down to 0.' },
    ],
  },
  {
    id: 'm2-3',
    prompt: 'Which two QKD simulations use matrix-vector multiplication mod 2 directly?',
    options: [
      { label: 'Winnow (Hamming H) and Privacy Amplification (Toeplitz T)', isCorrect: true, explanation: 'Correct! Both compress n bits into k parity/hash bits using binary matrices.' },
      { label: 'Only Quantum Circuits', explanation: 'Quantum Circuits uses complex numbers, not mod 2.' },
    ],
  },
];

const CPP_CODE = `std::vector<int> matVecMod2(const std::vector<std::vector<int>>& M,
                            const std::vector<int>& x) {
    std::vector<int> out(M.size(), 0);
    for (size_t r = 0; r < M.size(); ++r)
        for (size_t c = 0; c < x.size(); ++c)
            out[r] ^= (M[r][c] & x[c]);
    return out;
}`;

const JS_CODE = `function matVecMod2(M, x) {
  return M.map((row) => {
    let acc = 0;
    for (let c = 0; c < x.length; c++) {
      acc ^= (row[c] & 1) & (x[c] & 1);
    }
    return acc;
  });
}`;

export function MatricesMod2Lesson(props: LessonComponentProps) {
  const [vecBits, setVecBits] = useState([1, 0, 1, 0, 1, 1, 0]);
  const out = useMemo(() => matVecMulMod2(HAMMING_H, vecBits), [vecBits]);
  const [workStep, setWorkStep] = useState(0);
  const [rawX, setRawX] = useState('1010110');
  const parsedX = useMemo(() => parseBits(rawX).slice(0, 7), [rawX]);
  const labOut = useMemo(() => (parsedX.length === 7 ? matVecMulMod2(HAMMING_H, parsedX) : null), [parsedX]);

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
          <strong>Winnow</strong> computes <MathTex tex="Hx \bmod 2" /> to find errors in 7-bit blocks. <strong>Privacy Amplification</strong> computes <MathTex tex="Tx \bmod 2" /> with a Toeplitz matrix to hash an n-bit key into a secret k-bit key.
        </p>
      }
      pictureFirst={
        <div className="space-y-4">
          <p className="text-xs text-slate-600">Toggle any bit of the 7-bit input vector <MathTex tex="x" /> below to watch the 3×7 matrix <MathTex tex="H" /> update its 3-bit output live mod 2:</p>
          <div className="grid grid-cols-7 gap-1.5">
            {vecBits.map((b, i) => (
              <button key={i} type="button" onClick={() => setVecBits((prev) => prev.map((v, idx) => (idx === i ? v ^ 1 : v)))} className={`rounded-xl border py-2.5 text-center font-mono cursor-pointer ${b === 1 ? 'bg-indigo-700 border-indigo-700 text-white font-bold' : 'bg-white border-slate-200 text-slate-700'}`}>
                <div className={`text-xs ${b === 1 ? 'text-indigo-200' : 'text-slate-400'}`}>x{i + 1}</div>
                <div className="text-lg">{b}</div>
              </button>
            ))}
          </div>
          <div className="rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-xs font-mono flex flex-wrap justify-between gap-2">
            <span>H · x mod 2 = <strong>[{out.join(', ')}]ᵀ</strong></span>
            <span className="text-indigo-800 font-semibold">3 syndrome bits computed simultaneously</span>
          </div>
        </div>
      }
      displayFormulasTex={[
        '(Mx)_i = \\bigoplus_{j=1}^{n} (M_{ij} \\land x_j) = \\left(\\sum_{j=1}^n M_{ij} x_j\\right) \\bmod 2',
      ]}
      symbolRows={SYMBOL_ROWS}
      workedExample={
        <div className="space-y-4">
          <div className="text-xs font-mono text-slate-600">Row = [{WORKED_ROW.join(', ')}] &nbsp;·&nbsp; Vector = [{WORKED_VEC.join(', ')}]</div>
          <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 space-y-2.5">
            <div className="text-xs font-semibold text-indigo-800">Step {workStep + 1} of {WORKED_STEPS.length}: {WORKED_STEPS[workStep].label}</div>
            <MathTex tex={WORKED_STEPS[workStep].expr} display className="text-slate-900" />
            <p className="text-xs text-slate-600">{WORKED_STEPS[workStep].note}</p>
          </div>
          <div className="flex flex-wrap gap-2">
            <button type="button" onClick={() => setWorkStep((s) => Math.max(0, s - 1))} disabled={workStep === 0} className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium rounded-lg border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 disabled:opacity-40 cursor-pointer disabled:cursor-not-allowed"><ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />Back</button>
            <button type="button" onClick={() => setWorkStep((s) => Math.min(WORKED_STEPS.length - 1, s + 1))} disabled={workStep === WORKED_STEPS.length - 1} className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold rounded-lg bg-slate-900 text-white hover:bg-slate-800 disabled:opacity-40 cursor-pointer disabled:cursor-not-allowed">Next<ArrowRight className="w-3.5 h-3.5" aria-hidden="true" /></button>
            <button type="button" onClick={() => setWorkStep(0)} className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium rounded-lg border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 cursor-pointer"><RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />Reset</button>
          </div>
        </div>
      }
      graphLab={
        <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-4 space-y-2 text-xs font-mono">
          {HAMMING_H.map((row, r) => (
            <div key={r} className="flex flex-wrap items-center gap-2">
              <span className="w-8 font-bold text-indigo-800">r{r + 1}:</span>
              {row.map((cell, c) => (
                <span key={c} className={`w-6 h-6 rounded inline-flex items-center justify-center ${cell && vecBits[c] ? 'bg-indigo-700 text-white font-bold' : cell ? 'bg-indigo-100 text-indigo-900' : 'bg-white text-slate-300 border border-slate-200'}`}>{cell}</span>
              ))}
              <span className="ml-2">→ <strong>{out[r]}</strong></span>
            </div>
          ))}
          <p className="text-slate-600 font-sans pt-1"><strong>Notice:</strong> Dark tiles mark where <em>both</em> the matrix entry and input bit equal 1 — count dark tiles mod 2 for each row output!</p>
        </div>
      }
      codeLab={
        <LessonCodeLab
          title="Binary matrix-vector multiply (mod 2)"
          description="Runs the exact Hamming(7,4) matrix H against your 7-bit string."
          cppCode={CPP_CODE}
          jsCode={JS_CODE}
          controls={
            <label className="space-y-1 block">
              <span className="text-xs font-medium text-slate-700 block">7-bit input x</span>
              <input type="text" maxLength={7} value={rawX} onChange={(e) => setRawX(e.target.value)} className="w-48 px-3 py-2 rounded-lg border border-slate-300 bg-white font-mono text-sm" />
            </label>
          }
          outputs={[
            { label: 'Input x', value: parsedX.length === 7 ? parsedX.join('') : 'Need 7 bits' },
            { label: 'H·x mod 2', value: labOut ? labOut.join('') : '—', tone: 'good' },
            { label: 'Decimal', value: labOut ? String(labOut[0] * 4 + labOut[1] * 2 + labOut[2]) : '—' },
            { label: 'Active 1s', value: String(parsedX.filter((b) => b === 1).length) },
          ]}
          verificationNote="Matches Winnow’s HAMMING_H multiply bit-for-bit."
        />
      }
      quiz={<LessonQuiz questions={QUIZ_QUESTIONS} bestScore={props.bestQuizScore} onComplete={(score) => props.onQuizComplete(props.conceptId, score)} />}
    />
  );
}
