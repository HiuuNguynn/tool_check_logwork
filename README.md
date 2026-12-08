# Backlog Logwork Report

Công cụ thống kê ticket Backlog để kiểm tra logwork trước khi chốt performance.
Đọc trực tiếp từ Backlog API. Thao tác ghi duy nhất là nút **Update** ở tab
G-Task của màn PM — chỉ ghi field `Actual Hours` của G-Task, và chỉ khi bấm nút.

## Tool làm gì

**Bảng theo ticket** — mỗi dòng một ticket với đầy đủ các cột cần đối chiếu:

| Key | Summary | Start Date | Due Date | Actual End-date | Estimate | Actual | Re-estimate | Status | Rule |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |

**Bảng theo ngày** — gom ticket theo ngày làm việc, cộng tổng Actual hours, đối chiếu
với mốc 8h/ngày, và nếu có cấu hình ACMS token thì đối chiếu thêm với **Time dự án**
(tool báo cáo công việc ACMS) và **Chấm công** (hệ thống chấm công ACMS). Bấm vào một
ngày để xem chi tiết, tách riêng 2 danh sách: ticket **Backlog** và từng dòng đã log
qua **tool ACMS** (Time dự án) — không gộp chung, để dễ đối chiếu ticket nào đã log ở
đâu.

**Tab Đối chiếu chấm công** — bảng gọn riêng chỉ để soi 2 con số theo từng ngày
(Time dự án / Chấm công) và kết quả Khớp/Lệch, không lẫn danh sách ticket, Actual
Hours Backlog hay rule 8h/ngày. Có nút **Chỉ hiện ngày lệch** để lọc nhanh những
ngày cần sửa.

Tool lấy **tất cả loại ticket**, chỉ loại trừ ticket gom việc: **GTask** (ticket
gộp/umbrella dùng để tổng hợp nhiều ticket con — hours của nó là cộng dồn nên tính
riêng sẽ bị trùng lặp) và **ticket đang có ticket con** (VD MDOC: Task cấp 2 kéo dài
nhiều ngày, giờ làm thật log ở task cháu từng ngày — tính nó thì ngày Due Date bị báo
sai rule và giờ điền trên nó bị cộng trùng). Hai loại này được xem riêng ở tab G-Task
của màn PM, vẫn bị check subtask bắt buộc và Tuân thủ dữ liệu ở đó.

### Màn PM (`/pm`)

Chọn project + khoảng ngày rồi bấm **Kiểm tra**. Có 3 tab:

- **Log việc theo thành viên** — ma trận thành viên × ngày, ô nào thiếu log / sai rule
  thì tô màu.
- **G-Task** — chỉ liệt kê G-Task của project có `Start Date`–`Due Date` giao với
  khoảng ngày đã chọn (G-Task chưa điền ngày nào: còn mở thì vẫn hiện, đã Closed /
  Cancel thì bỏ). Bảng phân trang 20 / 50 / 100 dòng. Mỗi dòng có `Estimate Hours`,
  `Actual Hours` đang lưu trên G-Task và **tổng Actual Hours của các task con** (mọi
  trạng thái, task con chưa điền tính là 0). Bấm mũi tên ▸ đầu dòng để bung danh
  sách task con.
  - Task con có thể có task con của nó (task **cháu**, VD MDOC: G-Task → Task gom
    việc → Task từng ngày). Tool đọc hết các cấp, task cháu hiện ngay dưới task cha
    (dấu ↳) và được check y như task con (subtask bắt buộc, Tuân thủ dữ liệu), trừ
    quy ước tên `[mã][Role]` chỉ bắt buộc với task con trực tiếp — task cháu đặt tên
    tự do, đặt đúng tag thì vẫn được tính cho subtask bắt buộc. Riêng tổng Actual Hours vẫn chỉ cộng task con trực tiếp, vì task cấp 2
    có nơi đã gồm giờ của cấp 3, có nơi chưa — cộng thêm có thể bị trùng.
  - Actual của G-Task khác tổng task con → tô vàng, hiện nút **Update** (rê chuột
    vào để xem số giờ sẽ ghi). Bấm nút thì server tính lại tổng task con ngay lúc
    đó rồi ghi vào `Actual Hours` của G-Task (không dùng số đang hiện trên bảng, để
    không ghi số cũ nếu task con vừa được sửa). API key cần có quyền sửa ticket.
  - G-Task chưa Closed / Cancel mà `Due Date` <= hôm nay (hoặc chưa điền) → tô đỏ để
    vào check lại. G-Task đã Closed / Cancel thì không check Due Date.
  - Cột **Subtask bắt buộc** — theo Guideline đo Performance, mỗi G-Task phải có
    `[srs][BA]`, `[code][BE]` hoặc `[code][FE]`, `[tc][Tester]`, `[itst][Tester]`.
    Tên subtask phải theo quy ước `[mã][Role] Tên việc`, mã nằm trong danh mục công
    việc chuẩn của role; bung task con để xem subtask nào sai quy ước.
    `[ui][Designer]` chỉ bắt buộc khi có màn hình mới nên tool không check.
