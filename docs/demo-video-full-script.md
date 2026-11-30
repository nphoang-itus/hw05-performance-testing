# Kịch bản hoàn chỉnh: video demo test (Task 1)

Một file duy nhất gồm **thao tác** (lệnh gõ, file mở, chỗ bấm) và **lời nói** cho từng bước. Mỗi bước có hai phần: **Làm** (bạn thao tác) và **Nói** (lời gợi ý, tiếng Việt, xưng "mình").

Đề yêu cầu: YouTube **unlisted**, tổng ≥ 6 phút, JMeter và resource monitor **cùng một khung hình**, giọng tự thuyết minh tiếng Việt. Kịch bản này dài khoảng 15–17 phút, chia 5 clip để quay lại từng phần khi nói sai.

> Giọng nói, cách diễn đạt và việc đọc là của bạn. Hãy đọc thử một lượt và sửa cho hợp giọng trước khi quay.

## Quy ước đọc số

- **[ số ]** là số lấy từ lần chạy thử của tôi (14:13–14:23, 30/11/2026). Khi quay, **đọc số bạn thấy trên màn hình**, không đọc số trong ngoặc.
- Số không có ngoặc là số của các lần chạy **chính thức**, từ `docs/analysis/run-summary.md`. Đọc nguyên số đó được.
- **(Nếu …)** là nhánh tuỳ kết quả thực tế lúc quay. Chọn nhánh đúng với điều bạn thấy.

### Kết quả lần chạy thử (để biết trước điều có thể xảy ra)

Dữ liệu ở `/tmp/hw05-rehearsal-1413/` (ngoài repo, không phải kết quả chính thức). Máy bạn có thể cho số khác, nhất là Spike.

| Bản rút gọn | Thời gian chạy thật (kể cả chuẩn bị ≈ 25 s) | Kết quả |
|---|---|---|
| **Load** (100 thread, ramp 20 s, 120 s) | ≈ 2 phút | 5,454 mẫu, **0 lỗi**, p95 **3 ms**, ≈ 49 req/s ở cuối. node CPU tối đa 10%, RSS tối đa 110 MB |
| **Spike** (nền 50, burst 2,500 vào giây 30) | ≈ 2 phút | **3,373 lỗi** (1,38%), toàn bộ `SocketException` (Connection reset by peer 3,265; Broken pipe 96; Connection reset 12), toàn bộ ở label `SPIKE 01 POST /api/login` của nhóm burst, trong giây 36,6–43,1. **Luồng chính 0 lỗi**; p95 luồng chính 606 ms ở bucket 30–60 s, 241 ms ở bucket kế, **3 ms** sau burst. node CPU tối đa 128%, java 270% |
| **Stress** (3,000 thread, ramp 180 s, 240 s) | ≈ 5 phút | **15,426 lỗi** (1,07%), toàn bộ `SocketException` (14,968 reset by peer; 353 broken pipe; 105 reset). Lỗi đầu tiên ở **giây 212,5**, lúc đã đủ 3,000 thread; 79% lỗi ở login. Throughput lên ≈ 8,7–8,9k req/s ở giây 150–210. p95 toàn run **118 ms**, **không bao giờ ≥ 500 ms**. Canary 391 mẫu, p95 3 ms, 0 lỗi. node CPU trung bình 82% (tối đa 135%), java tối đa 220%, RSS node tối đa 225 MB. `listen queue overflow` = 0 |

Hai điều cần nhớ khi quay:
1. Stress rút gọn **có gãy** (lỗi `Connection reset` khi chạm 3,000 thread) nên có cảnh để chỉ. Khác bản chính thức ở chỗ p95 không vượt 500 ms, chỉ có lỗi kết nối. Đừng nói "giống hệt bản chính thức".
2. Số lỗi Spike dao động rất mạnh giữa các lần (chính thức: 6,950 và 229). Nếu lần quay ra ít lỗi hoặc 0 lỗi, dùng nhánh "(Nếu 0 lỗi)". **Đừng chạy lại cho đến khi ra lỗi đẹp.**

---

## Phần 0: Chuẩn bị trước khi quay (không quay)

### 0.1 Nguyên tắc trung thực
1. Chạy trực tiếp chỉ là **bản rút gọn**. Bản chính thức: Load 360 s, Spike 330 s, Stress 720 s + canary, Endurance 780 s. Trong video nói rõ "đây là bản rút gọn". Lệnh có `-J` hiện trên màn hình nên người xem tự thấy.
2. **Endurance không chạy trực tiếp** (13 phút): chiếu kết quả lần chạy chính thức (`results/endurance/run-2/`, ảnh `evidence/screenshots/endurance-*.png`) và nói rõ là chạy trước.
3. Nguyên nhân `Connection reset` **chưa xác định**. Đừng nói "server sập" hay "crash": backend không restart và không ghi log lỗi.
4. Đóng GUI JMeter trước mỗi lần chạy CLI (GUI ngốn heap, làm méo kết quả). Cắm điện, tắt thông báo (Do Not Disturb), đừng mở app khác hoặc chuyển cửa sổ trong lúc chạy.

