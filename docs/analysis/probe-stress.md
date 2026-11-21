# Chạy thăm dò Stress (D15), 20/11/2026

> **Cập nhật 21/11:** các cột CPU (`node`, `java`) của hai lần probe này do monitor v1 ghi và **đo thấp** khoảng 35–50% ở tải nặng (xem `docs/analysis/run-summary.md` §2). Các nhận định về CPU bên dưới ("`node` chỉ 73–77%", "chưa chạm 100% một core") **không còn đúng**: ở bình nguyên `node` dùng ~1.0–1.4 core. Số liệu throughput/latency/lỗi từ `.jtl` và RSS không bị ảnh hưởng.

Mục đích: biết điểm gãy của máy này trước khi chốt tham số. **Không phải deliverable.** `.jtl` thô nằm ở `results/probe/` (không đưa vào git vì nặng, 62 MB và 400 MB). Số liệu từng 30 s: `docs/analysis/probe/run-{1,2}-30s.csv`. Lệnh chạy: `scripts/run-test.sh` (restart + seed trước mỗi lần, monitor CPU/RSS mỗi giây, JMeter CLI).

Môi trường: Apple M4 10 core 16 GB; **JMeter và backend chạy cùng máy**; JMeter `-Xms1g -Xmx4g`; Stress plan, think time 0.1–0.4 s (trung bình 0.25 s), mô hình closed.

## 1. Hai lần chạy

| | Run 1 | Run 2 |
|---|---|---|
| Thread | 0 → 600 trong 300 s, giữ tới 330 s | 0 → 3,000 trong 450 s, giữ tới 480 s |
| Tổng mẫu | 426,780 | 2,719,993 |
| Lỗi | **0** | **0** |
| Throughput đỉnh | ≈ 2,340 req/s | ≈ 9,000 req/s (ổn định 390–480 s: **9,010**) |
| p95 (mỗi 30 s) | 2 ms (một bucket 11 ms) | 2–5 ms đến ~1,800 thread (trừ một bucket 25 ms ở t = 90 s), rồi 62–122 ms từ ~2,000 thread |
| `node` CPU tối đa | ~31% (đo thấp, xem cập nhật) | ~77% (đo thấp, xem cập nhật) |
| `java` CPU tối đa | ~70% (đo thấp) | ~105% (đo thấp) |
| `node` RSS tối đa (`ps`) | 126 MB | 263 MB |
| `TIME_WAIT` | 0 | 0 |
| Mẫu có `Connect > 0` | 0.1–0.9% | 0.1–0.8% |

## 2. Điều quan sát được (Run 2)

