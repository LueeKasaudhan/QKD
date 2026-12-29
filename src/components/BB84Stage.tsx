import { useEffect, useRef, useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  Check,
  Eye,
  EyeOff,
  Lock,
  Minus,
  Plus,
  ShieldAlert,
  ShieldCheck,
} from 'lucide-react';
import {
  BB84_PHASE_LIST,
  BB84Phase,
  BB84Preset,
  BB84Step,
  EveMode,
  polarizationSymbol,
  PrivacyAmpMode,
  ReconcileMethod,
} from '../algorithms/bb84';
import { AlgorithmId } from '../types/algorithms';
import { BB84OpticalBench } from './BB84OpticalBench';

interface BB84StageProps {
  step: BB84Step;
  presets: BB84Preset[];
  activePresetId: string;
  bitCount: number;
  eveMode: EveMode;
  reconcileMethod: ReconcileMethod;
  paMode: PrivacyAmpMode;
  paSafetyS: number;
  revealSecrets: boolean;
  onSelectPreset: (id: string) => void;
  onChangeBitCount: (count: number) => void;
  onChangeEveMode: (mode: EveMode) => void;
  onChangeReconcileMethod: (method: ReconcileMethod) => void;
  onChangePaMode: (mode: PrivacyAmpMode) => void;
  onChangePaSafetyS: (s: number) => void;
  onToggleRevealSecrets: () => void;
  onJumpToPhase: (phase: BB84Phase) => void;
  onOpenStandaloneAlgorithm: (id: AlgorithmId) => void;
  onOpenPrivacyAmpWithKey?: (seed: {
    inputBits: number[];
    initialRenyiH2: number;
    leakedM: number;
    safetyS: number;
    outputLengthK: number;
  }) => void;
}

