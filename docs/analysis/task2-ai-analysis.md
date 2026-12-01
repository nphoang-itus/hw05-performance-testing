# Task 2 — AI phân tích kết quả và săn lỗi hiểu sai (Misinterpretation hunt)

> **Bản nháp do Claude soạn; sinh viên khai đã review và đối chiếu (01/12/2026).** Mọi "giá trị đúng" bên dưới được tính lại từ `.jtl` thô hoặc đọc từ mã nguồn SUT, không lấy từ trí nhớ.

## 1. Cách làm

1. Tôi tạo `docs/ai/task2/input-for-blind-analyst.md`: chỉ gồm `statistics.json` (số liệu HTML report) của Load, Stress, Spike, Endurance run-1 và mô tả tải của từng plan.
2. Một AI **mù ngữ cảnh** (subagent mới, chỉ được đọc đúng file trên, không biết SUT, không biết lịch sử dự án) viết phân tích, SLO, giả thuyết nguyên nhân và 10 đề xuất tối ưu: `docs/ai/task2/blind-analysis.md` (nguyên văn, chưa sửa).
3. Tôi đối chiếu từng nhận định với `results/*/run-1/results.jtl`, `resources.csv`, `analysis.txt` và `eshop-sut-fithcmus/backend/*.js`.

Lý do chọn cách này: AI "mù" thấy đúng những gì một người nộp bài thấy khi chỉ đọc HTML report, nên các lỗi tìm được là lỗi đọc số thật, không dàn dựng.

## 2. Những chỗ AI đọc sai (có giá trị đúng từ `.jtl`)

| # | AI nói | Giá trị đúng (nguồn) | Vì sao sai |
|---|---|---|---|
| M1 | Trần throughput của Stress là **4,9–5k req/s**, knee ở **~1.200–1.500 thread**. So Endurance và Stress: "throughput chỉ tăng +8%, p99 tăng 500×" | Throughput theo bucket 30 s (`results/stress/run-1/analysis.txt`): 4.448 req/s ở 1.203 thread, 7.664 req/s ở 2.103 thread, **8.208 req/s ở 2.855 thread**. Plateau ≈ **8,1–8,6k req/s**, knee ≈ **2.100 thread** | 4.911 req/s là **trung bình cả run** (gồm 10 phút ramp). AI lấy một số trung bình làm "ceiling" rồi so với trung bình khác. Lỗi mức đo: không có chuỗi thời gian nên không thấy plateau |
| M2 | Canary "chạy xuyên suốt run, 1 ms, 0 lỗi, nên server không chậm, độ trễ là hàng đợi trước handler (H3, tin cậy 80%)" | Canary chỉ chạy **721–810 s**, còn luồng chính kết thúc ở **720 s** (đọc từ `timeStamp` trong `results.jtl`) | Canary là probe **hồi phục sau tải**, không đo trong lúc quá tải. Từ đó không thể kết luận "không phải SQL chậm". Kết luận "queueing, không phải SQL" chưa có bằng chứng, mức tin cậy 80% là quá tự tin |
| M3 | Stress median 44 ms, **p95 = 1.000 ms**, p99 = 1.049 ms. Endurance p90/p95/p99 = 2/2/2 ms. Từ đó đặt SLO Stress p95 ≤ 1.500 ms | Tính chính xác từ toàn bộ mẫu trong `.jtl`: Stress median **20**, p90 **103**, p95 **169**, p99 **1.016** ms. Endurance p99 = **9** ms (không phải 2). Trung bình khớp ở cả hai (62,5 ms; 1,9 ms) | Percentile trong `statistics.json` của HTML report **không trùng** với percentile tính chính xác từ `.jtl` (Spike còn ra số lẻ `164.99`, gợi ý có nội suy/xấp xỉ). Nguyên nhân cụ thể trong report generator **chưa được kiểm chứng**. AI tin tuyệt đối vào bảng report nên SLO xây trên số p95 lệch ~6 lần. Bài học: phân tích phải dựa vào `.jtl` thô |
| M4 | Login chậm/lỗi vì "băm mật khẩu (bcrypt/scrypt/pbkdf2) chặn event loop", hoặc vì "429/423 rate-limit" (H2, mục 5) | `server.js:46`: `if (user.password === password)` (so sánh **plaintext**), token `jwt.sign` HS256. Không có bcrypt, không có rate-limit, khóa tài khoản trả **403** sau lần sai thứ 2 | AI bịa chi tiết cài đặt vì không thấy mã. Tỉ lệ lỗi login cao (3,45% so với 0,06–0,27% ở các bước khác) là **có thật** (`analysis.txt`), nhưng nguyên nhân chưa biết |
| M5 | Checkout "đọc giỏ, trừ tồn kho, insert order" nên là bước nặng nhất (H8); đề xuất #8 rút gọn transaction và `UPDATE products SET stock` | `server.js:297-309`: checkout chỉ chạy **một** `INSERT INTO orders`, tin `total_amount` của client, **không** đọc giỏ, **không có cột stock** | Hallucination về nghiệp vụ. Giả thuyết H8 và đề xuất #8 không có cơ sở |
| M6 | Đề xuất index `cart_items(user_id)` và dùng `better-sqlite3` | Giỏ hàng là biến toàn cục `userCarts` trong RAM (`server.js:14`), không có bảng `cart_items`. Thư viện là `sqlite3` (callback, `package.json`) | Hallucination về schema và thư viện |
| M7 | "Spike: server hấp thụ burst với **0,64%** lỗi" và đặt SLO lỗi ≤ 1% | Spike run-1 có **6.950** lỗi, run-2 chỉ **229** (cùng plan, cùng máy) | Con số 0,64% là **đúng** cho run-1 (6.950 / 1.082.419 mẫu = 0,642%); cái sai là kết luận rút ra từ một lần chạy. Hai lần chênh ~30 lần nên một SLO rút ra từ run-1 là không đáng tin |
| M8 | Endurance "không rò rỉ bộ nhớ" vì latency phẳng | `resources.csv` (Endurance run-2, RSS theo `ps`): 149 MB (t=30 s) → 162 (200 s) → 181 (400 s) → 175 (600 s) → **193 MB** (780 s). Tăng ~44 MB nhưng không đơn điệu, trong khi latency phẳng | Dùng latency để kết luận về bộ nhớ. Dữ liệu AI có không chứa bộ nhớ. AI có rào đón một phần ("13 phút") nhưng vẫn viết "no sign of a memory leak" |
| M9 | Max 6,4 s là "TCP SYN retransmit timers (1 s, 3 s, 7 s)" | Tải chạy qua **localhost** (loopback), không có mạng ngoài. Chỉ là các mẫu đơn lẻ lớn | Suy đoán không kiểm chứng được từ dữ liệu, được trình bày là "strongly supports" |

