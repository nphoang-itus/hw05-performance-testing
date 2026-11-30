# Lời thuyết minh gợi ý cho video demo test

Đi kèm `docs/demo-video-script.md` (thao tác, lệnh, thời lượng). File này là **lời nói tự nhiên theo từng cảnh** để bạn đọc. Bạn là người thuyết minh nên hãy sửa cho hợp giọng của mình (đổi "mình" thành "em" hay "tôi" tuỳ ý) và đọc thử một lượt trước khi quay.

## Cách dùng

- Các số trong dấu **[ ]** là số **lấy từ lần chạy thử của tôi** (xem bảng ngay dưới). Khi quay thật, số trên màn hình sẽ lệch một chút, nên **hãy đọc số bạn nhìn thấy trên màn hình**, đừng đọc số trong ngoặc.
- Các số không có dấu ngoặc là số của các lần chạy chính thức, lấy từ `docs/analysis/run-summary.md`. Đọc nguyên số đó được.
- Chỗ có **(Nếu …)** là nhánh tuỳ kết quả thực tế lúc quay. Chọn nhánh đúng với điều bạn thấy.

## Kết quả lần chạy thử của tôi (14:13–14:23, 30/11/2026)

Tôi đã chạy đúng 3 lệnh rút gọn trong kịch bản trên máy này, dữ liệu ở `/tmp/hw05-rehearsal-1413/` (ngoài repo, không phải kết quả chính thức). Máy bạn dùng song song có thể cho số khác, đặc biệt ở Spike.

| Bản rút gọn | Thời gian chạy thật (kể cả chuẩn bị ≈ 25 s) | Kết quả |
|---|---|---|
| **Load** (100 thread, ramp 20 s, 120 s) | ≈ 2 phút 3 giây | 5,454 mẫu, **0 lỗi**, p95 **3 ms**, ≈ 49 req/s ở cuối; node CPU tối đa 10%, RSS tối đa 110 MB; lockout probe 20 mẫu |
| **Spike** (nền 50, burst 2,500 vào giây 30) | ≈ 2 phút 4 giây | 243,738 mẫu, **3,373 lỗi** (1,38%), **toàn bộ lỗi** là `SocketException` (Connection reset by peer 3,265; Broken pipe 96; Connection reset 12), **toàn bộ lỗi** nằm ở label `SPIKE 01 POST /api/login` của nhóm burst, trong khoảng giây 36,6–43,1 (khi có ≈ 2,276 thread). **Luồng chính 0 lỗi** nhưng p95 lên 606 ms ở bucket 30–60 s rồi 241 ms, **về 3 ms** sau khi burst kết thúc. node CPU tối đa 128%, java 270% |
| **Stress** (3,000 thread, ramp 180 s, 240 s) | ≈ 5 phút | 1,446,932 mẫu, **15,426 lỗi** (1,07%), toàn bộ là `SocketException` (Connection reset by peer 14,968; Broken pipe 353; Connection reset 105). Lỗi đầu tiên ở **giây 212,5**, lúc đã đủ 3,000 thread; 79% lỗi nằm ở login (login lỗi 5,57% số request của nó). Throughput đi lên ≈ 8,7–8,9k req/s ở giây 150–210. p95 toàn run **118 ms**, **không bao giờ ≥ 500 ms**. Canary 391 mẫu, p95 3 ms, 0 lỗi. node CPU trung bình 82% (tối đa 135%), java tối đa 220%, RSS node tối đa 225 MB. `listen queue overflow` = 0 |

Hai điều rút ra cho lúc quay:
1. Stress rút gọn **có gãy** (lỗi `Connection reset` xuất hiện khi chạm 3,000 thread), nên cảnh này có cái để chỉ. Điểm khác bản chính thức: ở bản rút gọn p95 không vượt 500 ms, chỉ có lỗi kết nối. Đừng nói "giống hệt bản chính thức".
2. Spike rút gọn ra lỗi, nhưng số lỗi dao động rất mạnh giữa các lần (bản chính thức: 6,950 và 229). Nếu lần quay của bạn ra ít lỗi hơn hoặc 0 lỗi, dùng nhánh "(Nếu 0 lỗi)" bên dưới.

---

## Clip 1: Giới thiệu và cấu trúc test (≈ 4 phút)

