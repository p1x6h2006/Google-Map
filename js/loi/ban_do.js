// =====================================================
// BẢN ĐỒ ẢNH: ảnh bản đồ cố định đặt DƯỚI lớp SVG đồ thị (không xoay, chỉ kéo + phóng to / thu nhỏ)
// =====================================================
// Ý tưởng: giữ nguyên toàn bộ cách vẽ SVG và các thuật toán cũ. Dữ liệu ảnh + danh sách địa điểm nằm ở
// js/dung_chung/dia_diem.js (BAN_DO_ANH, DIA_DIEM). Mỗi địa điểm là một điểm có thể chọn làm đỉnh:
//   nodes[i] = { x, y, mx, my, id, ten }   (mx, my = toạ độ pixel trong ẢNH GỐC; id, ten = địa điểm)
// Khi chế độ bản đồ BẬT, mỗi lần kéo / zoom hoặc đồ thị được vẽ lại thì (x, y) = (mx, my) biến đổi theo khung nhìn
//   x = mx * s + tx,  y = my * s + ty      (BD.view = { s, tx, ty }), rồi veDoThi() vẽ SVG chồng lên ảnh.
//
// Luồng tạo đồ thị theo tên điểm:
//   1) Bấm một địa điểm trên bản đồ (hoặc trong danh sách bên trái) để đưa nó vào đồ thị thành 1 đỉnh.
//   2) Nối cạnh: bấm 2 điểm liên tiếp ở chế độ "Nối cạnh", chọn 2 tên trong ô chọn, hoặc gõ nhanh "Tên A - Tên B - 350".
//   3) Trọng số mặc định = khoảng cách đường chim bay (mét) tính từ tỉ lệ thanh "100 mét" trong ảnh.

const KHOA_BAN_DO = "moPhongDoThi.banDoAnh";

const BD = {
    bat: true,          // true = vẽ chồng lên bản đồ ảnh | false = sơ đồ phẳng (đỉnh xếp vòng tròn, kéo được)
    cheDo: "chon",      // "chon" = bấm địa điểm để thêm vào đồ thị | "noi" = bấm 2 điểm để nối cạnh | "xem" = chỉ xem / chọn
    tuNoi: true,        // điểm mới thêm tự nối với điểm đang chọn
    diemChon: null,     // đỉnh đang chọn (điểm nối tiếp)
    view: { s: 1, tx: 0, ty: 0 },
    daFit: false,       // đã căn bản đồ vừa khung lần đầu chưa
    veCho: false,       // gom nhiều lần kéo / zoom thành 1 lần vẽ lại mỗi khung hình
    chuKy: ""           // chữ ký danh sách đỉnh (để biết khi nào cần dựng lại danh sách bên trái)
};

const S_TOI_DA = 4;     // phóng to tối đa: 1 pixel ảnh = 4 pixel màn hình

const banDoDangBat = () => BD.bat;
const khungBD = () => $("khungVe");
const diaDiemTheoId = id => DIA_DIEM.find(d => d.id === id);
const dinhCuaDiaDiem = id => { for (const i in nodes) if (nodes[i].id === id) return Number(i); return -1; };
const tenDiemBD = i => (nodes[i] && nodes[i].ten) || nhanDinh(i);

// Đọc / ghi cài đặt bản đồ (độc lập với dữ liệu đồ thị)
(function docCaiDat() {
    try {
        const c = JSON.parse(localStorage.getItem(KHOA_BAN_DO));
        if (c) {
            if (typeof c.bat === "boolean") BD.bat = c.bat;
            if (typeof c.tuNoi === "boolean") BD.tuNoi = c.tuNoi;
            if (["chon", "noi", "xem"].includes(c.cheDo)) BD.cheDo = c.cheDo;
        }
    } catch (err) { /* bỏ qua */ }
})();
function banDoLuuCaiDat() {
    try { localStorage.setItem(KHOA_BAN_DO, JSON.stringify({ bat: BD.bat, tuNoi: BD.tuNoi, cheDo: BD.cheDo })); } catch (err) { /* bỏ qua */ }
}

// Thông báo ngắn trong khung bản đồ (cột trái)
function banDoBao(msg) {
    const t = $("bdTrangThai");
    if (t) t.textContent = msg;
}

// Khoảng cách đường chim bay giữa hai điểm (mét, làm tròn), tối thiểu 1
function banDoMet(a, b) {
    return Math.max(1, Math.round(Math.hypot(a.mx - b.mx, a.my - b.my) * MET_MOI_PX));
}

