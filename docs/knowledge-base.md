# Knowledge base — Performance Testing (HW05)

Tổng hợp từ slide của thầy, báo cáo seminar Group07, kiến thức chung của Claude và kiểm chứng trực tiếp trên máy này. Dùng làm nền cho bước 2.1 (thiết kế test plan), Task 2 (phân tích log) và Task 3 (CI).

**Nhãn nguồn**
- `[Slide]`: slide của thầy.
- `[Seminar]`: báo cáo nhóm Group07.
- `[SUT]`: đọc `server.js` / `database.js`.
- `[Đã chạy]`: Claude đã chạy lệnh thật trên máy này (20/11/2026) và thấy kết quả.
- `[Claude]`: kiến thức chung của Claude, **chưa kiểm chứng trong bài này**. Hãy đối chiếu trước khi đưa vào báo cáo.

## 0. Nguồn đã đọc và chưa đọc

| Nguồn | Trạng thái |
|---|---|
| `EN.Performance & Stress Testing AI-First (Redesigned).pdf` (51 slide) | Đọc đủ. Slide chính, ví dụ bằng k6. |
| `S11.2_Performance Testing.pdf` | Đọc đủ. Bài giảng nền. |
| `EN_CICD_TestHarness.pdf`, `EN.CI-CD_Harness_Demo.pdf` (seminar T07) | Đọc đủ, dùng cho Task 3. |
| `AI-Coding-Methodologies V2.0 EN.pdf` | Chỉ lướt từ khoá (audit, harness, skills). |
| `Group07-PerformanceTesting/Performance_Testing_Report.docx` | Đọc phần k6, JMeter, so sánh, bottleneck, AI. Phần Locust chỉ lướt. |
| `Group07-PerformanceTesting/PerformanceTesting.pptx` | Đọc (qua `pandoc`, bỏ qua hình ảnh). Có số liệu Stress của JMeter mà báo cáo `.docx` không có, và số liệu k6 **khác** `.docx` (mục 5.2). |
| `Slides/Refs/Performance-Stress-Automation-Regresstion Testing.pdf` | **Không đọc được** (`pdftotext` báo lỗi XRef, thử lại lần hai vẫn lỗi). Đã quyết định bỏ qua (`docs/test-design.md` D19). |

---

## 1. Nền tảng lý thuyết

### 1.1 Performance testing là gì `[Slide]`
- Kiểm thử phi chức năng. Mục tiêu chính **không phải tìm bug** mà là loại bỏ bottleneck. Ba trục: **speed**, **scalability**, **stability**.
- Vấn đề thường gặp: load time dài, response time kém, scalability kém, bottleneck.
- Hai góc nhìn: **product** (code: thuật toán, caching) và **system** (triển khai: schema, index, pool, cache, network). Cần test cả hai.
- Ví dụ test case của bài giảng nền: response time ≤ 4 s khi 1000 user truy cập đồng thời; số user tối đa trước khi crash; thời gian thực thi DB khi 500 bản ghi đọc/ghi đồng thời; CPU và memory dưới tải đỉnh.

### 1.2 Metrics `[Slide]`
| Metric | Ý nghĩa |
|---|---|
| Response time | Dùng **p50 / p95 / p99**, không dùng trung bình. |
| Throughput (RPS/TPS) | Số request/giao dịch mỗi giây. |
| **Goodput** | Throughput **đạt SLO**, con số năng lực "thật thà". |
| Concurrency | Số user đồng thời trước khi suy giảm. |
| Error rate | % request lỗi/timeout. Bài giảng nền thêm "transactions passed/failed". |
| Saturation | CPU, RAM, I/O, DB connection, thread pool, GC. |
| Latency / TTFB | Thời gian đến byte đầu tiên (bài giảng nền còn gọi là "wait time"). |
| Bandwidth | Lượng dữ liệu truyền mỗi giây. |

Trung bình sai vì 100 request nhanh cộng 1 request rất chậm vẫn cho trung bình đẹp, nhưng có một user bực bội. Phải xem **xu hướng**: latency theo thời gian, response time theo concurrency, error rate khi tải tăng, và so với baseline.

### 1.3 SLI / SLO / SLA `[Slide]`
SLI là tín hiệu đo được (p95 = 400 ms). SLO là mục tiêu nội bộ (p95 < 300 ms). SLA là cam kết có chế tài. Error budget = 100% − SLO. Vượt SLO trong test thì fail build.

### 1.4 Mười loại test `[Slide]`
| Loại | Câu hỏi | Cấu hình điển hình |
|---|---|---|
| **Load** | Đạt target ở tải kỳ vọng không? | Ramp 2 phút, giữ 5 phút ở peak, xem p95 và error rate. |
| **Stress** | Vỡ ở đâu, vỡ thế nào, có hồi phục không? | Tăng liên tục vượt peak, không có điểm giữ an toàn. Kỳ vọng hỏng "êm" (429/503), không crash. |
| **Spike** | Sống sót khi tải tăng đột ngột? | 50 → 3000 trong 10 giây, giữ ngắn, theo dõi **thời gian hồi phục**. |
| **Soak/Endurance** | Có rò rỉ/trôi chỉ số theo thời gian? | Tải vừa, giữ **2–8 giờ**. Assert: chỉ số phẳng, không "creep". |
| Breakpoint/Capacity | Tối đa chịu được bao nhiêu? | Arrival-rate tăng dần đến khi hỏng, ghi **max stable load**. |
| Scalability | Thêm tài nguyên có thêm throughput? | Cùng tải, nhân replica. |
| Volume | DB lớn thì query còn nhanh? | VU thấp, dữ liệu rất lớn. |
| Configuration | Núm nào làm đổi p95? | Cố định tải, đổi **một** thông số mỗi lần. |
| Isolation | Xác nhận một lỗi cụ thể. | Replay riêng một giao dịch chậm. |
| Benchmark | So với bản trước/đối thủ. | So với baseline. |

- Cùng một công cụ, chỉ đổi VU, ramp và thời gian giữ là ra loại test khác. Một load test đạt **không nói gì** về điểm biên.
- Lưu ý với HW05: slide nói soak kéo dài hàng giờ, còn đề HW05 chỉ yêu cầu soak ngắn **10–15 phút** để tìm ngưỡng của máy. Hai việc này không giống nhau nên báo cáo cần ghi rõ.

### 1.5 Quy trình `[Slide]`
- Bài giảng nền (7 bước): Identify test environment → Determine performance criteria → Plan & design → Configure environment → Implement test design → Run tests → Analyze & retest.
- Slide chính (vòng lặp): Model → Script → **Baseline** → Run → Analyze → Tune. Lần chạy sạch đầu tiên được lưu làm baseline, các lần sau so sánh với nó.