**Điều AI đoán đúng (để công bằng):** 100% lỗi Spike run-1 là `java.net.SocketException` (6.950/6.950, đếm trong `results/spike/run-1-errors.jtl`; mẫu mở trong View Results Tree: `Connection reset by peer`). Nghĩa là lỗi ở tầng kết nối, không phải HTTP 5xx, đúng như H1 dự đoán. AI cũng đúng ở chỗ Load là baseline khỏe (p95 3 ms, 0 lỗi).

## 3. Vì sao tôi (và AI) không thấy ngay

- **Thiếu chiều thời gian:** `statistics.json` chỉ có số tổng hợp, nên M1, M2 chỉ lộ ra khi xem chuỗi 30 s và mốc thời gian của canary.
- **Tin vào bảng đã tổng hợp:** M3 lộ ra chỉ khi tự sort lại ~4 triệu `elapsed`. Hai nguồn cho hai p95 (1.000 và 169) là tín hiệu đáng ngờ mà người đọc nhanh sẽ bỏ qua.
- **Suy diễn từ "SUT chuẩn":** AI thay chỗ trống về SUT bằng khuôn mẫu phổ biến (bcrypt, stock, cart table), M4–M6.
- Chính tôi cũng từng mắc lỗi cùng họ: số CPU ban đầu của monitor thấp hơn thực tế 35–50% và giả thuyết "lỗi bắt đầu khi RSS > 300 MB" bị run lặp bác bỏ (xem `docs/analysis/run-summary.md`).

Nguyên tắc rút ra: (1) tính lại mọi percentile từ `.jtl`; (2) mỗi giả thuyết nguyên nhân phải kèm phép thử có thể sai; (3) đọc mã SUT trước khi tin mô tả cài đặt; (4) không kết luận từ một lần chạy.

## 4. Ngưỡng hiệu năng đề xuất (đã hiệu chỉnh lại từ dữ liệu đúng)

| Kịch bản | Ngưỡng | Cơ sở |
|---|---|---|
| Load (PASS/FAIL, D7) | p95 < 500 ms mỗi label, error < 1% | `docs/test-design.md` D7. Đo được p95 = 3 ms, 0 lỗi (3 lần chạy) nên còn dư rất lớn. Ngưỡng cảnh báo hồi quy CI: p95 > max(1,5×, +5 ms), xem `docs/ci-proposal.md` |
| Stress (mô tả, không PASS/FAIL) | Knee ≈ 2.100 thread; plateau ≈ 8,1–8,6k req/s; từ ~3.000 thread xuất hiện `Connection reset` 0,66–1,18% | 3 lần chạy |
| Spike (mô tả) | Hồi phục: canary/baseline về p95 vài ms sau burst; lỗi 229–6.950 giữa hai lần | Dao động lớn, cần ≥ 3 lần mới đặt SLO |
| Endurance | 0 lỗi, p95 2 ms, RSS 149 → 193 MB trong 12 phút (không đơn điệu), cần theo dõi trên run dài hơn | 2 lần chạy 12 phút |