**1.1 Mở đầu** *(cảnh: terminal, rồi ảnh fastfetch)*

> Xin chào, mình là Nguyễn Phúc Hoàng, MSSV 23120264, lớp CQ2023/3. Đây là video demo bài tập 5, Performance Testing, môn Kiểm thử phần mềm. Mình dùng JMeter để test hiệu năng backend của hệ thống EShop, và dùng Claude Code để hỗ trợ thiết kế test plan.
>
> Đây là máy mình dùng: MacBook Pro chip M4, 10 nhân, RAM 16 gigabyte. Điểm cần lưu ý là JMeter và backend EShop đều chạy trên cùng một máy này, nên hai bên cùng tranh CPU và bộ nhớ. Mình sẽ nhắc lại điều này ở phần hạn chế.

**1.2 Workflow và nhóm endpoint** *(cảnh: `docs/endpoint-proposal.md` hoặc bảng D3 trong `docs/test-design.md`)*

> Nhóm mình chọn ba nhóm endpoint. Một là auth-heavy, tức là đăng nhập. Hai là read-heavy, gồm tìm kiếm sản phẩm và xem chi tiết sản phẩm. Ba là transactional, gồm thêm vào giỏ hàng và thanh toán.
>
> Cả bốn kịch bản dùng chung một workflow gồm bảy request cho mỗi vòng lặp: đăng nhập, bốn request đọc sản phẩm, thêm giỏ hàng, rồi checkout. Vì có bốn request đọc trên bảy nên đây vẫn là tải thiên về đọc.

**1.3 Tên file và dữ liệu** *(cảnh: `ls testplans data`)*

> Các test plan đặt tên theo quy ước: mã số sinh viên, loại kịch bản, rồi ngày. Mình có bốn plan là Load, Stress, Spike và thêm Endurance. Dữ liệu nằm trong thư mục data, dưới dạng file CSV.

**1.4 Cấu trúc plan trong GUI** *(cảnh: mở plan Load trong JMeter GUI, lần lượt chỉ từng thành phần)*

> Mình mở plan Load trong giao diện JMeter để giới thiệu cấu trúc. Chỉ để xem cấu trúc thôi, còn khi đo thì mình luôn chạy bằng dòng lệnh, vì giao diện đồ hoạ ăn bộ nhớ và làm méo kết quả.
>
> Thread Group này có 100 thread, ramp-up 60 giây, chạy tổng cộng 360 giây. Đây là tải dự kiến bình thường của hệ thống.
>
> Đây là CSV Data Set Config. Mỗi người dùng ảo lấy một tài khoản riêng từ file users.csv, và từ khoá tìm kiếm với mã sản phẩm từ file browse.csv. Không có giá trị nào được viết cứng trong plan.
>
> Request đầu tiên là đăng nhập. Mình dùng JSON Extractor để lấy token từ phản hồi, rồi gắn token đó vào các request giỏ hàng và checkout.
>
> Về assertion, mình kiểm tra nội dung chứ không chỉ mã trạng thái. Lý do là backend này trả về mã 200 kèm một đối tượng rỗng khi mã sản phẩm không tồn tại. Nếu chỉ kiểm mã 200 thì lỗi đó sẽ lọt qua, nên mình kiểm thêm trường id trong kết quả.
>
> Đây là If Controller. Nếu đăng nhập thất bại thì sáu request sau được bỏ qua, để không sinh ra hàng loạt lỗi 401 vô nghĩa do thiếu token.
>
> Giữa các request có Uniform Random Timer, tức là think time ngẫu nhiên từ một đến ba giây, để mô phỏng người dùng thật.
>
> Cuối cùng là Lockout probe. Hệ thống khoá tài khoản sau hai lần đăng nhập sai. Năm thread riêng chạy một lần với tài khoản dành riêng để kiểm tra đúng chuỗi 401, 401, 403, 403, và nó không ảnh hưởng đến luồng chính.

**1.5 Hai plan còn lại và ba loại listener** *(cảnh: mở nhanh plan Stress, Spike)*

> Plan Stress tăng dần đến 3,000 thread trong 600 giây, với think time ngắn từ 0.1 đến 0.4 giây. Plan Spike có nền 50 thread, rồi đột ngột thêm 2,500 thread trong 10 giây.
>
> Ba plan dùng ba loại listener khác nhau theo yêu cầu: Load dùng Summary Report, Stress dùng Aggregate Report, và Spike dùng View Results Tree, chỉ ghi các request lỗi để tránh tràn bộ nhớ.