### 1.6 Mô hình hoá thực tế `[Slide]`
- **Workload modeling**: hỗn hợp hành trình theo tỷ lệ thật, không chỉ một endpoint.
- **Think time / pacing**: user thật có nghỉ, request liên tiếp làm méo kết quả.
- **Dữ liệu thực tế và skew**: hot key, account lớn, cold cache, không phải uniform-random.
- **Open vs closed model**: arrival-rate cho áp lực thực hơn VU-based (xem mục 2).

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

Nguyên nhân hay gặp: DB (thiếu index → full scan, lock contention, pool nhỏ, data tăng, thiếu cache, `SELECT *`) và code (O(n²), N+1, blocking I/O, GC, serialization lớn, lặp việc).

### 1.10 Observability `[Slide]`
Load + observability = root cause. Metrics (Prometheus/Grafana), traces (OpenTelemetry), profile (Pyroscope). Công cụ load chỉ cho biết "chậm", còn **resource monitor** cho biết "vì sao". Khớp với yêu cầu đề: phải chụp resource monitor trong lúc chạy.

---

## 2. Tính toán tải (sizing): Little's Law, open và closed model `[Claude]`

Phần này không có trong slide, nhưng quyết định việc chọn số thread ở bước 2.1.

### 2.1 Little's Law cho mô hình closed (thread chờ response rồi mới gửi tiếp)
```
Throughput (req/s) ≈ N / (R + Z)
   N = số thread/VU đồng thời
   R = response time trung bình của một request (giây)
   Z = think time trung bình sau mỗi request (giây)
```
Kiểm tra với số liệu seminar (`[Seminar]`):
- Baseline: N = 50, Z ≈ 2 s (uniform 1–3 s), R ≈ 0.002 s → dự đoán ≈ **25 req/s**. Họ đo được 24.75 req/s. Khớp.
- Spike: N = 500 → dự đoán ≈ 250 req/s. Họ đo 199 req/s trung bình cả bài (gồm cả giai đoạn ramp nên thấp hơn đỉnh). Khớp về bậc độ lớn.
- Stress JMeter (`.pptx`, không think time): N = 300, throughput bão hoà ≈ 86 req/s → response time trung bình ≈ 300 / 86 ≈ **3.5 s**. Họ ghi p95 = 3,662 ms. Nhất quán. Khi Z ≈ 0, throughput chỉ còn phụ thuộc R, nên **thêm thread không tăng RPS mà chỉ làm latency tăng**, đó là dấu hiệu bão hoà.

### 2.2 Hệ quả khi thiết kế Stress/Spike
- Server trả lời trong vài ms nên với think time 1–3 s, muốn đạt hàng nghìn req/s phải có hàng nghìn thread. Ví dụ muốn 1,000 req/s với R ≈ 2 ms, Z = 0.2 s thì cần N ≈ 1000 × 0.202 ≈ **200 thread**. Với Z = 2 s thì cần ≈ **2,000 thread**.
- Giảm think time (ví dụ 100–300 ms) hoặc dùng mô hình arrival-rate là cách đạt áp lực cao mà không cần hàng nghìn thread.
- Nếu Z → 0 thì vài thread đã đủ làm bão hoà **máy phát tải** (JMeter), lúc này điểm nghẽn là JMeter chứ không phải SUT. Phải đọc CPU của cả `java` (JMeter) và `node` (backend).
- Một "iteration" của workflow có 5 request, nên req/s = 5 × iteration/s (kể cả Z). Tính cho đúng đơn vị.

### 2.3 Open model (arrival-rate) và coordinated omission
- Closed: mỗi thread chờ response, khi server chậm thì thread cũng gửi chậm theo, nên tải thực tế **giảm đúng lúc server yếu** và p95/p99 đo được thấp hơn thực tế (*coordinated omission*, `[Seminar]` có nêu).
- Open: request đến theo tốc độ cố định bất kể server nhanh hay chậm, áp lực thực hơn. Phù hợp Stress, Spike, Breakpoint (slide: `ramping-arrival-rate`).
- JMeter 5.6.3 trên máy này **có sẵn Open Model Thread Group** (xem mục 3.3).

---

## 3. JMeter cho bài này

### 3.1 Khái niệm `[Seminar]` + `[Claude]`
| Thành phần | Vai trò trong bài |
|---|---|
| Thread Group | Số thread (VU), ramp-up, loop/duration. Mỗi VU = một OS thread. |
| HTTP Request Defaults | Đặt host/port/protocol một lần. |
| HTTP Header Manager | `Content-Type: application/json` và `Authorization: Bearer ${token}`. Thiếu Authorization thì 401. |
| **CSV Data Set Config** | Data-driven. Xem 3.2 về cách nó cấp dòng. |
| **JSON Extractor** | Lấy `token` từ login, gán `${token}`. Không hard-code token. |
| Assertions | Response Assertion, **JSON Assertion** (kiểm nội dung, tránh "HTTP 200 giả"), Duration Assertion. |
| Timers | Uniform Random Timer / Constant Timer cho think time. |
| Logic Controllers | Throughput Controller (chia tỷ lệ), Once Only Controller, If Controller, Transaction Controller. |
| JSR223 (Groovy) | Dùng khi cần script. Nên dùng thay BeanShell, bật cache compiled script. |
| Listeners | Ghi/hiển thị kết quả. |
| Thứ tự xử lý | Config → Pre-processor → Timer → Sampler → Post-processor → Assertion → Listener. |

