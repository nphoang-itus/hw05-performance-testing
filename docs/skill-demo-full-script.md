# Kịch bản hoàn chỉnh: video demo Agent Skill `perf-testing` (nhóm read-heavy)

Đề yêu cầu: video YouTube cho thấy **end-to-end** việc dùng skill trên **một nhóm endpoint hoàn chỉnh**, thuyết minh tiếng Việt. Kịch bản này dài khoảng 12–14 phút, chia 6 phần.

## Cách đọc kịch bản này

Mỗi bước chia thành các **khoảnh khắc**, theo đúng thứ tự xảy ra trên màn hình. Mỗi khoảnh khắc có dạng:

- **▶ LÀM:** việc bạn thao tác (lệnh, file mở, chỗ bấm).
- **🎤 NÓI:** câu bạn nói **ngay lúc đó**. Tiêu đề của khối NÓI ghi rõ thời điểm: *trước khi bấm Enter*, *trong lúc chạy*, hay *khi kết quả hiện ra*.

Nói xong khối của khoảnh khắc nào mới sang khoảnh khắc kế tiếp. Không đọc trước, không đọc sau.

Quy ước số: **[ số ]** là số từ lần chạy thử của tôi (15:19–15:22, 30/11/2026); khi quay, hãy đọc **số hiện trên màn hình**. Số không có ngoặc là số các lần chạy chính thức hoặc dữ kiện trong code, đọc nguyên được. Giọng và cách diễn đạt là của bạn, hãy sửa cho hợp ý.

## Phần 0: Chuẩn bị (không quay)

1. **Backend chạy sẵn** để gõ `curl` ở phần 2: `bash scripts/start-sut.sh`.
2. **Bố cục:** iTerm2 chia đôi, trái chạy lệnh, phải `htop` (dùng ở phần 5). Mở sẵn một cửa sổ Claude Code trong thư mục dự án (phần 2). Mở sẵn trong editor: `.claude/skills/perf-testing/SKILL.md`, `.claude/skills/perf-testing/templates/read-heavy.json`, `../eshop-sut-fithcmus/backend/server.js`.
3. **Biến môi trường** (gõ ở pane trái, đổi tên mỗi lần quay lại vì `run-test.sh` từ chối thư mục đã có):
   ```bash
   cd /Users/nphoang/Developer/hcmus/software-testing/HW05-Performance-Testing
   export S=/tmp/hw05-skill-demo-$(date +%H%M)
   mkdir -p $S
   ```
4. **Cách mở htop** (dùng ở phần 5): chạy lệnh test ở pane trái, chờ log in `summary +`, rồi gõ ở pane phải:
   ```bash
   htop -p $(lsof -tiTCP:3000 -sTCP:LISTEN | head -1),$(pgrep -f ApacheJMeter.jar | head -1)
   ```
   Trong htop bấm `H` để ẩn thread Java.
5. **Đừng lưu đè plan trong `testplans/`.** Lần quay demo test, JMeter GUI đã lưu đè file `23120264_Load_20261120.jmx` (tôi đã khôi phục). Ở video này nếu mở GUI thì chỉ mở bản copy trong `$S/plans/` và chọn **No** khi hỏi lưu.
6. Đóng app không cần thiết, cắm điện, bật Do Not Disturb. Đừng bấm chuyển cửa sổ trong lúc chạy ở phần 5.
7. **Chạy thử một lượt** các lệnh ở phần 3–6 với `S` khác trước khi quay thật.

---

## Phần 1: Giới thiệu skill (≈ 1,5 phút)

### Bước 1.1 Mở đầu và nói skill là gì

**▶ LÀM:** mở file `.claude/skills/perf-testing/SKILL.md` trong editor (đầu file, chỗ phần `name` và `description`).

