# HW05 – Performance Testing: Checklist

> Nguồn: `2026.HW05.Performance Testing_En.pdf`. Tick `[x]` khi xong. Nộp trễ không được chấp nhận. Thiếu bất kỳ tài liệu bắt buộc nào thì bị 0 điểm.

## 0. Thông tin cá nhân (lấy từ HW04)

| Mục | Giá trị |
|---|---|
| Họ tên | Nguyễn Phúc Hoàng |
| MSSV | `23120264` |
| Lớp | CQ2023/3 |
| AI tool | Claude Code (claude-sonnet-5-5) |
| GitHub user | `nphoang-itus` |
| Repo HW05 (public) | https://github.com/nphoang-itus/hw05-performance-testing |
| Hostname máy test | `SUPAR-Mega-Ukulele.local` (kiểm tra khớp với các HW trước) |
| Máy | Apple M4, 10 core, 16 GB RAM, macOS 27.2.1 |
| SUT (local) | `../eshop-sut-fithcmus` (backend `:3000`) |
| Công cụ | Apache JMeter 5.6.3 (brew, Java 26), htop 3.5.3, fastfetch 2.71.0. k6 (bonus) chưa cài |
| Resource monitor | Activity Monitor / htop |

Tên file zip: `23120264_HW05_AI_Performance_<SelfGrade>.zip`, với `SelfGrade` là số 3 chữ số trong [000, 100], ví dụ `23120264_HW05_AI_Performance_090.zip`.

Tên test plan: `{StudentID}_{ScenarioType}_{YYYYMMDD}`
- `23120264_Load_<YYYYMMDD>.jmx`
- `23120264_Stress_<YYYYMMDD>.jmx`
- `23120264_Spike_<YYYYMMDD>.jmx`

## 1. Chuẩn bị

- [x] Cài JMeter 5.6.3 (`brew install jmeter`), `jmeter --version` chạy được. Chưa chạy thử CLI `-n -t -l -e -o` vì chưa có test plan.
- [x] Cài htop 3.5.3 (cần `sudo htop` để thấy đủ process) và fastfetch 2.71.0 cho hardware report. Activity Monitor dùng được không cần cài.
- [x] Tạo repo GitHub public cho HW05 và `git init` trong thư mục này.
- [x] Chốt **3 nhóm endpoint**: phương án A (xem `docs/endpoint-proposal.md`). Đã báo team và xác nhận không trùng.
- [x] Chốt các quyết định thiết kế (mô hình tải, workflow, think time, dữ liệu, listener…): xem `docs/test-design.md`.
- [x] Chạy backend (`bash scripts/start-sut.sh`) và smoke-test bằng `bash scripts/smoke-test.sh`. Kết quả: `docs/analysis/smoke-test.txt`.
- [x] Lưu ý: backend **reseed DB mỗi lần khởi động**. Nó reset luôn account lockout, nên dùng `bash scripts/start-sut.sh` để reset giữa các lần chạy.

## 2. Task 1 – Thiết kế và chạy test có AI hỗ trợ (Load 30đ · Stress 20đ · Spike 20đ)

### 2.1 Thiết kế
- [x] Làm việc với AI **từng bước** (phân tích workflow → chọn tham số → sinh plan → review), không dùng một prompt chung chung.
- [x] 3 test plan (Load, Stress, Spike) cùng **một workflow end-to-end**, phủ đủ 3 nhóm endpoint: **auth-heavy**, **read-heavy**, **transactional**.
- [x] AI giúp chọn tham số thực tế (think-time, ramp-up, số thread/VU) cho từng kịch bản, và giải thích ngắn gọn workflow phủ từng nhóm endpoint thế nào.
- [x] **Data-driven bằng CSV** (credentials, product ID, order payload), dùng một hoặc nhiều file.
- [x] **3 loại listener/report khác nhau**, không lặp giữa 3 plan (ví dụ View Results Tree, Summary Report, Aggregate Report).
- [x] Đặt tên đúng `{StudentID}_{ScenarioType}_{YYYYMMDD}`.
- [x] **Human review** (sinh viên báo đã review; bản Claude ở `docs/analysis/plan-review.md`) (Claude đã ghi phần mình phát hiện ở `docs/analysis/plan-review.md`; bạn cần tự mở plan trong GUI và viết lại bằng lời của mình): ghi lại AI sai hoặc thiếu gì (ramp-up/think-time phi thực tế, thread count sai, assertion yếu, thiếu xử lý lockout…) và giải thích **vì sao** (chất lượng prompt, giới hạn model hay đặc thù endpoint).