### 3.2 Các lỗi thiết kế hay gặp (rất liên quan workflow login → … → checkout) `[Claude]`
1. **CSV Data Set Config cấp dòng theo từng iteration, không theo thread.** Mỗi lần một thread lặp lại, nó nhận dòng CSV *tiếp theo*. Nếu bạn chỉ login ở iteration đầu (Once Only Controller) rồi dùng lại token, nhưng các bước sau lấy `${email}`/`${user_id}` từ dòng CSV mới, dữ liệu sẽ **lệch với JWT**. Đây đúng là lỗi seminar tự ghi nhận (CSV id ≠ id trong JWT ở vòng lặp thứ hai). Cách tránh: login lại ở **mỗi iteration** (hợp với "auth-heavy"), hoặc lưu giá trị cần thiết vào biến ngay lúc login.
2. **Số dòng CSV phải ≥ số thread** (và đủ cho số iteration nếu không bật Recycle). Đặt rõ *Recycle on EOF* và *Stop thread on EOF*, và *Sharing mode* (mặc định *All threads* là mỗi thread một dòng khác nhau). Lưu CSV dạng UTF-8 nếu có keyword tiếng Việt.
3. **Login lỗi thì các bước sau dùng `${token}` rỗng**, sinh hàng loạt 401 làm méo error rate. Dùng *Action to be taken after a Sampler error* (ví dụ "Start Next Thread Loop") hoặc bọc If Controller.
4. **Throughput Controller** có hai chế độ (Percent Executions và Total Executions). Chọn đúng chế độ khi chia 70/25/5.
5. **Cookie Manager không cần** (xác thực bằng JWT). Header Manager phải đặt đúng phạm vi.
6. **Assertion phải kiểm nội dung**: `token` tồn tại, danh sách sản phẩm không rỗng, `id` khớp, `orderId` có trong response checkout. Nhớ `GET /api/products/:id` id lạ vẫn trả 200 + `{}`.
7. **Chuỗi JSON body** từ CSV: ký tự `"` và `\` phải được thoát.

### 3.3 Thread Group cho Spike/Stress
Ba lựa chọn, theo thứ tự đơn giản nhất:
1. **Open Model Thread Group (có sẵn)** `[Đã chạy]`. Thử trên JMeter 5.6.3 với schedule `rate(5/sec) random_arrivals(5 sec) rate(40/sec) random_arrivals(5 sec)`: chạy 10 giây, sinh **312 request** (31.4/s), không lỗi. Số này khớp cách hiểu: `rate(a) random_arrivals(T) rate(b)` = **ramp tuyến tính từ a đến b trong T**, còn `rate(b) random_arrivals(T)` = **giữ b trong T**. (5→40 trong 5 s ≈ 112 request, giữ 40/s trong 5 s = 200 request, tổng ≈ 312.) Hợp với Stress/Spike theo mô hình arrival-rate. Hạn chế: số request/giây thay vì số thread, nên không còn "N thread" như đề mô tả. Cần diễn giải trong báo cáo.
2. **Ultimate Thread Group / Stepping Thread Group (plugin)**. `[Đã chạy]` brew đã kèm `jmeter-plugins-manager-1.9.jar` trong `lib/ext`, nhưng plugin Thread Group chưa được cài (phải cài qua Plugins Manager, cần mạng). Cho phép mô tả "50 → 500 trong 30 giây, giữ 2 phút" theo số thread, sát cách seminar mô tả.
3. **Nhiều Thread Group** với *Startup delay* và *Duration* khác nhau (chỉ dùng JMeter có sẵn). Thô hơn nhưng không cần plugin.

> Đính chính: bản trước của file này ghi "JMeter không có Plugins Manager". Điều đó **sai**, jar có sẵn. Chỉ các plugin Thread Group là chưa cài.

### 3.4 Chạy đúng cách
- **Chạy non-GUI khi đo**: `jmeter -n -t plan.jmx -l results.jtl -e -o report-dir`. `[Đã chạy]` Lệnh này chạy end-to-end được với JMeter 5.6.3 + Java 26 và sinh `index.html`, `content/`, `statistics.json`.
- Thư mục `-o` phải **rỗng hoặc chưa tồn tại**. `[Đã chạy]` nếu không sẽ báo `Cannot write to '…' as folder is not empty`. Mỗi lần chạy dùng thư mục mới, đặt tên theo scenario và ngày.
- Summariser in tiến độ ra terminal mỗi **30 giây** theo mặc định (`summariser.interval`). `[Đã chạy]` Dòng dạng `summary = 200 in 00:00:02 = 121.2/s Avg: 0 Min: 0 Max: 12 Err: 0 (0.00%)`. Hữu ích để quay video (cho thấy tool đang chạy).
- **View Results Tree** lưu response vào heap, chỉ dùng khi debug. Seminar ghi nhận AI hay tự chèn listener này, dễ gây `OutOfMemoryError`.
- Tăng heap nếu cần: `JVM_ARGS="-Xms1g -Xmx2g" jmeter ...`.
- `.jtl` `[Đã chạy]` là CSV với các cột đúng như sau (mặc định, không cần chỉnh): `timeStamp, elapsed, label, responseCode, responseMessage, threadName, dataType, success, failureMessage, bytes, sentBytes, grpThreads, allThreads, URL, Latency, IdleTime, Connect`. Các tuỳ chọn `jmeter.save.saveservice.*` đều mặc định là bật cho những cột này.
- **Ba loại report khác nhau (đề yêu cầu)**: ví dụ Load dùng *Summary Report*, Stress dùng *Aggregate Report*, Spike dùng *View Results Tree* (hoặc Graph Results). Trong CLI, các listener đồ hoạ không hiển thị, nên nếu muốn "giữ bằng chứng" cho từng loại thì nên đặt **Filename** cho listener để nó ghi file, và đưa ảnh chụp GUI từ lần chạy nhỏ (ví dụ debug) vào báo cáo. Việc này cần quyết định ở 2.1. HTML report (`-e -o`) là sản phẩm riêng.

### 3.5 Nhiễu từ máy phát tải
- Chạy JMeter và backend trên cùng một máy làm hai bên tranh CPU. Đề chấp nhận chạy local, nhưng phải **ghi rõ đây là hạn chế** của phép đo.
- **Cạn cổng tạm (ephemeral port exhaustion)**: seminar gặp lỗi 77.96% khi chạy JMeter + backend trên Windows với >600 req/s. `[Claude]` Số kết nối mới tối đa duy trì được xấp xỉ `số cổng tạm / thời gian TIME_WAIT`. `[Đã chạy]` Trên macOS này dải cổng là 49152–65535 (16,384 cổng) và `net.inet.tcp.msl` = 15000 ms (TIME_WAIT ≈ 30 s), tức khoảng 500 kết nối mới/giây nếu phía client là bên đóng kết nối. Con số này chỉ là ước lượng, **không phải kết quả đo**.
- **Keep-alive**: `[Đã chạy]` thử 5 thread × 40 vòng với cấu hình mặc định, có **55/200 mẫu có `Connect > 0`**, nghĩa là một phần request vẫn mở kết nối mới. Chưa rõ nguyên nhân (JMeter mặc định reset trạng thái kết nối mỗi iteration, `httpclient.reset_state_on_thread_group_iteration`). Bài học: **đo tỷ lệ `Connect > 0` trong `.jtl` thật** thay vì giả định đã tái dùng kết nối.
- **Coordinated omission**: xem mục 2.3. Cần nêu khi diễn giải Stress/Spike dùng mô hình closed.

### 3.6 Đọc số liệu đầu ra `[Đã chạy]` + `[Claude]`
- `elapsed` là ms, gồm cả thời gian chờ. `Latency` ≈ TTFB. `Connect` là thời gian bắt tay TCP.
- `success=false` gồm cả assertion fail, không chỉ HTTP lỗi.
- `timeStamp` là epoch ms. Throughput = số mẫu / (thời gian cuối − thời gian đầu).
- `statistics.json` trong thư mục report có các trường `sampleCount, errorCount, errorPct, meanResTime, medianResTime, minResTime, maxResTime, pct1ResTime, pct2ResTime, pct3ResTime, throughput, receivedKBytesPerSec, sentKBytesPerSec`, theo từng label và mục `Total`. Mặc định `pct1/2/3` = **p90 / p95 / p99** (`aggregate_rpt_pct1/2/3`). Dùng được làm đầu vào cho cổng CI (mục 9).
- Dùng pandas để tự tính percentile từ `.jtl` thô, rồi đối chiếu với HTML report. Hai bên có thể lệch nhỏ do cách nội suy percentile, khi đó cần ghi rõ.

---

## 4. Giám sát tài nguyên và bằng chứng `[Đã chạy]` + `[Claude]`

Đề yêu cầu chụp resource monitor của backend cùng JMeter, và video quay tool + monitor **trong cùng một khung hình**.

- Tìm PID backend: `lsof -tiTCP:3000 -sTCP:LISTEN`. `[Đã chạy]` trả về PID của `node server.js`.
- Lấy RSS (KB) của backend: `ps -o rss= -p <PID>`. `[Đã chạy]` Backend rảnh khoảng 34 MB, 11 thread.
- Lấy CPU/Mem theo thời gian: `top -pid <PID> -l <số mẫu> -s 1 -stats pid,command,cpu,mem,rsize,threads`. `[Đã chạy]` hoạt động. Với `top`, mẫu đầu tiên có thể không đại diện, nên bỏ mẫu đầu khi tính. `ps %cpu` trên macOS là giá trị trung bình theo thời gian, không phù hợp để đọc CPU tức thời.
- Cần theo dõi **cả hai process**: `node` (SUT) và `java` (JMeter). Nếu JMeter ngốn CPU nhiều hơn SUT thì kết quả bị méo (mục 2.2).
- "Memory ceiling" nên trình bày bằng RSS của `node` theo thời gian (đường phẳng hay tăng dần).
- Hardware report: `fastfetch` (đã cài) và `system_profiler SPHardwareDataType`. Hostname phải khớp các HW trước (`SUPAR-Mega-Ukulele.local`).
- Slide Observability: nếu muốn nâng cấp, ghi CSV theo thời gian rồi vẽ chung với RPS và p95 để thấy tương quan.

---

## 5. Những gì seminar Group07 đã làm trên EShop `[Seminar]`

### 5.1 Thiết kế
- Công cụ: k6 (chính), JMeter, Locust. Chạy trên cùng một máy với backend.
- Bốn kịch bản: **Smoke** (1–2 VU, 1 phút) → **Baseline Load** (50 VU, 5 phút, ramp 30 giây) → **Spike** (50 VU trong 1 phút → 500 VU trong 30 giây → giữ 2 phút → hạ trong 1 phút 30 giây) → **Endurance** (50 VU, 30 phút, 90% search / 10% detail).
- Workload: **70% search, 25% detail, 5% mua hàng**. Think time 1–3 giây. Họ tự nêu đây là tỷ lệ nhóm đặt ra, không phải số liệu thật.
- Workflow 7 API: login → search → detail → cart → apply-coupon → checkout → my-orders.
- Dữ liệu: script seed 601 user vào DB rồi xuất `users.csv`. Dùng `SharedArray` trong k6. Lý do: coupon `max_uses_per_user = 1`, dùng chung một tài khoản thì VU thứ hai trở đi lỗi 400.
- SLO nhóm đặt: p95 < 500 ms, error < 1%, throughput 20–40 req/s ở 50 VU, CPU < 80%, RAM Node < 300 MB.

### 5.2 Kết quả họ ghi nhận
| Kịch bản | k6 | JMeter |
|---|---|---|
| Baseline (50 VU) | 7,457 request, 24.75 req/s, p95 2.64 ms, lỗi 0.00%, RAM ~87 MB | 46,038 request, 153.84 req/s, p95 "4 ms", lỗi **12.85%** |
| Spike (500 VU) | 59,954 request, 199.38 req/s, p95 4.31 ms, lỗi 0.00%, checkout p99 20.9 ms | 162,012 request, 678.33 req/s, p95 215 ms, lỗi **77.96%** |
| Endurance 30 phút | RAM 87–98 MB, phẳng, lỗi 0.00% | không có |

**Số liệu bổ sung từ `.pptx` (bản có vẻ mới hơn):**
| Mục | `.pptx` | `.docx` (bảng trên) |
|---|---|---|
| k6 Baseline | 7,570 request, 25.16 req/s, p95 3.95 ms, p99 8.12 ms, lỗi 0% | 7,457 request, 24.75 req/s, p95 2.64 ms |
| k6 Spike (50→500 VU) | 40,916 request, 170.11 req/s, p95 9.51 ms, p99 28.34 ms, lỗi **0.22%** | 59,954 request, 199.38 req/s, p95 4.31 ms, lỗi 0.00% |
| k6 Endurance | 22,840 request, 25.38 req/s, p95 4.08 ms, lỗi 0% | 43,454 request, 24.13 req/s, p95 1.59 ms |
| JMeter Stress 50→150→300 VU (không think time, 1,000 user, 3,000 sản phẩm) | p95 **529 → 3,662 ms** (p99 3,771 ms), throughput bão hoà **78.10 → 84.67 → 86.03 req/s**, lỗi 0% | không có |

Hai tài liệu của cùng một nhóm cho **số khác nhau** cho cùng kịch bản, nên không dùng số nào trong đó làm sự thật. Riêng Stress của JMeter: họ đi theo phương pháp "tăng tải từng bậc, tìm bậc đầu tiên vi phạm SLO", rất đáng áp dụng.

### 5.3 Chỗ nên cảnh giác khi dùng kết quả của seminar
Đối chiếu báo cáo với `server.js` và các tính toán ở mục 2. Cũng là **mẫu lỗi "AI/người hiểu sai"** để dùng cho Task 2.
1. **"Bcrypt" ở login** (`[SUT]`): code so sánh **mật khẩu plaintext** (`user.password === password`) rồi ký JWT, không có bcrypt. Lý giải về độ trễ login do bcrypt sai với source.
2. **"Dữ liệu đệm trong RAM / bộ nhớ đệm"** cho API đọc (`[SUT]`): không có tầng cache nào, mỗi request chạy một câu SQL.
3. **Số liệu JMeter tự mâu thuẫn**: p50 = 5 ms, p90 = 7 ms, **p95 = 4 ms**. p95 không thể nhỏ hơn p90, nên số này không đáng tin để trích dẫn.
4. **Hai công cụ cho kết quả lệch rất lớn** (lỗi 0% so với 12.85–77.96%, p95 2.64 ms so với 215 ms) nhưng báo cáo kết luận "PASS 5/5" dựa trên k6, và gán lỗi JMeter cho cạn cổng mạng mà chưa chứng minh bằng đo đạc.
5. **`SQLITE_BUSY`** được nêu như nguyên nhân gốc, nhưng chạy k6 thì "không lỗi nào xảy ra". Chưa thấy log kèm theo. Cùng con số lỗi JMeter 12.85% còn được giải thích **hai cách khác nhau** trong hai tài liệu: `.docx` nói do cạn cổng tạm, `.pptx` nói do nghẽn khoá ghi SQLite. Cả hai chưa có bằng chứng.
6. **Lockout**: trong phần báo cáo đã đọc, không thấy kịch bản nào test khoá tài khoản, trong khi đề HW05 yêu cầu xét lockout cho nhóm auth-heavy. (Phần Locust chưa đọc kỹ.)
7. Họ tự ghi nhận CSV có **500/601 dòng không khớp ID** với JWT và k6 chỉ cấp được 400 email khác nhau cho 500 VU. Bài học: kiểm tra việc cấp dữ liệu cho VU trước khi tin kết quả (mục 3.2).
8. Phản hồi 1–5 ms và CPU 0.27% cho thấy tải quá nhẹ so với năng lực máy. Throughput ~200 req/s ở 500 VU chỉ là hệ quả của think time (mục 2.1), không phải giới hạn của server. **Chưa thực sự tìm ra điểm vỡ.**

### 5.4 Bottleneck họ nêu cho EShop
- `POST /api/checkout` chậm nhất (p50 ≈ 11.5 ms so với ~1.3 ms của đọc), đuôi p99 tăng khi spike. Giải thích bằng single-writer của SQLite. Hợp lý nhưng **cần số liệu của riêng bạn**.
- Đề xuất họ đưa ra: PostgreSQL/MySQL có pool, Redis cache, message queue cho checkout (HTTP 202), tách máy phát tải, đưa k6 vào CI.

### 5.5 Quy trình dùng AI của họ (tham khảo cho Audit Report)
Năm bước: cung cấp ngữ cảnh → nhận bản nháp (giữ bản đầu để đối chiếu lỗi) → rà soát tĩnh → chạy Smoke trước rồi mới tăng tải → hiệu chỉnh và ghi nhận. Bản nháp AI của họ sai 4 điểm: đặt tên field camelCase thay vì snake_case, thiếu `total_amount`, bỏ qua `/api/cart`, dùng chung một tài khoản. Với JMeter, AI hay sai XML, quên Header Manager, chèn View Results Tree, hard-code token thay vì JSON Extractor.

---

## 6. Ràng buộc từ chính SUT `[SUT]` + `[Đã chạy]`

| Điểm | Hệ quả khi thiết kế test |
|---|---|
| Seed chỉ có 2 user, 5 sản phẩm | Tạo thêm user qua `POST /api/register` (không validate). Tạo sản phẩm qua `POST /api/products` (không cần auth) hoặc import. |
| **`users.email` không có `UNIQUE`** (`[SUT]` schema) | `[Đã chạy]` đăng ký trùng email vẫn trả **200**. Seed user có thể trùng email nếu script sai. Sửa lại điều tôi từng ghi trong `endpoint-proposal.md` ("INSERT lỗi 500 nếu trùng"), điều đó sai. |
| `login` chạy `SELECT * FROM users WHERE email = ?`, **không có index** trên `email` | Mỗi login quét cả bảng `users` (`[SUT]` suy ra từ schema). Thời gian login có thể tăng theo số user, nên số user trong CSV cũng ảnh hưởng kết quả. Cần đo để xác nhận. |
| Login sai: `login_attempts + 2` mỗi lần, khoá **từ lần sai thứ 2** | `[Đã chạy]` lần sai thứ 3 và cả lần đúng ngay sau đó trả 403. Thời gian khoá: xem dưới. |
| Thời gian khoá | `[Đã chạy]` khoảng **180 s** (đo 171–181 s), không phải 30 s như spec (mục 6.1). |
| Tài khoản bị khoá trả 403 kể cả khi đúng mật khẩu | Một login sai làm hỏng cả chuỗi sau đó của VU (xem 3.2.3). |
| Một kết nối SQLite dùng chung (`new sqlite3.Database` một lần), không `PRAGMA`, không index (trừ khoá chính, `coupons.code`) | Mọi truy vấn qua một connection. Giả thuyết bottleneck cho lệnh ghi, **cần xác nhận bằng số liệu**. |
| `GET /api/products?search=` nối chuỗi vào SQL (`LIKE '%…%'`) | Quét toàn bảng. Tránh ký tự `'` trong CSV keyword vì sinh lỗi 500 dạng HTML. |
| `GET /api/products` trả toàn bộ bảng, không phân trang | Payload tăng theo số sản phẩm. |
| `GET /api/products/:id` id lạ trả **200 + `{}`**; id chẵn trả `price` kiểu string | Assertion phải kiểm `id`/`name`, chấp nhận price là chuỗi số. |
| Cart nằm trong RAM (`userCarts`), không dedupe, không xoá khi checkout | Memory tăng theo số lần add-to-cart. Quan sát trong soak test. |
| `POST /api/checkout` nhận `total_amount` + `shipping_address`, **không dùng cart** | Payload từ CSV là đủ. Mỗi lần gọi tạo một dòng `orders`, bảng tăng liên tục. |
| `GET /api/orders/my-orders` lọc `user_id`, `ORDER BY id DESC`, không index | Chậm dần khi số order của user tăng. |
| JWT không hết hạn, secret hard-code | Lấy token một lần ở login rồi dùng lại trong iteration. |
| DB reseed mỗi lần khởi động backend | Restart = reset sạch (lockout, order, cart). Ghi lại bước reset giữa các lần chạy (`scripts/start-sut.sh`). |
| Smoke test 1 user: mỗi request khoảng 0.4–1.8 ms (`docs/analysis/smoke-test.txt`) | Muốn thấy điểm vỡ phải tăng tải đáng kể (mục 2). |

