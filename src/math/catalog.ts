import { AlgorithmId } from '../types/algorithms';

export type MathGroupId = 'A' | 'B' | 'C' | 'D' | 'E' | 'F';

export interface MathGroup {
  id: MathGroupId;
  title: string;
  shortTitle: string;
  description: string;
  accentBg: string;
  accentText: string;
  accentBorder: string;
  edgeColor: string;
}

export interface MathConcept {
  id: string;
  group: MathGroupId;
  title: string;
  shortTitle: string;
  summary: string;
  symbols: string[];
  prerequisites: string[]; // IDs of concepts to learn first
  optional?: boolean; // Hidden when "Show optional" switch is OFF
  optionalNote?: string;
  lessonStatus: 'ready' | 'planned';
  estMinutes: number;
}

export interface AlgorithmPrereqEntry {
  conceptId: string;
  optional?: boolean; // Optional specifically for this simulation (e.g., binary entropy for Cascade)
  whyHere?: string; // Short 1-line note about where this simulation uses it
}

export const MATH_GROUPS: MathGroup[] = [
  {
    id: 'A',
    title: 'Bits & Arithmetic',
    shortTitle: 'A · Bits',
    description: 'Binary numbers, XOR, parity checks, and modular arithmetic.',
    accentBg: 'bg-slate-100',
    accentText: 'text-slate-800',
    accentBorder: 'border-slate-300',
    edgeColor: '#64748b',
  },
  {
    id: 'B',
    title: 'Probability & Sampling',
    shortTitle: 'B · Probability',
    description: 'Events, conditional odds, averages, variance, and QBER error bars.',
    accentBg: 'bg-sky-50',
    accentText: 'text-sky-800',
    accentBorder: 'border-sky-200',
    edgeColor: '#0369a1',
  },
  {
    id: 'C',
    title: 'Linear Algebra',
    shortTitle: 'C · Linear Alg',
    description: 'Vectors, matrices (real and mod 2), complex numbers, bases, and tensor products.',
    accentBg: 'bg-indigo-50',
    accentText: 'text-indigo-800',
    accentBorder: 'border-indigo-200',
    edgeColor: '#4338ca',
  },
  {
    id: 'D',
    title: 'Quantum Mechanics',
    shortTitle: 'D · Quantum',
    description: 'Qubits, kets, superposition, measurement, gates, circuits, and the Bloch sphere.',
    accentBg: 'bg-violet-50',
    accentText: 'text-violet-800',
    accentBorder: 'border-violet-200',
    edgeColor: '#6d28d9',
  },
  {
    id: 'E',
    title: 'Error Correction',
    shortTitle: 'E · Error Corr',
    description: 'QBER, block parity, binary search, permutations, and Hamming syndromes.',
    accentBg: 'bg-amber-50',
    accentText: 'text-amber-800',
    accentBorder: 'border-amber-200',
    edgeColor: '#b45309',
  },
  {
    id: 'F',
    title: 'Information & Hashing',
    shortTitle: 'F · Info & Hash',
    description: 'Logs, entropy measures, leakage, universal hashing, Toeplitz matrices, and key length.',
    accentBg: 'bg-emerald-50',
    accentText: 'text-emerald-800',
    accentBorder: 'border-emerald-200',
    edgeColor: '#047857',
  },
];

