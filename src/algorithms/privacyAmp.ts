export type PrivacyAmpStepKind =
  | 'prior'
  | 'shannon_vs_renyi'
  | 'spoiling'
  | 'cachin_bound'
  | 'hash_family'
  | 'theorem1'
  | 'toeplitz_row'
  | 'complete';

export interface DistributionOutcome {
  label: string;
  prob: number;
}

export interface PrivacyAmpStep {
  stepNumber: number;
  kind: PrivacyAmpStepKind;
  stageLabel: string;
  title: string;
  subtitle: string;
  explanation: string;
  formula?: string;
  formulaResult?: string;
  // Core parameters
  inputBits: number[];
  inputLength: number; // n
  initialRenyiH2: number; // H2(X | Z = z)
  initialShannonH: number; // H(X | Z = z)
  leakedM: number; // |M| from reconciliation
  confidenceParamS: number; // s in 1 - 2^-s
  confidencePct: number; // (1 - 2^-s) * 100
  epsilon: number; // ε in ε / 2^k -almost 2-universal
  log2Epsilon: number;
  cachinBoundC: number; // max(0, H2 - |M| - 2s - 2)
  rawCachinC: number; // signed H2 - |M| - 2s - 2
  outputLengthK: number; // k (clamped to <= n)
  effectiveOutput: number; // k - log2(ε)
  marginD: number; // c - (k - log2(ε))
  eveLeakBoundBits: number; // 2^(-marginD) / ln 2
  guaranteedEntropy: number; // max(0, (k - log2(ε)) - eveLeakBoundBits)
  // Visual helpers for Shannon vs Renyi & Spoiling Knowledge
  case1Dist: DistributionOutcome[];
  case1H: number;
  case1H2: number;
  case2Dist: DistributionOutcome[];
  case2H: number;
  case2H2: number;
  spoilingPrior: DistributionOutcome[];
  spoilingPriorH2: number;
  spoilingGivenZ1: DistributionOutcome[];
  spoilingGivenZ1H2: number;
  spoilingGivenZ0H2: number;
  // Toeplitz matrix state
  toeplitzMatrix: number[][];
  activeRow: number | null;
  outputBits: (number | null)[];
  seedBitsNeeded: number;
}

export interface PrivacyAmpConfig {
  inputBits: number[];
  initialRenyiH2: number; // H2(X | Z = z)
  leakedM: number; // |M|
  confidenceParamS: number; // s
  outputLengthK: number; // k
  epsilon: number; // ε >= 1
  seed?: number;
}

export interface PrivacyAmpPreset {
  id: string;
  name: string;
  description: string;
  config: PrivacyAmpConfig;
}

export function shannonEntropy(probs: number[]): number {
  let sum = 0;
  for (const p of probs) {
    if (p > 0) sum -= p * Math.log2(p);
  }
  return sum;
}

export function renyi2Entropy(probs: number[]): number {
  let sumSq = 0;
  for (const p of probs) {
    sumSq += p * p;
  }
  if (sumSq <= 0) return 0;
  return -Math.log2(sumSq);
}

export function computeTheorem1(params: {
  initialRenyiH2: number;
  leakedM: number;
  confidenceParamS: number;
  outputLengthK: number;
  epsilon: number;
}) {
  const { initialRenyiH2, leakedM, confidenceParamS, outputLengthK, epsilon } = params;
  const rawCachinC = initialRenyiH2 - leakedM - 2 * confidenceParamS - 2;
  const cachinBoundC = Math.max(0, rawCachinC);
  const log2Epsilon = Math.log2(Math.max(1, epsilon));
  const effectiveOutput = outputLengthK - log2Epsilon;
  const marginD = cachinBoundC - effectiveOutput;
  const eveLeakBoundBits = Math.pow(2, -marginD) / Math.LN2;
  const guaranteedEntropy = Math.max(0, effectiveOutput - eveLeakBoundBits);
  const confidencePct = (1 - Math.pow(2, -confidenceParamS)) * 100;
  return {
    rawCachinC,
    cachinBoundC,
    log2Epsilon,
    effectiveOutput,
    marginD,
    eveLeakBoundBits,
    guaranteedEntropy,
    confidencePct,
  };
}