### 6.1 Kết quả đo thời gian khoá `[Đã chạy]`
Kịch bản: đăng ký user mới, đăng nhập sai 2 lần, rồi đăng nhập đúng mỗi 10 giây (script tạm, không nằm trong repo).
- 403 liên tục tại t+0 … t+171 s, **trả 200 lần đầu tại t+181 s**. Khoá kéo dài **khoảng 171–181 s**, khớp với **180 s** trong source (độ phân giải phép đo là 10 s).
- Spec FR-02 nói 30 s, nên đây là lệch spec (ứng viên bug ở mục 11).
- Sau khi đăng nhập đúng, bộ đếm được reset. Một lần sai ngay sau đó trả 401 (chưa khoá) và đăng nhập đúng tiếp theo trả 200. Điều này khớp source: đăng nhập đúng đặt `login_attempts = 0`.
- Hệ quả cho test: giữa các lần chạy, **restart backend** nhanh hơn chờ 3 phút để mở khoá.

---

## 7. Gợi ý ban đầu cho thông số `[Claude]` (đã được thay bằng quyết định chính thức)

> Các con số ở bảng dưới là gợi ý sơ bộ ban đầu. **Giá trị chính thức nằm ở `docs/test-design.md` mục 3** (ví dụ Load dùng 100 thread, không phải 50).