*(Đóng GUI, chọn No khi hỏi lưu.)*

**1.6 Dữ liệu và bước reset** *(cảnh: `data/browse.csv`, `data/users.csv`, rồi `sed -n 1,10p scripts/prepare-run.sh`)*

> Dữ liệu gồm 2,000 người dùng và 500 sản phẩm. Điểm quan trọng là backend tự reseed cơ sở dữ liệu mỗi lần khởi động. Mình tận dụng điều đó để làm bước reset: trước mỗi lần chạy, script khởi động lại backend, tức là xoá luôn trạng thái khoá tài khoản, giỏ hàng và đơn hàng, rồi seed lại dữ liệu, chờ cho backend rảnh rồi mới chạy test. Nhờ vậy lần chạy sau không bị ảnh hưởng bởi lần trước.

---

## Clip 2: Load (≈ 3 phút)

**2.1 Trước khi chạy** *(cảnh: gõ lệnh, nhìn lệnh trên màn hình)*

> Bây giờ mình chạy thật. Đây là bản rút gọn để demo: ramp-up 20 giây và chạy 120 giây, thay vì 360 giây như bản chính thức. Các tham số rút gọn hiện ngay trong lệnh. Bản chính thức đã chạy ba lần trước đó, và file kết quả thô nằm trong repo.
>
> Bên trái là log của JMeter, bên phải là htop chỉ hiển thị hai tiến trình: node là backend, java là JMeter.

**2.2 Trong lúc chạy chuẩn bị** *(cảnh: log prepare)*

> Script đang khởi động lại backend, seed 500 sản phẩm cùng hơn 2,000 tài khoản, rồi chờ backend rảnh.

**2.3 Trong lúc chạy** *(cảnh: log JMeter, htop; nói trong khoảng 60–90 giây)*

> Số thread tăng dần đến 100. Throughput đi vào khoảng [49] request mỗi giây. Con số này khớp với công thức: 100 thread chia cho thời gian một vòng, gồm phản hồi vài mili giây cộng think time trung bình 2 giây, ra xấp xỉ 50 request mỗi giây. Ở các lần chạy chính thức, throughput là 49.5 đến 49.7.
>
> Cột lỗi báo [0]. Về tài nguyên, node gần như rảnh, CPU chỉ vài phần trăm. Với tải này thì hệ thống rất thoải mái.

**2.4 Phân tích** *(cảnh: `python3 scripts/analyze_jtl.py $D/load`)*

> Mình phân tích trực tiếp trên file kết quả thô. Toàn bộ [5,454] mẫu không có lỗi nào. Độ trễ p95 của từng request chỉ [2 đến 4] mili giây, rất xa ngưỡng 500 mili giây mà mình đặt ra.
>
> Theo ngưỡng đã định là p95 dưới 500 mili giây và tỉ lệ lỗi dưới 1%, kết quả Load là PASS. Nhưng mình cũng phải nói thẳng rằng kết quả PASS này khá dễ, vì tải 100 thread chỉ dùng khoảng 0.6% công suất tối đa mà máy này đo được. Đây là tải dự kiến, chưa phải tải tối đa. Chỉ riêng Load mình kết luận PASS hay FAIL; Stress, Spike và Endurance mình chỉ mô tả hành vi.

**2.5 Lockout** *(cảnh: lệnh grep LOCKOUT)*

> Đây là kết quả của Lockout probe: lần sai thứ nhất trả 401, lần sai thứ hai trả 401 và tài khoản bị khoá, lần thứ ba và lần đăng nhập đúng ngay sau đó đều trả 403. Đúng như thiết kế.

---

## Clip 3: Spike (≈ 3,5 phút)

**3.1 Giới thiệu** *(trước khi chạy)*

> Kịch bản thứ hai là Spike, mô phỏng một đợt tăng tải đột ngột. Có 50 thread chạy nền, rồi đến giây thứ 30 thì 2,500 thread đổ vào trong 10 giây, với think time ngắn. Gấp 50 lần tải nền, vượt qua mức bình nguyên khoảng 8 đến 9 nghìn request mỗi giây mà máy này đạt được. Bản chính thức chạy 330 giây, bản demo này mình rút còn 120 giây.
>
> Mình ghi riêng các request lỗi ra một file để lát nữa mở bằng View Results Tree.

