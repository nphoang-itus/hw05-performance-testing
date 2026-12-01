# Rà soát test plan 2.1 (Load, Stress, Spike)

Phạm vi: các file trong `testplans/` do `scripts/gen_jmx.py` sinh (bản nháp đầu lưu ở `docs/ai/drafts/*.draft1.jmx`), dữ liệu do `scripts/seed_data.py` sinh. Mục này ghi **những gì đã chạy thật** và **những gì chưa**. Phần "AI sai ở đâu" cần bạn đối chiếu và viết lại bằng lời của mình cho báo cáo (CHECKLIST 2.1, mục Human review).

## 1. AI (Claude) sai hoặc thiếu gì, phát hiện bằng cách nào

| # | Lỗi | Phát hiện bởi | Nguyên nhân (nhận định của Claude) | Sửa |
|---|---|---|---|---|
| 1 | Seed chỉ tạo được 425/500 sản phẩm: nhóm accessories chỉ có 75 tổ hợp tên duy nhất, trong khi cần 150 | Chạy `prepare-run.sh` lần đầu, script tự báo `could not build 500 unique product names (got 425)` | Claude không đếm số tổ hợp trước khi chọn danh sách tên. Lỗi lập luận, không phải giới hạn model | Thêm chiều `VARIANTS` cho accessories |
| 2 | Lockout probe không chạy: `Invalid duration 0 set in Thread Group` | Smoke test đầu tiên, JMeter in lỗi và không có mẫu `LOCKOUT` nào trong `.jtl`; luồng chính vẫn xanh nên dễ bỏ sót nếu chỉ nhìn error% | Claude bật `scheduler` nhưng để trống `duration`. Đây là ràng buộc riêng của JMeter Thread Group (scheduler bật thì duration phải > 0). Có trong bản nháp đầu (`docs/ai/drafts/*.draft1.jmx`, dòng `ThreadGroup.duration` rỗng) | `duration` mặc định 120 s (`-Jlockout_duration`); thread vẫn dừng sau 1 loop |
| 3 | Lệnh kiểm thử của Claude treo vì đặt `-Jlockout_delay=500` | Lệnh quá 120 s bị chuyển nền | JMeter chỉ kết thúc khi mọi Thread Group xong, kể cả nhóm chờ delay. Lỗi dùng công cụ của Claude, không phải lỗi plan | Chạy lại với delay ngắn; ghi chú để khỏi lặp lại khi chạy chính thức |

Điểm cần lưu ý cho phần "vì sao AI sai": #1 và #3 là lỗi thao tác và tính toán của chính Claude, #2 là kiến thức đặc thù công cụ mà bản nháp không kiểm chứng được nếu chỉ đọc XML.

## 2. Đã kiểm chứng bằng chạy thật (bản thu nhỏ, 1–3 thread, mỗi lần 12–40 s)

- Luồng 7 request chạy đúng ở cả ba plan, mọi assertion pass, 0% lỗi (Load 38 mẫu, Stress 171 mẫu, Spike 38 mẫu).
- Lockout probe đúng hành vi đã ghi trong KB: sai lần 1 và 2 trả 401, lần 3 trả 403, nhập đúng ngay sau đó vẫn 403. Các mẫu này được tính **pass** (assertion có "Ignore Status"), nên không làm sai error%.
- Phép thử âm (dữ liệu cố ý sai):
  - Mật khẩu sai: login trả 401 bị tính lỗi, **6 request sau bị If Controller bỏ qua** (không sinh hàng loạt 401/403 do thiếu token).
  - `product_id` lạ (99999) và keyword không có kết quả: server vẫn trả HTTP 200, **nhưng JSON Assertion đánh dấu lỗi** (`No results for path: $['id']`). Nếu chỉ kiểm status code thì lỗi này lọt hoàn toàn.
- Canary (Stress) và nhóm burst (Spike) khởi động đúng thời điểm, label tách riêng (`CANARY …`, `SPIKE …`) nên lọc thống kê theo giai đoạn được.
- View Results Tree (Spike) ghi file lỗi riêng qua `-Jvrt_file`; với 0 lỗi file chỉ có dòng header, đúng kỳ vọng.
- `scripts/prepare-run.sh` (restart + seed + sinh CSV) mất khoảng 4 giây; `login` spot-check 23 tài khoản.

## 3. Chưa làm / chưa kiểm chứng

- **Chưa chạy tải thật** (100/600/500 thread). Mọi con số tham số trong `docs/test-design.md` §3 vẫn là giá trị khởi đầu. Chưa biết điểm gãy của máy này, nên cần chạy thăm dò Stress (D15) trước khi chốt.
- **Chưa mở các `.jmx` trong JMeter GUI.** Các file chỉ được nạp bằng CLI. Bạn nên mở từng file một lần để kiểm tra cây element hiển thị đúng, và để chụp ảnh cho báo cáo.
- **Chưa có plan Endurance** (D16 phụ thuộc kết quả Stress).
- Chưa đo tỷ lệ `Connect > 0` và `TIME_WAIT` (D17) vì chỉ có ý nghĩa ở tải thật.
- Chưa kiểm tra độ lệch thời gian của CSV: 2,000 user dùng quay vòng (recycle). Ở Stress, mỗi user sẽ đăng nhập lặp lại nhiều lần trong một lần chạy; điều này vô hại với đăng nhập đúng nhưng nên ghi vào báo cáo.

## 4. Ghi chú của sinh viên (tự điền)

> Sinh viên khai đã mở các plan trong GUI và review (01/12/2026). Các ô dưới đây chưa được điền nội dung; phần review bằng lời của sinh viên cần ghi ở đây hoặc trong `docs/report.md` §3.5.

- [ ] AI sai/thiếu gì mà bạn tự phát hiện thêm khi mở file trong GUI:
- [ ] Giải thích vì sao (chất lượng prompt / giới hạn model / đặc thù endpoint):
