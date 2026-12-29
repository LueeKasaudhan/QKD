import { ReactNode } from 'react';
import { Check, Code2 } from 'lucide-react';

interface LessonCodeLabProps {
  title: string;
  description: string;
  cppCode: string;
  jsCode: string;
  controls: ReactNode;
  outputs: { label: string; value: string; tone?: 'default' | 'good' | 'warn' | 'bad' }[];
  verificationNote: string;
}

export function LessonCodeLab({
  title,
  description,
  cppCode,
  jsCode,
  controls,
  outputs,
  verificationNote,
}: LessonCodeLabProps) {
  return (
    <div className="space-y-4">
      <div className="space-y-1">
        <h3 className="text-sm font-semibold text-slate-900 flex items-center gap-2">
          <Code2 className="w-4 h-4 text-sky-700" aria-hidden="true" />
          <span>{title}</span>
        </h3>
        <p className="text-xs text-slate-600">{description}</p>
      </div>

      {/* Editable live inputs */}
      <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-4 space-y-3">
        <div className="text-xs font-semibold text-slate-700">Try your own inputs</div>
        {controls}

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2 pt-2 border-t border-slate-200/80">
          {outputs.map((out) => (
            <div
              key={out.label}
              className={`rounded-lg border px-3 py-2 ${
                out.tone === 'good'
                  ? 'bg-emerald-50 border-emerald-200'
                  : out.tone === 'warn'
                    ? 'bg-amber-50 border-amber-200'
                    : out.tone === 'bad'
                      ? 'bg-rose-50 border-rose-200'
                      : 'bg-white border-slate-200'
              }`}
            >
              <div className="text-xs text-slate-500">{out.label}</div>
              <div
                className={`text-sm font-mono font-semibold mt-0.5 tabular-nums break-all ${
                  out.tone === 'good'
                    ? 'text-emerald-800'
                    : out.tone === 'warn'
                      ? 'text-amber-900'
                      : out.tone === 'bad'
                        ? 'text-rose-800'
                        : 'text-slate-900'
                }`}
              >
                {out.value}
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Side-by-side C++ (reading) and JS (running in browser) */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-3">
        <div className="rounded-xl border border-slate-200 bg-slate-900 overflow-hidden">
          <div className="px-3.5 py-2 border-b border-slate-800 flex items-center justify-between text-xs">
            <span className="font-mono font-semibold text-slate-100">C++</span>
            <span className="text-slate-400">For reading</span>
          </div>
          <pre className="p-3.5 text-xs font-mono text-slate-100 leading-relaxed overflow-x-auto subtle-scroll">
            <code>{cppCode}</code>
          </pre>
        </div>

        <div className="rounded-xl border border-slate-200 bg-slate-900 overflow-hidden">
          <div className="px-3.5 py-2 border-b border-slate-800 flex items-center justify-between text-xs">
            <span className="font-mono font-semibold text-emerald-300">JavaScript</span>
            <span className="inline-flex items-center gap-1 text-emerald-300">
              <Check className="w-3 h-3" aria-hidden="true" />
              Running live above
            </span>
          </div>
          <pre className="p-3.5 text-xs font-mono text-slate-100 leading-relaxed overflow-x-auto subtle-scroll">
            <code>{jsCode}</code>
          </pre>
        </div>
      </div>

      <p className="text-xs text-slate-600">{verificationNote}</p>
    </div>
  );
}