**3.2 Trong lúc chạy** *(cảnh: log + htop, chia ba giai đoạn)*

> Giai đoạn đầu là trước burst: chỉ 50 thread, rất nhẹ. Bây giờ burst bắt đầu, số thread vọt lên [2,550]. Quan sát htop: CPU của java, tức JMeter, tăng mạnh, và node cũng tăng lên [trên 100%] CPU, nghĩa là dùng hơn một nhân. Cột lỗi bắt đầu tăng. Burst kết thúc thì số thread tụt xuống lại 50.

**3.3 Phân tích — nhánh có lỗi** *(cảnh: `analyze_jtl.py $D/spike --bucket 10` rồi đếm loại lỗi)*

> Nhìn theo ba giai đoạn. Trước burst, độ trễ p95 của luồng chính chỉ vài mili giây. Trong burst, p95 của luồng chính vọt lên [606] mili giây. Sau burst, nó quay lại [3] mili giây ngay lập tức. Tức là hệ thống chậm đi trong lúc bị dồn, nhưng hồi phục rất nhanh.
>
> Về lỗi: tổng cộng [3,373] lỗi, khoảng [1.4]% số request. Điều thú vị là chúng đều là ngoại lệ `SocketException`, chủ yếu là "Connection reset by peer", tức là kết nối bị đóng đột ngột, chứ không phải lỗi HTTP 500 từ ứng dụng. Toàn bộ lỗi nằm ở request đăng nhập của nhóm burst, và chỉ xuất hiện trong khoảng [7] giây (từ giây [36] đến [43]), ngay lúc số thread đang tăng lên. Luồng chính 50 thread không bị lỗi nào.
>
> Mình chưa xác định được nguyên nhân thật sự của các lỗi reset này. Một giả thuyết là hàng đợi kết nối của hệ điều hành bị tràn, nhưng số liệu `netstat` của mình cho thấy "listen queue overflow" bằng 0, nên mình không dám khẳng định. Đây là chỗ cần đo thêm.
>
> Một điều quan trọng về độ tin cậy: số lỗi dao động rất mạnh giữa các lần chạy. Hai lần chạy chính thức của mình cho 6,950 lỗi và 229 lỗi, chênh nhau 30 lần. Vì vậy một lần chạy không đủ để kết luận.

**3.3' Nhánh 0 lỗi (nếu lúc quay không thấy lỗi)**

> Lần chạy này mình không thấy lỗi nào. Nhưng ở hai lần chạy chính thức, mình ghi được 6,950 và 229 lỗi, và toàn bộ lỗi đều là Connection reset, nên số lỗi dao động rất mạnh giữa các lần chạy. Mình không chạy lại cho đến khi ra lỗi, mà báo cáo đúng những gì thấy.

**3.4 View Results Tree** *(cảnh: GUI, listener View Results Tree, Browse tới file lỗi, chọn một mẫu)*

> Đây là View Results Tree nạp file chứa các request lỗi. Mình chọn một mẫu: đây là request đăng nhập của nhóm burst, phản hồi là "Connection reset by peer". Không có mã HTTP, vì kết nối bị đóng trước khi server kịp trả lời.
>
> (Nếu lần quay không có lỗi: "Lần này không có mẫu lỗi, mình dùng ảnh chụp từ lần chạy chính thức thứ nhất.")

---

## Clip 4: Stress (≈ 5,5 phút)

**4.1 Giới thiệu**

> Kịch bản thứ ba là Stress. Mục đích khác với Load: không phải để phán đạt hay không đạt, mà để tìm điểm gãy của hệ thống. Mình tăng dần số thread từ 0 đến 3,000, với think time ngắn để tạo tải rất cao. Bản chính thức mất 12 phút, ramp 600 giây. Ở bản demo mình rút ramp xuống 180 giây, tổng 240 giây, nên tải tăng nhanh gấp ba lần. Vì thế điểm gãy thấy ở đây có thể khác bản chính thức.
>
> Sau khi tải chính kết thúc, mình cho một nhóm 20 thread, gọi là canary, chạy nhẹ để xem hệ thống có hồi phục không.