### 0.2 Bố cục màn hình
Một cửa sổ iTerm2 cỡ khoảng 1512×960, chia đôi theo chiều dọc: **trái** chạy lệnh (log JMeter), **phải** chạy `htop` chỉ gồm `node` và `java` (bố cục đã dùng ở các ảnh trong `evidence/screenshots/`). Ghi màn hình: `Cmd+Shift+5` → Record Entire Screen, bật micro. Quay mỗi clip một file.

### 0.3 Biến môi trường (gõ ở pane trái, đầu mỗi clip)
`run-test.sh` từ chối thư mục kết quả đã tồn tại, nên mỗi lần quay (kể cả quay lại) đổi tên:

```bash
cd /Users/nphoang/Developer/hcmus/software-testing/HW05-Performance-Testing
export D=/tmp/hw05-demo-$(date +%H%M)   # đổi mỗi lần quay lại
mkdir -p $D
export DATA=$PWD/data
```

### 0.4 Cách mở htop trong lúc chạy
`run-test.sh` restart backend (PID `node` đổi), rồi mới khởi động JMeter, nên htop phải mở **sau khi cả hai đã chạy**. Dùng lệnh sau ở pane phải:

```bash
htop -p $(lsof -tiTCP:3000 -sTCP:LISTEN | head -1),$(pgrep -f ApacheJMeter.jar | head -1)
```

- `lsof ...` lấy PID của tiến trình nghe cổng 3000 (node), `pgrep ...` lấy PID của JMeter (java). `htop -p A,B` chỉ hiện hai tiến trình đó.
- **Cách dễ nhất:** chạy lệnh test ở pane trái, chờ đến khi log bắt đầu in dòng `summary +`, rồi mới gõ lệnh trên ở pane phải. Khi đó cả hai tiến trình đã tồn tại.
- Cách canh giờ (đã dùng ở `scripts/evidence-run.sh`): gõ sẵn `sleep 17; htop -p ...` ở pane phải, bấm Enter ngay sau khi bấm Enter lệnh test ở pane trái. 17 giây là ước lượng, nếu htop thiếu `java` thì bấm `q` và chạy lại lệnh không có `sleep`.
- Trong htop bấm `H` để ẩn từng thread của Java, nhìn cho gọn.

### 0.5 Chạy thử (rehearsal) một lượt trước khi quay thật
Chạy đúng các lệnh ở Clip 2, 3, 4 với `D` khác. Kiểm tra: Load 0 lỗi; Spike không bị treo; Stress có gãy hay không. Ghi lại thời gian thực để cắt kịch bản cho vừa.

---

## Clip 1: Giới thiệu và cấu trúc test (≈ 4 phút)

### 1.1 Mở đầu (≈ 30 s)
**Làm**
1. Ở terminal: `cat evidence/hardware/hostname.txt`
2. Mở ảnh `evidence/hardware/fastfetch-screenshot.png` (Preview hoặc `open evidence/hardware/fastfetch-screenshot.png`).

**Nói**
> Xin chào, mình là Nguyễn Phúc Hoàng, MSSV 23120264, lớp CQ2023/3. Đây là video demo bài tập 5, Performance Testing, môn Kiểm thử phần mềm. Mình dùng JMeter để test hiệu năng backend của hệ thống EShop, và dùng Claude Code để hỗ trợ thiết kế test plan.
>
> Đây là máy mình dùng: MacBook Pro chip M4, 10 nhân, RAM 16 gigabyte. Điểm cần lưu ý là JMeter và backend EShop đều chạy trên cùng một máy này, nên hai bên cùng tranh CPU và bộ nhớ. Mình sẽ nhắc lại điều này ở phần hạn chế.

### 1.2 Workflow và nhóm endpoint (≈ 30 s)
**Làm**
1. Mở `docs/endpoint-proposal.md` (phương án A) hoặc bảng "2. Workflow" trong `docs/test-design.md`.
2. Cuộn chuột chậm qua bảng 7 request, chỉ ba nhóm: login, các request đọc, cart và checkout.

**Nói**
> Nhóm mình chọn ba nhóm endpoint. Một là auth-heavy, tức là đăng nhập. Hai là read-heavy, gồm tìm kiếm sản phẩm và xem chi tiết sản phẩm. Ba là transactional, gồm thêm vào giỏ hàng và thanh toán.
>
> Cả bốn kịch bản dùng chung một workflow gồm bảy request cho mỗi vòng lặp: đăng nhập, bốn request đọc sản phẩm, thêm giỏ hàng, rồi checkout. Vì có bốn request đọc trên bảy nên đây vẫn là tải thiên về đọc.

