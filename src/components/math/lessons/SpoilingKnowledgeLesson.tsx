import { useState } from 'react';
import { ArrowLeft, ArrowRight, RotateCcw } from 'lucide-react';
import { collisionEntropyH2, shannonEntropy } from '../../../math/core';
import { LessonCodeLab } from '../LessonCodeLab';
import { LessonQuiz, QuizQuestion } from '../LessonQuiz';
import { MathLessonShell, SymbolTableRow } from '../MathLessonShell';
import { MathTex } from '../MathTex';
import { LessonComponentProps } from './XorParityLesson';

const SYMBOL_ROWS: SymbolTableRow[] = [
  { symbolTex: 'Z_{\\text{extra}}', sayIt: 'spoiling knowledge', meaning: 'Extra correlated side info handed to Eve that splits away a spiky outcome.', example: 'reveals “not x₁”' },
  { symbolTex: 'H_2(X \\mid Z_{\\text{extra}})', sayIt: 'conditioned Rényi entropy', meaning: 'Can counter-intuitively exceed H₂(X)!', example: '1.68 → 2.00 bits' },
];

const PRIOR = [0.5, 0.125, 0.125, 0.125, 0.125];
const POST_Z1 = [0, 0.25, 0.25, 0.25, 0.25]; // Oracle says: "X is NOT x1!"

const WORKED_STEPS = [
  { label: 'Before oracle (spiky prior)', expr: 'P(X) = [0.5, 0.125, 0.125, 0.125, 0.125] \\implies H_2(X) = 1.678 \\text{ bits}', note: 'The big 0.5 spike pulls H₂ down.' },
  { label: 'Oracle tells Eve Z_extra = “X is NOT x₁” (happens 50% of the time)', expr: 'P(X \\mid Z_{\\text{extra}}=1) = [0, 0.25, 0.25, 0.25, 0.25] \\implies H_2 = 2.000 \\text{ bits}!', note: 'Removing the spike made the remaining distribution flat — so H₂ JUMPED UP from 1.678 to 2.000!' },
  { label: 'Why this matters (Ch. 6.3.1, p. 90)', expr: 'H_2(X \\mid Z Z_{\\text{extra}}) > H_2(X \\mid Z) \\text{ is possible!}', note: 'Even though Eve is free to ignore Z_extra, Theorem 1 lets us distill MORE bits when we condition on it — showing pure H₂ is pessimistic!' },
];

const QUIZ_QUESTIONS: QuizQuestion[] = [
  {
    id: 'sp-1',
    prompt: 'Can conditioning on extra information Z_extra ever RAISE Rényi collision entropy H₂?',
    options: [
      { label: 'Yes — by removing a high-probability spike, leaving a flatter distribution!', isCorrect: true, explanation: 'Correct! That exact phenomenon is called spoiling knowledge (Ch. 6.3.1, p. 90).' },
      { label: 'No — conditioning can only lower entropy', explanation: 'That rule holds for average Shannon entropy H, NOT for H₂!' },
    ],
  },
  {
    id: 'sp-2',
    prompt: 'Does spoiling knowledge help Eve break the final key?',
    options: [
      { label: 'No — it means our plain H₂ estimate was overly pessimistic', isCorrect: true, explanation: 'Correct! Eve actually has no extra power; H₂ simply penalized the rare spiky event.' },
      { label: 'Yes — it breaks privacy amplification', explanation: 'Privacy amplification stays completely secure.' },
    ],
  },
];

const CPP_CODE = `// Prior [0.5, 0.125x4] -> H2 = 1.678 bits
// Given Z_extra="not x1": [0, 0.25x4] -> H2 = 2.000 bits (HIGHER!)`;

const JS_CODE = `const prior = [0.5, 0.125, 0.125, 0.125, 0.125];
const givenZ1 = [0, 0.25, 0.25, 0.25, 0.25];
// renyiH2(givenZ1) > renyiH2(prior)!`;

