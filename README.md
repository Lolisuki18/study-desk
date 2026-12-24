<div align="center">

<img src="public/icon.svg" width="88" alt="Biểu tượng Góc học tập">

# Góc học tập (Personal Study Hub)

Ứng dụng tự học cho **mọi môn**: thẻ ghi nhớ, trắc nghiệm, thi thử và lịch ôn tập.<br>
Chạy **hoàn toàn trên máy bạn**: không có máy chủ, không tài khoản, tiến độ học không gửi đi đâu.

[![CI](https://github.com/Lolisuki18/study-desk/actions/workflows/ci.yml/badge.svg)](https://github.com/Lolisuki18/study-desk/actions/workflows/ci.yml)
![React 18](https://img.shields.io/badge/React-18-3525CD)
![TypeScript 5.6](https://img.shields.io/badge/TypeScript-5.6-3525CD)
![Tailwind CSS 4](https://img.shields.io/badge/Tailwind_CSS-4-3525CD)
![PWA offline](https://img.shields.io/badge/PWA-offline-3525CD)

[Tính năng](#tính-năng) · [Chạy thử](#chạy-thử) · [Thêm bộ nội dung](#thêm-bộ-nội-dung) · [Lưu ý về dữ liệu](#lưu-ý-về-dữ-liệu) · [Góp ý](#góp-ý)

</div>

![Trang Bộ học với nhiều môn](docs/images/bo-hoc.png)

<table>
  <tr>
    <td align="center"><img src="docs/images/the-ghi-nho.png" width="240" alt="Thẻ ghi nhớ môn Triết học"><br>Thẻ ghi nhớ</td>
    <td align="center"><img src="docs/images/trac-nghiem.png" width="240" alt="Câu trắc nghiệm môn Lịch sử Đảng"><br>Trắc nghiệm</td>
    <td align="center"><img src="docs/images/thi-thu.png" width="240" alt="Chọn môn để thi thử"><br>Thi thử theo môn</td>
  </tr>
</table>

<p align="center"><sub>Các môn ngoài tiếng Anh trong ảnh là bộ tự tải lên, không đi kèm ứng dụng.</sub></p>

Bạn đưa nội dung của môn mình học vào (dán câu hỏi, từ vựng, hoặc tải file Excel, CSV, JSON ở `/import`); ứng dụng lo phần học, ôn tập và theo dõi tiến độ.
Nội dung có thể là câu trắc nghiệm, câu đúng/sai, lý thuyết, từ vựng hoặc lập trình. Bộ có sẵn khi cài hiện chỉ có tiếng Anh, kèm một khu luyện nghe, nói, đọc, viết.

> [!NOTE]
> Hai ngoại lệ có dùng mạng: khi bạn bấm Micro ở phòng Nói, trình duyệt (Chrome, Edge) có thể gửi đoạn ghi âm lên máy chủ của hãng để nhận diện; giọng đọc Kokoro và AI chép lời Whisper được tải về từ Hugging Face.

## Tính năng

### Học

- **Flashcard** tự chấm 4 mức (Quên / Khó / Được / Dễ), thẻ sai được hỏi lại sau vài thẻ cho đến khi nhớ.
- **Nghe rảnh tay**: đọc từ, chờ bạn nhớ, đọc nghĩa và ví dụ rồi tự sang thẻ sau (không tính vào tiến độ).
- **Trắc nghiệm** (kể cả câu chọn nhiều đáp án), điền chỗ trống, ghép cặp, đúng/sai, trả lời ngắn, nghe chọn nghĩa, tự sinh từ nội dung bộ.
- **Thi thử theo môn** (`/exam`): trộn các chương theo tỷ lệ, kèm ước lượng mức sẵn sàng thi. Môn có ít câu thì thời gian giảm theo.
- **In ra giấy hoặc PDF**: in một bộ học, hoặc một đề ngẫu nhiên từ trang Thi thử; đáp án nằm ở trang riêng. Từ vựng in thành bảng, có thể để trống cột nghĩa để tự kiểm tra.
- **Luyện chương yếu** (`/drill`) từ thẻ "Mức sẵn sàng thi" ở Tổng quan.
- **Sinh tồn** (`/survival`): trả lời liên tiếp với 3 mạng.
- Đánh dấu (highlight) trong câu hỏi, ghi chú cá nhân, chế độ tập trung (phím `Z`), Pomodoro.

### Ôn tập

- Lặp lại ngắn quãng kiểu Leitner, 5 hộp (1, 3, 7, 14, 30 ngày). Đúng thì lên hộp, sai thì về hộp 1. Có thể đổi sang FSRS (thử nghiệm) ở Cài đặt.
- **Học hôm nay** (`/today`): thẻ đến hạn, rồi câu từng sai, rồi thẻ mới theo mục tiêu mỗi ngày (bộ bạn tải lên được học trước).
- **Học nhanh 5 phút**: nút ở Tổng quan, lấy tối đa 12 thẻ cần nhất.
- **Sổ tay câu sai** (`/mistakes`), có bản in; mục **thẻ "leech"** gom các thẻ cứ sai mãi.
- **Câu dễ nhầm** (`/confusing`): các cặp câu có lời văn gần giống nhau.
- Câu trùng giữa các bộ dùng chung tiến độ.
- Câu có đáp án đang bị tranh cãi giữa hai nguồn được ghi chú ngay khi học; bạn có thể tự đánh dấu "nghi ngờ".

### Theo dõi

Chuỗi ngày học, mục tiêu hằng ngày, bản đồ nhiệt, dự báo số thẻ đến hạn, thống kê (`/statistics`), tìm kiếm toàn bộ (`/search`), tổng kết 7 ngày qua kèm một việc nên làm tiếp.

### Khu riêng cho tiếng Anh (`/english`)

Ngoài các cách học chung ở trên, tiếng Anh có thêm các phòng luyện kỹ năng:

| Phòng | Có gì |
|---|---|
| **Từ vựng** | Bộ từ theo chủ đề, sổ từ của riêng bạn, chính tả, phản xạ 60 giây, collocations |
| **Nghe** | Điền từ, đoạn dài, nghe chép; đọc bằng giọng của ứng dụng |
| **Nói** | Part 1, 2, 3 và shadowing, tự ghi âm nghe lại |
| **Đọc** | Đọc hiểu có lịch ôn câu sai, đo tốc độ đọc |
| **Viết** | Đề Task 1 có biểu đồ, Task 2, luyện viết lại câu |
| **Bài mẫu** | Bài viết mẫu, bài đọc song ngữ, chủ đề Nói và Viết |

- Từ điển tra được cả từ đã biến đổi (`emissions` ra `emission`); bôi đen một từ trong bài để lưu vào sổ từ.
- Bài thi ngắn Nghe + Đọc ở `/exam`.
- Thi Nói trọn bài (Part 1, 2, 3) ở `/exam`: giọng đọc hỏi, có tính giờ và ghi âm để nghe lại, không chấm điểm.
- Phòng Nói có AI chép lời (Whisper, tải khoảng 100 MB, luôn hỏi trước): ghi âm xong thì chép lại bạn đã nói gì, chạy trên máy bạn và không chấm điểm.
- Ứng dụng **không chấm bài bằng AI**: nút "Sao chép bài để hỏi AI bên ngoài" chỉ sao chép đề, bài làm và yêu cầu nhận xét để bạn tự dán vào AI bạn dùng.

![Phòng Đọc](docs/images/phong-doc.png)

### Dữ liệu của bạn

- Tải bộ riêng ở `/import`: điền file mẫu Excel hoặc CSV, dán văn bản (không bao giờ đoán đáp án), hoặc nạp JSON. Bài luyện nghe, đọc, nói, viết tiếng Anh dùng JSON, có sẵn thư viện mẫu.
- Thêm tiếp vào bộ đã tải lên mà vẫn giữ tiến độ; tải bộ bất kỳ về dạng Excel hoặc CSV.
- Có giáo trình hoặc đề cương? "Thư viện JSON mẫu" ở `/import` có prompt để bạn tự nhờ ChatGPT, Claude... chuyển tài liệu thành bộ học. Ứng dụng không gọi AI và không gửi tài liệu đi đâu; hãy đối chiếu lại đáp án trước khi học.
- Sao lưu và khôi phục ở Cài đặt (tiến độ, ghi chú, highlight, bộ tự tải, kỷ lục Sinh tồn, cờ nghi ngờ); tự động sao lưu ra file đã chọn trên Chrome/Edge.
- Giọng đọc tiếng Anh AI (Kokoro, khoảng 310 MB) chạy trên máy bằng WebGPU; phòng Nghe hỏi trước khi tải, hoặc tải ở Cài đặt.
- Giao diện sáng/tối, cài được như ứng dụng (PWA) và dùng offline.

## Chạy thử

Cần Node.js 22 (từ 22.22.2) hoặc 24 (từ 24.15).

```powershell
git clone https://github.com/Lolisuki18/study-desk.git
```

```powershell
cd study-desk
```

```powershell
npm install
```

```powershell
npm run dev
```

Mở địa chỉ Vite in ra (thường là http://localhost:5173).

| Lệnh | Việc làm |
|---|---|
| `npm run dev` | Chạy máy chủ phát triển |
| `npm test` | Chạy toàn bộ test, gồm kiểm tra mọi bộ câu hỏi |
| `npm run lint` | ESLint (quy tắc hooks của React là lỗi) |
| `npm run build` | Kiểm tra kiểu và build ra `dist/` |
| `npm run preview` | Chạy bản build, có hỗ trợ offline |

> [!TIP]
> Service worker chỉ đăng ký ở bản build, nên thử offline bằng `npm run build` rồi `npm run preview`, không dùng `npm run dev`.

## Thêm bộ nội dung

Chỉ muốn học bộ của mình thì không cần sửa code: vào `/import` và tải lên. Các bước dưới đây dành cho bộ đi kèm ứng dụng.

1. Đặt bản gốc của tài liệu vào `docs/`.
2. Tạo **một** file JSON tại `src/data/collections/<thư-mục-môn>/<tên>.json`. Mọi file trong thư mục này được nạp tự động, không cần sửa code.
3. Chạy `npm test` và `npm run build`.
4. Mở `npm run dev`, vào Cài đặt, mục "Trạng thái nạp dữ liệu" phải hiện file với dấu tick xanh.

<details>
<summary><b>Cấu trúc một bộ (JSON)</b></summary>

```jsonc
{
  "id": "ma-bo-duy-nhat", "title": "...", "subject": "...", "description": "...",
  "contentType": "vocabulary | multiple-choice | true-false | theory | programming | mixed",
  "items": [
    { "id": "id-on-dinh", "type": "multiple-choice",
      "content": { "question": "...", "options": [{ "key": "A", "text": "..." }], "answer": "A" } }
  ]
}
```

Chi tiết schema nằm trong [`src/types/index.ts`](src/types/index.ts) và [`src/utils/validate.ts`](src/utils/validate.ts).

</details>

> [!IMPORTANT]
> **Không đổi `id`** của câu hay của bộ: tiến độ lưu theo `idBộ::idCâu`, đổi id là mất tiến độ.

Quy tắc chính:
- Chép nguyên văn câu hỏi và đáp án từ nguồn, không sửa lặng lẽ; nghi ngờ sai thì giữ nguyên và báo lại.
- Không bịa giải thích. Thông tin tra cứu thêm đặt trong `enrichment` và gắn `uncertain` nếu không chắc.
- Không nhân đôi một bộ đã có.

<details>
<summary><b>Script nạp hàng loạt (các môn đã gỡ khỏi app)</b></summary>

Chuyển đổi hàng loạt thì viết script trong `scripts/` thay vì gõ tay. Các lệnh nạp có sẵn:
`npm run import:history`, `import:cnxhkh`, `import:mln131-full`, `import:vnr202-full`, `import:fpt-banks`.

Chúng ghi vào `collections-archive/` (chỉ có trên máy, không đưa lên git), không ghi vào app; muốn học lại thì chép file sang `src/data/collections/<môn>/`.

</details>

## Cấu trúc thư mục

```text
src/data/                nạp bộ + collections/<môn>/*.json
src/pages/               các trang (route)
src/components/          layout, flashcards, quiz, english, dashboard, review, ui
src/services/            storage, review (SRS), quiz, english, tts (giọng đọc), thống kê...
src/features/learning/   kho tiến độ (ProgressContext)
docs/                    tài liệu nguồn, báo cáo đối chiếu, bản sửa lỗi cho ngân hàng câu hỏi
scripts/                 script nạp dữ liệu, tạo icon, mẫu service worker
```

Quy ước chi tiết cho người (và AI) sửa code: [`CLAUDE.md`](CLAUDE.md).

## Lưu ý về dữ liệu

> [!WARNING]
> Mọi thứ nằm trong trình duyệt của bạn. Xóa dữ liệu trang web là mất tiến độ, nên hãy **xuất file sao lưu** định kỳ ở Cài đặt.

- Ứng dụng xin trình duyệt giữ dữ liệu bền vững và báo khi không ghi được (ví dụ bộ nhớ đầy).
- Một số ngân hàng câu hỏi lấy từ cộng đồng có thể sai đáp án. Các chỗ nghi ngờ được ghi trong [`docs/ra-soat-dap-an.md`](docs/ra-soat-dap-an.md) và các file `*-doi-chieu.md`; kết quả đối chiếu giáo trình chỉ mang tính tham khảo.
- Ước lượng "mức sẵn sàng thi" dựa trên giả định về xác suất nhớ theo từng hộp, chỉ là gợi ý.

## Góp ý

Mọi góp ý, báo lỗi hay chỉ ra câu sai đáp án: trang `/feedback` trong ứng dụng, Telegram [@LOLISUKI18](https://t.me/LOLISUKI18) hoặc email leninh2004@gmail.com.

## Giấy phép

Mã nguồn dùng giấy phép [MIT](LICENSE). Giấy phép này không áp dụng cho nội dung lấy từ nơi khác (ngân hàng câu hỏi trong `docs/`, phần tra từ Wiktionary): quyền vẫn thuộc về nguồn gốc của chúng.
