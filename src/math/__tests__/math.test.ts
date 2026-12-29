import assert from 'node:assert/strict';
import test from 'node:test';
import {
  bayesEveGivenError,
  bb84AsymptoticRate,
  binaryEntropy,
  binomialPmf,
  bitsToDecimal,
  blochFromAngles,
  buildToeplitzMatrix,
  collisionEntropyH2,
  compareHamming74,
  computeParity,
  computeQber,
  cpxAbsSq,
  cpxFromPolar,
  decimalToBits,
  discreteExpectation,
  discreteVariance,
  expectedQberWithEve,
  hadamardOnZeroProbabilities,
  hammingSingleErrorSyndrome,
  hiddenEvenErrorProbability,
  hoeffdingOneSidedMargin,
  hypergeometricProb,
  innerProductCpx,
  isPrimeSmall,
  makePermutation,
  matVecMulMod2,
  matVecMulReal,
  minEntropyHInf,
  modPow,
  modWrap,
  oddErrorProbability,
  parseBits,
  reducedBlochRadiusQ0,
  sampleProportionStdDev,
  shannonEntropy,
  streakMissProbability,
  tensorProductCpx,
  theorem1CachinBound,
  traceBinarySearchError,
  traceParity,
  twoErrorSplitProbability,
  xorBit,
  xorStrings,
} from '../core';

test('binary entropy h(0.11) is approximately 0.5', () => {
  const h = binaryEntropy(0.11);
  assert.ok(Math.abs(h - 0.5) < 0.005, `Expected h(0.11) ≈ 0.5, got ${h}`);
  assert.equal(binaryEntropy(0), 0);
  assert.equal(binaryEntropy(1), 0);
  assert.equal(binaryEntropy(0.5), 1);
});

test('parity of 1011 is 1', () => {
  const bits = parseBits('1011');
  assert.deepEqual(bits, [1, 0, 1, 1]);
  assert.equal(computeParity(bits), 1);
  const trace = traceParity(bits);
  assert.equal(trace.length, 4);
  assert.equal(trace[3].nextParity, 1);
});

test('H applied to |0> gives equal 0/1 probabilities', () => {
  const { p0, p1 } = hadamardOnZeroProbabilities();
  assert.ok(Math.abs(p0 - 0.5) < 1e-6, `Expected P(0) = 0.5, got ${p0}`);
  assert.ok(Math.abs(p1 - 0.5) < 1e-6, `Expected P(1) = 0.5, got ${p1}`);
});

test('Hamming(7,4) error at position 5 gives syndrome 101', () => {
  assert.equal(hammingSingleErrorSyndrome(5), '101');
  assert.equal(hammingSingleErrorSyndrome(1), '001');
  assert.equal(hammingSingleErrorSyndrome(7), '111');
});

test('XOR and oddErrorProbability match exact definitions', () => {
  assert.equal(xorBit(0, 0), 0);
  assert.equal(xorBit(0, 1), 1);
  assert.equal(xorBit(1, 0), 1);
  assert.equal(xorBit(1, 1), 0);
  assert.deepEqual(xorStrings([1, 0, 1, 1], [0, 1, 1, 1]), [1, 1, 0, 0]);

  assert.equal(oddErrorProbability(8, 0), 0);
  assert.equal(oddErrorProbability(8, 0.5), 0.5);
  assert.ok(Math.abs(oddErrorProbability(1, 0.23) - 0.23) < 1e-9);
});

test('Group A helpers: binary, mod 2, mod p', () => {
  assert.equal(bitsToDecimal([1, 0, 1]), 5);
  assert.equal(bitsToDecimal([1, 0, 1, 1]), 11);
  assert.deepEqual(decimalToBits(6, 3), [1, 1, 0]);

  assert.equal(modWrap(-1, 2), 1);
  assert.equal(modWrap(7, 2), 1);
  assert.equal(modWrap(-3, 7), 4);

  assert.equal(modPow(3, 4, 7), 4);
  assert.equal(modPow(3, 6, 7), 1); // Fermat's little theorem
  assert.equal(isPrimeSmall(7), true);
  assert.equal(isPrimeSmall(9), false);
});