export function BB84Stage({
  step,
  presets,
  activePresetId,
  bitCount,
  eveMode,
  reconcileMethod,
  paMode,
  paSafetyS,
  revealSecrets,
  onSelectPreset,
  onChangeBitCount,
  onChangeEveMode,
  onChangeReconcileMethod,
  onChangePaMode,
  onChangePaSafetyS,
  onToggleRevealSecrets,
  onJumpToPhase,
  onOpenStandaloneAlgorithm,
  onOpenPrivacyAmpWithKey,
}: BB84StageProps) {
  const [inspectedQubit, setInspectedQubit] = useState<number | null>(null);
  const [draftCount, setDraftCount] = useState(String(bitCount));
  const activeQubitCellRef = useRef<HTMLButtonElement | null>(null);

  useEffect(() => {
    setDraftCount(String(bitCount));
  }, [bitCount]);

  const selectedQubitIndex =
    inspectedQubit !== null
      ? Math.min(inspectedQubit, Math.max(0, step.qubits.length - 1))
      : step.activeQubitIndex !== null
        ? step.activeQubitIndex
        : 0;
  const activeQubit = step.qubits[selectedQubitIndex] ?? step.qubits[0];

  useEffect(() => {
    if (step.activeQubitIndex !== null && inspectedQubit === null) {
      activeQubitCellRef.current?.scrollIntoView({
        behavior: 'smooth',
        inline: 'nearest',
        block: 'nearest',
      });
    }
  }, [step.activeQubitIndex, inspectedQubit]);

  const commitBitCount = (raw: string) => {
    const parsed = parseInt(raw, 10);
    if (Number.isNaN(parsed)) {
      setDraftCount(String(bitCount));
      return;
    }
    const clamped = Math.min(64, Math.max(6, parsed));
    setDraftCount(String(clamped));
    if (clamped !== bitCount) {
      setInspectedQubit(null);
      onChangeBitCount(clamped);
    }
  };

  const isPrepareOrTransmit = step.phase === 'prepare' || step.phase === 'transmit';

  return (
    <div className="space-y-4">
      {/* Compact Controls Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-1.5 p-1 bg-slate-200/60 rounded-lg">
          {presets.map((preset) => (
            <button
              key={preset.id}
              type="button"
              onClick={() => {
                setInspectedQubit(null);
                onSelectPreset(preset.id);
              }}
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
          {/* Variable bit count selector */}
          <div
            className="inline-flex items-center gap-1 p-1 bg-slate-200/60 rounded-lg"
            role="group"
            aria-label="Number of qubits to transfer"
          >
            <span className="px-2 text-xs font-medium text-slate-600">Bits</span>
            <button
              type="button"
              onClick={() => {
                setInspectedQubit(null);
                onChangeBitCount(Math.max(6, bitCount - 1));
              }}
              disabled={bitCount <= 6}
              aria-label="Decrease qubit count"
              className="w-7 h-7 inline-flex items-center justify-center rounded-md bg-white/80 hover:bg-white text-slate-700 disabled:opacity-35 disabled:cursor-not-allowed cursor-pointer"
            >
              <Minus className="w-3.5 h-3.5" aria-hidden="true" />
            </button>
            <input
              type="number"
              min={6}
              max={64}
              value={draftCount}
              onChange={(e) => setDraftCount(e.target.value)}
              onBlur={() => commitBitCount(draftCount)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  commitBitCount(draftCount);
                  (e.target as HTMLInputElement).blur();
                }
              }}
              aria-label="Qubit count (6 to 64)"
              className="w-11 h-7 text-center text-xs font-mono font-semibold tabular-nums bg-white border border-slate-300/80 rounded-md text-slate-900 focus:outline-none focus:ring-2 focus:ring-sky-600"
            />
            <button
              type="button"
              onClick={() => {
                setInspectedQubit(null);
                onChangeBitCount(Math.min(64, bitCount + 1));
              }}
              disabled={bitCount >= 64}
              aria-label="Increase qubit count"
              className="w-7 h-7 inline-flex items-center justify-center rounded-md bg-white/80 hover:bg-white text-slate-700 disabled:opacity-35 disabled:cursor-not-allowed cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" aria-hidden="true" />
            </button>
          </div>

          {/* Eve toggle */}
          <div className="inline-flex items-center gap-1 p-1 bg-slate-200/60 rounded-lg">
            <span className="px-2 text-xs font-medium text-slate-600">Eve</span>
            {(['off', 'half', 'full'] as EveMode[]).map((m) => (
              <button
                key={m}
                type="button"
                onClick={() => onChangeEveMode(m)}
                className={`px-2 py-1 text-xs font-mono rounded-md transition-colors cursor-pointer ${
                  eveMode === m
                    ? m === 'off'
                      ? 'bg-white text-emerald-700 font-semibold shadow-sm'
                      : 'bg-amber-600 text-white font-semibold shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {m === 'off' ? 'Off' : m === 'half' ? '50%' : '100%'}
              </button>
            ))}
          </div>

          {/* Reconciliation method */}
          <div className="inline-flex items-center gap-1 p-1 bg-slate-200/60 rounded-lg">
            {(['cascade', 'winnow'] as ReconcileMethod[]).map((m) => (
              <button
                key={m}
                type="button"
                onClick={() => onChangeReconcileMethod(m)}
                className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors capitalize cursor-pointer ${
                  reconcileMethod === m
                    ? 'bg-white text-slate-900 shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {m}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={onToggleRevealSecrets}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              revealSecrets
                ? 'bg-white border-slate-300 text-slate-900'
                : 'bg-slate-100 border-slate-200 text-slate-600'
            }`}
          >
            {revealSecrets ? (
              <Eye className="w-3.5 h-3.5" aria-hidden="true" />
            ) : (
              <EyeOff className="w-3.5 h-3.5" aria-hidden="true" />
            )}
            <span>{revealSecrets ? 'Bits Visible' : 'Bits Hidden'}</span>
          </button>
        </div>
      </div>

      {/* Main Visual Canvas */}
      <div className="bg-white border border-slate-200 rounded-xl p-5 sm:p-6 space-y-6 overflow-hidden">
        {/* 7-Phase Interactive Pipeline Stepper */}
        <nav
          aria-label="BB84 protocol phases"
          className="flex items-center gap-1 overflow-x-auto subtle-scroll pb-1 border-b border-slate-100"
        >
          {BB84_PHASE_LIST.map((p) => {
            const isCurrent = step.phaseIndex === p.index && step.phase !== 'complete';
            const isComplete = step.phaseIndex > p.index || step.phase === 'complete';
            const isAbortedHere = step.aborted && p.index > 3;

            return (
              <button
                key={p.id}
                type="button"
                disabled={isAbortedHere}
                onClick={() => {
                  setInspectedQubit(null);
                  onJumpToPhase(p.id);
                }}
                className={`relative px-3 py-2 text-xs font-medium whitespace-nowrap shrink-0 rounded-t-lg transition-colors cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed ${
                  isCurrent
                    ? 'text-sky-800 bg-sky-50/70'
                    : isComplete
                      ? 'text-slate-700 hover:bg-slate-50'
                      : 'text-slate-400 hover:text-slate-700 hover:bg-slate-50'
                }`}
              >
                <span>{p.label}</span>
                {isCurrent && (
                  <span
                    aria-hidden="true"
                    className="absolute inset-x-0 bottom-0 h-[2px] bg-sky-700"
                  />
                )}
              </button>
            );
          })}
        </nav>

        {/* Zone A: All N Qubits Register Strip (always visible, scrollable with sticky labels) */}
        <section>
          <div className="flex flex-wrap items-baseline justify-between gap-2 mb-2.5">
            <h3 className="text-sm font-semibold text-slate-900">
              Quantum Register ({step.qubits.length} qubits)
              {(() => {
                const intercepted = step.qubits.filter((q) => q.eveIntercepted).length;
                const disturbed = step.qubits.filter((q) => q.eveDisturbed).length;
                return intercepted > 0 ? (
                  <span className="ml-2 text-xs font-mono font-medium text-amber-800">
                    · Eve: {intercepted} tapped ({disturbed} disturbed)
                  </span>
                ) : (
                  <span className="ml-2 text-xs font-mono font-normal text-slate-400">
                    · Eve: Off
                  </span>
                );
              })()}
            </h3>
            <span className="text-xs text-slate-500">
              {step.activeQubitIndex !== null
                ? `Active: q${step.activeQubitIndex} · click any qubit to inspect on bench`
                : 'Click any qubit to inspect its polarization on the optical bench'}
            </span>
          </div>

          <div className="overflow-x-auto subtle-scroll pb-2">
            <div className="inline-flex flex-col gap-1.5 min-w-full font-mono text-center">
              {/* Index row */}
              <div className="flex items-center gap-1.5">
                <div className="w-[68px] shrink-0 sticky left-0 bg-white z-10 text-left text-xs font-sans font-medium text-slate-500 pr-2">
                  Qubit
                </div>
                {step.qubits.map((q) => (
                  <button
                    key={`idx-${q.index}`}
                    ref={selectedQubitIndex === q.index ? activeQubitCellRef : null}
                    type="button"
                    onClick={() => setInspectedQubit(q.index)}
                    className={`w-11 shrink-0 text-xs tabular-nums py-1 rounded cursor-pointer ${
                      selectedQubitIndex === q.index
                        ? 'bg-sky-700 text-white font-semibold'
                        : 'text-slate-500 hover:text-slate-900'
                    }`}
                  >
                    {q.index}
                  </button>
                ))}
              </div>

              {/* Alice Basis + Polarization */}
              <div className="flex items-center gap-1.5">
                <div className="w-[68px] shrink-0 sticky left-0 bg-white z-10 text-left text-xs font-sans font-semibold text-slate-800 pr-2">
                  Alice
                </div>
                {step.qubits.map((q) => {
                  const siftedChecked = q.index < step.siftRevealedCount;
                  const droppedInSift = siftedChecked && !q.basisMatch;
                  const isSelected = selectedQubitIndex === q.index;

                  return (
                    <button
                      key={`a-${q.index}`}
                      type="button"
                      onClick={() => setInspectedQubit(q.index)}
                      className={`w-11 shrink-0 rounded-md border py-1.5 text-xs leading-tight cursor-pointer transition-colors ${
                        droppedInSift
                          ? 'bg-slate-50 border-slate-100 text-slate-300 line-through'
                          : isSelected
                            ? 'bg-sky-50 border-sky-500 text-sky-900 font-semibold'
                            : q.isSample && step.phaseIndex >= 3
                              ? 'bg-indigo-50 border-indigo-300 text-indigo-900'
                              : 'bg-slate-50 border-slate-200 text-slate-800'
                      }`}
                    >
                      <div className="text-sm font-semibold">{polarizationSymbol(q.aliceBit, q.aliceBasis)}</div>
                      <div className="text-xs text-slate-600 mt-0.5">
                        {revealSecrets ? `${q.aliceBit}${q.aliceBasis}` : q.aliceBasis}
                      </div>
                    </button>
                  );
                })}
              </div>

              {/* Eve Intercept-Resend row (physical channel between Alice & Bob) */}
              <div className="flex items-center gap-1.5">
                <div className="w-[68px] shrink-0 sticky left-0 bg-white z-10 text-left text-xs font-sans font-semibold text-amber-800 pr-2">
                  Eve
                </div>
                {step.qubits.map((q) => {
                  const siftedChecked = q.index < step.siftRevealedCount;
                  const droppedInSift = siftedChecked && !q.basisMatch;
                  const isSelected = selectedQubitIndex === q.index;

                  if (!q.eveIntercepted || q.eveBasis === null || q.eveBit === null) {
                    return (
                      <button
                        key={`e-${q.index}`}
                        type="button"
                        onClick={() => setInspectedQubit(q.index)}
                        title={`q${q.index}: Eve did not intercept`}
                        className={`w-11 shrink-0 rounded-md border py-1.5 text-xs leading-tight cursor-pointer transition-colors ${
                          isSelected
                            ? 'bg-sky-50/50 border-sky-300 text-slate-400'
                            : 'bg-slate-50/50 border-dashed border-slate-200 text-slate-300'
                        }`}
                      >
                        <div className="text-sm font-normal">—</div>
                        <div className="text-xs mt-0.5">skip</div>
                      </button>
                    );
                  }

                  return (
                    <button
                      key={`e-${q.index}`}
                      type="button"
                      onClick={() => setInspectedQubit(q.index)}
                      title={
                        q.eveDisturbed
                          ? `q${q.index}: Eve measured in WRONG basis (${q.eveBasis}) and disturbed the photon`
                          : `q${q.index}: Eve matched Alice's basis (${q.eveBasis})`
                      }
                      className={`w-11 shrink-0 rounded-md border py-1.5 text-xs leading-tight cursor-pointer transition-colors ${
                        droppedInSift
                          ? 'bg-slate-50 border-slate-100 text-slate-300 line-through'
                          : q.eveDisturbed
                            ? 'bg-amber-50 border-amber-400 text-amber-900 font-semibold'
                            : isSelected
                              ? 'bg-sky-50 border-sky-500 text-sky-900 font-semibold'
                              : 'bg-slate-100 border-slate-300 text-slate-700'
                      }`}
                    >
                      <div className="text-sm font-semibold">
                        {polarizationSymbol(q.eveBit, q.eveBasis)}
                      </div>
                      <div className="text-xs mt-0.5">
                        {revealSecrets ? `${q.eveBit}${q.eveBasis}` : q.eveBasis}
                      </div>
                    </button>
                  );
                })}
              </div>

              {/* Bob Basis + Outcome */}
              <div className="flex items-center gap-1.5">
                <div className="w-[68px] shrink-0 sticky left-0 bg-white z-10 text-left text-xs font-sans font-semibold text-slate-800 pr-2">
                  Bob
                </div>
                {step.qubits.map((q) => {
                  const siftedChecked = q.index < step.siftRevealedCount;
                  const droppedInSift = siftedChecked && !q.basisMatch;
                  const isSelected = selectedQubitIndex === q.index;
                  const sampleRevealed =
                    q.isSample &&
                    step.phaseIndex >= 3 &&
                    step.sampleIndices.indexOf(q.index) < step.sampleTotal;

                  let cls = 'bg-slate-50 border-slate-200 text-slate-800';
                  if (droppedInSift || q.discardedInWinnow) {
                    cls = 'bg-slate-50 border-slate-100 text-slate-300 line-through';
                  } else if (q.reconcileFlipped) {
                    cls = 'bg-emerald-50 border-emerald-400 text-emerald-900 font-semibold';
                  } else if (sampleRevealed) {
                    cls = q.isError
                      ? 'bg-rose-50 border-rose-400 text-rose-800 font-semibold'
                      : 'bg-indigo-50 border-indigo-300 text-indigo-900';
                  } else if (q.isSample && step.phaseIndex >= 3) {
                    cls = 'bg-indigo-50/50 border-indigo-200 text-indigo-800';
                  } else if (revealSecrets && q.basisMatch && q.isError && step.phaseIndex >= 1) {
                    cls = 'bg-rose-50 border-rose-300 text-rose-800';
                  } else if (isSelected) {
                    cls = 'bg-sky-50 border-sky-500 text-sky-900 font-semibold';
                  }

                  return (
                    <button
                      key={`b-${q.index}`}
                      type="button"
                      onClick={() => setInspectedQubit(q.index)}
                      className={`w-11 shrink-0 rounded-md border py-1.5 text-xs leading-tight cursor-pointer transition-colors ${cls}`}
                    >
                      <div className="text-sm font-semibold">{q.bobBasis}</div>
                      <div className="text-xs tabular-nums mt-0.5">
                        {revealSecrets || sampleRevealed ? q.bobBit : '·'}
                      </div>
                    </button>
                  );
                })}
              </div>

              {/* Status tag row */}
              <div className="flex items-center gap-1.5">
                <div className="w-[68px] shrink-0 sticky left-0 bg-white z-10 text-left text-xs font-sans font-medium text-slate-500 pr-2">
                  Role
                </div>
                {step.qubits.map((q) => {
                  const sampleIdx = step.sampleIndices.indexOf(q.index);
                  const sampleRevealed =
                    q.isSample && step.phaseIndex >= 3 && sampleIdx >= 0 && sampleIdx < step.sampleTotal;

                  let tag = '';
                  let tone = 'text-slate-400';

                  if (q.discardedInWinnow) {
                    tag = 'DRP';
                    tone = 'text-slate-500';
                  } else if (q.reconcileFlipped) {
                    tag = 'FIX';
                    tone = 'text-emerald-700 font-semibold';
                  } else if (sampleRevealed) {
                    tag = q.isError ? 'ERR' : 'CHK';
                    tone = q.isError ? 'text-rose-700 font-semibold' : 'text-indigo-700 font-semibold';
                  } else if (q.isSample && step.phaseIndex >= 3) {
                    tag = 'SMP';
                    tone = 'text-indigo-600 font-medium';
                  } else if (q.index < step.siftRevealedCount) {
                    if (q.basisMatch) {
                      tag = 'OK';
                      tone = 'text-emerald-700 font-medium';
                    } else {
                      tag = '×';
                      tone = 'text-slate-300';
                    }
                  } else if (q.eveDisturbed && step.phaseIndex >= 1 && revealSecrets) {
                    tag = 'EVE';
                    tone = 'text-amber-700 font-semibold';
                  }

                  return (
                    <div key={`t-${q.index}`} className={`w-11 shrink-0 text-xs h-5 leading-5 ${tone}`}>
                      {tag}
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </section>

        {/* Zone B: Phase-Specific Interactive Panel */}
        <section className="pt-5 border-t border-slate-100 space-y-4">
          {/* Show optical bench during Prepare/Transmit OR whenever user explicitly clicks a qubit */}
          {(isPrepareOrTransmit || inspectedQubit !== null) && (
            <div className="space-y-2">
              {inspectedQubit !== null && !isPrepareOrTransmit && (
                <div className="flex items-center justify-between text-xs">
                  <span className="font-medium text-slate-700">
                    Optical Bench Inspector · Qubit q{inspectedQubit}
                  </span>
                  <button
                    type="button"
                    onClick={() => setInspectedQubit(null)}
                    className="text-sky-700 hover:underline cursor-pointer"
                  >
                    Hide bench
                  </button>
                </div>
              )}
              <BB84OpticalBench
                qubit={activeQubit}
                stage={isPrepareOrTransmit && inspectedQubit === null ? (step.photonStage ?? 'alice') : 'at_bob'}
                evePresent={eveMode !== 'off'}
                revealSecrets={revealSecrets}
              />
            </div>
          )}

          {/* Phase 3: Sifting Summary */}
          {step.phase === 'sift' && (
            <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-4 space-y-3 animate-step-in">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h4 className="text-sm font-semibold text-slate-900">
                  Sifted Key Extracted ({step.siftedIndices.length} bits)
                </h4>
                <span className="text-xs font-mono text-slate-500">
                  Only basis (+ / ×) announced publicly
                </span>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {step.siftedIndices.map((qi) => {
                  const q = step.qubits[qi];
                  return (
                    <div
                      key={qi}
                      className={`px-2.5 py-1.5 rounded-lg border font-mono text-xs tabular-nums ${
                        revealSecrets && q.isError
                          ? 'bg-rose-50 border-rose-300 text-rose-800'
                          : 'bg-white border-emerald-200 text-slate-800'
                      }`}
                    >
                      <span className="text-xs text-slate-400">q{qi}:</span>{' '}
                      <span className="font-semibold">
                        {revealSecrets ? q.bobBit : '•'}
                      </span>{' '}
                      <span className="text-slate-400">{q.aliceBasis}</span>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* Phase 4: Parameter Estimation & QBER Threshold Gauge */}
          {step.phase === 'estimate' && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 animate-step-in">
              {/* Sample comparison table */}
              <div className="rounded-xl border border-slate-200 bg-slate-50/60 p-4 space-y-3">
                <h4 className="text-sm font-semibold text-slate-900">
                  Publicly Revealed Sample ({step.sampleIndices.length} bits)
                </h4>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                  {step.sampleIndices.map((qi, si) => {
                    const q = step.qubits[qi];
                    const showOutcome = si < step.sampleTotal;
                    const isCurrentSample = step.activeQubitIndex === qi;
                    return (
                      <div
                        key={qi}
                        className={`rounded-lg border p-2.5 text-center font-mono ${
                          isCurrentSample ? 'ring-2 ring-sky-500 ' : ''
                        }${
                          !showOutcome
                            ? 'bg-indigo-50 border-indigo-200 text-indigo-900'
                            : q.isError
                              ? 'bg-rose-50 border-rose-400 text-rose-900'
                              : 'bg-emerald-50 border-emerald-300 text-emerald-900'
                        }`}
                      >
                        <div className="text-xs text-slate-500">q{qi}</div>
                        <div className="text-xs font-semibold mt-1">
                          {showOutcome ? `A:${q.aliceBit} · B:${q.bobBit}` : 'A:· · B:·'}
                        </div>
                        <div className="text-xs mt-1 font-semibold">
                          {!showOutcome ? 'PENDING' : q.isError ? 'MISMATCH' : 'MATCH'}
                        </div>
                      </div>
                    );
                  })}
                </div>
                <p className="text-xs text-slate-500">
                  These {step.sampleIndices.length} bits are discarded immediately so Eve gains zero
                  advantage on the remaining {step.reconcileIndices.length}-bit key.
                </p>
              </div>

              {/* QBER vs 11% Security Threshold */}
              <div className="rounded-xl border border-slate-200 bg-white p-4 space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <h4 className="text-sm font-semibold text-slate-900">
                    QBER Security Gauge
                  </h4>
                  {step.qberEstimate !== null && (
                    <span
                      className={`inline-flex items-center gap-1 text-xs font-semibold ${
                        step.aborted ? 'text-rose-700' : 'text-emerald-700'
                      }`}
                    >
                      {step.aborted ? (
                        <>
                          <ShieldAlert className="w-3.5 h-3.5" aria-hidden="true" />
                          ABORT (&gt;11%)
                        </>
                      ) : (
                        <>
                          <ShieldCheck className="w-3.5 h-3.5" aria-hidden="true" />
                          SAFE (≤11%)
                        </>
                      )}
                    </span>
                  )}
                </div>

                {/* Scale 0% -> 40% */}
                <div className="pt-2 space-y-1.5">
                  <div className="relative h-4 rounded-full bg-slate-100 overflow-hidden">
                    <div
                      className="absolute inset-y-0 left-0 bg-emerald-100"
                      style={{ width: `${(11 / 40) * 100}%` }}
                    />
                    <div
                      className="absolute inset-y-0 w-[2px] bg-slate-800 z-10"
                      style={{ left: `${(11 / 40) * 100}%` }}
                    />
                    {step.qberEstimate !== null && (
                      <div
                        className={`h-full transition-all duration-300 ${
                          step.aborted ? 'bg-rose-600' : 'bg-emerald-600'
                        }`}
                        style={{
                          width: `${Math.min(100, ((step.qberEstimate * 100) / 40) * 100)}%`,
                        }}
                      />
                    )}
                  </div>
                  <div className="flex justify-between text-xs font-mono text-slate-500">
                    <span>0%</span>
                    <span className="text-slate-900 font-semibold">11% Shor-Preskill</span>
                    <span>25% (Full Eve)</span>
                    <span>40%</span>
                  </div>
                </div>

                <div className="pt-1 flex items-baseline justify-between font-mono text-xs">
                  <span className="text-slate-500">Estimated QBER:</span>
                  <span
                    className={`text-lg font-bold tabular-nums ${
                      step.qberEstimate === null
                        ? 'text-slate-400'
                        : step.aborted
                          ? 'text-rose-700'
                          : 'text-emerald-700'
                    }`}
                  >
                    {step.qberEstimate === null ? '—' : `${(step.qberEstimate * 100).toFixed(1)}%`}
                  </span>
                </div>
              </div>
            </div>
          )}

          {/* Phase 5: Reconciliation Detail (Cascade or Winnow) */}
          {step.phase === 'reconcile' && step.reconcileDetail && (
            <div className="rounded-xl border border-slate-200 bg-slate-50/60 p-4 space-y-4 animate-step-in">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h4 className="text-sm font-semibold text-slate-900">
                    {step.reconcileDetail.mode === 'cascade'
                      ? 'Information Reconciliation · Cascade Parity Bisection'
                      : 'Information Reconciliation · Winnow Hamming(7,4)'}
                  </h4>
                  <p className="text-xs text-slate-500">
                    Leaked EC bits so far: {step.reconcileDetail.leakedBits}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() =>
                    onOpenStandaloneAlgorithm(
                      step.reconcileDetail!.mode === 'cascade' ? 'cascade' : 'winnow'
                    )
                  }
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-sky-700 hover:text-sky-900 cursor-pointer"
                >
                  <span>
                    Open full {step.reconcileDetail.mode === 'cascade' ? 'Cascade' : 'Winnow'} lab
                  </span>
                  <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                </button>
              </div>

              {step.reconcileDetail.mode === 'cascade' ? (
                <div className="space-y-3">
                  <div className="flex flex-wrap gap-2">
                    {step.reconcileDetail.blocks.map((blk) => {
                      const isActive = step.reconcileDetail!.mode === 'cascade' && step.reconcileDetail!.activeBlockIndex === blk.index;
                      return (
                        <div
                          key={blk.index}
                          className={`rounded-lg border p-3 flex-1 min-w-[200px] ${
                            blk.status === 'odd'
                              ? 'bg-rose-50 border-rose-400'
                              : blk.status === 'fixed'
                                ? 'bg-emerald-50 border-emerald-400'
                                : blk.status === 'match'
                                  ? 'bg-emerald-50/50 border-emerald-200'
                                  : isActive
                                    ? 'bg-sky-50 border-sky-400'
                                    : 'bg-white border-slate-200'
                          }`}
                        >
                          <div className="flex justify-between text-xs font-mono mb-2">
                            <span className="font-semibold text-slate-800">Block {blk.index + 1}</span>
                            <span className="font-semibold">
                              P_A={blk.pA ?? '·'} · P_B={blk.pB ?? '·'}
                            </span>
                          </div>
                          <div className="flex flex-wrap gap-1">
                            {Array.from({ length: blk.end - blk.start + 1 }, (_, offset) => {
                              const li = blk.start + offset;
                              const detail = step.reconcileDetail as Extract<typeof step.reconcileDetail, { mode: 'cascade' }>;
                              const inSearch =
                                detail.searchRange &&
                                li >= detail.searchRange[0] &&
                                li <= detail.searchRange[1];
                              const isFlipped = detail.flippedLocalIndex === li;

                              return (
                                <div
                                  key={li}
                                  className={`px-2 py-1 rounded border font-mono text-xs tabular-nums ${
                                    isFlipped
                                      ? 'bg-amber-100 border-amber-500 text-amber-950 font-semibold'
                                      : inSearch
                                        ? 'bg-sky-100 border-sky-400 text-sky-900 font-semibold'
                                        : 'bg-white border-slate-200 text-slate-800'
                                  }`}
                                >
                                  <div className="text-xs text-slate-400 leading-none">
                                    q{detail.rawIndices[li]}
                                  </div>
                                  <div>{revealSecrets ? detail.workingBitsBob[li] : '•'}</div>
                                </div>
                              );
                            })}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              ) : (
                <div className="space-y-3">
                  <div className="flex flex-wrap gap-1.5">
                    {step.reconcileDetail.workingBitsBob.map((bit, li) => {
                      const detail = step.reconcileDetail as Extract<typeof step.reconcileDetail, { mode: 'winnow' }>;
                      const blockPos = detail.blockIndices.indexOf(li);
                      const isInBlock = blockPos >= 0;
                      const isDropped = detail.discardedLocalIndices.includes(li);
                      const isFlipped = blockPos >= 0 && detail.flippedLocalPos === blockPos + 1;

                      return (
                        <div
                          key={li}
                          className={`min-w-[42px] px-2 py-1.5 rounded-lg border text-center font-mono tabular-nums ${
                            isDropped
                              ? 'bg-slate-100 border-slate-200 text-slate-400 line-through'
                              : isFlipped
                                ? 'bg-amber-100 border-amber-500 text-amber-950 font-semibold'
                                : isInBlock
                                  ? 'bg-white border-sky-300 text-slate-900'
                                  : 'bg-slate-50 border-slate-200 text-slate-600'
                          }`}
                        >
                          <div className="text-xs text-slate-400">
                            {isInBlock ? `#${blockPos + 1}` : `q${detail.rawIndices[li]}`}
                          </div>
                          <div className="text-xs font-semibold">
                            {revealSecrets ? bit : '•'}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                  <div className="text-xs font-mono text-slate-700 bg-white border border-slate-200 rounded-lg px-3 py-2 flex flex-wrap items-center justify-between gap-2">
                    <span>
                      S<sub>A</sub>=[{step.reconcileDetail.aliceSyndrome?.join('') ?? '···'}] · S
                      <sub>B</sub>=[{step.reconcileDetail.bobSyndrome?.join('') ?? '···'}] · S
                      <sub>d</sub>=[{step.reconcileDetail.diffSyndrome?.join('') ?? '···'}]
                    </span>
                    <span className="font-semibold text-sky-700">
                      Position: {step.reconcileDetail.diffDecimal ?? '—'}
                    </span>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Phase 6: Detailed Error Verification Walkthrough */}
          {step.phase === 'verify' && step.verifyState && (() => {
            const v = step.verifyState;
            const isCompare = v.stage === 'compare';
            const isMask = v.stage === 'mask';
            return (
              <div className="rounded-xl border border-slate-200 bg-slate-50/60 p-4 space-y-4 animate-step-in">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <h4 className="text-sm font-semibold text-slate-900">
                      Error Verification · Universal-2 Hash Tag Checksum
                    </h4>
                    <p className="text-xs text-slate-600 mt-0.5">
                      {isMask
                        ? 'Step 1 of 3: Share a public random binary mask m (0 key bits revealed).'
                        : isCompare
                          ? 'Step 3 of 3: Compare only the finished 1-bit tags publicly.'
                          : `Step 2 of 3: Multiply each key bit by m[i] and XOR locally (${(v.activeIndex ?? 0) + 1} / ${v.hashMask.length}).`}
                    </p>
                  </div>

                  <div className="flex items-center gap-2 font-mono text-xs tabular-nums">
                    <span
                      className={`px-2.5 py-1 rounded-md border ${
                        isCompare && !v.match
                          ? 'bg-rose-50 border-rose-300 text-rose-800 font-semibold'
                          : 'bg-white border-slate-200 text-slate-800'
                      }`}
                    >
                      {isCompare ? 'Tag' : 'Run'}<sub>A</sub> = <strong>{v.runningTagAlice}</strong>
                    </span>
                    <span className="text-slate-400">
                      {isCompare ? (v.match ? '=' : '≠') : 'vs'}
                    </span>
                    <span
                      className={`px-2.5 py-1 rounded-md border ${
                        isCompare && !v.match
                          ? 'bg-rose-50 border-rose-300 text-rose-800 font-semibold'
                          : 'bg-white border-slate-200 text-slate-800'
                      }`}
                    >
                      {isCompare ? 'Tag' : 'Run'}<sub>B</sub> = <strong>{v.runningTagBob}</strong>
                    </span>
                    {isCompare && (
                      <span
                        className={`inline-flex items-center gap-1 font-semibold ml-1 ${
                          v.match ? 'text-emerald-700' : 'text-rose-700'
                        }`}
                      >
                        {v.match ? (
                          <>
                            <Check className="w-4 h-4" aria-hidden="true" />
                            VERIFIED
                          </>
                        ) : (
                          <>
                            <AlertTriangle className="w-4 h-4" aria-hidden="true" />
                            MISMATCH
                          </>
                        )}
                      </span>
                    )}
                  </div>
                </div>

                {/* Aligned bit-by-bit hash computation strip */}
                <div className="overflow-x-auto subtle-scroll pb-1">
                  <div className="inline-flex flex-col gap-1.5 min-w-full font-mono text-center text-xs">
                    {/* Qubit labels */}
                    <div className="flex items-center gap-1.5">
                      <div className="w-[74px] shrink-0 sticky left-0 bg-slate-50 text-left font-sans font-medium text-slate-500 pr-2">
                        Bit
                      </div>
                      {v.rawIndices.map((qi, i) => (
                        <div
                          key={`vq-${i}`}
                          className={`w-10 shrink-0 py-0.5 rounded tabular-nums ${
                            v.activeIndex === i
                              ? 'bg-sky-700 text-white font-semibold'
                              : 'text-slate-500'
                          }`}
                        >
                          q{qi}
                        </div>
                      ))}
                    </div>

                    {/* Alice key bits */}
                    <div className="flex items-center gap-1.5">
                      <div className="w-[74px] shrink-0 sticky left-0 bg-slate-50 text-left font-sans font-semibold text-slate-800 pr-2">
                        Alice k<sub>A</sub>
                      </div>
                      {v.inputBitsAlice.map((b, i) => (
                        <div
                          key={`va-${i}`}
                          className={`w-10 shrink-0 py-1 rounded border tabular-nums ${
                            v.activeIndex === i
                              ? 'bg-sky-50 border-sky-500 text-sky-900 font-semibold'
                              : v.hashMask[i] === 1
                                ? 'bg-white border-slate-200 text-slate-900'
                                : 'bg-slate-100/70 border-slate-200/70 text-slate-400'
                          }`}
                        >
                          {revealSecrets ? b : '•'}
                        </div>
                      ))}
                    </div>

                    {/* Bob key bits */}
                    <div className="flex items-center gap-1.5">
                      <div className="w-[74px] shrink-0 sticky left-0 bg-slate-50 text-left font-sans font-semibold text-slate-800 pr-2">
                        Bob k<sub>B</sub>
                      </div>
                      {v.inputBitsBob.map((b, i) => {
                        const diff = b !== v.inputBitsAlice[i];
                        return (
                          <div
                            key={`vb-${i}`}
                            className={`w-10 shrink-0 py-1 rounded border tabular-nums ${
                              revealSecrets && diff
                                ? 'bg-rose-50 border-rose-400 text-rose-800 font-semibold'
                                : v.activeIndex === i
                                  ? 'bg-sky-50 border-sky-500 text-sky-900 font-semibold'
                                  : v.hashMask[i] === 1
                                    ? 'bg-white border-slate-200 text-slate-900'
                                    : 'bg-slate-100/70 border-slate-200/70 text-slate-400'
                            }`}
                          >
                            {revealSecrets ? b : '•'}
                          </div>
                        );
                      })}
                    </div>

                    {/* Public hash mask m */}
                    <div className="flex items-center gap-1.5">
                      <div className="w-[74px] shrink-0 sticky left-0 bg-slate-50 text-left font-sans font-medium text-sky-800 pr-2">
                        Mask m
                      </div>
                      {v.hashMask.map((m, i) => (
                        <div
                          key={`vm-${i}`}
                          className={`w-10 shrink-0 py-1 rounded border tabular-nums ${
                            v.activeIndex === i
                              ? 'bg-sky-700 border-sky-700 text-white font-semibold'
                              : m === 1
                                ? 'bg-sky-50 border-sky-200 text-sky-800 font-semibold'
                                : 'bg-white border-slate-200 text-slate-400'
                          }`}
                        >
                          {m}
                        </div>
                      ))}
                    </div>

                    {/* Contribution k_A · m */}
                    <div className="flex items-center gap-1.5">
                      <div className="w-[74px] shrink-0 sticky left-0 bg-slate-50 text-left font-sans font-medium text-slate-600 pr-2">
                        Term
                      </div>
                      {v.inputBitsAlice.map((b, i) => {
                        const processed = isCompare || (v.activeIndex !== null && i <= v.activeIndex);
                        const term = b & v.hashMask[i];
                        return (
                          <div
                            key={`vt-${i}`}
                            className={`w-10 shrink-0 py-1 rounded border tabular-nums ${
                              !processed
                                ? 'bg-white/50 border-dashed border-slate-200 text-slate-300'
                                : v.hashMask[i] === 0
                                  ? 'bg-slate-100 border-slate-200 text-slate-400'
                                  : v.activeIndex === i
                                    ? 'bg-amber-100 border-amber-400 text-amber-950 font-semibold'
                                    : 'bg-emerald-50/70 border-emerald-200 text-emerald-900 font-semibold'
                            }`}
                          >
                            {!processed ? '·' : v.hashMask[i] === 0 ? '—' : revealSecrets ? term : '•'}
                          </div>
                        );
                      })}
                    </div>
                  </div>
                </div>

                {/* Why this matters + real-world tag strength note */}
                <div className="rounded-lg border border-slate-200 bg-white px-3.5 py-2.5 text-xs text-slate-600 flex flex-wrap items-center justify-between gap-2">
                  <span>
                    <strong className="text-slate-800">Why verify?</strong> Parity checks in Cascade/Winnow can miss an even number of errors. Only the final tag leaves the device (1 bit leaked and subtracted in Phase 7).
                  </span>
                  <span className="font-mono text-slate-700 whitespace-nowrap">
                    Demo collision risk: 1/2 (real QKD: 32–64 bit tags → &le; 2<sup>-32</sup>)
                  </span>
                </div>
              </div>
            );
          })()}

          {/* Phase 7: Toeplitz Privacy Amplification Matrix + Ch. 6.3.1 Theorem 1 & Cachin Bound */}
          {(step.phase === 'amplify' || (step.phase === 'complete' && !step.aborted)) &&
            step.amplifyState && (() => {
              const amp = step.amplifyState;
              const isCachinMode = paMode === 'cachin';
              return (
                <div className="rounded-xl border border-slate-200 bg-slate-50/60 p-4 space-y-4 animate-step-in">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <h4 className="text-sm font-semibold text-slate-900 flex items-center gap-2">
                      <Lock className="w-4 h-4 text-emerald-700" aria-hidden="true" />
                      <span>
                        Privacy Amplification ·{' '}
                        {isCachinMode ? 'Theorem 1 + Cachin (Ch. 6.3.1)' : 'Standard LHL'} (
                        {amp.outputLength} × {amp.inputLength})
                      </span>
                    </h4>

                    <div className="flex flex-wrap items-center gap-2">
                      {/* Mode toggle */}
                      <div
                        className="inline-flex items-center p-0.5 bg-slate-200/70 rounded-lg text-xs"
                        role="group"
                        aria-label="Privacy amplification bound mode"
                      >
                        <button
                          type="button"
                          onClick={() => onChangePaMode('cachin')}
                          className={`px-2.5 py-1 rounded-md font-medium transition-colors cursor-pointer whitespace-nowrap ${
                            isCachinMode
                              ? 'bg-white text-slate-900 shadow-sm'
                              : 'text-slate-600 hover:text-slate-900'
                          }`}
                        >
                          Theorem 1 + Cachin
                        </button>
                        <button
                          type="button"
                          onClick={() => onChangePaMode('lhl')}
                          className={`px-2.5 py-1 rounded-md font-medium transition-colors cursor-pointer whitespace-nowrap ${
                            !isCachinMode
                              ? 'bg-white text-slate-900 shadow-sm'
                              : 'text-slate-600 hover:text-slate-900'
                          }`}
                        >
                          Standard LHL
                        </button>
                      </div>

                      {/* Security margin parameter s */}
                      {isCachinMode && (
                        <div className="inline-flex items-center gap-1 p-0.5 bg-slate-200/70 rounded-lg text-xs">
                          <span className="px-1.5 font-mono text-slate-600">s</span>
                          <button
                            type="button"
                            onClick={() => onChangePaSafetyS(Math.max(0.5, paSafetyS - 0.5))}
                            disabled={paSafetyS <= 0.5}
                            aria-label="Decrease safety parameter s"
                            className="p-1 rounded text-slate-700 hover:bg-white disabled:opacity-35 cursor-pointer"
                          >
                            <Minus className="w-3 h-3" aria-hidden="true" />
                          </button>
                          <span className="w-7 text-center font-mono font-semibold text-slate-900 tabular-nums">
                            {paSafetyS}
                          </span>
                          <button
                            type="button"
                            onClick={() => onChangePaSafetyS(Math.min(4, paSafetyS + 0.5))}
                            disabled={paSafetyS >= 4}
                            aria-label="Increase safety parameter s"
                            className="p-1 rounded text-slate-700 hover:bg-white disabled:opacity-35 cursor-pointer"
                          >
                            <Plus className="w-3 h-3" aria-hidden="true" />
                          </button>
                        </div>
                      )}

                      <button
                        type="button"
                        onClick={() => {
                          if (onOpenPrivacyAmpWithKey) {
                            onOpenPrivacyAmpWithKey({
                              inputBits: amp.inputBitsAlice,
                              initialRenyiH2: amp.initialRenyiH2,
                              leakedM: amp.leakedM,
                              safetyS: paSafetyS,
                              outputLengthK: amp.outputLength,
                            });
                          } else {
                            onOpenStandaloneAlgorithm('privacyamp');
                          }
                        }}
                        className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium text-sky-800 bg-sky-50 hover:bg-sky-100 border border-sky-200 rounded-lg transition-colors cursor-pointer whitespace-nowrap"
                      >
                        <span>Full Privacy Amp lab</span>
                        <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                      </button>
                    </div>
                  </div>

                  {/* Chapter 6.3.1 Cachin + Theorem 1 breakdown cards */}
                  <div className="grid grid-cols-2 lg:grid-cols-5 gap-2 font-mono text-xs tabular-nums">
                    <div className="rounded-lg border border-slate-200 bg-white px-3 py-2">
                      <div className="text-slate-500 font-sans">Rényi H₂(X|Z)</div>
                      <div className="text-sm font-bold text-slate-900 mt-0.5">
                        {amp.initialRenyiH2.toFixed(1)} bits
                      </div>
                    </div>
                    <div className="rounded-lg border border-slate-200 bg-white px-3 py-2">
                      <div className="text-slate-500 font-sans">Public |M| + (2s+2)</div>
                      <div className="text-sm font-bold text-amber-800 mt-0.5">
                        {amp.leakedM} + {(2 * amp.safetyS + 2).toFixed(0)}
                      </div>
                    </div>
                    <div
                      className={`rounded-lg border px-3 py-2 ${
                        amp.stage === 'cachin'
                          ? 'border-sky-400 bg-sky-50'
                          : 'border-slate-200 bg-white'
                      }`}
                    >
                      <div className="text-slate-500 font-sans">Cachin bound c</div>
                      <div className="text-sm font-bold text-sky-900 mt-0.5">
                        {amp.cachinBoundC.toFixed(1)} bits
                      </div>
                    </div>
                    <div
                      className={`rounded-lg border px-3 py-2 ${
                        amp.stage === 'theorem1'
                          ? 'border-emerald-400 bg-emerald-50'
                          : 'border-slate-200 bg-white'
                      }`}
                    >
                      <div className="text-slate-500 font-sans">Eve leak ≤ 2⁻ᵈ/ln 2</div>
                      <div
                        className={`text-sm font-bold mt-0.5 ${
                          amp.outputLength === 0
                            ? 'text-slate-500'
                            : amp.eveLeakBoundBits <= 0.5
                              ? 'text-emerald-700'
                              : 'text-rose-700'
                        }`}
                      >
                        {amp.outputLength === 0
                          ? '—'
                          : `${amp.eveLeakBoundBits.toFixed(3)} bits`}
                      </div>
                    </div>
                    <div className="rounded-lg border border-slate-200 bg-white px-3 py-2">
                      <div className="text-slate-500 font-sans">Confidence 1 − 2⁻ˢ</div>
                      <div className="text-sm font-bold text-slate-900 mt-0.5">
                        ≥ {amp.confidencePct.toFixed(1)}%
                      </div>
                    </div>
                  </div>

                  {/* Side-by-side length comparison note */}
                  <div className="rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-xs text-slate-600 flex flex-wrap items-center justify-between gap-2">
                    <span>
                      {isCachinMode ? (
                        <>
                          <strong className="text-slate-800">Active formula:</strong>{' '}
                          <span className="font-mono">
                            c = H₂ − |M| − 2s − 2 = {amp.rawCachinC.toFixed(1)} → k ={' '}
                            {amp.outputLength} bits
                          </span>
                          {amp.outputLength > 0 && (
                            <>
                              {' '}
                              (margin <span className="font-mono">d = {amp.marginD.toFixed(1)}</span>)
                            </>
                          )}
                        </>
                      ) : (
                        <>
                          <strong className="text-slate-800">Standard LHL:</strong>{' '}
                          <span className="font-mono">
                            ℓ = {amp.inputLength} − {amp.leakEC} − {amp.leakVer} −{' '}
                            {amp.eveEntropyBits} = {amp.lhlOutputLength} bits
                          </span>
                        </>
                      )}
                    </span>
                    <span className="font-mono text-slate-500 whitespace-nowrap">
                      Compare: Cachin = {amp.cachinOutputLength} bits · LHL = {amp.lhlOutputLength}{' '}
                      bits
                    </span>
                  </div>

                  {/* Toeplitz Matrix Multiplication */}
                  {amp.outputLength > 0 ? (
                    <div className="overflow-x-auto subtle-scroll pb-1">
                      <div className="inline-flex items-center gap-4 min-w-max">
                        {/* Toeplitz Matrix T */}
                        <div>
                          <div className="text-xs font-mono text-slate-500 text-center mb-1">
                            Toeplitz Matrix T ({amp.outputLength} × {amp.inputLength})
                          </div>
                          <div className="bg-white border border-slate-200 rounded-lg p-2 space-y-1">
                            {amp.toeplitzMatrix.map((row, r) => {
                              const active = amp.activeRow === r;
                              return (
                                <div
                                  key={r}
                                  className={`flex gap-1 px-1 py-0.5 rounded ${
                                    active ? 'bg-sky-100 ring-1 ring-sky-400' : ''
                                  }`}
                                >
                                  {row.map((val, c) => (
                                    <span
                                      key={c}
                                      className={`w-5 h-5 flex items-center justify-center rounded text-xs font-mono tabular-nums ${
                                        active && val === 1
                                          ? 'bg-sky-700 text-white font-semibold'
                                          : val === 1
                                            ? 'text-slate-900 font-semibold'
                                            : 'text-slate-300'
                                      }`}
                                    >
                                      {val}
                                    </span>
                                  ))}
                                </div>
                              );
                            })}
                          </div>
                        </div>

                        <span className="font-mono text-lg text-slate-400">×</span>

                        {/* Input vector K_rec */}
                        <div>
                          <div className="text-xs font-mono text-slate-500 text-center mb-1">
                            K<sub>rec</sub> ({amp.inputLength})
                          </div>
                          <div className="bg-white border border-slate-200 rounded-lg p-2 flex flex-wrap max-w-[140px] gap-1">
                            {amp.inputBitsAlice.map((b, c) => {
                              const used =
                                amp.activeRow !== null &&
                                amp.toeplitzMatrix[amp.activeRow]?.[c] === 1;
                              return (
                                <span
                                  key={c}
                                  className={`w-5 h-5 flex items-center justify-center rounded text-xs font-mono tabular-nums ${
                                    used
                                      ? 'bg-sky-100 text-sky-900 font-semibold border border-sky-300'
                                      : 'bg-slate-50 text-slate-600'
                                  }`}
                                >
                                  {revealSecrets ? b : '•'}
                                </span>
                              );
                            })}
                          </div>
                        </div>

                        <span className="font-mono text-lg text-slate-400">=</span>

                        {/* Output secret key vector */}
                        <div>
                          <div className="text-xs font-mono text-emerald-700 font-semibold text-center mb-1">
                            Secret Key ({amp.outputLength})
                          </div>
                          <div className="bg-emerald-50 border border-emerald-300 rounded-lg p-2 space-y-1">
                            {amp.outputBitsAlice.map((val, r) => (
                              <div
                                key={r}
                                className={`h-6 px-2.5 flex items-center justify-between gap-2 rounded font-mono text-xs tabular-nums ${
                                  amp.activeRow === r
                                    ? 'bg-emerald-700 text-white font-semibold'
                                    : val !== null
                                      ? 'bg-white text-emerald-900 font-semibold border border-emerald-200'
                                      : 'text-emerald-300'
                                }`}
                              >
                                <span className="text-xs opacity-75">s{r}</span>
                                <span>{val === null ? '·' : revealSecrets ? val : '•'}</span>
                              </div>
                            ))}
                          </div>
                        </div>
                      </div>
                    </div>
                  ) : (
                    <div className="rounded-lg border border-amber-200 bg-amber-50/70 px-3.5 py-3 text-xs text-amber-900">
                      With this small key size ({amp.inputLength} reconciled bits) and finite-size
                      penalty <span className="font-mono">2s + 2 = {2 * amp.safetyS + 2}</span>,
                      Cachin’s bound leaves <span className="font-mono">c = {amp.cachinBoundC.toFixed(1)}</span>{' '}
                      bits — not enough to certify a secret bit safely. Increase{' '}
                      <strong>Bits</strong> above, lower <strong className="font-mono">s</strong>,
                      or switch to <strong>Standard LHL</strong> to inspect the Toeplitz matrix.
                    </div>
                  )}
                </div>
              );
            })()}

          {/* Complete Summary Funnel */}
          {step.phase === 'complete' && (
            <div
              className={`rounded-xl border p-4 animate-step-in ${
                step.aborted
                  ? 'bg-rose-50 border-rose-300'
                  : 'bg-emerald-50/70 border-emerald-300'
              }`}
            >
              {step.aborted ? (
                <div className="flex items-start gap-3">
                  <ShieldAlert className="w-5 h-5 text-rose-700 shrink-0 mt-0.5" aria-hidden="true" />
                  <div>
                    <h4 className="text-sm font-semibold text-rose-900">
                      Session Aborted Safely — Eavesdropping Detected
                    </h4>
                    <p className="text-xs text-rose-800 mt-1">
                      Sample QBER reached {((step.qberEstimate ?? 0) * 100).toFixed(1)}% (above the
                      11% security limit). All key bits were discarded before use.
                    </p>
                  </div>
                </div>
              ) : (
                <div className="space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h4 className="text-sm font-semibold text-emerald-900 flex items-center gap-2">
                      <ShieldCheck className="w-4 h-4 text-emerald-700" aria-hidden="true" />
                      <span>BB84 Key Distillation Funnel</span>
                    </h4>
                    <span className="font-mono text-xs font-semibold text-emerald-800">
                      Secret key:{' '}
                      {revealSecrets
                        ? step.finalKeyAlice.join('') || 'empty'
                        : '•'.repeat(step.finalKeyAlice.length)}
                    </span>
                  </div>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 font-mono text-xs tabular-nums">
                    <div className="bg-white rounded-lg border border-emerald-200/80 p-2.5">
                      <div className="text-xs text-slate-500">1. Raw Photons</div>
                      <div className="text-base font-bold text-slate-900">{step.qubits.length}</div>
                    </div>
                    <div className="bg-white rounded-lg border border-emerald-200/80 p-2.5">
                      <div className="text-xs text-slate-500">2. After Sifting</div>
                      <div className="text-base font-bold text-slate-900">{step.siftedIndices.length}</div>
                    </div>
                    <div className="bg-white rounded-lg border border-emerald-200/80 p-2.5">
                      <div className="text-xs text-slate-500">3. After Sample</div>
                      <div className="text-base font-bold text-slate-900">{step.reconcileIndices.length}</div>
                    </div>
                    <div className="bg-emerald-700 text-white rounded-lg p-2.5">
                      <div className="text-xs text-emerald-100">4. Secret Key</div>
                      <div className="text-base font-bold">{step.finalKeyAlice.length} bits</div>
                    </div>
                  </div>
                </div>
              )}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