### 1.3 Tên file và dữ liệu (≈ 20 s)
**Làm**: ở terminal gõ `ls testplans data`

**Nói**
> Các test plan đặt tên theo quy ước: mã số sinh viên, loại kịch bản, rồi ngày. Mình có bốn plan là Load, Stress, Spike và thêm Endurance. Dữ liệu nằm trong thư mục data, dưới dạng file CSV.

### 1.4 Cấu trúc plan Load trong GUI (≈ 90 s)
**Làm**
1. Mở GUI: `jmeter -t testplans/23120264_Load_20261120.jmx` (chờ cửa sổ hiện ra).
2. Bấm lần lượt trong cây bên trái, mỗi nút dừng 5–10 giây cho người xem thấy:
   - Thread Group `Load - 100 VU` (100 thread, ramp-up 60, duration 360).
   - Ba CSV Data Set Config: `users.csv`, `browse.csv`, `order.csv`.
   - `Think time (uniform random)`.
   - `01 POST /api/login` và các con của nó: `Assert HTTP 200`, `Assert token present`, `Extract token`.
   - `Only if login succeeded` (If Controller bọc 6 request sau).
   - Một request đọc, ví dụ `03 GET /api/products/:id`, rồi `Assert id matches`.
   - `06 POST /api/cart` (header `Authorization: Bearer ${token}`).
   - Nhóm `Lockout probe`.
   - Listener Summary Report.

**Nói**
> Mình mở plan Load trong giao diện JMeter để giới thiệu cấu trúc. Chỉ để xem cấu trúc thôi, còn khi đo thì mình luôn chạy bằng dòng lệnh, vì giao diện đồ hoạ ăn bộ nhớ và làm méo kết quả.
>
> Thread Group này có 100 thread, ramp-up 60 giây, chạy tổng cộng 360 giây. Đây là tải dự kiến bình thường của hệ thống.
>
> Đây là CSV Data Set Config. Mỗi người dùng ảo lấy một tài khoản riêng từ file users.csv, và từ khoá tìm kiếm cùng mã sản phẩm từ file browse.csv. Không có giá trị nào được viết cứng trong plan.
>
> Request đầu tiên là đăng nhập. Mình dùng JSON Extractor để lấy token từ phản hồi, rồi gắn token đó vào các request giỏ hàng và checkout.
>
> Về assertion, mình kiểm tra nội dung chứ không chỉ mã trạng thái. Lý do là backend này trả về mã 200 kèm một đối tượng rỗng khi mã sản phẩm không tồn tại. Nếu chỉ kiểm mã 200 thì lỗi đó sẽ lọt qua, nên mình kiểm thêm trường id trong kết quả.
>
> Đây là If Controller, tên là "Only if login succeeded". Nếu đăng nhập thất bại thì sáu request sau được bỏ qua, để không sinh ra hàng loạt lỗi 401 vô nghĩa do thiếu token.
>
> Giữa các request có Uniform Random Timer, tức là think time ngẫu nhiên từ một đến ba giây, để mô phỏng người dùng thật.
>
> Cuối cùng là Lockout probe. Hệ thống khoá tài khoản sau hai lần đăng nhập sai. Năm thread riêng chạy một lần với tài khoản dành riêng để kiểm tra đúng chuỗi 401, 401, 403, 403, và nó không ảnh hưởng đến luồng chính.

### 1.5 Hai plan còn lại và ba loại listener (≈ 30 s)
**Làm**
1. Trong GUI: `File → Open` plan `testplans/23120264_Stress_20261120.jmx` (nếu hỏi lưu plan trước, chọn **No**). Bấm vào Thread Group và Aggregate Report.
2. `File → Open` plan `testplans/23120264_Spike_20261120.jmx`. Bấm vào hai Thread Group (`Spike baseline - 50 VU` và `Spike burst - 2500 VU`) và View Results Tree (errors only).
3. **Đóng GUI** (`Cmd+Q`, chọn **No** khi hỏi lưu).

**Nói**
> Plan Stress tăng dần đến 3,000 thread trong 600 giây, với think time ngắn từ 0.1 đến 0.4 giây. Plan Spike có nền 50 thread, rồi đột ngột thêm 2,500 thread trong 10 giây.
>
> Ba plan dùng ba loại listener khác nhau theo yêu cầu: Load dùng Summary Report, Stress dùng Aggregate Report, và Spike dùng View Results Tree, chỉ ghi các request lỗi để tránh tràn bộ nhớ. Giờ mình đóng giao diện lại, vì từ đây mình đo bằng dòng lệnh.

### 1.6 Dữ liệu và bước reset (≈ 40 s)
**Làm**
1. `head -3 data/users.csv data/browse.csv`
2. `sed -n 1,10p scripts/prepare-run.sh`