- **Tuân thủ dữ liệu** — tỷ lệ subtask đúng quy định dữ liệu theo từng người (dưới
  90% thì kết quả tiến độ của kỳ cần PQA xác nhận lại). Chỉ xét subtask (của các
  G-Task đang hiển thị) nằm trong khoảng ngày đã chọn — xếp theo `Actual End-date`,
  thiếu thì `Due Date` rồi `Start Date`; chưa điền ngày nào thì chỉ tính khi còn mở.
  Bỏ ticket Bug / Feedback và subtask đã Cancel. Lỗi bị bắt:
  chưa gán người, thiếu `Due Date`, Closed mà thiếu `Actual End-date`,
  `Actual End-date` sớm hơn `Start Date`, có `Reschedule` mà thiếu
  `Reschedule Reason`, lý do nhóm E mà thiếu `Reschedule Evidence` (chỉ khi project
  đã tạo các field này).
  - Nút **Kiểm tra lịch sử sửa Due Date** đọc changeLog của từng subtask: đổi
    `Due Date` từ một hạn đã có sang hạn khác sau ngày đặt hạn ban đầu là vi phạm
    (phải dùng `Reschedule`). Mỗi subtask tốn ít nhất 1 request, Backlog giới hạn
    600 request đọc/phút, nên mỗi lượt đọc tối đa 300 subtask; bị chặn giữa chừng
    thì giữ phần đã đọc, đợi 1 phút rồi bấm **Đọc tiếp**.

### Rule được kiểm tra

1. `Start Date` = `Due Date` = `Actual End-date`
2. Nếu `Estimate Hours` = `Actual Hours` (làm đúng dự tính) thì không cần check gì thêm.
   Nếu khác nhau (hoặc chưa có Estimate) thì bắt buộc `Re-estimate hours` = `Actual Hours`
   — tức khi phát sinh chênh lệch, phải cập nhật lại số giờ ước tính cho khớp thực tế.
