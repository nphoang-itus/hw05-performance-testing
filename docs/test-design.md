# Thiết kế kiểm thử HW05 — các quyết định đã chốt

Ngày chốt: 20/11/2026. Phương án endpoint: **A**. Nền tảng kiến thức và dữ liệu kiểm chứng: `docs/knowledge-base.md`. Các giá trị tham số ở đây là **giá trị khởi đầu** để dựng test plan ở bước 2.1. Những chỗ có thể đổi sau khi chạy thử được đánh dấu "xem lại khi".

Nhãn: `[Đã chạy]` = có kiểm chứng trên máy này, `[Claude]` = quyết định dựa trên lập luận, chưa chạy.

## 1. Bảng quyết định

| # | Chủ đề | Quyết định | Lý do | Đã loại bỏ | Xem lại khi |
|---|---|---|---|---|---|
| D1 | Công cụ và chế độ chạy | JMeter 5.6.3. Đo chính thức bằng **CLI non-GUI** (`-n -t -l -e -o`). GUI chỉ để dựng/debug và chụp listener. `JVM_ARGS="-Xms1g -Xmx4g"`. | `[Đã chạy]` CLI chạy end-to-end. GUI listener ngốn heap, làm méo kết quả. | Chạy đo bằng GUI | JMeter báo OOM |
| D2 | Mô hình tải | **Closed model, Standard Thread Group** cho mọi plan. Không dùng Open Model Thread Group làm chính. | Đề yêu cầu chọn thread/VU, think-time, ramp-up. Standard Thread Group có sẵn, ai chạy lại cũng được, không cần cài plugin. Hạn chế *coordinated omission* được ghi vào báo cáo. | Open Model (có sẵn, `[Đã chạy]` 312 request đúng schedule) · Ultimate/Stepping TG (cần cài plugin) | Muốn so mô hình open/closed ở Task 2 (bonus) |
| D3 | Workflow chung | 7 request mỗi iteration, xem mục 2. 100% VU đi hết chuỗi, gồm checkout. | Đề: cả ba plan cùng workflow end-to-end, phủ auth-heavy, read-heavy, transactional. Đọc chiếm 4/7 request nên vẫn là "read-heavy". | Tỷ lệ 70/25/5 của seminar (mỗi VU chỉ mua với xác suất 5%) | — |
| D4 | Login | **Login ở mỗi iteration**, lấy token bằng JSON Extractor. | Đúng với "auth-heavy". Tránh lỗi CSV lệch với JWT khi dùng lại token (xem KB 3.2.1). | Once Only Controller | — |
| D5 | Think time | Load, Endurance, Spike: Uniform Random Timer **1–3 s** (`offset 1000`, `max 2000`). Stress: **0.1–0.4 s** (`offset 100`, `max 300`). Timer áp cho mọi sampler. | Slide nhấn mạnh phải có think time. Stress cần giảm think time vì server trả lời trong vài ms, nếu không phải có hàng nghìn thread (KB mục 2.2). | Không think time (seminar JMeter baseline: lỗi 12.85%, RPS bị méo) | Máy phát tải thành nút cổ chai |
| D6 | Dữ liệu | 3 file CSV, xem mục 4. 2,000 user + 20 user dành cho lockout, 500 sản phẩm. Seed lại **sau mỗi lần restart backend**. | Mỗi VU một tài khoản. Catalog 500 sản phẩm cho search có ý nghĩa. Restart xoá hết user và sản phẩm, nên phải seed lại. | Chỉ 2 user và 5 sản phẩm seed sẵn | Seed quá chậm |
| D7 | Ngưỡng SLO | **p95 < 500 ms** cho từng label, **error < 1%**, CPU `node` < 80% của một core, RSS `node` < 300 MB. Chỉ phán PASS/FAIL ở **Load**. Stress/Spike/Endurance báo kết quả mô tả (điểm gãy, hồi phục, drift). | Cùng mức với seminar nên so được. Slide: SLO là căn cứ duy nhất để phán PASS/FAIL, stress/spike thì tìm giới hạn. | Gán SLO cho cả Stress | — |
| D8 | Listener (3 loại khác nhau) | Load: **Summary Report**. Stress: **Aggregate Report**. Spike: **View Results Tree** (chỉ log lỗi). Endurance: Summary Report. Mỗi listener có `Filename` riêng. | Đúng yêu cầu 3 loại khác nhau. Chỉ log lỗi cho View Results Tree để không phình heap. | Bật View Results Tree đầy đủ | OOM ở Spike |
| D9 | Bằng chứng khi chạy CLI | Chạy **CLI** cạnh **Activity Monitor** trong một màn hình (đó là "tool + resource monitor cùng khung hình"). Sau khi chạy xong, mở file listener trong JMeter GUI để chụp đúng 3 loại listener với **dữ liệu thật**. | Tránh chạy đo bằng GUI mà vẫn có ảnh listener. | Chụp GUI lúc đang chạy | Giám khảo yêu cầu GUI lúc chạy |
| D10 | Sạch giữa các lần chạy | Trước **mỗi lần chạy**: restart backend và seed lại (`scripts/prepare-run.sh`, sẽ tạo ở 2.2). Chờ `node` rảnh (CPU < 1%). Chỉ chạy một plan một lúc. Dùng `caffeinate -i`, cắm điện, đóng ứng dụng khác. | Restart reset lockout, order, cart. Lần chạy sau không bị ảnh hưởng dữ liệu lần trước. Restart nhanh hơn chờ 180 s mở khoá (`[Đã chạy]` khoá 171–181 s). | Chờ hết khoá | — |
| D11 | Cửa sổ thống kê | Số liệu chính thức lấy từ **giai đoạn ổn định** (bỏ ramp-up), tính từ `.jtl`. Số "toàn bộ run" báo cáo kèm. | Ramp-up và warm-up làm méo p95. | Dùng nguyên HTML report | — |
| D12 | Lockout | Mọi plan có thêm **Lockout probe**: 5 thread chạy một lần, dùng user dành riêng `lock0001…`. Kỳ vọng: sai lần 1 → 401, sai lần 2 → 401, sai lần 3 → 403, đăng nhập đúng ngay sau → 403. Luồng chính không bao giờ dùng sai mật khẩu. | Đề yêu cầu xét lockout. Làm xảy ra có kiểm soát, không ảnh hưởng 2,000 user chính. Reset bằng D10. | Cố ý để VU chính dính khoá | — |
| D13 | Tên và ngày | `23120264_Load_20261120.jmx`, `23120264_Stress_20261120.jmx`, `23120264_Spike_20261120.jmx`, và `23120264_Endurance_20261120.jmx`. Ngày = ngày tạo plan. Mỗi lần chạy lưu vào `results/<scenario>/run-<n>/` kèm `.jtl` và `report/`. | Khớp quy ước `{StudentID}_{ScenarioType}_{YYYYMMDD}`. | — | Muốn đổi sang ngày chạy (dùng `git mv`) |
| D14 | Cách tạo plan | Tạo `.jmx` bằng **script Python sinh từ template**, rồi mở trong GUI để rà soát. **Lưu bản nháp đầu của AI** vào `docs/ai/drafts/` trước khi sửa. | Seminar cho thấy AI hay sai XML. Script tái dùng được cho Agent Skill. Bản nháp đầu là bằng chứng cho phần "AI sai ở đâu". | Soạn XML bằng tay | — |
| D15 | Chạy thăm dò Stress | Trước khi chốt tham số Stress và Endurance, chạy **một lần thăm dò ngắn** (kết quả lưu `results/probe/`, không nộp như deliverable). | Chưa biết điểm gãy của máy này. Seminar thấy bão hoà khoảng 78–86 req/s ở 300 thread không think time, nhưng trên máy và dữ liệu khác. | Đoán số | — |
| D16 | Endurance | **12 phút**, tải = **70% RPS ổn định tối đa** tìm được từ Stress. Think time **0.1–0.4 s** (1–3 s cần ~9,600 thread, không khả thi), khoảng 1,200 thread (xem §8). Thu RSS `node` mỗi giây. | Đề: 10–15 phút ở tải ổn định để tìm ngưỡng. 70% để quan sát drift mà không bị gãy ngay. | Tải bằng đúng ngưỡng | Drift quá nhỏ để nhìn thấy |
| D17 | Giám sát kết nối | Trong lúc chạy, đo `Connect > 0` trong `.jtl` và số kết nối `TIME_WAIT` (`netstat -an \| grep -c TIME_WAIT`). Giữ cấu hình mặc định của HTTP sampler. | `[Đã chạy]` 20–28% mẫu mở kết nối mới ở cấu hình mặc định, và đổi `reset_state_on_thread_group_iteration` không làm hết. Chưa rõ nguyên nhân nên đo thay vì đoán. | Tắt/bật thuộc tính theo cảm tính | `TIME_WAIT` tiến gần 16k |
| D18 | Báo cáo hạn chế | Báo cáo ghi rõ: JMeter và backend chạy **cùng một máy**, mô hình closed (coordinated omission), SUT reseed khi restart, dữ liệu tổng hợp. | Trung thực về giới hạn của phép đo (slide: "environment parity", "noise"). | — | — |
| D19 | Đã bỏ | Đọc `Refs/Performance-Stress-Automation-Regresstion Testing.pdf` (file lỗi, thử lại vẫn không đọc được). Smoke test coupon, `apply-coupon`, `my-orders`, admin API không nằm trong phương án A. | Không đủ giá trị so với rủi ro mất thời gian. | — | Thầy yêu cầu |