**Nói**
> Dữ liệu gồm 2,000 người dùng và 500 sản phẩm. Điểm quan trọng là backend tự reseed cơ sở dữ liệu mỗi lần khởi động. Mình tận dụng điều đó để làm bước reset: trước mỗi lần chạy, script khởi động lại backend, tức là xoá luôn trạng thái khoá tài khoản, giỏ hàng và đơn hàng, rồi seed lại dữ liệu, chờ cho backend rảnh rồi mới chạy test. Nhờ vậy lần chạy sau không bị ảnh hưởng bởi lần trước.

---

## Clip 2: Load, bản rút gọn (≈ 3 phút)

### 2.1 Bắt đầu chạy (≈ 30 s)
**Làm**
1. Pane trái, gõ biến môi trường ở mục 0.3 nếu chưa có, rồi chạy:
   ```bash
   bash scripts/run-test.sh testplans/23120264_Load_20261120.jmx $D/load \
     -Jdatadir=$DATA -Jramp=20 -Jduration=120 -Jlockout_delay=20
   ```
2. Để mắt vào log prepare (restart backend, seeding 500 products, seeding 2000 users).
3. Khi log JMeter bắt đầu in `summary +`, chuyển sang pane phải và gõ lệnh htop ở mục 0.4. Bấm `H`.

**Nói**
> Bây giờ mình chạy thật. Đây là bản rút gọn để demo: ramp-up 20 giây và chạy 120 giây, thay vì 360 giây như bản chính thức. Các tham số rút gọn hiện ngay trong lệnh. Bản chính thức đã chạy ba lần trước đó, và file kết quả thô nằm trong repo.
>
> Bên trái là log của JMeter, bên phải là htop chỉ hiển thị hai tiến trình: node là backend, java là JMeter.
>
> Script đang khởi động lại backend, seed 500 sản phẩm cùng hơn 2,000 tài khoản, rồi chờ backend rảnh.

### 2.2 Trong lúc chạy (≈ 90 s)
**Làm**: không thao tác. Giữ khung hình có cả log và htop. Nhìn các dòng `summary +` mỗi 30 giây (cột `Active`, `Err`, tốc độ `/s`) và CPU của `node`/`java` trong htop.

**Nói**
> Số thread tăng dần đến 100. Throughput đi vào khoảng [49] request mỗi giây. Con số này khớp với công thức: 100 thread chia cho thời gian một vòng, gồm phản hồi vài mili giây cộng think time trung bình 2 giây, ra xấp xỉ 50 request mỗi giây. Ở các lần chạy chính thức, throughput là 49.5 đến 49.7.
>
> Cột lỗi báo [0]. Về tài nguyên, node gần như rảnh, CPU chỉ vài phần trăm. Với tải này thì hệ thống rất thoải mái.

### 2.3 Phân tích (≈ 45 s)
**Làm**
1. Khi thấy `done -> ...`, ở pane trái gõ: `python3 scripts/analyze_jtl.py $D/load`
2. Cuộn tới bảng "per label", dòng "over time", và dòng cuối "SLO (D7)".

**Nói**
> Mình phân tích trực tiếp trên file kết quả thô. Toàn bộ [5,454] mẫu không có lỗi nào. Độ trễ p95 của từng request chỉ [2 đến 4] mili giây, rất xa ngưỡng 500 mili giây mà mình đặt ra.
>
> Theo ngưỡng đã định là p95 dưới 500 mili giây và tỉ lệ lỗi dưới 1%, kết quả Load là PASS. Nhưng mình cũng phải nói thẳng rằng kết quả PASS này khá dễ, vì tải 100 thread chỉ dùng khoảng 0.6% công suất tối đa mà máy này đo được. Đây là tải dự kiến, chưa phải tải tối đa. Chỉ riêng Load mình kết luận PASS hay FAIL; Stress, Spike và Endurance mình chỉ mô tả hành vi.

### 2.4 Lockout probe (≈ 15 s)
**Làm**: `python3 scripts/demo_helpers.py lockout $D/load/results.jtl | head -4`

**Nói**
> Đây là kết quả của Lockout probe: lần sai thứ nhất trả 401, lần sai thứ hai trả 401 và tài khoản bị khoá, lần thứ ba và lần đăng nhập đúng ngay sau đó đều trả 403. Đúng như thiết kế.

*(Thoát htop bằng `q`. Dừng ghi clip.)*

---

## Clip 3: Spike, bản rút gọn (≈ 3,5 phút)

### 3.1 Giới thiệu và bắt đầu chạy (≈ 40 s)
**Làm**
1. Đổi `D` sang tên mới nếu clip này quay riêng (mục 0.3).
2. Pane trái:
   ```bash
   bash scripts/run-test.sh testplans/23120264_Spike_20261120.jmx $D/spike \
     -Jdatadir=$DATA -Jduration=120 -Jspike_delay=30 -Jspike_ramp=10 -Jspike_duration=40 \
     -Jlockout_delay=10 -Jvrt_file=$D/spike-errors.jtl
   ```
