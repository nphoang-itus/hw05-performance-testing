# Knowledge base — Performance Testing (HW05)

Tổng hợp từ slide của thầy, báo cáo seminar Group07, kiến thức chung của Claude và quan sát trực tiếp trên SUT. Dùng làm nền cho bước 2.1 (thiết kế test plan), Task 2 (phân tích log) và Task 3 (CI).

**Nhãn nguồn:** `[Slide]` slide của thầy · `[Seminar]` báo cáo nhóm Group07 · `[SUT]` đọc `server.js`/`database.js` hoặc chạy thật · `[Claude]` kiến thức chung của Claude, **chưa kiểm chứng trong bài này**, bạn nên đối chiếu trước khi đưa vào báo cáo.

## 0. Nguồn đã đọc và chưa đọc

| Nguồn | Trạng thái |
|---|---|
| `EN.Performance & Stress Testing AI-First (Redesigned).pdf` (51 slide) | Đọc đủ. Đây là slide chính, dùng k6 làm ví dụ. |
| `S11.2_Performance Testing.pdf` (bài giảng nền) | Đọc đủ. |
| `EN_CICD_TestHarness.pdf` + `EN.CI-CD_Harness_Demo.pdf` (seminar T07) | Đọc đủ, dùng cho Task 3. |
| `AI-Coding-Methodologies V2.0 EN.pdf` | Chỉ lướt các từ khoá (audit, harness, skills). Không đọc kỹ. |
| `Group07-PerformanceTesting/Performance_Testing_Report.docx` | Đọc gần hết (k6, JMeter, phần so sánh, bottleneck, AI). Phần Locust chỉ lướt. |
| `Group07-PerformanceTesting/PerformanceTesting.pptx` | **Chưa đọc** (file slide của báo cáo trên). |
| `Slides/Refs/Performance-Stress-Automation-Regresstion Testing.pdf` | **Không đọc được** (`pdftotext` báo lỗi XRef, file có thể hỏng hoặc chưa tải đủ từ Drive). |

---

## 1. Nền tảng lý thuyết

### 1.1 Performance testing là gì `[Slide]`
- Kiểm thử phi chức năng. Mục tiêu chính **không phải tìm bug** mà là loại bỏ bottleneck. Ba trục: **speed**, **scalability**, **stability**.
- Vấn đề thường gặp: load time dài, response time kém, scalability kém, bottleneck.
- Hai góc nhìn: **product** (code: thuật toán, caching) và **system** (triển khai: schema, index, pool, cache, network). Cần test cả hai.

### 1.2 Metrics `[Slide]`
| Metric | Ý nghĩa |
|---|---|
| Response time | Dùng **p50 / p95 / p99**, không dùng trung bình. |
| Throughput (RPS/TPS) | Số request/giao dịch mỗi giây. |
| **Goodput** | Throughput **đạt SLO**, là con số năng lực "thật thà". |
| Concurrency | Số user đồng thời trước khi suy giảm. |
| Error rate | % request lỗi/timeout. |
| Saturation | CPU, RAM, I/O, DB connection, thread pool, GC. |
| Latency / TTFB | Thời gian đến byte đầu tiên. |

Trung bình sai vì "100 request nhanh + 1 request rất chậm vẫn cho trung bình đẹp, nhưng có một user bực bội". Phải xem **xu hướng**: latency theo thời gian, response time theo concurrency, error rate khi tải tăng, và so với baseline.

### 1.3 SLI / SLO / SLA `[Slide]`
SLI là tín hiệu đo được (p95 = 400 ms). SLO là mục tiêu nội bộ (p95 < 300 ms). SLA là cam kết có chế tài. Error budget = 100% − SLO. Vượt SLO trong test thì fail build.