// =========================================
// KHUNG NHÌN: căn vừa, giới hạn, zoom, kéo
// =========================================
// Mức zoom "vừa khung" (cả ảnh nằm gọn trong khung)
function banDoSVua() {
    const k = khungBD();
    return Math.min(k.clientWidth / BAN_DO_ANH.rong, k.clientHeight / BAN_DO_ANH.cao) || 1;
}
const banDoSToiThieu = () => banDoSVua() * 0.7;

// Không cho kéo ảnh ra khỏi khung quá xa (luôn còn ≥ 80px ảnh trong khung)
function banDoGioiHan() {
    const k = khungBD(), v = BD.view, le = 80;
    v.s = Math.min(S_TOI_DA, Math.max(banDoSToiThieu(), v.s));
    v.tx = Math.min(k.clientWidth - le, Math.max(le - BAN_DO_ANH.rong * v.s, v.tx));
    v.ty = Math.min(k.clientHeight - le, Math.max(le - BAN_DO_ANH.cao * v.s, v.ty));
}

// Cập nhật ảnh nền theo khung nhìn + hiện % zoom
function banDoApDungView() {
    banDoGioiHan();
    const v = BD.view, a = $("banDoAnh");
    if (a) a.style.transform = `translate(${v.tx}px, ${v.ty}px) scale(${v.s})`;
    const p = $("bdZoomPhanTram");
    if (p) p.textContent = Math.round(v.s / banDoSVua() * 100) + "%";
    const ra = $("bdZoomRa"), vao = $("bdZoomVao");
    if (ra) ra.disabled = v.s <= banDoSToiThieu() + 1e-9;
    if (vao) vao.disabled = v.s >= S_TOI_DA - 1e-9;
}

// Đặt khung nhìn để hình chữ nhật [x0,y0,x1,y1] (toạ độ ảnh) nằm vừa khung, chừa lề
function banDoVuaVung(x0, y0, x1, y1, le = 40, sMax = S_TOI_DA) {
    const k = khungBD(), w = Math.max(1, x1 - x0), h = Math.max(1, y1 - y0);
    const s = Math.min(sMax, Math.max(banDoSToiThieu(), Math.min((k.clientWidth - 2 * le) / w, (k.clientHeight - 2 * le) / h)));
    BD.view = { s, tx: k.clientWidth / 2 - (x0 + x1) / 2 * s, ty: k.clientHeight / 2 - (y0 + y1) / 2 * s };
    banDoApDungView();
    banDoVeLai();
}
const banDoToanBan = () => { if (khungBD().clientWidth) banDoVuaVung(0, 0, BAN_DO_ANH.rong, BAN_DO_ANH.cao, 8, banDoSVua()); };

// Đưa tất cả đỉnh vào khung nhìn (không có đỉnh thì về toàn bản đồ)
function banDoVuaKhung() {
    const ds = Object.values(nodes).filter(p => p.mx !== undefined);
    if (!ds.length) return banDoToanBan();
    const mx = ds.map(p => p.mx), my = ds.map(p => p.my);
    banDoVuaVung(Math.min(...mx), Math.min(...my), Math.max(...mx), Math.max(...my), 90, 2);
}

// Zoom quanh điểm (px, py) trong khung
function banDoZoomQuanh(he_so, px, py) {
    const v = BD.view, s0 = v.s;
    v.s = Math.min(S_TOI_DA, Math.max(banDoSToiThieu(), s0 * he_so));
    const r = v.s / s0;
    v.tx = px - (px - v.tx) * r;
    v.ty = py - (py - v.ty) * r;
    banDoApDungView();
    banDoVeLai();
}
function banDoZoomNut(he_so) {
    const k = khungBD();
    banDoZoomQuanh(he_so, k.clientWidth / 2, k.clientHeight / 2);
}

// Bản đồ đổi => vẽ lại SVG (gom theo khung hình)
function banDoVeLai() {
    if (BD.veCho || !BD.bat) return;
    BD.veCho = true;
    requestAnimationFrame(() => { BD.veCho = false; if (BD.bat) veDoThi(); });
}

