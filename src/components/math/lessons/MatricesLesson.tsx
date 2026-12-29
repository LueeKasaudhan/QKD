import { useState } from 'react';
import { ArrowLeft, ArrowRight, RotateCcw } from 'lucide-react';
import { LessonCodeLab } from '../LessonCodeLab';
import { LessonQuiz, QuizQuestion } from '../LessonQuiz';
import { MathLessonShell, SymbolTableRow } from '../MathLessonShell';
import { MathTex } from '../MathTex';
import { LessonComponentProps } from './XorParityLesson';

const SYMBOL_ROWS: SymbolTableRow[] = [
  { symbolTex: 'A', sayIt: 'matrix A', meaning: 'A rectangular grid of numbers organized into rows and columns.', example: '2×2 or 3×7' },
  { symbolTex: 'A_{ij}', sayIt: 'entry (i, j)', meaning: 'Number in row i (top to bottom) and column j (left to right).', example: 'A₁₂ = 1' },
  { symbolTex: 'm \\times n', sayIt: 'm by n', meaning: 'm rows tall by n columns wide.', example: 'Hamming H is 3×7' },
  { symbolTex: 'I', sayIt: 'identity matrix', meaning: '1s on the diagonal, 0s elsewhere — leaves every vector unchanged.', example: '[[1,0],[0,1]]' },
];

const WORKED_STEPS = [
  { label: 'Read the shape (rows × columns)', expr: 'A = \\begin{pmatrix} 1 & 0 & 1 \\\\ 0 & 1 & 1 \\end{pmatrix} \\quad (2 \\times 3)', note: 'Always say rows FIRST, columns SECOND.' },
  { label: 'Locate entry A₁₃ (row 1, column 3)', expr: 'A_{13} = 1', note: 'First row is [1, 0, 1]; its 3rd entry is 1.' },
  { label: 'Transpose Aᵀ swaps rows and columns', expr: 'A^T = \\begin{pmatrix} 1 & 0 \\\\ 0 & 1 \\\\ 1 & 1 \\end{pmatrix} \\quad (3 \\times 2)', note: 'Row 1 becomes column 1; row 2 becomes column 2.' },
];

const QUIZ_QUESTIONS: QuizQuestion[] = [
  {
    id: 'mat-1',
    prompt: 'What is the shape (rows × columns) of Winnow’s Hamming(7,4) matrix H?',
    options: [
      { label: '7 × 3', explanation: 'Rows come first: 3 syndrome bits tall by 7 key bits wide.' },
      { label: '3 × 7', isCorrect: true, explanation: 'Correct! 3 rows (s₄, s₂, s₁) by 7 columns (positions 1–7).' },
      { label: '4 × 4', explanation: 'Hamming(7,4) acts on 7-bit blocks and outputs 3 syndrome bits.' },
    ],
  },
  {
    id: 'mat-2',
    prompt: 'In the Pauli-X gate matrix [[0, 1], [1, 0]], what is entry X₂₁ (row 2, col 1)?',
    options: [
      { label: '0', explanation: 'Row 2 is [1, 0]; its first entry is 1, not 0.' },
      { label: '1', isCorrect: true, explanation: 'Correct! Row 2, column 1 is 1.' },
    ],
  },
  {
    id: 'mat-3',
    prompt: 'What does a Toeplitz matrix look like?',
    options: [
      { label: 'Every descending diagonal holds the same constant bit', isCorrect: true, explanation: 'Correct! That lets k×n matrices be described using only k + n − 1 random seed bits.' },
      { label: 'Every row is identical', explanation: 'Identical rows would collapse the hash output into repeating bits.' },
    ],
  },
];

const CPP_CODE = `// Access entry (r, c) of a 2x2 matrix (0-indexed in C++/JS)
int entry(const int M[2][2], int r, int c) {
    return M[r][c];
}`;

const JS_CODE = `function entry(M, r, c) {
  return M[r][c];
}`;