**4.2 Trong lúc chạy** *(cảnh: log + htop; nói rải trong ≈ 2,5 phút, đọc số thật trên màn hình)*

> Số thread tăng đều. Throughput tăng theo: [1,000], rồi [2,800], [4,400], [6,300], và chạm khoảng [8,700 đến 8,900] request mỗi giây khi số thread vào khoảng 3,000. Sau đó throughput không tăng nữa dù thread vẫn có, tức là hệ thống đã bão hoà.
>
> Quan sát htop: node dùng khoảng một nhân CPU, có lúc [trên 100%], còn java dùng nhiều hơn. Node xử lý request trên một luồng chính nên một nhân đầy có thể là giới hạn. Đó là giả thuyết của mình, chưa kiểm chứng.
>
> Bây giờ cột lỗi bắt đầu tăng: [Err: 15,426, khoảng 1%]. Lỗi xuất hiện khoảng [giây 212], đúng lúc đã đủ 3,000 thread.

**4.3 Canary** *(cảnh: log khi sang giai đoạn canary)*

> Tải chính đã kết thúc và canary bắt đầu. Cần lưu ý canary chạy **sau** tải, nên nó chỉ cho biết hệ thống hồi phục chứ không nói gì về lúc đang quá tải. Số liệu của canary: [391] mẫu, p95 [3] mili giây, không lỗi. Vậy sau khi giảm tải thì hệ thống trở lại bình thường.

**4.4 Phân tích** *(cảnh: `analyze_jtl.py $D/stress --bucket 30`, chỉ vào bảng theo thời gian)*

> Mình xem theo thời gian chứ không chỉ xem tổng. Nếu chỉ nhìn trung bình cả lần chạy, throughput là [5,166] request mỗi giây, nghe có vẻ bình thường. Nhưng nhìn từng đoạn thì đoạn cuối đạt gần [8,900], và đoạn đầu rất thấp vì còn ramp. Con số trung bình che mất mức bình nguyên.
>
> Phân tích lỗi: tổng [15,426] lỗi, [1.07]%. Tất cả đều là `SocketException`, chủ yếu "Connection reset by peer", không có mã HTTP nào. Khoảng [79]% lỗi rơi vào request đăng nhập. Mình chưa kiểm chứng được lý do; một giả thuyết là đăng nhập mở kết nối mới nhiều hơn các request khác, nhưng đó mới là giả thuyết. Độ trễ p95 của toàn run là [118] mili giây, tức vẫn dưới ngưỡng 500; điểm gãy ở đây là lỗi kết nối chứ không phải độ trễ vượt ngưỡng.
>
> Mình cũng đo tài nguyên: node CPU trung bình [82]%, tối đa [135]%, bộ nhớ node tối đa [225] MB. Mình cũng kiểm tra `netstat` thì "listen queue overflow" vẫn bằng 0.

**4.5 So với bản chính thức**

> So với ba lần chạy chính thức, nơi mình ghi nhận điểm gãy ở khoảng 2,100 thread với bình nguyên 8,100 đến 8,600 request mỗi giây, và tỉ lệ lỗi từ 0.66 đến 1.18%: cả hai đều cho thấy cùng kiểu hành vi, là throughput bão hoà ở khoảng 8 đến 9 nghìn request mỗi giây, và lỗi dạng reset kết nối khi chạm 3,000 thread. Còn nguyên nhân thật sự thì mình chưa xác định. Mình đã thử giả thuyết lỗi bắt đầu khi bộ nhớ của node vượt 300 megabyte, nhưng dữ liệu không ủng hộ: tỉ lệ lỗi của ba lần chạy gần giống nhau trong khi bộ nhớ chênh nhau gần gấp đôi.

---

## Clip 5: Endurance, kết quả và hạn chế (≈ 4 phút)

**5.1 Endurance** *(cảnh: ảnh `endurance-t400s.png`, `endurance-t740s.png`, và `analysis.txt` của run-2)*