### 1.4 Mười loại test `[Slide]`
| Loại | Câu hỏi | Cấu hình điển hình |
|---|---|---|
| **Load** | Đạt target ở tải kỳ vọng không? | Ramp 2 phút, giữ 5 phút ở peak, xem p95 và error rate. |
| **Stress** | Vỡ ở đâu, vỡ thế nào, có hồi phục không? | Tăng liên tục vượt peak, không có điểm giữ an toàn. |
| **Spike** | Sống sót khi tải tăng đột ngột? | 50 → 3000 trong 10 giây, giữ ngắn, theo dõi **thời gian hồi phục**. |
| **Soak/Endurance** | Có rò rỉ/trôi chỉ số theo thời gian? | Tải vừa, giữ lâu. Assert: chỉ số phẳng, không "creep". |
| Breakpoint/Capacity | Tối đa chịu được bao nhiêu? | Arrival-rate tăng dần đến khi hỏng, ghi **max stable load**. |
| Scalability | Thêm tài nguyên có thêm throughput? | Cùng tải, nhân replica. |
| Volume | DB lớn thì query còn nhanh? | VU thấp, dữ liệu rất lớn. |
| Configuration | Núm nào làm đổi p95? | Cố định tải, đổi **một** thông số mỗi lần. |
| Isolation | Xác nhận một lỗi cụ thể. | Replay riêng một giao dịch chậm. |
| Benchmark | So với bản trước/đối thủ. | So với baseline. |

Slide nhấn mạnh: cùng một công cụ, chỉ đổi VU, ramp và thời gian giữ là ra loại test khác. Passing load test **không nói gì** về điểm biên.

### 1.5 Quy trình 7 bước `[Slide]` (S11.2)
Identify test environment → Determine performance criteria → Plan & design → Configure environment → Implement test design → Run tests → Analyze & retest.
Slide chính có vòng lặp tương đương: Model → Script → **Baseline** → Run → Analyze → Tune. Lần chạy sạch đầu tiên được lưu làm baseline để các lần sau so sánh.

### 1.6 Mô hình hoá thực tế `[Slide]`
- **Workload modeling**: hỗn hợp hành trình theo tỷ lệ thật, không chỉ một endpoint.
- **Think time / pacing**: user thật có nghỉ, request liên tiếp làm méo kết quả.
- **Dữ liệu thực tế và skew**: hot key, account lớn, cold cache, không phải uniform-random.
- **Open vs closed model**: arrival-rate cho áp lực thực hơn VU-based.

### 1.7 Bẫy làm perf test "nói dối" `[Slide]`
Chỉ báo trung bình · không warm-up/cold cache · load model phi thực tế (một endpoint, không think time, dữ liệu đồng nhất) · bỏ qua frontend · chạy một lần, không baseline, không trend. Quy tắc: *test phân phối, dưới mô hình thực tế, có baseline, trong CI*.

### 1.8 Vì sao khó `[Slide]`
Môi trường test khác prod · dữ liệu tổng hợp che skew/cache · chi phí và thời gian · nhiễu và flakiness (máy dùng chung, cold cache, jitter) · đọc kết quả cần kỹ năng · không stress được dịch vụ bên thứ ba.

### 1.9 Bottleneck → cách khắc phục `[Slide]`
| Bottleneck | Cách xử lý chuẩn |
|---|---|
| Thread-pool exhaustion | bulkhead, async I/O, giới hạn thread |
| Connection-pool exhaustion | chỉnh pool, timeout, circuit breaker |
| DB chậm khi tải | index, batch, cache, read replica |
| Thundering herd | request coalescing, jitter, warm cache |
| Retry storm | backoff + jitter, circuit breaker |
| Không có load shedding | queue leveling, admission control, 429 |
| Autoscale chậm | pre-warm, predictive scale |
| Một tài nguyên nóng | shard, replicate, partition, CDN |

Nguyên nhân hay gặp theo tầng (DB): thiếu index → full scan, lock contention, pool nhỏ, data tăng, thiếu cache, `SELECT *`. Code: O(n²), N+1, blocking I/O, GC, serialization lớn, lặp việc.

### 1.10 Observability `[Slide]`
Load + observability = root cause. Metrics (Prometheus/Grafana), traces (OpenTelemetry), profile (Pyroscope). Công cụ load chỉ cho biết "chậm", còn **resource monitor** cho biết "vì sao". Điều này khớp với yêu cầu đề: phải chụp resource monitor cùng lúc chạy.

---

## 2. JMeter cho bài này