3. Khi log in `summary +`, mở htop ở pane phải (mục 0.4), bấm `H`.

**Nói**
> Kịch bản thứ hai là Spike, mô phỏng một đợt tăng tải đột ngột. Có 50 thread chạy nền, rồi đến giây thứ 30 thì 2,500 thread đổ vào trong 10 giây, với think time ngắn. Gấp 50 lần số thread nền, và tải đề nghị vượt qua mức bình nguyên khoảng 8 đến 9 nghìn request mỗi giây mà máy này đạt được. Bản chính thức chạy 330 giây, bản demo này mình rút còn 120 giây.
>
> Mình ghi riêng các request lỗi ra một file, để lát nữa mở bằng View Results Tree.

### 3.2 Trong lúc chạy (≈ 90 s)
**Làm**: không thao tác. Chú ý ba giai đoạn: trước burst (giây 0–30), burst (giây 30–70), sau burst. Nhìn `Active`, `Err` và CPU htop.

**Nói**
> Giai đoạn đầu là trước burst: chỉ 50 thread, rất nhẹ. Bây giờ burst bắt đầu, số thread vọt lên [2,550]. Quan sát htop: CPU của java, tức JMeter, tăng mạnh, và node cũng tăng lên [trên 100%] CPU, nghĩa là dùng hơn một nhân. Cột lỗi bắt đầu tăng. Burst kết thúc thì số thread tụt xuống lại 50.

### 3.3 Phân tích (≈ 60 s)
**Làm**
1. `python3 scripts/analyze_jtl.py $D/spike --bucket 10`: chỉ vào bảng "over time" (cột p95 theo từng đoạn).
2. `python3 scripts/demo_helpers.py errors $D/spike/results.jtl`: chỉ vào "by type", "by label" và "first error at".

**Nói — nhánh có lỗi**
> Nhìn theo ba giai đoạn. Trước burst, độ trễ p95 của luồng chính chỉ vài mili giây. Trong burst, p95 của luồng chính vọt lên [606] mili giây. Sau burst, nó quay lại [3] mili giây ngay lập tức. Tức là hệ thống chậm đi trong lúc bị dồn, nhưng hồi phục rất nhanh.
>
> Về lỗi: tổng cộng [3,373] lỗi, khoảng [1.4]% số request. Điều thú vị là chúng đều là ngoại lệ SocketException, chủ yếu là "Connection reset by peer", tức là kết nối bị đóng đột ngột, chứ không phải lỗi HTTP 500 từ ứng dụng. Toàn bộ lỗi nằm ở request đăng nhập của nhóm burst, và chỉ xuất hiện trong khoảng [7] giây, từ giây [36] đến [43], ngay lúc số thread đang tăng lên. Luồng chính 50 thread không bị lỗi nào.
>
> Mình chưa xác định được nguyên nhân thật sự của các lỗi reset này. Một giả thuyết là hàng đợi kết nối của hệ điều hành bị tràn, nhưng số liệu netstat của mình cho thấy "listen queue overflow" bằng 0, nên mình không dám khẳng định. Đây là chỗ cần đo thêm.
>
> Một điều quan trọng về độ tin cậy: số lỗi dao động rất mạnh giữa các lần chạy. Hai lần chạy chính thức của mình cho 6,950 lỗi và 229 lỗi, chênh nhau 30 lần. Vì vậy một lần chạy không đủ để kết luận.

**Nói — nhánh 0 lỗi (nếu lúc quay không thấy lỗi)**
> Lần chạy này mình không thấy lỗi nào. Nhưng ở hai lần chạy chính thức, mình ghi được 6,950 và 229 lỗi, và toàn bộ lỗi đều là Connection reset, nên số lỗi dao động rất mạnh giữa các lần chạy. Mình không chạy lại cho đến khi ra lỗi, mà báo cáo đúng những gì thấy.

### 3.4 View Results Tree (≈ 30 s)
**Làm** (chỉ khi có lỗi; nếu 0 lỗi thì mở ảnh `evidence/screenshots/listener-3-view-results-tree-spike.png` và nói rõ là của run-1 chính thức)
1. Thoát htop (`q`). Mở GUI: `jmeter -t testplans/23120264_Spike_20261120.jmx` (chọn **No** nếu hỏi lưu khi đóng).
2. Bấm nút `View Results Tree (errors only)` ở cây bên trái.
3. Ở ô **Filename** bấm **Browse…**, chọn `$D/spike-errors.jtl` (đường dẫn `/tmp/hw05-demo-HHMM/spike-errors.jtl`). Trong hộp thoại, gõ nhanh đường dẫn có thể mất ký tự, nên bấm chọn qua từng thư mục (`/tmp` → thư mục `hw05-demo-…`).
4. Chọn một mẫu lỗi trong danh sách, bấm tab **Response data** hoặc **Sampler result**.
5. Đóng GUI (`Cmd+Q`, **No**).

