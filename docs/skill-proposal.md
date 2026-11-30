# Đề xuất Agent Skill `perf-testing` (bản đã tự review)

Yêu cầu đề (§7, 10đ): skill áp dụng workflow performance testing + phân tích log, dùng lại cho endpoint khác; nộp kèm video demo end-to-end trên **một endpoint group hoàn chỉnh**. Đề cũng khuyến khích skill tự động hóa việc **ghi AI log/audit** (§2).

## 1. Kết quả tự review bản đề xuất đầu

| # | Vấn đề tìm thấy | Kiểm chứng | Sửa |
|---|---|---|---|
| R1 | Tôi hiểu "endpoint group" là một workflow (phương án C). Sai: đề §5 định nghĩa **3 group**: read-heavy, auth-heavy, transactional | Đề §5 và §7 | Demo skill trên **một group trọn vẹn** (từ mô tả → plan → chạy → phân tích), không phải một workflow khác. Tránh luôn rủi ro trùng workflow với thành viên khác |
| R2 | Đề xuất mô tả endpoint bằng YAML | `python3 -c "import yaml"` → `ModuleNotFoundError` | Dùng **JSON** (thư viện chuẩn), không phụ thuộc cài thêm |
| R3 | Bỏ sót ghi AI log/audit | Đề §2: khuyến khích skill tự động hóa việc ghi log | Thêm bước cuối: `ailog.py` + hàng audit |
| R4 | Định copy script vào thư mục skill, tạo hai bản dễ lệch nhau | — | Script chuẩn giữ ở `scripts/` (docs hiện tại đã trỏ vào đó). Skill chỉ chứa `SKILL.md`, `reference/`, `templates/` và `bootstrap.sh` (copy script sang dự án mới) |
| R5 | Rủi ro refactor `gen_jmx.py` làm đổi plan đã dùng để chạy | Chạy lại `python3 scripts/gen_jmx.py` rồi `git status testplans`: **không có thay đổi** (sinh ra xác định) | Lấy làm **bài kiểm thử chấp nhận**: sau refactor, plan sinh từ JSON phải khớp từng byte với 4 file `.jmx` đã commit |

## 2. Cấu trúc

```
.claude/skills/perf-testing/
  SKILL.md                       # frontmatter (name, description), 7 bước, quy tắc
  reference/
    scenarios.md                 # Load/Stress/Spike/Endurance: mục đích, tham số mặc định, cách chọn
    analysis-rules.md            # luật đọc log, rút từ Task 2 (M1–M9)
  templates/endpoint-group.json  # mẫu mô tả group: bước, method, path, body, biến trích, assert, CSV
  bootstrap.sh                   # copy scripts/ vào dự án mới
scripts/                         # chuẩn, dùng chung: gen_jmx, seed_data, prepare-run, run-test,
                                 #   monitor, analyze_jtl, perf_gate, ailog
```

## 3. Quy trình 7 bước

1. **Phân tích endpoint:** đọc mã SUT, phân loại group, ghi bẫy (lockout, 200 khi không tồn tại, tin dữ liệu client…).
2. **Mô tả group** vào `endpoint-group.json`. `gen_jmx.py` và `seed_data.py` đọc file này thay cho workflow viết cứng.
3. **Seed + CSV** từ trạng thái server thật (id, tên, giá đọc lại sau khi seed).
4. **Sinh plan** `{StudentID}_{Type}_{date}.jmx`, mỗi plan một listener khác nhau.
5. **Chạy + thu bằng chứng:** restart backend (reset lockout/DB), monitor CPU/RSS, JMeter CLI `-e -o`, screenshot.
6. **Phân tích từ `.jtl` thô** theo `analysis-rules.md`:
   - tính percentile từ cột `elapsed`, không tin bảng HTML report (Stress p95: report 1.000 ms, thô 169 ms);
   - đọc chuỗi theo bucket thời gian, không chỉ số tổng (4,9k req/s trung bình che plateau 8,1–8,6k);
   - kiểm tra probe/canary chạy lúc nào;
   - phân loại lỗi (`SocketException` hay HTTP 5xx);
   - lặp ≥ 3 lần trước khi đặt SLO (Spike: 6.950 lỗi so với 229);
   - mỗi giả thuyết nguyên nhân kèm phép thử, không ghi "tin cậy cao" khi chưa đo;
   - đọc mã SUT trước khi tin mô tả cài đặt của AI.
7. **Ghi AI log + audit:** `python3 scripts/ailog.py`, thêm hàng audit, cập nhật thống kê.

## 4. Kiểm thử skill (acceptance)

- **T1:** sinh lại 4 plan EShop từ JSON, khớp từng byte với `testplans/*.jmx` đã commit.
- **T2:** sinh plan cho một group mới (read-heavy, từ JSON khác) và mở được bằng JMeter CLI (`-n`, chạy ngắn 30 s).
- **T3:** chạy `analyze_jtl.py` và `perf_gate.py` trên `.jtl` thật cho kết quả như đã ghi trong `docs/`.

## 5. Demo video (phần của bạn)

Đề xuất demo **group read-heavy** (`GET /api/products?search=` + `GET /api/products/:id`): không có lockout, không cần login, chạy Load ~3 phút, rồi phân tích bằng skill và chỉ ra ít nhất một luật trong `analysis-rules.md` bắt được lỗi đọc số. Transactional là phương án dự phòng. Kịch bản quay (không phải lời thuyết minh) sẽ ở `docs/skill-demo-full-script.md`; giọng thuyết minh là của bạn.

## 6. Giới hạn cần nói thật

- Skill được kiểm thử trên SUT này; chưa chạy trên SUT khác.
- Chưa hỗ trợ k6 (bonus), chỉ JMeter.
- Luật phân tích rút từ một đợt đo trên một máy, cần hiệu chỉnh khi dùng ở môi trường khác.