// =========================================
// ĐỒNG BỘ TOẠ ĐỘ: gọi ở đầu veDoThi() (ve_do_thi.js)
// =========================================
function banDoDongBo() {
    banDoCapNhatBuoc();
    if (!BD.bat) return;
    const v = BD.view;
    let chuKy = kieuNhan + "|" + n + "|";
    for (const i in nodes) {
        const p = nodes[i];
        const dd = p.id && diaDiemTheoId(p.id);
        if (dd) { p.mx = dd.x; p.my = dd.y; }   // đỉnh là địa điểm: luôn lấy toạ độ theo DIA_DIEM (đỉnh lưu từ bản cũ cũng tự dời theo gốc mới)
        else if (p.mx === undefined || p.my === undefined) {
            p.mx = (p.x - v.tx) / v.s; p.my = (p.y - v.ty) / v.s;   // đỉnh tạo bằng cách cũ: lấy theo vị trí đang hiện trên màn hình
        }
        p.x = p.mx * v.s + v.tx;
        p.y = p.my * v.s + v.ty;
        chuKy += (p.id || "") + ",";
    }
    if (chuKy !== BD.chuKy) { BD.chuKy = chuKy; banDoVeDanhSach(); }
}

// Dòng hướng dẫn bước hiện tại
function banDoCapNhatBuoc() {
    const t = $("bdBuoc");
    if (!t) return;
    const s = !BD.bat
        ? "🕸️ Đang ở sơ đồ phẳng. Bấm “🗺️ Bản đồ” trên khung đồ thị để quay lại bản đồ."
        : !coDoThi()
            ? "📍 Bước 1: bấm một địa điểm trên bản đồ (hoặc bấm tên trong danh sách bên dưới) để đưa nó vào đồ thị."
            : `📍 Đã có ${n} điểm. ` + ({
                chon: "Bấm thêm địa điểm để mở rộng đồ thị (điểm mới tự nối với điểm đang chọn nếu bật ô bên dưới).",
                noi: "Bấm điểm thứ nhất rồi điểm thứ hai để nối cạnh (địa điểm chưa có trong đồ thị sẽ tự được thêm).",
                xem: "Bấm vào một điểm để chọn (không thêm / nối gì)."
            })[BD.cheDo];
    if (t.textContent !== s) t.textContent = s;
}

// Tên + vòng chọn mỗi đỉnh (gọi trong veDinh, ve_do_thi.js)
function banDoVeNhan(p, i, g) {
    const r = banKinhDinh();
    if (BD.bat && BD.diemChon === i) el("circle", { cx: p.x, cy: p.y, r: r + 7, fill: "none", stroke: "#f43f5e", "stroke-width": 3, "stroke-dasharray": "5 4", "pointer-events": "none" }, g);
    if (p.ten) el("text", { x: p.x, y: p.y - r - 10, class: "edge-label ten-diem", style: "font-size:13px" }, g).textContent = p.ten;
}

// Các địa điểm CHƯA nằm trong đồ thị: chấm nhỏ bấm được, vẽ dưới cạnh và đỉnh (gọi trong veDoThi, ve_do_thi.js)
function banDoVeDiemGoc() {
    if (!BD.bat) return;
    const v = BD.view;
    DIA_DIEM.forEach(d => {
        if (dinhCuaDiaDiem(d.id) !== -1) return;
        const x = d.x * v.s + v.tx, y = d.y * v.s + v.ty;
        const g = el("g", { class: "diem-goc", "data-p": d.id });
        el("circle", { cx: x, cy: y, r: 16, fill: "transparent" }, g);                                      // vùng bấm rộng hơn chấm
        el("circle", { cx: x, cy: y, r: 8, class: "diem-goc-chinh" }, g);
        el("title", {}, g).textContent = d.ten + " — bấm để thêm vào đồ thị";
    });
}

// =========================================
// KHỞI TẠO ẢNH + KÉO / ZOOM
// =========================================
function banDoKhoiTao() {
    const k = $("banDo");
    if (k.querySelector("img")) return;
    const a = document.createElement("img");
    a.id = "banDoAnh"; a.src = BAN_DO_ANH.src; a.alt = "Bản đồ"; a.draggable = false;
    a.width = BAN_DO_ANH.rong; a.height = BAN_DO_ANH.cao;
    a.addEventListener("error", () => banDoBao("⚠ Không nạp được ảnh bản đồ (" + BAN_DO_ANH.src + ")."));
    k.appendChild(a);
}

// Cuộn chuột = zoom quanh con trỏ (kể cả khi con trỏ đang nằm trên một điểm)
khungBD().addEventListener("wheel", e => {
    if (!BD.bat) return;
    e.preventDefault();
    const r = khungBD().getBoundingClientRect();
    const dy = e.deltaMode === 1 ? e.deltaY * 16 : e.deltaY;
    banDoZoomQuanh(Math.exp(-dy * 0.0015), e.clientX - r.left, e.clientY - r.top);
}, { passive: false });