**🎤 NÓI (ngay khi file hiện ra):**
> Xin chào, mình là Nguyễn Phúc Hoàng, MSSV 23120264. Đây là video demo Agent Skill của bài tập 5. Mình đã đóng gói quy trình test hiệu năng thành một skill tên là perf-testing, để dùng lại cho các nhóm endpoint khác, không phải làm lại từ đầu.
>
> Phần đầu file là mô tả, giúp Claude biết khi nào nên dùng skill này: khi cần thiết kế, chạy và phân tích test hiệu năng bằng JMeter, gồm Load, Stress, Spike và Endurance.

### Bước 1.2 Cuộn qua 7 bước

**▶ LÀM:** cuộn chậm xuống mục "Steps", dừng ở từng bước 1 đến 7 khoảng 5 giây.

**🎤 NÓI (trong lúc cuộn):**
> Skill có bảy bước: một, phân tích endpoint; hai, mô tả nhóm bằng một file JSON; ba, chuẩn bị dữ liệu từ trạng thái thật của server; bốn, sinh test plan; năm, chạy kèm giám sát tài nguyên; sáu, phân tích file kết quả thô và so sánh hồi quy; bảy, ghi lại việc dùng AI để phục vụ audit. Hôm nay mình đi qua cả bảy bước trên nhóm read-heavy.

### Bước 1.3 Cấu trúc thư mục

**▶ LÀM:** ở terminal gõ
```bash
ls -R .claude/skills/perf-testing
```

**🎤 NÓI (khi danh sách hiện ra):**
> Thư mục skill gồm SKILL.md là quy trình; thư mục reference chứa các luật phân tích và hướng dẫn chọn kịch bản; thư mục templates chứa hai file mô tả nhóm endpoint mẫu; và bootstrap.sh để copy sang dự án khác. Các script như gen_jmx, analyze_jtl, perf_gate nằm ở thư mục scripts của dự án, skill chỉ trỏ tới đó để không bị hai bản lệch nhau.

---

## Phần 2: Bước 1 của skill, phân tích nhóm endpoint (≈ 2,5 phút)

### Bước 2.1 Đọc code route

**▶ LÀM:** mở `../eshop-sut-fithcmus/backend/server.js`, cuộn tới dòng 141 và bôi đen các dòng 141 đến 166.

**🎤 NÓI (khi code hiện ra):**
> Bước một của skill: đọc code thật của route, không tin mô tả. Nhóm read-heavy gồm hai endpoint: tìm kiếm sản phẩm ở dòng 141 và xem chi tiết sản phẩm ở dòng 159.

### Bước 2.2 Nhờ Claude phân tích bằng skill

**▶ LÀM:** chuyển sang cửa sổ Claude Code, gõ lời nhắc sau rồi Enter (chỉ phân tích, chưa sinh file):
```
/perf-testing Bước 1: đọc ../eshop-sut-fithcmus/backend/server.js, phân tích nhóm read-heavy gồm GET /api/products?search= và GET /api/products/:id. Liệt kê các bẫy cần xử lý khi viết test hiệu năng. Chỉ phân tích, chưa tạo file.
```

**🎤 NÓI (trước khi bấm Enter):**
> Mình gọi skill bằng lệnh perf-testing và yêu cầu Claude chỉ làm bước một: phân tích, chưa tạo file nào.

**🎤 NÓI (trong lúc Claude đang trả lời, khi câu trả lời hiện ra):**
> Claude đọc route và liệt kê các điểm cần chú ý. Mình sẽ đối chiếu từng điểm với code, vì skill có quy tắc: phải đọc code thật, không tin lời mô tả.

*(Câu trả lời của Claude mỗi lần một khác. Hãy xem nó nêu những điểm nào rồi nói tiếp ở bước 2.3 theo điều thật sự hiện ra. Bên dưới là các điểm **đã kiểm chứng trong code**, để bạn đối chiếu. Nếu Claude nói điều gì không có trong code thì nói thẳng "chỗ này mình chưa thấy trong code".)*

### Bước 2.3 Đối chiếu từng bẫy với code (nói theo điều Claude vừa nêu)

