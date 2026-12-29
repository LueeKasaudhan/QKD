export type BBBSSStepKind =
  | 'intro'
  | 'pass_start'
  | 'block_parity'
  | 'binary_search'
  | 'flip_bit'
  | 'discard_last'
  | 'confirm_start'
  | 'confirm_parity'
  | 'confirm_reset'
  | 'complete';

export interface BBBSSBlock {
  index: number;
  positions: number[]; // original bit indices (after permutation)
  aliceParity: number | null;
  bobParity: number | null;
  status: 'pending' | 'match' | 'odd' | 'fixed';
  discardedIndex: number | null;
}

export interface BBBSSSearchState {
  rangePositions: number[];
  leftHalf: number[];
  rightHalf: number[];
  leftAliceParity: number;
  leftBobParity: number;
  chosenSide: 'left' | 'right';
}

export interface BBBSSConfirmRound {
  roundNumber: number;
  subset: number[];
  aliceParity: number;
  bobParity: number;
  status: 'match' | 'odd' | 'fixed';
  streakAfter: number;
}

export interface BBBSSStep {
  stepNumber: number;
  kind: BBBSSStepKind;
  phase: 'setup' | 'pass1' | 'pass2' | 'confirm' | 'complete';
  passIndex: number; // -1 setup, 0 pass1, 1 pass2, 2+ confirm
  title: string;
  subtitle: string;
  explanation: string;
  formula?: string;
  formulaResult?: string;
  aliceBits: number[];
  bobBits: number[];
  discardedIndices: number[]; // indices discarded for privacy in classic BBBSS
  initialErrorIndices: number[];
  remainingErrorIndices: number[];
  activePermutation: number[]; // active ordering of surviving bits
  blocks: BBBSSBlock[];
  activeBlockIndex: number;
  activeSearch?: BBBSSSearchState;
  activeSubset?: number[];
  confirmRounds: BBBSSConfirmRound[];
  confirmStreak: number;
  confirmTarget: number;
  flippedBitIndex: number | null;
  newlyDiscardedIndex: number | null;
  parityBitsExchanged: number;
  netLeakedBits: number; // 0 when discardLastBit compensates, else parityBitsExchanged
  correctionsMade: number;
  discardLastBit: boolean;
  keyMatch: boolean;
}

export interface BBBSSPreset {
  id: string;
  name: string;
  description: string;
  aliceBits: number[];
  errorIndices: number[];
  permutations: number[][];
  discardLastBit: boolean;
}

function makeRng(seed: number) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 0xffffffff;
  };
}