// Kéo bằng chuột / ngón tay; 2 ngón = zoom (pinch). Bắt đầu kéo trên một điểm thì KHÔNG kéo bản đồ (để bấm chọn điểm)
const conTro = new Map();      // pointerId -> { x, y }
let khoangCachPinch = 0;
khungBD().addEventListener("pointerdown", e => {
    if (!BD.bat || (e.pointerType === "mouse" && e.button !== 0)) return;
    if (e.target.closest && e.target.closest("[data-i], [data-p]")) return;
    conTro.set(e.pointerId, { x: e.clientX, y: e.clientY });
    khungBD().setPointerCapture(e.pointerId);
    khungBD().classList.add("dang-keo");
    if (conTro.size === 2) { const [a, b] = [...conTro.values()]; khoangCachPinch = Math.hypot(a.x - b.x, a.y - b.y); }
});
khungBD().addEventListener("pointermove", e => {
    const cu = conTro.get(e.pointerId);
    if (!cu || !BD.bat) return;
    if (conTro.size === 1) {
        BD.view.tx += e.clientX - cu.x;
        BD.view.ty += e.clientY - cu.y;
        conTro.set(e.pointerId, { x: e.clientX, y: e.clientY });
        banDoApDungView();
        banDoVeLai();
    } else {
        conTro.set(e.pointerId, { x: e.clientX, y: e.clientY });
        const [a, b] = [...conTro.values()], d = Math.hypot(a.x - b.x, a.y - b.y), r = khungBD().getBoundingClientRect();
        if (khoangCachPinch > 0 && d > 0) banDoZoomQuanh(d / khoangCachPinch, (a.x + b.x) / 2 - r.left, (a.y + b.y) / 2 - r.top);
        khoangCachPinch = d;
    }
});
const banDoThaTay = e => {
    conTro.delete(e.pointerId);
    if (!conTro.size) khungBD().classList.remove("dang-keo");
    khoangCachPinch = 0;
};
khungBD().addEventListener("pointerup", banDoThaTay);
khungBD().addEventListener("pointercancel", banDoThaTay);

// =========================================
// ĐỔI CHẾ ĐỘ
// =========================================
function banDoApDungChe() {
    const bat = BD.bat;
    banDoKhoiTao();
    $("banDo").style.display = bat ? "block" : "none";
    svg.classList.toggle("map-mode", bat);
    $("zoomBar").style.display = bat ? "none" : "";
    document.querySelectorAll(".bd-chi-ban-do").forEach(e => { e.style.display = bat ? "" : "none"; });
    document.querySelectorAll(".bd-chi-phang").forEach(e => { e.style.display = bat ? "none" : ""; });
    $("bdBat").textContent = bat ? "🕸️ Sơ đồ phẳng" : "🗺️ Bản đồ";
    $("bdTuNoi").checked = BD.tuNoi;
    banDoDatCheDoNut();
    const foot = document.querySelector(".graph-area .foot");
    if (foot) foot.textContent = bat
        ? "Kéo chuột: di chuyển bản đồ · Cuộn chuột (hoặc hai ngón): phóng to / thu nhỏ · Bản đồ cố định, không xoay · Bấm chấm trắng để thêm địa điểm vào đồ thị."
        : "Có thể kéo trực tiếp các đỉnh trên màn hình.";
    if (bat && khungBD().clientWidth) { if (!BD.daFit) { BD.daFit = true; banDoToanBan(); } else banDoApDungView(); }
    banDoCapNhatBuoc();
    veDoThi();
    banDoVeDanhSach();
}

function banDoDoiChe() {
    BD.bat = !BD.bat;
    banDoLuuCaiDat();
    banDoApDungChe();
}

function banDoDatCheDo(c) {
    BD.cheDo = c;
    banDoLuuCaiDat(); banDoDatCheDoNut(); banDoCapNhatBuoc();
    if (c === "noi") BD.diemChon = null;   // chế độ nối: bắt đầu lại, bấm điểm thứ nhất rồi điểm thứ hai
    veDoThi();
}
function banDoDatCheDoNut() {
    ["chon", "noi", "xem"].forEach(c => { const b = $("bdChe_" + c); if (b) b.classList.toggle("dang-bat", BD.cheDo === c); });
}
function banDoDatTuNoi(v) { BD.tuNoi = !!v; banDoLuuCaiDat(); }

// =========================================
// THÊM / BỚT ĐIỂM, NỐI CẠNH
// =========================================
function banDoDongBoO() {
    $("soDinh").value = n; $("soCanh").value = edges.length;
}