## 5. Phân loại 10 đề xuất tối ưu của AI

Nhãn: **Feasible** (áp dụng được vào SUT này), **Feasible có điều kiện**, **Hallucinated** (dựa trên thứ SUT không có). Không có đề xuất nào đã được chạy thử vì ta không sửa SUT, nên mọi mức cải thiện AI nêu (3–5×, 2–10×, 25–40%…) là **chưa kiểm chứng**.

| # | Đề xuất của AI | Nhãn | Lý do (kiểm chứng) |
|---|---|---|---|
| 1 | Chạy Node cluster, 1 worker/core | **Feasible có điều kiện** | Giỏ hàng là biến global `userCarts` trong từng process, nên `POST /cart` ở worker A và `GET /cart` ở worker B sẽ thấy giỏ khác nhau. Cần chuyển giỏ sang DB hoặc sticky session. Đồng thời phải bật WAL. Ngoài ra không có số đo nào cho thấy node là nút cổ chai duy nhất: node dùng ~1–1,4 core, JMeter dùng ~1,3–2 core |
| 2 | SQLite WAL + `synchronous=NORMAL` + `busy_timeout` | **Feasible** | `sqlite3` hỗ trợ PRAGMA. DB là file `database.sqlite`. Mức "2–10×" chưa kiểm chứng |
| 3 | Tăng listen backlog và `somaxconn` | **Feasible, và là manh mối đáng thử nhất** | Máy đo có `kern.ipc.somaxconn = 128`, và 100% lỗi Spike là `SocketException` (Connection reset). Tăng backlog là thử nghiệm rẻ để kiểm chứng giả thuyết. Cần `sudo sysctl`, chưa làm. Giả thuyết "backlog tràn" vẫn **chưa** được chứng minh |
| 4 | Bật HTTP keep-alive ở JMeter | **Phần lớn vô nghĩa** | Cả 18 sampler của plan Stress đã có `HTTPSampler.use_keepalive=true` trong `.jmx`. Chỉ phần `server.keepAliveTimeout` (mặc định Node 5 s) còn đáng xem |
| 5 | Chuyển băm mật khẩu ra khỏi event loop | **Hallucinated** | SUT không băm mật khẩu (`user.password === password`) |
| 6 | Index `products(name)`, `users(email)`, `cart_items`, `orders(user_id)`, FTS5 | **Feasible một phần** | `users(email)` thật sự hữu ích (login đang `SELECT ... WHERE email = ?` full-scan, DB 2.000 user). `products(id)` đã là PK. `LIKE '%kw%'` không dùng được index thường (cần FTS5). `cart_items` **không tồn tại**. `orders(user_id)` chỉ phục vụ `my-orders`, không nằm trong workflow |
| 7 | Cache `GET /products`, `/products/:id` | **Feasible** | 4/7 request của workflow là đọc. Cần chấp nhận dữ liệu cũ; mức "25–40%" chưa kiểm chứng |
| 8 | Rút ngắn transaction checkout, trừ stock | **Hallucinated** | Checkout đã là một `INSERT`, không có stock |
| 9 | Backpressure/load shedding (503 + Retry-After, giới hạn in-flight) | **Feasible có điều kiện** | Làm được bằng middleware, nhưng đổi ngữ nghĩa lỗi (lỗi thành có chủ ý) và là thay đổi thiết kế, không phải tối ưu thuần |
| 10 | Tách JMeter ra máy khác, tăng heap, thêm quan sát (event-loop lag) | **Feasible** | Có cơ sở: JMeter và SUT chia chung máy, `java` dùng nhiều CPU hơn `node` ở plateau. Đây là đề xuất hợp lý nhất để làm rõ "cái gì giới hạn ~8,5k req/s" |

Tổng: 4 feasible (2, 3, 7, 10), 3 feasible có điều kiện/một phần (1, 6, 9), 1 vô nghĩa vì đã bật sẵn (4), 2 hallucinated (5, 8).

## 6. Những gì chưa được kiểm chứng (nói rõ)

- Nguyên nhân `Connection reset` ở Spike/Stress chưa biết (backlog = 128? giới hạn socket? event-loop lag?). Chưa chạy thử `somaxconn` hoặc đo event-loop lag.
- Nguyên nhân HTML report cho percentile khác `.jtl` thô chưa được tra trong mã JMeter.
- RSS tăng 149 → 193 MB trong Endurance là có thật nhưng không đơn điệu và chưa đủ để kết luận rò rỉ. (Một lần đọc sai ban đầu của chính tôi: cột `node_mem_mb` của run-1 là cột cũ của monitor v1 nên không dùng, chỉ dùng `node_ps_rss_mb`.)
