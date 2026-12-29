import { BB84Step } from './bb84';
import { CascadeStep } from './cascade';
import { QuantumStep } from './quantum';
import { WinnowStep } from './winnow';

export type ShareStatus = 'none' | 'metadata' | 'partial' | 'revealed';

export interface PublicChannelMessage {
  stepIndex: number;
  direction: 'A → B' | 'B → A' | 'A ↔ B';
  kind: 'Bases' | 'Sample Bits' | 'Parity' | 'Syndrome' | 'Tag' | 'Matrix Seed' | 'Private';
  payload: string;
  keyBitsRevealed: boolean;
  bitsLeaked: number;
  note: string;
}

export interface StepChannelDisclosure {
  aliceShares: string;
  bobShares: string;
  rawBitsExposed: boolean;
  status: ShareStatus;
  eveLearns: string;
  currentMessage?: PublicChannelMessage;
}

export function deriveCascadeChannel(steps: CascadeStep[]): StepChannelDisclosure[] {
  return steps.map((s, idx) => {
    if (s.kind === 'intro') {
      return {
        aliceShares: 'Nothing (keys stay private)',
        bobShares: 'Nothing (keys stay private)',
        rawBitsExposed: false,
        status: 'none',
        eveLearns: 'Nothing — Alice and Bob hold sifted keys privately.',
      };
    }

    if (s.kind === 'pass_start') {
      const msg: PublicChannelMessage = {
        stepIndex: idx,
        direction: 'A ↔ B',
        kind: 'Private',
        payload:
          s.passIndex === 0
            ? `Block size k₁ = ${s.passes[0].blockSize}`
            : `Permutation seed π${s.passIndex + 1}, k${s.passIndex + 1} = ${s.passes[s.passIndex].blockSize}`,
        keyBitsRevealed: false,
        bitsLeaked: 0,
        note: 'Indices only — no bit values shared',
      };
      return {
        aliceShares: s.passIndex === 0 ? 'Block size only (no bits)' : `Permutation seed π${s.passIndex + 1} (no bits)`,
        bobShares: 'Uses same index ordering (no bits)',
        rawBitsExposed: false,
        status: 'metadata',
        eveLearns: 'Which bit positions are grouped together, NOT their values.',
        currentMessage: msg,
      };
    }

    if (s.kind === 'block_parity') {
      const blk = s.activeBlock ? s.passes[s.activeBlock.passIndex].blocks[s.activeBlock.blockIndex] : null;
      const pA = blk?.aliceParity ?? 0;
      const pB = blk?.bobParity ?? 0;
      const msg: PublicChannelMessage = {
        stepIndex: idx,
        direction: 'A ↔ B',
        kind: 'Parity',
        payload: `P${s.activeBlock!.passIndex + 1} B${s.activeBlock!.blockIndex + 1}: P_A=${pA}, P_B=${pB}`,
        keyBitsRevealed: false,
        bitsLeaked: 1,
        note: '1 parity relation leaked — individual bits stay secret',
      };
      return {
        aliceShares: `Parity bit P_A = ${pA} (NOT raw bits)`,
        bobShares: `Parity bit P_B = ${pB} (NOT raw bits)`,
        rawBitsExposed: false,
        status: 'partial',
        eveLearns: `Only the XOR parity (${pA}) of [${blk?.positions.join(', ')}] — not the individual bits.`,
        currentMessage: msg,
      };
    }

    if (s.kind === 'binary_search' && s.activeSearch) {
      const msg: PublicChannelMessage = {
        stepIndex: idx,
        direction: 'A ↔ B',
        kind: 'Parity',
        payload: `Half [${s.activeSearch.leftHalf.join(',')}]: P_A=${s.activeSearch.leftAliceParity}, P_B=${s.activeSearch.leftBobParity}`,
        keyBitsRevealed: false,
        bitsLeaked: 1,
        note: '1 parity bit leaked during bisection',
      };
      return {
        aliceShares: `Left-half parity P_A = ${s.activeSearch.leftAliceParity}`,
        bobShares: `Left-half parity P_B = ${s.activeSearch.leftBobParity}`,
        rawBitsExposed: false,
        status: 'partial',
        eveLearns: `XOR of left half [${s.activeSearch.leftHalf.join(', ')}]; individual bits remain hidden.`,
        currentMessage: msg,
      };
    }

    if (s.kind === 'flip_bit') {
      return {
        aliceShares: 'Nothing sent',
        bobShares: 'Flips bit locally (never sent publicly)',
        rawBitsExposed: false,
        status: 'none',
        eveLearns: `Sees no raw bit value — Bob flips b${s.flippedBitIndex} privately inside his own memory.`,
      };
    }

    if (s.kind === 'cascade_trigger' || s.kind === 'cascade_resolved') {
      return {
        aliceShares: 'Nothing sent (uses stored parity)',
        bobShares: 'Updates local parity record only',
        rawBitsExposed: false,
        status: 'none',
        eveLearns: 'No new message sent — Cascade checks previously stored parities in memory.',
      };
    }

    return {
      aliceShares: 'Done (keys private)',
      bobShares: 'Done (keys private)',
      rawBitsExposed: false,
      status: 'none',
      eveLearns: `${s.parityBitsLeaked} total parity relations leaked — removed later in privacy amplification.`,
    };
  });
}