Giữ cùng workflow **login → search → detail → cart → checkout** cho cả ba plan, mỗi VU một tài khoản riêng từ CSV.

| Plan | Mục tiêu | Gợi ý bắt đầu | Quan sát chính |
|---|---|---|---|
| Load | Đạt SLO ở tải kỳ vọng | Khoảng 50 thread, ramp ~30 giây, giữ ~5 phút, think time 1–3 giây (≈25 req/s theo mục 2.1) | p50/p95/p99, error, RPS, CPU/RAM của `node` và `java` |
| Stress | Tìm điểm vỡ | Tăng theo bậc vượt xa Load, giảm think time hoặc dùng arrival-rate (mục 2.2, 3.3) | Điểm "knee", dạng lỗi, hồi phục khi giảm tải |
| Spike | Tải tăng đột ngột | Nền thấp → vọt lên mức cao trong 10–30 giây, giữ ngắn, rồi về nền | Thời gian hồi phục, lỗi ngay lúc vọt |
| Endurance | Ngưỡng của máy | Tải ổn định 10–15 phút ở mức gần ngưỡng đã tìm | RPS ổn định tối đa, memory ceiling, drift |

Lưu ý khi chọn số:
- Số của seminar (50 / 500 VU, think time 1–3 s) là điểm tham chiếu **nhưng không làm EShop vỡ** (mục 5.3.8). Plan Stress phải vượt hẳn mức đó.
- Số tài khoản CSV ≥ số thread cao nhất. Chạy một lần nhỏ trước để kiểm tra việc cấp dữ liệu (mục 3.2).
- Lockout: phần lớn VU đăng nhập đúng. Nếu cần kịch bản lockout, dùng nhóm tài khoản riêng, tỷ lệ nhỏ, và restart backend trước lần chạy tiếp theo.
- Warm-up (JIT, cache) có thể làm méo baseline. Ghi rõ có tính hay loại giai đoạn này.
- Ghi lại số tài khoản và số bản ghi `users`/`products`/`orders` lúc bắt đầu mỗi lần chạy, vì chúng ảnh hưởng thời gian login, search, my-orders.

