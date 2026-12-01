# Tổng hợp các lần chạy chính thức (2.2), 21/11/2026

Mỗi lần chạy: `scripts/run-test.sh` (restart backend + seed lại + monitor mỗi giây + JMeter CLI + HTML report). Số liệu tính từ `.jtl` thô bằng `scripts/analyze_jtl.py` (kết quả đầy đủ ở `results/<scenario>/run-N/analysis.txt`).

Môi trường: MacBook Pro 14" (M4, 10 core, 16 GB), macOS 27.2.1, hostname `SUPAR-Mega-Ukulele.local` (`evidence/hardware/fastfetch.txt`). **JMeter và backend chạy cùng một máy**, JMeter `-Xms1g -Xmx4g`, mô hình closed. Trước các lần chạy RAM đã dùng 13.8/16 GiB, swap 6.25/7 GiB; `memory_pressure` báo 46% còn trống. Các lần có chụp màn hình còn chạy thêm cửa sổ iTerm2 và `htop`, ảnh hưởng rất nhỏ.

Vệ sinh giữa các lần chạy (và bước reset lockout): `prepare-run.sh` restart backend (reseed DB, xoá lockout/giỏ hàng/đơn hàng), seed lại 500 sản phẩm + 2,020 user, chờ `node` rảnh rồi mới chạy. Chạy tuần tự từng plan, không chạy song song.

## 1. Kết quả theo kịch bản (mọi lần chạy)

`run-1` là lần chạy chính thức đầu tiên. `run-2`, `run-3` là các lần lặp (dùng để chụp màn hình), cho thấy mức dao động giữa các lần chạy.

| | Load | Spike | Stress | Endurance |
|---|---|---|---|---|
| Tải | 100 thread, think 1–3 s | nền 50 thread + burst 2,500 thread (think 0.1–0.4 s) vào giây 60 | 0 → 3,000 thread trong 600 s, giữ tới 720 s, think 0.1–0.4 s | 1,200 thread, ramp 60 s, giữ 12 phút, think 0.1–0.4 s |
| Số lần chạy | 3 | 2 | 3 | 2 |
| Throughput | 49.5, 49.5, 49.7 req/s | trong burst: 8,458 / 8,974 req/s | bình nguyên (giây 480–570): 8,132 / 8,646 / 8,611 req/s | 4,721 / 4,741 req/s |
| p95 | 3 ms (mọi lần) | trong burst: 110 / 76 ms; trước và sau: 2–3 ms | p95 ≥ 500 ms đầu tiên ở giây 570 / 460 / 570 | 2 ms (mọi lần) |
| Lỗi | 0 (mọi lần) | **6,950 (0.64%)** / **229 (0.02%)** | **26,427 (0.66%) / 49,947 (1.18%) / 37,297 (0.94%)** | 0 (mọi lần) |
| Lỗi đầu tiên | — | giây ~119 / ~180 | giây 623 / 612 / 589 | — |
| Phán quyết D7 (chỉ Load phán PASS/FAIL) | **PASS** (3/3) | mô tả | mô tả | mô tả |

- **Lockout probe** chạy trong mọi lần chạy của cả 4 plan: đúng 401 → 401 → 403 → 403.
- **Hồi phục:** sau Spike, nhóm nền về p95 2–3 ms ngay. Sau Stress, canary 20 thread cho p95 = 3 ms, 0 lỗi (cả 3 lần).
- **Max stable RPS** (trước knee của Stress): ≈ 7,700 req/s ở ~2,100 thread (từ run-1). Endurance chạy ở ~4,730 req/s (≈ 61% mức đó, thấp hơn mục tiêu 70% vì số thread được ước lượng, chưa đo).
- **Kết nối:** mẫu có `Connect > 0` ≈ 0.1–0.3% ở các lần chạy nặng (Load 1.7%), `TIME_WAIT` bằng 0. `netstat -s`: `listen queue overflow` = 0 trước và sau Stress run-1.

## 2. Tài nguyên (đọc kỹ, có một lỗi đo đã được sửa)

