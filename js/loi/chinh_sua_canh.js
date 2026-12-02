// =====================================================
// CẠNH: thêm / xóa / sửa cạnh
// =====================================================
// [Mục] Vẽ lại hình + cập nhật phần thông tin (dùng sau mỗi lần thêm/xóa/sửa)
function capNhat() {
    resetEuler();   // sửa đồ thị thì bỏ tô màu Euler cũ
    resetNguoiPhatThu();   // và bỏ kết quả người phát thư cũ (chỉ số cạnh đã đổi)
    veDoThi();
    hienThiThongTin();
}

// ---- Thêm cạnh: áp dụng luật của loại đồ thị đang chọn ----
function themCanh() {
    const x = docDinh($("themX").value), y = docDinh($("themY").value);
    const loi = kiemTraCanh(x, y, loaiHienTai());
    if (loi) return alert(loi);

    const w = docTrongSo($("themW").value);
    const loiW = kiemTraTrongSo(w);
    if (loiW) return alert(loiW);

    edges.push(taoCanh(x, y, w));
    capNhat();
}

const timCanh = (x, y) => edges.findIndex(e => e.x === x && e.y === y);

// ---- Xóa cạnh: chỉ xóa 1 cạnh khớp đúng thứ tự (x,y) (tìm bằng timCanh) ----
function xoaCanh() {
    const index = timCanh(docDinh($("xoaX").value), docDinh($("xoaY").value));
    if (index === -1) return alert("Không tìm thấy cạnh!");
    edges.splice(index, 1); // chỉ xóa một cạnh
    capNhat();
}

// ---- Sửa cạnh: kiểm tra lại luật của loại đồ thị trên danh sách đã bỏ cạnh cũ ----
function suaCanh() {
    const [cuX, cuY, moiX, moiY] = ["cuX", "cuY", "moiX", "moiY"].map(id => docDinh($(id).value));
    if (![cuX, cuY, moiX, moiY].every(v => kiemTraDinh(v))) return alert(`Các đỉnh phải nằm từ ${nhanDinh(0)} đến ${nhanDinh(n - 1)}!`);

    const index = timCanh(cuX, cuY);
    if (index === -1) return alert("Không tìm thấy cạnh!");

    let w = docTrongSo($("moiW").value);
    if (w === undefined) w = edges[index].w; // bỏ trống = giữ trọng số cũ
    const loiW = kiemTraTrongSo(w);
    if (loiW) return alert(loiW);

    const loi = kiemTraCanh(moiX, moiY, loaiHienTai(), edges.filter((_, i) => i !== index));
if (loi) return alert(loi);
edges[index] = taoCanh(moiX, moiY, w);
    capNhat();
}
