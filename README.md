# JP-T · Góc học tiếng Nhật

Trang web ôn tiếng Nhật cho người Việt, tổ chức theo kiểu "góc học tập" và chia theo cấp độ JLPT. Trang chủ để chọn cấp; mỗi cấp là một trang riêng (`?cap=n5`). Hiện có **N5**, nội dung chép từ sách **"Tổng ôn sơ cấp N5"** và xếp theo đúng cấu trúc của sách: Kiến thức cơ bản, Chữ Hán, Từ vựng, Ngữ pháp, Phân tích chuyên sâu. **N4** chép từ ba tài liệu khóa sơ cấp N4 của Dũng Mori (Từ vựng N4, Kanji N4 theo bài 15–33; Tổng hợp ngữ pháp N4, 137 mẫu). **N3** chép từ giáo trình **"Gungun Joutatsu N3"** (Dũng Mori), đủ 9 chương (26 bài). **N2** chép từ giáo trình **"Gungun Joutatsu N2"** (Dũng Mori), đủ 9 chương (25 bài). N1 hiện "Sắp có". Có flashcard, trắc nghiệm, phát âm và lưu tiến độ.

> **Bản quyền:** nội dung trong `src/data/n5/`, `src/data/n4/`, `src/data/n3/` và `src/data/n2/` được chép từ sách, tài liệu thương mại. Chỉ nên dùng cá nhân (chạy trên máy, hoặc deploy ở chế độ riêng tư). Cần xin phép tác giả/nhà xuất bản trước khi đưa lên mạng công khai.

## Tính năng