export function MatricesLesson(props: LessonComponentProps) {
  const [selectedCell, setSelectedCell] = useState<[number, number]>([0, 1]);
  const [preset, setPreset] = useState<'I' | 'X' | 'Z'>('X');
  const grid = preset === 'I' ? [[1, 0], [0, 1]] : preset === 'X' ? [[0, 1], [1, 0]] : [[1, 0], [0, -1]];
  const [workStep, setWorkStep] = useState(0);
  const [labR, setLabR] = useState(1);
  const [labC, setLabC] = useState(0);
  const [diagLen, setDiagLen] = useState(4);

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
          Every quantum gate (<strong>X, Z, H, CNOT</strong>) is a matrix. <strong>Winnow</strong> uses a 3×7 matrix <MathTex tex="H" />, and <strong>Privacy Amplification</strong> uses a <MathTex tex="k \times n" /> Toeplitz matrix.
        </p>
      }
      pictureFirst={
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
            <span className="text-slate-600">Pick a 2×2 gate matrix and click any cell to inspect its index:</span>
            <div className="flex gap-1.5">
              {(['I', 'X', 'Z'] as const).map((p) => (
                <button key={p} type="button" onClick={() => setPreset(p)} className={`px-3 py-1 rounded-lg border font-mono font-semibold cursor-pointer ${preset === p ? 'bg-indigo-700 border-indigo-700 text-white' : 'bg-white border-slate-200 text-slate-700'}`}>
                  {p}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3 max-w-xs mx-auto">
            {grid.map((row, r) =>
              row.map((val, c) => {
                const active = selectedCell[0] === r && selectedCell[1] === c;
                return (
                  <button
                    key={`${r}-${c}`}
                    type="button"
                    onClick={() => setSelectedCell([r, c])}
                    className={`rounded-xl border py-5 text-center font-mono transition-colors cursor-pointer ${
                      active ? 'bg-indigo-700 border-indigo-700 text-white' : 'bg-slate-50 border-slate-200 text-slate-900 hover:bg-slate-100'
                    }`}
                  >
                    <div className={`text-xs ${active ? 'text-indigo-200' : 'text-slate-400'}`}>row {r + 1}, col {c + 1}</div>
                    <div className="text-2xl font-bold mt-1">{val}</div>
                  </button>
                );
              })
            )}
          </div>
          <div className="text-center text-xs font-mono text-slate-700">
            Selected: <strong>{preset}_{selectedCell[0] + 1}{selectedCell[1] + 1} = {grid[selectedCell[0]][selectedCell[1]]}</strong>
          </div>
        </div>
      }
      displayFormulasTex={[
        'I = \\begin{pmatrix} 1 & 0 \\\\ 0 & 1 \\end{pmatrix}, \\quad X = \\begin{pmatrix} 0 & 1 \\\\ 1 & 0 \\end{pmatrix}, \\quad Z = \\begin{pmatrix} 1 & 0 \\\\ 0 & -1 \\end{pmatrix}',
      ]}
      symbolRows={SYMBOL_ROWS}
      workedExample={
        <div className="space-y-4">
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
        <div className="space-y-3">
          <label className="space-y-1 block">
            <div className="flex justify-between text-xs font-medium text-slate-700">
              <span>Number of qubits <MathTex tex="q" /></span>
              <span className="font-mono font-semibold text-indigo-800">{diagLen}×{diagLen} gate matrix ({Math.log2(diagLen)} qubits)</span>
            </div>
            <input type="range" min={1} max={4} value={Math.log2(diagLen)} onChange={(e) => setDiagLen(Math.pow(2, Number(e.target.value)))} className="w-full accent-indigo-700 cursor-pointer" />
          </label>
          <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-4 text-xs font-mono text-slate-700">
            A {Math.log2(diagLen)}-qubit gate matrix has shape <strong>{diagLen} × {diagLen}</strong> = <strong>{diagLen * diagLen}</strong> entries.
          </div>
          <p className="text-xs text-slate-600"><strong>Notice:</strong> Matrix side length doubles (<MathTex tex="2^q" />) with every added qubit!</p>
        </div>
      }
      codeLab={
        <LessonCodeLab
          title="2D matrix indexing"
          description="Remember: math is 1-indexed (row 1, col 1), while C++ and JS arrays are 0-indexed (M[0][0])."
          cppCode={CPP_CODE}
          jsCode={JS_CODE}
          controls={
            <div className="flex flex-wrap gap-4">
              <label className="space-y-1"><span className="text-xs font-medium text-slate-700 block">0-based row r (0–1)</span><input type="number" min={0} max={1} value={labR} onChange={(e) => setLabR(Math.min(1, Math.max(0, Number(e.target.value) || 0)))} className="w-24 px-3 py-2 rounded-lg border border-slate-300 bg-white font-mono text-sm" /></label>
              <label className="space-y-1"><span className="text-xs font-medium text-slate-700 block">0-based col c (0–1)</span><input type="number" min={0} max={1} value={labC} onChange={(e) => setLabC(Math.min(1, Math.max(0, Number(e.target.value) || 0)))} className="w-24 px-3 py-2 rounded-lg border border-slate-300 bg-white font-mono text-sm" /></label>
            </div>
          }
          outputs={[
            { label: 'Matrix', value: preset },
            { label: `Math ${preset}_${labR + 1}${labC + 1}`, value: String(grid[labR][labC]), tone: 'good' },
            { label: 'Code M[r][c]', value: String(grid[labR][labC]) },
            { label: 'Shape', value: '2 × 2' },
          ]}
          verificationNote="Flip between presets I, X, and Z above to inspect every entry."
        />
      }
      quiz={<LessonQuiz questions={QUIZ_QUESTIONS} bestScore={props.bestQuizScore} onComplete={(score) => props.onQuizComplete(props.conceptId, score)} />}
    />
  );
}