**Monitor CPU ban đầu đo thấp.** Phiên bản đầu của `scripts/monitor.py` lấy CPU từ mẫu thứ hai của `top -l 2 -s 1`. Hiệu chuẩn ngày 21/11 (`docs/analysis/probe/cpu-calibration-2000vu.csv`) cho thấy ở tải nặng nó đọc thấp khoảng 35–50% (`top -l 2 -s 1` ≈ 67%, `top -l 3 -s 2` ≈ 106%, tăng CPU time thực ≈ 105–137%). Monitor đã được sửa để tính từ chênh lệch CPU time tích luỹ và khớp với `top -s 2`.

- **Các cột `node_cpu` và `java_cpu` trong `resources.csv` của các lần chạy trước khi sửa (probe, Load run-1/2, Spike run-1/2, Stress run-1/2, Endurance run-1/2) không đáng tin.** Cột RSS và mọi số liệu từ `.jtl` không bị ảnh hưởng. Các con số "`node` CPU tối đa 72–80%" đã ghi ở các bản trước là sai (thấp).
- **Số CPU đáng tin duy nhất ở tải bão hoà** đến từ Stress run-3 (monitor đã sửa), giây 480–720: `node` trung bình **101%** (tối đa 140%) của một core, `java` trung bình **129%** (tối đa 211%), trên máy 10 core. `htop` ở Spike run-2 (ảnh `spike-t140s.png`) cũng cho `node` ≈ 128%, `java` ≈ 155%.
- **Diễn giải thận trọng:** `node` dùng ~1.0–1.4 core khi throughput chạm bình nguyên ~8,000–8,600 req/s, phù hợp với việc event loop của `node` (cùng thread pool của SQLite) là nút cổ chai. Đây vẫn chỉ là giả thuyết: JMeter cũng dùng 1.3–2 core và chưa tách được ảnh hưởng của loopback.
- **RSS `node` (đáng tin):** Load 110–132 MB; Spike 225 MB; Endurance run-2 149 → 193 MB, run-1 khoảng 157 → 194 MB (tối đa; cả hai không đơn điệu); Stress **462 / 303 / 560 MB** (run-1/2/3), tăng dần theo tải và không về mức đầu ngay sau khi hạ tải.

## 3. Lỗi trong Spike và Stress

Toàn bộ lỗi là `java.net.SocketException`: `Connection reset by peer` (69–96% tuỳ lần chạy), `Connection reset`, `Broken pipe`. Không có lỗi nào có mã HTTP. Mỗi lỗi mất ≤ 42 ms. Chúng dồn thành cụm vài giây. Ở Stress, login chịu 74–82% số lỗi (run-3: 74%) (≈ 15% request login ở đoạn gãy).

**Điều đã lặp lại ổn định ở cả 3 lần Stress:** lỗi bắt đầu ở giây 589–623, tức đúng lúc ramp chạm 3,000 thread (ramp 600 s); p95 ≥ 500 ms từ giây 460–570; throughput bình nguyên 8.1–8.6k req/s; canary hồi phục ngay. **Điều dao động mạnh:** tỷ lệ lỗi (0.66–1.18%) và số lỗi của Spike (229 so với 6,950, gấp 30 lần).

**Nguyên nhân chưa xác định.** Giả thuyết "lỗi bắt đầu khi RSS `node` vượt ~300 MB" **không được ủng hộ**: tỷ lệ lỗi của ba lần gần nhau (0.66–1.18%) trong khi RSS tối đa chênh nhau gần gấp đôi (303–560 MB), và run-2 có nhiều lỗi nhất với RSS thấp nhất. Dữ kiện còn lại: backend không ghi log lỗi và không restart, `listen queue overflow` = 0, lỗi bắt đầu quanh lúc đạt 3,000 kết nối đồng thời. Chưa đo được: số kết nối mở của `node`, event loop lag, giới hạn kết nối của hệ điều hành. Để kết luận cần đo thêm.

## 4. Điểm cần ghi vào báo cáo