**▶ LÀM:** quay lại `server.js`, chỉ lần lượt vào:
1. Dòng 144 (câu SQL tìm kiếm).
2. Dòng 161 (`if (!row) return res.status(200).json({})`).
3. Dòng 162 (`if (row.id % 2 === 0) row.price = row.price.toString()`).

**🎤 NÓI (khi chỉ vào dòng 144):**
> Dòng 144: câu tìm kiếm dùng LIKE với dấu phần trăm ở đầu, nên cơ sở dữ liệu phải quét toàn bộ bảng mỗi lần tìm, index không giúp được. Cũng ở dòng này, từ khoá được ghép thẳng vào câu SQL chứ không dùng tham số.

**🎤 NÓI (khi chỉ vào dòng 161):**
> Dòng 161: với mã sản phẩm không tồn tại, server vẫn trả mã 200 kèm một đối tượng rỗng. Vì vậy trong test mình không thể chỉ kiểm mã trạng thái, mà phải kiểm nội dung: trường id có đúng bằng id đã yêu cầu không.

**🎤 NÓI (khi chỉ vào dòng 162):**
> Dòng 162: sản phẩm có id chẵn trả giá dưới dạng chuỗi, id lẻ trả dạng số. Với test hiệu năng thì không ảnh hưởng, nhưng là một điểm không nhất quán mình ghi lại.

### Bước 2.4 Kiểm chứng nhanh bằng curl

**▶ LÀM:** ở terminal gõ lần lượt:
```bash
curl -s -w ' [HTTP %{http_code}]\n' localhost:3000/api/products/99999
curl -s localhost:3000/api/products/2 | head -c 120; echo
curl -s localhost:3000/api/products/1 | head -c 120; echo
```

**🎤 NÓI (khi lệnh đầu in ra `{} [HTTP 200]`):**
> Đúng như code: id không tồn tại vẫn trả 200 và một đối tượng rỗng.

**🎤 NÓI (khi hai lệnh sau in ra):**
> Sản phẩm số 2 trả giá là chuỗi trong dấu nháy, sản phẩm số 1 trả giá là số. Đúng như dòng 162.

**🎤 NÓI (chốt bước 1):**
> Kết luận bước một: nhóm này không cần đăng nhập, không có khoá tài khoản; điểm cần cẩn thận là assertion phải kiểm nội dung. Đây chính là thông tin mình đưa vào file mô tả ở bước kế tiếp.

---

## Phần 3: Bước 2 và 4 của skill, mô tả nhóm và sinh plan (≈ 3,5 phút)

### Bước 3.1 File mô tả nhóm (JSON spec)

**▶ LÀM:** mở `.claude/skills/perf-testing/templates/read-heavy.json`. Chỉ lần lượt từng khoá khi nói.

**🎤 NÓI (khi file hiện ra, chỉ vào `tag`, `datasets`, `lockout`, `guard_after`):**
> Bước hai: mô tả nhóm bằng một file JSON. Mình dùng JSON chứ không dùng YAML vì máy mình không có thư viện YAML, JSON thì có sẵn trong Python. Khoá tag là hậu tố trong tên plan. Datasets là file CSV dữ liệu, ở đây chỉ cần browse.csv gồm từ khoá và mã sản phẩm. Lockout là false vì nhóm này không có đăng nhập. Guard_after là null vì không có bước nào phải bỏ qua khi đăng nhập lỗi.

**🎤 NÓI (khi chỉ vào mảng `steps`, kéo xuống bước 02 GET /api/products/:id):**
> Mảng steps là bốn request: tìm kiếm, chi tiết, tìm kiếm lần hai, chi tiết lần hai. Mỗi bước có assertion. Bước tìm kiếm kiểm mã 200 và có ít nhất một sản phẩm. Bước chi tiết kiểm mã 200 và trường id phải bằng biến product_id, đúng bẫy mình vừa thấy ở dòng 161.

### Bước 3.2 Sinh plan

**▶ LÀM:** ở terminal gõ
```bash
python3 scripts/gen_jmx.py --spec .claude/skills/perf-testing/templates/read-heavy.json --out $S/plans
```