---

## 8. Task 2: phân tích log bằng AI `[Claude]` + `[Seminar]`

### 8.1 Cách làm có kiểm soát
1. Tự tính các số "đúng" từ `.jtl` thô trước (pandas): count, error %, mean/median/p90/p95/p99 theo `label`, throughput, đỉnh.
2. Đưa `.jtl` (hoặc bản tóm tắt) cho AI, yêu cầu phân tích và đề xuất ngưỡng.
3. So từng khẳng định của AI với số thật. Mỗi chỗ sai ghi: *AI nói gì → giá trị đúng trong `.jtl` → vì sao sai*.

### 8.2 Các kiểu hiểu sai hay gặp (kiểm chứng bằng log thật rồi mới đưa vào báo cáo)
- Dùng **trung bình** thay percentile, hoặc nhầm p95 với max.
- Nhầm **throughput** của cả bài với số request ở thời điểm đỉnh.
- Tính error % chỉ từ HTTP code, bỏ sót assertion fail (`success=false` với HTTP 200).
- Trộn **các label** (search, detail, checkout) rồi nêu một con số chung, che mất endpoint chậm.
- Không phân biệt **ramp-up / warm-up / giữ tải / ramp-down**, kéo thấp hoặc đẩy cao thống kê.
- Nhầm **elapsed** với **Latency (TTFB)**; bỏ qua `Connect`.
- Kết luận "không rò rỉ bộ nhớ" từ một run ngắn; kết luận "không lỗi" từ một run mà lỗi là 403 lockout.
- Gán nguyên nhân (SQLite lock, GC…) mà log không có bằng chứng.
- Đề xuất thứ SUT không có (ví dụ giải thích bằng bcrypt trong khi code dùng plaintext, hoặc "tăng connection pool" trong khi chỉ có một kết nối SQLite).
- Không nhận ra mô hình closed làm p95/p99 bị đánh giá thấp (coordinated omission).
- Đề xuất ngưỡng từ một lần chạy duy nhất, không có baseline hay phương sai.

### 8.3 Đánh giá đề xuất tối ưu: feasible hay hallucinated
Đây là **phân tích sơ bộ** (`[SUT]` + `[Claude]`), phải đối chiếu lại với số liệu. Quy tắc không sửa code SUT: chỉ đánh giá lý thuyết, hoặc thử trên một bản sao riêng nếu muốn chứng minh.

