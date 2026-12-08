# JP-T · Góc học tiếng Nhật

Trang web ôn tiếng Nhật N5 cho người Việt, tổ chức theo kiểu "góc học tập". Nội dung chép từ sách **"Tổng ôn sơ cấp N5"** và xếp theo đúng cấu trúc của sách: Kiến thức cơ bản, Chữ Hán, Từ vựng, Ngữ pháp, Phân tích chuyên sâu. Có flashcard, trắc nghiệm, phát âm và lưu tiến độ.

> **Bản quyền:** nội dung trong `src/data/n5/` được chép từ một cuốn sách thương mại. Chỉ nên dùng cá nhân (chạy trên máy, hoặc deploy ở chế độ riêng tư). Cần xin phép tác giả/nhà xuất bản trước khi đưa lên mạng công khai.

## Tính năng

| Mục | Nội dung |
| --- | --- |
| **Kiến thức cơ bản** (`?muc=co-ban`) | 24 câu chào hỏi kèm hoàn cảnh dùng, cách đọc chữ cái Latinh, bảng Hiragana/Katakana (bấm để nghe, có bài nhận mặt chữ). |
| **Chữ Hán** (`?muc=chu-han`) | 185 bộ thủ (lọc bộ thường gặp ★, tìm kiếm, trắc nghiệm). Chữ Hán N5 chia bộ 20 chữ: âm Hán Việt, On, Kun, từ ví dụ. Có flashcard và 4 kiểu trắc nghiệm. |
| **Từ vựng** (`?muc=tu-vung`) | Phần 1 theo chủ đề: số đếm và lượng từ, thứ/ngày/tháng/giờ/phút, từ để hỏi, こそあど, cơ thể, màu sắc, quốc gia, nghề nghiệp. Phần 2 theo từ loại: danh từ, tính từ い/な, katakana (kèm từ gốc), động từ nhóm 1/2/3 (kèm thể ます), phó từ. |
| Học một bộ từ (`?tv=<slug>`) | **Danh sách**: lọc đã/chưa thuộc, ẩn nghĩa. **Flashcard**: lật thẻ, đánh dấu đã nhớ, xáo thẻ. **Trắc nghiệm**: Nhật → Việt, Việt → Nhật, Chọn cách đọc, Nghe, Gõ cách đọc. Bảng số đếm chỉ luyện Gõ và Nghe. |
| **Ngữ pháp** (`?np=<id>`) | 3 phần: động từ (8 thể), tính từ – danh từ, trợ từ. Mỗi bài có bảng chia, các mẫu câu kèm ví dụ có phát âm, và luyện tập: Câu → Mẫu, Dịch câu, Mẫu → Nghĩa. |
| **Phân tích chuyên sâu** (`?pt=<id>`) | 10 bài so sánh các mẫu dễ nhầm (見られる/見える, 得意/上手, たら/た後で, て/てから, は/が, に/へ, と/に, で作る/から作る, だけ/しか, あげる/くれる), trình bày hai cột như trong sách. |

- Romaji được sinh tự động từ kana, âm Hán Việt của từ được ghép từ danh sách chữ Hán.
- Phát âm dùng Web Speech API của trình duyệt (giọng `ja-JP`), nên không cần file âm thanh.
- Tiến độ (từ/chữ đã nhớ, điểm cao nhất) lưu trong `localStorage`, không cần tài khoản.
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

Bản build là web tĩnh, và định tuyến chỉ dùng query string (`?tv=...`), nên **không cần cấu hình rewrite**. Có thể đưa thư mục `dist/` lên bất kỳ dịch vụ nào (xem lưu ý bản quyền ở trên):

- **Vercel / Netlify / Cloudflare Pages**: build command `npm run build`, output `dist`.
- **GitHub Pages**: đẩy nội dung `dist/` lên nhánh `gh-pages`, hoặc dùng action `actions/deploy-pages`. Vite đã đặt `base: './'` nên chạy được cả ở đường dẫn con.

## Cấu trúc

```
src/
  data/
    n5/         Nội dung N5 dạng văn bản (chép từ sách), xem "Sửa và thêm nội dung"
    parse.ts    Đọc các file văn bản thành dữ liệu
    vocab.ts, kanji.ts, grammar.ts, analysis.ts, kana.ts, types.ts
  lib/          Logic thuần: router, progress (localStorage), quiz, romaji, chấm đáp án, phát âm
  components/   Flashcards, ChoiceQuiz, TypingQuiz, WordList, RichText, Layout...
  pages/        HubPage (5 mục), VocabSetPage, KanjiSetPage, RadicalsPage, GrammarPage, AnalysisPage, KanaPanel
  __tests__/    Test dữ liệu và logic (vitest)
```

## Sửa và thêm nội dung

Toàn bộ nội dung nằm trong các file văn bản ở `src/data/n5/`. Không cần viết code: mở file, sửa hoặc thêm dòng theo định dạng ghi ở đầu file (các dòng bắt đầu bằng `#`).

| File | Nội dung | Một dòng ví dụ |
| --- | --- | --- |
| `co-ban.txt` | Câu chào hỏi, chữ cái Latinh | `お元気で\|おげんきで\|Giữ gìn sức khoẻ nhé.\|Dùng để nói với người sẽ không gặp nhau…\|\|` |
| `tu-vung.txt` | Từ vựng theo chủ đề và từ loại | `学生\|がくせい\|học sinh, sinh viên\|\|\|` |
| `so-dem.txt` | Bảng số đếm, thứ ngày tháng | `3\|3本\|さんぼん` |
| `bo-thu.txt` | Bộ thủ | `人 亻 𠆢\|NHÂN\|ひと・にんべん・ひとがしら・ひとやね\|người (nhân đứng)\|*` |
| `kanji.txt` | Chữ Hán | `163\|先\|TIÊN\|セン\|さき\|先生;せんせい;thầy, cô giáo // …` |
| `ngu-phap.txt` | Ngữ pháp | `P 5 \| V~~ます~~たいです \| Muốn V \| ghi chú` rồi `E アニメが見たいです。\| Tôi muốn xem anime.` |
| `phan-tich.txt` | Phân tích chuyên sâu | `LE ○ \| 数学が得意です。\| Giỏi môn toán. \|` |

Lưu ý:

- Cột kana để trống nếu giống cột từ. Nhiều cách viết hoặc cách đọc thì ngăn bằng `/` (ví dụ `なん/なに`): khi gõ cách đọc, gõ cách nào cũng được tính đúng.
- Trong ngữ pháp và phân tích, `**chữ**` hiển thị in đậm, `~~ます~~` hiển thị gạch bỏ (phần bỏ đi khi chia).
- Mã từ (`danh-tu-12`...) sinh theo thứ tự dòng trong bộ. Nên **thêm vào cuối bộ** để không làm lệch tiến độ đã lưu của người học.
- Thêm bộ từ mới: thêm một dòng tiêu đề `## slug|tên|tên tiếng Nhật|biểu tượng|phần|kiểu`. `slug` sẽ thành URL `?tv=<slug>`.

Sau khi sửa, chạy `npm test`. Test sẽ báo nếu dòng sai định dạng, thiếu trường, mã trùng, kana có ký tự lạ, câu trắc nghiệm có hai đáp án đúng, hoặc bảng chia có số cột không khớp.