export function deriveWinnowChannel(steps: WinnowStep[]): StepChannelDisclosure[] {
  return steps.map((s, idx) => {
    const blk = s.activeBlockIndex >= 0 ? s.blocks[s.activeBlockIndex] : null;

    if (s.kind === 'intro' || s.kind === 'block_focus') {
      return {
        aliceShares: 'Nothing (keys stay private)',
        bobShares: 'Nothing (keys stay private)',
        rawBitsExposed: false,
        status: 'none',
        eveLearns: 'Nothing — Alice and Bob select their local 7-bit blocks privately.',
      };
    }

    if (s.kind === 'pre_parity' && blk) {
      const msg: PublicChannelMessage = {
        stepIndex: idx,
        direction: 'A ↔ B',
        kind: 'Parity',
        payload: `B${blk.blockIndex + 1} pre-parity: P_A=${blk.alicePreParity}, P_B=${blk.bobPreParity}`,
        keyBitsRevealed: false,
        bitsLeaked: 1,
        note: '1 overall parity bit leaked (pos 7 dropped next)',
      };
      return {
        aliceShares: `Overall parity P_A = ${blk.alicePreParity} (no raw bits)`,
        bobShares: `Overall parity P_B = ${blk.bobPreParity} (no raw bits)`,
        rawBitsExposed: false,
        status: 'partial',
        eveLearns: '1-bit parity sum of the 7-bit block. Position 7 will be discarded to cancel this leak.',
        currentMessage: msg,
      };
    }

    if (s.kind === 'syndrome_row' && blk && s.activeSyndromeRow !== null) {
      const rowLabel = s.activeSyndromeRow === 0 ? 's₄' : s.activeSyndromeRow === 1 ? 's₂' : 's₁';
      const valA = blk.aliceSyndrome?.[s.activeSyndromeRow] ?? 0;
      const valB = blk.bobSyndrome?.[s.activeSyndromeRow] ?? 0;
      const msg: PublicChannelMessage = {
        stepIndex: idx,
        direction: 'A ↔ B',
        kind: 'Syndrome',
        payload: `B${blk.blockIndex + 1} ${rowLabel}: A=${valA}, B=${valB}`,
        keyBitsRevealed: false,
        bitsLeaked: 1,
        note: '1 syndrome parity bit shared publicly',
      };
      return {
        aliceShares: `Syndrome bit ${rowLabel} = ${valA} (NOT raw bits)`,
        bobShares: `Syndrome bit ${rowLabel} = ${valB} (NOT raw bits)`,
        rawBitsExposed: false,
        status: 'partial',
        eveLearns: `Only the linear XOR parity (${rowLabel}) of 4 positions — raw bits stay hidden.`,
        currentMessage: msg,
      };
    }

    if (s.kind === 'syndrome_diff') {
      return {
        aliceShares: 'Nothing new sent',
        bobShares: 'XORs syndromes locally to find error index',
        rawBitsExposed: false,
        status: 'none',
        eveLearns: 'Computes the same difference S_d from the 3 leaked syndrome bits, NOT the bit values.',
      };
    }

    if (s.kind === 'flip_bit') {
      return {
        aliceShares: 'Nothing sent',
        bobShares: 'Flips target bit locally (never sent publicly)',
        rawBitsExposed: false,
        status: 'none',
        eveLearns: 'Cannot see the flipped bit value — Bob corrects it locally.',
      };
    }

    if (s.kind === 'discard_parity_bits' || s.kind === 'discard_pre_parity') {
      const dropped = blk?.discardedLocalPositions.join(', ') ?? '1, 2, 4';
      return {
        aliceShares: `Drops local pos {${dropped}} privately`,
        bobShares: `Drops local pos {${dropped}} privately`,
        rawBitsExposed: false,
        status: 'metadata',
        eveLearns: 'Leaked parity relations are cancelled by discarding those key positions.',
      };
    }

    return {
      aliceShares: 'Done (keys private)',
      bobShares: 'Done (keys private)',
      rawBitsExposed: false,
      status: 'none',
      eveLearns: `${s.leakedBits} syndrome/parity bits exchanged — compensated by discarded positions.`,
    };
  });
}

