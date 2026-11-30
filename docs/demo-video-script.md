# Kịch bản quay video demo test (Task 1: Load, Stress, Spike, Endurance)

Đây là **kịch bản thao tác kèm lời gợi ý**. Đề yêu cầu giọng tự thuyết minh bằng tiếng Việt của bạn, nên cột "Lời gợi ý" chỉ là ý chính và các con số được phép nói. Hãy đọc hiểu rồi nói bằng lời của mình, đừng đọc nguyên văn. Mọi con số trong cột đó lấy từ `docs/analysis/run-summary.md`; đừng nói số nào không có ở đó.

**Yêu cầu của đề:** YouTube unlisted, tổng ≥ 6 phút (có thể chia clip), JMeter và resource monitor **cùng một khung hình**, giọng thuyết minh tiếng Việt.

**Tổng thời lượng dự kiến:** khoảng 15–17 phút (3 lần chạy trực tiếp ≈ 10 phút, phần còn lại ≈ 6 phút). Chia thành 5 clip để quay lại từng clip khi nói sai.

---

## 0. Nguyên tắc trung thực khi quay (đọc trước)

1. **Chạy trực tiếp chỉ là bản rút gọn.** Bản chính thức dài: Load 360 s, Spike 330 s, Stress 720 s + canary, Endurance 780 s. Trong video, nói rõ "đây là bản rút gọn để demo, bản chính thức đã chạy trước đó và có `.jtl`, report trong repo". Lệnh có `-J` hiện trên màn hình nên người xem tự thấy.
2. **Endurance không chạy trực tiếp** (13 phút). Chiếu kết quả của lần chạy chính thức (`results/endurance/run-2/`, ảnh `evidence/screenshots/endurance-*.png`) và nói rõ là chạy trước.
3. **Đừng chạy lại cho đến khi ra lỗi đẹp.** Spike chính thức có 6,950 lỗi ở run-1 nhưng chỉ 229 ở run-2. Bản rút gọn có thể ra 0 lỗi. Nếu vậy, nói thẳng "lần này không thấy lỗi, các lần chính thức dao động từ 229 đến 6,950" thay vì chạy lại.
4. **Chạy thử (rehearsal) cả 3 bản rút gọn trước khi quay.** Tôi đã chạy thử một lần (30/11/2026, kết quả ở `docs/demo-video-narration.md`): Load 0 lỗi, Spike 3,373 lỗi, Stress 15,426 lỗi. Số trên máy bạn sẽ lệch, nhất là Spike. Xem mục 1.
5. Đóng GUI JMeter trước mỗi lần chạy CLI (GUI ngốn heap, làm méo kết quả; xem `docs/test-design.md` D1).
6. Đừng mở app khác hoặc bấm chuyển cửa sổ trong lúc chạy. Cắm điện. Tắt thông báo (Do Not Disturb).

## 1. Chuẩn bị trước khi quay

**Màn hình:** một cửa sổ iTerm2 cỡ 1512×960 chia đôi, trái chạy lệnh, phải `htop` chỉ gồm `node` và `java`. Đây là bố cục đã dùng ở các ảnh trong `evidence/screenshots/`.

**Quay màn hình:** `Cmd+Shift+5` → Record Entire Screen, bật micro. Quay từng clip riêng.

**htop trong lúc chạy:** `run-test.sh` restart backend nên PID `node` đổi. Mở htop ở pane phải **sau khi** backend đã lên (khoảng 17 s sau khi bấm chạy), bằng đúng lệnh mà `scripts/evidence-run.sh` đã dùng:

```bash
sleep 17; htop -p $(lsof -tiTCP:3000 -sTCP:LISTEN | head -1),$(pgrep -f ApacheJMeter.jar | head -1)
```

Trong htop bấm `H` để ẩn thread của Java cho gọn. Gõ lệnh này ở pane phải ngay sau khi bấm Enter lệnh chạy ở pane trái.

**Thư mục kết quả của video:** dùng đường dẫn tuyệt đối ngoài repo để không lẫn với kết quả chính thức. `run-test.sh` từ chối thư mục đã tồn tại, nên mỗi lần quay (kể cả quay lại) dùng tên mới.