### 2.1 Khái niệm `[Seminar]` + `[Claude]`
| Thành phần | Vai trò trong bài |
|---|---|
| Thread Group | Số thread (VU), ramp-up, loop/duration. Mỗi VU = một OS thread. |
| HTTP Request / HTTP Defaults | Sampler. Dùng HTTP Request Defaults để đặt host/port một lần. |
| HTTP Header Manager | `Content-Type: application/json` và `Authorization: Bearer ${token}`. Thiếu Authorization thì 401. |
| **CSV Data Set Config** | Data-driven: credentials, keyword, product id, payload. Chú ý Sharing mode, Recycle on EOF, Stop thread on EOF. |
| **JSON Extractor** | Lấy `token` từ login, gán `${token}`. Không hard-code token. |
| Assertions | Response Assertion, **JSON Assertion** (kiểm nội dung, tránh "HTTP 200 giả"), Duration Assertion. |
| Timers | Uniform Random Timer / Constant Timer cho think time. |
| Logic Controllers | Throughput Controller chia tỷ lệ, Loop, If, Transaction Controller (gộp bước thành một giao dịch). |
| Listeners | Ghi/hiển thị kết quả. |
| Thứ tự xử lý | Config → Pre-processor → Timer → Sampler → Post-processor → Assertion → Listener. |

### 2.2 Chạy đúng cách `[Seminar]` + `[Claude]`
- **Luôn chạy non-GUI** khi đo: `jmeter -n -t plan.jmx -l results.jtl -e -o report-dir`. GUI chỉ để thiết kế và debug.
- Thư mục `-o` phải **rỗng hoặc chưa tồn tại**, nếu không JMeter báo lỗi.
- **View Results Tree** lưu toàn bộ response vào heap, dùng khi debug, không bật khi chạy tải. Seminar ghi nhận AI hay tự chèn listener này, dễ gây `OutOfMemoryError`.
- Tăng heap nếu cần: `JVM_ARGS="-Xms1g -Xmx2g" jmeter ...`.
- Muốn `.jtl` đầy đủ (đề yêu cầu): kiểm tra `jmeter.save.saveservice.*` (mặc định đã có `timeStamp, elapsed, label, responseCode, success, bytes, Latency, Connect...`). Thêm `-Jjmeter.save.saveservice.output_format=csv` nếu cần.
- **Ba loại report khác nhau (đề yêu cầu)**: ví dụ plan Load dùng *Summary Report*, Stress dùng *Aggregate Report*, Spike dùng *View Results Tree* (hoặc Graph Results). Nhưng nên chạy tải thật ở chế độ CLI và chỉ **gắn** listener để đáp ứng yêu cầu, tránh bật listener nặng ở bước đo chính thức. HTML report (`-e -o`) là sản phẩm riêng, sinh sau khi chạy.

### 2.3 Thread Group cho Spike/Stress `[Seminar]` + `[Claude]`
- Standard Thread Group chỉ có một ramp-up và một mức tải. Spike (50 → 500 trong 30 giây rồi giữ) cần **Ultimate Thread Group** hoặc **Stepping Thread Group** (JMeter Plugins).
- `[SUT/máy]` JMeter 5.6.3 cài bằng brew **không có Plugins Manager**, thư mục `lib/ext` chỉ có các jar mặc định. Phải cài thêm plugin hoặc dùng cách thay thế (nhiều Thread Group với *Startup delay* khác nhau). Đây là việc cần quyết định ở bước 2.1.

### 2.4 Kỹ thuật tránh nhiễu từ máy phát tải
- **Cạn cổng tạm (ephemeral port exhaustion)**: seminar gặp lỗi 77.96% khi chạy JMeter và backend trên cùng một máy Windows. `[Seminar]` Nguyên nhân: nhiều kết nối mới ở trạng thái TIME_WAIT. Cách giảm `[Claude]`: bật **Use KeepAlive** trong HTTP Request để tái dùng kết nối.
- `[Máy bạn]` macOS ở đây có dải cổng tạm 49152–65535 (khoảng 16k cổng) và `net.inet.tcp.msl` = 15000 ms. Nghĩa là tình huống tương tự **có thể xảy ra** ở tải cao. Chưa kiểm chứng trên máy này.
- Chạy JMeter và backend trên cùng một máy làm cả hai tranh CPU. Đề bài chấp nhận chạy local, nhưng phải **ghi rõ trong báo cáo** như một hạn chế của phép đo.
- **Coordinated omission** `[Seminar]`: trong mô hình closed (mỗi thread chờ response), khi server chậm thì thread cũng chậm theo, nên p95/p99 đo được **thấp hơn thực tế**. Cần nêu khi diễn giải Stress/Spike.

