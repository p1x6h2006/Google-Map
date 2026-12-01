// =====================================================
// TỆP DỮ LIỆU ĐỒ THỊ (JSON): xuất đồ thị đang xem ra file / nhập file thành 1 phiên mới
// =====================================================
// Định dạng tệp (xem data/do-thi-mau.json):
// {
//   "dinhDang": "do-thi-giao-thong", "phienBan": 1, "ten": "...", "loai": "1", "donVi": "mét (đường chim bay)",
//   "dinh": [ { "chiSo": 0, "id": "honda", "ten": "HonDa NHÍ", "mx": 603, "my": 1498 }, ... ],   // mx, my: pixel trong ảnh bản đồ
//   "canh": [ { "x": 0, "y": 1, "w": 350 }, ... ]                                                  // x, y: chỉ số đỉnh; w: trọng số
// }
// Đỉnh có "id" trùng DIA_DIEM (dia_diem.js) thì lấy toạ độ theo DIA_DIEM.

const DINH_DANG_TEP = "do-thi-giao-thong";

function tepBao(msg) { ghiTrangThaiLuu(msg); const t = $("tepTrangThai"); if (t) t.textContent = msg; }

// ---- Xuất: tải về file .json của đồ thị đang xem ----
function xuatTepDoThi() {
    if (!coDoThi()) return tepBao("⚠ Chưa có đồ thị để xuất.");
    const p = phienHienTai();
    const dinh = Object.keys(nodes).map(Number).sort((a, b) => a - b).map(i => {
        const d = nodes[i], o = { chiSo: i };
        if (d.id !== undefined) o.id = d.id;
        if (d.ten !== undefined) o.ten = d.ten;
        if (d.mx !== undefined) { o.mx = Math.round(d.mx); o.my = Math.round(d.my); }
        return o;
    });
    const canh = edges.map(e => e.w === undefined ? { x: e.x, y: e.y } : { x: e.x, y: e.y, w: e.w });
    const du = { dinhDang: DINH_DANG_TEP, phienBan: 1, ten: p ? p.ten : "Đồ thị", loai: $("loai").value, donVi: "mét (khoảng cách đường chim bay nếu không nhập tay)", soDinh: dinh.length, soCanh: canh.length, dinh, canh };
    const blob = new Blob([JSON.stringify(du, null, 2)], { type: "application/json" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = "do-thi-" + (du.ten.normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/đ/g, "d").replace(/[^a-zA-Z0-9]+/g, "-").replace(/^-|-$/g, "") || "du-lieu") + ".json";
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
    tepBao(`✔ Đã xuất ${dinh.length} đỉnh, ${canh.length} cạnh ra file ${a.download}.`);
}

// ---- Kiểm tra nội dung file, trả về { loi } hoặc { d } (d = dữ liệu 1 phiên) ----
function tepKiemTra(du) {
    if (!du || du.dinhDang !== DINH_DANG_TEP) return { loi: "Không phải tệp dữ liệu đồ thị của chương trình (thiếu dinhDang = \"" + DINH_DANG_TEP + "\")." };
    if (!Array.isArray(du.dinh) || !du.dinh.length) return { loi: "Tệp không có danh sách đỉnh (dinh)." };
    if (!Array.isArray(du.canh)) return { loi: "Tệp không có danh sách cạnh (canh)." };
    const loai = String(du.loai || "1");
    if (!["1", "2", "3", "4", "5"].includes(loai)) return { loi: "Loại đồ thị (loai) phải từ 1 đến 5." };
    const N = du.dinh.length, nut = {}, ids = new Set();
    for (let i = 0; i < N; i++) {
        const t = du.dinh[i];
        if (t.chiSo !== i) return { loi: `Đỉnh thứ ${i + 1} phải có chiSo = ${i} (chỉ số liên tục từ 0).` };
        const dd = t.id !== undefined ? diaDiemTheoId(t.id) : null;
        if (t.id !== undefined && !dd) return { loi: `Đỉnh ${i}: id "${t.id}" không có trong DIA_DIEM (dia_diem.js).` };
        if (t.id !== undefined && ids.has(t.id)) return { loi: `Địa điểm "${t.id}" xuất hiện 2 lần.` };
        if (t.id !== undefined) ids.add(t.id);
        const mx = dd ? dd.x : t.mx, my = dd ? dd.y : t.my;
        if (!Number.isFinite(mx) || !Number.isFinite(my)) return { loi: `Đỉnh ${i}: thiếu toạ độ mx, my (hoặc id hợp lệ).` };
        nut[i] = { x: 0, y: 0, mx, my, ...(dd ? { id: dd.id, ten: t.ten || dd.ten } : (t.ten ? { ten: t.ten } : {})) };
    }
    const canh = [];
    for (let k = 0; k < du.canh.length; k++) {
        const e = du.canh[k];
        if (!Number.isInteger(e.x) || !Number.isInteger(e.y)) return { loi: `Cạnh thứ ${k + 1}: x, y phải là số nguyên (chỉ số đỉnh).` };
        const w = e.w === undefined ? undefined : Number(e.w);
        if (w !== undefined && (!Number.isFinite(w) || w < 0)) return { loi: `Cạnh thứ ${k + 1} (${e.x}-${e.y}): trọng số phải là số không âm.` };
        const loi = kiemTraCanh(e.x, e.y, Number(loai), canh, N);
        if (loi) return { loi: `Cạnh thứ ${k + 1} (${e.x}-${e.y}): ${loi}` };
        canh.push(taoCanh(e.x, e.y, w));
    }
    return { d: { loai, soDinh: String(N), soCanh: String(canh.length), n: N, edges: canh, nodes: nut, eulerHL: null, eulerStart: null, krHL: null, npt: null, canhThemNPT: [], nptThongBao: "" }, ten: du.ten || "Đồ thị nhập từ file" };
}

// ---- Thêm một phiên mới chứa đồ thị (dùng chung cho nhập tệp và nạp đồ thị mẫu) ----
function taoPhienTuDuLieu(du, nguon) {
    const r = tepKiemTra(du);
    if (r.loi) return tepBao("⚠ " + r.loi);
    clearTimeout(luuHen); luuHen = null;
    capNhatPhienHienTai();
    let ten = r.ten, i = 2;
    while (kho.phien.some(p => p.ten === ten)) ten = r.ten + " (" + i++ + ")";
    const p = { id: taoIdPhien(), ten, d: r.d };
    kho.phien.push(p);
    kho.hien = p.id;
    apDungPhien(p.d);
    veDanhSachPhien();
    luuNgay(false);
    tepBao(`✔ Đã ${nguon} "${ten}": ${r.d.n} đỉnh, ${r.d.edges.length} cạnh (phiên mới).`);
}
function napDoThiMau() { taoPhienTuDuLieu(DO_THI_MAU, "nạp đồ thị mẫu"); }

// ---- Nhập: đọc file .json, tạo phiên mới chứa đồ thị đó ----
function nhapTepDoThi(input) {
    const f = input.files && input.files[0];
    input.value = "";
    if (!f) return;
    const dr = new FileReader();
    dr.onerror = () => tepBao("⚠ Không đọc được file.");
    dr.onload = () => {
        let du;
        try { du = JSON.parse(dr.result); } catch (err) { return tepBao("⚠ File không phải JSON hợp lệ: " + err.message); }
        taoPhienTuDuLieu(du, "nhập");
    };
    dr.readAsText(f, "utf-8");
}