// Sau khi đổi cấu trúc đồ thị: vẽ lại hình + bảng thông tin (capNhat) và dựng lại danh sách bên trái
function banDoCapNhatDoThi() {
    banDoDongBoO();
    BD.chuKy = "";
    capNhat();
}

// Đưa một địa điểm vào đồ thị thành đỉnh mới (chưa có thì tạo đồ thị 1 đỉnh). Trả về chỉ số đỉnh
function banDoThemDinh(id) {
    const dd = diaDiemTheoId(id);
    if (!dd) return -1;
    const co = dinhCuaDiaDiem(id);
    if (co !== -1) return co;
    if (!coDoThi()) {
        resetEuler(); resetNguoiPhatThu();
        n = 0; edges = []; nodes = {};
    }
    const moi = n;
    nodes[moi] = { x: 0, y: 0, mx: dd.x, my: dd.y, id: dd.id, ten: dd.ten };
    n++;
    return moi;
}

// Bấm một ĐỊA ĐIỂM (chấm trắng trên bản đồ hoặc dòng trong danh sách)
function banDoBamDiaDiem(id) {
    const dd = diaDiemTheoId(id);
    if (!dd) return;
    const daCo = dinhCuaDiaDiem(id);
    if (BD.cheDo === "xem") {
        if (daCo === -1) return banDoBao(`${dd.ten} chưa có trong đồ thị. Chuyển sang “Thêm điểm” hoặc “Nối cạnh” để thêm.`);
        return banDoBamDinh(daCo);
    }
    if (daCo !== -1) return banDoBamDinh(daCo);                       // đã có: chọn / nối như bấm đỉnh
    const truoc = BD.diemChon;
    const moi = banDoThemDinh(id);
    let msg = `📍 Đã thêm ${dd.ten} (đỉnh ${nhanDinh(moi)}).`;
    if (BD.cheDo === "chon" && BD.tuNoi && truoc !== null && nodes[truoc]) {
        const loi = kiemTraCanh(truoc, moi, loaiHienTai(), edges, n);
        if (loi) msg += " ⚠ " + loi;
        else {
            const w = banDoMet(nodes[truoc], nodes[moi]);
            edges.push(taoCanh(truoc, moi, w));
            msg += ` Nối ${tenDiemBD(truoc)} → ${tenDiemBD(moi)}: ${w} m.`;
        }
    }
    if (BD.cheDo === "noi" && truoc !== null && nodes[truoc] && truoc !== moi) {
        BD.diemChon = null;
        banDoCapNhatDoThi();
        return banDoNoi(truoc, moi, undefined, true);
    }
    BD.diemChon = moi;
    banDoCapNhatDoThi();
    banDoBao(msg);
}

// Bấm một ĐỈNH đã có: chọn nó, hoặc (chế độ nối) nối từ điểm đang chọn tới điểm này
function banDoBamDinh(i) {
    if (!nodes[i]) return;
    if (BD.cheDo === "noi" && BD.diemChon !== null && BD.diemChon !== i) return banDoNoi(BD.diemChon, i);
    BD.diemChon = i;
    banDoBao(`Đang chọn ${tenDiemBD(i)}.` + (BD.cheDo === "noi" ? " Bấm điểm thứ hai để nối." : ""));
    veDoThi();
}

// Nối cạnh a → b (w bỏ trống = khoảng cách mét). Trả về true nếu thành công
function banDoNoi(a, b, w, giuThongBao) {
    if (!nodes[a] || !nodes[b]) return false;
    const loi = kiemTraCanh(a, b, loaiHienTai());
    if (loi) { banDoBao("⚠ " + loi); return false; }
    const kc = w === undefined ? banDoMet(nodes[a], nodes[b]) : w;
    edges.push(taoCanh(a, b, kc));
    BD.diemChon = null;
    banDoCapNhatDoThi();
    banDoBao(`🔗 Đã nối ${tenDiemBD(a)} → ${tenDiemBD(b)} (${kc}${w === undefined ? " m" : ""}).`);
    return true;
}

// Nối từ hai ô chọn tên trong khung bên trái
function banDoNoiTuO() {
    const a = parseInt($("bdTu").value), b = parseInt($("bdDen").value);
    if (!Number.isInteger(a) || !Number.isInteger(b)) return banDoBao("⚠ Hãy thêm ít nhất một địa điểm vào đồ thị, rồi chọn hai tên.");
    const w = docTrongSo($("bdTrongSo").value);
    if (Number.isNaN(w)) return banDoBao("⚠ Trọng số phải là một số.");
    if (banDoNoi(a, b, w)) $("bdTrongSo").value = "";
}

