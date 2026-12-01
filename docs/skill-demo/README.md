# Demo Agent Skill `perf-testing`: nhóm read-heavy

Plan sinh từ `.claude/skills/perf-testing/templates/read-heavy.json` bằng
`python3 scripts/gen_jmx.py --spec .claude/skills/perf-testing/templates/read-heavy.json --out docs/skill-demo`.
Nhóm này gồm 4 request: `GET /api/products?search=`, `GET /api/products/:id` (hai lần), không login, không lockout probe.

## 1. Kiểm thử skill

| Kiểm thử | Kết quả |
|---|---|
| T1: sinh lại 4 plan EShop đầy đủ từ `eshop-full-workflow.json` | `cmp` với `testplans/*.jmx`: **khớp từng byte** cả 4 file |
| T2: sinh plan read-heavy, smoke 20 s (20 thread) | 166 mẫu, 0 lỗi, mở và chạy được bằng JMeter CLI |
| T3: `bootstrap.sh` sang thư mục mới, sinh lại plan read-heavy | Giống hệt plan trong repo |
| T4: demo Load thật 3 phút (`results/load-run-1`) | Xem §2 |

## 2. Kết quả Load run-1 (100 thread, ramp 30 s, 180 s, think 1-3 s, 1 lần chạy)

Cửa sổ ổn định 40-178 s (`analyze_jtl.py --from 40 --to 190`):

| Label | n | p95 (ms) | p99 (ms) | Lỗi |
|---|---|---|---|---|
| 01 GET /api/products?search= | 1.728 | 2 | 5 | 0 |
| 02 GET /api/products/:id | 1.724 | 2 | 5 | 0 |
| 03 GET /api/products?search= (2) | 1.727 | 2 | 4 | 0 |
| 04 GET /api/products/:id (2) | 1.732 | 2 | 3 | 0 |
| Toàn bộ (cả run) | 8.189 | 2 | 4 | 0 (0,00%) |

Throughput ≈ 50 req/s trong cửa sổ ổn định. Tài nguyên: node CPU trung bình 4,0% (max 11%), RSS 70 → 120 MB (cuối 76 MB). SLO D7 (p95 < 500 ms, lỗi < 1%): **PASS**.

Đây chỉ là **một** lần chạy (rule 5), nên chưa kết luận về độ ổn định. Tải này thấp nên không cho thấy điểm gãy của nhóm đọc; tìm knee cần Stress.

## 3. Áp dụng luật phân tích: rule 1 (percentile thô và báo cáo)

So `report/statistics.json` với percentile tính chính xác từ `results.jtl`:

| | median | p90 | p95 | p99 |
|---|---|---|---|---|
| Tính từ `.jtl` | 1 | 2 | 2 | 4 |
| HTML report | 1,0 | 2,0 | 2,0 | 4,0 |

Ở lần chạy này **không có chênh lệch**. Chênh lệch đã quan sát ở Stress run-1 (p95: 1.000 so với 169 ms) và Endurance (p99: 2 so với 9 ms) xuất hiện ở các run lớn, nên luật vẫn đáng kiểm tra nhưng demo này không tái hiện được lỗi. Nguyên nhân chênh lệch chưa được tra cứu.

Kiểm tra lại ngày 30/11/2026 bằng `python3 scripts/demo_helpers.py percentiles <run-dir>`:

| Run | Nguồn | median | p90 | p95 | p99 |
|---|---|---|---|---|---|
| read-heavy Load 2 phút (5.474 mẫu, `results/load-run-2min/`, chạy tập dượt 30/11/2026 trước khi quay video) | tính từ `.jtl` / HTML report | 1 / 1,0 | 2 / 2,0 | 3 / 3,0 | 5 / 5,0 |
| EShop Stress run-2 (4.235.055 mẫu) | tính từ `.jtl` | 21 | 100 | 132 | 298 |
| EShop Stress run-2 | HTML report | 65,0 | 119,0 | 131,0 | 156,0 |

Chênh lệch tái hiện ở run lớn (median 21 so với 65, p99 298 so với 156) và không xuất hiện ở run nhẹ. Nguyên nhân vẫn chưa xác định.

## 4. Giới hạn

- Chỉ chạy Load cho nhóm read-heavy; plan Stress/Spike/Endurance của nhóm được sinh ra nhưng **chưa chạy**.
- Skill mới kiểm thử trên SUT EShop, chỉ JMeter.
- `seed_data.py` vẫn dành riêng cho EShop (dữ liệu của SUT khác phải tự viết).

Dữ liệu thô của lần chạy 2 phút (`results.jtl`, `resources.csv`, `cmd.txt`, `report/statistics.json`) nằm ở `docs/skill-demo/results/load-run-2min/`, để các con số 5.474 mẫu / p95 3 ms / `perf_gate` PASS kiểm lại được từ repo (`python3 scripts/perf_gate.py docs/skill-demo/results/load-run-1 docs/skill-demo/results/load-run-2min`). Đây là lần chạy tập dượt; video demo do sinh viên quay có thể dùng lần chạy khác.
