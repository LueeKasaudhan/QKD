import { AlertTriangle, Lock, Minus, Plus, ShieldCheck } from 'lucide-react';
import { PrivacyAmpConfig, PrivacyAmpPreset, PrivacyAmpStep } from '../algorithms/privacyAmp';

interface PrivacyAmpStageProps {
  step: PrivacyAmpStep;
  presets: PrivacyAmpPreset[];
  activePresetId: string;
  config: PrivacyAmpConfig;
  onSelectPreset: (id: string) => void;
  onUpdateConfig: (patch: Partial<PrivacyAmpConfig>) => void;
}

function StepperControl({
  label,
  value,
  min,
  max,
  step = 1,
  onChange,
  suffix = '',
}: {
  label: string;
  value: number;
  min: number;
  max: number;
  step?: number;
  onChange: (next: number) => void;
  suffix?: string;
}) {
  return (
    <div className="inline-flex items-center gap-1 p-1 bg-slate-200/60 rounded-lg">
      <span className="px-2 text-xs font-medium text-slate-600">{label}</span>
      <button
        type="button"
        disabled={value <= min}
        onClick={() => onChange(Math.max(min, Number((value - step).toFixed(1))))}
        className="w-7 h-7 inline-flex items-center justify-center rounded-md bg-white/80 hover:bg-white text-slate-700 disabled:opacity-35 disabled:cursor-not-allowed cursor-pointer"
        aria-label={`Decrease ${label}`}
      >
        <Minus className="w-3.5 h-3.5" aria-hidden="true" />
      </button>
      <span className="px-2 min-w-[44px] text-center text-xs font-mono font-semibold tabular-nums text-slate-900">
        {value}
        {suffix}
      </span>
      <button
        type="button"
        disabled={value >= max}
        onClick={() => onChange(Math.min(max, Number((value + step).toFixed(1))))}
        className="w-7 h-7 inline-flex items-center justify-center rounded-md bg-white/80 hover:bg-white text-slate-700 disabled:opacity-35 disabled:cursor-not-allowed cursor-pointer"
        aria-label={`Increase ${label}`}
      >
        <Plus className="w-3.5 h-3.5" aria-hidden="true" />
      </button>
    </div>
  );
}