// Single source of truth for every concept in learning order.
// Adding a new lesson later only requires adding an entry here (plus its lesson module).
export const MATH_CONCEPTS: MathConcept[] = [
  // --- A. BITS ---
  {
    id: 'binary',
    group: 'A',
    title: 'Binary Numbers & Bits',
    shortTitle: 'Binary',
    summary: 'How 0s and 1s represent keys, positions, and 3-bit syndromes.',
    symbols: ['0, 1', 'bᵢ', '(101)₂'],
    prerequisites: [],
    lessonStatus: 'ready',
    estMinutes: 5,
  },
  {
    id: 'xor-parity',
    group: 'A',
    title: 'XOR & Parity',
    shortTitle: 'XOR & Parity',
    summary: 'Add bits without carries to test if a block has an odd or even number of 1s.',
    symbols: ['⊕', 'P(x)'],
    prerequisites: ['binary'],
    lessonStatus: 'ready',
    estMinutes: 7,
  },
  {
    id: 'modular-arithmetic',
    group: 'A',
    title: 'Modular Arithmetic (mod 2)',
    shortTitle: 'Mod 2',
    summary: 'Clock arithmetic on two states {0, 1} — the number system behind GF(2).',
    symbols: ['mod 2', '𝔽₂'],
    prerequisites: ['xor-parity'],
    lessonStatus: 'ready',
    estMinutes: 5,
  },
  {
    id: 'mod-p',
    group: 'A',
    title: 'Modular Arithmetic (mod p)',
    shortTitle: 'Mod p',
    summary: 'Generalizing mod 2 to any prime p (background for classical crypto, not used in these sims).',
    symbols: ['mod p', 'ℤₚ'],
    prerequisites: ['modular-arithmetic'],
    optional: true,
    optionalNote: 'Optional background — all 6 simulations use mod 2.',
    lessonStatus: 'ready',
    estMinutes: 6,
  },

  // --- B. PROBABILITY ---
  {
    id: 'events-probability',
    group: 'B',
    title: 'Events & Basic Probability',
    shortTitle: 'Events',
    summary: 'Sample spaces, independent coin flips, and exponential decay like 2⁻ᵏ.',
    symbols: ['P(E)', 'Ω', '2⁻ᵏ'],
    prerequisites: [],
    lessonStatus: 'ready',
    estMinutes: 6,
  },
  {
    id: 'conditional-probability',
    group: 'B',
    title: 'Conditional Probability',
    shortTitle: 'Conditional P',
    summary: 'Updating odds after observing a basis match, Eve intercept, or public message.',
    symbols: ['P(A | B)'],
    prerequisites: ['events-probability'],
    lessonStatus: 'ready',
    estMinutes: 7,
  },
  {
    id: 'expectation',
    group: 'B',
    title: 'Expectation (Average Value)',
    shortTitle: 'Expectation',
    summary: 'Weighted average of outcomes — motivates ~50% sifting yield and Shannon entropy.',
    symbols: ['E[X]', 'μ'],
    prerequisites: ['events-probability'],
    lessonStatus: 'ready',
    estMinutes: 6,
  },
  {
    id: 'variance',
    group: 'B',
    title: 'Variance & Spread',
    shortTitle: 'Variance',
    summary: 'Measures how far random samples bounce around their average.',
    symbols: ['Var(X)', 'σ'],
    prerequisites: ['expectation'],
    lessonStatus: 'ready',
    estMinutes: 6,
  },
  {
    id: 'random-sampling',
    group: 'B',
    title: 'Random Sampling',
    shortTitle: 'Sampling',
    summary: 'Picking a random subset without peeking at the rest — used in QBER and BICONF.',
    symbols: ['S ⊂ K', '|S|'],
    prerequisites: ['conditional-probability'],
    lessonStatus: 'ready',
    estMinutes: 5,
  },
  {
    id: 'qber-confidence',
    group: 'B',
    title: 'Confidence Bounds for QBER',
    shortTitle: 'QBER Bounds',
    summary: 'Why a small sample can lie, and what confidence 1 − 2⁻ˢ guarantees.',
    symbols: ['1 − 2⁻ˢ', 'δ'],
    prerequisites: ['variance', 'random-sampling'],
    lessonStatus: 'ready',
    estMinutes: 8,
  },

  // --- C. LINEAR ALGEBRA ---
  {
    id: 'vectors',
    group: 'C',
    title: 'Vectors',
    shortTitle: 'Vectors',
    summary: 'Ordered lists of numbers or bits representing keys and quantum states.',
    symbols: ['v⃗', 'x ∈ {0,1}ⁿ'],
    prerequisites: ['binary'],
    lessonStatus: 'ready',
    estMinutes: 5,
  },
  {
    id: 'matrices',
    group: 'C',
    title: 'Matrices',
    shortTitle: 'Matrices',
    summary: 'Grids of numbers that transform vectors in one clean rule.',
    symbols: ['A', 'Aᵢⱼ'],
    prerequisites: ['vectors'],
    lessonStatus: 'ready',
    estMinutes: 5,
  },
  {
    id: 'matrix-multiplication',
    group: 'C',
    title: 'Matrix Multiplication',
    shortTitle: 'MatMul',
    summary: 'Row-times-column dot products for applying quantum gates step by step.',
    symbols: ['Av', 'AB'],
    prerequisites: ['matrices'],
    lessonStatus: 'ready',
    estMinutes: 7,
  },
  {
    id: 'matrices-mod-2',
    group: 'C',
    title: 'Matrices mod 2',
    shortTitle: 'MatMul mod 2',
    summary: 'Multiply using AND and XOR instead of × and + — runs Hamming and Toeplitz.',
    symbols: ['Hx mod 2', '𝔽₂ᵐˣⁿ'],
    prerequisites: ['modular-arithmetic', 'matrix-multiplication'],
    lessonStatus: 'ready',
    estMinutes: 7,
  },
  {
    id: 'complex-numbers',
    group: 'C',
    title: 'Complex Numbers & Phase (eⁱᶿ)',
    shortTitle: 'Complex & eⁱᶿ',
    summary: 'Real + imaginary parts, conjugates, magnitude squared, and Euler’s phase circle.',
    symbols: ['i', 'z*', '|z|²', 'eⁱᶿ'],
    prerequisites: ['vectors'],
    lessonStatus: 'ready',
    estMinutes: 8,
  },
  {
    id: 'inner-product',
    group: 'C',
    title: 'Inner Product',
    shortTitle: 'Inner Product',
    summary: 'Measures overlap and length between two complex vectors.',
    symbols: ['⟨u | v⟩'],
    prerequisites: ['complex-numbers', 'matrix-multiplication'],
    lessonStatus: 'ready',
    estMinutes: 6,
  },
  {
    id: 'orthonormal-basis',
    group: 'C',
    title: 'Orthonormal Basis',
    shortTitle: 'Orthonormal Basis',
    summary: 'Perpendicular unit-length axes — why Z, X, and Y bases cleanly measure qubits.',
    symbols: ['{e₁, e₂}', '⟨eᵢ | eⱼ⟩ = δᵢⱼ'],
    prerequisites: ['inner-product'],
    lessonStatus: 'ready',
    estMinutes: 6,
  },
  {
    id: 'tensor-product',
    group: 'C',
    title: 'Tensor Product',
    shortTitle: 'Tensor ⊗',
    summary: 'Combines two 2-entry qubits into one 4-entry joint statevector.',
    symbols: ['⊗', 'ℂ² ⊗ ℂ²'],
    prerequisites: ['matrix-multiplication', 'orthonormal-basis'],
    lessonStatus: 'ready',
    estMinutes: 8,
  },

  // --- D. QUANTUM ---
  {
    id: 'qubit-ket',
    group: 'D',
    title: 'Qubit & Ket Notation',
    shortTitle: 'Qubit & Ket',
    summary: 'Write bit states |0⟩ and |1⟩ as column vectors and light polarizations.',
    symbols: ['|0⟩', '|1⟩', '|ψ⟩'],
    prerequisites: ['complex-numbers', 'vectors'],
    lessonStatus: 'ready',
    estMinutes: 6,
  },
  {
    id: 'bases-zx',
    group: 'D',
    title: 'Z, X & Y Bases',
    shortTitle: 'Z / X / Y Bases',
    summary: 'Rectilinear (+), diagonal (×), and circular bases that power BB84 and gates.',
    symbols: ['|+⟩', '|−⟩', '|±i⟩'],
    prerequisites: ['qubit-ket', 'orthonormal-basis'],
    lessonStatus: 'ready',
    estMinutes: 7,
  },
  {
    id: 'superposition',
    group: 'D',
    title: 'Superposition',
    shortTitle: 'Superposition',
    summary: 'Holding a weighted blend α|0⟩ + β|1⟩ until a measurement collapses it.',
    symbols: ['α|0⟩ + β|1⟩'],
    prerequisites: ['bases-zx'],
    lessonStatus: 'ready',
    estMinutes: 6,
  },
  {
    id: 'born-rule-measurement',
    group: 'D',
    title: 'Born Rule & Measurement',
    shortTitle: 'Born Rule',
    summary: 'Why probabilities equal |amplitude|², and why wrong-basis checks give 50/50.',
    symbols: ['|α|²', 'P(0)'],
    prerequisites: ['superposition', 'events-probability'],
    lessonStatus: 'ready',
    estMinutes: 7,
  },
  {
    id: 'unitary-gates',
    group: 'D',
    title: 'Unitary Gates (X, Y, Z, H, S, T, CNOT…)',
    shortTitle: 'Gates',
    summary: 'Reversible matrices that keep total probability equal to 1 — with deep dives on X, H, and CNOT.',
    symbols: ['U†U = I', 'H', 'CNOT'],
    prerequisites: ['matrix-multiplication', 'tensor-product', 'superposition'],
    lessonStatus: 'ready',
    estMinutes: 10,
  },
  {
    id: 'bloch-entanglement',
    group: 'D',
    title: 'Bloch Sphere & Entanglement',
    shortTitle: 'Bloch & Purity',
    summary: 'Plot any single qubit in 3D and see why entangled qubits shrink to |r| = 0.',
    symbols: ['(x, y, z)', '|r|', '|Φ⁺⟩'],
    prerequisites: ['unitary-gates', 'born-rule-measurement'],
    lessonStatus: 'ready',
    estMinutes: 8,
  },
  {
    id: 'reading-circuits',
    group: 'D',
    title: 'Reading a Quantum Circuit',
    shortTitle: 'Read Circuits',
    summary: 'Follow qubit wires left to right and match each gate symbol to its matrix step.',
    symbols: ['q₀, q₁', '•—⊕'],
    prerequisites: ['unitary-gates'],
    lessonStatus: 'ready',
    estMinutes: 6,
  },

  // --- E. ERROR CORRECTION ---
  {
    id: 'qber',
    group: 'E',
    title: 'QBER & the 11% Threshold',
    shortTitle: 'QBER',
    summary: 'Fraction of mismatched bits between Alice and Bob, and why Eve pushes it to ~25%.',
    symbols: ['QBER', '11%'],
    prerequisites: ['binary', 'random-sampling'],
    lessonStatus: 'ready',
    estMinutes: 6,
  },
  {
    id: 'block-parity',
    group: 'E',
    title: 'Block Parity & Even-Error Masking',
    shortTitle: 'Block Parity',
    summary: 'Comparing block XORs catches odd error counts while even counts hide silently.',
    symbols: ['P_A ≠ P_B'],
    prerequisites: ['xor-parity'],
    lessonStatus: 'ready',
    estMinutes: 6,
  },
  {
    id: 'binary-search-error',
    group: 'E',
    title: 'Binary Search for an Error',
    shortTitle: 'Binary Search',
    summary: 'Halve an odd-parity block repeatedly to pinpoint 1 error in log₂(k) checks.',
    symbols: ['⌈log₂ k⌉'],
    prerequisites: ['block-parity'],
    lessonStatus: 'ready',
    estMinutes: 7,
  },
  {
    id: 'random-permutations',
    group: 'E',
    title: 'Random Permutations',
    shortTitle: 'Permutations',
    summary: 'Shuffle bit indices identically on both sides to split up hidden error pairs.',
    symbols: ['π(i)'],
    prerequisites: ['block-parity', 'events-probability'],
    lessonStatus: 'ready',
    estMinutes: 5,
  },
  {
    id: 'hamming-syndromes',
    group: 'E',
    title: 'Hamming(7,4) & Syndromes',
    shortTitle: 'Hamming(7,4)',
    summary: 'One 3×7 matrix multiply pinpoints any single-bit error directly from its binary index.',
    symbols: ['H', 'S = Hx', 'S_d'],
    prerequisites: ['matrices-mod-2', 'binary', 'block-parity'],
    lessonStatus: 'ready',
    estMinutes: 9,
  },

  // --- F. INFORMATION & HASHING ---
  {
    id: 'logarithms-bridge',
    group: 'F',
    title: 'Logarithms Bridge (log₂, ln, 2ˣ)',
    shortTitle: 'Log₂ & ln',
    summary: 'Quick refresher on base-2 logs, natural logs, and how exponents shrink tiny leaks.',
    symbols: ['log₂', 'ln 2', '2⁻ᵈ'],
    prerequisites: [],
    lessonStatus: 'ready',
    estMinutes: 5,
  },
  {
    id: 'shannon-entropy',
    group: 'F',
    title: 'Shannon Entropy',
    shortTitle: 'Shannon H',
    summary: 'Average surprise in bits across a probability distribution.',
    symbols: ['H(X)', 'Σ pᵢ log₂ pᵢ'],
    prerequisites: ['expectation', 'logarithms-bridge'],
    lessonStatus: 'ready',
    estMinutes: 7,
  },
  {
    id: 'binary-entropy',
    group: 'F',
    title: 'Binary Entropy',
    shortTitle: 'Binary h(p)',
    summary: 'Entropy of a single biased coin — explains why h(0.11) ≈ 0.50 in BB84.',
    symbols: ['h(p)', 'h(0.11)'],
    prerequisites: ['shannon-entropy'],
    lessonStatus: 'ready',
    estMinutes: 6,
  },
  {
    id: 'collision-entropy',
    group: 'F',
    title: 'Collision (Rényi) Entropy H₂',
    shortTitle: 'Rényi H₂',
    summary: 'Penalizes spiky “lucky guess” odds where Shannon entropy looks falsely safe.',
    symbols: ['H₂(X)', 'Σ pᵢ²'],
    prerequisites: ['shannon-entropy', 'conditional-probability'],
    lessonStatus: 'ready',
    estMinutes: 8,
  },
  {
    id: 'spoiling-knowledge',
    group: 'F',
    title: 'Spoiling Knowledge',
    shortTitle: 'Spoiling H₂',
    summary: 'Why giving Eve extra correlated info Z_extra can counter-intuitively raise H₂.',
    symbols: ['H₂(X|Z_extra)'],
    prerequisites: ['collision-entropy'],
    lessonStatus: 'ready',
    estMinutes: 6,
  },
  {
    id: 'min-entropy',
    group: 'F',
    title: 'Min-Entropy H∞',
    shortTitle: 'Min-Entropy',
    summary: 'Worst-case single guess uncertainty (used in Ch. 6.3.2 extractors, optional here).',
    symbols: ['H∞(X)', 'max pᵢ'],
    prerequisites: ['collision-entropy'],
    optional: true,
    optionalNote: 'Optional extra — Privacy Amp sim uses Rényi H₂ (Ch. 6.3.1), not H∞.',
    lessonStatus: 'ready',
    estMinutes: 5,
  },
  {
    id: 'information-leakage',
    group: 'F',
    title: 'Information Leakage |M|',
    shortTitle: 'Leakage |M|',
    summary: 'Counting every parity, syndrome, or tag bit disclosed over the public channel.',
    symbols: ['|M|', 'leakEC'],
    prerequisites: ['xor-parity', 'shannon-entropy'],
    lessonStatus: 'ready',
    estMinutes: 5,
  },
  {
    id: 'universal-hashing',
    group: 'F',
    title: 'Universal Hash Families',
    shortTitle: 'Universal Hash',
    summary: 'Randomly chosen functions with tiny collision chance ε/2ᵏ for any two keys.',
    symbols: ['ℋ', 'ε / 2ᵏ', 'm · k'],
    prerequisites: ['events-probability', 'modular-arithmetic'],
    lessonStatus: 'ready',
    estMinutes: 7,
  },
  {
    id: 'toeplitz-matrices',
    group: 'F',
    title: 'Toeplitz Matrices',
    shortTitle: 'Toeplitz',
    summary: 'Constant-diagonal matrices mod 2 that hash n bits into k using only k + n − 1 seed bits.',
    symbols: ['T ∈ 𝔽₂ᵏˣⁿ', 'k + n − 1'],
    prerequisites: ['matrices-mod-2', 'universal-hashing'],
    lessonStatus: 'ready',
    estMinutes: 7,
  },
  {
    id: 'lhl-theorem1',
    group: 'F',
    title: 'Theorem 1, Cachin Bound & LHL',
    shortTitle: 'Thm 1 & Cachin',
    summary: 'Combine Rényi H₂, leakage |M|, and safety parameter s to bound Eve’s remaining knowledge.',
    symbols: ['c', '2s + 2', '2⁻ᵈ/ln 2'],
    prerequisites: ['collision-entropy', 'information-leakage', 'toeplitz-matrices'],
    lessonStatus: 'ready',
    estMinutes: 9,
  },
  {
    id: 'final-key-length',
    group: 'F',
    title: 'Final Secret Key Length',
    shortTitle: 'Final Key Len',
    summary: 'Putting every subtraction together to choose a certified output length k.',
    symbols: ['k', 'ℓ'],
    prerequisites: ['lhl-theorem1', 'binary-entropy'],
    lessonStatus: 'ready',
    estMinutes: 6,
  },
];