test('Group E helpers: QBER, block parity masking, binary search, permutations, Hamming compare', () => {
  assert.ok(Math.abs(computeQber(2, 25) - 0.08) < 1e-9);
  assert.ok(Math.abs(expectedQberWithEve(0, 1) - 0.25) < 1e-9);
  assert.equal(bb84AsymptoticRate(0.15), 0);
  assert.ok(bb84AsymptoticRate(0.05) > 0.4);

  // Clean + Odd + Hidden even = 1
  const k = 10;
  const p = 0.08;
  const sum = Math.pow(1 - p, k) + oddErrorProbability(k, p) + hiddenEvenErrorProbability(k, p);
  assert.ok(Math.abs(sum - 1) < 1e-9);

  // Binary search finds single flip at index 5 in 3 checks for k = 8
  const a = [1, 0, 1, 1, 0, 1, 0, 0];
  const b = [1, 0, 1, 1, 0, 0, 0, 0];
  const trace = traceBinarySearchError(a, b);
  assert.equal(trace.foundIndex, 5);
  assert.equal(trace.totalChecks, 3);

  // Permutation is a valid bijection and deterministic per seed
  const perm1 = makePermutation(8, 42);
  const perm2 = makePermutation(8, 42);
  assert.deepEqual(perm1, perm2);
  assert.equal(new Set(perm1).size, 8);
  assert.ok(Math.abs(twoErrorSplitProbability(16, 4) - 0.8) < 1e-9);

  // Hamming(7,4) compare: error at pos 5 -> diff 101 -> decimal 5; errors at 2 & 5 -> 010^101 = 111 -> 7
  const hSingle = compareHamming74([1, 0, 1, 0, 1, 1, 0], [1, 0, 1, 0, 0, 1, 0]);
  assert.equal(hSingle.diffStr, '101');
  assert.equal(hSingle.decimal, 5);
  const hDouble = compareHamming74([1, 0, 1, 0, 1, 1, 0], [1, 1, 1, 0, 0, 1, 0]);
  assert.equal(hDouble.diffStr, '111');
  assert.equal(hDouble.decimal, 7);
});

test('Group B helpers: probability, Bayes, expectation, variance, sampling, Hoeffding', () => {
  assert.equal(streakMissProbability(4), 0.0625);

  const b = bayesEveGivenError(0.5, 0.02);
  assert.ok(Math.abs(b.pErrorTotal - 0.14) < 1e-9);
  assert.ok(Math.abs(b.pEveGivenError - 13 / 14) < 1e-9);

  // Binomial(4, 0.5) sums to 1
  const binSum = [0, 1, 2, 3, 4].reduce((acc, k) => acc + binomialPmf(4, k, 0.5), 0);
  assert.ok(Math.abs(binSum - 1) < 1e-9);

  assert.ok(Math.abs(discreteExpectation([0, 1], [0.5, 0.5]) - 0.5) < 1e-9);
  assert.ok(Math.abs(discreteVariance([0, 1], [0.5, 0.5]) - 0.25) < 1e-9);

  // Standard error p=0.10, m=100 -> 0.03
  assert.ok(Math.abs(sampleProportionStdDev(0.1, 100) - 0.03) < 1e-9);

  // Hypergeometric N=10, K=2, m=4, x=0 -> 70/210 = 1/3
  assert.ok(Math.abs(hypergeometricProb(10, 2, 4, 0) - 1 / 3) < 1e-9);

  // One-sided Hoeffding m=1000, s=10 -> sqrt(10*ln(2)/2000) ≈ 0.05887
  const eps = hoeffdingOneSidedMargin(1000, 10);
  assert.ok(Math.abs(eps - Math.sqrt((10 * Math.LN2) / 2000)) < 1e-9);
});