| Đề xuất | Đánh giá sơ bộ | Lý do |
|---|---|---|
| Index `users(email)` | **Khả thi, nhiều khả năng có tác dụng** | Login lọc theo `email` mà bảng `users` không có index. |
| Index `orders(user_id)` | Khả thi | `my-orders` lọc theo `user_id` mà không có index. Có ý nghĩa khi bảng lớn. |
| Index cho `products.name` | Thường **không giúp** | `LIKE '%kw%'` có wildcard đầu, B-tree index không dùng được. |
| SQLite **WAL** (`PRAGMA journal_mode=WAL`) | Khả thi | Cho phép đọc song song với ghi. Mặc định là rollback journal. |
| `busy_timeout` | Khả thi | Giảm lỗi `SQLITE_BUSY` dưới tải ghi. |
| **Connection pool** | Nghi ngờ / ít tác dụng | SQLite nhúng, backend dùng một connection. Pool kiểu PgBouncer/HikariCP không áp dụng trực tiếp. |
| Chuyển PostgreSQL/MySQL | Khả thi nhưng ngoài phạm vi | Thay đổi kiến trúc lớn, không thuộc "tối ưu nhỏ". |
| Cache (Redis, in-memory) cho `GET /api/products` | Khả thi | Đọc là phần lớn lưu lượng. Cần xử lý invalidation khi thêm/xoá sản phẩm. |
| Phân trang `GET /api/products` | Khả thi | Hiện trả toàn bảng, payload tăng theo số sản phẩm. |
| Message queue cho checkout (HTTP 202) | Khả thi nhưng nặng | Đổi hợp đồng API (không còn trả `orderId` ngay). |
| Rate limit / load shedding (429) | Khả thi | Slide khuyến nghị hỏng "êm" thay vì sập. |
| Tăng `UV_THREADPOOL_SIZE` | Khả năng tác dụng thấp | Driver `sqlite3` dùng libuv threadpool, nhưng mọi truy vấn đi qua một connection nên khó song song hơn. |
| Nén gzip, HTTP/2 | Ít liên quan | Response nhỏ, đang gọi qua localhost. |
| Cluster nhiều process Node | Cần cẩn thận | `userCarts` nằm trong RAM của từng process nên giỏ hàng không nhất quán giữa các process. |
| Tách máy phát tải khỏi backend | Khả thi (về đo đạc) | Giảm tranh CPU, không phải tối ưu SUT. |

---

## 9. Task 3: Continuous Performance Testing `[Slide]` + `[Claude]`

### 9.1 Ý tưởng từ slide
- **Shift-left**: bắt hồi quy ngay mỗi commit. *"Một hồi quy hiệu năng phải làm hỏng build ngay ngày nó được đẩy lên."*
- **Phân tầng theo thời điểm**: PR → smoke load nhẹ (ví dụ 20 VU, 1 phút) + ngưỡng; Nightly → full load + soak; Pre-release → stress + breakpoint; Production → RUM + synthetic.
- **Thresholds làm cổng**: vượt ngưỡng p95 hoặc error rate thì exit code ≠ 0, chặn PR (k6: `thresholds`).
- **Performance as code**: script, ngưỡng, SLO nằm trong repo, có version cùng ứng dụng.
- **Trend qua các build**: bắt suy giảm chậm, không chỉ vỡ cứng.

### 9.2 Từ seminar CI/CD (T07)
- Pipeline: trigger → build → test → report → gate. Sắp xếp **rẻ trước, đắt sau**, fail sớm.
- GitHub Actions: event (`push`, `pull_request`, `schedule`, `workflow_dispatch`) → workflow (`.github/workflows/*.yml`) → job → step; có **artifacts** (lưu `.jtl`, HTML report); có **branch protection** với status check bắt buộc.
- **Flaky** (timing / ordering / environment). Perf test dễ flaky hơn test chức năng vì nhiễu máy chủ dùng chung. Cần chạy lặp và so với baseline có dung sai, không dựa vào một lần chạy.
- **Test impact analysis**: chỉ chạy perf test khi commit động vào code có thể ảnh hưởng hiệu năng (ví dụ `backend/server.js`, `database.js`, schema), bỏ qua docs/frontend. Đây là phần "quyết định có chạy hay không" của đề.
- AI trong CI: chỉ là giả thuyết. Cảnh báo "quarantine" che bug thật; tăng `sleep` che timing.

### 9.3 JMeter làm cổng CI `[Đã chạy]` + `[Claude]`
- Với k6, ngưỡng nằm trong script. **JMeter CLI không tự fail build theo p95**, nên cần một bước script đọc `report/statistics.json` (`Total.pct2ResTime` là p95 mặc định, `Total.errorPct`) rồi so với baseline và trả exit code. `[Đã chạy]` file và các trường này tồn tại sau lệnh `-e -o`.
- Mẫu workflow tối giản (`[Claude]`, **chưa chạy**): checkout → setup-java → tải JMeter → `npm ci && node server.js &` → chạy `jmeter -n` bản smoke → đọc `statistics.json` → upload artifacts (`.jtl`, HTML report).
- Nơi lưu baseline: artifact của lần chạy `main` gần nhất, file JSON commit trong repo, hoặc nhánh riêng. Mỗi cách đánh đổi giữa độ tin cậy, nhiễu và chi phí bảo trì.

### 9.4 Các thành phần của mô hình đề xuất `[Claude]`
1. **Trigger**: push/PR lên `main` + lịch nightly + chạy tay.
2. **Path filter / impact analysis**: quyết định chạy hay bỏ qua.
3. **Smoke perf (PR)**: tải nhỏ, thời gian ngắn, so với baseline.
4. **Phát hiện hồi quy p95**: so p95 hiện tại với baseline (ví dụ trung vị của N lần chạy gần nhất) với dung sai, chạy lại một lần để xác nhận trước khi báo đỏ.
5. **Nightly full**: Load + Stress/Spike (+ soak theo tuần).
6. **Artifacts và trend**: lưu `.jtl`, HTML report, p95 theo commit.
7. **Cổng**: cảnh báo hay chặn merge tuỳ mức vi phạm.

```mermaid
flowchart TD
  A[Commit / PR lên SUT] --> B{Thay đổi chạm backend,\nDB schema hay deps?}
  B -- Không --> Z[Bỏ qua perf test, ghi lý do]
  B -- Có --> C[Dựng SUT + chạy smoke perf]
  C --> D{p95 / error vượt\nngưỡng so với baseline?}
  D -- Không --> E[Pass, lưu artifact + trend]
  D -- Có --> F[Chạy lại 1 lần để loại nhiễu]
  F --> G{Vẫn vượt?}
  G -- Không --> E
  G -- Có --> H[Fail check, cảnh báo, đính kèm report]
  I[Lịch nightly] --> J[Load + Stress/Spike đầy đủ] --> E
```
(Bản nháp để bạn chỉnh cho Task 3, chưa phải bản cuối.)

- **Trade-off** cần thảo luận: chi phí runner và thời gian (không chạy full mỗi PR) · **false alarm** do nhiễu (dung sai, chạy lặp, runner đồng nhất) · false negative nếu smoke quá nhẹ · môi trường CI khác máy thật · bảo trì baseline sau mỗi thay đổi có chủ đích.

---

## 10. Agent Skill và Audit AI

### 10.1 Từ kinh nghiệm HW04 (`../HW04-Automation-Testing`)
- `CLAUDE.md` + `scripts/ailog.py` + `docs/ai-audit-report.md` đã chạy tốt, HW05 dùng lại cấu trúc này.
- Skill HW04 gồm `SKILL.md`, `reference.md`, `templates/`, `scripts/new_feature.py`, `scripts/validate_feature.py`.