| Mục | Nội dung |
| --- | --- |
| **Trang chủ** (không có tham số) | Bản đồ hành trình 3D (vẽ bằng SVG): con đường từ cổng torii (chặng Cơ bản) qua N5 lên đỉnh Phú Sĩ N1. Bấm trạm đã mở để vào học; trạm chưa có hiện "Sắp có". Khung bên dưới hiện số liệu, tiến độ của chặng. |
| **Lộ trình học** (`?cap=n5&lo-trinh`) | Lối vào ở đầu trang N5. Chọn học xong N5 trong 14, 30, 60, 90 ngày hoặc tự nhập (7–180), xem trước mỗi ngày học bao nhiêu từ, chữ Hán, khoảng bao nhiêu phút, kèm lời khuyên và lịch tuần đầu. Từ vựng chia đều theo từng dòng (danh từ, động từ, tính từ… học song song), chữ Hán theo số thứ tự, ngữ pháp theo thứ tự dễ trước (câu danh từ, trợ từ, rồi các thể động từ), bài phân tích từ khoảng 1/3 lộ trình. Cứ 7 ngày một ngày ôn (chỉ gồm từ, chữ Hán chưa thuộc), ngày cuối tổng ôn. Mỗi ngày (`&lo-trinh=5`) học bằng danh sách, flashcard, trắc nghiệm, rồi bấm **Hoàn thành**; chậm lịch thì có nút dời lịch. **Chọn lại lộ trình** (số ngày khác) thì lập lộ trình mới, lộ trình đang học được lưu lại nguyên tiến độ (các ngày đã xong, điểm bài kiểm tra đầu ngày); mỗi số ngày giữ một lộ trình, chọn lại đúng số ngày hoặc bấm **Học tiếp** ở mục *Lộ trình đã lưu* là học tiếp chỗ cũ, **Làm lại từ đầu** thì lập lại lộ trình số ngày đó. Lưu cùng tiến độ (theo tài khoản nếu đăng nhập; hai máy chọn khác nhau thì lộ trình chọn sau là lộ trình đang học, lộ trình kia vào danh sách đã lưu). |
| **Sổ tay từ khó** (`?so-tay`) | Bấm **Lưu** cạnh từ (danh sách hoặc flashcard) để gom từ chưa nhớ, hoặc tự nhập từ (gõ từ có sẵn trong dữ liệu thì được gợi ý điền sẵn cách đọc, nghĩa). Ôn bằng danh sách hoặc flashcard. Lưu trong `localStorage`. |
| **Tra cứu** (`?tra-cuu=<từ>`, `&che-do=cau`) | Lối vào ở header (🔍). **Tìm từ**: gõ chữ Hán, kana, romaji hoặc nghĩa tiếng Việt, tìm trong từ vựng, từ ví dụ chữ Hán và ngữ pháp của mọi cấp. **Dịch câu**: tách câu thành từng từ kèm nghĩa (nhận cả dạng đã chia), nhận diện mẫu ngữ pháp trong câu và xếp theo cấp N5–N2 kèm đường dẫn tới bài, tìm câu giống hoặc gần giống đã có bản dịch trong bài học. Câu không có sẵn thì dịch máy bằng Translator API của trình duyệt (chạy trên máy người học, chỉ có ở một số trình duyệt) hoặc bấm mở Google Dịch. Web không tự gửi câu đi đâu. |
| **Tài liệu PDF** (`?tai-lieu`) | Lối vào ở header (📚) và cuối trang chủ. Mỗi tài liệu là một thẻ có ảnh bìa, cấp độ, số trang, dung lượng, tác giả. Bấm vào (`?tai-lieu=<slug>`) để đọc mô tả, "Bên trong có gì" và **xem thử vài trang** dạng ảnh nhẹ (~100 KB/trang) dù file gốc nặng hàng chục MB. Nút **Tải PDF** và **Mở trên Google Drive** trỏ về file gốc trên Drive của tác giả, web không chứa file PDF. Cách thêm tài liệu: xem mục "Thêm tài liệu PDF". |
| **Chặng Cơ bản** (`?cap=co-ban`) | 24 câu chào hỏi kèm hoàn cảnh dùng, cách đọc chữ cái Latinh, bảng Hiragana/Katakana (bấm để nghe, có bài nhận mặt chữ). |
| **Chữ Hán** (`?cap=n5&muc=chu-han`) | 185 bộ thủ (lọc bộ thường gặp ★, tìm kiếm, trắc nghiệm). Chữ Hán N5 chia nhóm 10 chữ: âm Hán Việt, nghĩa, On, Kun, từ ví dụ. Thẻ **Học theo nhóm** ở đầu mục mở sẵn nhóm còn chữ chưa nhớ. Mỗi nhóm học bằng danh sách, **Gõ để nhớ** (tự điền Hán Việt, On, Kun), flashcard, trắc nghiệm (5 kiểu, **Kiểm tra tổng hợp** 20 câu, **Ghép thành phần**: chọn hai mảnh trái – phải hoặc trên – dưới). |
| Một chữ Hán (`?cap=n5&kj=001-010&chu=日`) | Bấm vào chữ ở danh sách hoặc thẻ nhóm. Âm, nghĩa, số nét, bộ thủ, các thành phần tô màu, hoạt hình thứ tự nét (dừng, tua từng nét), bảng từng nét, 4 ô tập viết bằng chuột hoặc ngón tay, mẹo nhớ, từ ví dụ và từ vựng cùng cấp có chữ đó. Nút chữ trước/sau, hết nhóm thì sang kiểm tra. |
| **Từ vựng** (`?cap=n5&muc=tu-vung`) | Phần 1 theo chủ đề: số đếm và lượng từ, thứ/ngày/tháng/giờ/phút, từ để hỏi, こそあど, cơ thể, màu sắc, quốc gia, nghề nghiệp. Phần 2 theo từ loại: danh từ, tính từ い/な, katakana (kèm từ gốc), động từ nhóm 1/2/3 (kèm thể ます), phó từ. |
| **Từ chưa thuộc** (`?cap=n5&tv=chua-thuoc`) | Nút "Ôn … từ chưa thuộc" ở mục Từ vựng (chỉ hiện khi có từ đã đánh dấu). Gom các từ bạn đã đánh dấu **Chưa thuộc** (nút cạnh từ trong danh sách) hoặc **Chưa nhớ** (flashcard) của cả cấp, lọc theo bộ (bảng số đếm, bảng thời gian gom thành một nhóm), học bằng danh sách, flashcard, trắc nghiệm. Danh sách chốt lúc mở trang: từ vừa thuộc vẫn nằm lại tới lần mở sau. Điểm trắc nghiệm ở đây không được lưu. |
| Học một bộ từ (`?cap=n5&tv=<slug>`) | **Danh sách**: đánh dấu từng từ Chưa thuộc / Đã thuộc (bấm lại để bỏ dấu), lọc theo dấu, ẩn nghĩa để tự gõ nghĩa (chấm không cần dấu, gõ đúng thì tự đánh dấu Đã thuộc). **Flashcard**: lật thẻ, đánh dấu đã nhớ, xáo thẻ. **Trắc nghiệm**: Nhật → Việt, Việt → Nhật, Chọn cách đọc, Nghe, Gõ cách đọc. Bảng số đếm chỉ luyện Gõ và Nghe. |
| **Ngữ pháp** (`?cap=n5&np=<id>`) | 3 phần: động từ (8 thể), tính từ – danh từ, trợ từ. Mỗi bài có bảng chia, các mẫu câu kèm ví dụ có phát âm, và luyện tập: Câu → Mẫu, Dịch câu, Mẫu → Nghĩa. |
| **N4** (`?cap=n4`) | Chữ Hán: 202 chữ chia theo bài 15–33. Từ vựng: 19 bộ theo bài, mỗi từ có loại từ (danh từ, động từ nhóm 1/2/3, tính từ い/な, phó từ, cụm từ). Cùng 847 từ đó còn được gom lại thành 21 bộ theo chủ đề (JP-T tự chia: gia đình, ăn uống, giao thông, kính ngữ...) và 8 bộ theo loại từ (theo ký hiệu của sách); đánh dấu thuộc ở bộ nào cũng tính chung một từ, lộ trình học và trang Từ chưa thuộc chỉ tính theo bài. Ngữ pháp: 137 mẫu chia 16 bài theo chủ đề trong 3 phần, mỗi mẫu có ví dụ (hội thoại hiện từng lượt lời), phần giải thích cách dùng, lưu ý ☆, câu sai/đúng và bảng chia/bảng so sánh. |
| **N3** (`?cap=n3`) | Theo giáo trình Gungun Joutatsu N3, 9 chương (chương 1–8 có 3 bài, chương 9 có 2 bài), mỗi bài một bộ chữ Hán, một bộ từ, một bài ngữ pháp. Chữ Hán: 337 chữ, mỗi chữ có câu chuyện gợi nhớ cách viết. Từ vựng: 2023 từ, có loại từ, âm Hán Việt theo sách và 1–5 câu ví dụ. Các từ này còn được gom lại thành 27 bộ theo chủ đề (JP-T tự chia) và 8 bộ theo loại từ (theo ký hiệu của sách), dùng chung tiến độ với bộ theo bài. Ngữ pháp: 157 mẫu chia theo chương, mỗi mẫu có khung cách kết hợp, giải thích, ví dụ, bảng so sánh (nếu sách có) và bài dịch sang tiếng Nhật (bấm để xem đáp án); trắc nghiệm lấy cả câu trong bài dịch. Thêm mục **Từ trọng tâm JLPT N3** (16 bộ, 843 từ; từ đã có ở N5–N3 dùng chung tiến độ) và **bảng ôn nhanh 110 mẫu ngữ pháp** (10 bài), chép từ tài liệu của Phương Dung (Học Từ Gốc). Nghe hiểu chưa có (không có tài liệu). |
| **N2** (`?cap=n2`) | Theo giáo trình Gungun Joutatsu N2, 9 chương (chương 1–7 có 3 bài, chương 8–9 có 2 bài), mỗi bài một bộ chữ Hán, một bộ từ, một bài ngữ pháp. Chữ Hán: 493 chữ, có âm On/Kun và từ ví dụ như sách (sách không có câu chuyện gợi nhớ). Từ vựng: 1943 từ, có loại từ, âm Hán Việt theo sách và câu ví dụ. Các từ này còn được gom lại thành 27 bộ theo chủ đề (JP-T tự chia) và 8 bộ theo loại từ (theo ký hiệu của sách), dùng chung tiến độ với bộ theo bài. Ngữ pháp: 142 mẫu (chương 1–3 thường gặp trong đề thi, 4–7 trọng tâm, 8–9 nâng cao), cùng cách trình bày như N3. |
| **Đọc hiểu** (`?cap=n3&dh=c1`, N3 và N2) | Chép từ tài liệu đọc hiểu đi kèm sách Gungun Joutatsu, 9 chương theo kỹ năng: đọc sâu, đọc lướt – đọc đoán, xử lý từng dạng câu hỏi (chi tiết, lý do, chỉ thị từ, ý tác giả, email – thông báo). Mỗi chương có lý thuyết rồi các bài luyện: bài đọc có furigana (bật/tắt), nút nghe, câu hỏi trắc nghiệm chấm ngay kèm giải thích, điểm cao nhất lưu như các bài khác. Bài không có câu hỏi thì có gợi ý đáp án, bản dịch tham khảo. N3: 34 bài, 46 câu hỏi; N2: 37 bài, 36 câu hỏi. **Sách không in đáp án: đáp án, giải thích, bản dịch do JP-T soạn**, cần người biết tiếng Nhật rà lại. |
| **Hội thoại** (`?cap=n4&ht=26`, N5 và N4) | N5: 520 câu hỏi giao tiếp theo bài Minna no Nihongo 1–25 (bài 20 có thêm phần 20.2; file PDF thiếu trang cuối của bài 25). N4: 447 câu theo bài 26–50 (tài liệu không có bài 32, bài 36 có thêm phần 36.2). Chép từ tài liệu Kaiwa Minna N5, N4 của Phương Dung (Học Từ Gốc). Mỗi bài có khung điểm ngữ pháp kèm nghĩa tiếng Việt, mỗi câu có câu trả lời mẫu, bản dịch, nút nghe; bật/tắt furigana (dùng chung với Đọc hiểu), nghĩa tiếng Việt. Ba chế độ: **Cả bài**, **Tự trả lời** (gõ câu trả lời bằng chữ Hán hay kana, so với câu mẫu: phần câu mẫu có trong câu gõ tô xanh, phần thiếu gạch dưới, kèm % giống; câu mẫu chỉ là một cách trả lời nên không chấm đúng sai), **Flashcard** (mặt trước câu hỏi, tự phát âm; mặt sau câu trả lời mẫu). Đánh dấu Đã nhớ / Chưa nhớ từng câu dùng chung cho cả ba chế độ, lưu như tiến độ từ vựng (mã `n4:ht-26-3`, nên thêm câu mới vào cuối bài). Mỗi bài có video hội thoại, file nghe 会話 và 問題 của giáo trình chính (N5 thêm file từ vựng), bài nghe của sách 聴解タスク (N5 đủ 25 bài; N4 đến bài 42, kho gốc thiếu CD 3), phát ngay trong trang bằng trình phát Google Drive nhúng (chỉ tải khi bấm). Web không chứa file, nên chủ file ngừng chia sẻ thì không phát được. N4 có thêm **Luyện nghe cùng JP-T** cho bài 26–50: từ vựng, mẫu câu, hội thoại kèm câu hỏi nghe hiểu, do JP-T tự viết và trình duyệt đọc (không có file âm thanh), chỉnh được tốc độ, ẩn hiện chữ. Vài chỗ tài liệu sai (kính ngữ dùng cho việc của mình, のに ở bài 42...) đã sửa, có ghi chú ngay dưới câu. |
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
| `npm run tai-lieu` | Cắt ảnh xem trước cho tài liệu PDF (chỉ chạy trên macOS, xem mục "Thêm tài liệu PDF") |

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

