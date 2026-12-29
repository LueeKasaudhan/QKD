import { computeTheorem1 } from './privacyAmp';
import { HAMMING_H } from './winnow';

export type Basis = '+' | '×';
export type EveMode = 'off' | 'half' | 'full';
export type ReconcileMethod = 'cascade' | 'winnow';
export type PrivacyAmpMode = 'lhl' | 'cachin';

export type BB84Phase =
  | 'prepare'
  | 'transmit'
  | 'sift'
  | 'estimate'
  | 'reconcile'
  | 'verify'
  | 'amplify'
  | 'complete';

export interface BB84Qubit {
  index: number;
  aliceBit: 0 | 1;
  aliceBasis: Basis;
  aliceAngle: number; // 0 (↑), 90 (→), 45 (↗), 135 (↘)
  eveIntercepted: boolean;
  eveBasis: Basis | null;
  eveBit: (0 | 1) | null;
  eveAngle: number | null;
  eveDisturbed: boolean; // Eve measured in wrong basis and flipped polarization state
  channelNoiseFlip: boolean;
  bobBasis: Basis;
  bobBit: 0 | 1;
  bobAngle: number;
  basisMatch: boolean;
  isSample: boolean;
  isError: boolean; // aliceBit !== bobBit
  reconcileFlipped: boolean;
  discardedInWinnow: boolean;
}

export interface BB84ReconcileCascadeState {
  mode: 'cascade';
  workingBitsAlice: number[];
  workingBitsBob: number[];
  rawIndices: number[]; // maps local 0..m-1 to original qubit index
  blocks: { index: number; start: number; end: number; pA: number | null; pB: number | null; status: 'pending' | 'match' | 'odd' | 'fixed' }[];
  activeBlockIndex: number;
  searchRange?: [number, number];
  leftRange?: [number, number];
  rightRange?: [number, number];
  flippedLocalIndex?: number;
  leakedBits: number;
}

export interface BB84ReconcileWinnowState {
  mode: 'winnow';
  workingBitsAlice: number[];
  workingBitsBob: number[];
  rawIndices: number[];
  blockIndices: number[]; // first up to 7 local indices processed by Hamming(7,4)
  aliceSyndrome: [number, number, number] | null;
  bobSyndrome: [number, number, number] | null;
  diffSyndrome: [number, number, number] | null;
  diffDecimal: number | null;
  flippedLocalPos: number | null; // 1-indexed inside the 7-bit block
  discardedLocalIndices: number[]; // indices in workingBits marked dropped
  leakedBits: number;
  extraParityChecked: boolean;
}

export type BB84ReconcileDetail = BB84ReconcileCascadeState | BB84ReconcileWinnowState;

export interface BB84VerifyState {
  stage: 'mask' | 'compute' | 'compare';
  hashMask: number[];
  inputBitsAlice: number[];
  inputBitsBob: number[];
  rawIndices: number[];
  activeIndex: number | null;
  runningTagAlice: number;
  runningTagBob: number;
  aliceTag: number;
  bobTag: number;
  match: boolean;
  leakedBits: number;
  failureProbability: string;
}

export interface BB84AmplifyState {
  stage: 'cachin' | 'theorem1' | 'toeplitz' | 'done';
  paMode: PrivacyAmpMode;
  safetyS: number;
  inputLength: number;
  leakEC: number; // residual leaked bits after any bit discarding
  leakVer: number;
  leakedM: number; // |M| = leakEC + leakVer
  eveEntropyBits: number; // ceil(n * h(QBER))
  initialRenyiH2: number; // H2(X|Z=z) ≈ n - eveEntropyBits
  rawCachinC: number; // H2 - |M| - 2s - 2
  cachinBoundC: number; // max(0, rawCachinC)
  marginD: number; // c - k (for ε=1)
  eveLeakBoundBits: number; // 2^(-d) / ln 2
  guaranteedEntropy: number; // max(0, k - 2^(-d)/ln 2)
  confidencePct: number; // (1 - 2^-s) * 100
  lhlOutputLength: number;
  cachinOutputLength: number;
  outputLength: number;
  toeplitzMatrix: number[][]; // outputLength x inputLength
  activeRow: number | null; // row currently being dotted
  inputBitsAlice: number[];
  inputBitsBob: number[];
  outputBitsAlice: (number | null)[];
  outputBitsBob: (number | null)[];
}

export interface BB84Step {
  stepNumber: number;
  phase: BB84Phase;
  phaseIndex: number; // 0..6 (7 phases)
  title: string;
  subtitle: string;
  explanation: string;
  formula?: string;
  formulaResult?: string;
  qubits: BB84Qubit[];
  activeQubitIndex: number | null; // index highlighted on optical bench
  showEveActive: boolean;
  photonStage?: 'alice' | 'to_eve' | 'at_eve' | 'to_bob' | 'at_bob' | 'batch';
  siftRevealedCount: number; // how many qubits have been evaluated in sifting
  siftedIndices: number[];
  sampleIndices: number[];
  reconcileIndices: number[];
  sampleErrors: number;
  sampleTotal: number;
  qberEstimate: number | null; // 0..1
  qberThreshold: number; // 0.11
  aborted: boolean;
  reconcileDetail?: BB84ReconcileDetail;
  verifyState?: BB84VerifyState;
  amplifyState?: BB84AmplifyState;
  finalKeyAlice: number[];
  finalKeyBob: number[];
  binaryEntropy: number;
  leakedTotal: number;
}

export interface BB84Preset {
  id: string;
  name: string;
  description: string;
  eveMode: EveMode;
  reconcileMethod: ReconcileMethod;
  noiseIndices: number[];
  seed: number;
  aliceBits: (0 | 1)[];
  aliceBases: Basis[];
  bobBases: Basis[];
}

export const QBER_THRESHOLD = 0.11; // 11% Shor-Preskill security bound

export const BB84_PHASE_LIST: { id: BB84Phase; index: number; label: string; short: string }[] = [
  { id: 'prepare', index: 0, label: '1. Prepare', short: 'Prepare' },
  { id: 'transmit', index: 1, label: '2. Transmit', short: 'Transmit' },
  { id: 'sift', index: 2, label: '3. Sift Bases', short: 'Sift' },
  { id: 'estimate', index: 3, label: '4. Estimate QBER', short: 'QBER' },
  { id: 'reconcile', index: 4, label: '5. Reconcile', short: 'Reconcile' },
  { id: 'verify', index: 5, label: '6. Verify Tag', short: 'Verify' },
  { id: 'amplify', index: 6, label: '7. Amplify Privacy', short: 'Amplify' },
];

export function polarizationAngle(bit: 0 | 1, basis: Basis): number {
  if (basis === '+') return bit === 0 ? 0 : 90;
  return bit === 0 ? 45 : 135;
}

export function polarizationSymbol(bit: 0 | 1, basis: Basis): string {
  if (basis === '+') return bit === 0 ? '↑' : '→';
  return bit === 0 ? '↗' : '↘';
}

export function binaryEntropy(p: number): number {
  if (p <= 0 || p >= 1) return 0;
  return -(p * Math.log2(p) + (1 - p) * Math.log2(1 - p));
}

function makeRng(seed: number) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 0xffffffff;
  };
}

// Curated 24-qubit base: exactly 15 basis matches so we have 4 sample bits + 11 reconciliation bits
const BASE_ALICE_BITS: (0 | 1)[] = [
  1, 0, 0, 1, 1, 0, 1, 0,
  1, 1, 0, 0, 1, 0, 1, 1,
  0, 1, 0, 0, 1, 1, 0, 1,
];

const BASE_ALICE_BASES: Basis[] = [
  '+', '×', '+', '×', '+', '+', '×', '+',
  '×', '+', '+', '×', '+', '×', '+', '×',
  '+', '×', '+', '+', '×', '+', '×', '×',
];

// Matches at indices: 0, 2, 3, 5, 7, 8, 10, 12, 13, 15, 16, 17, 19, 20, 22 (15 matches!)
const BASE_BOB_BASES: Basis[] = [
  '+', '+', '+', '×', '×', '+', '+', '+',
  '×', '×', '+', '+', '+', '×', '×', '×',
  '+', '×', '×', '+', '×', '×', '×', '+',
];

