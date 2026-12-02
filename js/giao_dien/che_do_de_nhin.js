// =====================================================
// NHÌN ĐỒ THỊ CHO DỄ: giảm chồng chữ trên đồ thị (chỉ đổi cách HIỂN THỊ, không đổi dữ liệu)
//   - Tên địa điểm trên đỉnh: luôn hiện | chỉ hiện khi rê chuột | ẩn
//   - Nhãn cạnh: đầy đủ (x,y) · w | chỉ trọng số | ẩn
//   - Cỡ chữ nhãn, độ đậm của ảnh bản đồ nền (làm mờ để chữ và cạnh nổi lên)
// Cài đặt được nhớ trong localStorage (khóa "hienThiDoThi") và áp dụng ngay khi mở trang.
// =====================================================
const HIEN_THI_MAC_DINH = { ten: "hien", canh: "day", co: 13, nen: 100 };
const HIEN_THI_DE_NHIN = { ten: "ruot", canh: "tl", co: 12, nen: 55 };   // nút "Chế độ dễ nhìn"

// Đưa giá trị hienThi lên các ô điều khiển + biến CSS của bản đồ nền
function dongBoHienThi() {
    $("htTen").value = hienThi.ten;
    $("htCanh").value = hienThi.canh;
    $("htCo").value = hienThi.co;
    $("htNen").value = hienThi.nen;
    $("htCoTxt").textContent = hienThi.co + " px";
    $("htNenTxt").textContent = hienThi.nen + "%";
    document.documentElement.style.setProperty("--nen-ban-do", hienThi.nen / 100);
}

function luuHienThi() {
    try { localStorage.setItem("hienThiDoThi", JSON.stringify(hienThi)); } catch (e) { /* trình duyệt chặn lưu: bỏ qua */ }
}

function veLaiHienThi() {
    dongBoHienThi();
    luuHienThi();
    if (typeof coDoThi === "function" && coDoThi()) veDoThi();
}

// Người dùng chỉnh một ô bất kỳ
function datHienThi() {
    hienThi = { ten: $("htTen").value, canh: $("htCanh").value, co: Number($("htCo").value), nen: Number($("htNen").value) };
    veLaiHienThi();
}

function cheDoDeNhin() { hienThi = { ...HIEN_THI_DE_NHIN }; veLaiHienThi(); }
function macDinhHienThi() { hienThi = { ...HIEN_THI_MAC_DINH }; veLaiHienThi(); }

// Khôi phục cài đặt đã lưu (chạy khi nạp trang, trước khi đồ thị được vẽ lần đầu)
(function () {
    try {
        const c = JSON.parse(localStorage.getItem("hienThiDoThi") || "null");
        if (c && typeof c === "object") {
            hienThi = {
                ten: ["hien", "ruot", "an"].includes(c.ten) ? c.ten : (c.ten === false ? "an" : "hien"),
                canh: ["day", "tl", "an"].includes(c.canh) ? c.canh : "day",
                co: Math.min(18, Math.max(9, Number(c.co) || 13)),
                nen: Math.min(100, Math.max(0, Number(c.nen) >= 0 ? Number(c.nen) : 100))
            };
        }
    } catch (e) { /* dữ liệu hỏng: dùng mặc định */ }
    dongBoHienThi();
})();