export function PrivacyAmpStage({
  step,
  presets,
  activePresetId,
  config,
  onSelectPreset,
  onUpdateConfig,
}: PrivacyAmpStageProps) {
  const isSecure = step.marginD > 0 && step.outputLengthK > 0;
  const maxBar = Math.max(step.inputLength, step.initialRenyiH2, 1);

  return (
    <div className="space-y-4">
      {/* Presets & Interactive Parameter Controls */}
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
          <StepperControl
            label="H₂"
            value={config.initialRenyiH2}
            min={4}
            max={step.inputLength}
            step={0.5}
            onChange={(v) => onUpdateConfig({ initialRenyiH2: v })}
          />
          <StepperControl
            label="|M|"
            value={config.leakedM}
            min={0}
            max={8}
            step={1}
            onChange={(v) => onUpdateConfig({ leakedM: v })}
          />
          <StepperControl
            label="s"
            value={config.confidenceParamS}
            min={0}
            max={4}
            step={1}
            onChange={(v) => onUpdateConfig({ confidenceParamS: v })}
          />
          <StepperControl
            label="k"
            value={config.outputLengthK}
            min={0}
            max={8}
            step={1}
            onChange={(v) => onUpdateConfig({ outputLengthK: v })}
          />
          <div className="inline-flex items-center gap-1 p-1 bg-slate-200/60 rounded-lg">
            <span className="px-2 text-xs font-medium text-slate-600">ε</span>
            {[1, 2, 4].map((eps) => (
              <button
                key={eps}
                type="button"
                onClick={() => onUpdateConfig({ epsilon: eps })}
                className={`px-2 py-1 text-xs font-mono rounded-md cursor-pointer ${
                  config.epsilon === eps
                    ? 'bg-white text-slate-900 font-semibold shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {eps}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Main Visual Canvas */}
      <div className="bg-white border border-slate-200 rounded-xl p-5 sm:p-6 space-y-6 overflow-hidden">
        {/* Stage pipeline indicator */}
        <div className="flex items-center gap-1.5 overflow-x-auto subtle-scroll pb-2 border-b border-slate-100 text-xs">
          {[
            '1. Prior Entropy',
            '2. Why Rényi H₂?',
            '3. Spoiling Knowledge',
            '4. Cachin Bound',
            '5. Hash Family',
            '6. Theorem 1',
            '7. Hash Rows',
            '8. Final Key',
          ].map((lbl) => {
            const active = step.stageLabel === lbl;
            return (
              <span
                key={lbl}
                className={`px-2.5 py-1 rounded-md whitespace-nowrap shrink-0 ${
                  active
                    ? 'bg-sky-50 text-sky-800 font-semibold border border-sky-200'
                    : 'text-slate-400'
                }`}
              >
                {lbl}
              </span>
            );
          })}
        </div>

        {/* Always-visible live Entropy Budget Bar */}
        <section className="space-y-3">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <h3 className="text-sm font-semibold text-slate-900">
              Rényi Entropy Budget (Theorem 1 + Cachin)
            </h3>
            <span
              className={`inline-flex items-center gap-1.5 text-xs font-semibold ${
                isSecure ? 'text-emerald-700' : 'text-rose-700'
              }`}
            >
              {isSecure ? (
                <>
                  <ShieldCheck className="w-4 h-4" aria-hidden="true" />
                  <span>
                    Margin d = {step.marginD.toFixed(2)} bits · Eve ≤ {step.eveLeakBoundBits.toFixed(4)} bits
                  </span>
                </>
              ) : (
                <>
                  <AlertTriangle className="w-4 h-4" aria-hidden="true" />
                  <span>
                    Margin d = {step.marginD.toFixed(2)} bits — lower k or raise H₂
                  </span>
                </>
              )}
            </span>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5 font-mono text-xs tabular-nums">
            <div className="rounded-lg border border-slate-200 bg-slate-50/70 p-2.5">
              <div className="text-slate-500">Input X (n)</div>
              <div className="text-base font-bold text-slate-900 mt-0.5">{step.inputLength} bits</div>
            </div>
            <div className="rounded-lg border border-sky-200 bg-sky-50/70 p-2.5">
              <div className="text-sky-700">Prior H₂(X|Z)</div>
              <div className="text-base font-bold text-sky-900 mt-0.5">
                {step.initialRenyiH2.toFixed(1)}
              </div>
            </div>
            <div className="rounded-lg border border-amber-200 bg-amber-50/70 p-2.5">
              <div className="text-amber-800">Cachin Cost</div>
              <div className="text-base font-bold text-amber-950 mt-0.5">
                −{(step.leakedM + 2 * step.confidenceParamS + 2)}
              </div>
            </div>
            <div className="rounded-lg border border-slate-200 bg-white p-2.5">
              <div className="text-slate-500">Bound c</div>
              <div className="text-base font-bold text-slate-900 mt-0.5">
                {step.cachinBoundC.toFixed(1)}
              </div>
            </div>
            <div
              className={`rounded-lg border p-2.5 ${
                isSecure
                  ? 'border-emerald-300 bg-emerald-50 text-emerald-900'
                  : 'border-rose-300 bg-rose-50 text-rose-900'
              }`}
            >
              <div className="opacity-80">Secret k (eff.)</div>
              <div className="text-base font-bold mt-0.5">
                {step.outputLengthK} ({step.effectiveOutput.toFixed(1)})
              </div>
            </div>
          </div>

          {/* Stacked visual bar */}
          <div className="space-y-1.5">
            <div className="h-4 rounded-full bg-slate-100 overflow-hidden flex">
              <div
                className="bg-emerald-600 transition-all duration-300"
                style={{ width: `${Math.min(100, (step.outputLengthK / maxBar) * 100)}%` }}
                title={`Output secret key k = ${step.outputLengthK}`}
              />
              <div
                className="bg-sky-300 transition-all duration-300"
                style={{
                  width: `${Math.max(0, ((step.cachinBoundC - step.outputLengthK) / maxBar) * 100)}%`,
                }}
                title={`Security margin d = ${step.marginD.toFixed(2)}`}
              />
              <div
                className="bg-amber-400 transition-all duration-300"
                style={{
                  width: `${Math.max(0, ((step.leakedM + 2 * step.confidenceParamS + 2) / maxBar) * 100)}%`,
                }}
                title="Cachin leakage deduction |M| + 2s + 2"
              />
            </div>
            <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-600">
              <span className="inline-flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-sm bg-emerald-600" aria-hidden="true" />
                Secret key k
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-sm bg-sky-300" aria-hidden="true" />
                Safety margin (c − k)
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-sm bg-amber-400" aria-hidden="true" />
                Cachin cost (|M| + 2s + 2)
              </span>
            </div>
          </div>
        </section>

        {/* Step-specific Interactive Panel */}
        <section className="pt-5 border-t border-slate-100 animate-step-in" key={step.stepNumber}>
          {/* 1. Prior Reconciled Key */}
          {step.kind === 'prior' && (
            <div className="space-y-3">
              <h4 className="text-sm font-semibold text-slate-900">
                Intermediate Reconciled Key X ({step.inputLength} bits)
              </h4>
              <div className="flex flex-wrap gap-1.5 font-mono text-xs tabular-nums">
                {step.inputBits.map((b, i) => (
                  <div
                    key={i}
                    className="w-10 py-1.5 rounded-lg border border-slate-200 bg-slate-50 text-center"
                  >
                    <div className="text-slate-400">x{i}</div>
                    <div className="text-sm font-semibold text-slate-900 mt-0.5">{b}</div>
                  </div>
                ))}
              </div>
              <p className="text-xs text-slate-600">
                Both Claude and Dominique already agree on X after reconciliation. Next we inspect
                why order-2 Rényi entropy H₂ protects against rare “lucky guess” leaks better than
                ordinary Shannon entropy.
              </p>
            </div>
          )}

          {/* 2. Shannon vs Renyi Counterexample */}
          {step.kind === 'shannon_vs_renyi' && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-4 space-y-3">
                <div className="flex items-baseline justify-between gap-2">
                  <h4 className="text-sm font-semibold text-slate-900">
                    Case 1 · Deterministic 1-bit Leak
                  </h4>
                  <span className="text-xs font-mono text-emerald-700 font-semibold">Safe</span>
                </div>
                <div className="space-y-2 text-xs font-mono">
                  {step.case1Dist.map((d) => (
                    <div key={d.label} className="space-y-1">
                      <div className="flex justify-between text-slate-600">
                        <span>{d.label}</span>
                        <span>{(d.prob * 100).toFixed(1)}%</span>
                      </div>
                      <div className="h-2.5 rounded-full bg-slate-200/70 overflow-hidden">
                        <div
                          className="h-full bg-emerald-600"
                          style={{ width: `${d.prob * 100}%` }}
                        />
                      </div>
                    </div>
                  ))}
                </div>
                <div className="pt-2 border-t border-slate-200/80 flex justify-between font-mono text-xs">
                  <span>Shannon H = <strong>{step.case1H.toFixed(2)}</strong></span>
                  <span>Rényi H₂ = <strong>{step.case1H2.toFixed(2)}</strong></span>
                </div>
              </div>

              <div className="rounded-xl border border-amber-300 bg-amber-50/50 p-4 space-y-3">
                <div className="flex items-baseline justify-between gap-2">
                  <h4 className="text-sm font-semibold text-amber-950">
                    Case 2 · Lucky-Guess Leak (45% Exact!)
                  </h4>
                  <span className="text-xs font-mono text-rose-700 font-semibold">Trap!</span>
                </div>
                <div className="space-y-2 text-xs font-mono">
                  {step.case2Dist.map((d) => (
                    <div key={d.label} className="space-y-1">
                      <div className="flex justify-between text-slate-700">
                        <span>{d.label}</span>
                        <span>{(d.prob * 100).toFixed(1)}%</span>
                      </div>
                      <div className="h-2.5 rounded-full bg-amber-200/60 overflow-hidden">
                        <div
                          className="h-full bg-rose-600"
                          style={{ width: `${d.prob * 100}%` }}
                        />
                      </div>
                    </div>
                  ))}
                </div>
                <div className="pt-2 border-t border-amber-200 flex justify-between font-mono text-xs">
                  <span>Shannon H = <strong>{step.case2H.toFixed(2)}</strong></span>
                  <span className="text-rose-800 font-semibold">
                    Rényi H₂ = <strong>{step.case2H2.toFixed(2)}</strong>
                  </span>
                </div>
              </div>
            </div>
          )}

          {/* 3. Spoiling Knowledge */}
          {step.kind === 'spoiling' && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-4 space-y-3">
                <h4 className="text-sm font-semibold text-slate-900">
                  Without Extra Hint (Prior X)
                </h4>
                <div className="space-y-1.5 text-xs font-mono">
                  {step.spoilingPrior.map((d) => (
                    <div key={d.label} className="flex items-center gap-2">
                      <span className="w-8 text-slate-600">{d.label}</span>
                      <div className="flex-1 h-3 rounded-full bg-slate-200/70 overflow-hidden">
                        <div
                          className="h-full bg-slate-600"
                          style={{ width: `${d.prob * 100}%` }}
                        />
                      </div>
                      <span className="w-12 text-right tabular-nums text-slate-700">
                        {(d.prob * 100).toFixed(1)}%
                      </span>
                    </div>
                  ))}
                </div>
                <div className="pt-2 border-t border-slate-200 font-mono text-xs">
                  H₂(X) = <strong>{step.spoilingPriorH2.toFixed(3)} bits</strong>
                </div>
              </div>

              <div className="rounded-xl border border-sky-200 bg-sky-50/60 p-4 space-y-3">
                <h4 className="text-sm font-semibold text-sky-950">
                  After Oracle Hint Z_extra = 1 (“X ≠ 00”)
                </h4>
                <div className="space-y-1.5 text-xs font-mono">
                  {step.spoilingGivenZ1.map((d) => (
                    <div key={d.label} className="flex items-center gap-2">
                      <span className="w-8 text-slate-600">{d.label}</span>
                      <div className="flex-1 h-3 rounded-full bg-sky-100 overflow-hidden">
                        <div
                          className="h-full bg-sky-700"
                          style={{ width: `${d.prob * 100}%` }}
                        />
                      </div>
                      <span className="w-12 text-right tabular-nums text-slate-700">
                        {(d.prob * 100).toFixed(1)}%
                      </span>
                    </div>
                  ))}
                </div>
                <div className="pt-2 border-t border-sky-200 font-mono text-xs text-sky-900">
                  H₂(X | Z_extra=1) = <strong>{step.spoilingGivenZ1H2.toFixed(3)} bits</strong>{' '}
                  <span className="text-emerald-700 font-semibold">
                    (+{(step.spoilingGivenZ1H2 - step.spoilingPriorH2).toFixed(3)} higher!)
                  </span>
                </div>
              </div>
            </div>
          )}

          {/* 4. Cachin's Bound */}
          {step.kind === 'cachin_bound' && (
            <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-4 space-y-4">
              <h4 className="text-sm font-semibold text-slate-900">
                Cachin’s Reconciliation Leakage Bound (Independent of Quantum Attack)
              </h4>
              <div className="grid grid-cols-1 sm:grid-cols-4 gap-3 font-mono text-xs tabular-nums">
                <div className="rounded-lg bg-white border border-slate-200 p-3">
                  <div className="text-slate-500">Prior H₂(X|Z)</div>
                  <div className="text-lg font-bold text-slate-900 mt-1">
                    {step.initialRenyiH2.toFixed(1)}
                  </div>
                </div>
                <div className="rounded-lg bg-white border border-amber-200 p-3">
                  <div className="text-amber-700">− Public |M|</div>
                  <div className="text-lg font-bold text-amber-800 mt-1">−{step.leakedM}</div>
                </div>
                <div className="rounded-lg bg-white border border-amber-200 p-3">
                  <div className="text-amber-700">− Safety (2s + 2)</div>
                  <div className="text-lg font-bold text-amber-800 mt-1">
                    −{2 * step.confidenceParamS + 2}
                  </div>
                </div>
                <div className="rounded-lg bg-emerald-700 text-white p-3">
                  <div className="text-emerald-100">= Guaranteed c</div>
                  <div className="text-lg font-bold mt-1">{step.cachinBoundC.toFixed(1)} bits</div>
                </div>
              </div>
              <p className="text-xs text-slate-600">
                Confidence level: <strong>1 − 2⁻{step.confidenceParamS} = {step.confidencePct.toFixed(2)}%</strong>.
                Try changing <strong>|M|</strong> or <strong>s</strong> in the toolbar above to see
                how reconciliation overhead shrinks your usable key budget.
              </p>
            </div>
          )}

          {/* 5. Hash Family & Definition 2 */}
          {step.kind === 'hash_family' && (
            <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-4 space-y-3">
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <h4 className="text-sm font-semibold text-slate-900">
                  Definition 2 · ε/2ᵏ-Almost 2-Universal Hash Family
                </h4>
                <span className="font-mono text-xs text-slate-600">
                  Pr[h(x₁) = h(x₂)] ≤ {step.epsilon} / 2<sup>{step.outputLengthK}</sup>
                </span>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 font-mono text-xs tabular-nums">
                <div className="rounded-lg bg-white border border-slate-200 p-3">
                  <div className="text-slate-500">Matrix Shape (T)</div>
                  <div className="text-base font-bold text-slate-900 mt-1">
                    {step.outputLengthK} × {step.inputLength}
                  </div>
                </div>
                <div className="rounded-lg bg-white border border-slate-200 p-3">
                  <div className="text-slate-500">Public Seed Needed</div>
                  <div className="text-base font-bold text-slate-900 mt-1">
                    {step.seedBitsNeeded} bits
                  </div>
                </div>
                <div className="rounded-lg bg-white border border-sky-200 p-3">
                  <div className="text-sky-700">Penalty log₂(ε)</div>
                  <div className="text-base font-bold text-sky-900 mt-1">
                    −{step.log2Epsilon.toFixed(2)} bits
                  </div>
                </div>
              </div>
              <p className="text-xs text-slate-600">
                Toeplitz matrices stay constant along every diagonal, so Alice only sends{' '}
                <strong>k + n − 1 = {step.seedBitsNeeded}</strong> random bits instead of{' '}
                <strong>k × n = {step.outputLengthK * step.inputLength}</strong> bits.
              </p>
            </div>
          )}

          {/* 6. Theorem 1 Bound */}
          {step.kind === 'theorem1' && (
            <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-4 space-y-4">
              <h4 className="text-sm font-semibold text-slate-900">
                Theorem 1 · Exponential Privacy Amplification Bound
              </h4>
              <div className="bg-white border border-slate-200 rounded-lg p-3.5 font-mono text-xs text-slate-900 overflow-x-auto">
                H(K | U, Z′ = zm) ≥ (k − log₂ε) − 2<sup>(k − log₂ε) − c</sup> / ln 2
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 font-mono text-xs tabular-nums">
                <div className="rounded-lg bg-white border border-slate-200 p-3">
                  <div className="text-slate-500">Margin d = c − (k − log₂ε)</div>
                  <div className={`text-lg font-bold mt-1 ${isSecure ? 'text-emerald-700' : 'text-rose-700'}`}>
                    {step.marginD.toFixed(2)} bits
                  </div>
                </div>
                <div className="rounded-lg bg-white border border-slate-200 p-3">
                  <div className="text-slate-500">Eve Info Upper Bound</div>
                  <div className={`text-lg font-bold mt-1 ${isSecure ? 'text-emerald-700' : 'text-rose-700'}`}>
                    ≤ {step.eveLeakBoundBits.toFixed(4)} bits
                  </div>
                </div>
                <div className="rounded-lg bg-emerald-700 text-white p-3">
                  <div className="text-emerald-100">Guaranteed H(K|U,Z′)</div>
                  <div className="text-lg font-bold mt-1">
                    {step.guaranteedEntropy.toFixed(3)} bits
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* 7 & 8. Toeplitz Hashing Matrix */}
          {(step.kind === 'toeplitz_row' || step.kind === 'complete') && (
            <div className="rounded-xl border border-slate-200 bg-slate-50/60 p-4 space-y-4">
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <h4 className="text-sm font-semibold text-slate-900 flex items-center gap-2">
                  <Lock className="w-4 h-4 text-emerald-700" aria-hidden="true" />
                  <span>
                    Toeplitz Hashing · K = T · X mod 2 ({step.outputLengthK} × {step.inputLength})
                  </span>
                </h4>
                <span className="text-xs font-mono text-slate-500">
                  Confidence ≥ {step.confidencePct.toFixed(2)}%
                </span>
              </div>

              {step.outputLengthK === 0 ? (
                <p className="text-sm text-rose-700">
                  No secret bits selected (k = 0). Increase k or H₂ in the toolbar above.
                </p>
              ) : (
                <div className="overflow-x-auto subtle-scroll pb-1">
                  <div className="inline-flex items-center gap-4 min-w-max">
                    <div>
                      <div className="text-xs font-mono text-slate-500 text-center mb-1">
                        Matrix T
                      </div>
                      <div className="bg-white border border-slate-200 rounded-lg p-2 space-y-1">
                        {step.toeplitzMatrix.map((row, r) => {
                          const active = step.activeRow === r;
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

                    <div>
                      <div className="text-xs font-mono text-slate-500 text-center mb-1">
                        X ({step.inputLength})
                      </div>
                      <div className="bg-white border border-slate-200 rounded-lg p-2 flex flex-wrap max-w-[140px] gap-1">
                        {step.inputBits.map((b, c) => {
                          const used =
                            step.activeRow !== null &&
                            step.toeplitzMatrix[step.activeRow][c] === 1;
                          return (
                            <span
                              key={c}
                              className={`w-5 h-5 flex items-center justify-center rounded text-xs font-mono tabular-nums ${
                                used
                                  ? 'bg-sky-100 text-sky-900 font-semibold border border-sky-300'
                                  : 'bg-slate-50 text-slate-600'
                              }`}
                            >
                              {b}
                            </span>
                          );
                        })}
                      </div>
                    </div>

                    <span className="font-mono text-lg text-slate-400">=</span>

                    <div>
                      <div className="text-xs font-mono text-emerald-700 font-semibold text-center mb-1">
                        Secret Key K ({step.outputLengthK})
                      </div>
                      <div className="bg-emerald-50 border border-emerald-300 rounded-lg p-2 space-y-1">
                        {step.outputBits.map((val, r) => (
                          <div
                            key={r}
                            className={`h-6 px-2.5 flex items-center justify-between gap-2 rounded font-mono text-xs tabular-nums ${
                              step.activeRow === r
                                ? 'bg-emerald-700 text-white font-semibold'
                                : val !== null
                                  ? 'bg-white text-emerald-900 font-semibold border border-emerald-200'
                                  : 'text-emerald-300'
                            }`}
                          >
                            <span className="opacity-75">s{r}</span>
                            <span>{val === null ? '·' : val}</span>
                          </div>
                        ))}
                      </div>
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