```bash
export D=/tmp/hw05-demo-$(date +%H%M)   # đổi tên mỗi lần quay lại
mkdir -p $D && cd /Users/nphoang/Developer/hcmus/software-testing/HW05-Performance-Testing
export DATA=$PWD/data
```

**Chạy thử một lượt (không quay)** với đúng các lệnh ở mục 3.1, 3.2, 3.3 nhưng `D` khác. Kiểm tra: Load ra 0 lỗi; Spike không bị JMeter treo; Stress gãy hay không (nếu rampup 180 s không thấy lỗi thì đúng như tôi chưa biết trước, vẫn quay và nói đúng điều quan sát được). Ghi lại thời gian thực để cắt kịch bản cho vừa.

## 2. Bảng tổng quan các clip

| Clip | Nội dung | Thời lượng |
|---|---|---|
| 1 | Giới thiệu, môi trường, hardware, cấu trúc test plan trong GUI, dữ liệu CSV | ≈ 4 phút |
| 2 | Chạy trực tiếp **Load** (rút gọn) | ≈ 3 phút |
| 3 | Chạy trực tiếp **Spike** (rút gọn) | ≈ 3,5 phút |
| 4 | Chạy trực tiếp **Stress** (rút gọn) | ≈ 5,5 phút |
| 5 | **Endurance** (chiếu kết quả chạy trước), phân tích, listener, kết luận | ≈ 4 phút |

---

## 3. Kịch bản chi tiết

### Clip 1: Giới thiệu và cấu trúc test (≈ 4 phút)

| # | Thao tác trên màn hình | Lời gợi ý |
|---|---|---|
| 1.1 (20 s) | Terminal: `cat evidence/hardware/hostname.txt` rồi mở `evidence/hardware/fastfetch-screenshot.png` | Tên, MSSV. Máy: MacBook Pro M4, 10 core, 16 GB. **JMeter và backend chạy cùng một máy**, nên tài nguyên của hai bên tranh nhau; sẽ nói lại ở phần hạn chế |
| 1.2 (30 s) | Mở `docs/test-design.md` bảng D1–D3 hoặc `docs/endpoint-proposal.md` phương án A | Chọn 3 nhóm endpoint (auth-heavy: login; read-heavy: search/chi tiết sản phẩm; transactional: cart/checkout). Một workflow 7 request mỗi iteration, mọi plan dùng chung workflow |
| 1.3 (20 s) | `ls testplans data` | Tên file theo quy ước `23120264_{Load,Stress,Spike,Endurance}_20261120.jmx`; CSV nằm trong `data/` |
| 1.4 (90 s) | Mở GUI: `jmeter -t testplans/23120264_Load_20261120.jmx`. Mở lần lượt: Thread Group (100 thread, ramp 60 s, duration 360 s), CSV Data Set Config, một HTTP sampler, JSON Extractor, Assertion, If Controller, Uniform Random Timer, Lockout probe, listener | Chỉ từng thành phần và nói **vì sao**: login mỗi iteration lấy token bằng JSON Extractor; assertion kiểm nội dung (id lạ trả 200 và `{}`, nên kiểm `id`); If Controller bỏ qua các bước sau nếu login lỗi; think time ngẫu nhiên 1–3 s; Lockout probe 5 thread, đúng 401 → 401 → 403 → 403 |
| 1.5 (30 s) | Vẫn trong GUI, mở nhanh plan Stress và Spike, chỉ Thread Group | Stress: 3,000 thread, ramp 600 s, think 0.1–0.4 s. Spike: nền 50 thread, burst 2,500 thread, ramp 10 s. **Mỗi plan dùng một loại listener khác nhau**: Load Summary Report, Stress Aggregate Report, Spike View Results Tree (chỉ log lỗi) |
| 1.6 (20 s) | **Đóng GUI** (bấm *No* khi hỏi lưu) | Bản đo luôn chạy bằng CLI không GUI để GUI không làm méo kết quả |
| 1.7 (30 s) | Mở `data/browse.csv`, `data/users.csv` trong editor | Dữ liệu CSV: 2,000 user, 500 sản phẩm; mỗi VU một tài khoản. Lưu ý: backend reseed mỗi lần khởi động nên phải seed lại trước mỗi run (`prepare-run.sh`) |
| 1.8 (20 s) | `sed -n 1,10p scripts/prepare-run.sh` | Mỗi lần chạy: restart backend (reset lockout, giỏ hàng, đơn hàng), seed lại, chờ `node` rảnh, rồi mới chạy. Đây là bước reset lockout giữa các lần chạy mà đề yêu cầu |

