import { binaryEntropy as bb84BinaryEntropy } from '../algorithms/bb84';
import { runQuantumCircuit } from '../algorithms/quantum';
import { HAMMING_H } from '../algorithms/winnow';

export function parseBits(raw: string): number[] {
  const cleaned = raw.replace(/\s+/g, '');
  if (!/^[01]+$/.test(cleaned)) return [];
  return cleaned.split('').map((ch) => (ch === '1' ? 1 : 0));
}

export function xorBit(a: number, b: number): number {
  return (a & 1) ^ (b & 1);
}

export function xorStrings(a: number[], b: number[]): number[] {
  const len = Math.min(a.length, b.length);
  return Array.from({ length: len }, (_, i) => xorBit(a[i], b[i]));
}

export function computeParity(bits: number[]): number {
  let p = 0;
  for (const b of bits) {
    p = (p + (b & 1)) % 2;
  }
  return p;
}

export interface ParityTraceStep {
  index: number; // 0-based
  bit: number;
  prevParity: number;
  rawSum: number;
  nextParity: number;
}

export function traceParity(bits: number[]): ParityTraceStep[] {
  const steps: ParityTraceStep[] = [];
  let running = 0;
  for (let i = 0; i < bits.length; i++) {
    const bit = bits[i] & 1;
    const rawSum = running + bit;
    const nextParity = rawSum % 2;
    steps.push({
      index: i,
      bit,
      prevParity: running,
      rawSum,
      nextParity,
    });
    running = nextParity;
  }
  return steps;
}

/**
 * Exact probability that a block of k bits has an ODD number of flips,
 * assuming independent bit-flip errors each occurring with probability p.
 * Formula: P(odd) = 1/2 * (1 - (1 - 2p)^k)
 */
export function oddErrorProbability(blockSizeK: number, errorRateP: number): number {
  const k = Math.max(0, Math.round(blockSizeK));
  const p = Math.min(1, Math.max(0, errorRateP));
  return 0.5 * (1 - Math.pow(1 - 2 * p, k));
}

/**
 * Re-exported directly from the BB84 simulation so math lessons and simulations stay identical.
 */
export function binaryEntropy(p: number): number {
  return bb84BinaryEntropy(p);
}

/**
 * Computes the Hamming(7,4) 3-bit syndrome [s4, s2, s1] using the exact matrix H from Winnow.
 */
export function hammingSyndrome74(bits: number[]): [number, number, number] {
  if (bits.length !== 7) {
    throw new Error('hammingSyndrome74 expects exactly 7 bits');
  }
  const s: [number, number, number] = [0, 0, 0];
  for (let row = 0; row < 3; row++) {
    let acc = 0;
    for (let col = 0; col < 7; col++) {
      if (HAMMING_H[row][col] === 1) {
        acc ^= bits[col] & 1;
      }
    }
    s[row] = acc;
  }
  return s;
}

/**
 * Computes the Hamming(7,4) syndrome difference when a single 1-indexed position (1..7) flips.
 */
export function hammingSingleErrorSyndrome(errorPos1Based: number): string {
  const alice = [1, 0, 1, 0, 1, 1, 0];
  const bob = alice.map((b, idx) => (idx === errorPos1Based - 1 ? b ^ 1 : b));
  const sA = hammingSyndrome74(alice);
  const sB = hammingSyndrome74(bob);
  return [sA[0] ^ sB[0], sA[1] ^ sB[1], sA[2] ^ sB[2]].join('');
}

/**
 * Runs a real 1-qubit Hadamard gate on |0> using the site's Quantum Circuits simulator.
 */
export function hadamardOnZeroProbabilities(): { p0: number; p1: number } {
  const steps = runQuantumCircuit(1, [{ id: 'test-h', gate: 'H', target: 0 }]);
  const finalStep = steps[steps.length - 1];
  return {
    p0: finalStep.amplitudes[0].prob,
    p1: finalStep.amplitudes[1].prob,
  };
}

/**
 * Converts a bit array [b_{n-1}, ..., b_0] to its unsigned base-10 integer value.
 */