## 2. Workflow (7 request mỗi iteration)

| # | Nhóm | Request | Dữ liệu từ CSV | Trích xuất | Assertion nội dung |
|---|---|---|---|---|---|
| 1 | Auth-heavy | `POST /api/login` `{email, password}` | `users.csv` | JSON Extractor `$.token` → `${token}` | HTTP 200, `$.token` không rỗng |
| 2 | Read-heavy | `GET /api/products?search=${keyword1}` | `browse.csv` | — | HTTP 200, body là mảng JSON; mỗi phần tử có `id` |
| 3 | Read-heavy | `GET /api/products/${product_id1}` | `browse.csv` | — | HTTP 200, `$.id == ${product_id1}` (id lạ trả 200 + `{}`, nên bắt buộc kiểm `id`) |
| 4 | Read-heavy | `GET /api/products?search=${keyword2}` | `browse.csv` | — | như bước 2 |
| 5 | Read-heavy | `GET /api/products/${product_id2}` | `browse.csv` | — | như bước 3 |
| 6 | Transactional | `POST /api/cart` `{id, name, price, quantity}` + `Authorization` | `order.csv` | — | HTTP 200, `$.message` chứa "Added" |
| 7 | Transactional | `POST /api/checkout` `{total_amount, shipping_address}` + `Authorization` | `order.csv` | `$.orderId` → `${orderId}` | HTTP 200, `$.orderId` tồn tại |