### 2.5 Khung số liệu đầu ra `[Claude]`
`.jtl` (CSV) có các cột: `timeStamp, elapsed, label, responseCode, responseMessage, threadName, dataType, success, failureMessage, bytes, sentBytes, grpThreads, allThreads, URL, Latency, IdleTime, Connect`. Dùng cho Task 2:
- `elapsed` là ms, gồm cả thời gian chờ. `Latency` ≈ TTFB. `Connect` là thời gian bắt tay TCP.
- `success=false` bao gồm cả assertion fail, không chỉ HTTP lỗi.
- `timeStamp` là epoch ms. Throughput tính bằng số mẫu / (thời gian kết thúc − bắt đầu).
- Dùng pandas để tự tính percentile từ `.jtl` thô, rồi đối chiếu với HTML report (APDEX, Aggregate).

---

## 3. Những gì seminar Group07 đã làm trên EShop `[Seminar]`

### 3.1 Thiết kế
- Công cụ: k6 (chính), JMeter, Locust. Chạy trên cùng một máy với backend.
- Bốn kịch bản: **Smoke** (1–2 VU, 1 phút) → **Baseline Load** (50 VU, 5 phút, ramp 30 giây) → **Spike** (50 VU 1 phút → 500 VU trong 30 giây → giữ 2 phút → hạ 1 phút 30 giây) → **Endurance** (50 VU, 30 phút, 90% search / 10% detail).
- Workload: **70% search, 25% detail, 5% mua hàng**. Think time 1–3 giây. Họ tự nêu đây là tỷ lệ nhóm đặt ra, không phải số liệu thật.
- Workflow 7 API: login → search → detail → cart → apply-coupon → checkout → my-orders.
- Dữ liệu: script seed 601 user vào DB rồi xuất `users.csv`. Dùng `SharedArray` trong k6. Lý do: coupon `max_uses_per_user = 1`, dùng chung một tài khoản thì VU thứ hai trở đi lỗi 400.
- SLO nhóm đặt: p95 < 500 ms, error < 1%, throughput 20–40 req/s ở 50 VU, CPU < 80%, RAM Node < 300 MB.

### 3.2 Kết quả họ ghi nhận
| Kịch bản | k6 | JMeter |
|---|---|---|
| Baseline (50 VU) | 7,457 request, 24.75 req/s, p95 2.64 ms, lỗi 0.00%, RAM ~87 MB | 46,038 request, 153.84 req/s, p95 "4 ms", lỗi **12.85%** |
| Spike (500 VU) | 59,954 request, 199.38 req/s, p95 4.31 ms, lỗi 0.00%, checkout p99 20.9 ms | 162,012 request, 678.33 req/s, p95 215 ms, lỗi **77.96%** |
| Endurance 30 phút | RAM 87–98 MB, phẳng, lỗi 0.00% | không có |

### 3.3 Chỗ nên cảnh giác khi dùng kết quả của seminar `[SUT]` + `[Claude]`
Đây là các điểm tôi thấy khi đối chiếu báo cáo với `server.js`. Chúng cũng là **mẫu lỗi "AI/người hiểu sai"** để bạn dùng cho Task 2.
1. **"Bcrypt" ở login**: báo cáo giải thích độ trễ login do bcrypt. `[SUT]` code thực tế so sánh **mật khẩu plaintext** (`user.password === password`) và chỉ ký JWT, không có bcrypt. Lý giải này sai với source.
2. **"Dữ liệu đệm trong RAM / bộ nhớ đệm"** cho API đọc: `[SUT]` không có tầng cache nào, mỗi request chạy một câu SQL.
3. **Số liệu JMeter tự mâu thuẫn**: bảng ghi p50 = 5 ms, p90 = 7 ms, **p95 = 4 ms**. p95 không thể nhỏ hơn p90. Số này không đáng tin để trích dẫn.
4. **Hai công cụ cho kết quả lệch rất lớn** (lỗi 0% so với 12.85–77.96%, p95 2.64 ms so với 215 ms) nhưng báo cáo kết luận "PASS 5/5" dựa trên k6 và gán lỗi JMeter cho cạn cổng mạng mà chưa chứng minh bằng đo đạc.
5. **`SQLITE_BUSY`** được nêu như nguyên nhân gốc, nhưng chạy k6 thì "không lỗi nào xảy ra". Chưa thấy log SQLITE_BUSY đi kèm.
6. **Login lockout bị bỏ qua**: workflow của họ chỉ đăng nhập đúng. Hành vi khoá sau 2 lần sai không được test, trong khi đề HW05 yêu cầu **xét lockout** cho nhóm auth-heavy.
7. Tự họ ghi nhận CSV có **500/601 dòng không khớp ID** với JWT và k6 chỉ cấp được 400 email khác nhau cho 500 VU. Bài học: **kiểm tra việc cấp dữ liệu cho VU** trước khi tin kết quả.
8. Thời gian phản hồi 1–5 ms và CPU 0.27% cho thấy tải quá nhẹ so với năng lực máy. Với 500 VU và think time 1–3 giây thì throughput ~200 req/s. Chưa thực sự tìm ra điểm vỡ.

