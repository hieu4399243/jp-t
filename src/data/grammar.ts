import grammarText from './n5/ngu-phap.txt?raw';
import { parseGrammar } from './parse';
import type { GrammarPart, GrammarSection } from './types';

export const grammarSections: GrammarSection[] = parseGrammar(grammarText);

export const grammarParts: { id: GrammarPart; title: string; description: string }[] = [
  { id: 'dong-tu', title: 'Phần 1: Ngữ pháp liên quan đến động từ', description: 'Nhóm động từ và 8 thể động từ cùng các mẫu câu đi kèm.' },
  { id: 'tinh-tu-danh-tu', title: 'Phần 2: Ngữ pháp liên quan đến tính từ – danh từ', description: 'Cách chia tính từ, danh từ và một số mẫu câu khác.' },
  { id: 'tro-tu', title: 'Phần 3: Trợ từ', description: 'Các cách dùng của trợ từ は、が、を、で、に、へ、も、と、の、から、まで.' },
];

export function findSection(id: string): GrammarSection | undefined {
  return grammarSections.find((s) => s.id === id);
}

export function sectionsOf(part: GrammarPart): GrammarSection[] {
  return grammarSections.filter((s) => s.part === part);
}