// Trọng số mọi cạnh = khoảng cách đường chim bay giữa hai đầu (mét)
function banDoTinhLaiTrongSo() {
    if (!coDoThi()) return;
    let dem = 0;
    edges.forEach(e => {
        const a = nodes[e.x], b = nodes[e.y];
        if (a && b && a.mx !== undefined && b.mx !== undefined && e.x !== e.y) { e.w = banDoMet(a, b); dem++; }
    });
    banDoCapNhatDoThi();
    banDoBao(`📏 Đã tính lại trọng số của ${dem} cạnh theo khoảng cách (mét).`);
}

// Bỏ một đỉnh (và các cạnh của nó); các đỉnh phía sau dồn lên để chỉ số vẫn liên tục 0..n-1
function banDoXoaDinh(i) {
    if (!nodes[i]) return;
    const ten = tenDiemBD(i);
    if (n === 1) { apDungPhien(null); banDoBao(`Đã bỏ ${ten}. Đồ thị trống.`); return; }
    edges = edges.filter(e => e.x !== i && e.y !== i).map(e => ({ ...e, x: e.x > i ? e.x - 1 : e.x, y: e.y > i ? e.y - 1 : e.y }));
    const moi = {};
    for (let j = 0, k = 0; j < n; j++) if (j !== i) moi[k++] = nodes[j];
    nodes = moi; n--;
    eulerStart = null;
    BD.diemChon = null;
    banDoCapNhatDoThi();
    banDoBao(`🗑️ Đã bỏ ${ten} khỏi đồ thị.`);
}
function banDoXoaDiemChon() {
    if (BD.diemChon === null || !nodes[BD.diemChon]) return banDoBao("Chưa chọn điểm nào để bỏ (bấm vào một điểm trước).");
    banDoXoaDinh(BD.diemChon);
}
function banDoXoaTatCa() {
    if (!coDoThi()) return;
    if (!confirm("Xóa toàn bộ điểm và cạnh của đồ thị trong phiên này?")) return;
    apDungPhien(null);
    banDoBao("Đã xóa hết. Bấm địa điểm trên bản đồ để bắt đầu lại.");
}

// =========================================
// DANH SÁCH ĐỊA ĐIỂM (cột trái) + Ô CHỌN TÊN
// =========================================
function banDoVeDanhSach() {
    const kv = $("bdDanhSach");
    if (!kv) return;
    kv.innerHTML = "";
    DIA_DIEM.forEach(d => {
        const i = dinhCuaDiaDiem(d.id);
        const dong = document.createElement("div");
        dong.className = "bd-dd" + (i !== -1 ? " co" : "") + (i !== -1 && BD.diemChon === i ? " chon" : "");
        const ten = document.createElement("button");
        ten.type = "button"; ten.className = "bd-dd-ten";
        const nhan = document.createElement("span"); nhan.className = "bd-dd-nhan"; nhan.textContent = i !== -1 ? nhanDinh(i) : "＋";
        ten.append(nhan, document.createTextNode(d.ten));
        ten.title = i !== -1 ? "Bấm để chọn điểm này" : "Bấm để thêm vào đồ thị";
        ten.addEventListener("click", () => { banDoBamDiaDiem(d.id); if (BD.bat) banDoBayDen(d); });
        dong.appendChild(ten);
        if (i !== -1) {
            const bo = document.createElement("button");
            bo.type = "button"; bo.className = "bd-dd-bo"; bo.textContent = "✕"; bo.title = "Bỏ khỏi đồ thị";
            bo.addEventListener("click", () => banDoXoaDinh(i));
            dong.appendChild(bo);
        }
        kv.appendChild(dong);
    });
    // hai ô chọn tên để nối cạnh
    ["bdTu", "bdDen"].forEach(id => {
        const o = $(id), cu = o.value;
        o.innerHTML = "";
        for (let i = 0; i < n; i++) if (nodes[i]) {
            const op = document.createElement("option");
            op.value = i; op.textContent = `${nhanDinh(i)} · ${tenDiemBD(i)}`;
            o.appendChild(op);
        }
        if (cu !== "" && nodes[cu]) o.value = cu;
        else if (id === "bdDen" && n > 1) o.value = 1;
    });
    banDoDoSuaDinh();
}

