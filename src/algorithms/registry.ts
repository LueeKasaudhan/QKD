import { AlgorithmCatalogItem } from '../types/algorithms';

export const ALGORITHM_CATALOG: AlgorithmCatalogItem[] = [
  {
    id: 'cascade',
    index: '01',
    title: 'Cascade Error Correction',
    shortTitle: 'Cascade',
    category: 'QKD Reconciliation',
    protocolYear: '1994',
    summary:
      'Interactive multi-pass protocol combining random permutations, block parity checks, binary search bisection, and cascading back-propagation to uncover hidden even-parity errors.',
    keyConcepts: [
      'Multi-pass permutations',
      'Block parity comparison',
      'Binary search bisection',
      'Back-propagation cascade',
    ],
    complexityNote: 'Doubling block sizes across passes (k₁, k₂, k₃)',
    stepCountLabel: 'Pass-by-pass reconciliation',
  },
  {
    id: 'winnow',
    index: '02',
    title: 'Winnow Error Correction',
    shortTitle: 'Winnow',
    category: 'QKD Reconciliation',
    protocolYear: '2003',
    summary:
      'Non-interactive error reconciliation using Hamming(7,4) parity-check matrices and syndrome XOR differences, followed by privacy-preserving bit discarding.',
    keyConcepts: [
      'Hamming(7,4) matrix H',
      'Syndrome XOR difference',
      'Single-bit correction',
      'Parity bit discarding',
    ],
    complexityNote: 'Fixed 3-bit syndrome exchange per 7-bit block',
    stepCountLabel: 'Step-by-step syndrome decoding',
  },
  {
    id: 'bbbss',
    index: '03',
    title: 'BBBSS Error Correction',
    shortTitle: 'BBBSS',
    category: 'QKD Reconciliation',
    protocolYear: '1992',
    summary:
      'Foundational interactive reconciliation using permuted block parity passes, binary search without backtracking, optional last-bit discarding, and random-subset confirmation (BICONF).',
    keyConcepts: [
      'No back-propagation',
      'Binary search bisection',
      'Last-bit privacy discard',
      'Random-subset confirmation',
    ],
    complexityNote: 'Block passes + BICONF subset parity streak',
    stepCountLabel: 'Pass & confirmation walkthrough',
  },
  {
    id: 'privacyamp',
    index: '04',
    title: 'Privacy Amplification (Ch. 6.3.1)',
    shortTitle: 'Privacy Amp',
    category: 'Secret-Key Distillation',
    protocolYear: '1995 / 1997',
    summary:
      'Complete step-by-step walkthrough of universal-2 privacy amplification: Rényi vs. Shannon entropy counterexample, spoiling knowledge, Cachin’s reconciliation leakage bound, ε/2ᵏ-almost universal families, Theorem 1 secrecy guarantee, and Toeplitz hashing.',
    keyConcepts: [
      'Rényi entropy H₂ vs. Shannon H',
      'Spoiling knowledge paradox',
      'Cachin bound (|M| + 2s + 2)',
      'Theorem 1 & Toeplitz hashing',
    ],
    complexityNote: '8 steps from reconciled bits to certified key',
    stepCountLabel: 'Theorem 1 walkthrough',
  },
  {
    id: 'bb84',
    index: '05',
    title: 'BB84 Quantum Key Distribution',
    shortTitle: 'BB84',
    category: 'Full QKD Protocol',
    protocolYear: '1984',
    summary:
      'Complete end-to-end quantum key distribution walkthrough: photon polarization, Eve intercept-resend attacks, basis sifting, QBER parameter estimation, error correction (Cascade or Winnow), verification, and Theorem 1 + Cachin Toeplitz privacy amplification.',
    keyConcepts: [
      'Photon polarization & bases',
      'Eve intercept-resend',
      'Basis sifting & QBER',
      'Reconciliation & Cachin bound',
    ],
    complexityNote: '7 phases from raw qubits to secret key',
    stepCountLabel: 'End-to-end protocol',
  },
  {
    id: 'quantum',
    index: '06',
    title: 'Quantum Circuits & Gates',
    shortTitle: 'Circuits',
    category: 'Quantum Computing',
    protocolYear: 'Interactive',
    summary:
      'Step-by-step quantum circuit simulator covering Pauli-X, Y, Z, Hadamard, S, T, Rx, Ry, CNOT, CZ, and SWAP gates with live Bloch spheres, exact complex statevector amplitudes, quantum phase wheels, and unitary matrices.',
    keyConcepts: [
      'Pauli X, Y, Z & Hadamard',
      'Phase & rotation gates (S, T, Rx, Ry)',
      'Entanglement (CNOT, CZ, SWAP)',
      'Live Bloch sphere & statevector',
    ],
    complexityNote: '1–3 qubits · exact complex linear algebra',
    stepCountLabel: 'Gate-by-gate simulation',
  },
];