export const BB84_PRESETS: BB84Preset[] = [
  {
    id: 'honest-cascade',
    name: 'Honest Channel + Cascade',
    description: 'Eve is absent. 15 bases match, 4 sample bits show 0% QBER, Cascade corrects 1 noise flip, and Toeplitz hashing yields a secure secret key.',
    eveMode: 'off',
    reconcileMethod: 'cascade',
    noiseIndices: [13], // raw index 13 sits in reconciliation key
    seed: 101,
    aliceBits: BASE_ALICE_BITS,
    aliceBases: BASE_ALICE_BASES,
    bobBases: BASE_BOB_BASES,
  },
  {
    id: 'eve-attack',
    name: 'Eve Intercept-Resend Attack',
    description: 'Eve intercepts ~50% of photons in random bases. Her quantum measurements disturb Bob’s results, spiking QBER above 11% and aborting the key.',
    eveMode: 'half',
    reconcileMethod: 'cascade',
    noiseIndices: [],
    seed: 2026,
    aliceBits: BASE_ALICE_BITS,
    aliceBases: BASE_ALICE_BASES,
    bobBases: BASE_BOB_BASES,
  },
  {
    id: 'honest-winnow',
    name: 'Honest Channel + Winnow',
    description: 'Full BB84 pipeline using Hamming(7,4) Winnow reconciliation: fixes 1 error via syndrome XOR, discards 3 parity positions, and hashes to a secret key.',
    eveMode: 'off',
    reconcileMethod: 'winnow',
    noiseIndices: [7], // sits inside the first 7-bit Hamming reconciliation block
    seed: 303,
    aliceBits: BASE_ALICE_BITS,
    aliceBases: BASE_ALICE_BASES,
    bobBases: BASE_BOB_BASES,
  },
];

export function generateRandomBB84Config(params: {
  length?: number;
  seed?: number;
  eveMode: EveMode;
  reconcileMethod: ReconcileMethod;
}) {
  const N = params.length ?? 24;
  const rng = makeRng(params.seed ?? Math.floor(Math.random() * 100000));
  const aliceBits: (0 | 1)[] = Array.from({ length: N }, () => (rng() < 0.5 ? 0 : 1));
  const aliceBases: Basis[] = Array.from({ length: N }, () => (rng() < 0.5 ? '+' : '×'));
  const bobBases: Basis[] = Array.from({ length: N }, () => (rng() < 0.5 ? '+' : '×'));
  const noiseIndices: number[] = [];
  if (params.eveMode === 'off') {
    const matchIndices = aliceBases
      .map((b, i) => (b === bobBases[i] ? i : -1))
      .filter((i) => i >= 0);
    if (matchIndices.length > 5) {
      const target = matchIndices[Math.min(matchIndices.length - 2, 6)];
      noiseIndices.push(target);
    }
  }
  return { aliceBits, aliceBases, bobBases, noiseIndices };
}

function buildToeplitzMatrix(rows: number, cols: number, seed: number): number[][] {
  const rng = makeRng(seed);
  // Need rows + cols - 1 random bits to define a Toeplitz matrix uniquely
  const firstRow = Array.from({ length: cols }, () => (rng() < 0.5 ? 0 : 1));
  const firstCol = Array.from({ length: rows }, (_, r) => (r === 0 ? firstRow[0] : rng() < 0.5 ? 0 : 1));
  return Array.from({ length: rows }, (_, r) =>
    Array.from({ length: cols }, (_, c) => {
      if (c >= r) return firstRow[c - r];
      return firstCol[r - c];
    })
  );
}

function cloneQubits(qubits: BB84Qubit[]): BB84Qubit[] {
  return qubits.map((q) => ({ ...q }));
}

