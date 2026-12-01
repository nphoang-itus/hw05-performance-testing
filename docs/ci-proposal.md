# Task 3 — Continuous Performance Testing cho EShop SUT

Mục tiêu: theo dõi commit của SUT (`eshop-sut-fithcmus`), quyết định có chạy perf test hay không, và cờ hóa hồi quy **p95**. Mọi ngưỡng bên dưới được chọn từ số đo thật trong `results/` (xem §3), không phải số đoán.

## 1. Flow chart

```mermaid
flowchart TD
    A[Commit / PR vào SUT] --> B{File đổi chạm hot path?<br/>backend/server.js, database.js,<br/>package.json, package-lock.json}
    B -- Không: docs, test, README --> S[Skip perf test<br/>ghi 'skipped' vào check]
    B -- Có --> C{Loại thay đổi}
    C -- route /login /products /cart /checkout,<br/>SQL, dependency --> D[Tier 1: Load-lite]
    C -- chỉ đổi cấu hình, comment, format --> S
    D --> E[Restart backend + seed lại data<br/>scripts/prepare-run.sh<br/>reset lockout, DB sạch]
    E --> F[Chạy plan Load rút gọn 3 lần<br/>-Jduration=120 -Jramp=20]
    F --> G[Lấy median p95 mỗi label<br/>scripts/perf_gate.py]
    G --> H{p95 > max baseline x1.5, baseline+5ms<br/>hoặc error rate vượt ngưỡng?}
    H -- Không --> I[PASS: cập nhật baseline<br/>khi merge vào main]
    H -- Có, lần 1 --> J[Chạy lại 3 lần để loại nhiễu]
    J --> K{Vẫn vượt?}
    K -- Không --> I
    K -- Có --> L[FAIL: chặn merge,<br/>đính kèm report + so sánh baseline]
    N[Nightly cron / trước release] --> O[Tier 2: Stress, Spike, Endurance đầy đủ]
    O --> P{Knee, error rate,<br/>RSS drift có lệch baseline?}
    P -- Không --> Q[Ghi trend]
    P -- Có --> R[Mở issue cảnh báo,<br/>không chặn merge]
```

## 2. Quy tắc quyết định

**Có chạy hay không (cost-aware gating)**

| Điều kiện commit | Hành động | Lý do |
|---|---|---|
| Chỉ đổi `docs/`, `*.md`, test, format | Skip | Không ảnh hưởng runtime |
| Đổi `server.js`, `database.js`, `package*.json` | Tier 1 (Load-lite, ~3–4 phút) | Chứa toàn bộ hot path: login full-scan, `LIKE '%kw%'`, checkout INSERT |
| Nightly hoặc gắn tag release | Tier 2 (Stress 13 phút, Spike ~3 phút, Endurance 14 phút) | Tốn thời gian, tìm knee và rò rỉ bộ nhớ, không phù hợp chạy mỗi commit |

**Khi nào gọi là hồi quy (Tier 1)**, tính theo từng label `01`–`07` và toàn luồng, bằng median của 3 lần chạy:

- `p95_candidate > max(p95_baseline × 1.5, p95_baseline + 5 ms)`
- hoặc `error_rate > baseline + 0,5 điểm %`, hoặc `error_rate > 2 %`.

Hiện thực: `scripts/perf_gate.py <baseline-dir> <candidate-dir>` (exit 1 nếu fail).

**Tier 2 (không chặn merge, chỉ cảnh báo):** knee (số thread mà p95 vượt 100 ms) dịch xuống > 15 %, error rate Stress > 2 %, canary không hồi phục, RSS tăng > 50 % trên Endurance.

## 3. Ngưỡng được chọn từ dữ liệu thật