function makeRng(seed: number) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 0xffffffff;
  };
}

export function buildToeplitzMatrix(rows: number, cols: number, seed: number): number[][] {
  if (rows <= 0 || cols <= 0) return [];
  const rng = makeRng(seed);
  const firstRow = Array.from({ length: cols }, () => (rng() < 0.5 ? 0 : 1));
  const firstCol = Array.from({ length: rows }, (_, r) =>
    r === 0 ? firstRow[0] : rng() < 0.5 ? 0 : 1
  );
  return Array.from({ length: rows }, (_, r) =>
    Array.from({ length: cols }, (_, c) => {
      if (c >= r) return firstRow[c - r];
      return firstCol[r - c];
    })
  );
}

export const PRIVACY_AMP_PRESETS: PrivacyAmpPreset[] = [
  {
    id: 'balanced-secure',
    name: 'Balanced (Strict Universal)',
    description:
      'Strong security margin with ε = 1 (pure Toeplitz hashing): Cachin leaves c = 7 bits and choosing k = 4 yields Eve leak ≤ 0.18 bits.',
    config: {
      inputBits: [1, 0, 1, 1, 0, 1, 0, 0, 1, 1, 0, 1],
      initialRenyiH2: 11.5,
      leakedM: 1,
      confidenceParamS: 1,
      outputLengthK: 4,
      epsilon: 1,
      seed: 631,
    },
  },
  {
    id: 'tight-margin',
    name: 'Tight Margin (Low s vs High k)',
    description:
      'Demonstrates what happens when k is pushed close to c: Eve’s leaked-information bound 2^(k−c)/ln 2 spikes sharply!',
    config: {
      inputBits: [0, 1, 1, 0, 1, 0, 1, 1, 0, 0, 1, 0],
      initialRenyiH2: 10.5,
      leakedM: 2,
      confidenceParamS: 1,
      outputLengthK: 4,
      epsilon: 1,
      seed: 2048,
    },
  },
  {
    id: 'almost-universal',
    name: 'Almost-Universal (ε = 2)',
    description:
      'Shows the Chapter 6.3.1 penalty log₂(ε) when using an ε/2^k-almost 2-universal hash family instead of a strictly universal one.',
    config: {
      inputBits: [1, 1, 0, 1, 0, 0, 1, 1, 1, 0, 1, 0],
      initialRenyiH2: 12,
      leakedM: 1,
      confidenceParamS: 1,
      outputLengthK: 4,
      epsilon: 2,
      seed: 9091,
    },
  },
];