- "Điểm gãy" của Stress: knee của latency (~2,100 thread, ~7,700 req/s), bình nguyên throughput ~8,000–8,600 req/s, rồi suy giảm khi giữ 3,000 thread (p95 tới ~1 s, lỗi reset 0.66–1.18%, throughput giảm ~25%).
- Load chỉ dùng ~0.6% công suất đo được; kết quả PASS là tầm thường, đây là tải "dự kiến", không phải tải tối đa.
- Endurance 12 phút ở ~4,730 req/s: RSS tăng 149 → 193 MB ở run-2 và ~157 → 194 MB ở run-1 (tương quan với giỏ hàng nằm trong RAM) nhưng 12 phút chưa đủ để kết luận rò rỉ bộ nhớ.
- Có những đợt chậm ngắn chưa giải thích được (p99 vài trăm ms trong một bucket, mọi label cùng chậm).
- Hạn chế: 2–3 lần chạy mỗi kịch bản, cùng một máy, closed model (coordinated omission), dữ liệu tổng hợp, SUT reseed khi restart.

## 5. Bằng chứng màn hình (`evidence/screenshots/`)

Mỗi ảnh là toàn màn hình, trái: log JMeter (summariser mỗi 30 s), phải: `htop` chỉ gồm `node` và `java` cùng thanh CPU/RAM toàn máy. Ảnh được chụp tự động bằng `screencapture` ở các mốc thời gian (hậu tố `tNNNs` = giây kể từ lúc bắt đầu).

| Tiền tố | Lần chạy | Mốc chụp |
|---|---|---|
| `load-*` | Load run-3 | 90, 180, 270 s, khi kết thúc |
| `spike-*` | Spike run-2 | 40 (trước), 100, 140, 180 (trong burst), 260 s (sau), khi kết thúc |
| `stress-*` | Stress run-2 | 120, 300, 420, 770 s (canary), khi kết thúc. Hai ảnh t560 và t700 đã bị loại vì chụp nhầm cửa sổ cũ |
| `stress-run3-*` | Stress run-3 | 240, 420, 540, 600, 630, 650, 680, 740 (đang gãy), 780 s (canary), khi kết thúc |
| `endurance-*` | Endurance run-2 | 120, 400, 740 s, khi kết thúc |

Mỗi ảnh đã được kiểm tra bằng OCR (số `Active` và lỗi trong log khớp với mô hình tải của plan). Ảnh `stress-run3-t650s/t680s/t740s` là các khung hình đang gãy tốt nhất (bộ đếm lỗi 0.19% → 0.41% → 0.94%).

### Ảnh 3 loại listener (JMeter GUI, dữ liệu thật từ `.jtl`)

| Ảnh | Plan mở trong GUI | Dữ liệu nạp qua Browse |
|---|---|---|
| `listener-1-summary-report-load.png` | Load (Summary Report) | `results/load/run-1/results.jtl` (toàn bộ, 16,425 samples, 0.00% lỗi) |
| `listener-2-aggregate-report-stress.png` | Stress (Aggregate Report) | **Lát cắt 620–660 s** của `results/stress/run-1/results.jtl` (279,294 samples, lỗi 7.91%; riêng login 32.19%). File gốc 600 MB quá nặng cho GUI, nên cột Throughput/lỗi của ảnh này là của cửa sổ 40 s ở đỉnh tải, **không** phải toàn run (toàn run: 0.66–1.18%). Lát cắt lưu ở `results/probe/stress-run1-620-660s.jtl` (gitignored) |
| `listener-3-view-results-tree-spike.png` | Spike (View Results Tree, errors only) | `results/spike/run-1-errors.jtl`; mẫu đang chọn: `SPIKE 01 POST /api/login`, `Connection reset by peer` |

Ảnh `fastfetch`: `evidence/hardware/fastfetch-screenshot.png` (kèm `fastfetch.txt`, `hostname.txt`). Các file `.jmx` không bị lưu lại sau khi mở (chọn *No* ở hộp thoại Save).

## 6. Chưa làm

- Video demo test: đã quay, https://youtu.be/pHvcusCc0Z8 (sinh viên báo). Video demo Agent Skill: đã quay, https://youtu.be/Ol-nkiwkq5A (sinh viên báo).
- `.jtl` thô của Spike/Stress/Endurance run-1 (176 MB, 400 MB+, 350 MB) vượt giới hạn 100 MB của GitHub nên repo chứa `results.jtl.gz`. Các lần lặp (run-2, run-3) chỉ lưu report, `resources.csv` và `analysis.txt` trong git để tránh phình repo; `.jtl` của chúng nằm ở local.