// =========================================
// SỬA ĐỈNH: đổi tên hiển thị và / hoặc đổi sang một địa điểm khác (giữ nguyên các cạnh)
// =========================================
function banDoDoSuaDinh() {
    const a = $("bdSuaDinh"), b = $("bdDiaDiemMoi");
    if (!a || !b) return;
    const cu = a.value, cuB = b.value;
    a.innerHTML = ""; b.innerHTML = "";
    for (let i = 0; i < n; i++) if (nodes[i]) {
        const op = document.createElement("option");
        op.value = i; op.textContent = `${nhanDinh(i)} · ${tenDiemBD(i)}`;
        a.appendChild(op);
    }
    if (cu !== "" && nodes[cu]) a.value = cu;
    else if (BD.diemChon !== null && nodes[BD.diemChon]) a.value = BD.diemChon;
    const giu = document.createElement("option");
    giu.value = ""; giu.textContent = "— giữ nguyên địa điểm —";
    b.appendChild(giu);
    DIA_DIEM.filter(d => dinhCuaDiaDiem(d.id) === -1).forEach(d => {
        const op = document.createElement("option");
        op.value = d.id; op.textContent = d.ten;
        b.appendChild(op);
    });
    if (cuB && [...b.options].some(o => o.value === cuB)) b.value = cuB;
}

function banDoSuaDinh() {
    const i = Number($("bdSuaDinh").value);
    if (!coDoThi() || !nodes[i]) return banDoBao("⚠ Chưa có đỉnh nào để sửa.");
    const tenMoi = $("bdTenMoi").value.trim(), idMoi = $("bdDiaDiemMoi").value;
    if (!tenMoi && !idMoi) return banDoBao("⚠ Hãy nhập tên mới và / hoặc chọn địa điểm mới cho đỉnh.");
    const cuTen = tenDiemBD(i), p = nodes[i];
    if (idMoi) {
        const dd = diaDiemTheoId(idMoi);
        if (!dd) return banDoBao("⚠ Địa điểm không hợp lệ.");
        p.id = dd.id; p.ten = dd.ten; p.mx = dd.x; p.my = dd.y;
        if ($("bdSuaTinhLai").checked) {
            edges.forEach(e => {
                const a = nodes[e.x], b = nodes[e.y];
                if ((e.x === i || e.y === i) && e.x !== e.y && a && b) e.w = banDoMet(a, b);
            });
        }
    }
    if (tenMoi) p.ten = tenMoi;
    $("bdTenMoi").value = "";
    banDoCapNhatDoThi();
    banDoBao(`✏️ Đã sửa đỉnh ${nhanDinh(i)}: “${cuTen}” → “${tenDiemBD(i)}”` + (idMoi && $("bdSuaTinhLai").checked ? " (đã tính lại trọng số các cạnh của đỉnh)." : "."));
}

// Đưa điểm d vào giữa khung nhìn nếu đang nằm ngoài khung
function banDoBayDen(d) {
    const k = khungBD(), v = BD.view, x = d.x * v.s + v.tx, y = d.y * v.s + v.ty;
    if (x > 40 && x < k.clientWidth - 40 && y > 40 && y < k.clientHeight - 40) return;
    v.tx = k.clientWidth / 2 - d.x * v.s; v.ty = k.clientHeight / 2 - d.y * v.s;
    banDoApDungView(); banDoVeLai();
}

// =========================================
// NHẬP NHANH THEO TÊN: mỗi dòng "Tên A - Tên B" hoặc "Tên A - Tên B - 350" (trọng số); dòng chỉ có 1 tên = thêm điểm rời
// =========================================
const chuanHoaTen = s => String(s).normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/đ/gi, "d").toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();

// Tìm địa điểm theo tên gõ vào (không phân biệt hoa / thường / dấu): khớp đúng > duy nhất một tên chứa chuỗi gõ
function banDoTimTheoTen(chuoi) {
    const q = chuanHoaTen(chuoi);
    if (!q) return { loi: "tên trống" };
    const dung = DIA_DIEM.filter(d => chuanHoaTen(d.ten) === q);
    if (dung.length === 1) return { dd: dung[0] };
    const chua = DIA_DIEM.filter(d => chuanHoaTen(d.ten).includes(q));
    if (chua.length === 1) return { dd: chua[0] };
    if (chua.length > 1) return { loi: `“${chuoi.trim()}” khớp nhiều điểm (${chua.map(d => d.ten).join("; ")})` };
    return { loi: `không có điểm tên “${chuoi.trim()}”` };
}

