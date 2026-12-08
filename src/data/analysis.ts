import analysisText from './n5/phan-tich.txt?raw';
import { parseAnalysis } from './parse';
import type { Analysis } from './types';

export const analyses: Analysis[] = parseAnalysis(analysisText);

export function findAnalysis(id: string): Analysis | undefined {
  return analyses.find((a) => a.id === id);
}
