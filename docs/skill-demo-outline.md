# Kịch bản quay video demo Agent Skill (nhóm read-heavy)

Đây là **dàn ý thao tác**, không phải lời thuyết minh. Giọng nói và cách diễn đạt là của bạn (đề yêu cầu tiếng Việt, tự thuyết minh). Video YouTube unlisted, ghi link vào README. Đề yêu cầu cho thấy end-to-end cách dùng skill trên một endpoint group hoàn chỉnh.

Chuẩn bị trước khi quay: đóng app không cần thiết, mở sẵn iTerm (một cửa sổ, chia đôi: trái chạy lệnh, phải `htop -p <pid node>`), JMeter GUI chưa mở, backend chưa chạy (script sẽ khởi động). Khung hình phải có **JMeter và resource monitor cùng lúc** khi chạy test.

| # | Cảnh (~thời lượng) | Thao tác | Ý cần nói (gợi ý) |
|---|---|---|---|
| 1 | Giới thiệu (~40 s) | Mở `.claude/skills/perf-testing/SKILL.md` | Skill làm gì, 7 bước, vì sao tách JSON spec |
| 2 | Phân tích group (~60 s) | Hỏi Claude: "dùng skill perf-testing phân tích nhóm read-heavy của SUT"; chỉ vào `server.js` dòng 141–166 | Search dùng `LIKE '%kw%'` full scan; id lạ trả 200 `{}` nên phải assert nội dung |
| 3 | Mô tả group (~45 s) | Mở `templates/read-heavy.json` | 4 bước, không login, `lockout:false`, assertion trên nội dung |
| 4 | Sinh plan (~45 s) | `python3 scripts/gen_jmx.py --spec .claude/skills/perf-testing/templates/read-heavy.json --out docs/skill-demo` | 4 plan, đặt tên đúng quy ước, mỗi tham số là `-J` property |
| 5 | Chứng minh tái lập (~30 s) | Chạy lệnh sinh lại EShop và `cmp` với `testplans/` | Spec JSON tái tạo đúng từng byte các plan đã nộp (T1) |
| 6 | Chạy Load (~3,5 phút) | `bash scripts/run-test.sh docs/skill-demo/23120264_Load_ReadHeavy_20261120.jmx docs/skill-demo/results/load-run-X -Jdatadir=$PWD/data -Jramp=30 -Jduration=180` | Log JMeter bên trái, htop bên phải; nói về restart backend, monitor CPU/RSS |
| 7 | Phân tích (~90 s) | `python3 scripts/analyze_jtl.py docs/skill-demo/results/load-run-X` | Đọc p95 từng label, chuỗi theo thời gian, SLO PASS/FAIL |
| 8 | Luật phân tích (~90 s) | Mở `reference/analysis-rules.md`; so `statistics.json` với số tính từ `.jtl` (xem `docs/skill-demo/README.md` §3) | Rule 1: percentile từ `elapsed` thô, không tin bảng HTML report |
| 9 | Ghi AI log (~30 s) | `python3 scripts/ailog.py` rồi mở `docs/ai-audit-report.md` | Bước 7: log và audit tự động |
| 10 | Kết (~30 s) | Mở `docs/skill-demo/README.md` | Giới hạn: mới thử trên SUT này, chỉ JMeter |

Tổng ≈ 9–10 phút, đủ cho yêu cầu ≥ 6 phút của phần demo test (video skill là một video riêng; có thể ghép nếu bạn muốn một video duy nhất).

Lưu ý khi quay:
- Chạy `run-test.sh` với thư mục kết quả **mới** (script từ chối thư mục đã có), ví dụ `load-run-2`.
- Đừng mở app khác trong lúc đo (làm lệch CPU).
- Nếu muốn rút ngắn, chạy `-Jduration=120`.
