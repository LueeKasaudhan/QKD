import { useState } from 'react';
import { Check, RotateCcw, X } from 'lucide-react';

export interface QuizOptionItem {
  label: string;
  isCorrect?: boolean;
  explanation: string;
}

export type QuizQuestion =
  | {
      id: string;
      prompt: string;
      options: string[];
      correctIndex: number;
      explanations: string[]; // One explanation per option so wrong answers explain why
    }
  | {
      id: string;
      prompt: string;
      options: QuizOptionItem[];
    };

interface NormalizedQuizQuestion {
  id: string;
  prompt: string;
  options: string[];
  correctIndex: number;
  explanations: string[];
}

function normalizeQuestion(q: QuizQuestion): NormalizedQuizQuestion {
  if ('correctIndex' in q) return q;
  const correctIndex = Math.max(
    0,
    q.options.findIndex((o) => o.isCorrect)
  );
  return {
    id: q.id,
    prompt: q.prompt,
    options: q.options.map((o) => o.label),
    correctIndex,
    explanations: q.options.map((o) => o.explanation),
  };
}

interface LessonQuizProps {
  questions: QuizQuestion[];
  bestScore?: number; // 0..1
  onComplete: (scoreFraction: number) => void;
}

export function LessonQuiz({ questions, bestScore, onComplete }: LessonQuizProps) {
  const normalized = questions.map(normalizeQuestion);
  const [answers, setAnswers] = useState<Record<string, number>>({});
  const [submitted, setSubmitted] = useState(false);

  const answeredCount = Object.keys(answers).length;
  const correctCount = normalized.filter((q) => answers[q.id] === q.correctIndex).length;

  const handleSelect = (q: NormalizedQuizQuestion, optIdx: number) => {
    const next = { ...answers, [q.id]: optIdx };
    setAnswers(next);
    if (Object.keys(next).length === normalized.length && !submitted) {
      const score =
        normalized.filter((item) => next[item.id] === item.correctIndex).length /
        normalized.length;
      setSubmitted(true);
      onComplete(score);
    }
  };

  const handleReset = () => {
    setAnswers({});
    setSubmitted(false);
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="text-xs text-slate-600">
          Pick an answer to get instant feedback. Score 75% or higher to mark this lesson learned.
        </div>
        <div className="flex items-center gap-3 text-xs">
          {bestScore !== undefined && (
            <span className="font-mono text-emerald-700 font-semibold tabular-nums">
              Best: {Math.round(bestScore * 100)}%
            </span>
          )}
          {answeredCount > 0 && (
            <button
              type="button"
              onClick={handleReset}
              className="inline-flex items-center gap-1 text-slate-600 hover:text-slate-900 font-medium cursor-pointer"
            >
              <RotateCcw className="w-3 h-3" aria-hidden="true" />
              <span>Retry quiz</span>
            </button>
          )}
        </div>
      </div>

      <div className="space-y-3">
        {normalized.map((q, qi) => {
          const picked = answers[q.id];
          const hasPicked = picked !== undefined;
          const isCorrect = picked === q.correctIndex;

          return (
            <div
              key={q.id}
              className="rounded-xl border border-slate-200 bg-slate-50/50 p-4 space-y-3"
            >
              <div className="text-sm font-semibold text-slate-900">
                <span className="font-mono text-slate-400 mr-2">Q{qi + 1}.</span>
                {q.prompt}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {q.options.map((opt, optIdx) => {
                  const isThis = picked === optIdx;
                  const isAnswerKey = optIdx === q.correctIndex;

                  let style =
                    'bg-white border-slate-200 text-slate-800 hover:border-sky-400 hover:bg-sky-50/50';
                  if (hasPicked) {
                    if (isThis && isCorrect) {
                      style = 'bg-emerald-50 border-emerald-500 text-emerald-950 font-semibold';
                    } else if (isThis && !isCorrect) {
                      style = 'bg-rose-50 border-rose-400 text-rose-950 font-semibold';
                    } else if (isAnswerKey) {
                      style = 'bg-emerald-50/60 border-emerald-300 text-emerald-900';
                    } else {
                      style = 'bg-white border-slate-200 text-slate-400';
                    }
                  }

                  return (
                    <button
                      key={opt}
                      type="button"
                      onClick={() => handleSelect(q, optIdx)}
                      aria-pressed={isThis}
                      className={`text-left px-3 py-2.5 rounded-lg border text-xs transition-colors flex items-center justify-between gap-2 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-600 ${style}`}
                    >
                      <span>{opt}</span>
                      {hasPicked && isThis && isCorrect && (
                        <Check className="w-4 h-4 text-emerald-700 shrink-0" aria-hidden="true" />
                      )}
                      {hasPicked && isThis && !isCorrect && (
                        <X className="w-4 h-4 text-rose-700 shrink-0" aria-hidden="true" />
                      )}
                    </button>
                  );
                })}
              </div>

              {hasPicked && (
                <div
                  className={`rounded-lg border px-3 py-2 text-xs leading-relaxed ${
                    isCorrect
                      ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
                      : 'bg-rose-50 border-rose-200 text-rose-900'
                  }`}
                >
                  <strong className="mr-1">{isCorrect ? 'Spot on!' : 'Not quite:'}</strong>
                  {q.explanations[picked]}
                </div>
              )}
            </div>
          );
        })}
      </div>

      {answeredCount === questions.length && (
        <div
          className={`rounded-xl border px-4 py-3 text-sm font-medium flex flex-wrap items-center justify-between gap-2 ${
            correctCount / questions.length >= 0.75
              ? 'bg-emerald-50 border-emerald-300 text-emerald-900'
              : 'bg-amber-50 border-amber-300 text-amber-900'
          }`}
        >
          <span>
            You scored{' '}
            <span className="font-mono font-bold">
              {correctCount} / {questions.length}
            </span>
            {correctCount / questions.length >= 0.75
              ? ' — Lesson marked as learned!'
              : ' — Read the feedback above and try again to unlock completion.'}
          </span>
          <button
            type="button"
            onClick={handleReset}
            className="text-xs font-semibold underline cursor-pointer"
          >
            Retake quiz
          </button>
        </div>
      )}
    </div>
  );
}