- Header chung: `Content-Type: application/json`. Header `Authorization: Bearer ${token}` cho bước 6, 7.
- Lỗi ở bước 1: dùng "Start Next Thread Loop" để không sinh hàng loạt 401 do `${token}` rỗng.
- Một iteration = 7 request. Throughput theo request/giây = 7 × số iteration/giây.

## 3. Tham số từng plan (giá trị khởi đầu)

Công thức kiểm tra nhanh: `req/s ≈ N / (R + Z)` với `R` là response time trung bình, `Z` là think time trung bình (KB mục 2.1).

| Plan | Thread Group | Số thread | Ramp-up | Thời gian | Think time | Kỳ vọng theo công thức |
|---|---|---|---|---|---|---|
| **Load** | TG chính | 100 | 60 s | giữ 300 s (tổng 360 s) | 1–3 s | ≈ 100 / 2 ≈ **50 req/s** |
| | Lockout probe | 5 | 1 s | 1 lần | — | — |
| **Stress** | TG chính | **3,000** (tăng đều) | **600 s** | giữ 120 s ở đỉnh (tổng 720 s) | 0.1–0.4 s | probe: knee ≈ 2,000 thread (~6,800 req/s), bình nguyên ≈ 9,000 req/s. Đỉnh lý thuyết 3,000 / 0.25 ≈ 12,000 req/s vượt bình nguyên nên thấy được bão hoà |
| | Canary (đo hồi phục) | 20 | 1 s | bắt đầu ở 720 s, chạy 90 s | 1–3 s | ≈ 10 req/s; probe cho p95 = 2 ms ngay sau khi hạ tải |
| | Lockout probe | 5 | 1 s | 1 lần ở 300 s | — | — |
| **Spike** | TG nền | 50 | 10 s | 330 s | 1–3 s | ≈ 25 req/s |
| | TG spike | **2,500** (think **0.1–0.4 s**) | **10 s** | bắt đầu ở 60 s, giữ 120 s | 0.1–0.4 s | tải đề nghị ≈ 10,000 req/s, vượt bình nguyên 9,000 req/s; baseline 50 thread vẫn think 1–3 s |
| | Lockout probe | 5 | 1 s | 1 lần ở 30 s | — | — |
| **Endurance** | TG chính | **1,200** | 60 s | giữ 12 phút (tổng 780 s) | 0.1–0.4 s | ≈ 70% của ~6,800 req/s (≈ 4,800 req/s) |
| | Lockout probe | 5 | 1 s | 1 lần ở 60 s | — | — |

