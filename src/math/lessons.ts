import { ComponentType } from 'react';
import { BasesZxLesson } from '../components/math/lessons/BasesZxLesson';
import { BinaryEntropyLesson } from '../components/math/lessons/BinaryEntropyLesson';
import { BinaryLesson } from '../components/math/lessons/BinaryLesson';
import { BinarySearchErrorLesson } from '../components/math/lessons/BinarySearchErrorLesson';
import { BlochEntanglementLesson } from '../components/math/lessons/BlochEntanglementLesson';
import { BlockParityLesson } from '../components/math/lessons/BlockParityLesson';
import { BornRuleLesson } from '../components/math/lessons/BornRuleLesson';
import { CollisionEntropyLesson } from '../components/math/lessons/CollisionEntropyLesson';
import { ComplexNumbersLesson } from '../components/math/lessons/ComplexNumbersLesson';
import { ConditionalProbabilityLesson } from '../components/math/lessons/ConditionalProbabilityLesson';
import { EventsProbabilityLesson } from '../components/math/lessons/EventsProbabilityLesson';
import { ExpectationLesson } from '../components/math/lessons/ExpectationLesson';
import { FinalKeyLengthLesson } from '../components/math/lessons/FinalKeyLengthLesson';
import { HammingSyndromesLesson } from '../components/math/lessons/HammingSyndromesLesson';
import { InformationLeakageLesson } from '../components/math/lessons/InformationLeakageLesson';
import { InnerProductLesson } from '../components/math/lessons/InnerProductLesson';
import { LhlTheorem1Lesson } from '../components/math/lessons/LhlTheorem1Lesson';
import { LogarithmsBridgeLesson } from '../components/math/lessons/LogarithmsBridgeLesson';
import { MatricesLesson } from '../components/math/lessons/MatricesLesson';
import { MatricesMod2Lesson } from '../components/math/lessons/MatricesMod2Lesson';
import { MatrixMulLesson } from '../components/math/lessons/MatrixMulLesson';
import { MinEntropyLesson } from '../components/math/lessons/MinEntropyLesson';
import { Mod2Lesson } from '../components/math/lessons/Mod2Lesson';
import { ModPLesson } from '../components/math/lessons/ModPLesson';
import { OrthonormalBasisLesson } from '../components/math/lessons/OrthonormalBasisLesson';
import { QberConfidenceLesson } from '../components/math/lessons/QberConfidenceLesson';
import { QberLesson } from '../components/math/lessons/QberLesson';
import { QubitKetLesson } from '../components/math/lessons/QubitKetLesson';
import { RandomPermutationsLesson } from '../components/math/lessons/RandomPermutationsLesson';
import { RandomSamplingLesson } from '../components/math/lessons/RandomSamplingLesson';
import { ReadingCircuitsLesson } from '../components/math/lessons/ReadingCircuitsLesson';
import { ShannonEntropyLesson } from '../components/math/lessons/ShannonEntropyLesson';
import { SpoilingKnowledgeLesson } from '../components/math/lessons/SpoilingKnowledgeLesson';
import { SuperpositionLesson } from '../components/math/lessons/SuperpositionLesson';
import { TensorProductLesson } from '../components/math/lessons/TensorProductLesson';
import { ToeplitzMatricesLesson } from '../components/math/lessons/ToeplitzMatricesLesson';
import { UnitaryGatesLesson } from '../components/math/lessons/UnitaryGatesLesson';
import { UniversalHashingLesson } from '../components/math/lessons/UniversalHashingLesson';
import { VarianceLesson } from '../components/math/lessons/VarianceLesson';
import { VectorsLesson } from '../components/math/lessons/VectorsLesson';
import {
  LessonComponentProps,
  XorParityLesson,
} from '../components/math/lessons/XorParityLesson';

// Register completed interactive lessons here.
// Any concept ID not in this map automatically renders MathLessonPlaceholder.
export const READY_LESSONS: Record<string, ComponentType<LessonComponentProps>> = {
  // Group A: Bits & Arithmetic
  binary: BinaryLesson,
  'xor-parity': XorParityLesson,
  'modular-arithmetic': Mod2Lesson,
  'mod-p': ModPLesson,

  // Group B: Probability & Sampling
  'events-probability': EventsProbabilityLesson,
  'conditional-probability': ConditionalProbabilityLesson,
  expectation: ExpectationLesson,
  variance: VarianceLesson,
  'random-sampling': RandomSamplingLesson,
  'qber-confidence': QberConfidenceLesson,

  // Group C: Linear Algebra
  vectors: VectorsLesson,
  matrices: MatricesLesson,
  'matrix-multiplication': MatrixMulLesson,
  'matrices-mod-2': MatricesMod2Lesson,
  'complex-numbers': ComplexNumbersLesson,
  'inner-product': InnerProductLesson,
  'orthonormal-basis': OrthonormalBasisLesson,
  'tensor-product': TensorProductLesson,

  // Group D: Quantum Mechanics
  'qubit-ket': QubitKetLesson,
  'bases-zx': BasesZxLesson,
  superposition: SuperpositionLesson,
  'born-rule-measurement': BornRuleLesson,
  'unitary-gates': UnitaryGatesLesson,
  'bloch-entanglement': BlochEntanglementLesson,
  'reading-circuits': ReadingCircuitsLesson,

  // Group E: Error Correction
  qber: QberLesson,
  'block-parity': BlockParityLesson,
  'binary-search-error': BinarySearchErrorLesson,
  'random-permutations': RandomPermutationsLesson,
  'hamming-syndromes': HammingSyndromesLesson,

  // Group F: Information & Hashing
  'logarithms-bridge': LogarithmsBridgeLesson,
  'shannon-entropy': ShannonEntropyLesson,
  'binary-entropy': BinaryEntropyLesson,
  'collision-entropy': CollisionEntropyLesson,
  'spoiling-knowledge': SpoilingKnowledgeLesson,
  'min-entropy': MinEntropyLesson,
  'information-leakage': InformationLeakageLesson,
  'universal-hashing': UniversalHashingLesson,
  'toeplitz-matrices': ToeplitzMatricesLesson,
  'lhl-theorem1': LhlTheorem1Lesson,
  'final-key-length': FinalKeyLengthLesson,
};