### Clip 2: Load (rút gọn, ≈ 3 phút)

Mục tiêu: trong trực tiếp chỉ thấy tải ổn định, 0 lỗi, p95 vài ms; so với bản chính thức (100 thread, ramp 60 s, giữ 300 s).

Pane trái:

```bash
bash scripts/run-test.sh testplans/23120264_Load_20261120.jmx $D/load \
  -Jdatadir=$DATA -Jramp=20 -Jduration=120 -Jlockout_delay=20
```

Pane phải (gõ ngay sau Enter): lệnh htop ở mục 1.

| # | Thao tác | Lời gợi ý |
|---|---|---|
| 2.1 (30 s) | Chờ phần chuẩn bị chạy (restart backend, seed) | Đang reset: restart backend, seed 500 sản phẩm và 2,020 user, chờ backend rảnh |
| 2.2 (90 s) | Quan sát log JMeter (summariser mỗi 30 s) và `htop` | Số thread tăng đến 100, req/s quanh 50 (công thức `N/(R+Z)` = 100/2 s ≈ 50). Đối chiếu bản chính thức: 49.5–49.7 req/s ở cả 3 lần. `node` gần như rảnh; chỉ nói số CPU nếu bạn nhìn thấy trong htop lúc đó |
| 2.3 (45 s) | Khi xong: `python3 scripts/analyze_jtl.py $D/load` | Đọc p95 từng label, error %, và kết luận SLO (p95 < 500 ms, error < 1%). **Chỉ Load phán PASS/FAIL**; Stress/Spike/Endurance mô tả. Nhắc: Load chỉ dùng khoảng 0.6% công suất đo được, PASS là tầm thường vì đây là tải dự kiến |
| 2.4 (15 s) | `grep LOCKOUT $D/load/results.jtl \| cut -d, -f2-5` | Lockout probe đúng 401, 401, 403, 403 |

### Clip 3: Spike (rút gọn, ≈ 3,5 phút)

Burst 2,500 thread vào giây 30, ramp 10 s, giữ ≈ 30 s; nền 50 thread chạy tới 120 s để thấy giai đoạn sau. Ghi lỗi vào file riêng để mở bằng View Results Tree.

```bash
bash scripts/run-test.sh testplans/23120264_Spike_20261120.jmx $D/spike \
  -Jdatadir=$DATA -Jduration=120 -Jspike_delay=30 -Jspike_ramp=10 -Jspike_duration=40 \
  -Jlockout_delay=10 -Jvrt_file=$D/spike-errors.jtl
```

