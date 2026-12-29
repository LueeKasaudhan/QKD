import { useEffect, useRef } from 'react';
import { AlertTriangle, Eye, Lock, Radio } from 'lucide-react';
import { ShareStatus, StepChannelDisclosure } from '../algorithms/publicChannel';

export interface TimelineEntry {
  stepIndex: number;
  title: string;
  groupLabel: string;
  subtitle: string;
  tone: 'neutral' | 'match' | 'error' | 'cascade' | 'active' | 'discard';
}

export interface InspectorMetric {
  label: string;
  value: string;
  tone?: 'default' | 'good' | 'warn' | 'bad';
}

interface StepInspectorProps {
  stepNumber: number;
  totalSteps: number;
  kicker: string;
  title: string;
  subtitle: string;
  explanation: string;
  channelDisclosure?: StepChannelDisclosure;
  formula?: string;
  formulaResult?: string;
  metrics: InspectorMetric[];
  timeline: TimelineEntry[];
  currentStepIndex: number;
  onJumpToStep: (idx: number) => void;
}

const TONE_MARKER: Record<TimelineEntry['tone'], string> = {
  neutral: 'text-slate-400',
  match: 'text-emerald-700',
  error: 'text-rose-700',
  cascade: 'text-amber-700',
  active: 'text-sky-700',
  discard: 'text-slate-500',
};

const TONE_GLYPH: Record<TimelineEntry['tone'], string> = {
  neutral: '○',
  match: '✓',
  error: '!',
  cascade: '↩',
  active: '›',
  discard: '×',
};

const DISCLOSURE_STYLE: Record<
  ShareStatus,
  { container: string; heading: string; label: string; Icon: typeof Lock }
> = {
  none: {
    container: 'bg-emerald-50/60 border-emerald-200/80',
    heading: 'text-emerald-800',
    label: 'No raw bits shared publicly',
    Icon: Lock,
  },
  metadata: {
    container: 'bg-sky-50/70 border-sky-200/80',
    heading: 'text-sky-800',
    label: 'Metadata only — no raw bits shared',
    Icon: Radio,
  },
  partial: {
    container: 'bg-amber-50/70 border-amber-200/80',
    heading: 'text-amber-800',
    label: 'Parity / syndrome only — raw bits stay secret',
    Icon: Eye,
  },
  revealed: {
    container: 'bg-rose-50/80 border-rose-200',
    heading: 'text-rose-800',
    label: 'Raw sample bits revealed (discarded immediately)',
    Icon: AlertTriangle,
  },
};