Điều chỉnh sau khi thăm dò (D15):
- Nếu Stress chưa gãy ở 600 thread thì tăng số thread hoặc giảm think time. Nếu gãy rất sớm (như seminar ở ~86 req/s) thì giảm số thread tối đa và kéo dài ramp để thấy điểm gãy rõ hơn.
- Spike: giữ nguyên "50 → 500 trong 10 s" để so được với slide/seminar. Chỉ tăng số thread nếu 10× nền chưa làm lộ gì.

Tiêu chí kết luận:
- **Load**: PASS nếu mọi label đạt D7 ở giai đoạn ổn định.
- **Stress**: điểm gãy = thời điểm đầu tiên p95 vượt 500 ms hoặc lỗi vượt 1%, ghi số thread, req/s, CPU, RSS lúc đó. Xem canary để biết hồi phục.
- **Spike**: so p95, lỗi, req/s ở ba giai đoạn **trước – trong – sau**. Hồi phục = p95 trở về trong 120% mức trước spike trong vòng 60 s sau khi hạ tải.
- **Endurance**: xu hướng p95, RPS, lỗi và RSS theo thời gian; kết luận "drift" chỉ khi có xu hướng tăng liên tục.

## 4. Dữ liệu CSV

Seed bằng API (chạy lại sau mỗi lần restart backend, script sẽ tạo ở bước tiếp theo).

| File | Cột | Số dòng | Nhóm endpoint | Ghi chú |
|---|---|---|---|---|
| `data/users.csv` | `email,password` | 2,000 | auth-heavy | `perf0001@eshop.test` … `perf2000@eshop.test`, mật khẩu cố định `Perf1234!`. Số dòng ≥ số thread lớn nhất (550–600) và đủ để mỗi iteration lấy dòng mới. CSV Data Set: Sharing mode *All threads*, Recycle on EOF = true, Stop thread on EOF = false. |
| `data/lockout.csv` | `email,password,wrong_password` | 20 | auth-heavy | `lock0001@eshop.test` … `lock0020@eshop.test`. Chỉ Lockout probe dùng. |
| `data/browse.csv` | `keyword1,product_id1,keyword2,product_id2` | 500 | read-heavy | Keyword ASCII viết thường (iphone, samsung, laptop, macbook, airpods, keychron, …) để khỏi phải URL-encode tiếng Việt. `product_id` nằm trong khoảng 1–505. |
| `data/order.csv` | `cart_product_id,cart_name,cart_price,quantity,total_amount,shipping_address` | 500 | transactional | `total_amount = cart_price × quantity`. Địa chỉ đa dạng. Backend không kiểm tra giá trị, nhưng dữ liệu hợp lý hơn khi báo cáo. |

Sản phẩm seed: 5 sản phẩm có sẵn + **500 sản phẩm** thêm bằng `POST /api/products`, chia vào 3 category (1 Điện thoại, 2 Laptop, 3 Phụ kiện), tên có nhiều từ khoá trùng nhau để search trả về vài chục kết quả.

## 5. Quy trình mỗi lần chạy (checklist vận hành)

1. `scripts/prepare-run.sh`: restart backend, seed user và sản phẩm, kiểm tra số lượng (sẽ tạo ở 2.2).
2. Chờ `node` rảnh (CPU < 1%), ghi RSS ban đầu và số bản ghi `users/products/orders`.
3. Bật script giám sát CPU/RSS của `node` và `java` (ghi CSV vào `results/<scenario>/run-<n>/`).
4. `caffeinate -i jmeter -n -t testplans/<plan>.jmx -l results/<scenario>/run-<n>/<name>.jtl -e -o results/<scenario>/run-<n>/report`.
5. Màn hình chia đôi: terminal JMeter + Activity Monitor (cột CPU, Memory, Threads). Chụp ở đỉnh tải.
6. Sau khi chạy: mở file listener trong JMeter GUI để chụp, tính số liệu giai đoạn ổn định từ `.jtl`, lưu `.jtl` nguyên bản.
7. Ghi nhật ký: giờ chạy, các bước reset, sự cố, số liệu `Connect > 0` và `TIME_WAIT`.