### 3.4 Bottleneck họ nêu cho EShop `[Seminar]`
- Ghi `POST /api/checkout` chậm nhất (p50 ≈ 11.5 ms so với ~1.3 ms của đọc), đuôi p99 tăng khi spike. Giải thích bằng single-writer của SQLite. `[Claude]` hợp lý, nhưng **cần xác nhận bằng số liệu của riêng bạn**.
- Đề xuất họ đưa ra: PostgreSQL/MySQL có pool, Redis cache, message queue cho checkout (HTTP 202), tách máy phát tải, đưa k6 vào CI.

### 3.5 Quy trình dùng AI của họ (đáng tham khảo cho Audit Report) `[Seminar]`
Năm bước: cung cấp ngữ cảnh → nhận bản nháp (giữ lại bản đầu để đối chiếu lỗi) → rà soát tĩnh → chạy Smoke trước rồi mới tăng tải → hiệu chỉnh và ghi nhận. Bản nháp AI của họ sai 4 điểm (đặt tên field camelCase thay vì snake_case, thiếu `total_amount`, bỏ qua `/api/cart`, dùng chung một tài khoản). Với JMeter, AI hay: sai XML, quên Header Manager, chèn View Results Tree, hard-code token thay vì JSON Extractor.

---

## 4. Ràng buộc từ chính SUT `[SUT]`

Quan sát từ `server.js` và `docs/analysis/smoke-test.txt`:

| Điểm | Hệ quả khi thiết kế test |
|---|---|
| Seed chỉ có 2 user, 5 sản phẩm | Cần tạo thêm user qua `POST /api/register` (không validate), và sản phẩm qua `POST /api/products` hoặc import. |
| Login sai: `login_attempts + 2`, khoá **từ lần sai thứ 2**, 180 giây | Mỗi VU dùng một tài khoản riêng. Nếu muốn test lockout thì dùng tài khoản dành riêng. Restart backend để reset. |
| Tài khoản bị khoá trả 403 kể cả khi đúng mật khẩu | Một login sai trong luồng sẽ làm hỏng cả chuỗi sau đó của VU. |
| Một kết nối SQLite dùng chung (`new sqlite3.Database` một lần), không `PRAGMA`, không index | Mọi truy vấn đi qua một connection. Đây là giả thuyết bottleneck chính cho các lệnh ghi. |
| `GET /api/products?search=` nối chuỗi vào SQL (`LIKE '%…%'`) | Quét toàn bảng. Tránh ký tự `'` trong CSV keyword vì sinh lỗi 500 HTML. |
| `GET /api/products/:id` id lạ trả **200 + `{}`**; id chẵn trả `price` kiểu string | Assertion phải kiểm `id`/`name`, chấp nhận price là chuỗi số. |
| Cart nằm trong RAM (`userCarts`), không dedupe, không xoá khi checkout | Memory tăng theo số lần add-to-cart (quan sát được trong soak test). |
| `POST /api/checkout` nhận `total_amount` + `shipping_address`, **không dùng cart** | Payload từ CSV là đủ. Mỗi lần gọi tạo một dòng `orders`, bảng tăng liên tục. |
| `GET /api/orders/my-orders` `SELECT … WHERE user_id=? ORDER BY id DESC`, không index | Chậm dần khi số order của user tăng. |
| JWT không hết hạn, secret hard-code | Lấy token một lần ở login rồi dùng lại cả iteration. |
| DB reseed mỗi lần khởi động backend | Restart = reset sạch. Phải ghi lại bước reset giữa các lần chạy. |
| Backend đã đo ở mức ~1–2 ms/request trong smoke test với 1 người dùng | Muốn thấy điểm vỡ phải tăng tải đáng kể hoặc nhiều dữ liệu. |