**🎤 NÓI (trước khi bấm Enter):**
> Bước bốn: sinh test plan từ file JSON bằng script gen_jmx, xuất ra thư mục tạm.

**🎤 NÓI (khi bốn dòng `wrote ...` hiện ra):**
> Script sinh ra bốn plan: Load, Stress, Spike và Endurance cho nhóm read-heavy, đặt tên đúng quy ước mã số sinh viên, loại kịch bản, hậu tố ReadHeavy rồi ngày.

### Bước 3.3 Xem nội dung plan sinh ra

**▶ LÀM:**
```bash
grep -o 'testname="[^"]*"' $S/plans/23120264_Load_ReadHeavy_20261120.jmx | head -20
```

**🎤 NÓI (khi danh sách tên hiện ra):**
> Đây là các thành phần trong plan Load: Thread Group, CSV Data Set cho browse.csv, think time ngẫu nhiên, bốn request, và các assertion như "Assert at least one product", "Assert id matches". Mọi tham số như số thread, ramp-up, thời gian chạy đều là property của JMeter, đổi được bằng cờ -J mà không phải sửa file.

### Bước 3.4 Chứng minh sinh ra ổn định (plan đã commit)

**▶ LÀM:**
```bash
for f in $S/plans/*.jmx; do cmp "$f" docs/skill-demo/$(basename "$f") && echo "giống hệt: $(basename "$f")"; done
```

**🎤 NÓI (khi bốn dòng "giống hệt" hiện ra):**
> Mình so sánh bốn plan vừa sinh với bốn plan đã commit trong repo: giống hệt từng byte. Nghĩa là cùng một file JSON thì luôn sinh ra cùng một plan, kết quả lặp lại được.

### Bước 3.5 Kiểm tra skill không làm hỏng plan đã dùng để chạy chính thức

**▶ LÀM:**
```bash
python3 scripts/gen_jmx.py --out $S/full >/dev/null
for f in $S/full/*.jmx; do cmp "$f" testplans/$(basename "$f") && echo "giống hệt: $(basename "$f")"; done
```

**🎤 NÓI (trước khi bấm Enter):**
> Mình còn một kiểm tra quan trọng hơn. Trước khi viết skill, các plan EShop chính thức được sinh bằng script cũ. Mình sửa script để đọc file JSON, nên phải chắc là nó không làm đổi các plan đã dùng để chạy. Mình sinh lại bốn plan EShop từ file JSON đầy đủ rồi so với thư mục testplans.

**🎤 NÓI (khi bốn dòng "giống hệt" hiện ra):**
> Cả bốn plan EShop giống hệt từng byte. Việc đóng gói thành skill không làm thay đổi plan đã nộp.

### Bước 3.6 Dùng lại cho dự án khác (bootstrap)

**▶ LÀM:**
```bash
bash .claude/skills/perf-testing/bootstrap.sh $S/newproj
(cd $S/newproj && python3 scripts/gen_jmx.py --spec .claude/skills/perf-testing/templates/read-heavy.json --out out && ls out)
```

**🎤 NÓI (trước khi bấm Enter):**
> Để dùng lại cho dự án khác, mình có bootstrap.sh: copy script và skill sang thư mục mới. Mình thử với một thư mục trống.

**🎤 NÓI (khi `ls out` in ra bốn plan):**
> Trong thư mục mới, mình sinh plan từ cùng file JSON, ra đúng bốn plan. Với một dự án thật, người dùng chỉ cần sửa đường dẫn khởi động server, hàm seed dữ liệu và viết file JSON mô tả endpoint của họ. Mình nói rõ giới hạn: hàm seed dữ liệu hiện chỉ viết cho EShop, SUT khác phải tự viết phần này.

---

## Phần 4: Bước 3 của skill, dữ liệu (≈ 1 phút)

### Bước 4.1 Dữ liệu lấy từ trạng thái thật

**▶ LÀM:** mở `data/browse.csv` (5–6 dòng đầu), rồi gõ
```bash
head -3 data/browse.csv; sed -n 1,12p scripts/prepare-run.sh
```