| Giai đoạn | Thread | req/s | p50 | p95 | Nhận xét |
|---|---|---|---|---|---|
| Tuyến tính | 200 → ~1,800 | 400 → 6,700 | 1 ms | 2–5 ms | Throughput tăng đúng tỷ lệ số thread (Little's Law) |
| **Knee** | **~2,000** (t ≈ 270 s) | **~6,800** | 2 ms | **104 ms** | p95 nhảy khoảng 20 lần trong một bucket |
| Bão hoà | 2,400 → 3,000 | 8,400 → **9,000** (phẳng) | 12 → 68 ms | 68 → 122 ms | Thêm thread **không** thêm throughput, chỉ thêm latency |
| Hồi phục | canary 20 thread sau khi hạ tải | — | — | **2 ms** (186 mẫu) | Hồi phục ngay, không để lại hậu quả |

Kiểm tra bằng Little's Law ở đỉnh: 3,000 thread / 9,000 req/s ≈ 0.33 s mỗi chu kỳ = think 0.25 s + response ≈ 0.08 s. Khớp với p50 đo được (58–68 ms).

## 3. Kết luận, và những điều chưa thể kết luận

- **Backend nhanh hơn nhiều so với seminar** (seminar: bão hoà ≈ 86 req/s với 300 thread, p95 3.6 s; ở đây 9,000 req/s với p95 ≈ 100 ms). Không nên lấy số seminar để kỳ vọng. Chưa rõ nguyên nhân khác biệt (máy, dữ liệu 1,000 user/3,000 sản phẩm, có hay không think time, chế độ ghi SQLite); không suy đoán.
- **SLO p95 < 500 ms và lỗi < 1% không bị vi phạm ở bất kỳ mức nào** (p95 cao nhất ≈ 122 ms, 0 lỗi, kể cả ở 3,000 thread). "Điểm gãy" ở đây là **knee của latency và bình nguyên của throughput**, không phải vi phạm SLO. Báo cáo phải nói rõ như vậy.
- **Điều gì giới hạn throughput 9,000 req/s?** Chưa xác định. (Đã sửa 21/11: với monitor CPU đã hiệu chuẩn, `node` dùng ~1.0–1.4 core ở bình nguyên, `java` ~1.3–2 core, trên máy 10 core, phù hợp với việc `node` bão hoà, nhưng vẫn chưa phải bằng chứng nhân quả.) Muốn tách phải đo thêm (ví dụ profile `node`, hoặc chạy JMeter từ máy khác).
- **Chưa tìm được điều kiện gây lỗi.** Trong giới hạn của một máy, 3,000 thread chưa làm backend trả lỗi. Báo cáo nên ghi: "không thấy lỗi tới 3,000 VU; throughput bão hoà ~9k req/s".
- **Hiện tượng cần theo dõi:** có những đợt chậm ngắn mà tải chưa giải thích được: Run 1 ở t ≈ 180 s (max 217 ms, p99 107 ms), Run 2 ở t ≈ 90 s (800 thread: p99 253 ms, max 512 ms) và t ≈ 270 s (max 1.3 s). Ở Run 1 mọi label cùng đạt max ≈ 210 ms, giống một khoảng dừng chung (GC hoặc hệ điều hành) hơn là lỗi một endpoint. Chưa kiểm chứng.
- **RSS của `node`** tăng từ 136 lên 263 MB trong 8 phút dưới tải (giỏ hàng nằm trong RAM, bảng `orders` lớn dần), sát ngưỡng 300 MB đã đặt ở D7. Cần xem ở Endurance. Lưu ý macOS nén bộ nhớ nên RSS dao động, nên monitor ghi cả `top` và `ps`.
- Thay đổi so với ghi nhận cũ (D17): ở tải duy trì, chỉ 0.1–0.9% mẫu mở kết nối mới và `TIME_WAIT` bằng 0. Con số 20–28% đo trước đây xảy ra ở các lần chạy nhỏ vài giây (thread liên tục khởi động), nên không đại diện cho tải thật.

## 4. Hệ quả cho thiết kế (đã duyệt)

| Plan | Hiện tại (D3/D5/§3) | Vấn đề | Đề xuất |
|---|---|---|---|
| **Stress** | 600 thread, ramp 600 s | Mới đi hết 7% công suất, chưa tới knee | **3,000 thread**, ramp **600 s**, giữ 120 s (tổng 720 s), think 0.1–0.4 s. Knee dự kiến ở ~2,000 thread (t ≈ 400 s) |
| **Spike** | nền 50 + burst 500 (think 1–3 s ≈ +250 req/s) | Chỉ ≈ 3% công suất, gần như chắc chắn không thấy gì | Giữ nền 50 thread; burst **2,500 thread, think 0.1–0.4 s** trong 10 s (tải đề nghị ≈ 10,000 req/s, vượt bình nguyên 9,000) để thấy tăng latency và hồi phục |
| **Endurance** | tải ≈ 70% max stable, think 1–3 s | Với think 1–3 s, 4,800 req/s cần ~9,600 thread: không khả thi | Dùng think 0.1–0.4 s. "Max stable" = ~6,800 req/s (trước knee), 70% ≈ 4,800 req/s ≈ **1,200 thread**, ramp 60 s, giữ **12 phút** |
| **Load** | 100 thread, think 1–3 s (≈ 50 req/s) | Chỉ 0.5% công suất, sẽ pass tầm thường | Giữ 100 thread (khối lượng thực tế, gần SLO 20–40 req/s của seminar). Báo cáo nói rõ đây là tải "dự kiến", không phải tải tối đa |

**Trạng thái:** đã được duyệt và áp dụng (`docs/test-design.md` §8, `gen_jmx.py` sinh lại các `.jmx`, thêm plan Endurance).