3. Mỗi ngày làm việc phải đủ **8h** (số giờ chuẩn đổi được trong Cài đặt)
4. Theo ngày: **Actual Hours (Backlog) = Time dự án (ACMS) = Chấm công (ACMS)** —
   chỉ áp dụng khi đã cấu hình ACMS token, xem [ACMS token](#acms-token-chấm-công--time-dự-án)

Ngày **nghỉ lễ** hoặc **nghỉ phép** (nghỉ nguyên lương) được bỏ qua toàn bộ rule 3
và 4 — không bắt đủ 8h, không đối chiếu 3 nguồn — chỉ note lại đúng loại thay vì
báo lệch. Nghỉ không lương và **ngày làm remote vẫn bị check bình thường** (chỉ
note thêm huy hiệu "Remote" để biết, không skip rule) — remote vẫn là ngày làm
việc thật. Xem thêm ở
[Nhận diện ngày nghỉ / remote](#nhận-diện-ngày-nghỉ--remote-từ-acms).

Ô nào lệch sẽ được tô nền đỏ và ghi rõ lý do ở cột `Rule` (ticket) hoặc cột
`Đối chiếu 3 nguồn` (ngày).

### Bảng màu theo ngày

| Màu | Ý nghĩa |
| --- | --- |
| 🟩 Xanh | Đủ 8h |
| 🟥 Đỏ | Thiếu giờ, ngày làm việc chưa log giờ nào, hoặc 3 nguồn lệch nhau |
| 🟨 Vàng | Dư giờ (> 8h) |
| ⬜ Xám | Thứ 7 / Chủ nhật |
| 🟦 Xanh dương | Nghỉ lễ / nghỉ phép (không check) |

Huy hiệu **Remote** (tím) hiện cạnh ngày khi làm việc từ xa — chỉ để biết, không
đổi màu dòng hay skip rule.

## Chạy lần đầu

```bash
npm install
npm run dev
```

Mở http://localhost:3000 → hộp thoại **Cài đặt** tự hiện lên:

1. **Backlog domain** — ví dụ `amelainc.backlog.com` (gõ `amelainc` cũng được)
2. **API key cá nhân** — lấy tại Backlog → avatar → *Personal Settings* → *API* → *Register new API key*
3. Bấm **Kiểm tra kết nối** để chắc chắn key đúng, rồi **Lưu**

API key được lưu trong `localStorage` của trình duyệt từng người và chỉ đi qua
server của app để gọi thẳng sang Backlog — không ghi ra file, không nằm trên URL.

## Dùng cho cả team

Deploy một lần, cả team vào cùng một URL và **mỗi người tự nhập API key của mình**.
Ai nhìn thấy gì trên Backlog thì tool hiển thị đúng chừng đó, không ai mượn quyền của ai.

Điền sẵn domain để đồng đội khỏi phải gõ — tạo file `.env.local`:

```bash
cp .env.example .env.local
```

```env
NEXT_PUBLIC_BACKLOG_DOMAIN=amelainc.backlog.com
```

Build và chạy production:

```bash
npm run build && npm start
```

### Trường hợp muốn dùng chung một key

Nếu chỉ chạy nội bộ một mình hoặc muốn cả team xài chung một tài khoản, đặt thêm
vào `.env.local`:

```env
BACKLOG_DOMAIN=amelainc.backlog.com
BACKLOG_API_KEY=<api key>
```

Khi đó app tự kết nối, không cần ai nhập gì. Key trong trình duyệt (nếu có) vẫn
được ưu tiên hơn key trong `.env`.

## Bộ lọc

- **Project** / **Người thực hiện** — chọn nhiều, để trống là lấy tất cả
- **Từ ngày / Đến ngày** — kèm nút nhanh *Tháng này*, *Tháng trước*, *7 ngày gần nhất*
- **Trạng thái** — Open / In Progress / Resolved / Closed
- **Hiện cả ngày không có ticket** — để lộ ra những ngày quên log
- **Tính cả T7/CN** — mặc định tắt
- **Chỉ ticket sai rule** — lọc nhanh danh sách cần sửa

Nút **Xuất CSV** xuất đúng bảng đang xem (kèm BOM nên mở bằng Excel không lỗi font).

## Cấu hình team (`/config`)

Tên custom field (`Actual End-date`, `Re-estimate hours`, `Reschedule`, `Made by`,
`Point`…) và loại issue (loại nào là G-Task, loại nào là Bug/Feedback không đánh giá
như subtask) **dùng chung cho cả team**, sửa ở trang **Cấu hình team** (nút trên màn
PM). Có một bộ tên mặc định, project nào đặt tên khác (VD `Story Point` thay cho
`Point`, `Severity` thay cho `Bug Severity`) thì chọn riêng cho project đó — trang
đọc danh sách field thật của project để chọn, và báo field nào project chưa tạo.

Tool dò theo tên, bỏ qua khác biệt hoa thường / dấu cách / dấu gạch ngang. Project
**không** khai báo field thì cột hiện `n/a` và **không** bị tính là vi phạm — tránh
báo sai cho những project vốn dĩ không có field đó.

Cấu hình lưu thành file JSON trên server đang chạy tool, mặc định
`data/team-config.json` (đổi bằng biến môi trường `TEAM_CONFIG_PATH`, không commit
vào repo). Muốn lưu phải có API key Backlog hợp lệ, tool ghi lại ai lưu lần cuối; hai
người sửa cùng lúc thì người lưu sau được báo tải lại trang thay vì ghi đè mất thay
đổi của người trước. Chưa ai lưu thì dùng mặc định của tool. Không chạy được trên
nền tảng không có ổ đĩa lâu dài (VD Vercel) — cần `npm start` trên server riêng.

Tên field trước đây chỉnh trong **Cài đặt** (lưu riêng từng trình duyệt) không còn
dùng nữa; ai đã đổi tên ở đó thì khai lại ở trang Cấu hình team.

## ACMS token (chấm công + time dự án)

Không bắt buộc — để trống thì bảng theo ngày vẫn chạy bình thường, chỉ bỏ qua
2 cột và rule đối chiếu 3 nguồn.

Cách lấy token của riêng bạn:

1. Mở `me.amela.vn`, đăng nhập
2. Mở DevTools (F12) → tab **Network**
3. Thao tác gì đó trên trang (VD: mở tab "Chấm công" hoặc "Báo cáo công việc")
4. Tìm một request gọi tới `me-presentation.amela.vn`, xem tab **Headers**
5. Copy giá trị header `Authorization`, bỏ chữ `Bearer ` ở đầu
6. Dán vào **Cài đặt → ACMS token**

Token là JWT nên khi dán vào, app tự giải mã ngay trong trình duyệt (không gọi
mạng) để hiện `user_id`, phòng ban và thời điểm hết hạn — báo động đỏ nếu token
đã hết hạn. Token Amela thường hết hạn sau vài tháng, hết hạn thì lấy lại theo
đúng các bước trên.

Cũng có thể đặt `ACMS_TOKEN` trong `.env.local` theo kiểu tự host một token
chung, tương tự `BACKLOG_API_KEY`.

### Nhận diện ngày nghỉ / remote từ ACMS

Tool đọc trực tiếp các field có sẵn trên từng bản ghi `time-sheet`, **không suy
đoán từ việc thiếu checkin/checkout** — vì ngày làm remote cũng không có
checkin/checkout (không chấm công qua máy văn phòng), nên nếu chỉ dựa vào bản
ghi trống sẽ nhầm remote thành nghỉ lễ (lỗi này đã từng xảy ra và được sửa).

| Field | Kết luận | Có skip rule không? |
| --- | --- | --- |
| `paid_leave` có giá trị | **Nghỉ phép** | Có — bỏ qua rule 8h và đối chiếu 3 nguồn |
| `unpaid_leave` có giá trị | **Nghỉ không lương** | Không — vẫn check bình thường |
| `request_type === 3` và không checkin/checkout, không paid_leave/unpaid_leave, không remote | **Nghỉ lễ** | Có — bỏ qua rule 8h và đối chiếu 3 nguồn |
| `remote` khác 0 | **Remote** | Không — remote vẫn là ngày làm việc thật, chỉ hiện huy hiệu để biết |

Rule nghỉ lễ đối chiếu từ dữ liệu thật: ngày nghỉ phép và ngày nghỉ lễ đều có
`request_type = 3` (nghĩa là "cả ngày được duyệt nghỉ") kèm checkin/checkout
null — khác nhau duy nhất ở việc có `paid_leave` đính kèm (nghỉ phép, có đơn cá
nhân) hay không (nghỉ lễ, không ai xin nghỉ riêng nên suy ra cả công ty nghỉ).

Logic nhận diện nằm ở `detectLeaveType()` trong
[src/lib/acms.ts](src/lib/acms.ts) — báo lại nếu gặp ngày bị gắn nhãn sai.

## Cấu trúc mã nguồn

```
src/
  app/
    api/backlog/{me,projects,users,issues}/route.ts   Route handler gọi Backlog API
    api/backlog/gtasks/route.ts                       Liệt kê G-Task + ghi Actual Hours (PATCH)
    api/acms/report/route.ts                          Route handler gọi ACMS API
    page.tsx
  components/
    ReportApp.tsx      Điều phối state, lọc, xuất CSV
    FilterBar.tsx      Bộ lọc
    DailyTable.tsx     Bảng theo ngày (bung ra xem ticket)
    TicketTable.tsx    Bảng theo ticket
    AttendanceCompareTable.tsx  Tab đối chiếu chấm công (gọn, không kèm ticket)
    PmView.tsx         Màn PM (tab thành viên + tab G-Task)
    GroupTaskTable.tsx Bảng G-Task, nút cập nhật Actual Hours
    SummaryCards.tsx   Thẻ tổng quan
    SettingsDialog.tsx Cấu hình kết nối
    MultiSelect.tsx
  lib/
    backlog.ts   Client gọi Backlog API (server-side, có phân trang)
    acms.ts      Client gọi ACMS API (server-side, giải mã user_id từ JWT)
    report.ts    Map issue → dòng báo cáo, kiểm tra rule, gom theo ngày
    settings.ts  Đọc/ghi cấu hình trong localStorage
    date.ts      Tiện ích ngày tháng
    csv.ts       Xuất CSV
```

## Ghi chú kỹ thuật

Backlog không lọc được theo custom field `Actual End-date`, và một ticket sai rule
có thể lệch giữa `startDate` và `dueDate`. Nên app truy vấn hai lần (theo `startDate`
và theo `dueDate`) với khoảng ngày nới rộng ±31 ngày, gộp kết quả rồi lọc chính xác
lại phía ứng dụng. Nếu vượt 2500 ticket, app hiện cảnh báo kết quả đã bị cắt bớt —
lúc đó nên thu hẹp khoảng ngày hoặc lọc theo người thực hiện.

Ngày dùng để gom nhóm là `Actual End-date`; thiếu thì lùi về `Due Date`, rồi `Start Date`.