---

## 5. Gợi ý ban đầu cho thông số `[Claude]` (để thảo luận ở bước 2.1, chưa chốt)

Giữ cùng workflow **login → search → detail → cart → checkout** cho cả ba plan, mỗi VU một tài khoản riêng từ CSV.

| Plan | Mục tiêu | Gợi ý bắt đầu | Quan sát chính |
|---|---|---|---|
| Load | Đạt SLO ở tải kỳ vọng | Khoảng 50 thread, ramp ~30 giây, giữ ~5 phút, think time 1–3 giây | p50/p95/p99, error, RPS, CPU/RAM của `node` |
| Stress | Tìm điểm vỡ | Tăng theo bậc (ví dụ 100 → 300 → 600 → …) tới khi error/latency tăng vọt | Điểm "knee", dạng lỗi, hồi phục khi giảm tải |
| Spike | Tải tăng đột ngột | Nền 50 → vọt lên mức cao trong ~10–30 giây, giữ ngắn, rồi về nền | Thời gian hồi phục, lỗi ngay lúc vọt |
| Endurance | Ngưỡng của máy | Tải ổn định 10–15 phút ở mức gần ngưỡng đã tìm | RPS ổn định tối đa, memory ceiling, drift |

Lưu ý khi chọn số:
- Thông số của seminar (50 VU, 500 VU) là **điểm tham chiếu**, nhưng nó không làm EShop vỡ. Plan Stress cần **vượt** mức đó, và nên đo trên máy phát tải ở mức hợp lý (xem 2.4).
- Think time ngắn đi sẽ tăng RPS mà không cần thêm thread. Cân nhắc dùng một think time nhỏ ở Stress để gây áp lực thật.
- **Mỗi VU một tài khoản**: số tài khoản trong CSV phải ≥ số thread tối đa. Kiểm chứng việc cấp dữ liệu bằng một lần chạy nhỏ trước (bài học từ seminar 3.3.7).
- Xử lý lockout: phần lớn VU đăng nhập đúng. Nếu muốn có kịch bản lockout, dùng một nhóm tài khoản riêng với tỷ lệ nhỏ, và restart backend trước lần chạy tiếp theo.
- Giai đoạn warm-up (JIT, cache) có thể làm méo số liệu baseline. Nêu rõ trong báo cáo có tính hay loại giai đoạn này.
- Assertion: kiểm `token` tồn tại, danh sách sản phẩm không rỗng, `id` khớp, `orderId` có trong response checkout.

---

## 6. Task 2: phân tích log bằng AI `[Claude]` + `[Seminar]`

### 6.1 Cách làm có kiểm soát
1. Tự tính các số "đúng" từ `.jtl` thô trước (pandas): count, error %, mean/median/p90/p95/p99 theo `label`, throughput, thời gian đỉnh.
2. Đưa `.jtl` (hoặc bản tóm tắt) cho AI, yêu cầu phân tích và đề xuất ngưỡng.
3. So từng khẳng định của AI với số thật. Mỗi chỗ sai ghi: *AI nói gì → giá trị đúng trong `.jtl` → vì sao sai*.

### 6.2 Các kiểu hiểu sai AI hay mắc `[Claude]` (kiểm chứng bằng log thật rồi mới đưa vào báo cáo)
- Dùng **trung bình** thay percentile, hoặc nhầm p95 với max.
- Nhầm **throughput** (request/giây của cả bài) với số request ở thời điểm đỉnh.
- Tính error % chỉ từ HTTP code, bỏ sót assertion fail (`success=false` với HTTP 200).
- Trộn **các label** (search, detail, checkout) rồi nêu một con số chung, che mất endpoint chậm.
- Không phân biệt giai đoạn **ramp-up / warm-up / giữ tải / ramp-down**, kéo thấp hoặc đẩy cao thống kê.
- Nhầm **elapsed** với **Latency (TTFB)**; bỏ qua `Connect`.
- Kết luận "không có rò rỉ bộ nhớ" từ một run ngắn; kết luận "không có lỗi" từ một run mà lỗi là 403 lockout.
- Gán nguyên nhân (SQLite lock, GC…) không có bằng chứng trong log.
- Đề xuất thứ SUT không có (ví dụ giải thích bằng bcrypt trong khi code dùng plaintext).