| # | Thao tác | Lời gợi ý |
|---|---|---|
| 3.1 (20 s) | Trước khi chạy, nói về hình dạng tải | Nền 50 thread (≈ 25 req/s), sau đó đột ngột thêm 2,500 thread think ngắn (gấp 50 lần số thread nền), tải đề nghị vượt bình nguyên ≈ 8–9k req/s của máy |
| 3.2 (90 s) | Theo dõi log và htop qua 3 giai đoạn: trước, trong, sau burst | So `Active` thread, req/s, lỗi (`Err:`) của từng đợt. `node` và `java` tăng CPU lúc burst. Chỉ nói số bạn thực sự thấy |
| 3.3 (60 s) | `python3 scripts/analyze_jtl.py $D/spike --bucket 10` | Đọc 3 giai đoạn trước-trong-sau: p95, lỗi, req/s. Hồi phục = nhóm nền trở lại p95 2–3 ms ngay sau burst (bản chính thức) |
| 3.4 (30 s) | Nếu có lỗi: `cut -d, -f4,5 $D/spike/results.jtl \| sort \| uniq -c \| sort -rn \| head` | Lỗi không phải HTTP 5xx mà là `java.net.SocketException` (Connection reset). Chính thức: 6,950 lỗi ở run-1 và 229 ở run-2. **Nếu lần này 0 lỗi, nói đúng như vậy**; không chạy lại cho ra lỗi |
| 3.5 (30 s) | Nếu có file lỗi: mở GUI, thêm hoặc dùng listener View Results Tree, **Browse** tới `$D/spike-errors.jtl`, chọn một mẫu lỗi, xem tab Response data | Đây là listener thứ 3 (View Results Tree, chỉ log lỗi). Nếu không có lỗi thì bỏ bước này và dùng ảnh `evidence/screenshots/listener-3-view-results-tree-spike.png`, nói rõ là từ run-1 chính thức |

### Clip 4: Stress (rút gọn, ≈ 5,5 phút)

Ramp 0 → 3,000 thread trong 180 s (thay vì 600 s), giữ tới 240 s, canary từ giây 240 để xem hồi phục. Tôi đã chạy thử cấu hình này một lần: lỗi `Connection reset` xuất hiện ở giây 212 khi đủ 3,000 thread, p95 không vượt 500 ms. Chính thức knee ≈ 2,100 thread và lỗi chỉ xuất hiện khi chạm 3,000 thread; ramp ngắn hơn có thể làm điểm gãy xuất hiện khác đi, nên chạy thử trước và chỉ nói điều quan sát được.

```bash
bash scripts/run-test.sh testplans/23120264_Stress_20261120.jmx $D/stress \
  -Jdatadir=$DATA -Jthreads=3000 -Jramp=180 -Jduration=240 \
  -Jcanary_delay=240 -Jcanary_duration=40 -Jlockout_delay=60
```

| # | Thao tác | Lời gợi ý |
|---|---|---|
| 4.1 (30 s) | Nói về mục tiêu trước khi chạy | Stress tìm điểm gãy: tăng thread đều đến vượt công suất. Không phán PASS/FAIL, mà tìm knee của latency, bình nguyên throughput, loại lỗi và hồi phục |
| 4.2 (150 s) | Chạy; theo dõi log và htop | Thread tăng dần, req/s tăng rồi đi ngang. Điều cần chỉ: `node` tiến tới 1 core (≈ 100% CPU là một core đầy), `java` cao hơn. Bình nguyên chính thức ≈ 8.1–8.6k req/s. Nếu lỗi `Err:` xuất hiện, nói rõ tỉ lệ đang hiện |
| 4.3 (60 s) | Khi sang giai đoạn canary, chỉ vào log | Canary 20 thread bắt đầu sau khi tải chính kết thúc, để kiểm tra hồi phục. **Lưu ý**: canary chạy sau tải, nên nó chỉ nói về hồi phục, không nói về lúc quá tải (xem rule 3 trong `reference/analysis-rules.md`) |
| 4.4 (90 s) | `python3 scripts/analyze_jtl.py $D/stress --bucket 15` | Đọc bảng theo thời gian: tìm chỗ req/s ngừng tăng khi thread vẫn tăng (knee) và nơi p95 vượt 500 ms. Nói số thread tại knee **theo cột thread của bảng này**, không dùng 2,100 của bản chính thức nếu số lần này khác |
| 4.5 (30 s) | So với bản chính thức | 3 lần Stress chính thức: knee ≈ 2,100 thread, lỗi 0.66 / 1.18 / 0.94%, toàn bộ lỗi là `Connection reset`; nguyên nhân chưa xác định (đã loại giả thuyết RSS > 300 MB; backlog `somaxconn` = 128 là giả thuyết chưa kiểm chứng) |

### Clip 5: Endurance, listener, phân tích, kết luận (≈ 4 phút)

