# JP-T · Góc học tiếng Nhật

Trang web ôn tiếng Nhật cho người Việt, tổ chức theo kiểu "góc học tập" và chia theo cấp độ JLPT. Trang chủ để chọn cấp; mỗi cấp là một trang riêng (`?cap=n5`). Hiện có **N5**, nội dung chép từ sách **"Tổng ôn sơ cấp N5"** và xếp theo đúng cấu trúc của sách: Kiến thức cơ bản, Chữ Hán, Từ vựng, Ngữ pháp, Phân tích chuyên sâu. N4–N1 hiện "Sắp có". Có flashcard, trắc nghiệm, phát âm và lưu tiến độ.

> **Bản quyền:** nội dung trong `src/data/n5/` được chép từ một cuốn sách thương mại. Chỉ nên dùng cá nhân (chạy trên máy, hoặc deploy ở chế độ riêng tư). Cần xin phép tác giả/nhà xuất bản trước khi đưa lên mạng công khai.

## Tính năng

| Mục | Nội dung |
| --- | --- |
| **Trang chủ** (không có tham số) | Bản đồ hành trình 3D (vẽ bằng SVG): con đường từ cổng torii (chặng Cơ bản) qua N5 lên đỉnh Phú Sĩ N1. Bấm trạm đã mở để vào học; trạm chưa có hiện "Sắp có". Khung bên dưới hiện số liệu, tiến độ của chặng. |
| **Lộ trình học** (`?cap=n5&lo-trinh`) | Lối vào ở đầu trang N5. Chọn học xong N5 trong 14, 30, 60, 90 ngày hoặc tự nhập (7–180), xem trước mỗi ngày học bao nhiêu từ, chữ Hán, khoảng bao nhiêu phút, kèm lời khuyên và lịch tuần đầu. Từ vựng chia đều theo từng dòng (danh từ, động từ, tính từ… học song song), chữ Hán theo số thứ tự, ngữ pháp theo thứ tự dễ trước (câu danh từ, trợ từ, rồi các thể động từ), bài phân tích từ khoảng 1/3 lộ trình. Cứ 7 ngày một ngày ôn (chỉ gồm từ, chữ Hán chưa thuộc), ngày cuối tổng ôn. Mỗi ngày (`&lo-trinh=5`) học bằng danh sách, flashcard, trắc nghiệm, rồi bấm **Hoàn thành**; chậm lịch thì có nút dời lịch. Lưu cùng tiến độ (theo tài khoản nếu đăng nhập). |
| **Sổ tay từ khó** (`?so-tay`) | Bấm **Lưu** cạnh từ (danh sách hoặc flashcard) để gom từ chưa nhớ, hoặc tự nhập từ (gõ từ có sẵn trong dữ liệu thì được gợi ý điền sẵn cách đọc, nghĩa). Ôn bằng danh sách hoặc flashcard. Lưu trong `localStorage`. |
| **Chặng Cơ bản** (`?cap=co-ban`) | 24 câu chào hỏi kèm hoàn cảnh dùng, cách đọc chữ cái Latinh, bảng Hiragana/Katakana (bấm để nghe, có bài nhận mặt chữ). |
| **Chữ Hán** (`?cap=n5&muc=chu-han`) | 185 bộ thủ (lọc bộ thường gặp ★, tìm kiếm, trắc nghiệm). Chữ Hán N5 chia bộ 20 chữ: âm Hán Việt, On, Kun, từ ví dụ. Có flashcard và 4 kiểu trắc nghiệm. |
| **Từ vựng** (`?cap=n5&muc=tu-vung`) | Phần 1 theo chủ đề: số đếm và lượng từ, thứ/ngày/tháng/giờ/phút, từ để hỏi, こそあど, cơ thể, màu sắc, quốc gia, nghề nghiệp. Phần 2 theo từ loại: danh từ, tính từ い/な, katakana (kèm từ gốc), động từ nhóm 1/2/3 (kèm thể ます), phó từ. |
| **Từ chưa thuộc** (`?cap=n5&tv=chua-thuoc`) | Nút "Ôn … từ chưa thuộc" ở mục Từ vựng (chỉ hiện khi có từ đã đánh dấu). Gom các từ bạn đã đánh dấu **Chưa thuộc** (nút cạnh từ trong danh sách) hoặc **Chưa nhớ** (flashcard) của cả cấp, lọc theo bộ (bảng số đếm, bảng thời gian gom thành một nhóm), học bằng danh sách, flashcard, trắc nghiệm. Danh sách chốt lúc mở trang: từ vừa thuộc vẫn nằm lại tới lần mở sau. Điểm trắc nghiệm ở đây không được lưu. |
| Học một bộ từ (`?cap=n5&tv=<slug>`) | **Danh sách**: đánh dấu từng từ Chưa thuộc / Đã thuộc (bấm lại để bỏ dấu), lọc theo dấu, ẩn nghĩa để tự gõ nghĩa (chấm không cần dấu, gõ đúng thì tự đánh dấu Đã thuộc). **Flashcard**: lật thẻ, đánh dấu đã nhớ, xáo thẻ. **Trắc nghiệm**: Nhật → Việt, Việt → Nhật, Chọn cách đọc, Nghe, Gõ cách đọc. Bảng số đếm chỉ luyện Gõ và Nghe. |
| **Ngữ pháp** (`?cap=n5&np=<id>`) | 3 phần: động từ (8 thể), tính từ – danh từ, trợ từ. Mỗi bài có bảng chia, các mẫu câu kèm ví dụ có phát âm, và luyện tập: Câu → Mẫu, Dịch câu, Mẫu → Nghĩa. |
| **Phân tích chuyên sâu** (`?cap=n5&pt=<id>`) | 10 bài so sánh các mẫu dễ nhầm (見られる/見える, 得意/上手, たら/た後で, て/てから, は/が, に/へ, と/に, で作る/から作る, だけ/しか, あげる/くれる), trình bày hai cột như trong sách. |