export function bitsToDecimal(bits: number[]): number {
  let total = 0;
  for (const b of bits) {
    total = total * 2 + (b & 1);
  }
  return total;
}

/**
 * Converts a non-negative integer to a binary bit array of at least minWidth bits.
 */
export function decimalToBits(value: number, minWidth = 1): number[] {
  const safe = Math.max(0, Math.floor(value));
  const raw = safe.toString(2);
  const padded = raw.padStart(Math.max(minWidth, raw.length), '0');
  return padded.split('').map((c) => (c === '1' ? 1 : 0));
}

/**
 * True mathematical modulo that always returns a value in [0, modulus - 1].
 */
export function modWrap(value: number, modulus: number): number {
  const m = Math.max(1, Math.floor(modulus));
  return ((Math.floor(value) % m) + m) % m;
}

/**
 * Modular exponentiation (base^exp) mod modulus via binary exponentiation.
 */
export function modPow(base: number, exp: number, modulus: number): number {
  const m = Math.max(1, Math.floor(modulus));
  let result = 1 % m;
  let b = modWrap(base, m);
  let e = Math.max(0, Math.floor(exp));
  while (e > 0) {
    if (e & 1) result = (result * b) % m;
    e >>= 1;
    b = (b * b) % m;
  }
  return result;
}

/**
 * Simple primality check for small integers used in the optional mod p lab.
 */
export function isPrimeSmall(n: number): boolean {
  const v = Math.floor(n);
  if (v < 2) return false;
  if (v === 2) return true;
  if (v % 2 === 0) return false;
  for (let d = 3; d * d <= v; d += 2) {
    if (v % d === 0) return false;
  }
  return true;
}

/**
 * Exact QBER = errors / compared bits. Returns 0 if compared === 0.
 */
export function computeQber(errors: number, compared: number): number {
  if (compared <= 0) return 0;
  return errors / compared;
}

/**
 * Exact asymptotic BB84 Shor-Preskill secret key fraction: max(0, 1 - 2 * h(qber)).
 */
export function bb84AsymptoticRate(qber: number): number {
  return Math.max(0, 1 - 2 * binaryEntropy(qber));
}

/**
 * Expected QBER caused by an intercept-resend Eve intercepting a fraction f in [0, 1]
 * on top of independent channel noise q0:
 * Eve induces a 25% flip rate on each intercepted sifted bit.
 * Combined QBER = q0 * (1 - 0.25*f) + (1 - q0) * (0.25*f).
 */
export function expectedQberWithEve(channelNoise: number, eveFraction: number): number {
  const q0 = Math.min(0.5, Math.max(0, channelNoise));
  const f = Math.min(1, Math.max(0, eveFraction));
  const eEve = 0.25 * f;
  return q0 * (1 - eEve) + (1 - q0) * eEve;
}

/**
 * Probability that a block of k bits has a strictly EVEN (> 0) number of errors
 * — i.e., errors exist in the block, yet parity completely misses them!
 */
export function hiddenEvenErrorProbability(blockSizeK: number, errorRateP: number): number {
  const k = Math.max(0, Math.round(blockSizeK));
  const p = Math.min(1, Math.max(0, errorRateP));
  const pZero = Math.pow(1 - p, k);
  const pOdd = oddErrorProbability(k, p);
  return Math.max(0, 1 - pZero - pOdd);
}

export interface BinarySearchErrorStep {
  step: number;
  low: number; // 0-based inclusive
  high: number; // 0-based inclusive
  mid: number; // split end of left half
  leftAliceParity: number;
  leftBobParity: number;
  leftMismatch: boolean;
  chosenHalf: 'left' | 'right' | 'found';
  note: string;
}

/**
 * Traces BINARY (bisection) on Alice's and Bob's equal-length blocks.
 * If the initial block has odd parity difference, it is guaranteed to pinpoint one error.
 */