### 6.3 Đánh giá đề xuất tối ưu: feasible hay hallucinated `[SUT]` + `[Claude]`
Đây là **phân tích sơ bộ**, phải đối chiếu lại sau khi có số liệu. Lưu ý quy tắc không sửa code SUT: chỉ đánh giá về mặt lý thuyết hoặc thử trên một bản sao riêng nếu bạn muốn chứng minh.

| Đề xuất | Đánh giá sơ bộ | Lý do |
|---|---|---|
| Index `orders(user_id)` | Khả thi | `my-orders` lọc theo `user_id` mà không có index. Có ý nghĩa khi bảng lớn. |
| Index cho `products.name` | Thường **không giúp** | `LIKE '%kw%'` có wildcard đầu, B-tree index không dùng được. |
| Bật SQLite **WAL** (`PRAGMA journal_mode=WAL`) | Khả thi | Cho phép đọc song song với ghi. Mặc định rollback-journal. |
| `busy_timeout` | Khả thi | Giảm lỗi `SQLITE_BUSY` dưới tải ghi. |
| **Connection pool** | Nghi ngờ / ít tác dụng | SQLite nhúng, backend dùng một connection `sqlite3`. Pool kiểu PgBouncer/HikariCP không áp dụng trực tiếp. |
| Chuyển PostgreSQL/MySQL | Khả thi nhưng ngoài phạm vi | Thay đổi kiến trúc lớn, không thuộc "tối ưu nhỏ". |
| Cache (Redis, in-memory) cho `GET /api/products` | Khả thi | Đọc là phần lớn lưu lượng. Cần xử lý cache invalidation khi thêm/xoá sản phẩm. |
| Phân trang `GET /api/products` | Khả thi | Hiện trả toàn bảng, payload tăng theo số sản phẩm. |
| Message queue cho checkout (HTTP 202) | Khả thi nhưng nặng | Đổi hợp đồng API (không còn trả `orderId` ngay). |
| Tách máy phát tải khỏi backend | Khả thi (về đo đạc) | Giảm tranh CPU, không phải tối ưu SUT. |
| Tăng số thread Node / cluster | Cần cẩn thận | Node đơn luồng, nhưng `userCarts` nằm trong RAM của từng process nên cluster làm giỏ hàng không nhất quán. |

---

## 7. Task 3: Continuous Performance Testing `[Slide]` + `[Claude]`

### 7.1 Ý tưởng từ slide
- **Shift-left**: bắt hồi quy ngay mỗi commit, không đợi production. *"Một hồi quy hiệu năng phải làm hỏng build ngay ngày nó được đẩy lên."*
- **Phân tầng theo thời điểm**: PR → smoke load nhẹ (ví dụ 20 VU, 1 phút) + ngưỡng; Nightly → full load + soak; Pre-release → stress + breakpoint; Production → RUM + synthetic.
- **Thresholds làm cổng**: vượt ngưỡng p95 hoặc error rate thì exit code ≠ 0, chặn PR (k6: `thresholds`). JMeter không có sẵn cơ chế tương đương, cần tự đọc `.jtl`/`statistics.json` rồi so với baseline và trả exit code.
- **Performance as code**: script, ngưỡng, SLO nằm trong repo và có version cùng ứng dụng.
- **Trend qua các build**: bắt hiện tượng suy giảm chậm, không chỉ vỡ cứng.

### 7.2 Từ seminar CI/CD (T07)
- Pipeline: trigger → build → test → report → gate. Sắp xếp **rẻ trước, đắt sau**, fail sớm.
- GitHub Actions: event (`push`, `pull_request`, `schedule`, `workflow_dispatch`) → workflow (`.github/workflows/*.yml`) → job → step; có **artifacts** để lưu `.jtl` và HTML report; có **branch protection** với status check bắt buộc.
- **Flaky** (timing / ordering / environment). Perf test dễ flaky hơn test chức năng vì nhiễu máy chủ dùng chung → cần chạy lặp, so với baseline có dung sai, không dựa vào một lần chạy.
- **Test impact analysis**: chỉ chạy perf test khi commit động vào code có thể ảnh hưởng hiệu năng (ví dụ `backend/server.js`, `database.js`, schema), bỏ qua thay đổi docs/frontend. Đây chính là phần "quyết định có chạy hay không" của đề.
- AI trong CI: chỉ là giả thuyết, không phải kết luận. Cảnh báo "quarantine" che bug thật; "sleep lớn hơn" che timing.