- Romaji được sinh tự động từ kana, âm Hán Việt của từ được ghép từ danh sách chữ Hán.
- Phát âm dùng Web Speech API của trình duyệt (giọng `ja-JP`), nên không cần file âm thanh.
- Tiến độ (từ/chữ đã thuộc, từ đánh dấu chưa thuộc, điểm cao nhất) lưu trong `localStorage`, không cần tài khoản. Đăng nhập Google (nếu đã cấu hình Firebase, xem dưới) thì tiến độ, sổ tay và lộ trình lưu theo tài khoản, học tiếp được trên máy khác. Mã tiến độ có tiền tố cấp độ (`n5:danh-tu-12`) nên các cấp không lẫn vào nhau. Tiến độ cũ (trước khi chia cấp) tự chuyển sang N5.
- Đường dẫn cũ không có `cap` (ví dụ `?tv=danh-tu`) vẫn mở vào N5.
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

Bản build là web tĩnh, và định tuyến chỉ dùng query string (`?cap=n5&tv=...`), nên **không cần cấu hình rewrite**. Có thể đưa thư mục `dist/` lên bất kỳ dịch vụ nào (xem lưu ý bản quyền ở trên):

- **Vercel** (đang dùng): vào vercel.com → Add New → Project → Import repo `jp-t` → Deploy. Cấu hình đã có trong `vercel.json`. Mỗi lần push lên `main`, Vercel tự build lại. `vercel.json` gửi header `X-Robots-Tag: noindex` để công cụ tìm kiếm không đưa trang vào kết quả (vì lý do bản quyền). Bỏ khối `headers` nếu muốn trang được tìm thấy.
- **Netlify / Cloudflare Pages**: build command `npm run build`, output `dist`.
- **GitHub Pages**: đẩy nội dung `dist/` lên nhánh `gh-pages`, hoặc dùng action `actions/deploy-pages`. Vite đã đặt `base: './'` nên chạy được cả ở đường dẫn con.

## Đăng nhập Google, lưu tiến độ theo tài khoản

Dùng Firebase (gói miễn phí Spark): Authentication để đăng nhập Google, Firestore để lưu tài liệu `users/<uid>` gồm tiến độ và sổ tay. Khi `src/lib/firebase-config.ts` còn để `null`, web chạy như cũ và không hiện nút đăng nhập.

