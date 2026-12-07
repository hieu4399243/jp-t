# JP-T · Góc học tiếng Nhật

Trang web học tiếng Nhật miễn phí cho người Việt, tổ chức theo kiểu "góc học tập": từ vựng theo chủ đề và cấp độ JLPT, ngữ pháp N5, bảng chữ cái kana. Có flashcard, trắc nghiệm, phát âm và lưu tiến độ.

## Tính năng

| Mục | Nội dung |
| --- | --- |
| **Từ vựng** (`?muc=tu-vung`) | 156 từ, chia 8 chủ đề, và gom theo cấp N5/N4. Mỗi từ gồm kanji, kana, romaji, nghĩa, âm Hán Việt và câu ví dụ. Có tìm kiếm không dấu. |
| Học một bộ từ (`?tv=<slug>`) | **Danh sách**: lọc từ đã/chưa thuộc, ẩn nghĩa để tự kiểm tra. **Flashcard**: lật thẻ, đánh dấu đã nhớ, xáo thẻ. **Trắc nghiệm**: Nhật → Việt, Việt → Nhật, Nghe, Gõ cách đọc (romaji hoặc kana), ôn lại câu sai. |
| **Ngữ pháp** (`?np=<số>`) | 10 bài N5, mỗi bài có cấu trúc, giải thích, ví dụ có phát âm và bài luyện tập. |
| **Bảng chữ cái** (`?muc=bang-chu-cai`) | Hiragana/Katakana: âm cơ bản, âm đục, âm ghép. Bấm vào chữ để nghe. Có bài luyện nhận mặt chữ. |

- Phát âm dùng Web Speech API của trình duyệt (giọng `ja-JP`), nên không cần file âm thanh.
- Tiến độ (từ đã thuộc, điểm cao nhất) lưu trong `localStorage`, không cần tài khoản.
- Phím tắt: `1–4` chọn đáp án, `Enter` sang câu tiếp, `Space` lật flashcard, `←/→` chuyển thẻ.

## Chạy dự án

Yêu cầu Node.js 20 trở lên.

```bash
npm install
npm run dev
```

Sau đó mở http://localhost:5173.

Các lệnh khác:

| Lệnh | Tác dụng |
| --- | --- |
| `npm test` | Kiểm tra dữ liệu và logic |
| `npm run build` | Kiểm tra kiểu TypeScript và build ra thư mục `dist/` |
| `npm run preview` | Xem thử bản build |

## Triển khai (deploy)

Bản build là web tĩnh, và định tuyến chỉ dùng query string (`?tv=...`), nên **không cần cấu hình rewrite**. Có thể đưa thư mục `dist/` lên bất kỳ dịch vụ nào:

- **Vercel / Netlify / Cloudflare Pages**: build command `npm run build`, output `dist`.
- **GitHub Pages**: đẩy nội dung `dist/` lên nhánh `gh-pages`, hoặc dùng action `actions/deploy-pages`. Vite đã đặt `base: './'` nên chạy được cả ở đường dẫn con.

## Cấu trúc

```
src/
  data/         Nội dung học: vocab.ts, grammar.ts, kana.ts, types.ts
  lib/          Logic thuần: router, progress (localStorage), quiz, chấm đáp án, phát âm
  components/   Flashcards, ChoiceQuiz, TypingQuiz, WordList, Layout...
  pages/        HubPage (3 mục), VocabSetPage, GrammarPage, KanaPanel
  __tests__/    Test dữ liệu và logic (vitest)
```

## Thêm nội dung

**Thêm từ vào một chủ đề**: thêm một dòng vào `rows` của chủ đề đó trong `src/data/vocab.ts`:

```ts
['勉強する', 'べんきょうする', 'benkyou suru', 'Học', 'Miễn Cường', 'N5', '図書館で勉強します。', 'Tôi học ở thư viện.'],
// [từ, kana, romaji, nghĩa, Hán Việt ('' nếu không có), cấp độ, câu ví dụ, nghĩa câu ví dụ]
```

- Romaji viết thường, trường âm ghi `ou`/`uu`/`ii`, giống cách gõ trên bàn phím.
- Mã từ được sinh theo thứ tự dòng. Nên **thêm vào cuối** để không làm lệch tiến độ đã lưu của người học.

**Thêm chủ đề mới**: thêm một phần tử vào mảng `topics`. `slug` sẽ thành URL `?tv=<slug>`.

**Thêm bài ngữ pháp**: thêm vào `grammarLessons` trong `src/data/grammar.ts`, với `id` tiếp theo. Câu hỏi đánh dấu chỗ trống bằng `＿＿`.

Sau khi sửa, chạy `npm test`. Test sẽ báo nếu thiếu trường, mã trùng, romaji sai định dạng, đáp án ngoài phạm vi, hoặc câu ví dụ không chứa từ đang học.