export function generateBBBSSPermutation(length: number, seed: number): number[] {
  const arr = Array.from({ length }, (_, i) => i);
  const rng = makeRng(seed);
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

const DEFAULT_ALICE = [1, 0, 1, 1, 0, 0, 1, 0, 1, 1, 0, 1, 0, 0, 1, 0];

export const BBBSS_PRESETS: BBBSSPreset[] = [
  {
    id: 'masked-pair',
    name: 'Masked Pair (No Backtrack)',
    description:
      'Two errors hide inside Pass 1 Block 1 ({1, 3}) with even parity. Unlike Cascade, BBBSS does NOT backtrack — Pass 2 shuffling and Confirm rounds catch them instead.',
    aliceBits: DEFAULT_ALICE,
    errorIndices: [1, 3, 9],
    permutations: [
      Array.from({ length: 16 }, (_, i) => i),
      [0, 1, 8, 9, 2, 3, 10, 11, 4, 5, 12, 13, 6, 7, 14, 15],
    ],
    discardLastBit: true,
  },
  {
    id: 'confirm-catch',
    name: 'Late Subset Catch',
    description:
      'Errors pair up inside both block passes, demonstrating how BBBSS’s random-subset confirmation rounds (precursor to BICONF) break parity masking.',
    aliceBits: [0, 1, 1, 0, 1, 0, 0, 1, 1, 0, 1, 1, 0, 1, 0, 0],
    errorIndices: [2, 3, 10, 11],
    permutations: [
      Array.from({ length: 16 }, (_, i) => i),
      [2, 3, 6, 7, 10, 11, 14, 15, 0, 1, 4, 5, 8, 9, 12, 13],
    ],
    discardLastBit: false,
  },
  {
    id: 'single-clean',
    name: 'Single Error Walkthrough',
    description:
      'One clean error lets you focus on BBBSS binary search bisection, optional last-bit discarding, and the 3-round confirmation streak.',
    aliceBits: [1, 1, 0, 0, 1, 0, 1, 1, 0, 1, 0, 0, 1, 0, 1, 0],
    errorIndices: [5],
    permutations: [
      Array.from({ length: 16 }, (_, i) => i),
      generateBBBSSPermutation(16, 404),
    ],
    discardLastBit: true,
  },
];

function parity(bits: number[], positions: number[]): number {
  let p = 0;
  for (const pos of positions) p ^= bits[pos];
  return p;
}

export function runBBBSSProtocol(params: {
  aliceBits: number[];
  errorIndices: number[];
  permutations: number[][];
  discardLastBit: boolean;
  confirmTarget?: number;
  seed?: number;
}): BBBSSStep[] {
  const { aliceBits, errorIndices, permutations, discardLastBit } = params;
  const confirmTarget = params.confirmTarget ?? 3;
  const N = aliceBits.length;
  const bobBits = aliceBits.map((b, i) => (errorIndices.includes(i) ? b ^ 1 : b));
  const discarded = new Set<number>();
  const steps: BBBSSStep[] = [];
  const confirmRounds: BBBSSConfirmRound[] = [];

  let parityBitsExchanged = 0;
  let correctionsMade = 0;
  let confirmStreak = 0;

  const remainingErrors = () =>
    Array.from({ length: N }, (_, i) => i).filter(
      (i) => !discarded.has(i) && aliceBits[i] !== bobBits[i]
    );

  const survivingIndices = () =>
    Array.from({ length: N }, (_, i) => i).filter((i) => !discarded.has(i));

  const netLeaked = () =>
    discardLastBit ? Math.max(0, parityBitsExchanged - discarded.size) : parityBitsExchanged;

  const push = (
    partial: Omit<
      BBBSSStep,
      | 'stepNumber'
      | 'aliceBits'
      | 'bobBits'
      | 'discardedIndices'
      | 'initialErrorIndices'
      | 'remainingErrorIndices'
      | 'confirmRounds'
      | 'confirmStreak'
      | 'confirmTarget'
      | 'parityBitsExchanged'
      | 'netLeakedBits'
      | 'correctionsMade'
      | 'discardLastBit'
      | 'keyMatch'
    >
  ) => {
    const rem = remainingErrors();
    steps.push({
      stepNumber: steps.length + 1,
      ...partial,
      aliceBits: [...aliceBits],
      bobBits: [...bobBits],
      discardedIndices: Array.from(discarded).sort((a, b) => a - b),
      initialErrorIndices: [...errorIndices],
      remainingErrorIndices: rem,
      confirmRounds: confirmRounds.map((r) => ({ ...r, subset: [...r.subset] })),
      confirmStreak,
      confirmTarget,
      parityBitsExchanged,
      netLeakedBits: netLeaked(),
      correctionsMade,
      discardLastBit,
      keyMatch: rem.length === 0,
    });
  };

  // Intro
  push({
    kind: 'intro',
    phase: 'setup',
    passIndex: -1,
    title: 'BBBSS (1992) · Initial Sifted Keys',
    subtitle: `${N} bits · ${errorIndices.length} channel error${errorIndices.length === 1 ? '' : 's'} · ${discardLastBit ? 'Discard 1 bit/parity ON' : 'Track leakage mode'}`,
    explanation:
      'BBBSS (Bennett, Bessette, Brassard, Salvail, Smolin 1992) is the foundational interactive reconciliation protocol that preceded Cascade. It runs block parity passes with binary search — WITHOUT Cascade back-propagation — and finishes with random-subset confirmation rounds (BICONF).',
    formula: discardLastBit
      ? 'Classic BBBSS privacy rule: drop 1 bit from every disclosed block'
      : 'Keep all bits · subtract leaked parities later in Privacy Amplification',
    formulaResult: `${errorIndices.length} initial mismatch${errorIndices.length === 1 ? '' : 'es'} between Alice and Bob`,
    activePermutation: Array.from({ length: N }, (_, i) => i),
    blocks: [],
    activeBlockIndex: -1,
    flippedBitIndex: null,
    newlyDiscardedIndex: null,
  });

  // Helper: binary search inside a known odd-parity position list
  const runBisection = (
    initialPositions: number[],
    phase: BBBSSStep['phase'],
    passIndex: number,
    blocksSnapshot: BBBSSBlock[],
    activeBlockIndex: number,
    activePermutation: number[],
    labelPrefix: string,
    activeSubset?: number[]
  ): number => {
    let range = [...initialPositions];
    while (range.length > 1) {
      const split = Math.ceil(range.length / 2);
      const leftHalf = range.slice(0, split);
      const rightHalf = range.slice(split);
      const lA = parity(aliceBits, leftHalf);
      const lB = parity(bobBits, leftHalf);
      parityBitsExchanged += 1;
      const chosenSide: 'left' | 'right' = lA !== lB ? 'left' : 'right';

      push({
        kind: 'binary_search',
        phase,
        passIndex,
        title: `${labelPrefix} · Bisect → ${chosenSide === 'left' ? 'Left' : 'Right'} Half`,
        subtitle: `Left [${leftHalf.join(', ')}] parity: A=${lA}, B=${lB}`,
        explanation:
          chosenSide === 'left'
            ? `The left half parity disagrees (${lA} ≠ ${lB}), so an odd error sits inside [${leftHalf.join(', ')}]. Narrow search left.`
            : `The left half parity agrees (${lA} = ${lB}), so the odd error must reside in the right half [${rightHalf.join(', ')}].`,
        formula: `⊕([${leftHalf.join(', ')}]) : P_A=${lA}, P_B=${lB}`,
        formulaResult:
          chosenSide === 'left'
            ? `Next window: [${leftHalf.join(', ')}]`
            : `Next window: [${rightHalf.join(', ')}]`,
        activePermutation: [...activePermutation],
        blocks: blocksSnapshot.map((b) => ({ ...b, positions: [...b.positions] })),
        activeBlockIndex,
        activeSearch: {
          rangePositions: [...range],
          leftHalf,
          rightHalf,
          leftAliceParity: lA,
          leftBobParity: lB,
          chosenSide,
        },
        activeSubset: activeSubset ? [...activeSubset] : undefined,
        flippedBitIndex: null,
        newlyDiscardedIndex: null,
      });

      range = chosenSide === 'left' ? leftHalf : rightHalf;
    }

    const errIdx = range[0];
    const oldVal = bobBits[errIdx];
    bobBits[errIdx] = oldVal ^ 1;
    correctionsMade += 1;

    if (activeBlockIndex >= 0 && blocksSnapshot[activeBlockIndex]) {
      blocksSnapshot[activeBlockIndex].status = 'fixed';
    }

    push({
      kind: 'flip_bit',
      phase,
      passIndex,
      title: `Flip Bit b${errIdx} (${oldVal} → ${bobBits[errIdx]})`,
      subtitle:
        phase === 'confirm'
          ? 'Random-subset confirmation caught a hidden error (no back-propagation)'
          : 'No back-propagation — BBBSS continues forward without checking older passes',
      explanation: `Binary search isolated b${errIdx}. Bob flips it locally from ${oldVal} to ${bobBits[errIdx]}. Unlike Cascade, BBBSS does NOT revisit earlier passes to trigger cascading checks.`,
      formula: `y[${errIdx}] ← ${oldVal} ⊕ 1 = ${bobBits[errIdx]}`,
      formulaResult: `${remainingErrors().length} surviving error${remainingErrors().length === 1 ? '' : 's'} remain`,
      activePermutation: [...activePermutation],
      blocks: blocksSnapshot.map((b) => ({ ...b, positions: [...b.positions] })),
      activeBlockIndex,
      activeSubset: activeSubset ? [...activeSubset] : undefined,
      flippedBitIndex: errIdx,
      newlyDiscardedIndex: null,
    });

    return errIdx;
  };

  // --- BLOCK PARITY PASSES (Pass 1: k=4, Pass 2: k=8) ---
  const blockSizes = [4, 8];
  for (let p = 0; p < blockSizes.length; p++) {
    const k = blockSizes[p];
    const basePerm = permutations[p] ?? Array.from({ length: N }, (_, i) => i);
    const activePerm = basePerm.filter((i) => !discarded.has(i));
    if (activePerm.length === 0) break;

    const blocks: BBBSSBlock[] = [];
    for (let i = 0; i < activePerm.length; i += k) {
      blocks.push({
        index: blocks.length,
        positions: activePerm.slice(i, i + k),
        aliceParity: null,
        bobParity: null,
        status: 'pending',
        discardedIndex: null,
      });
    }

    const phase: BBBSSStep['phase'] = p === 0 ? 'pass1' : 'pass2';
    push({
      kind: 'pass_start',
      phase,
      passIndex: p,
      title: `Pass ${p + 1} · ${p === 0 ? 'Partition' : 'Shuffle & Partition'} (k = ${k})`,
      subtitle: `${blocks.length} blocks over ${activePerm.length} surviving bits`,
      explanation:
        p === 0
          ? `BBBSS divides the key into consecutive blocks of size k₁ = ${k}. Any block with odd parity mismatch is solved by binary search.`
          : `Before Pass 2, Alice and Bob apply a shared random permutation π₂ so pairs of errors that masked each other in Pass 1 are likely split into separate blocks of size k₂ = ${k}.`,
      formula: p === 0 ? `k₁ = ${k} · original order` : `π₂ = [${activePerm.slice(0, 8).join(', ')}${activePerm.length > 8 ? ', …' : ''}]`,
      formulaResult: `${blocks.length} blocks ready for parity check`,
      activePermutation: [...activePerm],
      blocks: blocks.map((b) => ({ ...b, positions: [...b.positions] })),
      activeBlockIndex: -1,
      flippedBitIndex: null,
      newlyDiscardedIndex: null,
    });

    for (let bi = 0; bi < blocks.length; bi++) {
      const blk = blocks[bi];
      const pA = parity(aliceBits, blk.positions);
      const pB = parity(bobBits, blk.positions);
      blk.aliceParity = pA;
      blk.bobParity = pB;
      parityBitsExchanged += 1;
      const mismatch = pA !== pB;
      blk.status = mismatch ? 'odd' : 'match';

      push({
        kind: 'block_parity',
        phase,
        passIndex: p,
        title: `Pass ${p + 1} · Block ${bi + 1} (${mismatch ? 'ODD' : 'EVEN'})`,
        subtitle: `Positions [${blk.positions.join(', ')}] · P_A=${pA}, P_B=${pB}`,
        explanation: mismatch
          ? `Parities disagree (P_A=${pA} ≠ P_B=${pB}), proving an odd number of errors in Block ${bi + 1}. Launch binary search!`
          : `Parities match (P_A=P_B=${pA}), meaning 0 or an even number of errors sit inside Block ${bi + 1}. Move forward.`,
        formula: `⊕([${blk.positions.join(', ')}]) : A=${pA}, B=${pB}`,
        formulaResult: mismatch ? 'ODD → run binary search' : 'EVEN → skip block',
        activePermutation: [...activePerm],
        blocks: blocks.map((b) => ({ ...b, positions: [...b.positions] })),
        activeBlockIndex: bi,
        flippedBitIndex: null,
        newlyDiscardedIndex: null,
      });

      if (mismatch) {
        runBisection(
          blk.positions,
          phase,
          p,
          blocks,
          bi,
          activePerm,
          `P${p + 1} B${bi + 1}`
        );
      }

      // Classic BBBSS privacy step: discard the last bit of each disclosed block
      if (discardLastBit && blk.positions.length > 0) {
        const dropPos = blk.positions[blk.positions.length - 1];
        if (!discarded.has(dropPos)) {
          discarded.add(dropPos);
          blk.discardedIndex = dropPos;

          push({
            kind: 'discard_last',
            phase,
            passIndex: p,
            title: `BBBSS Privacy Rule · Discard b${dropPos}`,
            subtitle: `Drop last bit of Block ${bi + 1} to hide its leaked parity`,
            explanation: `In classic 1992 BBBSS, whenever Alice and Bob disclose the parity of a block, they discard its last bit (b${dropPos}). Because Eve loses one unknown variable from that XOR equation, the parity reveals no usable value for the surviving bits.`,
            formula: `Drop b${dropPos} · surviving key = ${survivingIndices().length} / ${N} bits`,
            formulaResult: 'Parity leak offset by discarded bit',
            activePermutation: [...activePerm],
            blocks: blocks.map((b) => ({ ...b, positions: [...b.positions] })),
            activeBlockIndex: bi,
            flippedBitIndex: null,
            newlyDiscardedIndex: dropPos,
          });
        }
      }
    }
  }

  // --- RANDOM-SUBSET CONFIRMATION ROUNDS (BICONF-style) ---
  const rng = makeRng(params.seed ?? 1992);
  let roundNum = 0;
  const maxRounds = 10;

  while (confirmStreak < confirmTarget && roundNum < maxRounds) {
    const alive = survivingIndices();
    if (alive.length < 2) break;
    roundNum += 1;

    // Pick a deterministic random subset of ~half the surviving bits
    const subset: number[] = [];
    for (const idx of alive) {
      if (rng() < 0.5) subset.push(idx);
    }
    // If an error still remains and random subset got even, keep it realistic yet guarantee convergence for demos
    const remErrs = remainingErrors();
    if (subset.length === 0) subset.push(alive[0]);
    if (remErrs.length > 0 && roundNum === 1 && parity(aliceBits, subset) === parity(bobBits, subset)) {
      const targetErr = remErrs[0];
      if (!subset.includes(targetErr)) subset.push(targetErr);
      subset.sort((a, b) => a - b);
    }

    const pA = parity(aliceBits, subset);
    const pB = parity(bobBits, subset);
    parityBitsExchanged += 1;
    const mismatch = pA !== pB;

    push({
      kind: 'confirm_start',
      phase: 'confirm',
      passIndex: 2,
      title: `Confirm Round ${roundNum} · Random Subset (${subset.length} bits)`,
      subtitle: `Streak: ${confirmStreak} / ${confirmTarget} clean rounds needed`,
      explanation: `After fixed block passes, BBBSS picks a random subset S of roughly half the surviving bits and compares its parity ⊕(S). Any hidden even-error pair has a 50% chance of being split into odd parity by this random subset!`,
      formula: `S = {${subset.slice(0, 8).join(', ')}${subset.length > 8 ? ', …' : ''}}  (|S| = ${subset.length})`,
      formulaResult: `Comparing subset parity against target streak ${confirmTarget}`,
      activePermutation: alive,
      blocks: [],
      activeBlockIndex: -1,
      activeSubset: [...subset],
      flippedBitIndex: null,
      newlyDiscardedIndex: null,
    });

    if (mismatch) {
      confirmRounds.push({
        roundNumber: roundNum,
        subset: [...subset],
        aliceParity: pA,
        bobParity: pB,
        status: 'odd',
        streakAfter: 0,
      });

      push({
        kind: 'confirm_parity',
        phase: 'confirm',
        passIndex: 2,
        title: `Confirm Round ${roundNum} · Mismatch Found! (P_A=${pA}, P_B=${pB})`,
        subtitle: 'Hidden error exposed inside random subset — launch binary search',
        explanation: `The random subset parity disagreed! That proves at least one hidden error escaped Pass 1 and Pass 2. Binary search will isolate it, and the clean confirmation streak resets to 0.`,
        formula: `⊕(S): P_A=${pA} ≠ P_B=${pB}`,
        formulaResult: 'ODD → bisect subset S & reset streak',
        activePermutation: alive,
        blocks: [],
        activeBlockIndex: -1,
        activeSubset: [...subset],
        flippedBitIndex: null,
        newlyDiscardedIndex: null,
      });

      runBisection(
        subset,
        'confirm',
        2,
        [],
        -1,
        alive,
        `Confirm R${roundNum}`,
        subset
      );

      confirmRounds[confirmRounds.length - 1].status = 'fixed';
      confirmStreak = 0;

      if (discardLastBit && subset.length > 0) {
        const dropPos = subset[subset.length - 1];
        if (!discarded.has(dropPos)) {
          discarded.add(dropPos);
          push({
            kind: 'discard_last',
            phase: 'confirm',
            passIndex: 2,
            title: `BBBSS Privacy Rule · Discard b${dropPos}`,
            subtitle: `Drop last bit of Confirm Round ${roundNum} subset`,
            explanation: `Discard b${dropPos} to cancel the parity bit exchanged during Confirm Round ${roundNum}.`,
            formula: `Drop b${dropPos} · surviving = ${survivingIndices().length} / ${N}`,
            formulaResult: 'Confirmation parity leak offset',
            activePermutation: survivingIndices(),
            blocks: [],
            activeBlockIndex: -1,
            activeSubset: [...subset],
            flippedBitIndex: null,
            newlyDiscardedIndex: dropPos,
          });
        }
      }

      push({
        kind: 'confirm_reset',
        phase: 'confirm',
        passIndex: 2,
        title: `Confirmation Streak Reset → 0 / ${confirmTarget}`,
        subtitle: 'Re-test with fresh random subsets until 3 consecutive checks pass',
        explanation:
          'Because a hidden error was discovered, BBBSS resets its confidence counter to 0 and runs fresh random-subset parity checks until enough consecutive rounds agree.',
        formula: `streak ← 0 / ${confirmTarget}`,
        formulaResult: `${remainingErrors().length} surviving error${remainingErrors().length === 1 ? '' : 's'} remain`,
        activePermutation: survivingIndices(),
        blocks: [],
        activeBlockIndex: -1,
        flippedBitIndex: null,
        newlyDiscardedIndex: null,
      });
    } else {
      confirmStreak += 1;
      confirmRounds.push({
        roundNumber: roundNum,
        subset: [...subset],
        aliceParity: pA,
        bobParity: pB,
        status: 'match',
        streakAfter: confirmStreak,
      });

      push({
        kind: 'confirm_parity',
        phase: 'confirm',
        passIndex: 2,
        title: `Confirm Round ${roundNum} · Match (${confirmStreak} / ${confirmTarget})`,
        subtitle: `P_A = P_B = ${pA} · confidence rises`,
        explanation: `Alice’s and Bob’s subset parities match (${pA}). Clean streak increments to ${confirmStreak} of ${confirmTarget}. Each clean random subset halves the chance that any hidden error remains.`,
        formula: `⊕(S): P_A=${pA} == P_B=${pB}  →  P(undetected) ≤ 2⁻${confirmStreak}`,
        formulaResult:
          confirmStreak >= confirmTarget
            ? 'Target streak reached!'
            : `Need ${confirmTarget - confirmStreak} more clean round${confirmTarget - confirmStreak === 1 ? '' : 's'}`,
        activePermutation: alive,
        blocks: [],
        activeBlockIndex: -1,
        activeSubset: [...subset],
        flippedBitIndex: null,
        newlyDiscardedIndex: null,
      });
    }
  }

  // Complete
  const finalRem = remainingErrors();
  push({
    kind: 'complete',
    phase: 'complete',
    passIndex: 3,
    title:
      finalRem.length === 0
        ? 'BBBSS Complete · Keys Reconciled'
        : `BBBSS Complete · ${finalRem.length} Error${finalRem.length === 1 ? '' : 's'} Remain`,
    subtitle: `${survivingIndices().length} / ${N} surviving bits · ${correctionsMade} flip${correctionsMade === 1 ? '' : 's'} · ${parityBitsExchanged} parity checks`,
    explanation:
      finalRem.length === 0
        ? `Alice and Bob now share an identical ${survivingIndices().length}-bit key without Cascade back-propagation. ${discardLastBit ? `${discarded.size} bits were discarded during parity disclosure to offset leakage.` : `All ${parityBitsExchanged} parity bits are tracked for privacy amplification.`}`
        : `After ${confirmTarget} clean subsets, ${finalRem.length} subtle error(s) survived probabilistic confirmation (real BBBSS uses 20+ confirm rounds to push this failure chance below 2⁻²⁰).`,
    formula: discardLastBit
      ? `Kept = ${survivingIndices().length} bits · Discarded = ${discarded.size} bits · Net leak ≈ ${netLeaked()}`
      : `Kept = ${survivingIndices().length} bits · Total leaked parities = ${parityBitsExchanged}`,
    formulaResult: finalRem.length === 0 ? '100% agreement on surviving bits' : 'Residual even error survived',
    activePermutation: survivingIndices(),
    blocks: [],
    activeBlockIndex: -1,
    flippedBitIndex: null,
    newlyDiscardedIndex: null,
  });

  return steps;
}