test('Group C & D helpers: complex, inner/tensor product, matmul, Bloch purity', () => {
  const ipi = cpxFromPolar(1, Math.PI);
  assert.ok(Math.abs(ipi.re + 1) < 1e-9 && Math.abs(ipi.im) < 1e-9);
  assert.ok(Math.abs(cpxAbsSq({ re: 0.6, im: -0.8 }) - 1) < 1e-9);

  // X |0> = |1>
  assert.deepEqual(matVecMulReal([[0, 1], [1, 0]], [1, 0]), [0, 1]);

  // mod-2 matrix multiply: row [1,1,0,1] · [1,0,1,1] = 0
  assert.deepEqual(matVecMulMod2([[1, 1, 0, 1]], [1, 0, 1, 1]), [0]);

  // <+|-> = 0, |<+|0>|^2 = 0.5
  const s2 = 1 / Math.SQRT2;
  const plus = [{ re: s2, im: 0 }, { re: s2, im: 0 }];
  const minus = [{ re: s2, im: 0 }, { re: -s2, im: 0 }];
  const zero = [{ re: 1, im: 0 }, { re: 0, im: 0 }];
  assert.ok(cpxAbsSq(innerProductCpx(plus, minus)) < 1e-9);
  assert.ok(Math.abs(cpxAbsSq(innerProductCpx(plus, zero)) - 0.5) < 1e-9);

  // Tensor |+> ⊗ |0> = [s2, 0, s2, 0]
  const prod = tensorProductCpx(plus, zero);
  assert.ok(Math.abs(prod[0].re - s2) < 1e-9 && Math.abs(prod[1].re) < 1e-9 && Math.abs(prod[2].re - s2) < 1e-9);

  // Bloch radius: separable |+0> has |r|=1, Bell |Phi+> has |r|=0
  assert.ok(Math.abs(reducedBlochRadiusQ0(prod).radius - 1) < 1e-9);
  const bell = [{ re: s2, im: 0 }, { re: 0, im: 0 }, { re: 0, im: 0 }, { re: s2, im: 0 }];
  assert.ok(reducedBlochRadiusQ0(bell).radius < 1e-9);

  const bSouth = blochFromAngles(Math.PI, 0);
  assert.ok(Math.abs(bSouth.z + 1) < 1e-9 && Math.abs(bSouth.p1 - 1) < 1e-9);
});

test('Group F helpers: Shannon, Rényi H2, spoiling knowledge, min-entropy, Toeplitz, Theorem 1', () => {
  // Shannon entropy of [0.5, 0.25, 0.125, 0.125] = 0.5*1 + 0.25*2 + 0.25*3 = 1.75 bits
  assert.ok(Math.abs(shannonEntropy([0.5, 0.25, 0.125, 0.125]) - 1.75) < 1e-9);

  // Spiky distribution: H∞ <= H2 <= H
  const spiky = [0.5, 0.125, 0.125, 0.125, 0.125];
  const h1 = shannonEntropy(spiky);
  const h2 = collisionEntropyH2(spiky);
  const hInf = minEntropyHInf(spiky);
  assert.ok(Math.abs(hInf - 1.0) < 1e-9);
  assert.ok(Math.abs(h2 - -Math.log2(0.3125)) < 1e-9);
  assert.ok(hInf < h2 && h2 < h1);

  // Spoiling knowledge: H2([0, 0.25, 0.25, 0.25, 0.25]) = 2 > prior spiky H2 (~1.678)
  assert.ok(Math.abs(collisionEntropyH2([0, 0.25, 0.25, 0.25, 0.25]) - 2.0) < 1e-9);
  assert.ok(collisionEntropyH2([0, 0.25, 0.25, 0.25, 0.25]) > h2);

  // Toeplitz 3×4 matrix uses 3 + 4 - 1 = 6 seed bits and stays constant along every down-right diagonal
  const seed = [1, 0, 1, 1, 0, 1];
  const T = buildToeplitzMatrix(seed, 3, 4);
  assert.equal(T.length, 3);
  assert.equal(T[0].length, 4);
  for (let r = 0; r < 2; r++) {
    for (let c = 0; c < 3; c++) {
      assert.equal(T[r][c], T[r + 1][c + 1], `Diagonal mismatch at (${r},${c})`);
    }
  }
  const x = [1, 0, 1, 1];
  const hashed = matVecMulMod2(T, x);
  assert.equal(hashed.length, 3);
  hashed.forEach((bit) => assert.ok(bit === 0 || bit === 1));

  // Theorem 1 + Cachin bound exact arithmetic
  const res = theorem1CachinBound({
    initialH2: 16,
    leakedM: 3,
    securityS: 2,
    outputK: 3,
    epsilon: 1,
  });
  assert.equal(res.rawC, 7);
  assert.equal(res.c, 7);
  assert.equal(res.effectiveK, 3);
  assert.equal(res.marginD, 4);
  assert.ok(Math.abs(res.leakBoundBits - Math.pow(2, -4) / Math.LN2) < 1e-9);
  assert.ok(Math.abs(res.confidencePct - 75) < 1e-9);
  assert.ok(Math.abs(res.guaranteedEntropy - (3 - Math.pow(2, -4) / Math.LN2)) < 1e-9);

  // Almost 2-universal penalty (ε = 2 subtracts log2(2) = 1 bit from k)
  const resEps2 = theorem1CachinBound({
    initialH2: 16,
    leakedM: 3,
    securityS: 2,
    outputK: 3,
    epsilon: 2,
  });
  assert.equal(resEps2.effectiveK, 2);
  assert.equal(resEps2.marginD, 5);
});