// Verified against actual simulation code in src/algorithms/*.ts
export const ALGORITHM_PREREQS: Record<AlgorithmId, AlgorithmPrereqEntry[]> = {
  cascade: [
    { conceptId: 'binary', whyHere: 'Bitstring representation of sifted keys' },
    { conceptId: 'xor-parity', whyHere: 'Parity check of every block and half-block' },
    { conceptId: 'block-parity', whyHere: 'Detects odd errors; even pairs hide' },
    { conceptId: 'binary-search-error', whyHere: 'Bisects odd blocks to locate flips' },
    { conceptId: 'random-permutations', whyHere: 'Passes 2 & 3 reshuffle hidden error pairs' },
    { conceptId: 'qber', whyHere: 'Shown in the intro step formula' },
    { conceptId: 'information-leakage', whyHere: 'Tracks total parity bits disclosed' },
    {
      conceptId: 'binary-entropy',
      optional: true,
      whyHere: 'Optional background — Cascade itself does not compute h(p), but BB84 uses it to price leaked bits.',
    },
  ],
  winnow: [
    { conceptId: 'binary', whyHere: 'Maps 3-bit syndromes directly to positions 1–7' },
    { conceptId: 'xor-parity', whyHere: 'Computes syndrome bits and S_A ⊕ S_B' },
    { conceptId: 'matrices-mod-2', whyHere: 'Multiplies the 3×7 Hamming matrix H by 7-bit blocks' },
    { conceptId: 'block-parity', whyHere: 'Optional Buttler 2003 pre-parity skip check' },
    { conceptId: 'hamming-syndromes', whyHere: 'Core single-error locator & 2-error trap' },
    { conceptId: 'information-leakage', whyHere: 'Explains discarding positions {1, 2, 4} or {7}' },
  ],
  bbbss: [
    { conceptId: 'binary', whyHere: 'Bitstring representation of sifted keys' },
    { conceptId: 'xor-parity', whyHere: 'Block and random-subset parity checks' },
    { conceptId: 'events-probability', whyHere: 'Clean subset streak drives failure chance 2⁻ˢᵗʳᵉᵃᵏ' },
    { conceptId: 'random-sampling', whyHere: 'BICONF chooses random subsets of surviving bits' },
    { conceptId: 'block-parity', whyHere: 'Pass 1 & 2 checks without backtracking' },
    { conceptId: 'binary-search-error', whyHere: 'Isolates errors inside odd blocks and subsets' },
    { conceptId: 'random-permutations', whyHere: 'Pass 2 shuffles surviving positions' },
    { conceptId: 'information-leakage', whyHere: 'Classic mode drops 1 bit per parity check' },
  ],
  privacyamp: [
    { conceptId: 'xor-parity', whyHere: 'Row dot products mod 2' },
    { conceptId: 'conditional-probability', whyHere: 'Eve’s odds given Z or Z_extra' },
    { conceptId: 'matrices-mod-2', whyHere: 'Computes K = T · X mod 2' },
    { conceptId: 'logarithms-bridge', whyHere: 'Reads log₂, ln 2, and 2⁻ᵈ terms' },
    { conceptId: 'shannon-entropy', whyHere: 'Baseline comparison in Step 2' },
    { conceptId: 'collision-entropy', whyHere: 'Core H₂(X|Z) measure for Ch. 6.3.1' },
    { conceptId: 'spoiling-knowledge', whyHere: 'Step 3 paradox: extra info raises H₂' },
    { conceptId: 'information-leakage', whyHere: 'Reconciliation bits |M| subtracted by Cachin' },
    { conceptId: 'universal-hashing', whyHere: 'Definition 2 (ε/2ᵏ-almost 2-universal)' },
    { conceptId: 'toeplitz-matrices', whyHere: 'Seed length k + n − 1 matrix construction' },
    { conceptId: 'lhl-theorem1', whyHere: 'Cachin bound + Theorem 1 secrecy guarantee' },
    { conceptId: 'final-key-length', whyHere: 'Choosing certified key length k' },
    {
      conceptId: 'min-entropy',
      optional: true,
      whyHere: 'Optional extra from Ch. 6.3.2 (extractors); this sim uses Rényi H₂.',
    },
  ],
  bb84: [
    { conceptId: 'xor-parity', whyHere: 'Reconciliation, verification tag, and hashing' },
    { conceptId: 'conditional-probability', whyHere: '25% disturbance when Eve intercepts in wrong basis' },
    { conceptId: 'random-sampling', whyHere: 'Phase 4 reveals a random QBER sample' },
    { conceptId: 'qber-confidence', whyHere: 'Phase 7 Cachin confidence 1 − 2⁻ˢ' },
    { conceptId: 'bases-zx', whyHere: 'Alice & Bob choose + (0°/90°) or × (45°/135°)' },
    { conceptId: 'born-rule-measurement', whyHere: 'Wrong basis gives a random 50/50 click' },
    { conceptId: 'qber', whyHere: 'Phase 4 aborts if sample QBER > 11%' },
    { conceptId: 'binary-search-error', whyHere: 'Phase 5 Cascade error correction' },
    { conceptId: 'hamming-syndromes', whyHere: 'Phase 5 Winnow error correction' },
    { conceptId: 'binary-entropy', whyHere: 'Computes h(QBER) for Eve’s knowledge' },
    { conceptId: 'universal-hashing', whyHere: 'Phase 6 verification mask & 1-bit tag' },
    { conceptId: 'toeplitz-matrices', whyHere: 'Phase 7 matrix compression mod 2' },
    { conceptId: 'lhl-theorem1', whyHere: 'Phase 7 Theorem 1 + Cachin mode' },
    { conceptId: 'final-key-length', whyHere: 'Comparing LHL vs. Cachin key length' },
  ],
  quantum: [
    { conceptId: 'vectors', whyHere: 'Statevector of length 2ⁿ' },
    { conceptId: 'matrix-multiplication', whyHere: 'Applying every gate to the statevector' },
    { conceptId: 'complex-numbers', whyHere: 'Amplitudes, conjugates, and Euler phase eⁱᶿ' },
    { conceptId: 'inner-product', whyHere: 'Overlap and reduced density matrix terms' },
    { conceptId: 'orthonormal-basis', whyHere: 'Computational, X, and Y basis states' },
    { conceptId: 'tensor-product', whyHere: 'Multi-qubit states (Bell & GHZ)' },
    { conceptId: 'qubit-ket', whyHere: 'Ket notation |0⟩, |1⟩, |ψ⟩' },
    { conceptId: 'superposition', whyHere: 'Hadamard creates equal blends' },
    { conceptId: 'born-rule-measurement', whyHere: 'Bar charts show |amplitude|² probabilities' },
    { conceptId: 'unitary-gates', whyHere: 'X, Y, Z, H, S, T, Rx, Ry, CNOT, CZ, SWAP' },
    { conceptId: 'bloch-entanglement', whyHere: 'Live Bloch spheres and purity |r|' },
    { conceptId: 'reading-circuits', whyHere: 'Wires, controls, and step timeline' },
  ],
};

export const MATH_CONCEPT_BY_ID: Record<string, MathConcept> = Object.fromEntries(
  MATH_CONCEPTS.map((c) => [c.id, c])
);

export const MATH_GROUP_BY_ID: Record<MathGroupId, MathGroup> = Object.fromEntries(
  MATH_GROUPS.map((g) => [g.id, g])
) as Record<MathGroupId, MathGroup>;

export function getDependentsOf(conceptId: string): MathConcept[] {
  return MATH_CONCEPTS.filter((c) => c.prerequisites.includes(conceptId));
}

export function getAlgorithmsUsing(conceptId: string): { algorithmId: AlgorithmId; optional: boolean }[] {
  const result: { algorithmId: AlgorithmId; optional: boolean }[] = [];
  (Object.keys(ALGORITHM_PREREQS) as AlgorithmId[]).forEach((algoId) => {
    const match = ALGORITHM_PREREQS[algoId].find((e) => e.conceptId === conceptId);
    if (match) {
      result.push({ algorithmId: algoId, optional: Boolean(match.optional) });
    }
  });
  return result;
}