function banDoTaoTuVanBan() {
    const dong = $("bdVanBan").value.split(/\r?\n/).map(s => s.trim()).filter(Boolean);
    const kq = $("bdKetQuaVB");
    if (!dong.length) { kq.textContent = "Hãy gõ ít nhất một dòng."; return; }
    const loaiDT = loaiHienTai(), loi = [], ds = [];    // ds = [{ a, b, w }] hoặc { a } (điểm rời)
    dong.forEach((d, k) => {
        let phan = d.split(/\s*(?:->|→|—|–|-|,|;|\|)\s*/).map(s => s.trim()).filter(Boolean), w;
        if (phan.length >= 3 && /^\d+([.,]\d+)?$/.test(phan[phan.length - 1])) w = Number(phan.pop().replace(",", "."));
        if (phan.length === 0 || phan.length > 2) { loi.push(`Dòng ${k + 1}: cần dạng “Tên A - Tên B” hoặc “Tên A - Tên B - trọng số”.`); return; }
        const tim = phan.map(banDoTimTheoTen), hong = tim.find(t => t.loi);
        if (hong) { loi.push(`Dòng ${k + 1}: ${hong.loi}.`); return; }
        ds.push(phan.length === 1 ? { a: tim[0].dd.id } : { a: tim[0].dd.id, b: tim[1].dd.id, w });
    });
    if (loi.length) { kq.innerHTML = ""; loi.forEach(t => { const p = document.createElement("div"); p.textContent = "⚠ " + t; kq.appendChild(p); }); return; }
    if (coDoThi() && !confirm("Tạo lại đồ thị từ văn bản sẽ thay thế đồ thị hiện tại của phiên này. Tiếp tục?")) return;

    resetEuler(); resetNguoiPhatThu(); eulerStart = null;
    n = 0; edges = []; nodes = {};
    const bo = [];
    ds.forEach(c => {
        const a = banDoThemDinh(c.a);
        if (c.b === undefined) return;
        const b = banDoThemDinh(c.b), e = kiemTraCanh(a, b, loaiDT, edges, n);
        if (e) { bo.push(`${nodes[a].ten} - ${nodes[b].ten}: ${e}`); return; }
        edges.push(taoCanh(a, b, c.w === undefined ? banDoMet(nodes[a], nodes[b]) : c.w));
    });
    BD.diemChon = n ? n - 1 : null;
    banDoCapNhatDoThi();
    banDoVuaKhung();
    kq.textContent = `✔ Đã tạo đồ thị: ${n} đỉnh, ${edges.length} cạnh.` + (bo.length ? ` Bỏ qua ${bo.length} cạnh không hợp lệ: ${bo.join(" | ")}` : "");
    banDoBao(kq.textContent);
}

// Điền ô văn bản bằng các cạnh của đồ thị hiện tại (để sửa rồi tạo lại)
function banDoXuatVanBan() {
    if (!coDoThi()) { $("bdVanBan").value = ""; return; }
    const co = new Set(), dong = [];
    edges.forEach(e => {
        co.add(e.x); co.add(e.y);
        dong.push(`${tenDiemBD(e.x)} - ${tenDiemBD(e.y)}` + (e.w !== undefined ? ` - ${e.w}` : ""));
    });
    for (let i = 0; i < n; i++) if (!co.has(i)) dong.push(tenDiemBD(i));
    $("bdVanBan").value = dong.join("\n");
}

// =========================================
// SAU KHI ÁP DỤNG MỘT PHIÊN (luu_tru.js) + SỰ KIỆN CHUỘT
// =========================================
function banDoSauApDung() {
    BD.diemChon = coDoThi() ? 0 : null;
    BD.chuKy = "";
    if (BD.bat) { if (khungBD().clientWidth) { if (!BD.daFit) { BD.daFit = true; banDoToanBan(); } else veDoThi(); } }
    banDoVeDanhSach();
    banDoCapNhatBuoc();
}

// Bấm vào đỉnh (data-i) hoặc chấm địa điểm chưa thêm (data-p) — svg chỉ nhận chuột ở các phần tử này
svg.addEventListener("click", e => {
    if (!BD.bat || !e.target.closest) return;
    const d = e.target.closest("[data-i]");
    if (d) return banDoBamDinh(Number(d.getAttribute("data-i")));
    const p = e.target.closest("[data-p]");
    if (p) banDoBamDiaDiem(p.getAttribute("data-p"));
});

// Khung vẽ có kích thước thật thì mới căn bản đồ (màn hình chọn loại đang ẩn khung này); đổi cỡ thì giữ khung nhìn hợp lệ
new ResizeObserver(() => {
    const k = khungBD();
    if (!k.clientWidth || !k.clientHeight || !BD.bat) return;
    if (!BD.daFit) { BD.daFit = true; banDoToanBan(); }
    else { banDoApDungView(); banDoVeLai(); }
}).observe(khungBD());

banDoApDungChe();
banDoVeDanhSach();
