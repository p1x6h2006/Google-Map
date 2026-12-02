# Phân tích mạng lưới giao thông – khu vực Hòa Thắng

Bài tập lớn môn Lý thuyết đồ thị. Chạy bằng cách mở `index.html` trong trình duyệt (không cần cài đặt).

**Mô hình:** đơn đồ thị vô hướng, liên thông, có trọng số.
Đỉnh = địa điểm trên bản đồ (25 đỉnh), cạnh = tuyến đường nối hai địa điểm (30 cạnh),
trọng số = chiều dài tuyến đường tính bằng **mét** (khoảng cách đường chim bay giữa hai địa điểm, tính từ tỉ lệ của ảnh bản đồ).
Mọi trọng số bắt buộc phải là số dương.

## Đối chiếu với đề bài

| Yêu cầu của đề | Nằm ở đâu trong chương trình |
|---|---|
| 1. Đồ thị ≥ 20 đỉnh, ≥ 15 cạnh, liên thông | Nút **Nạp đồ thị mẫu (25 đỉnh)** – `data/do-thi-mau.json` (25 đỉnh, 30 cạnh, 1 thành phần liên thông) |
| Ma trận kề, ma trận trọng số, danh sách đỉnh, danh sách cạnh | Khung bên phải: *Đỉnh/Cạnh*, *Ma trận kề*, *Ma trận trọng số* (tự cập nhật khi dữ liệu đổi) |
| 2. Thêm / sửa / xóa đỉnh | Ô **Bản đồ** (chế độ duy nhất): *Danh sách địa điểm* (thêm, ✕ xóa), *Sửa đỉnh* |
| Thêm / sửa / xóa cạnh và trọng số | Ô **Thêm / xóa / sửa cạnh**, hoặc *Nối cạnh* trên bản đồ |
| Kiểm tra dữ liệu hợp lệ | `js/dung_chung/kiem_tra.js`: đỉnh tồn tại, không vòng khuyên, không cạnh trùng, trọng số bắt buộc và > 0 |
| 3. Chu trình Euler | Ô **Chu trình Euler**: kiểm tra liên thông + bậc, hiện chu trình hoặc nêu lý do |
| 4. Dijkstra | Ô **Đường đi ngắn nhất**: chọn đỉnh xuất phát và đỉnh đích, lộ trình + tổng chiều dài, báo khi không có đường đi, bảng các bước + chạy từng bước |
| 5. Kruskal | Ô **Thuật toán tìm cây khung nhỏ nhất → Kruskal**: cạnh sắp tăng dần, cạnh chọn / loại, tổng trọng số |
| 6. Prim + so sánh với Kruskal | Cùng ô trên → Prim (chọn đỉnh bắt đầu, bảng từng bước); khung *So sánh Prim và Kruskal* |
| 7. Người đưa thư Trung Hoa | Ô **Bài toán người phát thư**: đỉnh bậc lẻ, cách ghép cặp tối ưu, lộ trình cuối + tổng chiều dài |
| Tệp dữ liệu đồ thị | `data/do-thi-mau.json`; ô **Dữ liệu đồ thị (JSON)** có nút xuất / nhập / nạp đồ thị mẫu |

## Cấu trúc thư mục

```text
index.html            giao diện
css/style.css
assets/ban-do.png     ảnh bản đồ nền
data/do-thi-mau.json  dữ liệu đồ thị nộp kèm
js/dung_chung/        cấu hình, trạng thái, kiểm tra dữ liệu, danh sách địa điểm
js/loi/               vẽ đồ thị, bản đồ, sửa cạnh, lưu trữ, xuất / nhập JSON
js/chuc_nang/         ma trận, Euler, người phát thư, Kruskal, Prim, so sánh, Dijkstra, cách giải chi tiết
js/giao_dien/         theme, thanh nút, cuộn kết quả
```