1. Vào https://console.firebase.google.com → **Add project** (có thể tắt Google Analytics).
2. **Build → Authentication → Get started → Sign-in method → Google → Enable**, chọn email hỗ trợ → Save.
3. **Authentication → Settings → Authorized domains → Add domain**: thêm `jp-t.vercel.app` (và tên miền riêng nếu có). `localhost` có sẵn.
4. **Build → Firestore Database → Create database**: chọn vị trí gần (ví dụ `asia-southeast1`), chế độ production. Sang tab **Rules**, dán nội dung file `firestore.rules` → **Publish**.
5. **Project settings → Your apps → Web (`</>`)**: đăng ký app, chép đối tượng `firebaseConfig` vào `src/lib/firebase-config.ts`. Các giá trị này được phép công khai, quyền truy cập do rules quyết định.

Cách đồng bộ:

- Đăng nhập lần đầu trên một máy: tiến độ đang có trên máy được gộp vào tài khoản (đã thuộc ở một bên là đã thuộc, điểm lấy cao nhất, sổ tay hợp lại).
- Đang đăng nhập: thay đổi được gom và lưu lên vài giây một lần (và khi đóng tab). Thay đổi ở máy khác được tải về ngay.
- Đăng xuất: xoá tiến độ trên máy đó (dữ liệu vẫn nằm trong tài khoản).
- Google không cho đăng nhập trong trình duyệt của Zalo, Facebook, Messenger…: web hiện hướng dẫn mở bằng Chrome hoặc Safari.
- Gói miễn phí của Firestore giới hạn khoảng 20.000 lần ghi mỗi ngày. Mỗi người học tốn tối đa 15 lần ghi mỗi phút đang học.

## Cấu trúc

```
src/
  data/
    co-ban/     Chặng Cơ bản: câu chào hỏi, chữ cái Latinh (bảng kana ở kana.ts)
    n5/         Nội dung N5: các file văn bản (chép từ sách) và index.ts gom thành một cấp độ
    levels.ts   Danh sách cấp độ đã có và sắp có
    level.ts    Hàm tra cứu trong một cấp (tìm bộ từ, bài ngữ pháp...)
    parse.ts    Đọc các file văn bản thành dữ liệu
    kana.ts, types.ts
  lib/          Logic thuần: router, progress (localStorage), cloud + sync (đăng nhập, đồng bộ tài khoản), plan (chia lộ trình theo ngày), quiz, romaji, chấm đáp án, phát âm
  components/   Flashcards, ChoiceQuiz, TypingQuiz, WordList, RichText, Layout...
  pages/        HomePage (chọn cấp), HubPage (5 mục của một cấp), VocabSetPage, KanjiSetPage, RadicalsPage, GrammarPage, AnalysisPage, PlanPage (lộ trình học), KanaPanel
  __tests__/    Test dữ liệu và logic (vitest)
```

## Thêm cấp độ mới (ví dụ N4)

1. Tạo thư mục `src/data/n4/` với các file văn bản cùng định dạng như `src/data/n5/` (thiếu phần nào thì bỏ file đó; mục tương ứng sẽ tự ẩn).
2. Chép `src/data/n5/index.ts` sang `src/data/n4/index.ts`, đổi `LEVEL = 'n4'`, tên sách, lời giới thiệu, mô tả các bộ.
3. Trong `src/data/levels.ts`: thêm `n4` vào `levels`. Trạm N4 trên lộ trình ở trang chủ sẽ tự mở.
4. Chạy `npm test`: test dữ liệu tự chạy cho mọi cấp.
5. (Tuỳ chọn) Lộ trình học tự có cho cấp mới, ngữ pháp xếp theo thứ tự sách. Muốn xếp lại thứ tự học thì thêm cấp đó vào `curated` trong `src/lib/plan.ts`.

## Sửa và thêm nội dung

Toàn bộ nội dung N5 nằm trong các file văn bản ở `src/data/n5/`. Không cần viết code: mở file, sửa hoặc thêm dòng theo định dạng ghi ở đầu file (các dòng bắt đầu bằng `#`).

| File | Nội dung | Một dòng ví dụ |
| --- | --- | --- |
| `../co-ban/co-ban.txt` | Câu chào hỏi, chữ cái Latinh (chặng Cơ bản) | `お元気で\|おげんきで\|Giữ gìn sức khoẻ nhé.\|Dùng để nói với người sẽ không gặp nhau…\|\|` |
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