## 6. Việc kế tiếp (2.1 → 2.2)

1. Script seed dữ liệu và sinh 4 file CSV (mục 4), `scripts/prepare-run.sh`.
2. Bản nháp `.jmx` đầu tiên do AI sinh (lưu `docs/ai/drafts/`), rồi rà soát và sửa. Ghi lại AI sai gì.
3. Smoke test 1 thread cho cả 7 request, rồi mới tới thăm dò Stress (D15).
4. Chạy chính thức theo thứ tự Load → Spike → Stress → Endurance.

## 7. Điều chỉnh khi hiện thực hoá (2.1, 20/11/2026)

Các thay đổi nhỏ so với bảng quyết định, phát sinh khi dựng và chạy thử plan. Chi tiết lỗi: `docs/analysis/plan-review.md`.

| Mục | Điều chỉnh | Lý do |
|---|---|---|
| D4 / lỗi login | Bỏ qua 6 request sau bằng **If Controller** (`${JMeterThread.last_sample_ok}`) thay vì `Start Next Thread Loop` | Chỉ phản ứng với lỗi login, không làm iteration kết thúc sớm vì lỗi ở các bước sau. Thread Group để `continue`. Đã chạy thử âm |
| D8 | Summary Report và Aggregate Report **không ghi file riêng** (đọc lại từ `.jtl` chính bằng nút Browse trong GUI). Chỉ View Results Tree (Spike) ghi file lỗi riêng qua `-Jvrt_file=<path>` | Hai listener kia sẽ ghi trùng đúng dữ liệu của `-l`, tốn I/O ở tải cao mà không thêm thông tin |
| D12 | Lockout probe có `duration` mặc định 120 s (chỉ để thoả ràng buộc của JMeter), thread vẫn dừng sau 1 loop | Lỗi #2 trong plan-review |
| D14 | Plan sinh bằng `scripts/gen_jmx.py`; mọi số liệu chỉnh được qua `-J` (`threads`, `ramp`, `duration`, `think_min`, `think_range`, `canary_*`, `base_threads`, `spike_*`, `lockout_*`, `host`, `port`, `datadir`, `vrt_file`) | Smoke test và chạy thăm dò không phải sửa file. Đã lưu bản nháp đầu ở `docs/ai/drafts/` |
| Chạy | Khi thử nhanh, nhớ đặt `-Jlockout_delay` nhỏ: JMeter chờ mọi Thread Group xong, kể cả nhóm đang đợi delay (mặc định Load 30 s, Stress 300 s, Spike 30 s) | Lỗi #3 trong plan-review |

## 8. Điều chỉnh sau thăm dò Stress (20/11/2026, đã duyệt)

Căn cứ: `docs/analysis/probe-stress.md`. Backend nhanh hơn nhiều so với seminar (knee ≈ 2,000 thread, bình nguyên ≈ 9,000 req/s, 0 lỗi, p95 ≤ 122 ms), nên các số khởi đầu ở §3 quá nhẹ. Đã sửa `scripts/gen_jmx.py` và sinh lại plan:

| Plan | Trước | Sau |
|---|---|---|
| Stress | 600 thread | **3,000 thread**, ramp 600 s, think 0.1–0.4 s |
| Spike | burst 500 thread, think 1–3 s | burst **2,500 thread, think 0.1–0.4 s** (baseline 50 thread không đổi) |
| Endurance | chưa có plan, think 1–3 s | plan mới: **1,200 thread**, ramp 60 s, giữ 12 phút, think 0.1–0.4 s, Summary Report |
| Load | 100 thread | giữ nguyên; báo cáo nói rõ đây là tải dự kiến (≈ 50 req/s), không phải tải tối đa |

Lưu ý còn mở:
- "Điểm gãy" của Stress = knee của latency và bình nguyên throughput, không phải vi phạm SLO (p95 chưa bao giờ vượt 500 ms).
- Chưa biết cái gì giới hạn 9,000 req/s (event loop `node`, JMeter hay loopback).
- Lockout probe nhạy với vệ sinh chạy: tài khoản `lock0001…` vẫn bị khoá 180 s sau lần chạy trước, nên **phải restart backend giữa hai lần chạy** (D10). Khi smoke test hai plan liên tiếp mà không restart, probe báo 403 thay vì 401 (đã gặp).
- Plan mới đã chạy thử bản thu nhỏ, chưa chạy tải thật.