| # | Thao tác | Lời gợi ý |
|---|---|---|
| 5.1 (60 s) | Mở `evidence/screenshots/endurance-t400s.png` và `endurance-t740s.png`; `sed -n 1,25p results/endurance/run-2/analysis.txt` | **Nói rõ đây là lần chạy 13 phút chạy trước**: 1,200 thread, think 0.1–0.4 s, ≈ 4,730 req/s (≈ 61% mức ổn định tối đa), 0 lỗi, p95 2 ms. RSS `node` tăng 149 → 193 MB (cả 2 lần), tương quan với giỏ hàng nằm trong RAM; 12 phút chưa đủ kết luận rò rỉ |
| 5.2 (30 s) | Lưu ý ngưỡng | Max stable RPS ≈ 7,700 req/s ở ~2,100 thread (Stress run-1). Endurance chạy thấp hơn mục tiêu 70% vì số thread được ước lượng, chưa đo |
| 5.3 (60 s) | Mở HTML report: `open $D/load/report/index.html` (hoặc `results/load/run-1/report/index.html`) | Biểu đồ Response Times Over Time, Throughput. **Một cảnh báo**: percentile trong HTML report có thể khác percentile tính từ `.jtl` thô (Stress p95 report 1,000 ms so với 169 ms tính từ raw); vì vậy số liệu chính thức lấy từ `.jtl` bằng `analyze_jtl.py`. Nguyên nhân chênh chưa xác định |
| 5.4 (45 s) | GUI: Summary Report nạp `results/load/run-1/results.jtl` và Aggregate Report nạp `results/probe/stress-run1-620-660s.jtl` (hoặc mở các ảnh `listener-1`, `listener-2`) | Ba loại listener khác nhau trên ba plan. Aggregate chỉ là lát cắt 620–660 s của Stress run-1 (file gốc 600 MB quá nặng cho GUI), nên tỉ lệ lỗi 7.91% là của cửa sổ 40 s ở đỉnh, **không phải** của cả run (0.66–1.18%) |
| 5.5 (45 s) | Mở `docs/analysis/run-summary.md` §1 (bảng kết quả) | Tóm tắt bảng: Load 3 lần PASS; Spike hai lần với 6,950 và 229 lỗi; Stress knee và bình nguyên; Endurance ổn định. Lưu ý mỗi kịch bản chỉ 2–3 lần chạy |
| 5.6 (30 s) | Hạn chế (nói bằng lời của bạn) | Cùng một máy cho JMeter và backend; closed model nên có coordinated omission; dữ liệu tổng hợp; 2–3 lần chạy mỗi kịch bản; nguyên nhân `Connection reset` chưa xác định; monitor CPU ban đầu đo thấp 35–50% và đã được sửa (CPU chỉ đáng tin từ Stress run-3) |
| 5.7 (20 s) | Chốt | Bằng chứng nằm trong repo (`results/`, `evidence/`, `docs/analysis/`). Nhắc: có phần Task 2, Task 3 và video Agent Skill riêng |

---

## 4. Kiểm tra sau khi quay (checklist)

- [ ] Mỗi clip: thấy JMeter (log terminal) **và** htop trong cùng khung hình lúc chạy.
- [ ] Lệnh có tham số `-J` hiện rõ trên màn hình (người xem biết đây là bản rút gọn).
- [ ] Đã nói rõ Endurance và Stress/Spike chính thức là các lần chạy trước.
- [ ] Không số liệu nào được nói mà không có trong `run-summary.md` hoặc trên màn hình lúc quay.
- [ ] Giọng bạn, tiếng Việt, nghe rõ; tổng ≥ 6 phút.
- [ ] Upload YouTube **Unlisted**; chép link vào README (mục video) và CHECKLIST.
- [ ] Không lộ thông tin nhạy cảm trên màn hình (token, email cá nhân, tab trình duyệt khác).

## 5. Việc tôi không thể làm thay

Giọng thuyết minh, quay màn hình, tải lên YouTube. Nếu khi chạy thử một cấu hình rút gọn cho kết quả khác dự đoán (ví dụ Stress không gãy ở ramp 180 s), hãy cho tôi biết, tôi sẽ chỉnh lại tham số hoặc kịch bản.