export function SpoilingKnowledgeLesson(props: LessonComponentProps) {
  const [revealed, setRevealed] = useState(false);
  const h2Prior = collisionEntropyH2(PRIOR);
  const h2Post = collisionEntropyH2(POST_Z1);
  const h1Prior = shannonEntropy(PRIOR);
  const h1Post = shannonEntropy(POST_Z1);
  const [workStep, setWorkStep] = useState(0);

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
          <strong>Privacy Amplification</strong> includes a dedicated <strong>Spoiling Knowledge</strong> step from Chapter 6 (p. 90) showing why giving Eve a hint can paradoxically <em>raise</em> <MathTex tex="H_2" />!
        </p>
      }
      pictureFirst={
        <div className="space-y-4">
          <div className="flex flex-wrap gap-2">
            <button type="button" onClick={() => setRevealed(false)} className={`px-3.5 py-2 rounded-lg border text-xs font-semibold cursor-pointer ${!revealed ? 'bg-slate-900 border-slate-900 text-white' : 'bg-white border-slate-200'}`}>Before oracle hint</button>
            <button type="button" onClick={() => setRevealed(true)} className={`px-3.5 py-2 rounded-lg border text-xs font-semibold cursor-pointer ${revealed ? 'bg-emerald-700 border-emerald-700 text-white' : 'bg-white border-slate-200'}`}>Reveal Z_extra: “Not x₁”</button>
          </div>
          <div className="grid grid-cols-5 gap-2 text-xs font-mono">
            {(revealed ? POST_Z1 : PRIOR).map((p, i) => (
              <div key={i} className="rounded-xl border border-slate-200 bg-slate-50 p-2.5 text-center space-y-1">
                <div className="text-slate-500">x{i + 1}</div>
                <div className="h-16 bg-slate-200 rounded flex items-end overflow-hidden">
                  <div className={`w-full transition-all ${revealed ? 'bg-emerald-600' : i === 0 ? 'bg-rose-500' : 'bg-slate-500'}`} style={{ height: `${p * 100}%` }} />
                </div>
                <div className="font-bold">{(p * 100).toFixed(1)}%</div>
              </div>
            ))}
          </div>
          <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs font-mono flex flex-wrap justify-between gap-2 text-emerald-900">
            <span>H₂ = <strong>{(revealed ? h2Post : h2Prior).toFixed(3)} bits</strong></span>
            <span>{revealed ? `JUMPED UP +${(h2Post - h2Prior).toFixed(3)} bits!` : 'Spiky x₁ drags H₂ down!'}</span>
          </div>
        </div>
      }
      displayFormulasTex={[
        'H_2(X \\mid Z Z_{\\text{extra}}) > H_2(X \\mid Z) \\quad (\\text{possible!})',
      ]}
      symbolRows={SYMBOL_ROWS}
      workedExample={
        <div className="space-y-4">
          <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 space-y-2.5">
            <div className="text-xs font-semibold text-emerald-800">Step {workStep + 1} of {WORKED_STEPS.length}: {WORKED_STEPS[workStep].label}</div>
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
        <p className="text-xs text-slate-600">Compare Shannon H before vs after: both equal <strong>{h1Prior.toFixed(2)}</strong> vs <strong>{h1Post.toFixed(2)}</strong> (averaged with Z=0, Shannon strictly drops — only H₂ spikes upward!).</p>
      }
      codeLab={
        <LessonCodeLab
          title="Spoiling knowledge demo"
          description="Exact values from the interactive bar chart above."
          cppCode={CPP_CODE}
          jsCode={JS_CODE}
          controls={<div className="text-xs text-slate-600">Viewing: <strong>{revealed ? 'Conditioned on Z_extra = 1' : 'Unconditioned prior'}</strong></div>}
          outputs={[
            { label: 'Prior H₂', value: `${h2Prior.toFixed(3)} bits` },
            { label: 'After Z_extra H₂', value: `${h2Post.toFixed(3)} bits`, tone: 'good' },
            { label: 'Change ΔH₂', value: `+${(h2Post - h2Prior).toFixed(3)} bits`, tone: 'good' },
            { label: 'Expected in Thm 1?', value: 'Yes (Ch. 6.3.1)' },
          ]}
          verificationNote="Matches Privacy Amplification’s spoiling knowledge step."
        />
      }
      quiz={<LessonQuiz questions={QUIZ_QUESTIONS} bestScore={props.bestQuizScore} onComplete={(score) => props.onQuizComplete(props.conceptId, score)} />}
    />
  );
}