export function deriveBB84Channel(steps: BB84Step[]): StepChannelDisclosure[] {
  return steps.map((s, idx) => {
    if (s.phase === 'prepare' || s.phase === 'transmit') {
      return {
        aliceShares: 'Sends quantum photons only (NO public bits)',
        bobShares: 'Measures privately (NO public bits)',
        rawBitsExposed: false,
        status: 'none',
        eveLearns: s.showEveActive
          ? 'Only what she risks measuring on the quantum fiber (leaves disturbance!).'
          : 'Nothing on the public channel during quantum transmission.',
      };
    }

    if (s.phase === 'sift') {
      if (s.activeQubitIndex !== null) {
        const q = s.qubits[s.activeQubitIndex];
        const msg: PublicChannelMessage = {
          stepIndex: idx,
          direction: 'A ↔ B',
          kind: 'Bases',
          payload: `q${q.index}: A=${q.aliceBasis}, B=${q.bobBasis} → ${q.basisMatch ? 'KEEP' : 'DROP'}`,
          keyBitsRevealed: false,
          bitsLeaked: 0,
          note: 'Bases only — bit values (0/1) NEVER announced',
        };
        return {
          aliceShares: `Basis ${q.aliceBasis} for q${q.index} ONLY (NO bit value)`,
          bobShares: `Basis ${q.bobBasis} for q${q.index} ONLY (NO bit value)`,
          rawBitsExposed: false,
          status: 'metadata',
          eveLearns: q.basisMatch
            ? `Bases matched on q${q.index}, NOT whether the bit is 0 or 1.`
            : `Bases mismatched on q${q.index} — both discard it.`,
          currentMessage: msg,
        };
      }

      const matchedPreview = s.siftedIndices.slice(0, 6).map((i) => `q${i}:${s.qubits[i].aliceBasis}`).join(', ');
      const msg: PublicChannelMessage = {
        stepIndex: idx,
        direction: 'A ↔ B',
        kind: 'Bases',
        payload: `Sifted summary: ${s.siftedIndices.length} kept (${matchedPreview}${s.siftedIndices.length > 6 ? ', …' : ''})`,
        keyBitsRevealed: false,
        bitsLeaked: 0,
        note: 'Bit values (0/1) remain completely private',
      };
      return {
        aliceShares: 'Confirmed matching indices ONLY — NO bit values',
        bobShares: 'Confirmed matching indices ONLY — NO bit values',
        rawBitsExposed: false,
        status: 'metadata',
        eveLearns: 'Which indices matched bases, NOT whether each bit is 0 or 1.',
        currentMessage: msg,
      };
    }

    if (s.phase === 'estimate') {
      if (s.activeQubitIndex !== null) {
        const q = s.qubits[s.activeQubitIndex];
        const msg: PublicChannelMessage = {
          stepIndex: idx,
          direction: 'A ↔ B',
          kind: 'Sample Bits',
          payload: `q${q.index}: A=${q.aliceBit}, B=${q.bobBit} → ${q.isError ? 'MISMATCH' : 'MATCH'}`,
          keyBitsRevealed: true,
          bitsLeaked: 1,
          note: 'Raw sample bit exposed — discarded immediately!',
        };
        return {
          aliceShares: `YES — reveals raw bit A=${q.aliceBit} for q${q.index} (discarded!)`,
          bobShares: `YES — reveals raw bit B=${q.bobBit} for q${q.index} (discarded!)`,
          rawBitsExposed: true,
          status: 'revealed',
          eveLearns: `Learns exact value of q${q.index} (${q.aliceBit}), so Alice & Bob throw q${q.index} away.`,
          currentMessage: msg,
        };
      }

      if (s.qberEstimate === null) {
        const msg: PublicChannelMessage = {
          stepIndex: idx,
          direction: 'A ↔ B',
          kind: 'Sample Bits',
          payload: `Select sample indices {${s.sampleIndices.map((i) => `q${i}`).join(', ')}}`,
          keyBitsRevealed: false,
          bitsLeaked: 0,
          note: 'Choosing test positions (bits revealed next)',
        };
        return {
          aliceShares: 'Sample indices only',
          bobShares: 'Prepares sample bits',
          rawBitsExposed: false,
          status: 'metadata',
          eveLearns: 'Which indices are selected for testing.',
          currentMessage: msg,
        };
      }

      return {
        aliceShares: `All ${s.sampleIndices.length} sample bits already revealed & discarded`,
        bobShares: `All ${s.sampleIndices.length} sample bits already revealed & discarded`,
        rawBitsExposed: true,
        status: 'revealed',
        eveLearns: `Knows the discarded sample {${s.sampleIndices.map((i) => `q${i}`).join(', ')}}, NOT the remaining ${s.reconcileIndices.length} private bits.`,
      };
    }

    if (s.phase === 'reconcile' && s.reconcileDetail) {
      if (s.reconcileDetail.mode === 'cascade') {
        const isFlip = s.reconcileDetail.flippedLocalIndex !== undefined;
        if (isFlip) {
          return {
            aliceShares: 'Nothing sent',
            bobShares: 'Flips error bit locally (NOT sent publicly)',
            rawBitsExposed: false,
            status: 'none',
            eveLearns: 'No raw bit value sent — Bob flips it in private memory.',
          };
        }
        const msg: PublicChannelMessage = {
          stepIndex: idx,
          direction: 'A ↔ B',
          kind: 'Parity',
          payload: s.formula ?? s.subtitle,
          keyBitsRevealed: false,
          bitsLeaked: 1,
          note: 'Parity check only — raw key bits stay private',
        };
        return {
          aliceShares: 'Block/half parity bit only (NO raw bits)',
          bobShares: 'Block/half parity bit only (NO raw bits)',
          rawBitsExposed: false,
          status: 'partial',
          eveLearns: '1 parity relation on the current block/half, not individual bit values.',
          currentMessage: msg,
        };
      }

      const winnow = s.reconcileDetail;
      if (winnow.discardedLocalIndices.length > 0 && winnow.extraParityChecked) {
        const blockStart = winnow.blockIndices[0] ?? 0;
        const posLabels = winnow.discardedLocalIndices
          .filter((li) => winnow.blockIndices.includes(li))
          .map((li) => li - blockStart + 1)
          .join(', ');
        return {
          aliceShares: `Discards positions {${posLabels}} privately`,
          bobShares: `Discards positions {${posLabels}} privately`,
          rawBitsExposed: false,
          status: 'metadata',
          eveLearns: 'Discarding compensates for the 3 leaked syndrome bits in this block.',
        };
      }

      const msg: PublicChannelMessage = {
        stepIndex: idx,
        direction: 'A ↔ B',
        kind: 'Syndrome',
        payload: `S_A=[${s.reconcileDetail.aliceSyndrome?.join('') ?? ''}], S_B=[${s.reconcileDetail.bobSyndrome?.join('') ?? ''}]`,
        keyBitsRevealed: false,
        bitsLeaked: 3,
        note: '3-bit syndrome exchanged (no raw key bits revealed)',
      };
      return {
        aliceShares: '3-bit Hamming syndrome ONLY (no raw bits)',
        bobShares: '3-bit Hamming syndrome ONLY (no raw bits)',
        rawBitsExposed: false,
        status: 'partial',
        eveLearns: '3 parity sums of the 7-bit block — positions {1, 2, 4} dropped next.',
        currentMessage: msg,
      };
    }

    if (s.phase === 'verify' && s.verifyState) {
      if (s.verifyState.stage === 'mask') {
        const msg: PublicChannelMessage = {
          stepIndex: idx,
          direction: 'A → B',
          kind: 'Matrix Seed',
          payload: `Hash mask m = [${s.verifyState.hashMask.join('')}]`,
          keyBitsRevealed: false,
          bitsLeaked: 0,
          note: 'Random mask shared publicly — 0 key bits revealed',
        };
        return {
          aliceShares: `Random mask m (${s.verifyState.hashMask.length} bits) — NO key bits`,
          bobShares: 'Uses same public mask m (no bits sent)',
          rawBitsExposed: false,
          status: 'metadata',
          eveLearns: 'Only which positions will be XORed, NOT the reconciled key values.',
          currentMessage: msg,
        };
      }

      if (s.verifyState.stage === 'compute') {
        return {
          aliceShares: 'Nothing sent (computes XOR tag locally)',
          bobShares: 'Nothing sent (computes XOR tag locally)',
          rawBitsExposed: false,
          status: 'none',
          eveLearns: 'Nothing new — both sides compute their checksum privately in memory.',
        };
      }

      const msg: PublicChannelMessage = {
        stepIndex: idx,
        direction: 'A ↔ B',
        kind: 'Tag',
        payload: `Verification tag: A=${s.verifyState.aliceTag}, B=${s.verifyState.bobTag}`,
        keyBitsRevealed: false,
        bitsLeaked: s.verifyState.leakedBits,
        note: '1-bit checksum tag only (subtracted in Phase 7)',
      };
      return {
        aliceShares: `1-bit hash tag (${s.verifyState.aliceTag}) — NOT raw bits`,
        bobShares: `1-bit hash tag (${s.verifyState.bobTag}) — NOT raw bits`,
        rawBitsExposed: false,
        status: 'partial',
        eveLearns: 'Only a 1-bit parity checksum over the entire reconciled key.',
        currentMessage: msg,
      };
    }

    if (s.phase === 'amplify' && s.amplifyState) {
      const isSeedStep = s.amplifyState.activeRow === null;
      return {
        aliceShares: isSeedStep ? 'Random Toeplitz matrix seed T (NO key bits)' : 'Nothing sent (computes locally)',
        bobShares: isSeedStep ? 'Uses same public matrix T (NO key bits)' : 'Nothing sent (computes locally)',
        rawBitsExposed: false,
        status: isSeedStep ? 'metadata' : 'none',
        eveLearns: 'Knows the matrix T, but without K_rec cannot predict the shorter secret key.',
        currentMessage: isSeedStep
          ? {
              stepIndex: idx,
              direction: 'A → B',
              kind: 'Matrix Seed',
              payload: `Public Toeplitz seed (${s.amplifyState.outputLength}×${s.amplifyState.inputLength})`,
              keyBitsRevealed: false,
              bitsLeaked: 0,
              note: 'Only random hash matrix shared — secret key stays private',
            }
          : undefined,
      };
    }

    return {
      aliceShares: 'Nothing (final key is private)',
      bobShares: 'Nothing (final key is private)',
      rawBitsExposed: false,
      status: 'none',
      eveLearns: s.aborted
        ? 'Session aborted — no usable key exists.'
        : 'Zero knowledge of the final shortened secret key.',
    };
  });
}

export function deriveQuantumChannel(steps: QuantumStep[]): StepChannelDisclosure[] {
  return steps.map(() => ({
    aliceShares: 'Local circuit (no public channel)',
    bobShares: 'Local circuit (no public channel)',
    rawBitsExposed: false,
    status: 'none',
    eveLearns: 'N/A — single-device quantum gate simulation.',
  }));
}