- Phiên đăng nhập lưu theo máy: mở lại web trên máy (cùng trình duyệt, cùng địa chỉ web) là vẫn đăng nhập, đến khi bấm Đăng xuất. Mỗi địa chỉ web có bộ nhớ riêng, nên link xem trước của từng lần deploy trên Vercel (`jp-t-xxxx.vercel.app`) không dùng chung phiên với `jp-t.vercel.app`. Tab ẩn danh thì mất phiên khi đóng.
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
    n4/         Nội dung N4: tu-vung.txt (theo bài, có cột loại từ), chu-de.txt (gom từ theo chủ đề), kanji.txt (chia bài bằng dòng "## bai-15|Bài 15"), ngu-phap.txt, hoi-thoai.txt (hội thoại theo bài)
    n3/         Nội dung N3: tu-vung.txt (có cột âm Hán Việt, dòng "+" thêm câu ví dụ), kanji.txt (có cột câu chuyện gợi nhớ), ngu-phap.txt (có dòng S công thức, Q bài dịch), doc-hieu.txt (đọc hiểu), trong-tam.txt (từ trọng tâm JLPT), on-ngu-phap.txt (bảng ôn 110 mẫu)
    n2/         Nội dung N2: cùng định dạng N3, kanji.txt không có cột câu chuyện
    nhan-dien.txt   Quy tắc nhận diện mẫu ngữ pháp trong câu (trang Tra cứu)
    gungun.ts   Gom từ N3, N2 theo chủ đề (chu-de.txt của từng cấp) và theo loại từ
    pos.ts      Tên tiếng Việt của ký hiệu loại từ (N, V I, Aな...)
    levels.ts   Danh sách cấp độ đã có và sắp có
    tai-lieu.json, documents.ts   Danh sách tài liệu PDF và hàm đọc (ảnh xem trước ở public/tai-lieu/<slug>/)
    level.ts    Hàm tra cứu trong một cấp (tìm bộ từ, bài ngữ pháp...)
    parse.ts    Đọc các file văn bản thành dữ liệu
    kana.ts, types.ts
  lib/          Logic thuần: router, progress (localStorage), cloud + sync (đăng nhập, đồng bộ tài khoản), plan (chia lộ trình theo ngày), quiz, romaji, chấm đáp án, phát âm, analyze (tách câu, nhận diện ngữ pháp), translate (dịch máy trong trình duyệt)
  components/   Flashcards, ChoiceQuiz, TypingQuiz, WordList, RichText, Layout...
  pages/        HomePage (chọn cấp), HubPage (5 mục của một cấp), VocabSetPage, KanjiSetPage, RadicalsPage, GrammarPage, AnalysisPage, PlanPage (lộ trình học), SearchPage (tra cứu), KanaPanel
  __tests__/    Test dữ liệu và logic (vitest)