**🎤 NÓI (khi hai kết quả hiện ra):**
> Bước ba: dữ liệu CSV lấy từ trạng thái thật của server, tức là sau khi seed, đọc lại id và tên sản phẩm từ chính server chứ không dùng giá trị mình định gửi. Mỗi dòng là một từ khoá kèm mã sản phẩm có thật. Trước mỗi lần chạy, script prepare-run khởi động lại backend để reset trạng thái rồi seed lại, nên lần chạy sau không bị ảnh hưởng bởi lần trước.

---

## Phần 5: Bước 5 của skill, chạy có giám sát tài nguyên (≈ 3,5 phút)

### Bước 5.1 Chạy Load nhóm read-heavy

**▶ LÀM:** pane trái gõ (chưa Enter):
```bash
bash scripts/run-test.sh $S/plans/23120264_Load_ReadHeavy_20261120.jmx $S/load \
  -Jdatadir=$PWD/data -Jramp=20 -Jduration=120
```

**🎤 NÓI (trước khi bấm Enter):**
> Bước năm: chạy. Mình dùng script run-test của skill, không gọi JMeter trực tiếp, vì script này làm cả quy trình: reset và seed server, bật giám sát CPU và bộ nhớ, chạy JMeter không giao diện, rồi sinh báo cáo HTML. Đây là bản rút gọn để demo: 100 thread, ramp-up 20 giây, chạy 120 giây. Các tham số hiện ngay trong lệnh.

**▶ LÀM:** bấm Enter. Đợi log in dòng `summary +` đầu tiên.

**🎤 NÓI (trong lúc script đang chuẩn bị, khi thấy "seeding"):**
> Script đang khởi động lại backend, seed 500 sản phẩm và tài khoản, rồi chờ backend rảnh.

### Bước 5.2 Mở htop cạnh log

**▶ LÀM:** khi log JMeter bắt đầu in `summary +`, sang pane phải gõ lệnh htop ở mục 0.4, rồi bấm `H`.

**🎤 NÓI (khi htop hiện ra):**
> Bên trái là log JMeter, bên phải là htop chỉ hiển thị hai tiến trình: node là backend, java là JMeter.

### Bước 5.3 Theo dõi trong lúc chạy

**▶ LÀM:** không thao tác, giữ nguyên khung hình khoảng 90 giây. Nhìn các dòng `summary +` (cột `Active`, tốc độ `/s`, `Err`) và CPU trong htop.

**🎤 NÓI (trong lúc chạy, nói rải):**
> Số thread tăng đến 100. Throughput đi vào khoảng [50] request mỗi giây, khớp với công thức: 100 thread chia cho thời gian một vòng, tức phản hồi vài mili giây cộng think time trung bình 2 giây. Cột lỗi báo [0]. Backend node chỉ dùng vài phần trăm CPU, nên nhóm đọc với tải này rất nhẹ.

**🎤 NÓI (khi thấy dòng `done -> ...`):**
> Chạy xong. Thư mục kết quả có file kết quả thô results.jtl, báo cáo HTML, file giám sát tài nguyên resources.csv và dữ liệu mạng.

*(Thoát htop bằng `q`.)*

---

## Phần 6: Bước 6 và 7 của skill, phân tích và ghi log (≈ 3 phút)

### Bước 6.1 Phân tích file kết quả thô

**▶ LÀM:**
```bash
python3 scripts/analyze_jtl.py $S/load
```

**🎤 NÓI (khi kết quả hiện ra, chỉ vào các phần khi nhắc tới):**
> Bước sáu: phân tích trực tiếp trên file kết quả thô. Có [5,474] mẫu, không lỗi nào. Độ trễ p95 của từng request chỉ [2 đến 3] mili giây. Bảng theo thời gian cho thấy throughput ổn định ở khoảng 50 request mỗi giây sau khi ramp-up xong. Về tài nguyên, node dùng trung bình [4]% CPU, bộ nhớ tối đa khoảng [126] megabyte.
>
> Theo ngưỡng của mình, p95 dưới 500 mili giây và lỗi dưới 1%, kết quả là PASS. Nhưng cần nói thẳng: đây là một lần chạy tải thấp, nên nó chỉ cho biết nhóm đọc thoải mái ở tải này, chưa cho biết điểm gãy. Muốn tìm điểm gãy phải chạy Stress.