**Nói**
> Đây là View Results Tree nạp file chứa các request lỗi. Mình chọn một mẫu: đây là request đăng nhập của nhóm burst, phản hồi là "Connection reset by peer". Không có mã HTTP, vì kết nối bị đóng trước khi server kịp trả lời.
>
> *(Nếu lần quay không có lỗi:)* Lần này không có mẫu lỗi, nên mình dùng ảnh chụp từ lần chạy chính thức thứ nhất.

*(Dừng ghi clip.)*

---

## Clip 4: Stress, bản rút gọn (≈ 5,5 phút)

### 4.1 Giới thiệu và bắt đầu chạy (≈ 40 s)
**Làm**
1. Đổi `D` (mục 0.3) nếu clip quay riêng.
2. Pane trái:
   ```bash
   bash scripts/run-test.sh testplans/23120264_Stress_20261120.jmx $D/stress \
     -Jdatadir=$DATA -Jthreads=3000 -Jramp=180 -Jduration=240 \
     -Jcanary_delay=240 -Jcanary_duration=40 -Jlockout_delay=60
   ```
3. Khi log in `summary +`, mở htop ở pane phải (mục 0.4), bấm `H`.

**Nói**
> Kịch bản thứ ba là Stress. Mục đích khác với Load: không phải để phán đạt hay không đạt, mà để tìm điểm gãy của hệ thống. Mình tăng dần số thread từ 0 đến 3,000, với think time ngắn để tạo tải rất cao. Bản chính thức mất 12 phút, ramp 600 giây. Ở bản demo mình rút ramp xuống 180 giây, tổng 240 giây, nên tải tăng nhanh gấp ba lần. Vì thế điểm gãy thấy ở đây có thể khác bản chính thức.
>
> Sau khi tải chính kết thúc, mình cho một nhóm 20 thread, gọi là canary, chạy nhẹ để xem hệ thống có hồi phục không.

### 4.2 Trong lúc chạy (≈ 3 phút)
**Làm**: không thao tác. Nhìn cột `Active` (tăng đến 3,000), tốc độ `/s` và `Err` ở mỗi dòng `summary +`, và CPU `node`/`java` trong htop. Chạm khoảng giây 150 là đủ 3,000 thread; lỗi (nếu có) xuất hiện sau đó.

**Nói** (đọc số thật trên màn hình, rải trong lúc chạy)
> Số thread tăng đều. Throughput tăng theo: [1,000], rồi [2,800], [4,400], [6,300], và chạm khoảng [8,700 đến 8,900] request mỗi giây khi số thread vào khoảng 3,000. Sau đó throughput không tăng nữa dù thread vẫn đủ, tức là hệ thống đã bão hoà.
>
> Quan sát htop: node dùng khoảng một nhân CPU, có lúc [trên 100%], còn java dùng nhiều hơn. Node xử lý request trên một luồng chính nên một nhân đầy có thể là giới hạn. Đó là giả thuyết của mình, chưa kiểm chứng.
>
> Bây giờ cột lỗi bắt đầu tăng: [Err 15,426, khoảng 1%]. Lỗi xuất hiện khoảng [giây 212], đúng lúc đã đủ 3,000 thread.

*(Nếu lúc quay không thấy lỗi: nói đúng điều đó và nêu rằng bản chính thức có lỗi 0.66–1.18%.)*

### 4.3 Canary (≈ 40 s)
**Làm**: khi tải chính kết thúc (khoảng giây 240), chỉ vào log: số `Active` tụt về khoảng 20 và tốc độ về vài chục req/s.

**Nói**
> Tải chính đã kết thúc và canary bắt đầu. Cần lưu ý canary chạy sau tải, nên nó chỉ cho biết hệ thống hồi phục chứ không nói gì về lúc đang quá tải. Số liệu của canary: [391] mẫu, p95 [3] mili giây, không lỗi. Vậy sau khi giảm tải thì hệ thống trở lại bình thường.

### 4.4 Phân tích (≈ 90 s)
**Làm**
1. Thoát htop (`q`).
2. `python3 scripts/analyze_jtl.py $D/stress --bucket 30`: chỉ vào bảng "over time" (cột req/s, threads, p95, err), rồi bảng "per label" (dòng 01 POST /api/login) và phần "resources".
3. `python3 scripts/demo_helpers.py errors $D/stress/results.jtl`
4. `grep "listen queue" $D/stress/netstat-after.txt`