> Kịch bản thứ tư là Endurance, tức chạy lâu ở tải ổn định để tìm ngưỡng. Vì mất 13 phút nên mình không chạy trực tiếp trong video, mà chiếu lại lần chạy trước đó, ảnh chụp và file phân tích đều nằm trong repo.
>
> Mình cho 1,200 thread, think time ngắn, tải ổn định khoảng 4,730 request mỗi giây trong 12 phút. Kết quả: không lỗi nào, p95 là 2 mili giây. Mức này thấp hơn mức ổn định tối đa mình đo được từ Stress, khoảng 7,700 request mỗi giây ở mức 2,100 thread. Mình nhắm 70% nhưng thực tế chỉ ra khoảng 61%, vì số thread mình ước lượng chứ chưa đo.
>
> Bộ nhớ của node tăng dần từ 149 lên 193 megabyte, ở cả hai lần chạy. Mình đoán có liên quan đến giỏ hàng lưu trong RAM, nhưng 12 phút chưa đủ để kết luận là rò rỉ bộ nhớ.

**5.2 HTML report và cảnh báo về percentile** *(cảnh: mở `report/index.html` của một run chính thức)*

> Đây là HTML report do JMeter tự sinh. Mình lưu ý một điểm: percentile trong báo cáo HTML có thể khác với percentile tính trực tiếp từ file kết quả thô. Ở Stress, bảng HTML ghi p95 khoảng 1,000 mili giây, trong khi tính từ file thô chỉ là 169. Vì vậy các số liệu chính thức của mình tính từ file thô bằng script phân tích. Nguyên nhân của chênh lệch này mình chưa xác định.

**5.3 Ba listener** *(cảnh: GUI, Summary Report với `results/load/run-1/results.jtl`; Aggregate Report với lát cắt Stress)*

> Đây là Summary Report của Load, nạp từ file kết quả thô. Đây là Aggregate Report của Stress. File Stress gốc nặng 600 megabyte, quá nặng cho giao diện nên mình chỉ nạp một lát cắt 40 giây ở đỉnh tải, nên tỉ lệ lỗi 7.9% trên màn hình là của lát cắt đó, không phải của cả lần chạy, vốn chỉ từ 0.66 đến 1.18%. Còn View Results Tree thì mình đã mở ở phần Spike.

**5.4 Tổng kết** *(cảnh: bảng §1 trong `docs/analysis/run-summary.md`)*

> Tóm lại các kết quả chính thức: Load đạt cả ba lần, 0 lỗi, p95 là 3 mili giây. Spike hai lần chạy có 6,950 và 229 lỗi, đều là lỗi reset kết nối, và hồi phục ngay sau burst. Stress bão hoà ở khoảng 8 đến 8.6 nghìn request mỗi giây, lỗi từ 0.66 đến 1.18%, canary hồi phục. Endurance ổn định 12 phút không lỗi.

**5.5 Hạn chế**

> Mình cần nói rõ các hạn chế của phép đo. Một, JMeter và backend chạy trên cùng một máy nên chúng tranh tài nguyên của nhau, và chưa tách được ảnh hưởng của loopback. Hai, mô hình tải là closed, nên có thể bị hiện tượng coordinated omission làm đẹp số liệu độ trễ. Ba, dữ liệu là dữ liệu tổng hợp, và mỗi kịch bản chỉ chạy hai đến ba lần, trong khi kết quả Spike dao động tới 30 lần. Bốn, nguyên nhân của các lỗi reset kết nối mình chưa xác định được. Cuối cùng, monitor CPU phiên bản đầu của mình đo thấp khoảng 35 đến 50% ở tải nặng, mình đã phát hiện, sửa lại, và chỉ dùng số CPU từ phiên bản đã sửa.

**5.6 Kết**

> Toàn bộ test plan, dữ liệu, file kết quả thô, báo cáo, ảnh chụp và phân tích đều nằm trong repo GitHub của mình. Ngoài phần demo này, mình còn có phần phân tích AI, đề xuất tích hợp kiểm thử hiệu năng liên tục, và một video riêng về Agent Skill. Cảm ơn mọi người đã xem.

---

## Lưu ý cuối

- Câu nói ở 3.3 về "hàng đợi kết nối" là **giả thuyết chưa kiểm chứng**; giữ nguyên cách diễn đạt "không dám khẳng định".
- Đừng nói "hệ thống sập" hay "server crash": backend không restart và không ghi log lỗi trong các lần chạy; kết nối bị reset là điều quan sát được, nguyên nhân chưa rõ.
- Nếu bạn nói vấp hoặc lệch số, quay lại cảnh đó rồi ghép; không cần quay lại cả clip.
