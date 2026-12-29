export type AlgorithmId = 'cascade' | 'winnow' | 'bbbss' | 'privacyamp' | 'bb84' | 'quantum';

export interface AlgorithmCatalogItem {
  id: AlgorithmId;
  index: string;
  title: string;
  shortTitle: string;
  category: string;
  protocolYear: string;
  summary: string;
  keyConcepts: string[];
  complexityNote: string;
  stepCountLabel: string;
}

export type AppView = 'stage' | 'library' | 'math' | 'guide';