export function runPrivacyAmpProtocol(config: PrivacyAmpConfig): PrivacyAmpStep[] {
  const { inputBits, initialRenyiH2, leakedM, confidenceParamS, epsilon } = config;
  const n = inputBits.length;
  const k = Math.max(0, Math.min(n, Math.round(config.outputLengthK)));
  const stats = computeTheorem1({
    initialRenyiH2,
    leakedM,
    confidenceParamS,
    outputLengthK: k,
    epsilon,
  });

  // Exact Shannon vs Rényi counterexample (4-bit space = 16 states)
  const M = 16;
  // Case 1: Eve deterministically knows 1 bit (uniform over 8 states)
  const case1Probs = Array.from({ length: M }, (_, i) => (i < 8 ? 1 / 8 : 0));
  const case1Dist: DistributionOutcome[] = [
    { label: '8 valid', prob: 1 / 8 },
    { label: '8 ruled out', prob: 0 },
  ];
  const case1H = shannonEntropy(case1Probs);
  const case1H2 = renyi2Entropy(case1Probs);

  // Case 2: Eve guesses exact X with prob 0.45, else uniform over remaining 15 states
  const pGuess = 0.45;
  const pRest = (1 - pGuess) / (M - 1);
  const case2Probs = Array.from({ length: M }, (_, i) => (i === 0 ? pGuess : pRest));
  const case2Dist: DistributionOutcome[] = [
    { label: 'Exact guess (1)', prob: pGuess },
    { label: 'Others (15 each)', prob: pRest },
  ];
  const case2H = shannonEntropy(case2Probs);
  const case2H2 = renyi2Entropy(case2Probs);

  // Exact Spoiling Knowledge example (4 states: 00, 01, 10, 11)
  const spoilProbs = [0.6, 0.4 / 3, 0.4 / 3, 0.4 / 3];
  const spoilingPrior: DistributionOutcome[] = [
    { label: '00', prob: 0.6 },
    { label: '01', prob: 0.4 / 3 },
    { label: '10', prob: 0.4 / 3 },
    { label: '11', prob: 0.4 / 3 },
  ];
  const spoilingPriorH2 = renyi2Entropy(spoilProbs);
  const spoilingGivenZ1: DistributionOutcome[] = [
    { label: '00', prob: 0 },
    { label: '01', prob: 1 / 3 },
    { label: '10', prob: 1 / 3 },
    { label: '11', prob: 1 / 3 },
  ];
  const spoilingGivenZ1H2 = renyi2Entropy([0, 1 / 3, 1 / 3, 1 / 3]);
  const spoilingGivenZ0H2 = 0;

  // Initial Shannon estimate (uniform upper bound on n bits vs skewed)
  const initialShannonH = Math.min(n, initialRenyiH2 + 0.5);

  const toeplitz = k > 0 ? buildToeplitzMatrix(k, n, config.seed ?? 631) : [];
  const seedBitsNeeded = k > 0 ? k + n - 1 : 0;
  const outputBits: (number | null)[] = Array(k).fill(null);

  const steps: PrivacyAmpStep[] = [];
  const push = (
    partial: Pick<
      PrivacyAmpStep,
      'kind' | 'stageLabel' | 'title' | 'subtitle' | 'explanation' | 'formula' | 'formulaResult' | 'activeRow'
    >
  ) => {
    steps.push({
      stepNumber: steps.length + 1,
      ...partial,
      inputBits: [...inputBits],
      inputLength: n,
      initialRenyiH2,
      initialShannonH,
      leakedM,
      confidenceParamS,
      confidencePct: stats.confidencePct,
      epsilon,
      log2Epsilon: stats.log2Epsilon,
      cachinBoundC: stats.cachinBoundC,
      rawCachinC: stats.rawCachinC,
      outputLengthK: k,
      effectiveOutput: stats.effectiveOutput,
      marginD: stats.marginD,
      eveLeakBoundBits: stats.eveLeakBoundBits,
      guaranteedEntropy: stats.guaranteedEntropy,
      case1Dist,
      case1H,
      case1H2,
      case2Dist,
      case2H,
      case2H2,
      spoilingPrior,
      spoilingPriorH2,
      spoilingGivenZ1,
      spoilingGivenZ1H2,
      spoilingGivenZ0H2,
      toeplitzMatrix: toeplitz.map((r) => [...r]),
      outputBits: [...outputBits],
      seedBitsNeeded,
    });
  };

  // Step 1: Prior reconciled key & H2
  push({
    kind: 'prior',
    stageLabel: '1. Prior Entropy',
    title: 'Step 1 · Reconciled Key & Eve’s Prior Knowledge',
    subtitle: `Claude and Dominique agree on X (${n} bits), while Eve holds Z`,
    explanation:
      'In Chapter 6 (Section 6.1 & 6.3.1), reconciliation has already produced a shared intermediate string X. Before shrinking X into a secret key K, we quantify Eve’s remaining uncertainty using order-2 Rényi entropy H₂(X | Z = z) = −log₂(Σ pᵢ²), NOT ordinary Shannon entropy.',
    formula: `H₂(X | Z = z) = ${initialRenyiH2.toFixed(2)} bits   (max possible = ${n} bits)`,
    formulaResult: `Reconciliation leaked |M| = ${leakedM} public bit${leakedM === 1 ? '' : 's'} (subtracted next)`,
    activeRow: null,
  });

  // Step 2: Shannon vs Renyi counterexample
  push({
    kind: 'shannon_vs_renyi',
    stageLabel: '2. Why Rényi H₂?',
    title: 'Step 2 · Why Shannon Entropy Fails (Case 1 vs. Case 2)',
    subtitle: 'Collision entropy H₂ penalizes spiky “lucky guess” distributions',
    explanation:
      'In a 16-state (4-bit) key, compare two distributions for Eve: Case 1 rules out half the keys uniformly (H = 3.00, H₂ = 3.00). Case 2 gives Eve a 45% chance of knowing the exact key! Shannon entropy still looks decent (H = 2.66), yet Rényi entropy plunges to H₂ = 2.13 — accurately warning us not to hash too aggressively.',
    formula: `Case 1: H=${case1H.toFixed(2)}, H₂=${case1H2.toFixed(2)}   ·   Case 2: H=${case2H.toFixed(2)}, H₂=${case2H2.toFixed(2)}`,
    formulaResult: 'H₂(X) ≤ H(X) always, with equality ONLY when uniform',
    activeRow: null,
  });

  // Step 3: Spoiling knowledge
  push({
    kind: 'spoiling',
    stageLabel: '3. Spoiling Knowledge',
    title: 'Step 3 · Counter-Intuitive Property: Spoiling Knowledge',
    subtitle: 'Giving Eve extra correlated info Z_extra can actually RAISE H₂!',
    explanation:
      'Unlike Shannon entropy, H₂(X | Z_extra) > H₂(X) can happen. For the skewed 2-bit key P = [0.60, 0.133, 0.133, 0.133], Eve starts with H₂(X) = 1.27 bits. If an oracle tells Eve Z_extra = 1 (“X is not 00”), her posterior becomes uniform over 3 keys — raising H₂ up to 1.58 bits! This makes estimating the tightest H₂ bound subtle in practice.',
    formula: `H₂(X) = ${spoilingPriorH2.toFixed(2)} bits   <   H₂(X | Z_extra = 1) = ${spoilingGivenZ1H2.toFixed(2)} bits`,
    formulaResult: 'Note: when Z_extra = 0 (“X = 00”), H₂ drops to 0.00 bits',
    activeRow: null,
  });

  // Step 4: Cachin's bound
  push({
    kind: 'cachin_bound',
    stageLabel: '4. Cachin Bound',
    title: 'Step 4 · Subtract Reconciliation Leakage (Cachin, 1997)',
    subtitle: `Account for |M| = ${leakedM} public bits with safety parameter s = ${confidenceParamS}`,
    explanation: `Cachin proved that disclosing |M| reconciliation bits reduces Eve’s Rényi entropy by at most |M| + 2s + 2 bits, holding with probability at least 1 − 2⁻ˢ. For s = ${confidenceParamS}, this bound holds with ${stats.confidencePct.toFixed(2)}% confidence — independent of how Eve attacked the quantum channel!`,
    formula: `c = H₂ − |M| − 2s − 2 = ${initialRenyiH2.toFixed(1)} − ${leakedM} − ${2 * confidenceParamS} − 2 = ${stats.rawCachinC.toFixed(2)} bits`,
    formulaResult:
      stats.rawCachinC > 0
        ? `Guaranteed H₂(X | Z′=zm) ≥ ${stats.cachinBoundC.toFixed(2)} bits (prob ≥ ${stats.confidencePct.toFixed(2)}%)`
        : 'Entropy exhausted! Increase H₂ or lower |M| / s',
    activeRow: null,
  });

  // Step 5: Universal hash family (Definition 2)
  push({
    kind: 'hash_family',
    stageLabel: '5. Hash Family',
    title: 'Step 5 · Pick an ε/2ᵏ-Almost 2-Universal Hash Function',
    subtitle: `Toeplitz matrix T (${k} × ${n}) · ε = ${epsilon} (penalty log₂ε = ${stats.log2Epsilon.toFixed(2)} bits)`,
    explanation:
      'By Definition 2, a hash family H is ε/2ᵏ-almost 2-universal if for any x₁ ≠ x₂, at most ε/2ᵏ of its functions collide on (x₁, x₂). Pure Toeplitz matrices over GF(2) achieve ε = 1 (strictly 2-universal) and only need k + n − 1 public random bits to specify the whole matrix!',
    formula: `Pr[h(x₁) = h(x₂)] ≤ ${epsilon} / 2^${k}   ·   seed needed = ${k} + ${n} − 1 = ${seedBitsNeeded} bits`,
    formulaResult:
      epsilon === 1
        ? 'Strictly 2-universal: zero ε-penalty (log₂1 = 0)'
        : `Almost-universal penalty: log₂(${epsilon}) = ${stats.log2Epsilon.toFixed(2)} bits`,
    activeRow: null,
  });

  // Step 6: Theorem 1 bound
  push({
    kind: 'theorem1',
    stageLabel: '6. Theorem 1',
    title: 'Step 6 · Apply Theorem 1 Security Guarantee',
    subtitle: `Security margin d = c − (k − log₂ε) = ${stats.marginD.toFixed(2)} bits`,
    explanation:
      'Theorem 1 (Bennett–Brassard–Crépeau–Maurer, generalized for ε ≥ 1) lower-bounds Eve’s remaining Shannon entropy on the final k-bit key K = h_U(X). The extra term 2^(−d) / ln 2 shrinks exponentially as soon as k stays below Cachin’s bound c.',
    formula: `H(K | U, Z′) ≥ (${k} − ${stats.log2Epsilon.toFixed(2)}) − 2^(−${stats.marginD.toFixed(2)}) / ln 2 = ${stats.guaranteedEntropy.toFixed(3)} bits`,
    formulaResult:
      stats.marginD > 0
        ? `Eve’s max knowledge on K: ≤ ${stats.eveLeakBoundBits.toFixed(4)} bits`
        : 'Warning: k − log₂ε ≥ c — shrink k to protect secrecy!',
    activeRow: null,
  });

  // Steps 7..(7+k-1): Row-by-row Toeplitz hashing
  for (let r = 0; r < k; r++) {
    let acc = 0;
    const picked: string[] = [];
    for (let c = 0; c < n; c++) {
      if (toeplitz[r][c] === 1) {
        acc ^= inputBits[c];
        picked.push(`x${c}`);
      }
    }
    outputBits[r] = acc;
    push({
      kind: 'toeplitz_row',
      stageLabel: '7. Hash Rows',
      title: `Step ${7 + r} · Compute Secret Bit s${r} (Row ${r + 1} of ${k})`,
      subtitle: `Dot product mod 2 of T[${r}] · X`,
      explanation: `Multiply Row ${r + 1} of the public Toeplitz matrix T by the reconciled key X modulo 2 (XOR every x_j where T[${r}][j] = 1). Even if Eve partially knew individual bits of X, XORing spreads that uncertainty across every output bit s${r}.`,
      formula: `s${r} = ${picked.length ? picked.join(' ⊕ ') : '0'} = ${acc}`,
      formulaResult: `Secret key so far: [${outputBits.map((b) => (b === null ? '·' : b)).join('')}]`,
      activeRow: r,
    });
  }

  // Final step: Complete
  const finalStr = outputBits.filter((b): b is number => b !== null).join('');
  push({
    kind: 'complete',
    stageLabel: '8. Final Key',
    title: k > 0 ? 'Privacy Amplification Complete · Secret Key Distilled' : 'Key Exhausted · Increase Entropy or Lower s',
    subtitle: `${n}-bit reconciled X → ${k}-bit secret key K (Eve ≤ ${stats.eveLeakBoundBits.toFixed(4)} bits)`,
    explanation:
      k > 0
        ? `Using a ${k} × ${n} Toeplitz matrix from an ε/2ᵏ-almost 2-universal family, Claude and Dominique compressed X into K = [${finalStr}]. By Cachin’s bound + Theorem 1, Eve has at most ${stats.eveLeakBoundBits.toFixed(4)} bits of Shannon information about K (with confidence ${stats.confidencePct.toFixed(2)}%).`
        : 'After subtracting |M| and Cachin’s safety margin 2s + 2, no bits remain. Try increasing H₂ or reducing |M|, s, or ε.',
    formula: `K = [${finalStr || 'empty'}]   ·   H(K | U, Z′) ≥ ${stats.guaranteedEntropy.toFixed(3)} / ${k} bits`,
    formulaResult: `Eve’s info ≤ ${stats.eveLeakBoundBits.toFixed(4)} bits · prob ≥ ${stats.confidencePct.toFixed(2)}%`,
    activeRow: null,
  });

  return steps;
}
