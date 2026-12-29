import { Eye, Lock, Radio } from 'lucide-react';
import { PublicChannelMessage } from '../algorithms/publicChannel';

interface PublicChannelLogProps {
  messages: PublicChannelMessage[];
  currentStepIndex: number;
  totalLeakedBits: number;
  rawBitsExposedCount: number;
  onJumpToStep: (stepIndex: number) => void;
}

const KIND_STYLE: Record<PublicChannelMessage['kind'], string> = {
  Bases: 'text-sky-800 bg-sky-50 border-sky-200',
  'Sample Bits': 'text-rose-800 bg-rose-50 border-rose-300',
  Parity: 'text-amber-800 bg-amber-50 border-amber-200',
  Syndrome: 'text-indigo-800 bg-indigo-50 border-indigo-200',
  Tag: 'text-emerald-800 bg-emerald-50 border-emerald-200',
  'Matrix Seed': 'text-slate-700 bg-slate-100 border-slate-200',
  Private: 'text-slate-600 bg-slate-50 border-slate-200',
};

export function PublicChannelLog({
  messages,
  currentStepIndex,
  totalLeakedBits,
  rawBitsExposedCount,
  onJumpToStep,
}: PublicChannelLogProps) {
  const visible = messages.filter((m) => m.stepIndex <= currentStepIndex);

  return (
    <section className="bg-white border border-slate-200 rounded-xl overflow-hidden">
      <div className="px-5 py-3.5 border-b border-slate-100 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <Radio className="w-4 h-4 text-slate-600" aria-hidden="true" />
          <h3 className="text-sm font-semibold text-slate-900">
            Public Authenticated Channel (Visible to Eve)
          </h3>
        </div>

        <div className="flex flex-wrap items-center gap-4 text-xs font-mono tabular-nums">
          <span className="inline-flex items-center gap-1.5 text-slate-600">
            <Eye className="w-3.5 h-3.5 text-amber-700" aria-hidden="true" />
            <span>
              Parity/info leaked: <strong className="text-slate-900">{totalLeakedBits}</strong>
            </span>
          </span>
          <span className="inline-flex items-center gap-1.5 text-slate-600">
            <Lock className="w-3.5 h-3.5 text-emerald-700" aria-hidden="true" />
            <span>
              Raw key bits revealed:{' '}
              <strong className={rawBitsExposedCount > 0 ? 'text-rose-700' : 'text-emerald-700'}>
                {rawBitsExposedCount > 0 ? `${rawBitsExposedCount} (discarded)` : '0'}
              </strong>
            </span>
          </span>
        </div>
      </div>

      {visible.length === 0 ? (
        <div className="px-5 py-4 text-sm text-slate-500">
          Nothing has been transmitted over the public channel yet at this step. Step forward to
          watch what Alice and Bob reveal publicly (and what stays hidden!).
        </div>
      ) : (
        <div className="max-h-[210px] overflow-y-auto subtle-scroll divide-y divide-slate-100">
          {visible.map((msg) => {
            const isCurrent = msg.stepIndex === currentStepIndex;
            return (
              <button
                key={`${msg.stepIndex}-${msg.kind}`}
                type="button"
                onClick={() => onJumpToStep(msg.stepIndex)}
                className={`w-full text-left px-5 py-2.5 grid grid-cols-1 md:grid-cols-[72px_100px_1fr_auto] gap-2 md:gap-4 items-center transition-colors cursor-pointer ${
                  isCurrent ? 'bg-sky-50/70' : 'hover:bg-slate-50'
                }`}
              >
                <span className="text-xs font-mono font-semibold text-slate-600 whitespace-nowrap">
                  {msg.direction}
                </span>

                <span
                  className={`inline-flex justify-center px-2 py-0.5 text-xs font-medium rounded border whitespace-nowrap ${KIND_STYLE[msg.kind]}`}
                >
                  {msg.kind}
                </span>

                <div className="min-w-0">
                  <div className="text-xs font-mono font-medium text-slate-900 truncate">
                    {msg.payload}
                  </div>
                  <div className="text-xs text-slate-500 mt-0.5">{msg.note}</div>
                </div>

                <span
                  className={`text-xs font-mono tabular-nums whitespace-nowrap md:text-right ${
                    msg.keyBitsRevealed
                      ? 'text-rose-700 font-semibold'
                      : msg.bitsLeaked > 0
                        ? 'text-amber-700 font-medium'
                        : 'text-emerald-700'
                  }`}
                >
                  {msg.keyBitsRevealed
                    ? `${msg.bitsLeaked} raw bit${msg.bitsLeaked === 1 ? '' : 's'}!`
                    : msg.bitsLeaked > 0
                      ? `+${msg.bitsLeaked} parity`
                      : '0 bits leaked'}
                </span>
              </button>
            );
          })}
        </div>
      )}
    </section>
  );
}