### Bước 6.2 Luật phân tích số 1: không tin bảng percentile của báo cáo HTML

**▶ LÀM:** mở `.claude/skills/perf-testing/reference/analysis-rules.md`, dừng ở luật 1.

**🎤 NÓI (khi bảng luật hiện ra):**
> Skill có mười luật phân tích, mỗi luật rút ra từ một lần AI hoặc chính mình đọc sai số liệu trong bài tập này. Luật một: tính percentile từ cột elapsed của file thô, đừng tin bảng trong báo cáo HTML.

**▶ LÀM:** chạy hai lệnh, lần lượt:
```bash
python3 scripts/demo_helpers.py percentiles $S/load
python3 scripts/demo_helpers.py percentiles results/stress/run-2
```

**🎤 NÓI (khi kết quả của lệnh đầu hiện ra):**
> Với lần chạy vừa rồi, số tính từ file thô và số trong báo cáo HTML giống nhau: median, p90, p95, p99 đều khớp. Nên ở lần chạy nhẹ này luật một không phát hiện gì.

**🎤 NÓI (khi kết quả của lệnh sau hiện ra, đọc số trên màn hình):**
> Nhưng với lần chạy Stress chính thức, hai bảng khác nhau: median tính từ file thô là [21] mili giây, trong báo cáo HTML là [65]; p99 từ file thô là [298], trong báo cáo HTML chỉ [156]. Ở một lần chạy Stress khác còn chênh lớn hơn: p95 báo cáo ghi 1,000 mili giây, tính từ file thô chỉ 169. Mình chưa xác định nguyên nhân của chênh lệch này, nên mình không giải thích; nhưng đó là lý do skill bắt buộc tính từ file thô.
>
> Lưu ý: file kết quả thô của Stress nằm trên máy mình, không nằm trong repo vì quá nặng; trong repo chỉ có bản nén.

### Bước 6.3 So sánh hồi quy với gate

**▶ LÀM:**
```bash
python3 scripts/perf_gate.py docs/skill-demo/results/load-run-1 $S/load; echo "exit code = $?"
```

**🎤 NÓI (trước khi bấm Enter):**
> Skill còn có perf_gate, dùng để so một lần chạy mới với lần chạy chuẩn và báo hồi quy. Mình lấy lần chạy 3 phút đã lưu trong repo làm chuẩn, và lần vừa chạy làm ứng viên.

**🎤 NÓI (khi bảng hiện ra):**
> Cột limit là ngưỡng cho phép: p95 phải không vượt quá mức lớn hơn của một lần rưỡi giá trị chuẩn hoặc giá trị chuẩn cộng 5 mili giây. Ngưỡng cộng 5 mili giây để các số p95 cỡ 2 đến 3 mili giây không bị báo hồi quy chỉ vì nhiễu. Kết quả: mọi dòng đều ok, GATE PASS, mã thoát bằng 0.

**▶ LÀM:** chạy thêm một lệnh để cho thấy gate báo lỗi trông thế nào:
```bash
python3 scripts/perf_gate.py results/load/run-1 results/stress/run-2 > $S/gate-demo-fail.txt; echo "exit code = $?"; tail -4 $S/gate-demo-fail.txt
```

**🎤 NÓI (khi kết quả hiện ra):**
> Để cho thấy gate báo lỗi ra sao, mình cố ý so lần chạy Load với lần chạy Stress. Đây **không phải** một hồi quy thật, chỉ là hai tải khác nhau để minh hoạ: gate báo REGRESSION ở p95 và ở tỉ lệ lỗi, GATE FAIL, mã thoát bằng 1 (khác không). Trong CI, mã thoát này làm bước kiểm thử hiệu năng thất bại.