**Nói**
> Mình xem theo thời gian chứ không chỉ xem tổng. Nếu chỉ nhìn trung bình cả lần chạy, throughput là [5,166] request mỗi giây, nghe có vẻ bình thường. Nhưng nhìn từng đoạn thì đoạn cuối đạt gần [8,900], và đoạn đầu rất thấp vì còn ramp. Con số trung bình che mất mức bình nguyên.
>
> Phân tích lỗi: tổng [15,426] lỗi, [1.07]%. Tất cả đều là SocketException, chủ yếu "Connection reset by peer", không có mã HTTP nào. Khoảng [79]% lỗi rơi vào request đăng nhập. Mình chưa kiểm chứng được lý do; một giả thuyết là đăng nhập mở kết nối mới nhiều hơn các request khác, nhưng đó mới là giả thuyết. Độ trễ p95 của toàn run là [118] mili giây, tức vẫn dưới ngưỡng 500; điểm gãy ở đây là lỗi kết nối chứ không phải độ trễ vượt ngưỡng.
>
> Mình cũng đo tài nguyên: node CPU trung bình [82]%, tối đa [135]%, bộ nhớ node tối đa [225] MB. Mình kiểm tra netstat thì "listen queue overflow" vẫn bằng 0.

### 4.5 So với bản chính thức (≈ 30 s)
**Làm**: mở `docs/analysis/run-summary.md`, cuộn tới bảng §1, chỉ cột Stress và dòng "Lỗi", "Lỗi đầu tiên".

**Nói**
> So với ba lần chạy chính thức, nơi mình ghi nhận điểm gãy ở khoảng 2,100 thread với bình nguyên 8,100 đến 8,600 request mỗi giây, và tỉ lệ lỗi từ 0.66 đến 1.18%: cả hai đều cho thấy cùng kiểu hành vi, là throughput bão hoà ở khoảng 8 đến 9 nghìn request mỗi giây, và lỗi dạng reset kết nối khi chạm 3,000 thread. Còn nguyên nhân thật sự thì mình chưa xác định. Mình đã thử giả thuyết lỗi bắt đầu khi bộ nhớ của node vượt 300 megabyte, nhưng dữ liệu không ủng hộ: tỉ lệ lỗi của ba lần chạy gần giống nhau trong khi bộ nhớ chênh nhau gần gấp đôi.

*(Dừng ghi clip.)*

---

## Clip 5: Endurance, kết quả, hạn chế (≈ 4 phút)

### 5.1 Endurance, chiếu lại lần chạy trước (≈ 60 s)
**Làm**
1. Mở ảnh `evidence/screenshots/endurance-t400s.png`, rồi `endurance-t740s.png`.
2. `sed -n 1,5p results/endurance/run-2/analysis.txt`

**Nói**
> Kịch bản thứ tư là Endurance, tức chạy lâu ở tải ổn định để tìm ngưỡng. Vì mất 13 phút nên mình không chạy trực tiếp trong video, mà chiếu lại lần chạy trước đó, ảnh chụp và file phân tích đều nằm trong repo.
>
> Mình cho 1,200 thread, think time ngắn, tải ổn định khoảng 4,730 request mỗi giây trong 12 phút. Kết quả: không lỗi nào, p95 là 2 mili giây. Mức này thấp hơn mức ổn định tối đa mình đo được từ Stress, khoảng 7,700 request mỗi giây ở mức 2,100 thread. Mình nhắm 70% nhưng thực tế chỉ ra khoảng 61%, vì số thread mình ước lượng chứ chưa đo.
>
> Bộ nhớ của node tăng dần từ 149 lên 193 megabyte, ở cả hai lần chạy. Mình đoán có liên quan đến giỏ hàng lưu trong RAM, nhưng 12 phút chưa đủ để kết luận là rò rỉ bộ nhớ.

### 5.2 HTML report và cảnh báo về percentile (≈ 45 s)
**Làm**: `open results/load/run-1/report/index.html`. Trong báo cáo, bấm "Statistics" và "Charts → Response Times → Response Times Over Time".

**Nói**
> Đây là HTML report do JMeter tự sinh. Mình lưu ý một điểm: percentile trong báo cáo HTML có thể khác với percentile tính trực tiếp từ file kết quả thô. Ở Stress, bảng HTML ghi p95 khoảng 1,000 mili giây, trong khi tính từ file thô chỉ là 169. Vì vậy các số liệu chính thức của mình tính từ file thô bằng script phân tích. Nguyên nhân của chênh lệch này mình chưa xác định.

### 5.3 Ba loại listener (≈ 45 s)
**Làm**
1. Mở GUI với plan Load (`jmeter -t testplans/23120264_Load_20261120.jmx`). Bấm Summary Report, **Browse…** chọn `results/load/run-1/results.jtl`.
2. `File → Open` plan Stress, bấm Aggregate Report, **Browse…** chọn `results/probe/stress-run1-620-660s.jtl`. (Nếu thấy chậm, mở ảnh `listener-1` và `listener-2` thay thế.)
3. Đóng GUI.