### 10.2 Gợi ý thiết kế skill cho HW05 `[Claude]`
- **Đầu vào**: danh sách endpoint (method, path, auth, body mẫu) + CSV mẫu + SLO.
- **Sinh test plan bằng script, không để LLM viết XML tay**: seminar cho thấy AI hay sai XML của `.jmx`. Một generator Python sinh `.jmx` từ template đáng tin hơn, và AI chỉ phụ trách chọn tham số rồi review.
- **Validate**: tên file đúng `{StudentID}_{Type}_{YYYYMMDD}`; có CSV Data Set Config; có JSON Extractor cho token; có assertion nội dung; ba plan dùng ba listener khác nhau; không bật View Results Tree khi chạy đo.
- **Chạy**: wrapper gọi `jmeter -n -t … -l … -e -o …` với thư mục report mới, ghi lại bước reset SUT.
- **Phân tích**: script pandas đọc `.jtl` xuất bảng count/error/p50/p95/p99/throughput theo label và theo giai đoạn, để làm "giá trị đúng" cho Task 2.
- **Báo cáo**: template Markdown điền số liệu, nhắc thêm hạn chế của phép đo.

### 10.3 Nguyên tắc cộng tác AI `[Slide: AI-Coding-Methodologies]` (chỉ lướt)
- Dùng nhiều bước tinh chỉnh thay vì một prompt; mỗi bước có artifact vào git, tạo **audit trail**.
- `CLAUDE.md` và skill là *yêu cầu*, chỉ **hook** mới là *đảm bảo*.
- Mọi đề xuất AI là **giả thuyết**, cần kiểm chứng bằng chạy thật.

---

## 11. Ứng viên bug/performance issue để báo lên GitHub Issues `[SUT]` + `[Đã chạy]`

Đề cho phép ghi bug thật (error response, crash, functional regression) và performance issue. Chỉ báo những gì **quan sát được thật** khi chạy, kèm screenshot.

| Hiện tượng | So với spec | Bằng chứng hiện có |
|---|---|---|
| Khoá tài khoản sau 2 lần sai, kéo dài ~180 s | FR-02: khoá khi sai ≥ 3 lần, 30 s | `[Đã chạy]` lần sai thứ 3 trả 403, khoá hết sau 171–181 s (mục 6.1). |
| Đăng ký trùng email vẫn 200 | FR-01: email phải duy nhất | `[Đã chạy]` trả 200. |
| `GET /api/products/:id` không tồn tại trả 200 + `{}` | Nên là 404 | `[Đã chạy]` |
| `GET /api/products?search=` nối chuỗi vào SQL, lỗi trả HTML | FR-05 | `[SUT]` đọc code, chưa chạy. |
| `PUT /api/users/me` cho phép tự đổi `role` | FR-04 | `[SUT]` đọc code, chưa chạy. |
| `GET /api/orders/:id` không cần xác thực | Phân quyền | `[SUT]` đọc code, chưa chạy. |
| Checkout tin `total_amount` của client, không xoá giỏ | FR-08 | `[SUT]` đọc code, chưa chạy. |
| Hiệu năng: `login`, `my-orders` chậm dần theo số bản ghi (nếu đo được) | n/a | Cần số liệu thật. |

Một số mục trùng với bug đã báo ở HW04 (repo khác). Ưu tiên các vấn đề **xuất hiện hoặc có ý nghĩa ở góc độ hiệu năng** khi chạy HW05, và nêu rõ cách tái hiện.

---

## 12. Các quyết định đã chốt

Các việc cần quyết định trước bước 2.1 đã được chốt trong **`docs/test-design.md`** (19 quyết định, kèm lý do, phương án đã loại và điều kiện xem lại). Tóm tắt:
- Mô hình **closed, Standard Thread Group** cho mọi plan (Open Model Thread Group không dùng làm chính).
- Workflow 7 request, login ở mỗi iteration, dữ liệu từ 3 file CSV (+ 1 file cho lockout).
- Think time: 1–3 s (Load, Spike, Endurance), 0.1–0.4 s (Stress).
- Listener: Summary Report (Load), Aggregate Report (Stress), View Results Tree chỉ log lỗi (Spike).
- Restart và seed lại trước **mỗi** lần chạy; có chạy thăm dò Stress trước khi chốt số thread.
- Đo `Connect > 0` và `TIME_WAIT` thay vì giả định.

Việc xác nhận với team (không trùng workflow) đã được bạn thực hiện.

---

## Phụ lục A: thuật ngữ nhanh `[Slide]`
p50/p95/p99 · TTFB · E2EL · **Throughput/RPS/TPS** · **Goodput** · SLI/SLO/SLA · error budget · availability "nines" · MTTR/MTBF · APM · RUM · synthetic monitoring · OpenTelemetry · HAR · flame graph · LCP/INP/CLS · CDN · **VU** · **arrival rate** · **think time** · **N+1**.

## Phụ lục B: các sửa so với phiên bản đầu của file này
| Nội dung | Trước | Sau |
|---|---|---|
| JMeter Plugins Manager | "không có" | **Có** `jmeter-plugins-manager-1.9.jar`, nhưng plugin Thread Group chưa cài |
| Thread Group cho Spike | chỉ nêu plugin | Thêm **Open Model Thread Group có sẵn**, đã chạy thử |
| Use KeepAlive | "bật để giảm cạn cổng" | Không chắc đã đủ: đo thật có 55/200 mẫu mở kết nối mới |
| `users.email` | (ngầm hiểu là duy nhất) | **Không UNIQUE**, đăng ký trùng vẫn 200, login quét bảng |
| Số thread cho Stress | chỉ gợi ý số | Thêm Little's Law, giải thích vì sao seminar không tìm ra điểm vỡ |
| Giám sát tài nguyên | chỉ nhắc chung | Thêm lệnh `lsof`, `ps`, `top` đã chạy thử, theo dõi cả `java` và `node` |
| Seminar: lockout | "bị bỏ qua" | Hạ xuống "không thấy trong phần đã đọc" vì chưa đọc kỹ phần Locust |
| CI | chỉ nêu ý | Thêm cổng CI từ `statistics.json` (đã xác nhận trường), flowchart nháp, tối ưu thêm `users(email)` |
| Seminar `.pptx` | chưa đọc | Đã đọc. Số liệu k6 khác `.docx`, thêm Stress JMeter 50→300 VU (bão hoà ~86 req/s) |
| Mục 12 | danh sách việc chờ quyết định | Thay bằng tóm tắt quyết định, chi tiết ở `docs/test-design.md` |
