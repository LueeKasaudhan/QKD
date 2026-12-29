import { Check, Eye, EyeOff, RotateCcw, ShieldCheck } from 'lucide-react';
import { BBBSSPreset, BBBSSStep } from '../algorithms/bbbss';

interface BBBSSStageProps {
  step: BBBSSStep;
  presets: BBBSSPreset[];
  activePresetId: string;
  discardLastBit: boolean;
  revealErrors: boolean;
  onSelectPreset: (presetId: string) => void;
  onToggleDiscardLastBit: () => void;
  onToggleRevealErrors: () => void;
  onToggleBitError: (bitIndex: number) => void;
  onClearErrors: () => void;
}

export function BBBSSStage({
  step,
  presets,
  activePresetId,
  discardLastBit,
  revealErrors,
  onSelectPreset,
  onToggleDiscardLastBit,
  onToggleRevealErrors,
  onToggleBitError,
  onClearErrors,
}: BBBSSStageProps) {
  const discardedSet = new Set(step.discardedIndices);
  const subsetSet = new Set(step.activeSubset ?? []);
  const activeBlock = step.activeBlockIndex >= 0 ? step.blocks[step.activeBlockIndex] : null;
  const searchSet = new Set(step.activeSearch?.rangePositions ?? []);
  const leftSet = new Set(step.activeSearch?.leftHalf ?? []);
  const rightSet = new Set(step.activeSearch?.rightHalf ?? []);

  return (
    <div className="space-y-4">
      {/* Compact Controls Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-1.5 p-1 bg-slate-200/60 rounded-lg">
          {presets.map((preset) => (
            <button
              key={preset.id}
              type="button"
              onClick={() => onSelectPreset(preset.id)}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                activePresetId === preset.id
                  ? 'bg-white text-slate-900 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {preset.name}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={onToggleDiscardLastBit}
            className={`px-3 py-1.5 text-xs font-medium rounded-lg border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              discardLastBit
                ? 'bg-amber-50 border-amber-300 text-amber-900'
                : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'
            }`}
          >
            {discardLastBit ? 'Discard Last Bit: ON' : 'Discard Last Bit: OFF'}
          </button>

          <button
            type="button"
            onClick={onToggleRevealErrors}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              revealErrors
                ? 'bg-white border-slate-300 text-slate-900'
                : 'bg-slate-100 border-slate-200 text-slate-600'
            }`}
          >
            {revealErrors ? (
              <Eye className="w-3.5 h-3.5" aria-hidden="true" />
            ) : (
              <EyeOff className="w-3.5 h-3.5" aria-hidden="true" />
            )}
            <span>{revealErrors ? 'Errors Visible' : 'Errors Hidden'}</span>
          </button>

          <button
            type="button"
            onClick={onClearErrors}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg border border-slate-200 bg-white text-slate-600 hover:text-slate-900 hover:bg-slate-50 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Clear Errors</span>
          </button>
        </div>
      </div>

      {/* Main Visual Canvas */}
      <div className="bg-white border border-slate-200 rounded-xl p-5 sm:p-6 space-y-6 overflow-hidden">
        {/* Phase indicator bar */}
        <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-slate-100 text-xs">
          <div className="flex flex-wrap items-center gap-2 font-medium">
            {(
              [
                { id: 'pass1', label: '1. Pass 1 (k=4)' },
                { id: 'pass2', label: '2. Pass 2 (π₂, k=8)' },
                { id: 'confirm', label: '3. Random Subsets (BICONF)' },
                { id: 'complete', label: '4. Result' },
              ] as const
            ).map((ph) => {
              const active = step.phase === ph.id;
              return (
                <span
                  key={ph.id}
                  className={`px-2.5 py-1 rounded-md ${
                    active
                      ? 'bg-sky-50 text-sky-800 font-semibold border border-sky-200'
                      : 'text-slate-400'
                  }`}
                >
                  {ph.label}
                </span>
              );
            })}
          </div>
          <span className="font-mono text-slate-500">
            No back-propagation (unlike Cascade)
          </span>
        </div>

        {/* Zone A: Primary Key Register (Alice vs Bob, clickable to toggle bit flips) */}
        <section>
          <div className="flex flex-wrap items-baseline justify-between gap-2 mb-2.5">
            <h3 className="text-sm font-semibold text-slate-900">
              Sifted Keys ({step.aliceBits.length} bits)
            </h3>
            <span className="text-xs text-slate-500">
              Click any bit column to inject or remove a channel error
            </span>
          </div>

          <div className="overflow-x-auto subtle-scroll pb-2">
            <div className="inline-flex flex-col gap-1.5 min-w-full font-mono text-center">
              {/* Index Row */}
              <div className="flex items-center gap-1.5">
                <div className="w-[68px] shrink-0 sticky left-0 bg-white z-10 text-left text-xs font-sans font-medium text-slate-500 pr-2">
                  Index
                </div>
                {step.aliceBits.map((_, i) => (
                  <button
                    key={`idx-${i}`}
                    type="button"
                    onClick={() => onToggleBitError(i)}
                    className={`w-10 shrink-0 py-0.5 text-xs tabular-nums rounded cursor-pointer ${
                      step.flippedBitIndex === i
                        ? 'bg-amber-600 text-white font-semibold'
                        : step.newlyDiscardedIndex === i
                          ? 'bg-slate-600 text-white font-semibold'
                          : 'text-slate-500 hover:text-slate-900'
                    }`}
                  >
                    b{i}
                  </button>
                ))}
              </div>

              {/* Alice Row */}
              <div className="flex items-center gap-1.5">
                <div className="w-[68px] shrink-0 sticky left-0 bg-white z-10 text-left text-xs font-sans font-semibold text-slate-800 pr-2">
                  Alice
                </div>
                {step.aliceBits.map((bit, i) => {
                  const isDiscarded = discardedSet.has(i);
                  const inBlock = activeBlock?.positions.includes(i);
                  const inSubset = subsetSet.has(i);
                  return (
                    <button
                      key={`a-${i}`}
                      type="button"
                      onClick={() => onToggleBitError(i)}
                      className={`w-10 shrink-0 py-1.5 rounded-md border text-xs font-semibold tabular-nums cursor-pointer transition-colors ${
                        isDiscarded
                          ? 'bg-slate-50 border-slate-100 text-slate-300 line-through'
                          : leftSet.has(i)
                            ? 'bg-sky-100 border-sky-400 text-sky-900'
                            : rightSet.has(i)
                              ? 'bg-indigo-50 border-indigo-300 text-indigo-900'
                              : inBlock || inSubset
                                ? 'bg-sky-50 border-sky-300 text-sky-900'
                                : 'bg-slate-50 border-slate-200 text-slate-800'
                      }`}
                    >
                      {bit}
                    </button>
                  );
                })}
              </div>

              {/* Bob Row */}
              <div className="flex items-center gap-1.5">
                <div className="w-[68px] shrink-0 sticky left-0 bg-white z-10 text-left text-xs font-sans font-semibold text-slate-800 pr-2">
                  Bob
                </div>
                {step.bobBits.map((bit, i) => {
                  const isDiscarded = discardedSet.has(i);
                  const isErr = !isDiscarded && bit !== step.aliceBits[i];
                  const isFlipped = step.flippedBitIndex === i;

                  let cls = 'bg-slate-50 border-slate-200 text-slate-800';
                  if (isDiscarded) {
                    cls = 'bg-slate-50 border-slate-100 text-slate-300 line-through';
                  } else if (isFlipped) {
                    cls = 'bg-emerald-50 border-emerald-500 text-emerald-900 font-semibold';
                  } else if (revealErrors && isErr) {
                    cls = 'bg-rose-50 border-rose-400 text-rose-800 font-semibold';
                  } else if (searchSet.has(i)) {
                    cls = 'bg-sky-50 border-sky-400 text-sky-900 font-semibold';
                  } else if (subsetSet.has(i)) {
                    cls = 'bg-indigo-50 border-indigo-300 text-indigo-900';
                  }

                  return (
                    <button
                      key={`b-${i}`}
                      type="button"
                      onClick={() => onToggleBitError(i)}
                      className={`w-10 shrink-0 py-1.5 rounded-md border text-xs font-semibold tabular-nums cursor-pointer transition-colors ${cls}`}
                    >
                      {bit}
                    </button>
                  );
                })}
              </div>

              {/* Status tag row */}
              <div className="flex items-center gap-1.5">
                <div className="w-[68px] shrink-0 sticky left-0 bg-white z-10 text-left text-xs font-sans font-medium text-slate-500 pr-2">
                  Role
                </div>
                {step.aliceBits.map((_, i) => {
                  const isDiscarded = discardedSet.has(i);
                  const isErr = !isDiscarded && step.bobBits[i] !== step.aliceBits[i];
                  let tag = '';
                  let tone = 'text-slate-400';

                  if (isDiscarded) {
                    tag = 'DRP';
                    tone = 'text-slate-400';
                  } else if (step.flippedBitIndex === i) {
                    tag = 'FIX';
                    tone = 'text-emerald-700 font-semibold';
                  } else if (revealErrors && isErr) {
                    tag = 'ERR';
                    tone = 'text-rose-700 font-semibold';
                  } else if (leftSet.has(i)) {
                    tag = 'L';
                    tone = 'text-sky-700 font-semibold';
                  } else if (rightSet.has(i)) {
                    tag = 'R';
                    tone = 'text-indigo-700 font-semibold';
                  } else if (subsetSet.has(i)) {
                    tag = 'S';
                    tone = 'text-indigo-600 font-medium';
                  }

                  return (
                    <div key={`r-${i}`} className={`w-10 shrink-0 text-xs h-5 leading-5 ${tone}`}>
                      {tag}
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </section>

        {/* Zone B: Active Pass Blocks OR Random-Subset Confirmation */}
        <section className="pt-5 border-t border-slate-100 space-y-4">
          {step.blocks.length > 0 && (
            <div className="space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h4 className="text-sm font-semibold text-slate-900">
                  {step.phase === 'pass1'
                    ? 'Pass 1 Blocks (Original Order)'
                    : 'Pass 2 Blocks (Permuted Order π₂)'}
                </h4>
                <span className="text-xs font-mono text-slate-500">
                  {discardLastBit ? 'Last bit of each checked block discarded' : 'Parity bits counted as leaked'}
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                {step.blocks.map((blk) => {
                  const isActive = step.activeBlockIndex === blk.index;
                  return (
                    <div
                      key={blk.index}
                      className={`rounded-xl border p-3 space-y-2 transition-colors ${
                        blk.status === 'odd'
                          ? 'bg-rose-50 border-rose-400'
                          : blk.status === 'fixed'
                            ? 'bg-emerald-50 border-emerald-400'
                            : blk.status === 'match'
                              ? 'bg-emerald-50/40 border-emerald-200'
                              : isActive
                                ? 'bg-sky-50 border-sky-400'
                                : 'bg-slate-50/60 border-slate-200'
                      }`}
                    >
                      <div className="flex items-center justify-between text-xs font-mono">
                        <span className="font-semibold text-slate-900">Block {blk.index + 1}</span>
                        <span
                          className={`font-semibold ${
                            blk.status === 'odd'
                              ? 'text-rose-700'
                              : blk.status === 'fixed' || blk.status === 'match'
                                ? 'text-emerald-700'
                                : 'text-slate-500'
                          }`}
                        >
                          {blk.aliceParity !== null ? `A=${blk.aliceParity} · B=${blk.bobParity}` : 'pending'}
                        </span>
                      </div>
                      <div className="flex flex-wrap gap-1">
                        {blk.positions.map((pos) => {
                          const isDropped = blk.discardedIndex === pos || discardedSet.has(pos);
                          const isFlipped = step.flippedBitIndex === pos;
                          const isLeft = isActive && leftSet.has(pos);
                          const isRight = isActive && rightSet.has(pos);
                          return (
                            <div
                              key={pos}
                              className={`px-2 py-1 rounded border text-xs font-mono tabular-nums ${
                                isDropped
                                  ? 'bg-slate-100 border-slate-200 text-slate-400 line-through'
                                  : isFlipped
                                    ? 'bg-amber-100 border-amber-500 text-amber-950 font-semibold'
                                    : isLeft
                                      ? 'bg-sky-100 border-sky-400 text-sky-900 font-semibold'
                                      : isRight
                                        ? 'bg-indigo-100 border-indigo-300 text-indigo-900 font-semibold'
                                        : 'bg-white border-slate-200 text-slate-800'
                              }`}
                            >
                              <span className="text-slate-400">b{pos}:</span>
                              {step.bobBits[pos]}
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* Confirmation Streak Panel (always shown during confirm or complete) */}
          {(step.phase === 'confirm' || step.phase === 'complete') && (
            <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-4 space-y-4 animate-step-in">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h4 className="text-sm font-semibold text-slate-900 flex items-center gap-2">
                    <ShieldCheck className="w-4 h-4 text-emerald-700" aria-hidden="true" />
                    <span>Random-Subset Confirmation Streak (BICONF)</span>
                  </h4>
                  <p className="text-xs text-slate-600 mt-0.5">
                    Stop once {step.confirmTarget} consecutive random half-key subsets match parity.
                  </p>
                </div>

                <div className="flex items-center gap-1.5">
                  {Array.from({ length: step.confirmTarget }, (_, i) => {
                    const filled = i < step.confirmStreak;
                    return (
                      <div
                        key={i}
                        className={`w-8 h-8 rounded-lg border flex items-center justify-center text-xs font-mono font-semibold ${
                          filled
                            ? 'bg-emerald-600 border-emerald-600 text-white'
                            : 'bg-white border-slate-300 text-slate-400'
                        }`}
                      >
                        {filled ? <Check className="w-4 h-4" aria-hidden="true" /> : i + 1}
                      </div>
                    );
                  })}
                </div>
              </div>

              {step.confirmRounds.length > 0 && (
                <div className="flex flex-wrap gap-2">
                  {step.confirmRounds.map((r) => (
                    <div
                      key={r.roundNumber}
                      className={`px-3 py-2 rounded-lg border text-xs font-mono ${
                        r.status === 'match'
                          ? 'bg-white border-emerald-200 text-emerald-900'
                          : r.status === 'fixed'
                            ? 'bg-amber-50 border-amber-300 text-amber-900'
                            : 'bg-rose-50 border-rose-300 text-rose-900'
                      }`}
                    >
                      <span className="font-semibold">R{r.roundNumber}</span> · {r.subset.length}b ·{' '}
                      {r.status === 'match'
                        ? `OK (streak ${r.streakAfter})`
                        : r.status === 'fixed'
                          ? 'FIXED (reset 0)'
                          : 'ODD'}
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* Compact educational comparison strip */}
          <div className="rounded-lg border border-slate-200 bg-white px-3.5 py-2.5 text-xs text-slate-600 flex flex-wrap items-center justify-between gap-2">
            <span>
              <strong className="text-slate-800">BBBSS vs. Cascade:</strong> BBBSS never backtracks into previous passes. Instead it relies on random-subset confirmation rounds (BICONF) and optionally discards 1 bit per disclosed parity to cancel leakage.
            </span>
            <span className="font-mono text-slate-700 whitespace-nowrap">
              Discarded: {step.discardedIndices.length} · Parities sent: {step.parityBitsExchanged}
            </span>
          </div>
        </section>
      </div>
    </div>
  );
}