export function traceBinarySearchError(
  aliceBits: number[],
  bobBits: number[]
): { steps: BinarySearchErrorStep[]; foundIndex: number; totalChecks: number } {
  const n = Math.min(aliceBits.length, bobBits.length);
  const steps: BinarySearchErrorStep[] = [];
  if (n === 0) return { steps, foundIndex: -1, totalChecks: 0 };

  let low = 0;
  let high = n - 1;
  let stepNum = 1;

  while (low < high) {
    const mid = Math.floor((low + high) / 2);
    const leftAlice = computeParity(aliceBits.slice(low, mid + 1));
    const leftBob = computeParity(bobBits.slice(low, mid + 1));
    const leftMismatch = leftAlice !== leftBob;
    steps.push({
      step: stepNum++,
      low,
      high,
      mid,
      leftAliceParity: leftAlice,
      leftBobParity: leftBob,
      leftMismatch,
      chosenHalf: leftMismatch ? 'left' : 'right',
      note: leftMismatch
        ? `Left half [${low + 1}..${mid + 1}] has odd parity mismatch → an odd number of errors sits inside it.`
        : `Left half [${low + 1}..${mid + 1}] matches parity → keep the right half [${mid + 2}..${high + 1}].`,
    });
    if (leftMismatch) {
      high = mid;
    } else {
      low = mid + 1;
    }
  }

  steps.push({
    step: stepNum,
    low,
    high,
    mid: low,
    leftAliceParity: aliceBits[low] & 1,
    leftBobParity: bobBits[low] & 1,
    leftMismatch: aliceBits[low] !== bobBits[low],
    chosenHalf: 'found',
    note:
      aliceBits[low] !== bobBits[low]
        ? `Single bit #${low + 1} reached: Alice has ${aliceBits[low]}, Bob has ${bobBits[low]}. Flip bit #${low + 1}!`
        : `Single bit #${low + 1} matches — this happens when the starting block had an even number of errors.`,
  });

  return { steps, foundIndex: low, totalChecks: steps.length - 1 };
}

/**
 * Deterministic seeded PRNG (Mulberry32) so permutation demos are reproducible.
 */
