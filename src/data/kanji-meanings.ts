/** Nghĩa tiếng Việt ngắn của chữ Hán, dùng chung mọi cấp (xem nghia-chu-han.txt). */
import { parseKanjiMeanings } from './parse';
import text from './nghia-chu-han.txt?raw';

export const kanjiMeanings = parseKanjiMeanings(text);