scripts/
  tai-lieu.mjs        npm run tai-lieu: tìm PDF, gọi pdf-preview.swift, ghi số trang và dung lượng vào tai-lieu.json
  pdf-preview.swift   Cắt trang PDF thành ảnh AVIF + JPEG bằng PDFKit của macOS
  kanjivg.mjs         npm run kanjivg: tải nét chữ KanjiVG cho mọi chữ trong các file kanji.txt, ghi public/kanjivg/ và src/data/kanji-parts.json
```

### Nét chữ và thành phần (KanjiVG)

Thứ tự nét, số nét, thành phần và bộ thủ của chữ Hán lấy từ [KanjiVG](http://kanjivg.tagaini.net) (© Ulrich Apel, giấy phép [CC BY-SA 3.0](https://creativecommons.org/licenses/by-sa/3.0/)). Trang mỗi chữ có ghi nguồn kèm đường dẫn; `public/kanjivg/LICENSE.txt` ghi giấy phép. Dữ liệu đã chuyển đổi (`public/kanjivg/*.json`, `src/data/kanji-parts.json`) dùng cùng giấy phép CC BY-SA 3.0.

Thêm chữ Hán mới vào `kanji.txt` thì chạy lại `npm run kanjivg` (cần mạng lần đầu, các file SVG tải về được giữ trong `node_modules/.cache/kanjivg`). Test báo lỗi nếu có chữ chưa có dữ liệu nét.

## Thêm tài liệu PDF

Web không chứa file PDF (file nặng, và tác giả nên giữ quyền quản lý file). Web chỉ giữ vài trang cắt thành ảnh để xem thử, còn nút tải trỏ về Google Drive.

1. Tải file PDF về máy, để ở `~/Desktop` (hoặc thư mục khác).
2. Thêm một mục vào `src/data/tai-lieu.json`:

   ```json
   {
     "slug": "tu-vung-n4",
     "title": "Tổng hợp từ vựng N4",
     "file": "TỪ VỰNG N4.pdf",
     "drive": "https://drive.google.com/file/d/<mã file>/view",
     "levels": ["n4"],
     "author": "Tên tác giả · trang/nhóm",
     "description": "Một đoạn ngắn: tài liệu là gì, hợp với ai, dùng thế nào.",
     "contents": ["Mỗi ý một dòng: bên trong có những phần gì"],
     "preview": [
       { "page": 3, "caption": "Bài 1" },
       { "page": 20, "caption": "Bảng tổng hợp" }
     ]
   }
   ```

   - `slug` thành đường dẫn `?tai-lieu=<slug>`; `file` là tên file PDF trên máy; `levels` là mã cấp trên lộ trình (`co-ban`, `n5`…`n1`).
   - `preview`: các trang cho xem thử (3–5 trang là đủ, trang bìa luôn có sẵn). Bỏ trống (`[]`) thì script tự chọn trang 2 và hai trang ở khoảng 1/3, 2/3 file, rồi ghi lại vào đây để sửa chú thích.
3. Chạy `npm run tai-lieu` (PDF ở thư mục khác thì `npm run tai-lieu -- <thư mục>`). Script cắt ảnh vào `public/tai-lieu/<slug>/` và điền `pages`, `bytes`, `ratio`. Tài liệu đã có ảnh thì bỏ qua; đổi trang xem thử thì chạy `npm run tai-lieu -- --lam-lai`.
4. Chạy `npm test`: test báo nếu thiếu ảnh, trang xem thử vượt quá số trang, hoặc link Drive sai dạng.

Nên ghi rõ tác giả và xin phép trước khi đưa tài liệu của người khác lên web.

## Thêm cấp độ mới (ví dụ N1)

1. Tạo thư mục `src/data/n1/` với các file văn bản cùng định dạng như `src/data/n5/`, `src/data/n4/`, `src/data/n3/` hoặc `src/data/n2/` (thiếu phần nào thì bỏ file đó; mục tương ứng sẽ tự ẩn).
2. Chép `src/data/n2/index.ts` sang `src/data/n1/index.ts`, đổi `LEVEL = 'n1'`, tên sách, các phần ngữ pháp.
3. Trong `src/data/levels.ts`: thêm `n1` vào `levels`. Trạm N1 trên lộ trình ở trang chủ sẽ tự mở.
4. Chạy `npm test`: test dữ liệu tự chạy cho mọi cấp.
5. (Tuỳ chọn) Lộ trình học tự có cho cấp mới, ngữ pháp xếp theo thứ tự sách. Muốn xếp lại thứ tự học thì thêm cấp đó vào `curated` trong `src/lib/plan.ts`.

## Sửa và thêm nội dung

Toàn bộ nội dung N5 nằm trong các file văn bản ở `src/data/n5/`, N4 ở `src/data/n4/`, N3 ở `src/data/n3/`, N2 ở `src/data/n2/` (cùng tên file, định dạng ghi ở đầu mỗi file). Không cần viết code: mở file, sửa hoặc thêm dòng theo định dạng ghi ở đầu file (các dòng bắt đầu bằng `#`).

| File | Nội dung | Một dòng ví dụ |
| --- | --- | --- |
| `../co-ban/co-ban.txt` | Câu chào hỏi, chữ cái Latinh (chặng Cơ bản) | `お元気で\|おげんきで\|Giữ gìn sức khoẻ nhé.\|Dùng để nói với người sẽ không gặp nhau…\|\|` |
| `tu-vung.txt` | Từ vựng theo chủ đề và từ loại | `学生\|がくせい\|học sinh, sinh viên\|\|\|` |
| `so-dem.txt` | Bảng số đếm, thứ ngày tháng | `3\|3本\|さんぼん` |
| `bo-thu.txt` | Bộ thủ | `人 亻 𠆢\|NHÂN\|ひと・にんべん・ひとがしら・ひとやね\|người (nhân đứng)\|*` |
| `kanji.txt` | Chữ Hán | `163\|先\|TIÊN\|セン\|さき\|先生;せんせい;thầy, cô giáo // …` |
| `../nghia-chu-han.txt` | Nghĩa tiếng Việt của chữ Hán, dùng chung cho mọi cấp | `先\|trước, phía trước` |
| `ngu-phap.txt` | Ngữ pháp | `P 5 \| V~~ます~~たいです \| Muốn V \| ghi chú` rồi `E アニメが見たいです。\| Tôi muốn xem anime.` |
| `phan-tich.txt` | Phân tích chuyên sâu | `LE ○ \| 数学が得意です。\| Giỏi môn toán. \|` |
| `hoi-thoai.txt` (N5, N4) | Hội thoại | `## 46\|Đúng lúc: ～ところです`, `G\|Vた + ばかりです\|Mới…`, `Q\|{薬\|くすり}は{飲\|の}みましたか。\|Bạn uống thuốc chưa?`, `A\|…\|…`, `N\|ghi chú` |
| `nghe.txt` (N4) | Luyện nghe do JP-T soạn, trình duyệt đọc | `W\|{財布\|さいふ}\|cái ví`, `S\|câu\|dịch`, `D\|A\|câu\|dịch`, `?\|câu hỏi\|dịch`, `*\|đáp án đúng`, `-\|đáp án sai` |
| `doc-hieu.txt` (N3, N2) | Đọc hiểu | `## c5\|Chuyên đề ❸\|Hỏi về chi tiết`, `=== 練習❶ \| đề bài`, `P {桜\|さくら}が咲きます。`, `Q い \| câu hỏi`, `① …`, `K ② \| giải thích` |

Lưu ý:

- Cột kana để trống nếu giống cột từ. Nhiều cách viết hoặc cách đọc thì ngăn bằng `/` (ví dụ `なん/なに`): khi gõ cách đọc, gõ cách nào cũng được tính đúng.
- Trong ngữ pháp và phân tích, `**chữ**` hiển thị in đậm, `~~ます~~` hiển thị gạch bỏ (phần bỏ đi khi chia).
- Ngữ pháp N4 có thêm: `- ý giải thích` (bắt đầu bằng `☆` là lưu ý), `X[×] câu sai |` hoặc `X câu | nghĩa` (ví dụ riêng của ý ngay trên, không dùng làm trắc nghiệm), bảng `T` đặt sau một mẫu thì thuộc riêng mẫu đó. Câu hội thoại viết liền `A: …　B: …` (cách bằng dấu cách toàn góc) để hiện mỗi lượt lời một dòng.
- Từ vựng N4 có cột thứ 7 là loại từ theo ký hiệu của sách (`N`, `V I`, `N/V III`, `Aな`, `Exp`...). Bộ theo loại từ gom tự động theo cột này (bảng `posGroups` trong `n4/index.ts`). Bộ theo chủ đề ở `n4/chu-de.txt`: `## slug|tên|tên tiếng Nhật|biểu tượng` rồi các từ ngăn bằng `;`, ghi như cột từ nhưng bỏ phần trong ngoặc (`（～を）楽しむ` → `楽しむ`); chữ trùng nhiều mục thì ghi `取る#2` để chọn mục thứ 2. Thêm từ mới vào `tu-vung.txt` thì phải thêm vào một nhóm chủ đề, test báo lỗi nếu từ chưa có nhóm hoặc nằm hai nhóm. N3, N2 làm giống vậy với `n3/chu-de.txt`, `n2/chu-de.txt`, bảng loại từ chung ở `gungun.ts`.
- N3: từ vựng có cột thứ 8 là âm Hán Việt ghi trong sách (dùng thay âm tự ghép) và dòng `+ câu | nghĩa` ngay dưới một từ để thêm câu ví dụ. Chữ Hán có cột thứ 7 là câu chuyện gợi nhớ (`**XOAY 回**` in đậm). Ngữ pháp có `S công thức` (khung cách kết hợp, mỗi dòng một công thức), `Q[①] câu tiếng Việt | đáp án tiếng Nhật` (bài dịch); câu ví dụ `E` không cần nghĩa khi mẫu có bài dịch. Trong công thức, `~~な~~` (gạch) là phần bỏ đi khi kết hợp, như khung trong sách. Viết `- ý giải thích` trước các dòng `E` thì phần giải thích hiện trước câu ví dụ, như trong sách.
- N2: cùng định dạng N3; chữ Hán không có cột câu chuyện.
- Đọc hiểu (`doc-hieu.txt`, định dạng ghi ở đầu file): lý thuyết viết bằng `###` (mục), `-` (ý), `>` (ví dụ), `| ô | ô |` (bảng); bài luyện có dòng `T` tiêu đề, `P` đoạn văn, `L` dòng giữ nguyên, `R` căn phải, `N` chú thích, `Q` câu hỏi rồi `①`–`⑤` lựa chọn, `K` đáp án và giải thích, `D` gợi ý đáp án hoặc bản dịch. `{漢字|かんじ}` là furigana, `__chữ__` gạch chân, `［1］` chỗ trống. Mã bài (`c5-2`) sinh theo thứ tự trong chương, điểm lưu theo mã này nên thêm bài vào cuối chương. Lý thuyết N3 chép lại từ N2 vì hai tài liệu giống nhau.
- Hội thoại (`n5/hoi-thoai.txt`, `n4/hoi-thoai.txt`, định dạng ghi ở đầu file): `## số bài|tiêu đề`, `G|mẫu ngữ pháp|nghĩa` (nghĩa do JP-T viết), `Q|câu tiếng Nhật|dịch` rồi một hay nhiều `A|câu trả lời mẫu|dịch`. `N|ghi chú` gắn vào dòng Q hoặc A ngay trên (đặt trước mọi câu hỏi thì là ghi chú của bài). Chữ Hán nào cũng phải có furigana `{漢字|かな}`, test báo lỗi nếu thiếu. Số bài là mã trong URL (`?ht=36.2`).
- File nghe, video của bài hội thoại: dòng `M|audio|nhãn|<mã file Drive>` hoặc `M|video|nhãn|<mã file Drive>` ngay dưới tiêu đề bài, thêm cột cuối là tên nhóm nếu muốn tách nhóm nút. Chỉ dùng MP3, MP4: Drive không phát được WMA trong trình duyệt. File phải để chế độ "Bất kỳ ai có đường liên kết".
- Thêm hoặc đổi mẫu ngữ pháp thì thêm quy tắc ở `nhan-dien.txt` (định dạng ghi ở đầu file) để trang Tra cứu nhận ra mẫu đó. Quy tắc trỏ tới mẫu theo cấp, bài và số mẫu.
- Nghĩa chữ Hán N5, N4, N2 và một phần N3 do Claude soạn, cần người biết tiếng Nhật rà lại. Chữ N3 không có trong `nghia-chu-han.txt` thì lấy nghĩa từ câu chuyện gợi nhớ (`**XOAY 回**` → "xoay"); thêm dòng vào file để ghi đè. Test báo lỗi nếu có chữ chưa có nghĩa.
- Mã từ (`danh-tu-12`...) sinh theo thứ tự dòng trong bộ. Nên **thêm vào cuối bộ** để không làm lệch tiến độ đã lưu của người học.
- Thêm bộ từ mới: thêm một dòng tiêu đề `## slug|tên|tên tiếng Nhật|biểu tượng|phần|kiểu`. `slug` sẽ thành URL `?tv=<slug>`.

Sau khi sửa, chạy `npm test`. Test sẽ báo nếu dòng sai định dạng, thiếu trường, mã trùng, kana có ký tự lạ, câu trắc nghiệm có hai đáp án đúng, hoặc bảng chia có số cột không khớp.