export function seededRandom(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * Generates a Fisher-Yates permutation of [0, 1, ..., n-1].
 */
export function makePermutation(n: number, seed: number): number[] {
  const arr = Array.from({ length: Math.max(0, n) }, (_, i) => i);
  const rand = seededRandom(seed);
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

/**
 * Probability that two hidden errors placed uniformly at random in an N-bit key
 * land in DIFFERENT blocks after a random permutation into blocks of size k.
 * Exact formula (hypergeometric, without replacement):
 * P(split) = 1 - (k - 1) / (N - 1)
 */
export function twoErrorSplitProbability(keyLengthN: number, blockSizeK: number): number {
  const N = Math.max(2, Math.round(keyLengthN));
  const k = Math.min(N, Math.max(1, Math.round(blockSizeK)));
  return Math.max(0, Math.min(1, 1 - (k - 1) / (N - 1)));
}

/**
 * Full Hamming(7,4) syndrome comparison using the exact matrix H from Winnow.
 */
export function compareHamming74(alice: number[], bob: number[]) {
  const sA = hammingSyndrome74(alice);
  const sB = hammingSyndrome74(bob);
  const diff: [number, number, number] = [
    sA[0] ^ sB[0],
    sA[1] ^ sB[1],
    sA[2] ^ sB[2],
  ];
  const decimal = diff[0] * 4 + diff[1] * 2 + diff[2];
  const errorPositions = alice
    .map((b, i) => (b !== bob[i] ? i + 1 : -1))
    .filter((p) => p !== -1);
  return {
    sA,
    sB,
    diff,
    diffStr: diff.join(''),
    decimal,
    errorPositions,
  };
}

// --- Group B: Probability & Sampling ---

export function binomialCoeff(n: number, k: number): number {
  const nn = Math.floor(n);
  const kk = Math.floor(k);
  if (kk < 0 || kk > nn) return 0;
  const r = Math.min(kk, nn - kk);
  let res = 1;
  for (let i = 1; i <= r; i++) {
    res = (res * (nn - r + i)) / i;
  }
  return res;
}

export function binomialPmf(n: number, k: number, p: number): number {
  const prob = Math.min(1, Math.max(0, p));
  if (k < 0 || k > n) return 0;
  return binomialCoeff(n, k) * Math.pow(prob, k) * Math.pow(1 - prob, n - k);
}

/**
 * Exact conditional probability P(Eve intercepted | Bob got an error on a matched-basis bit),
 * given prior Eve intercept probability f and honest channel error rate q0.
 */
export function bayesEveGivenError(eveFraction: number, channelNoise: number): {
  pErrorGivenEve: number;
  pErrorGivenHonest: number;
  pErrorTotal: number;
  pEveGivenError: number;
} {
  const f = Math.min(1, Math.max(0, eveFraction));
  const q0 = Math.min(0.5, Math.max(0, channelNoise));
  // Eve flips with 0.25; combined with independent noise q0:
  const pErrorGivenEve = q0 * 0.75 + (1 - q0) * 0.25;
  const pErrorGivenHonest = q0;
  const pErrorTotal = f * pErrorGivenEve + (1 - f) * pErrorGivenHonest;
  const pEveGivenError = pErrorTotal > 0 ? (f * pErrorGivenEve) / pErrorTotal : 0;
  return { pErrorGivenEve, pErrorGivenHonest, pErrorTotal, pEveGivenError };
}

export function discreteExpectation(values: number[], probs: number[]): number {
  const len = Math.min(values.length, probs.length);
  let sum = 0;
  for (let i = 0; i < len; i++) sum += values[i] * probs[i];
  return sum;
}

export function discreteVariance(values: number[], probs: number[]): number {
  const mu = discreteExpectation(values, probs);
  const len = Math.min(values.length, probs.length);
  let sum = 0;
  for (let i = 0; i < len; i++) {
    const d = values[i] - mu;
    sum += probs[i] * d * d;
  }
  return sum;
}

/**
 * Hypergeometric probability of drawing exactly x errors in a sample of size m
 * without replacement from a population of N bits containing K total errors.
 */
export function hypergeometricProb(N: number, K: number, m: number, x: number): number {
  if (x < 0 || x > m || x > K || m - x > N - K) return 0;
  const denom = binomialCoeff(N, m);
  if (denom === 0) return 0;
  return (binomialCoeff(K, x) * binomialCoeff(N - K, m - x)) / denom;
}

/**
 * Standard error of a sampled proportion Q_hat from m independent draws with true error rate p.
 * If populationN is supplied (>= m, > 1), applies the finite-population correction sqrt((N-m)/(N-1)).
 */
export function sampleProportionStdDev(p: number, sampleM: number, populationN?: number): number {
  const prob = Math.min(1, Math.max(0, p));
  const m = Math.max(1, sampleM);
  let variance = (prob * (1 - prob)) / m;
  if (populationN !== undefined && populationN > 1 && populationN >= m) {
    variance *= (populationN - m) / (populationN - 1);
  }
  return Math.sqrt(Math.max(0, variance));
}

/**
 * Two-sided Hoeffding margin epsilon such that Pr[|Q_hat - Q_true| >= epsilon] <= delta.
 * Assumption: m independent Bernoulli samples in [0, 1] (also upper-bounds sampling without replacement).
 */
export function hoeffdingMargin(sampleM: number, delta: number): number {
  const m = Math.max(1, sampleM);
  const d = Math.min(0.999999, Math.max(1e-12, delta));
  return Math.sqrt(Math.log(2 / d) / (2 * m));
}

/**
 * One-sided Hoeffding upper margin for security confidence 1 - 2^(-s):
 * Pr[Q_true - Q_hat >= epsilon] <= exp(-2 m eps^2) = 2^(-s)
 * => epsilon = sqrt(s * ln(2) / (2 * m)).
 */
export function hoeffdingOneSidedMargin(sampleM: number, securityS: number): number {
  const m = Math.max(1, sampleM);
  const s = Math.max(0.1, securityS);
  return Math.sqrt((s * Math.LN2) / (2 * m));
}

/**
 * Clean streak probability: if each random BICONF round catches a remaining error with prob 1/2,
 * the probability that s consecutive clean rounds all miss it is 2^(-s).
 */
export function streakMissProbability(cleanStreakS: number): number {
  return Math.pow(0.5, Math.max(0, cleanStreakS));
}

// --- Group C & D: Linear Algebra & Quantum Mechanics ---

export interface Cpx {
  re: number;
  im: number;
}

export function cpxAdd(a: Cpx, b: Cpx): Cpx {
  return { re: a.re + b.re, im: a.im + b.im };
}

export function cpxMul(a: Cpx, b: Cpx): Cpx {
  return { re: a.re * b.re - a.im * b.im, im: a.re * b.im + a.im * b.re };
}

export function cpxConj(a: Cpx): Cpx {
  return { re: a.re, im: -a.im };
}

export function cpxAbsSq(a: Cpx): number {
  return a.re * a.re + a.im * a.im;
}

export function cpxFromPolar(r: number, thetaRad: number): Cpx {
  return { re: r * Math.cos(thetaRad), im: r * Math.sin(thetaRad) };
}

export function fmtCpx(z: Cpx, digits = 2): string {
  const re = Math.abs(z.re) < 1e-9 ? 0 : z.re;
  const im = Math.abs(z.im) < 1e-9 ? 0 : z.im;
  if (im === 0) return re.toFixed(digits);
  if (re === 0) return `${im.toFixed(digits)}i`;
  return `${re.toFixed(digits)} ${im >= 0 ? '+' : '−'} ${Math.abs(im).toFixed(digits)}i`;
}

export function dotReal(u: number[], v: number[]): number {
  const n = Math.min(u.length, v.length);
  let acc = 0;
  for (let i = 0; i < n; i++) acc += u[i] * v[i];
  return acc;
}

export function matVecMulReal(mat: number[][], vec: number[]): number[] {
  return mat.map((row) => dotReal(row, vec));
}

export function matVecMulMod2(mat: number[][], vec: number[]): number[] {
  return mat.map((row) => {
    let acc = 0;
    for (let j = 0; j < Math.min(row.length, vec.length); j++) {
      acc ^= (row[j] & 1) & (vec[j] & 1);
    }
    return acc;
  });
}

/**
 * Complex inner product <u | v> = sum_i conj(u_i) * v_i (physics/Dirac convention).
 */
export function innerProductCpx(u: Cpx[], v: Cpx[]): Cpx {
  const n = Math.min(u.length, v.length);
  let acc: Cpx = { re: 0, im: 0 };
  for (let i = 0; i < n; i++) {
    acc = cpxAdd(acc, cpxMul(cpxConj(u[i]), v[i]));
  }
  return acc;
}

/**
 * Tensor product u ⊗ v of two statevectors.
 */
export function tensorProductCpx(u: Cpx[], v: Cpx[]): Cpx[] {
  const out: Cpx[] = [];
  for (const a of u) {
    for (const b of v) {
      out.push(cpxMul(a, b));
    }
  }
  return out;
}

/**
 * Single-qubit Bloch vector (x, y, z) from polar angles (theta, phi):
 * |psi> = cos(theta/2)|0> + e^(i*phi) sin(theta/2)|1>.
 */
export function blochFromAngles(thetaRad: number, phiRad: number): {
  alpha: Cpx;
  beta: Cpx;
  x: number;
  y: number;
  z: number;
  p0: number;
  p1: number;
} {
  const alpha: Cpx = { re: Math.cos(thetaRad / 2), im: 0 };
  const sinHalf = Math.sin(thetaRad / 2);
  const beta: Cpx = { re: sinHalf * Math.cos(phiRad), im: sinHalf * Math.sin(phiRad) };
  const x = Math.sin(thetaRad) * Math.cos(phiRad);
  const y = Math.sin(thetaRad) * Math.sin(phiRad);
  const z = Math.cos(thetaRad);
  return { alpha, beta, x, y, z, p0: cpxAbsSq(alpha), p1: cpxAbsSq(beta) };
}

/**
 * Reduced Bloch radius |r| of qubit 0 inside a pure 2-qubit state [a00, a01, a10, a11].
 * |r| = 1 for separable product states; |r| = 0 for maximally entangled Bell states.
 */
export function reducedBlochRadiusQ0(state4: Cpx[]): {
  x: number;
  y: number;
  z: number;
  radius: number;
} {
  const [a00, a01, a10, a11] = state4;
  // rho00 = |a00|^2 + |a01|^2, rho11 = |a10|^2 + |a11|^2
  // rho01 = a00*conj(a10) + a01*conj(a11)
  const rho00 = cpxAbsSq(a00) + cpxAbsSq(a01);
  const rho11 = cpxAbsSq(a10) + cpxAbsSq(a11);
  const rho01 = cpxAdd(cpxMul(a00, cpxConj(a10)), cpxMul(a01, cpxConj(a11)));
  const x = 2 * rho01.re;
  const y = -2 * rho01.im;
  const z = rho00 - rho11;
  return { x, y, z, radius: Math.sqrt(x * x + y * y + z * z) };
}

// --- Group F: Information Theory & Hashing ---

export function shannonEntropy(probs: number[]): number {
  let h = 0;
  for (const p of probs) {
    if (p > 0) h -= p * Math.log2(p);
  }
  return h;
}

export function collisionEntropyH2(probs: number[]): number {
  let sumSq = 0;
  for (const p of probs) {
    if (p > 0) sumSq += p * p;
  }
  return sumSq > 0 ? -Math.log2(sumSq) : 0;
}

export function minEntropyHInf(probs: number[]): number {
  let maxP = 0;
  for (const p of probs) {
    if (p > maxP) maxP = p;
  }
  return maxP > 0 ? -Math.log2(maxP) : 0;
}

/**
 * Builds a k×n binary Toeplitz matrix from seed bits of length (k + n - 1).
 * T[r][c] = seed[(k - 1 - r) + c], matching standard constant-diagonal construction.
 */
export function buildToeplitzMatrix(seedBits: number[], kRows: number, nCols: number): number[][] {
  const needed = Math.max(0, kRows + nCols - 1);
  const seed = Array.from({ length: needed }, (_, i) => (seedBits[i] ?? 0) & 1);
  return Array.from({ length: kRows }, (_, r) =>
    Array.from({ length: nCols }, (_, c) => seed[kRows - 1 - r + c])
  );
}

/**
 * Theorem 1 (Bennett–Brassard–Crépeau–Maurer 1995, generalized in Ch. 6.3.1) + Cachin bound:
 * c = H2(X|Z=z) - |M| - 2s - 2   (holds with probability >= 1 - 2^-s)
 * H(K | U, Z'=z') >= (k - log2(eps)) - 2^((k - log2(eps)) - c) / ln(2)
 */
export function theorem1CachinBound(params: {
  initialH2: number;
  leakedM: number;
  securityS: number;
  outputK: number;
  epsilon?: number;
}): {
  rawC: number;
  c: number;
  effectiveK: number;
  marginD: number;
  leakBoundBits: number;
  guaranteedEntropy: number;
  confidencePct: number;
} {
  const eps = Math.max(1, params.epsilon ?? 1);
  const log2Eps = Math.log2(eps);
  const rawC = params.initialH2 - params.leakedM - 2 * params.securityS - 2;
  const c = Math.max(0, rawC);
  const effectiveK = params.outputK - log2Eps;
  const marginD = c - effectiveK;
  const leakBoundBits = Math.pow(2, -marginD) / Math.LN2;
  const guaranteedEntropy = Math.max(0, effectiveK - leakBoundBits);
  const confidencePct = (1 - Math.pow(2, -params.securityS)) * 100;
  return { rawC, c, effectiveK, marginD, leakBoundBits, guaranteedEntropy, confidencePct };
}