| Số đo | Giá trị quan sát | Hệ quả cho ngưỡng |
|---|---|---|
| Load p95 toàn luồng, 3 lần chạy (`results/load/run-1..3`) | 3, 3, 3 ms (p99: 5, 4, 4 ms; max 265, 177, 45 ms) | p95 gần như không dao động nên gate được trên p95. **Không** gate trên `max` (dao động 6×) |
| Endurance p95, 2 lần (`results/endurance/run-1..2`) | 2, 2 ms | Ổn định ở tải 1200 VU |
| Stress p95 toàn run, 3 lần | 169, 132, 209 ms | Dao động ±25 %, nên Stress chỉ cảnh báo |
| Stress p99, 3 lần | 1016, 298, 1127 ms | Dao động > 3×, **không** dùng p99 để gate Stress |
| Stress error rate, 3 lần | 0,66 %, 1,18 %, 0,94 % | Trần lỗi 2 % cho Stress |

Vì p95 baseline chỉ 3 ms (độ phân giải 1 ms), một ngưỡng thuần tỉ lệ sẽ báo động giả khi p95 nhảy 3 → 5 ms. Do đó cần sàn tuyệt đối `+5 ms`: p95 ≥ 8 ms mới gọi là hồi quy ở Load.

**Kiểm tra gate trên dữ liệu thật** (không phải hồi quy thật, chỉ để chứng minh gate phân biệt được):

```
load/run-1  vs load/run-2     -> GATE: PASS  (p95 3 vs 3)
load/run-1  vs load/run-3     -> GATE: PASS  (p95 3 vs 3)
endurance/run-2 vs stress/run-3 -> GATE: FAIL (p95 2 -> 209 ms; login error 4,69 %)
```

## 4. Workflow mẫu (GitHub Actions, đặt trong repo SUT)

```yaml
name: perf-gate
on:
  pull_request:
    paths: ['backend/server.js', 'backend/database.js', 'backend/package*.json']
  schedule: [{ cron: '0 18 * * *' }]   # nightly: Tier 2
jobs:
  load-lite:
    if: github.event_name == 'pull_request'
    runs-on: self-hosted-perf          # runner cố định, tránh nhiễu máy chia sẻ
    steps:
      - uses: actions/checkout@v4
      - run: scripts/prepare-run.sh    # restart backend, reseed (reset lockout)
      - run: |
          for i in 1 2 3; do
            jmeter -n -t testplans/23120264_Load_20261120.jmx -l cand/run-$i/results.jtl \
              -Jduration=120 -Jramp=20
            scripts/prepare-run.sh
          done
      - run: python3 scripts/perf_gate.py baseline/ cand/run-1 cand/run-2 cand/run-3   # gate dùng MEDIAN p95 / lỗi của 3 lần
      - uses: actions/upload-artifact@v4
        with: { name: perf-report, path: cand/ }
```

Chưa chạy workflow này trên GitHub Actions (SUT là repo khác và ta không sửa SUT). Phần đã kiểm chứng là script `perf_gate.py` trên dữ liệu thật ở §3, gồm chế độ nhiều candidate (median): `load/run-1` làm baseline, `load/run-2` + `load/run-3` làm candidate cho `GATE: PASS` (exit 0).

## 5. Trade-off

| Chiều | Chạy mỗi commit | Chạy theo gating (đề xuất) |
|---|---|---|
| Chi phí | ~4 phút CPU × mọi commit, kể cả commit docs | Chỉ commit chạm hot path; Stress/Endurance (~27 phút) chuyển sang nightly |
| Độ trễ phản hồi | Phát hiện sớm nhất | Lỗi chỉ ở tải cao (knee, rò RAM) bị phát hiện chậm tới nightly |
| False alarm | Cao nếu ngưỡng quá chặt: p95 3 ms nên 1 ms nhiễu = +33 % | Sàn +5 ms, median 3 lần, chạy lại khi vượt giúp giảm |
| False negative | Thấp | Load-lite 100 VU không thấy lỗi `Connection reset` (chỉ xuất hiện từ ~3000 thread), nên hồi quy ở tải cao chỉ nightly mới bắt được |

Rủi ro còn lại, nói rõ: (1) máy CI khác máy đo thì baseline phải được đo lại trên chính runner; (2) lỗi lockout/DB chưa reset sẽ gây fail giả, nên mỗi lần chạy phải restart backend; (3) ngưỡng 1,5× và +5 ms được chọn từ 3 lần Load trên một máy, nếu chưa đủ mẫu thì cần hiệu chỉnh sau vài tuần dữ liệu CI.
