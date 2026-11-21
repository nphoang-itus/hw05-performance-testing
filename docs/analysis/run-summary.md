# Tổng hợp các lần chạy chính thức (2.2), 21/11/2026

Mỗi lần chạy: `scripts/run-test.sh` (restart backend + seed lại + monitor mỗi giây + JMeter CLI + HTML report). Số liệu tính từ `.jtl` thô bằng `scripts/analyze_jtl.py` (kết quả đầy đủ ở `results/<scenario>/run-1/analysis.txt`). Mỗi kịch bản **chạy một lần**.

Môi trường: MacBook Pro 14" (M4, 10 core, 16 GB), macOS 27.2.1, hostname `SUPAR-Mega-Ukulele.local` (`evidence/hardware/fastfetch.txt`). **JMeter và backend chạy cùng một máy**, JMeter `-Xms1g -Xmx4g`, mô hình closed. Trước các lần chạy RAM đã dùng 13.8/16 GiB, swap 6.25/7 GiB; `memory_pressure` báo 46% còn trống.

Vệ sinh giữa các lần chạy (và bước reset lockout): `prepare-run.sh` restart backend (reseed DB, xoá lockout/giỏ hàng/đơn hàng), seed lại 500 sản phẩm + 2,020 user, chờ `node` rảnh (CPU 0%) rồi mới chạy. Chạy tuần tự từng plan, không chạy song song.

## 1. Kết quả

| | Load | Spike | Stress | Endurance |
|---|---|---|---|---|
| Tải | 100 thread, think 1–3 s | nền 50 thread + burst 2,500 thread (think 0.1–0.4 s) vào giây 60 | 0 → 3,000 thread trong 600 s, giữ tới 720 s, think 0.1–0.4 s | 1,200 thread, ramp 60 s, giữ 12 phút, think 0.1–0.4 s |
| Tổng mẫu | 16,425 | ≈ 1.09 triệu | 3,978,219 | 3,542,470 |
| Throughput | **50 req/s** | trước 54 → trong ≈ 8,460 → sau 24 | tăng tuyến tính tới ~7,700, bình nguyên 7,900–8,200, sau gãy ~6,200 | **4,740 req/s** ổn định |
| p95 | 3 ms (≤ 4 ms mọi label) | trước 2 ms → trong 110 ms → sau 3 ms | 3–5 ms tới ~1,500 thread, knee ~2,100 thread, ≥ 500 ms từ ~giây 570, ~1 s ở giây 630+ | 2–3 ms (một bucket 8 ms) |
| Lỗi | 0 | **6,950 (≈ 0.68%)** | **26,427 (0.66%)**, từ giây 623 | 0 |
| `node` CPU tối đa | 5.9% | ~72% | 80% | 50.7% |
| `node` RSS tối đa (`ps`) | 110 MB | 225 MB | **462 MB** (364 MB cuối tải) | 194 MB |
| Phán quyết D7 (chỉ Load phán PASS/FAIL) | **PASS** | mô tả | mô tả | mô tả |

- **Lockout probe** chạy trong cả 4 plan, mỗi lần đúng 401 → 401 → 403 → 403.
- **Hồi phục:** sau Spike, nhóm nền về p95 2–3 ms ngay. Sau Stress, canary 20 thread (890 mẫu) cho p95 = 3 ms, 0 lỗi.
- **Max stable RPS** (trước knee của Stress): ≈ 7,700 req/s ở ~2,100 thread. Endurance chạy ở 4,740 req/s (≈ 62% mức đó, thấp hơn mục tiêu 70% vì số thread được ước lượng, chưa đo).
- **Kết nối:** mẫu có `Connect > 0` ≈ 0.1–0.3% ở mọi lần chạy (Load 1.7%), `TIME_WAIT` bằng 0. `netstat -s`: `listen queue overflow` = 0 trước và sau Stress.

## 2. Lỗi trong Spike và Stress

Toàn bộ lỗi là `java.net.SocketException`: `Connection reset by peer` (~90%), `Connection reset`, `Broken pipe`. Không có lỗi nào có mã HTTP. Mỗi lỗi mất ≤ 42 ms. Chúng dồn thành cụm vài giây (Spike: giây 119–128 và 180–188; Stress: giây 620–660 và 690–720). Ở Stress, login chịu 77% số lỗi (≈ 15% request login).

**Chưa xác định nguyên nhân.** Dữ kiện: backend không ghi log lỗi và không restart, `listen queue overflow` = 0, CPU `node` ở 65–80%. Ở Stress, lỗi bắt đầu khi RSS `node` vượt ~300 MB và đã giữ 3,000 thread trong hơn 20 giây, nhưng đây mới là tương quan. Probe giữ 3,000 thread chỉ 30 s không có lỗi nào. Để kết luận cần đo thêm (profile `node`, theo dõi event loop lag, thử chạy JMeter từ máy khác).

## 3. Điểm cần ghi vào báo cáo

- "Điểm gãy" của Stress là: knee của latency (~2,100 thread), bình nguyên throughput (~8,000 req/s), rồi suy giảm (p95 ≥ 500 ms, lỗi reset, throughput giảm ~25%) khi giữ 3,000 thread.
- Load chỉ dùng ~0.6% công suất đo được; kết quả PASS là tầm thường. Đây là tải "dự kiến", không phải tải tối đa.
- Endurance 12 phút ở 4,740 req/s: RSS tăng nhẹ 174 → 194 MB (tương quan với giỏ hàng nằm trong RAM) nhưng 12 phút chưa đủ để kết luận có rò rỉ bộ nhớ. Vài đợt chậm ngắn không giải thích được (p99 360 ms ở giây ~300, 79 ms ở ~540).
- Hạn chế: mỗi kịch bản một lần chạy, cùng một máy, closed model (coordinated omission), dữ liệu tổng hợp, SUT reseed khi restart.

## 4. Chưa làm

- Screenshot JMeter cùng resource monitor khi chạy, và screenshot `fastfetch` (cần bạn chụp). Chưa có video demo.
- Chưa mở `.jmx` trong JMeter GUI để chụp listener (Summary Report/Aggregate Report/View Results Tree) từ file `.jtl`.
- `.jtl` thô của Spike/Stress/Endurance (176 MB, 400 MB+, 350 MB) vượt giới hạn 100 MB của GitHub, nên repo chứa bản `results.jtl.gz`. Bản raw nằm ở local (đã `.gitignore`).