### 7.3 Các thành phần của mô hình đề xuất `[Claude]` (để thiết kế ở Task 3)
1. **Trigger**: push/PR lên `main` + lịch nightly + chạy tay.
2. **Path filter / impact analysis**: quyết định chạy hay bỏ qua.
3. **Smoke perf (PR)**: tải nhỏ, thời gian ngắn, so với baseline đã lưu.
4. **Phát hiện hồi quy p95**: so p95 hiện tại với baseline (ví dụ trung vị của N lần chạy gần nhất) với dung sai (ví dụ +X%), chạy lại một lần để xác nhận trước khi báo đỏ.
5. **Nightly full**: Load + Stress/Spike (+ soak tuần).
6. **Artifacts và trend**: lưu `.jtl`, HTML report, số p95 theo commit.
7. **Cổng**: cảnh báo hay chặn merge tuỳ mức vi phạm.
- **Trade-off** cần thảo luận: chi phí runner và thời gian (không chạy full mỗi PR) · **false alarm** do nhiễu (dung sai, chạy lặp, runner đồng nhất) · false negative nếu smoke quá nhẹ · môi trường CI khác máy thật · bảo trì baseline sau mỗi thay đổi có chủ đích.

---

## 8. Agent Skill và Audit AI

### 8.1 Từ kinh nghiệm HW04 (`../HW04-Automation-Testing`) `[Claude]`
- `CLAUDE.md` + `scripts/ailog.py` + `docs/ai-audit-report.md` đã làm việc tốt. HW05 đã dùng lại cấu trúc này.
- Skill HW04 gồm `SKILL.md`, `reference.md`, `templates/`, `scripts/new_feature.py`, `scripts/validate_feature.py`. Với HW05 có thể làm tương tự: sinh test plan + CSV từ danh sách endpoint, validate (đúng tên file `{StudentID}_{Type}_{Date}`, có CSV, có assertion, có 3 loại listener khác nhau…), và script phân tích `.jtl` (pandas) xuất bảng p50/p95/p99 theo label.

### 8.2 Nguyên tắc cộng tác AI `[Slide: AI-Coding-Methodologies]` (chỉ lướt)
- Dùng nhiều bước tinh chỉnh thay vì một prompt; mỗi bước có artifact vào git → **audit trail**.
- `CLAUDE.md` và skill là *yêu cầu*, chỉ **hook** mới là *đảm bảo* (nếu muốn ép quy tắc thì dùng hook).
- Mọi đề xuất AI là **giả thuyết**, cần kiểm chứng bằng chạy thật.

---

## 9. Danh sách việc cần quyết định / kiểm chứng trước khi vào 2.1

1. **Plugin cho Spike/Stress**: cài JMeter Plugins Manager (Ultimate/Stepping Thread Group) hay dùng nhiều Thread Group? (Mục 2.3)
2. **Số tài khoản CSV** ≥ số thread cao nhất, tạo bằng `POST /api/register` (script seed). Đồng thời nhồi thêm sản phẩm để dữ liệu thực tế hơn.
3. **Bật Use KeepAlive** và kiểm tra có cạn cổng tạm trên macOS ở tải cao hay không (Mục 2.4).
4. **Đo thời gian khoá thực tế** của lockout (hiện chỉ đọc từ source là 180 giây).
5. **Ba loại listener** cho ba plan (Mục 2.2).
6. Xác nhận lại với team: không trùng workflow (đã gửi phương án A).
7. Đọc nốt `PerformanceTesting.pptx` và tìm lại file Refs bị lỗi nếu cần.

---

## Phụ lục: thuật ngữ nhanh `[Slide]`
p50/p95/p99 · TTFB · E2EL · **Throughput/RPS/TPS** · **Goodput** · SLI/SLO/SLA · error budget · availability "nines" · MTTR/MTBF · APM · RUM · synthetic monitoring · OpenTelemetry · HAR · flame graph · LCP/INP/CLS · CDN · **VU** · **arrival rate** · **think time** · **N+1**.