### 2.2 Chạy và thu bằng chứng (mỗi scenario)
- [x] Load: chạy xong, có `.jtl` thô và thư mục HTML report (`results/load/run-1/`).
- [x] Stress: chạy xong, có `.jtl` (nén gzip vì > 100 MB) và HTML report (`results/stress/run-1/`).
- [x] Spike: chạy xong, có `.jtl` (nén gzip vì > 100 MB) và HTML report (`results/spike/run-1/`).
- [x] Screenshot JMeter cùng resource monitor của backend cho mỗi lần chạy (`evidence/screenshots/`, 3 ảnh listener `listener-*`).
- [ ] Hardware report: screenshot `fastfetch` đã có (`evidence/hardware/fastfetch-screenshot.png`); bạn cần đối chiếu hostname với các HW trước và tự đưa bảng spec vào report.
- [x] Khi Stress/Spike chạm lockout (3 lần sai), **reset** giữa các lần chạy và ghi lại các bước reset (`scripts/prepare-run.sh`, mô tả ở `docs/analysis/run-summary.md`).
- [x] **Endurance/soak test** 10–15 phút ở tải ổn định, để tìm ngưỡng của máy, kèm số liệu cụ thể (max stable RPS ≈ 7,700 từ Stress, Endurance ổn định 4,740 req/s, RSS ≤ 194 MB; xem `docs/analysis/run-summary.md`).
- [x] Lưu `.jtl` **đầy đủ**, không chỉ summary.

### 2.3 Video demo
- [x] YouTube **unlisted**, tổng ≥ **6 phút** (có thể chia clip theo scenario). Link: https://youtu.be/pHvcusCc0Z8 (sinh viên báo đã quay; Claude chỉ kiểm tra link tồn tại qua oEmbed, **chưa xem nội dung**, nên thời lượng và chế độ unlisted do bạn tự xác nhận).
- [x] JMeter và resource monitor **cùng một khung hình** (sinh viên báo; Claude chưa xem video).
- [x] Giọng tự thuyết minh bằng **tiếng Việt** (sinh viên báo; Claude chưa xem video).