**Nói**
> Đây là Summary Report của Load, nạp từ file kết quả thô. Đây là Aggregate Report của Stress. File Stress gốc nặng 600 megabyte, quá nặng cho giao diện, nên mình chỉ nạp một lát cắt 40 giây ở đỉnh tải. Vì vậy tỉ lệ lỗi 7.9% trên màn hình là của lát cắt đó, không phải của cả lần chạy, vốn chỉ từ 0.66 đến 1.18%. Còn View Results Tree thì mình đã mở ở phần Spike.

### 5.4 Tổng kết (≈ 45 s)
**Làm**: mở `docs/analysis/run-summary.md`, bảng §1 (Load, Spike, Stress, Endurance). Chỉ từng cột khi nói.

**Nói**
> Tóm lại các kết quả chính thức: Load đạt cả ba lần, 0 lỗi, p95 là 3 mili giây. Spike hai lần chạy có 6,950 và 229 lỗi, đều là lỗi reset kết nối, và hồi phục ngay sau burst. Stress bão hoà ở khoảng 8 đến 8.6 nghìn request mỗi giây, lỗi từ 0.66 đến 1.18%, canary hồi phục. Endurance ổn định 12 phút không lỗi.

### 5.5 Hạn chế (≈ 40 s)
**Làm**: mở `docs/analysis/run-summary.md` mục "4. Điểm cần ghi vào báo cáo" (dòng Hạn chế) hoặc để nguyên bảng.

**Nói**
> Mình cần nói rõ các hạn chế của phép đo. Một, JMeter và backend chạy trên cùng một máy nên chúng tranh tài nguyên của nhau, và chưa tách được ảnh hưởng của loopback. Hai, mô hình tải là closed, nên có thể bị hiện tượng coordinated omission làm đẹp số liệu độ trễ. Ba, dữ liệu là dữ liệu tổng hợp, và mỗi kịch bản chỉ chạy hai đến ba lần, trong khi kết quả Spike dao động tới 30 lần. Bốn, nguyên nhân của các lỗi reset kết nối mình chưa xác định được. Cuối cùng, monitor CPU phiên bản đầu của mình đo thấp khoảng 35 đến 50% ở tải nặng, mình đã phát hiện, sửa lại, và chỉ dùng số CPU từ phiên bản đã sửa.

### 5.6 Kết (≈ 20 s)
**Làm**: mở trang GitHub repo `https://github.com/nphoang-itus/hw05-performance-testing` trên trình duyệt (chỉ hiện thư mục `testplans`, `data`, `results`).

**Nói**
> Toàn bộ test plan, dữ liệu, file kết quả thô, báo cáo, ảnh chụp và phân tích đều nằm trong repo GitHub của mình. Ngoài phần demo này, mình còn có phần phân tích AI, đề xuất tích hợp kiểm thử hiệu năng liên tục, và một video riêng về Agent Skill. Cảm ơn mọi người đã xem.

---

## Phần cuối: kiểm tra sau khi quay

- [ ] Mỗi clip chạy trực tiếp: thấy JMeter (log terminal) **và** htop trong cùng khung hình.
- [ ] Lệnh có `-J` hiện rõ trên màn hình.
- [ ] Đã nói rõ: chạy trực tiếp là bản rút gọn; Endurance và các số "chính thức" là các lần chạy trước.
- [ ] Mọi số nói ra đều là số trên màn hình lúc quay hoặc có trong `docs/analysis/run-summary.md`.
- [ ] Không nói "server sập/crash"; giả thuyết nào cũng nói rõ là chưa kiểm chứng.
- [ ] Không lộ thông tin nhạy cảm trên màn hình (token, email cá nhân, tab trình duyệt khác).
- [ ] Giọng bạn, tiếng Việt, nghe rõ, tổng ≥ 6 phút.
- [ ] Upload YouTube **Unlisted**; gửi link để gắn vào README và CHECKLIST.

## Nếu có sự cố khi quay

| Sự cố | Cách xử lý |
|---|---|
| `refusing to reuse existing ...` | Đổi tên `D` (mục 0.3) rồi chạy lại |
| htop chỉ thấy `node` | `q`, rồi chạy lại lệnh htop **không** có `sleep` (JMeter chưa kịp khởi động lúc đó) |
| Spike 0 lỗi | Dùng nhánh "0 lỗi", không chạy lại cho đến khi ra lỗi |
| Stress không thấy lỗi | Nói đúng điều quan sát được, nêu bản chính thức có lỗi 0.66–1.18% |
| Gõ đường dẫn trong hộp thoại Open của JMeter bị mất ký tự | Bấm chọn qua từng thư mục thay vì gõ |
| Nói vấp hoặc lệch số | Quay lại **cảnh đó** rồi ghép, không cần quay lại cả clip |
