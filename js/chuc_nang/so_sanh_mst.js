// =====================================================
// SO SÁNH PRIM VÀ KRUSKAL (cây khung nhỏ nhất)
// =====================================================
// Dùng lại tinhKruskal() (kruskal.js) và tinhPrim() (prim.js). Đưa ra: bảng so sánh, tập cạnh khác nhau (nếu có)
// và kết luận. Lý thuyết: mọi cây khung nhỏ nhất của cùng một đồ thị liên thông đều có CÙNG tổng trọng số
// (và cùng dãy trọng số các cạnh khi sắp xếp), nhưng tập cạnh có thể khác nếu có nhiều cạnh bằng trọng số.

function soSanhMST() {
    if (coHuong() || !edges.length) return null;
    const kr = tinhKruskal(), pr = tinhPrim();
    if (kr.loi || pr.loi) return null;
    const khoa = i => { const e = edges[i]; return Math.min(e.x, e.y) + "-" + Math.max(e.x, e.y) + "#" + i; };
    const sk = new Set(kr.chon), sp = new Set(pr.chon);
    const rieng = (a, b) => [...a].filter(i => !b.has(i));
    const chiKr = rieng(sk, sp), chiPr = rieng(sp, sk);
    const dayW = ds => ds.map(i => trongSoCanh(edges[i])).sort((a, b) => a - b).join(",");
    return {
        kr, pr, chiKr, chiPr, khoa,
        lienThong: kr.lienThong,
        giongTap: !chiKr.length && !chiPr.length,
        bangTong: Math.abs(kr.tong - pr.tong) < 1e-9,
        bangDay: dayW(kr.chon) === dayW(pr.chon),
        soBuocKr: kr.buoc.length, soBuocPr: pr.buoc.length
    };
}

function htmlSoSanhMST() {
    let text = '<h3 class="adjacency-matrix-heading">So sánh Prim và Kruskal</h3>';
    if (coHuong()) return text + '<div class="npt-wrap" id="ssMstKetQua"><i>Chỉ so sánh được trên đồ thị vô hướng (loại 1, 2, 3).</i></div>';
    const r = soSanhMST();
    if (!r) return text + '<div class="npt-wrap" id="ssMstKetQua"><i>Đồ thị chưa có cạnh nào.</i></div>';
    const ten = i => `(${nhanDinh(edges[i].x)},${nhanDinh(edges[i].y)}):${fmt(trongSoCanh(edges[i]))}`;
    text += '<div class="npt-wrap" id="ssMstKetQua">';
    text += `<div class="euler-start">Prim xuất phát từ đỉnh <b>${nhanDinh(r.pr.start)}</b> <small>(đổi ở khung Điều khiển)</small></div>`;
    text += '<div class="kr-scroll"><table class="kr-table"><tbody>' +
        "<tr><th>Tiêu chí</th><th>Kruskal</th><th>Prim</th></tr>" +
        "<tr><td>Cách chọn</td><td>Sắp cạnh tăng dần, bỏ cạnh tạo chu trình</td><td>Mở rộng cây từ một đỉnh</td></tr>" +
        `<tr><td>Số cạnh được xét</td><td>${r.soBuocKr} (loại ${r.soBuocKr - r.kr.chon.length})</td><td>${r.soBuocPr} (bước)</td></tr>` +
        `<tr><td>Số cạnh chọn</td><td>${r.kr.chon.length}</td><td>${r.pr.chon.length}</td></tr>` +
        `<tr><td><b>Tổng trọng số</b></td><td class="kr-chon">${fmt(r.kr.tong)}</td><td class="kr-chon">${fmt(r.pr.tong)}</td></tr>` +
        "</tbody></table></div>";
    text += `<div class="npt-step"><b>Cạnh Kruskal chọn</b> (theo thứ tự): ${r.kr.chon.map(ten).join(", ") || "—"}</div>`;
    text += `<div class="npt-step"><b>Cạnh Prim chọn</b> (theo thứ tự, từ đỉnh ${nhanDinh(r.pr.start)}): ${r.pr.chon.map(ten).join(", ") || "—"}</div>`;
    if (!r.lienThong) {
        text += `<div class="euler-no">✖ Đồ thị không liên thông (${r.kr.soThanhPhan} thành phần): Kruskal cho rừng khung của cả đồ thị, còn Prim chỉ phủ thành phần chứa đỉnh ${nhanDinh(r.pr.start)}, nên tổng trọng số hai bên không so sánh trực tiếp được.</div>`;
        return text + "</div>";
    }
    text += `<div class="npt-step"><b>Tổng trọng số:</b> ${r.bangTong ? `<span class="euler-ok">✔ bằng nhau (${fmt(r.kr.tong)})</span>` : `<span class="euler-no">✖ khác nhau (Kruskal ${fmt(r.kr.tong)}, Prim ${fmt(r.pr.tong)}) — cần kiểm tra lại dữ liệu</span>`}</div>`;
    if (r.giongTap) {
        text += '<div class="npt-step"><b>Tập cạnh:</b> giống hệt nhau (cây khung nhỏ nhất là duy nhất hoặc hai thuật toán chọn cùng các cạnh).</div>';
    } else {
        text += `<div class="npt-step"><b>Tập cạnh:</b> khác nhau. Chỉ Kruskal chọn: ${r.chiKr.map(ten).join(", ") || "—"}. Chỉ Prim chọn: ${r.chiPr.map(ten).join(", ") || "—"}.</div>`;
        text += `<div class="npt-step">Lý do: đồ thị có nhiều cạnh cùng trọng số nên tồn tại nhiều cây khung nhỏ nhất. Dãy trọng số các cạnh khi sắp xếp ${r.bangDay ? "vẫn <b>giống nhau</b>" : "khác nhau"}, và tổng trọng số tối ưu ${r.bangTong ? "bằng nhau" : "khác nhau"}.</div>`;
    }
    text += ghiChu("Độ phức tạp: Kruskal O(E log E) (sắp xếp cạnh), Prim O(V²) khi dùng ma trận hoặc O(E log V) khi dùng hàng đợi ưu tiên. Kruskal hợp đồ thị thưa, Prim hợp đồ thị dày.");
    return text + "</div>";
}