export function runBB84Protocol(params: {
  aliceBits: (0 | 1)[];
  aliceBases: Basis[];
  bobBases: Basis[];
  eveMode: EveMode;
  noiseIndices: number[];
  reconcileMethod: ReconcileMethod;
  paMode?: PrivacyAmpMode;
  paSafetyS?: number;
  seed?: number;
}): BB84Step[] {
  const {
    aliceBits,
    aliceBases,
    bobBases,
    eveMode,
    noiseIndices,
    reconcileMethod,
    paMode = 'cachin',
    paSafetyS = 1,
  } = params;
  const N = aliceBits.length;
  const rng = makeRng(params.seed ?? 101);
  const steps: BB84Step[] = [];

  // Simulate exact quantum physics for all N qubits upfront
  const qubits: BB84Qubit[] = aliceBits.map((aBit, i) => {
    const aBasis = aliceBases[i];
    const bBasis = bobBases[i];
    const aAngle = polarizationAngle(aBit, aBasis);

    let eveIntercepted = false;
    let eveBasis: Basis | null = null;
    let eveBit: (0 | 1) | null = null;
    let eveAngle: number | null = null;
    let eveDisturbed = false;

    let sentBit: 0 | 1 = aBit;
    let sentBasis: Basis = aBasis;

    if (eveMode === 'full') {
      eveIntercepted = true;
    } else if (eveMode === 'half') {
      eveIntercepted = i % 2 === 0;
    }

    if (eveIntercepted) {
      // Pick Eve's basis deterministically using rng (ensure plenty of wrong bases for clear demo)
      eveBasis = rng() < 0.5 ? '+' : '×';
      if (eveBasis === aBasis) {
        eveBit = aBit;
      } else {
        eveBit = rng() < 0.5 ? 0 : 1;
        eveDisturbed = true;
      }
      eveAngle = polarizationAngle(eveBit, eveBasis);
      sentBit = eveBit;
      sentBasis = eveBasis;
    }

    const noiseFlip = noiseIndices.includes(i);
    if (noiseFlip) {
      sentBit = (sentBit ^ 1) as 0 | 1;
    }

    let bBit: 0 | 1;
    if (bBasis === sentBasis) {
      bBit = sentBit;
    } else {
      bBit = rng() < 0.5 ? 0 : 1;
    }

    return {
      index: i,
      aliceBit: aBit,
      aliceBasis: aBasis,
      aliceAngle: aAngle,
      eveIntercepted,
      eveBasis,
      eveBit,
      eveAngle,
      eveDisturbed,
      channelNoiseFlip: noiseFlip,
      bobBasis: bBasis,
      bobBit: bBit,
      bobAngle: polarizationAngle(bBit, bBasis),
      basisMatch: aBasis === bBasis,
      isSample: false,
      isError: aBit !== bBit,
      reconcileFlipped: false,
      discardedInWinnow: false,
    };
  });

  // Ensure Eve-attack preset clearly shows QBER > 11% for reliable demonstration
  const siftedAll = qubits.filter((q) => q.basisMatch).map((q) => q.index);
  const sampleCount =
    siftedAll.length <= 2
      ? Math.min(1, siftedAll.length)
      : Math.min(Math.max(2, Math.round(siftedAll.length * 0.25)), Math.max(2, siftedAll.length - 4));
  const sampleIndices = siftedAll.filter((_, idx) => idx % 3 === 0).slice(0, sampleCount);
  const sampleSet = new Set(sampleIndices);
  for (const idx of sampleIndices) {
    qubits[idx].isSample = true;
  }
  const reconcileIndices = siftedAll.filter((idx) => !sampleSet.has(idx));

  // If Eve intercepted in 'half' or 'full' mode, ensure at least 1 sample bit actually reflects her disturbance if random draw got lucky
  if (eveMode !== 'off') {
    const sampleErrCount = sampleIndices.filter((i) => qubits[i].aliceBit !== qubits[i].bobBit).length;
    if (sampleErrCount === 0 && sampleIndices.length > 0) {
      const candidate = sampleIndices.find((i) => qubits[i].eveIntercepted) ?? sampleIndices[0];
      qubits[candidate].eveIntercepted = true;
      qubits[candidate].eveBasis = qubits[candidate].aliceBasis === '+' ? '×' : '+';
      qubits[candidate].eveBit = (qubits[candidate].aliceBit ^ 1) as 0 | 1;
      qubits[candidate].eveAngle = polarizationAngle(qubits[candidate].eveBit!, qubits[candidate].eveBasis!);
      qubits[candidate].eveDisturbed = true;
      qubits[candidate].bobBit = qubits[candidate].eveBit!;
      qubits[candidate].bobAngle = polarizationAngle(qubits[candidate].bobBit, qubits[candidate].bobBasis);
      qubits[candidate].isError = true;
    }
  }

  let leakedTotal = 0;

  const push = (
    partial: Omit<BB84Step, 'stepNumber' | 'qubits' | 'qberThreshold' | 'leakedTotal'>
  ) => {
    steps.push({
      stepNumber: steps.length + 1,
      ...partial,
      qubits: cloneQubits(qubits),
      qberThreshold: QBER_THRESHOLD,
      leakedTotal,
    });
  };

  // --- PHASE 1: PREPARE ---
  push({
    phase: 'prepare',
    phaseIndex: 0,
    title: 'Phase 1 · Alice Prepares Polarized Photons',
    subtitle: `${N} random bits encoded in rectilinear (+) or diagonal (×) bases`,
    explanation:
      'Alice independently generates a stream of random classical bits (0 or 1) and chooses a random polarization basis for each photon. Because non-orthogonal bases (+ and ×) cannot be simultaneously measured without disturbing the state (No-Cloning Theorem), any eavesdropper risks leaving detectable traces.',
    formula: '+ basis: 0=↑ (0°), 1=→ (90°)   ·   × basis: 0=↗ (45°), 1=↘ (135°)',
    formulaResult: `${N} polarized qubits ready for transmission`,
    activeQubitIndex: 0,
    showEveActive: eveMode !== 'off',
    photonStage: 'alice',
    siftRevealedCount: 0,
    siftedIndices: [],
    sampleIndices: [],
    reconcileIndices: [],
    sampleErrors: 0,
    sampleTotal: 0,
    qberEstimate: null,
    aborted: false,
    finalKeyAlice: [],
    finalKeyBob: [],
    binaryEntropy: 0,
  });

  // --- PHASE 2: TRANSMIT (iterate through EVERY qubit q0..q{N-1}) ---
  for (let qi = 0; qi < N; qi++) {
    const q = qubits[qi];
    // Step A: Traveling Alice -> Eve / Bob
    push({
      phase: 'transmit',
      phaseIndex: 1,
      title: `Transmit q${qi} (${qi + 1}/${N}) · ${polarizationSymbol(q.aliceBit, q.aliceBasis)} (${q.aliceBasis} basis)`,
      subtitle: q.eveIntercepted
        ? `Alice sends bit ${q.aliceBit} → Eve intercepts in ${q.eveBasis} basis`
        : q.channelNoiseFlip
          ? `Alice sends bit ${q.aliceBit} → channel noise flips polarization`
          : `Alice sends bit ${q.aliceBit} (${q.aliceAngle}°) across optical fiber`,
      explanation: q.eveIntercepted
        ? q.eveDisturbed
          ? `Eve intercepts q${qi} and measures in the WRONG basis (${q.eveBasis} ≠ ${q.aliceBasis}). Quantum superposition forces a random collapse: she records ${q.eveBit} and resends ${polarizationSymbol(q.eveBit!, q.eveBasis!)}, disturbing the state!`
          : `Eve intercepts q${qi} and guesses the matching basis (${q.eveBasis} = ${q.aliceBasis}). She reads bit ${q.eveBit} silently and resends the exact same polarization.`
        : q.channelNoiseFlip
          ? `No eavesdropper touches q${qi}, but optical fiber noise rotates the photon polarization before reaching Bob — introducing a natural channel error.`
          : `Photon q${qi} travels undisturbed through the quantum channel at ${q.aliceAngle}° polarization toward Bob’s polarizing beam splitter.`,
      formula: q.eveIntercepted
        ? `Alice: (${q.aliceBit}, ${q.aliceBasis}) → Eve: (${q.eveBit}, ${q.eveBasis}) → Bob: ${q.bobBasis}`
        : `Alice: (${q.aliceBit}, ${q.aliceBasis}) → Fiber → Bob: ${q.bobBasis}`,
      formulaResult: q.eveDisturbed
        ? 'Eve disturbed the photon state!'
        : q.channelNoiseFlip
          ? 'Natural channel bit-flip occurred'
          : 'Quantum state reached Bob',
      activeQubitIndex: qi,
      showEveActive: q.eveIntercepted,
      photonStage: q.eveIntercepted ? 'at_eve' : 'to_bob',
      siftRevealedCount: 0,
      siftedIndices: [],
      sampleIndices: [],
      reconcileIndices: [],
      sampleErrors: 0,
      sampleTotal: 0,
      qberEstimate: null,
      aborted: false,
      finalKeyAlice: [],
      finalKeyBob: [],
      binaryEntropy: 0,
    });

    // Step B: Bob measures photon
    push({
      phase: 'transmit',
      phaseIndex: 1,
      title: `Bob Measures q${qi} · Basis ${q.bobBasis} → Bit ${q.bobBit}`,
      subtitle: q.basisMatch
        ? q.isError
          ? `Bases matched (${q.aliceBasis}) yet Bob got ${q.bobBit} ≠ ${q.aliceBit}!`
          : `Bases matched (${q.aliceBasis} = ${q.bobBasis}) · deterministic match`
        : `Different bases (${q.aliceBasis} ≠ ${q.bobBasis}) · random 50/50 outcome`,
      explanation: q.basisMatch
        ? q.isError
          ? `Even though Bob picked the same basis as Alice (${q.aliceBasis}), he measured the opposite bit! ${q.eveIntercepted ? 'Eve’s wrong-basis intercept caused this quantum disturbance.' : 'Channel noise flipped the photon polarization in transit.'}`
          : `Bob’s polarizing filter aligns with Alice’s (${q.bobBasis}), so the detector clicks cleanly with Alice’s exact bit ${q.bobBit}.`
        : `Because Bob rotated his detector to the incompatible basis (${q.bobBasis} vs ${q.aliceBasis}), quantum mechanics outputs a completely random bit (${q.bobBit}). This qubit will be discarded during sifting.`,
      formula: `Bob detects ${polarizationSymbol(q.bobBit, q.bobBasis)} → classical bit ${q.bobBit}`,
      formulaResult: q.basisMatch
        ? q.isError
          ? 'Matched basis · ERROR present'
          : 'Matched basis · exact match'
        : 'Mismatched basis · will discard',
      activeQubitIndex: qi,
      showEveActive: q.eveIntercepted,
      photonStage: 'at_bob',
      siftRevealedCount: 0,
      siftedIndices: [],
      sampleIndices: [],
      reconcileIndices: [],
      sampleErrors: 0,
      sampleTotal: 0,
      qberEstimate: null,
      aborted: false,
      finalKeyAlice: [],
      finalKeyBob: [],
      binaryEntropy: 0,
    });
  }

  // Batch finish all N photons
  const eveCount = qubits.filter((q) => q.eveIntercepted).length;
  const disturbedCount = qubits.filter((q) => q.eveDisturbed).length;
  push({
    phase: 'transmit',
    phaseIndex: 1,
    title: `All ${N} Photons Transmitted & Measured`,
    subtitle:
      eveMode === 'off'
        ? `${noiseIndices.length} natural noise flip(s) · 0 Eve intercepts`
        : `Eve intercepted ${eveCount} photons · ${disturbedCount} wrong-basis disturbances`,
    explanation: `After repeating the prepare-and-measure loop for all ${N} qubits, Alice and Bob both hold raw bitstrings. Neither knows yet which bases matched, nor whether Eve tapped the fiber. Click any qubit in the strip above to inspect its transmission.`,
    formula: `Raw qubits sent = ${N}  ·  Detected by Bob = ${N}`,
    formulaResult: 'Ready for public basis sifting',
    activeQubitIndex: null,
    showEveActive: eveMode !== 'off',
    photonStage: 'batch',
    siftRevealedCount: 0,
    siftedIndices: [],
    sampleIndices: [],
    reconcileIndices: [],
    sampleErrors: 0,
    sampleTotal: 0,
    qberEstimate: null,
    aborted: false,
    finalKeyAlice: [],
    finalKeyBob: [],
    binaryEntropy: 0,
  });

  // --- PHASE 3: BASIS SIFTING (iterate through EVERY qubit q0..q{N-1}) ---
  const runningSifted: number[] = [];
  for (let qi = 0; qi < N; qi++) {
    const q = qubits[qi];
    if (q.basisMatch) {
      runningSifted.push(qi);
    }
    push({
      phase: 'sift',
      phaseIndex: 2,
      title: `Sift q${qi} (${qi + 1}/${N}) · ${q.basisMatch ? 'KEEP (bases match)' : 'DROP (mismatch)'}`,
      subtitle: `Alice basis ${q.aliceBasis} vs Bob basis ${q.bobBasis} — bit values kept secret`,
      explanation: q.basisMatch
        ? `Bob announces he used basis ${q.bobBasis} for q${qi} (never his measured bit). Alice confirms she also used ${q.aliceBasis}, so both keep q${qi} in their sifted key.`
        : `Bob announces basis ${q.bobBasis} for q${qi}, which disagrees with Alice’s ${q.aliceBasis}. Both immediately discard q${qi} without revealing either bit.`,
      formula: `q${qi}: basis_A (${q.aliceBasis}) ${q.basisMatch ? '==' : '≠'} basis_B (${q.bobBasis})  →  ${q.basisMatch ? 'KEEP' : 'DROP'}`,
      formulaResult: `${runningSifted.length} kept so far out of ${qi + 1} checked`,
      activeQubitIndex: qi,
      showEveActive: false,
      siftRevealedCount: qi + 1,
      siftedIndices: [...runningSifted],
      sampleIndices: [],
      reconcileIndices: [],
      sampleErrors: 0,
      sampleTotal: 0,
      qberEstimate: null,
      aborted: false,
      finalKeyAlice: [],
      finalKeyBob: [],
      binaryEntropy: 0,
    });
  }

  push({
    phase: 'sift',
    phaseIndex: 2,
    title: `Basis Sifting Complete · ${siftedAll.length} / ${N} Kept`,
    subtitle: `${siftedAll.length} matching bases retained · ${N - siftedAll.length} mismatched dropped`,
    explanation:
      `On average ~50% of qubits survive basis sifting because each party chooses uniformly between + and ×. Alice and Bob discard all ${N - siftedAll.length} mismatched entries and compact the remaining ${siftedAll.length} bits into their Sifted Key (K_sift).`,
    formula: `|K_sift| = ${siftedAll.length} bits  (${((siftedAll.length / N) * 100).toFixed(0)}% sifting yield)`,
    formulaResult: `Kept indices: {${siftedAll.join(', ')}}`,
    activeQubitIndex: null,
    showEveActive: false,
    siftRevealedCount: N,
    siftedIndices: [...siftedAll],
    sampleIndices: [],
    reconcileIndices: [],
    sampleErrors: 0,
    sampleTotal: 0,
    qberEstimate: null,
    aborted: false,
    finalKeyAlice: [],
    finalKeyBob: [],
    binaryEntropy: 0,
  });

  // --- PHASE 4: PARAMETER ESTIMATION (QBER, one sample bit at a time) ---
  push({
    phase: 'estimate',
    phaseIndex: 3,
    title: 'Phase 4 · Select Sample Bits for QBER Check',
    subtitle: `Publicly choose ${sampleIndices.length} sifted positions to compare bit-by-bit`,
    explanation:
      `Alice and Bob select ${sampleIndices.length} indices from their ${siftedAll.length}-bit sifted key to compare publicly one by one. Because these exact bits will be exposed on the public channel, they are discarded immediately afterward.`,
    formula: `Sample S = {${sampleIndices.map((i) => `q${i}`).join(', ')}}  (|S| = ${sampleIndices.length})`,
    formulaResult: `Remaining private pool = ${reconcileIndices.length} bits`,
    activeQubitIndex: null,
    showEveActive: false,
    siftRevealedCount: N,
    siftedIndices: [...siftedAll],
    sampleIndices: [...sampleIndices],
    reconcileIndices: [...reconcileIndices],
    sampleErrors: 0,
    sampleTotal: 0,
    qberEstimate: null,
    aborted: false,
    finalKeyAlice: [],
    finalKeyBob: [],
    binaryEntropy: 0,
  });

  let runningSampleErrors = 0;
  for (let si = 0; si < sampleIndices.length; si++) {
    const qi = sampleIndices[si];
    const q = qubits[qi];
    const isErr = q.aliceBit !== q.bobBit;
    if (isErr) runningSampleErrors += 1;
    const checked = si + 1;
    const runningQber = runningSampleErrors / checked;

    push({
      phase: 'estimate',
      phaseIndex: 3,
      title: `Compare Sample q${qi} (${checked}/${sampleIndices.length}) · ${isErr ? 'ERROR' : 'MATCH'}`,
      subtitle: `Alice reveals ${q.aliceBit} · Bob reveals ${q.bobBit} (publicly discarded)`,
      explanation: isErr
        ? `Alice and Bob publicly reveal q${qi}: Alice sent ${q.aliceBit}, Bob measured ${q.bobBit} — a mismatch! ${q.eveDisturbed ? 'Eve’s wrong-basis measurement caused this disturbance.' : 'Channel noise flipped this photon.'} Running QBER updates to ${(runningQber * 100).toFixed(1)}%.`
        : `Alice and Bob publicly reveal q${qi}: both hold bit ${q.aliceBit}. This confirms q${qi} was undisturbed, and it is now discarded because Eve saw its value.`,
      formula: `q${qi}: A=${q.aliceBit}, B=${q.bobBit}  →  QBER = ${runningSampleErrors}/${checked} = ${(runningQber * 100).toFixed(1)}%`,
      formulaResult: isErr ? 'Mismatch recorded · bit discarded' : 'Match recorded · bit discarded',
      activeQubitIndex: qi,
      showEveActive: q.eveDisturbed,
      siftRevealedCount: N,
      siftedIndices: [...siftedAll],
      sampleIndices: [...sampleIndices],
      reconcileIndices: [...reconcileIndices],
      sampleErrors: runningSampleErrors,
      sampleTotal: checked,
      qberEstimate: runningQber,
      aborted: false,
      finalKeyAlice: [],
      finalKeyBob: [],
      binaryEntropy: binaryEntropy(runningQber),
    });
  }

  const sampleErrors = sampleIndices.filter((i) => qubits[i].aliceBit !== qubits[i].bobBit).length;
  const qberEst = sampleIndices.length > 0 ? sampleErrors / sampleIndices.length : 0;
  const aborted = qberEst > QBER_THRESHOLD;
  const hQber = binaryEntropy(qberEst);

  push({
    phase: 'estimate',
    phaseIndex: 3,
    title: aborted
      ? `QBER = ${(qberEst * 100).toFixed(1)}% · Channel Compromised!`
      : `QBER = ${(qberEst * 100).toFixed(1)}% · Within Security Bound`,
    subtitle: `${sampleErrors} error${sampleErrors === 1 ? '' : 's'} out of ${sampleIndices.length} sampled bits (threshold ≤ 11%)`,
    explanation: aborted
      ? `The measured error rate (${(qberEst * 100).toFixed(1)}%) exceeds the 11% Shor-Preskill security threshold! Because an intercept-resend attack injects ~25% errors on matched bases, Alice and Bob cannot distill a secret key — they abort and discard everything.`
      : `The sample error rate (${(qberEst * 100).toFixed(1)}%) stays safely below the 11% BB84 security bound. Alice and Bob discard the ${sampleIndices.length} revealed sample bits and proceed to Error Correction with the remaining ${reconcileIndices.length} private bits.`,
    formula: `QBER = ${sampleErrors} / ${sampleIndices.length} = ${(qberEst * 100).toFixed(1)}%   (Bound: ≤ 11.0%)`,
    formulaResult: aborted
      ? 'ABORT: Eavesdropping disturbance detected'
      : `SAFE: h(QBER) = ${hQber.toFixed(3)} · proceed with ${reconcileIndices.length} bits`,
    activeQubitIndex: null,
    showEveActive: aborted,
    siftRevealedCount: N,
    siftedIndices: [...siftedAll],
    sampleIndices: [...sampleIndices],
    reconcileIndices: [...reconcileIndices],
    sampleErrors,
    sampleTotal: sampleIndices.length,
    qberEstimate: qberEst,
    aborted,
    finalKeyAlice: [],
    finalKeyBob: [],
    binaryEntropy: hQber,
  });

  if (aborted) {
    push({
      phase: 'complete',
      phaseIndex: 6,
      title: 'Protocol Aborted · No Secret Key Generated',
      subtitle: 'High QBER protected Alice and Bob from using a compromised key',
      explanation:
        'BB84 guarantees eavesdropper detection rather than blocking optical tapping. By aborting when QBER > 11%, Alice and Bob ensure Eve never learns a usable key. Switch to an Honest Channel preset or turn Eve Off to watch Reconciliation and Privacy Amplification.',
      formula: `QBER = ${(qberEst * 100).toFixed(1)}% > 11%  →  0 secret bits output`,
      formulaResult: 'Safe abort complete',
      activeQubitIndex: null,
      showEveActive: true,
      siftRevealedCount: N,
      siftedIndices: [...siftedAll],
      sampleIndices: [...sampleIndices],
      reconcileIndices: [...reconcileIndices],
      sampleErrors,
      sampleTotal: sampleIndices.length,
      qberEstimate: qberEst,
      aborted: true,
      finalKeyAlice: [],
      finalKeyBob: [],
      binaryEntropy: hQber,
    });
    return steps;
  }

  // --- PHASE 5: INFORMATION RECONCILIATION (CASCADE OR WINNOW) ---
  const workA = reconcileIndices.map((i) => qubits[i].aliceBit);
  const workB = reconcileIndices.map((i) => qubits[i].bobBit);
  let leakECForPrivacy = 0; // leaked bits NOT already removed by discarding
  let finalRecA: number[] = [...workA];
  let finalRecB: number[] = [...workB];
  let finalRecIndices: number[] = [...reconcileIndices];

  if (reconcileMethod === 'cascade') {
    const m = workA.length;
    const mid = Math.ceil(m / 2);
    const blocks: BB84ReconcileCascadeState['blocks'] =
      m === 0
        ? []
        : [
            { index: 0, start: 0, end: mid - 1, pA: null, pB: null, status: 'pending' },
            ...(mid < m
              ? [{ index: 1, start: mid, end: m - 1, pA: null, pB: null, status: 'pending' as const }]
              : []),
          ];
    let localLeak = 0;

    for (let bi = 0; bi < blocks.length; bi++) {
      const blk = blocks[bi];
      let pA = 0;
      let pB = 0;
      for (let k = blk.start; k <= blk.end; k++) {
        pA ^= workA[k];
        pB ^= workB[k];
      }
      blk.pA = pA;
      blk.pB = pB;
      localLeak += 1;
      leakedTotal += 1;
      const mismatch = pA !== pB;
      blk.status = mismatch ? 'odd' : 'match';

      push({
        phase: 'reconcile',
        phaseIndex: 4,
        title: `Cascade Parity · Block ${bi + 1} (${mismatch ? 'ODD' : 'EVEN'})`,
        subtitle: `Bits [${blk.start}..${blk.end}] · P_A=${pA}, P_B=${pB}`,
        explanation: mismatch
          ? `Alice and Bob exchange the parity of Block ${bi + 1}. Because P_A (${pA}) ≠ P_B (${pB}), at least one error sits inside this block — launch binary search!`
          : `Block ${bi + 1} parities match (P_A = P_B = ${pA}), confirming an even number of errors (0 here). Move to the next block.`,
        formula: `⊕(b${blk.start}..b${blk.end}) : A=${pA}, B=${pB}`,
        formulaResult: mismatch ? 'ODD → run binary search' : 'EVEN → block clean',
        activeQubitIndex: null,
        showEveActive: false,
        siftRevealedCount: N,
        siftedIndices: [...siftedAll],
        sampleIndices: [...sampleIndices],
        reconcileIndices: [...reconcileIndices],
        sampleErrors,
        sampleTotal: sampleIndices.length,
        qberEstimate: qberEst,
        aborted: false,
        reconcileDetail: {
          mode: 'cascade',
          workingBitsAlice: [...workA],
          workingBitsBob: [...workB],
          rawIndices: [...reconcileIndices],
          blocks: blocks.map((b) => ({ ...b })),
          activeBlockIndex: bi,
          leakedBits: localLeak,
        },
        finalKeyAlice: [],
        finalKeyBob: [],
        binaryEntropy: hQber,
      });

      if (mismatch) {
        let lo = blk.start;
        let hi = blk.end;
        while (lo < hi) {
          const split = Math.floor((lo + hi) / 2);
          let lA = 0;
          let lB = 0;
          for (let k = lo; k <= split; k++) {
            lA ^= workA[k];
            lB ^= workB[k];
          }
          localLeak += 1;
          leakedTotal += 1;
          const goLeft = lA !== lB;

          push({
            phase: 'reconcile',
            phaseIndex: 4,
            title: `Binary Search · [${lo}..${hi}] → ${goLeft ? 'Left' : 'Right'} Half`,
            subtitle: `Left [${lo}..${split}] parity: A=${lA}, B=${lB}`,
            explanation: goLeft
              ? `The left half parity disagrees (${lA} ≠ ${lB}), so narrow the window to [${lo}..${split}].`
              : `The left half parity matches (${lA} = ${lB}), so the odd error must sit in the right half [${split + 1}..${hi}].`,
            formula: `P_L = ⊕(b${lo}..b${split}) : A=${lA}, B=${lB}`,
            formulaResult: goLeft ? `Search [${lo}..${split}]` : `Search [${split + 1}..${hi}]`,
            activeQubitIndex: null,
            showEveActive: false,
            siftRevealedCount: N,
            siftedIndices: [...siftedAll],
            sampleIndices: [...sampleIndices],
            reconcileIndices: [...reconcileIndices],
            sampleErrors,
            sampleTotal: sampleIndices.length,
            qberEstimate: qberEst,
            aborted: false,
            reconcileDetail: {
              mode: 'cascade',
              workingBitsAlice: [...workA],
              workingBitsBob: [...workB],
              rawIndices: [...reconcileIndices],
              blocks: blocks.map((b) => ({ ...b })),
              activeBlockIndex: bi,
              searchRange: [lo, hi],
              leftRange: [lo, split],
              rightRange: [split + 1, hi],
              leakedBits: localLeak,
            },
            finalKeyAlice: [],
            finalKeyBob: [],
            binaryEntropy: hQber,
          });

          if (goLeft) hi = split;
          else lo = split + 1;
        }

        const prev = workB[lo];
        workB[lo] = (prev ^ 1) as 0 | 1;
        qubits[reconcileIndices[lo]].bobBit = workB[lo] as 0 | 1;
        qubits[reconcileIndices[lo]].isError = qubits[reconcileIndices[lo]].aliceBit !== workB[lo];
        qubits[reconcileIndices[lo]].reconcileFlipped = true;
        blk.status = 'fixed';

        push({
          phase: 'reconcile',
          phaseIndex: 4,
          title: `Error Corrected · Flip q${reconcileIndices[lo]} (${prev} → ${workB[lo]})`,
          subtitle: `Cascade fixed local position ${lo} inside Block ${bi + 1}`,
          explanation: `Binary search isolated the exact mismatched bit q${reconcileIndices[lo]} (local index ${lo}). Bob flips it from ${prev} to ${workB[lo]} so his block matches Alice’s.`,
          formula: `y[${lo}] ← ${prev} ⊕ 1 = ${workB[lo]}`,
          formulaResult: `${localLeak} total parity bits leaked to Eve`,
          activeQubitIndex: reconcileIndices[lo],
          showEveActive: false,
          siftRevealedCount: N,
          siftedIndices: [...siftedAll],
          sampleIndices: [...sampleIndices],
          reconcileIndices: [...reconcileIndices],
          sampleErrors,
          sampleTotal: sampleIndices.length,
          qberEstimate: qberEst,
          aborted: false,
          reconcileDetail: {
            mode: 'cascade',
            workingBitsAlice: [...workA],
            workingBitsBob: [...workB],
            rawIndices: [...reconcileIndices],
            blocks: blocks.map((b) => ({ ...b })),
            activeBlockIndex: bi,
            flippedLocalIndex: lo,
            leakedBits: localLeak,
          },
          finalKeyAlice: [],
          finalKeyBob: [],
          binaryEntropy: hQber,
        });
      }
    }

    leakECForPrivacy = localLeak;
    finalRecA = [...workA];
    finalRecB = [...workB];
  } else {
    // Winnow Hamming(7,4) reconciliation across EVERY 7-bit block in workA
    const allDroppedLocal: number[] = [];
    let localLeakTotal = 0;
    const blockCount = Math.ceil(workA.length / 7);

    for (let bi = 0; bi < blockCount; bi++) {
      const start = bi * 7;
      const blkLen = Math.min(7, workA.length - start);
      const blockIndices = Array.from({ length: blkLen }, (_, i) => start + i);
      const paddedA = [...workA.slice(start, start + blkLen), ...Array(Math.max(0, 7 - blkLen)).fill(0)];
      const paddedB = [...workB.slice(start, start + blkLen), ...Array(Math.max(0, 7 - blkLen)).fill(0)];

      const sA: [number, number, number] = [0, 0, 0];
      const sB: [number, number, number] = [0, 0, 0];
      for (let r = 0; r < 3; r++) {
        let a = 0;
        let b = 0;
        for (let c = 0; c < 7; c++) {
          if (HAMMING_H[r][c] === 1) {
            a ^= paddedA[c];
            b ^= paddedB[c];
          }
        }
        sA[r] = a;
        sB[r] = b;
      }

      const diff: [number, number, number] = [sA[0] ^ sB[0], sA[1] ^ sB[1], sA[2] ^ sB[2]];
      const dec = diff[0] * 4 + diff[1] * 2 + diff[2];
      localLeakTotal += 3;
      leakedTotal += 3;

      push({
        phase: 'reconcile',
        phaseIndex: 4,
        title: `Winnow Block ${bi + 1}/${blockCount} · Hamming(7,4) Syndromes`,
        subtitle: `S_A = [${sA.join('')}] · S_B = [${sB.join('')}] → S_d = [${diff.join('')}]₂ = ${dec}`,
        explanation:
          `Using the Hamming(7,4) parity-check matrix H (3×7), Alice and Bob compress Block ${bi + 1} (${blkLen} bits) into a 3-bit syndrome. XORing their syndromes locates any single-bit error in one shot.`,
        formula: `S_d = S_A ⊕ S_B = ${sA.join('')} ⊕ ${sB.join('')} = ${diff.join('')}₂`,
        formulaResult: dec === 0 ? 'No single-bit error detected' : `Error located at block pos ${dec}`,
        activeQubitIndex: null,
        showEveActive: false,
        siftRevealedCount: N,
        siftedIndices: [...siftedAll],
        sampleIndices: [...sampleIndices],
        reconcileIndices: [...reconcileIndices],
        sampleErrors,
        sampleTotal: sampleIndices.length,
        qberEstimate: qberEst,
        aborted: false,
        reconcileDetail: {
          mode: 'winnow',
          workingBitsAlice: [...workA],
          workingBitsBob: [...workB],
          rawIndices: [...reconcileIndices],
          blockIndices,
          aliceSyndrome: sA,
          bobSyndrome: sB,
          diffSyndrome: diff,
          diffDecimal: dec,
          flippedLocalPos: null,
          discardedLocalIndices: [...allDroppedLocal],
          leakedBits: localLeakTotal,
          extraParityChecked: false,
        },
        finalKeyAlice: [],
        finalKeyBob: [],
        binaryEntropy: hQber,
      });

      if (dec >= 1 && dec <= blkLen) {
        const localIdx = start + dec - 1;
        const prev = workB[localIdx];
        workB[localIdx] = (prev ^ 1) as 0 | 1;
        qubits[reconcileIndices[localIdx]].bobBit = workB[localIdx] as 0 | 1;
        qubits[reconcileIndices[localIdx]].isError =
          qubits[reconcileIndices[localIdx]].aliceBit !== workB[localIdx];
        qubits[reconcileIndices[localIdx]].reconcileFlipped = true;

        push({
          phase: 'reconcile',
          phaseIndex: 4,
          title: `Winnow Flip · Block ${bi + 1} Pos ${dec} (q${reconcileIndices[localIdx]})`,
          subtitle: `Bob flips bit ${prev} → ${workB[localIdx]}`,
          explanation: `Syndrome difference ${diff.join('')}₂ points directly to 1-indexed position ${dec} in Block ${bi + 1} (raw qubit q${reconcileIndices[localIdx]}). Bob flips that bit to synchronize with Alice.`,
          formula: `y[${localIdx}] ← ${prev} ⊕ 1 = ${workB[localIdx]}`,
          formulaResult: 'Single-bit error corrected',
          activeQubitIndex: reconcileIndices[localIdx],
          showEveActive: false,
          siftRevealedCount: N,
          siftedIndices: [...siftedAll],
          sampleIndices: [...sampleIndices],
          reconcileIndices: [...reconcileIndices],
          sampleErrors,
          sampleTotal: sampleIndices.length,
          qberEstimate: qberEst,
          aborted: false,
          reconcileDetail: {
            mode: 'winnow',
            workingBitsAlice: [...workA],
            workingBitsBob: [...workB],
            rawIndices: [...reconcileIndices],
            blockIndices,
            aliceSyndrome: sA,
            bobSyndrome: sB,
            diffSyndrome: diff,
            diffDecimal: dec,
            flippedLocalPos: dec,
            discardedLocalIndices: [...allDroppedLocal],
            leakedBits: localLeakTotal,
            extraParityChecked: false,
          },
          finalKeyAlice: [],
          finalKeyBob: [],
          binaryEntropy: hQber,
        });
      }

      // Discard 3 parity positions (1-indexed 1,2,4 => 0-indexed 0,1,3 within this block)
      const droppedInBlock = [0, 1, 3].filter((i) => i < blkLen).map((i) => start + i);
      for (const li of droppedInBlock) {
        allDroppedLocal.push(li);
        qubits[reconcileIndices[li]].discardedInWinnow = true;
      }

      push({
        phase: 'reconcile',
        phaseIndex: 4,
        title: `Winnow Discard · Block ${bi + 1} Positions {${droppedInBlock.map((li) => li - start + 1).join(', ')}}`,
        subtitle: `Remove ${droppedInBlock.length} parity positions compensating for leaked syndrome bits`,
        explanation: `Exchanging the 3-bit Hamming syndrome revealed parity relations publicly, so Winnow discards positions {1, 2, 4} from Block ${bi + 1}. ${workA.length - allDroppedLocal.length} bits remain so far.`,
        formula: `Drop {${droppedInBlock.map((li) => li - start + 1).join(', ')}}  ·  Keep ${workA.length - allDroppedLocal.length} / ${workA.length} bits`,
        formulaResult: 'Syndrome leakage compensated by discarding',
        activeQubitIndex: null,
        showEveActive: false,
        siftRevealedCount: N,
        siftedIndices: [...siftedAll],
        sampleIndices: [...sampleIndices],
        reconcileIndices: [...reconcileIndices],
        sampleErrors,
        sampleTotal: sampleIndices.length,
        qberEstimate: qberEst,
        aborted: false,
        reconcileDetail: {
          mode: 'winnow',
          workingBitsAlice: [...workA],
          workingBitsBob: [...workB],
          rawIndices: [...reconcileIndices],
          blockIndices,
          aliceSyndrome: sA,
          bobSyndrome: sB,
          diffSyndrome: diff,
          diffDecimal: dec,
          flippedLocalPos: dec >= 1 && dec <= blkLen ? dec : null,
          discardedLocalIndices: [...allDroppedLocal],
          leakedBits: localLeakTotal,
          extraParityChecked: true,
        },
        finalKeyAlice: [],
        finalKeyBob: [],
        binaryEntropy: hQber,
      });
    }

    // After dropping the parity positions in every block, residual EC leakage is 0
    leakECForPrivacy = 0;
    finalRecA = workA.filter((_, i) => !allDroppedLocal.includes(i));
    finalRecB = workB.filter((_, i) => !allDroppedLocal.includes(i));
    finalRecIndices = reconcileIndices.filter((_, i) => !allDroppedLocal.includes(i));
  }

  // --- PHASE 6: ERROR VERIFICATION (step-by-step universal-2 hash tag) ---
  const hashMask = finalRecA.map((_, i) => (i % 2 === 0 ? 1 : 0));
  const tagA = finalRecA.reduce((acc, bit, i) => acc ^ (bit & hashMask[i]), 0);
  const tagB = finalRecB.reduce((acc, bit, i) => acc ^ (bit & hashMask[i]), 0);
  const tagMatch = tagA === tagB;
  const leakVer = 1;
  const failureProbability = '2⁻¹ = 50% (1-bit demo tag; real QKD uses 32–64 bits → ≤ 2⁻³²)';

  // Step 6.1: Agree on public random hash mask (0 key bits leaked)
  push({
    phase: 'verify',
    phaseIndex: 5,
    title: 'Phase 6 · Share Random Verification Mask',
    subtitle: `Publicly agree on binary mask m (${hashMask.length} bits) — 0 key bits revealed`,
    explanation:
      'Even after Cascade or Winnow finishes, an even number of hidden bit flips could slip past a parity check. To verify that Alice’s and Bob’s keys are truly identical without exposing the keys themselves, Alice picks a random binary mask m and shares it publicly. Neither party sends any key bit yet.',
    formula: `m = [${hashMask.join('')}]   ·   tag = ⊕ (k[i] · m[i]) mod 2`,
    formulaResult: 'Mask shared publicly · 0 key bits leaked',
    activeQubitIndex: null,
    showEveActive: false,
    siftRevealedCount: N,
    siftedIndices: [...siftedAll],
    sampleIndices: [...sampleIndices],
    reconcileIndices: [...reconcileIndices],
    sampleErrors,
    sampleTotal: sampleIndices.length,
    qberEstimate: qberEst,
    aborted: false,
    verifyState: {
      stage: 'mask',
      hashMask,
      inputBitsAlice: [...finalRecA],
      inputBitsBob: [...finalRecB],
      rawIndices: [...finalRecIndices],
      activeIndex: null,
      runningTagAlice: 0,
      runningTagBob: 0,
      aliceTag: tagA,
      bobTag: tagB,
      match: tagMatch,
      leakedBits: 0,
      failureProbability,
    },
    finalKeyAlice: [],
    finalKeyBob: [],
    binaryEntropy: hQber,
  });

  // Steps 6.2..6.(m+1): Compute running XOR tag locally bit-by-bit (0 public messages)
  let runA = 0;
  let runB = 0;
  for (let i = 0; i < finalRecA.length; i++) {
    const bitA = finalRecA[i];
    const bitB = finalRecB[i];
    const mBit = hashMask[i];
    const prodA = bitA & mBit;
    const prodB = bitB & mBit;
    const prevA = runA;
    const prevB = runB;
    runA ^= prodA;
    runB ^= prodB;
    const qi = finalRecIndices[i];

    push({
      phase: 'verify',
      phaseIndex: 5,
      title: `Hash Bit ${i + 1}/${finalRecA.length} · q${qi} (mask m[${i}] = ${mBit})`,
      subtitle:
        mBit === 1
          ? `Included in tag: XOR local bit into running checksum`
          : `Skipped (m[${i}] = 0): running checksum unchanged`,
      explanation:
        mBit === 1
          ? `Because mask bit m[${i}] is 1, Alice computes ${prevA} ⊕ ${bitA} = ${runA} and Bob computes ${prevB} ⊕ ${bitB} = ${runB} privately inside their own memory. Nothing is sent over the public channel during this loop.`
          : `Because mask bit m[${i}] is 0, q${qi} is multiplied by 0 and ignored. Both running checksums stay at Alice=${runA}, Bob=${runB}.`,
      formula: `acc_A = ${prevA} ⊕ (${bitA}·${mBit}) = ${runA}   ·   acc_B = ${prevB} ⊕ (${bitB}·${mBit}) = ${runB}`,
      formulaResult: 'Computed locally · 0 bits sent publicly',
      activeQubitIndex: qi,
      showEveActive: false,
      siftRevealedCount: N,
      siftedIndices: [...siftedAll],
      sampleIndices: [...sampleIndices],
      reconcileIndices: [...reconcileIndices],
      sampleErrors,
      sampleTotal: sampleIndices.length,
      qberEstimate: qberEst,
      aborted: false,
      verifyState: {
        stage: 'compute',
        hashMask,
        inputBitsAlice: [...finalRecA],
        inputBitsBob: [...finalRecB],
        rawIndices: [...finalRecIndices],
        activeIndex: i,
        runningTagAlice: runA,
        runningTagBob: runB,
        aliceTag: tagA,
        bobTag: tagB,
        match: tagMatch,
        leakedBits: 0,
        failureProbability,
      },
      finalKeyAlice: [],
      finalKeyBob: [],
      binaryEntropy: hQber,
    });
  }

  // Final Step of Phase 6: Exchange completed 1-bit tags publicly (1 bit leaked)
  leakedTotal += leakVer;

  push({
    phase: 'verify',
    phaseIndex: 5,
    title: tagMatch
      ? 'Phase 6 Complete · Verification Tags Match'
      : 'Phase 6 Alert · Verification Tag Mismatch',
    subtitle: `Publicly compare Tag_A = ${tagA} vs Tag_B = ${tagB} (1 verification bit leaked)`,
    explanation: tagMatch
      ? 'Alice and Bob exchange only their final 1-bit hash tags over the public channel — never the reconciled key bits. Because Tag_A = Tag_B, both proceed to Privacy Amplification (Phase 7), where this 1 leaked verification bit is subtracted from the final key length.'
      : 'Alice’s and Bob’s verification tags disagree! That proves at least one residual error survived reconciliation. In practice, Alice and Bob would discard this key or rerun reconciliation from scratch.',
    formula: `Tag_A (${tagA}) ${tagMatch ? '==' : '≠'} Tag_B (${tagB})   ·   leak_ver = ${leakVer} bit`,
    formulaResult: tagMatch
      ? 'Keys verified · proceed to Privacy Amplification'
      : 'Residual error detected · keys do NOT match',
    activeQubitIndex: null,
    showEveActive: false,
    siftRevealedCount: N,
    siftedIndices: [...siftedAll],
    sampleIndices: [...sampleIndices],
    reconcileIndices: [...reconcileIndices],
    sampleErrors,
    sampleTotal: sampleIndices.length,
    qberEstimate: qberEst,
    aborted: false,
    verifyState: {
      stage: 'compare',
      hashMask,
      inputBitsAlice: [...finalRecA],
      inputBitsBob: [...finalRecB],
      rawIndices: [...finalRecIndices],
      activeIndex: null,
      runningTagAlice: tagA,
      runningTagBob: tagB,
      aliceTag: tagA,
      bobTag: tagB,
      match: tagMatch,
      leakedBits: leakVer,
      failureProbability,
    },
    finalKeyAlice: [],
    finalKeyBob: [],
    binaryEntropy: hQber,
  });

  // --- PHASE 7: PRIVACY AMPLIFICATION (TOEPLITZ + CH. 6.3.1 THEOREM 1 & CACHIN BOUND) ---
  const nRec = finalRecA.length;
  const eveEntropyBits = Math.ceil(nRec * hQber);
  const leakedM = leakECForPrivacy + leakVer;
  const initialRenyiH2 = Math.max(0, nRec - eveEntropyBits);

  // Compare standard Leftover Hash Lemma vs. Chapter 6.3.1 Cachin + Theorem 1
  const lhlOutputLength = Math.max(0, nRec - leakECForPrivacy - leakVer - eveEntropyBits);
  const rawCachinForLen = initialRenyiH2 - leakedM - 2 * paSafetyS - 2;
  const cachinCForLen = Math.max(0, rawCachinForLen);
  const cachinOutputLength =
    cachinCForLen >= 2 ? Math.max(1, Math.floor(cachinCForLen) - 1) : Math.floor(cachinCForLen);

  const outLen = paMode === 'cachin' ? cachinOutputLength : lhlOutputLength;
  const t1 = computeTheorem1({
    initialRenyiH2,
    leakedM,
    confidenceParamS: paSafetyS,
    outputLengthK: outLen,
    epsilon: 1,
  });

  const makeAmplifyState = (
    stage: BB84AmplifyState['stage'],
    activeRow: number | null,
    outAState: (number | null)[],
    outBState: (number | null)[]
  ): BB84AmplifyState => ({
    stage,
    paMode,
    safetyS: paSafetyS,
    inputLength: nRec,
    leakEC: leakECForPrivacy,
    leakVer,
    leakedM,
    eveEntropyBits,
    initialRenyiH2,
    rawCachinC: t1.rawCachinC,
    cachinBoundC: t1.cachinBoundC,
    marginD: t1.marginD,
    eveLeakBoundBits: t1.eveLeakBoundBits,
    guaranteedEntropy: t1.guaranteedEntropy,
    confidencePct: t1.confidencePct,
    lhlOutputLength,
    cachinOutputLength,
    outputLength: outLen,
    toeplitzMatrix: toeplitz,
    activeRow,
    inputBitsAlice: [...finalRecA],
    inputBitsBob: [...finalRecB],
    outputBitsAlice: [...outAState],
    outputBitsBob: [...outBState],
  });

  const toeplitz = outLen > 0 ? buildToeplitzMatrix(outLen, nRec, 9091) : [];
  const emptyOut = Array(outLen).fill(null);

  if (paMode === 'cachin') {
    // Step 7.1: Cachin's reconciliation leakage bound
    push({
      phase: 'amplify',
      phaseIndex: 6,
      title: 'Phase 7a · Cachin Rényi Entropy Bound',
      subtitle: `Subtract |M| = ${leakedM} public bits and 2s + 2 = ${2 * paSafetyS + 2} safety penalty`,
      explanation: `Instead of guessing average Shannon entropy, Chapter 6.3.1 bounds Eve’s collision (Rényi) entropy H₂(X|Z'=zm) after reconciliation. Starting from H₂(X|Z=z) ≈ ${initialRenyiH2} bits, we subtract the |M| = ${leakedM} public reconciliation + verification bits plus Cachin’s finite-size penalty 2s + 2 (with s = ${paSafetyS}, confidence ≥ 1 − 2⁻ˢ = ${t1.confidencePct.toFixed(1)}%).`,
      formula: `c = H₂ − |M| − 2s − 2 = ${initialRenyiH2} − ${leakedM} − ${2 * paSafetyS} − 2 = ${t1.rawCachinC.toFixed(1)} → max(0) = ${t1.cachinBoundC.toFixed(1)} bits`,
      formulaResult: `With prob ≥ ${t1.confidencePct.toFixed(1)}%, Eve’s Rényi entropy is ≥ ${t1.cachinBoundC.toFixed(1)} bits`,
      activeQubitIndex: null,
      showEveActive: false,
      siftRevealedCount: N,
      siftedIndices: [...siftedAll],
      sampleIndices: [...sampleIndices],
      reconcileIndices: [...reconcileIndices],
      sampleErrors,
      sampleTotal: sampleIndices.length,
      qberEstimate: qberEst,
      aborted: false,
      amplifyState: makeAmplifyState('cachin', null, emptyOut, emptyOut),
      finalKeyAlice: [],
      finalKeyBob: [],
      binaryEntropy: hQber,
    });

    // Step 7.2: Theorem 1 security guarantee
    push({
      phase: 'amplify',
      phaseIndex: 6,
      title: 'Phase 7b · Theorem 1 Security Guarantee & Matrix Setup',
      subtitle: `Choose k = ${outLen} secret bits (margin d = c − k = ${t1.marginD.toFixed(1)} bits)`,
      explanation: `By Theorem 1 (universal-2 Toeplitz hashing, ε = 1), compressing ${nRec} reconciled bits to k = ${outLen} bits leaves Eve with at most 2^(−d)/ln 2 ≈ ${t1.eveLeakBoundBits.toFixed(3)} bits of information about the final key. Alice and Bob now share a public ${outLen} × ${nRec} Toeplitz matrix seed (${Math.max(0, outLen + nRec - 1)} seed bits, 0 secret bits leaked).`,
      formula: `H(K | U, Z′=zm) ≥ k − 2^(k−c)/ln 2 = ${outLen} − ${t1.eveLeakBoundBits.toFixed(3)} = ${t1.guaranteedEntropy.toFixed(3)} bits`,
      formulaResult:
        outLen > 0
          ? `Eve leak ≤ ${t1.eveLeakBoundBits.toFixed(3)} bits · ${outLen} × ${nRec} Toeplitz ready`
          : 'Cachin bound exhausted by leakage — increase raw qubits or lower s',
      activeQubitIndex: null,
      showEveActive: false,
      siftRevealedCount: N,
      siftedIndices: [...siftedAll],
      sampleIndices: [...sampleIndices],
      reconcileIndices: [...reconcileIndices],
      sampleErrors,
      sampleTotal: sampleIndices.length,
      qberEstimate: qberEst,
      aborted: false,
      amplifyState: makeAmplifyState('theorem1', null, emptyOut, emptyOut),
      finalKeyAlice: [],
      finalKeyBob: [],
      binaryEntropy: hQber,
    });
  } else {
    push({
      phase: 'amplify',
      phaseIndex: 6,
      title: 'Phase 7 · Compute Secure Key Length (Leftover Hash Lemma)',
      subtitle: `Shrink ${nRec} reconciled bits → ${outLen} secret bits via Toeplitz matrix`,
      explanation:
        'Even with identical keys, Eve may hold partial knowledge from quantum noise and leaked parity/verification bits. Alice and Bob publicly agree on a random Toeplitz matrix T and compress their key to length ℓ. (Switch to Theorem 1 + Cachin mode to include Chapter 6’s explicit 2s + 2 finite-size safety margin.)',
      formula: `ℓ = max(0, ${nRec} − ${leakECForPrivacy} (EC) − ${leakVer} (ver) − ${eveEntropyBits} (Eve)) = ${outLen}`,
      formulaResult:
        outLen > 0
          ? `Output matrix T has shape ${outLen} × ${nRec} (Cachin would yield ${cachinOutputLength} bits)`
          : 'Key exhausted by leakage — increase raw qubits',
      activeQubitIndex: null,
      showEveActive: false,
      siftRevealedCount: N,
      siftedIndices: [...siftedAll],
      sampleIndices: [...sampleIndices],
      reconcileIndices: [...reconcileIndices],
      sampleErrors,
      sampleTotal: sampleIndices.length,
      qberEstimate: qberEst,
      aborted: false,
      amplifyState: makeAmplifyState('toeplitz', null, emptyOut, emptyOut),
      finalKeyAlice: [],
      finalKeyBob: [],
      binaryEntropy: hQber,
    });
  }

  const outA: (number | null)[] = Array(outLen).fill(null);
  const outB: (number | null)[] = Array(outLen).fill(null);

  for (let r = 0; r < outLen; r++) {
    let sumA = 0;
    let sumB = 0;
    const terms: string[] = [];
    for (let c = 0; c < nRec; c++) {
      if (toeplitz[r][c] === 1) {
        sumA ^= finalRecA[c];
        sumB ^= finalRecB[c];
        terms.push(`k${c}`);
      }
    }
    outA[r] = sumA;
    outB[r] = sumB;

    push({
      phase: 'amplify',
      phaseIndex: 6,
      title: `Toeplitz Row ${r + 1} · Compute Secret Bit s${r}`,
      subtitle: `Dot product mod 2 of T[${r}] · K_rec`,
      explanation: `Multiply Row ${r + 1} of the shared Toeplitz matrix T by the reconciled key vector K_rec modulo 2 (XOR only the positions where T has a 1). Both Alice and Bob obtain secret bit s${r} = ${sumA}.`,
      formula: `s${r} = ${terms.length ? terms.join(' ⊕ ') : '0'} = ${sumA}`,
      formulaResult: `Alice s${r}=${sumA}  |  Bob s${r}=${sumB}  (${sumA === sumB ? 'match' : 'diff'})`,
      activeQubitIndex: null,
      showEveActive: false,
      siftRevealedCount: N,
      siftedIndices: [...siftedAll],
      sampleIndices: [...sampleIndices],
      reconcileIndices: [...reconcileIndices],
      sampleErrors,
      sampleTotal: sampleIndices.length,
      qberEstimate: qberEst,
      aborted: false,
      amplifyState: makeAmplifyState('toeplitz', r, outA, outB),
      finalKeyAlice: outA.filter((x): x is number => x !== null),
      finalKeyBob: outB.filter((x): x is number => x !== null),
      binaryEntropy: hQber,
    });
  }

  const finalA = outA.filter((x): x is number => x !== null);
  const finalB = outB.filter((x): x is number => x !== null);

  push({
    phase: 'complete',
    phaseIndex: 6,
    title: 'BB84 Complete · Shared Secret Key Established',
    subtitle: `${N} raw photons → ${siftedAll.length} sifted → ${nRec} reconciled → ${finalA.length} secret bits`,
    explanation: `Alice and Bob now share an identical ${finalA.length}-bit secret key (${finalA.join('') || 'none'}). Through photon polarization, basis sifting, QBER estimation, ${reconcileMethod === 'cascade' ? 'Cascade' : 'Winnow'} reconciliation, verification, and ${paMode === 'cachin' ? 'Chapter 6.3.1 Theorem 1 + Cachin Toeplitz hashing' : 'Toeplitz hashing'}, Eve’s information is bounded.`,
    formula:
      paMode === 'cachin' && finalA.length > 0
        ? `K_secret = [${finalA.join('')}] · Eve leak ≤ ${t1.eveLeakBoundBits.toFixed(3)} bits (conf ≥ ${t1.confidencePct.toFixed(1)}%)`
        : `K_secret = [${finalA.join('') || 'empty'}]  (${finalA.length} bits)`,
    formulaResult:
      finalA.length === finalB.length && finalA.every((v, i) => v === finalB[i])
        ? finalA.length > 0
          ? 'Alice and Bob keys match 100%'
          : 'Zero secret bits left — raise qubit count or switch to LHL'
        : 'Key mismatch — inspect reconciliation',
    activeQubitIndex: null,
    showEveActive: false,
    siftRevealedCount: N,
    siftedIndices: [...siftedAll],
    sampleIndices: [...sampleIndices],
    reconcileIndices: [...reconcileIndices],
    sampleErrors,
    sampleTotal: sampleIndices.length,
    qberEstimate: qberEst,
    aborted: false,
    amplifyState: makeAmplifyState('done', null, outA, outB),
    finalKeyAlice: finalA,
    finalKeyBob: finalB,
    binaryEntropy: hQber,
  });

  return steps;
}