### Bước 6.4 Ghi log AI để audit (bước 7)

**▶ LÀM:**
```bash
python3 scripts/ailog.py
```
rồi mở `docs/ai-audit-report.md`, cuộn tới bảng ở mục 3.

**🎤 NÓI (khi `Wrote N turns` hiện ra):**
> Bước bảy: ghi log việc dùng AI. Script ailog dựng lại toàn bộ lịch sử prompt và câu trả lời của Claude vào một file, để làm phụ lục audit.

**🎤 NÓI (khi bảng audit hiện ra):**
> Mỗi lượt làm việc với AI có một dòng trong báo cáo audit: prompt, tóm tắt kết quả, kết luận đúng, sai hay thiếu, và lý do. Skill quy định không được tự ghi kết luận thay cho sinh viên: nếu mình chưa review thì ghi là đang chờ.

*(Sau khi quay, `ailog.py` làm đổi `docs/ai/prompt-log.md`. Đừng commit ngay trong lúc quay; báo tôi để commit đúng thời điểm.)*

### Bước 6.5 Kết

**▶ LÀM:** mở `docs/skill-demo/README.md`, cuộn tới mục "4. Giới hạn".

**🎤 NÓI (khi mục giới hạn hiện ra):**
> Tóm lại: skill đóng gói bảy bước từ phân tích endpoint đến ghi log audit, và mình đã chạy nó từ đầu đến cuối trên nhóm read-heavy. Mình nói thẳng các giới hạn: một, mới chạy Load cho nhóm này, plan Stress, Spike và Endurance đã được sinh ra nhưng chưa chạy. Hai, skill mới thử trên hệ thống EShop, và chỉ hỗ trợ JMeter. Ba, hàm seed dữ liệu vẫn dành riêng cho EShop. Bốn, một lần chạy chưa đủ để kết luận về độ ổn định, đúng như luật số năm của skill: lặp ít nhất ba lần.
>
> Cảm ơn mọi người đã xem.

---

## Danh sách kiểm tra sau khi quay

- [ ] Phần 5 có **JMeter (log) và htop trong cùng một khung hình**.
- [ ] Lệnh có `-Jramp=20 -Jduration=120` hiện rõ (người xem biết là bản rút gọn).
- [ ] Đã nói rõ các giới hạn ở bước 6.5 (không nói skill "hoàn hảo" hay "dùng cho mọi SUT").
- [ ] Mọi số nói ra là số trên màn hình lúc quay, hoặc số trong code/`docs/analysis/run-summary.md`.
- [ ] Không nói chắc nguyên nhân chênh lệch percentile báo cáo và file thô (chưa xác định).
- [ ] Không lộ thông tin nhạy cảm trên màn hình.
- [ ] Giọng bạn, tiếng Việt; upload YouTube **Unlisted**; gửi link để tôi gắn vào README và CHECKLIST.

## Nếu có sự cố

| Sự cố | Cách xử lý |
|---|---|
| `refusing to reuse existing ...` | Đổi `S` (mục 0.3) rồi chạy lại từ bước 3 |
| `curl` ở bước 2.4 không trả lời | Backend chưa chạy: `bash scripts/start-sut.sh` |
| Claude không kích hoạt skill khi gõ `/perf-testing` | Gõ lại có khoảng trắng sau tên skill, hoặc nói "dùng skill perf-testing để …" |
| Claude trả lời khác các điểm tôi liệt kê | Nói theo điều Claude nêu **sau khi đối chiếu code**; điều gì không có trong code thì nói "mình chưa thấy trong code" |
| htop chỉ thấy `node` | `q`, rồi chạy lại lệnh htop (JMeter chưa kịp khởi động lúc đó) |
| `$S/plans/...` không tồn tại | Bỏ sót bước 3.2, sinh lại plan |
| Nói vấp hoặc lệch số | Quay lại **bước đó** rồi ghép |