export function StepInspector({
  stepNumber,
  totalSteps,
  kicker,
  title,
  subtitle,
  explanation,
  channelDisclosure,
  formula,
  formulaResult,
  metrics,
  timeline,
  currentStepIndex,
  onJumpToStep,
}: StepInspectorProps) {
  const activeItemRef = useRef<HTMLButtonElement | null>(null);

  useEffect(() => {
    if (activeItemRef.current) {
      activeItemRef.current.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
    }
  }, [currentStepIndex]);

  // Group consecutive timeline entries by groupLabel
  const grouped: { label: string; items: TimelineEntry[] }[] = [];
  for (const entry of timeline) {
    const last = grouped[grouped.length - 1];
    if (last && last.label === entry.groupLabel) {
      last.items.push(entry);
    } else {
      grouped.push({ label: entry.groupLabel, items: [entry] });
    }
  }

  return (
    <aside className="flex flex-col gap-4 h-full">
      {/* Active Step Explanation */}
      <section className="bg-white border border-slate-200 rounded-xl p-5 animate-step-in" key={stepNumber}>
        <div className="flex items-center justify-between gap-2 text-xs text-slate-500 mb-2">
          <span className="font-medium text-slate-700">{kicker}</span>
          <span aria-hidden="true">·</span>
          <span className="font-mono tabular-nums">
            {stepNumber} of {totalSteps}
          </span>
        </div>

        <h2 className="font-display text-xl font-semibold text-slate-900 leading-snug">
          {title}
        </h2>
        <p className="mt-1 text-xs font-mono text-slate-500">{subtitle}</p>

        <p className="mt-3.5 text-sm leading-relaxed text-slate-700">
          {explanation}
        </p>

        {channelDisclosure && (() => {
          const cfg = DISCLOSURE_STYLE[channelDisclosure.status];
          const StatusIcon = cfg.Icon;
          return (
            <div className={`mt-4 rounded-lg border px-3.5 py-3 text-xs ${cfg.container}`}>
              <div className={`flex items-center gap-1.5 font-semibold ${cfg.heading}`}>
                <StatusIcon className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                <span>Public Channel: {cfg.label}</span>
              </div>
              <dl className="mt-2 space-y-1 text-slate-700">
                <div className="flex gap-1.5">
                  <dt className="font-semibold text-slate-900 shrink-0">Alice:</dt>
                  <dd className="min-w-0">{channelDisclosure.aliceShares}</dd>
                </div>
                <div className="flex gap-1.5">
                  <dt className="font-semibold text-slate-900 shrink-0">Bob:</dt>
                  <dd className="min-w-0">{channelDisclosure.bobShares}</dd>
                </div>
                <div className="flex gap-1.5 pt-1 border-t border-slate-900/10">
                  <dt className="font-semibold text-slate-900 shrink-0">Eve learns:</dt>
                  <dd className="min-w-0">{channelDisclosure.eveLearns}</dd>
                </div>
              </dl>
            </div>
          );
        })()}

        {formula && (
          <div className="mt-4 pt-3.5 border-t border-slate-100">
            <div className="text-xs font-mono text-slate-900 bg-slate-50 border border-slate-200/80 rounded-lg px-3 py-2.5 overflow-x-auto whitespace-nowrap">
              {formula}
            </div>
            {formulaResult && (
              <p className="mt-1.5 text-xs font-medium text-slate-600">
                {formulaResult}
              </p>
            )}
          </div>
        )}

        {/* Metrics row separated cleanly with hairlines */}
        <div className="mt-4 pt-3.5 border-t border-slate-100 grid grid-cols-2 sm:grid-cols-4 xl:grid-cols-2 gap-x-4 gap-y-3">
          {metrics.map((m) => (
            <div key={m.label}>
              <div className="text-xs text-slate-500">{m.label}</div>
              <div
                className={`text-base font-mono font-semibold tabular-nums mt-0.5 ${
                  m.tone === 'good'
                    ? 'text-emerald-700'
                    : m.tone === 'bad'
                      ? 'text-rose-700'
                      : m.tone === 'warn'
                        ? 'text-amber-700'
                        : 'text-slate-900'
                }`}
              >
                {m.value}
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Step-by-Step Timeline List */}
      <section className="bg-white border border-slate-200 rounded-xl flex flex-col min-h-[260px] max-h-[460px] overflow-hidden">
        <div className="px-5 py-3.5 border-b border-slate-100 flex items-center justify-between gap-2">
          <h3 className="text-sm font-semibold text-slate-900">Step Sequence</h3>
          <span className="text-xs text-slate-500 font-mono tabular-nums">
            {timeline.length} steps
          </span>
        </div>

        <div className="overflow-y-auto subtle-scroll p-2 space-y-3">
          {grouped.map((group) => (
            <div key={`${group.label}-${group.items[0].stepIndex}`}>
              <div className="px-3 py-1 text-xs font-semibold text-slate-500">
                {group.label}
              </div>
              <div className="space-y-0.5">
                {group.items.map((item) => {
                  const isCurrent = item.stepIndex === currentStepIndex;
                  const isPast = item.stepIndex < currentStepIndex;
                  return (
                    <button
                      key={item.stepIndex}
                      ref={isCurrent ? activeItemRef : null}
                      type="button"
                      onClick={() => onJumpToStep(item.stepIndex)}
                      className={`w-full text-left px-3 py-2 rounded-lg flex items-start gap-2.5 transition-colors cursor-pointer ${
                        isCurrent
                          ? 'bg-sky-50 text-slate-900'
                          : isPast
                            ? 'text-slate-600 hover:bg-slate-50'
                            : 'text-slate-500 hover:bg-slate-50 hover:text-slate-800'
                      }`}
                    >
                      <span
                        aria-hidden="true"
                        className={`font-mono text-xs w-3.5 shrink-0 text-center mt-0.5 font-semibold ${
                          isCurrent ? 'text-sky-700' : TONE_MARKER[item.tone]
                        }`}
                      >
                        {TONE_GLYPH[item.tone]}
                      </span>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-baseline justify-between gap-2">
                          <span
                            className={`text-xs truncate ${
                              isCurrent ? 'font-semibold text-slate-900' : 'font-medium'
                            }`}
                          >
                            {item.title}
                          </span>
                          <span className="text-xs font-mono tabular-nums text-slate-400 shrink-0">
                            {item.stepIndex + 1}
                          </span>
                        </div>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          ))}
        </div>
      </section>
    </aside>
  );
}