### 2.4 Bug / performance issue
- [x] Ghi các lỗi thật lên GitHub Issues của repo kèm screenshot: 6 bug (#1-#6) và 2 performance issue (#7-#8), ảnh repro trong `evidence/issues/`, ảnh trang GitHub trong `evidence/github-issues/`.
- [x] Performance issue (latency cao, error rate tăng) nên ghi nhưng không bị trừ điểm nếu không có.

## 3. Task 2 – Phân tích bằng AI và tìm chỗ AI hiểu sai (10đ)

- [x] Đưa số liệu cho AI phân tích và đề xuất ngưỡng hiệu năng (AI mù: `docs/ai/task2/blind-analysis.md`; bản đối chiếu: `docs/analysis/task2-ai-analysis.md`). *Nháp, chờ bạn review.*
- [x] **Misinterpretation hunt** (9 chỗ sai, có giá trị đúng từ `.jtl`; nháp chờ review): với mỗi chỗ AI đọc sai metric, trích **giá trị đúng từ `.jtl` thô** và giải thích lỗi.
- [x] Cho AI đề xuất tối ưu (index DB, connection pool, SQLite WAL…) rồi phân loại từng đề xuất là **feasible hay hallucinated**, kèm lý do.

## 4. Task 3 – Continuous Performance Testing (10đ)

- [x] Mô hình theo dõi commit của SUT, quyết định có chạy perf test hay không, và flag hồi quy **p95**.
- [x] Có **flow chart** (mermaid hoặc ảnh).
- [x] Thảo luận **trade-off** (chi phí, false alarm).

## 5. Agent Skill (10đ)

- [x] Skill đóng gói workflow performance testing và phân tích log, để tái dùng cho endpoint khác. Vị trí gợi ý: `.claude/skills/perf-testing/`.
- [x] Video demo (YouTube) dùng skill trên **một nhóm endpoint hoàn chỉnh** (read-heavy), quay end-to-end. Link: https://youtu.be/Ol-nkiwkq5A (sinh viên báo đã quay; Claude chỉ kiểm tra link tồn tại qua oEmbed, **chưa xem nội dung**, nên thời lượng và chế độ unlisted do bạn tự xác nhận).

## 6. Tài liệu bắt buộc

- [x] **Main report** (MD + PDF: `docs/report.md`, `docs/report.pdf`, with figures; Claude drafted, student to review): performance-testing report và AI-analysis critique.
- [x] **AI Audit Report** (MD + PDF: `docs/ai-audit-report.md`, `.pdf`; §5 do sinh viên viết, §6 do Claude soạn theo sự thật, sinh viên cần xác nhận). Mỗi lượt ghi tên tool, ngày giờ, prompt, output (có thể tái dùng `scripts/ailog.py` của HW04).
- [ ] **AI Critique** 200–300 từ (MD + PDF), **do bạn tự viết**: AI sai/thiên lệch/thiếu ở đâu, vì sao không phát hiện, nguyên tắc rút ra.
- [ ] **Git commit log** (file text). Mỗi bước một commit: từng test plan, AI analysis, đề xuất CI.
- [x] Repo public chứa test plan và data file (đã push, `main` khớp `origin/main`).
- [x] Bug report kèm screenshot Issues (nếu có).
- [~] **README.md** (đã có test summary; cột tự chấm còn trống) gồm bảng tự chấm điểm và test summary: scenario đã chạy, nhóm endpoint phủ, ngưỡng endurance (kèm số), số bug/perf issue, link video demo.

## 7. Đóng gói và nộp

`.zip` cần có:
- [ ] Main report (MD + PDF)
- [ ] Link GitHub public (test plan + data)
- [ ] 3 test plan đúng quy ước tên
- [ ] 3 `.jtl` thô + 3 thư mục HTML report
- [ ] Screenshot resource monitor và hardware spec
- [x] Link YouTube unlisted (demo + skill demo). Demo test: https://youtu.be/pHvcusCc0Z8. Skill demo: https://youtu.be/Ol-nkiwkq5A. Cả hai do sinh viên báo, chưa xem nội dung.
- [ ] AI Critique + AI Audit Report (MD + PDF)
- [ ] Git commit log (txt)
- [ ] Bug report + screenshot Issues (nếu có)
- [ ] `README.md` (self-assessment + test summary)
- [ ] Tài liệu hỗ trợ khác
- [x] Đặt tên zip đúng (`23120264_HW05_AI_Performance_090.zip`, < 20 MB); [ ] nộp Moodle trước deadline (sinh viên)

## 8. Bảng tự chấm điểm (đưa vào README.md)

| No. | Criteria | Grade | Self-Assessed Grade |
|---|---|---|---|
| 1 | Task 1 – Load testing | 30 | |
| 2 | Task 1 – Stress testing | 20 | |
| 3 | Task 1 – Spike testing | 20 | |
| 4 | Task 2 – AI analysis + misinterpretation hunt (giá trị đúng từ raw logs) | 10 | |
| 5 | Task 3 – Continuous Performance Testing proposal (G9.6) | 10 | |
| 6 | Agent Skills | 10 | |
| | **Total** | **100** | |

## 9. Lưu ý quan trọng

- **Không được AI tạo/làm giả:** tên file plan, `.jtl` đầy đủ, video có giọng thật, hostname trong hardware report.
- Bloom-AI level cần thể hiện: G9.2 Apply, G9.3 Analyse, G9.4 Collaborate, G9.6 Disrupt.
- Copy giữa sinh viên (kể cả prompt) thì cả hai bị 0 điểm.
- 30% sinh viên có thể bị gọi bảo vệ miệng 5–7 phút trong tuần sau deadline.
- Tài liệu hoá bằng Markdown. Không sửa code SUT.
