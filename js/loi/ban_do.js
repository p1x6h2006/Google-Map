// =====================================================
// BẢN ĐỒ 3D LÂM ĐỒNG: nền bản đồ (MapLibre GL JS) đặt DƯỚI lớp SVG đồ thị
// =====================================================
// Ý tưởng: giữ nguyên toàn bộ cách vẽ SVG và các thuật toán cũ. Mỗi đỉnh có thêm toạ độ thật
// nodes[i] = { x, y, lng, lat, ten }. Khi chế độ bản đồ BẬT, mỗi lần bản đồ di chuyển / xoay / nghiêng / zoom
// hoặc đồ thị được vẽ lại thì (x, y) của đỉnh = map.project([lng, lat]), rồi veDoThi() vẽ SVG chồng lên bản đồ.
//
// Luồng tạo điểm:
//   1) Bản đồ nạp sẵn Lâm Đồng (ranh giới lấy từ OpenStreetMap, phần ngoài tỉnh được làm tối).
//   2) Điểm đầu tiên LUÔN là NHÀ (đỉnh 0): bấm lên bản đồ, tìm địa chỉ, hoặc dùng vị trí hiện tại.
//   3) Sau đó bấm bản đồ để thêm điểm; điểm mới tự nối với điểm đang chọn (bắt đầu từ nhà), trọng số = km đường chim bay.
// Đỉnh 0 (Nhà) là đỉnh xuất phát mặc định của Euler / Prim / Dijkstra.
// Không nạp được thư viện bản đồ (mất mạng...) thì tự về sơ đồ phẳng như cũ.

const KHOA_BAN_DO = "moPhongDoThi.banDo";
const KHOA_BIEN = "moPhongDoThi.bienLamDong";
const NGAY_MS = 24 * 3600 * 1000;

const BD = {
    map: null,                      // đối tượng maplibregl.Map (null khi chưa tạo)
    bat: true,                      // người dùng muốn dùng bản đồ (false = sơ đồ phẳng)
    cheDo: "diem",                  // "diem" = bấm bản đồ thêm điểm | "noi" = bấm 2 điểm để nối cạnh | "xem" = chỉ xem / chọn điểm
    tuNoi: true,                    // điểm mới tự nối với điểm đang chọn
    nen: "duong",                   // "duong" | "ve_tinh" | "dia_hinh"
    dia: false,                     // địa hình 3D (thử nghiệm)
    diemChon: null,                 // đỉnh đang chọn (nối tiếp từ đây)
    bien: null,                     // hình học (GeoJSON) ranh giới Lâm Đồng
    bbox: [106.9, 10.4, 109.3, 12.95],   // khung gần đúng, thay bằng khung thật khi tải được ranh giới
    veCho: false                    // gom nhiều lần di chuyển thành 1 lần vẽ lại mỗi khung hình
};

// Nền bản đồ miễn phí, không cần khoá API
const NEN_BAN_DO = {
    duong:    { tiles: ["https://tile.openstreetmap.org/{z}/{x}/{y}.png"], max: 19, ghiChu: "© OpenStreetMap" },
    ve_tinh:  { tiles: ["https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}"], max: 18, ghiChu: "Imagery © Esri, Maxar, Earthstar Geographics" },
    dia_hinh: { tiles: ["https://tile.opentopomap.org/{z}/{x}/{y}.png"], max: 17, ghiChu: "© OpenStreetMap, SRTM | © OpenTopoMap (CC-BY-SA)" }
};

const banDoDangBat = () => BD.bat && !!BD.map;

// Đọc / ghi cài đặt bản đồ (độc lập với dữ liệu đồ thị)
(function docCaiDat() {
    try {
        const c = JSON.parse(localStorage.getItem(KHOA_BAN_DO));
        if (c) {
            if (typeof c.bat === "boolean") BD.bat = c.bat;
            if (NEN_BAN_DO[c.nen]) BD.nen = c.nen;
            if (typeof c.dia === "boolean") BD.dia = c.dia;
            if (typeof c.tuNoi === "boolean") BD.tuNoi = c.tuNoi;
            if (["diem", "noi", "xem"].includes(c.cheDo)) BD.cheDo = c.cheDo;
        }
    } catch (err) { /* bỏ qua */ }
})();
function banDoLuuCaiDat() {
    try { localStorage.setItem(KHOA_BAN_DO, JSON.stringify({ bat: BD.bat, nen: BD.nen, dia: BD.dia, tuNoi: BD.tuNoi, cheDo: BD.cheDo })); } catch (err) { /* bỏ qua */ }
}

// Thông báo ngắn trong khung "Bản đồ Lâm Đồng" (cột trái)
function banDoBao(msg) {
    const t = $("bdTrangThai");
    if (t) t.textContent = msg;
}

const tenDiemBD = i => (i === 0 ? "Nhà" : (nodes[i] && nodes[i].ten) || nhanDinh(i));

// Khoảng cách đường chim bay (km), làm tròn 1 chữ số thập phân, tối thiểu 0,1
function banDoKm(a, b) {
    const R = 6371, rad = v => v * Math.PI / 180;
    const dLat = rad(b.lat - a.lat), dLng = rad(b.lng - a.lng);
    const h = Math.sin(dLat / 2) ** 2 + Math.cos(rad(a.lat)) * Math.cos(rad(b.lat)) * Math.sin(dLng / 2) ** 2;
    return Math.max(0.1, Math.round(2 * R * Math.asin(Math.sqrt(h)) * 10) / 10);
}

// =========================================
// ĐỒNG BỘ TOẠ ĐỘ: gọi ở đầu veDoThi() (ve_do_thi.js)
// =========================================
function banDoDongBo() {
    banDoCapNhatBuoc();
    if (!banDoDangBat()) return;
    for (const i in nodes) {
        const p = nodes[i];
        if (p.lng === undefined || p.lat === undefined) {
            // đỉnh chưa có toạ độ thật (tạo bằng nút "Tạo đồ thị", ví dụ có sẵn, phiên cũ): lấy theo vị trí đang hiện trên màn hình
            const ll = BD.map.unproject([p.x, p.y]);
            p.lng = ll.lng; p.lat = ll.lat;
            if (Number(i) === 0 && p.ten === undefined) p.ten = "Nhà";
        } else {
            const s = BD.map.project([p.lng, p.lat]);
            p.x = s.x; p.y = s.y;
        }
    }
}

// Dòng hướng dẫn bước hiện tại (đặt nhà trước, rồi thêm điểm)
function banDoCapNhatBuoc() {
    const t = $("bdBuoc");
    if (!t) return;
    const s = !coDoThi()
        ? "🏠 Bước 1: chọn NHÀ của bạn (điểm đầu tiên). Bấm lên bản đồ, tìm địa chỉ, hoặc dùng vị trí hiện tại. Đồ thị luôn bắt đầu từ nhà."
        : `📍 Đã có ${n} điểm, nhà là đỉnh ${nhanDinh(0)}. ` + ({
            diem: "Bấm lên bản đồ để thêm điểm mới (nối tiếp từ điểm đang chọn).",
            noi: "Bấm điểm thứ nhất rồi điểm thứ hai để nối cạnh.",
            xem: "Bấm vào một điểm để chọn (vị trí các điểm là cố định)."
        })[BD.cheDo];
    if (t.textContent !== s) t.textContent = s;
}

// Tên + vòng chọn cạnh mỗi đỉnh (gọi trong veDinh, ve_do_thi.js)
function banDoVeNhan(p, i, g) {
    if (!banDoDangBat()) return;
    const r = banKinhDinh();
    if (BD.diemChon === i) el("circle", { cx: p.x, cy: p.y, r: r + 7, fill: "none", stroke: "#f43f5e", "stroke-width": 3, "stroke-dasharray": "5 4", "pointer-events": "none" }, g);
    const ten = i === 0 ? "🏠 Nhà" : p.ten;
    if (ten) el("text", { x: p.x, y: p.y - r - 10, class: "edge-label", style: "font-size:13px" }, g).textContent = ten;
}

// =========================================
// KHỞI TẠO BẢN ĐỒ
// =========================================
function kieuNen(k) {
    const n0 = NEN_BAN_DO[k];
    return {
        version: 8,
        sources: { nen: { type: "raster", tiles: n0.tiles, tileSize: 256, maxzoom: n0.max, attribution: n0.ghiChu } },
        layers: [{ id: "nen", type: "raster", source: "nen" }]
    };
}

function banDoKhoiTao() {
    if (BD.map) return true;
    if (typeof maplibregl === "undefined") {
        BD.bat = false;
        banDoBao("⚠ Không nạp được thư viện bản đồ (kiểm tra mạng). Đang dùng sơ đồ phẳng.");
        banDoApDungChe();
        return false;
    }
    try {
        BD.map = new maplibregl.Map({
            container: "banDo", style: kieuNen(BD.nen), center: [108.44, 11.94], zoom: 8, pitch: 55, bearing: -12,
            maxPitch: 80, attributionControl: false
        });
    } catch (err) {
        BD.map = null; BD.bat = false;
        banDoBao("⚠ Trình duyệt không bật được bản đồ 3D (WebGL). Đang dùng sơ đồ phẳng.");
        banDoApDungChe();
        return false;
    }
    const m = BD.map;
    m.addControl(new maplibregl.AttributionControl({ compact: true }), "bottom-right");
    m.addControl(new maplibregl.NavigationControl({ visualizePitch: true }), "top-right");
    m.addControl(new maplibregl.ScaleControl({ unit: "metric" }), "bottom-left");
    m.doubleClickZoom.disable();            // nháy đúp sẽ thành 2 lần bấm -> thêm 2 điểm
    m.on("style.load", banDoThemLop);
    m.on("move", banDoVeLai);
    m.on("resize", banDoVeLai);
    m.on("click", e => { if (BD.cheDo === "diem") banDoThemDiem(e.lngLat.lng, e.lngLat.lat); });
    banDoApDungChe();
    banDoTaiBien();
    return true;
}

// Bản đồ đổi => vẽ lại SVG (gom theo khung hình)
function banDoVeLai() {
    if (BD.veCho || !coDoThi()) return;
    BD.veCho = true;
    requestAnimationFrame(() => { BD.veCho = false; if (banDoDangBat() && coDoThi()) veDoThi(); });
}

// Lớp ranh giới Lâm Đồng + phần ngoài tỉnh làm tối + địa hình 3D. Gọi lại được nhiều lần (đổi nền bản đồ thì style bị nạp lại)
function banDoThemLop() {
    const m = BD.map;
    if (!m) return;
    try {
        if (BD.dia && !m.getSource("dem")) {
            m.addSource("dem", { type: "raster-dem", tiles: ["https://s3.amazonaws.com/elevation-tiles-prod/terrarium/{z}/{x}/{y}.png"], encoding: "terrarium", tileSize: 256, maxzoom: 15, attribution: "Terrain: Mapzen / AWS" });
            m.setTerrain({ source: "dem", exaggeration: 1.4 });
        } else if (!BD.dia && m.getTerrain && m.getTerrain()) {
            m.setTerrain(null);
        }
        if (BD.bien) {
            const mat = banDoTaoMat(BD.bien), vien = { type: "Feature", geometry: BD.bien };
            if (m.getSource("bien-mat")) m.getSource("bien-mat").setData(mat);
            else {
                m.addSource("bien-mat", { type: "geojson", data: mat });
                m.addLayer({ id: "bien-mat", type: "fill", source: "bien-mat", paint: { "fill-color": "#0b1220", "fill-opacity": 0.45 } });
            }
            if (m.getSource("bien")) m.getSource("bien").setData(vien);
            else {
                m.addSource("bien", { type: "geojson", data: vien });
                m.addLayer({ id: "bien-vien", type: "line", source: "bien", paint: { "line-color": "#f59e0b", "line-width": 3, "line-opacity": 0.95 } });
            }
        }
    } catch (err) { /* style chưa nạp xong: sự kiện style.load sẽ gọi lại */ }
}

// Mặt nạ = cả thế giới trừ phần bên trong ranh giới (lỗ = vành ngoài của từng đa giác)
function banDoTaoMat(geo) {
    const the_gioi = [[-180, -85], [180, -85], [180, 85], [-180, 85], [-180, -85]];
    const vanh = geo.type === "Polygon" ? [geo.coordinates[0]] : geo.coordinates.map(p => p[0]);
    return { type: "Feature", geometry: { type: "Polygon", coordinates: [the_gioi, ...vanh] } };
}

// Khung bao [minLng, minLat, maxLng, maxLat] của một hình học GeoJSON
function banDoKhungBao(geo) {
    let a = 181, b = 91, c = -181, d = -91;
    const duyet = x => { if (typeof x[0] === "number") { a = Math.min(a, x[0]); c = Math.max(c, x[0]); b = Math.min(b, x[1]); d = Math.max(d, x[1]); } else x.forEach(duyet); };
    duyet(geo.coordinates);
    return [a, b, c, d];
}

// Tải ranh giới tỉnh Lâm Đồng từ OpenStreetMap (Nominatim); lưu tạm 30 ngày để khỏi tải lại
async function banDoTaiBien() {
    try {
        const c = JSON.parse(localStorage.getItem(KHOA_BIEN));
        if (c && c.geo && Date.now() - c.t < 30 * NGAY_MS) { banDoDungBien(c.geo); return; }
    } catch (err) { /* tải mới */ }
    try {
        const u = "https://nominatim.openstreetmap.org/search?format=jsonv2&polygon_geojson=1&polygon_threshold=0.003&limit=6&countrycodes=vn&accept-language=vi&q=" + encodeURIComponent("Lâm Đồng, Việt Nam");
        const ds = await (await fetch(u)).json();
        const coDaGiac = x => x.geojson && /Polygon/.test(x.geojson.type);
        const kq = ds.find(x => coDaGiac(x) && x.category === "boundary" && x.addresstype === "state")
            || ds.find(x => coDaGiac(x) && x.category === "boundary") || ds.find(coDaGiac);
        if (!kq) throw new Error("không có đa giác");
        try { localStorage.setItem(KHOA_BIEN, JSON.stringify({ t: Date.now(), geo: kq.geojson })); } catch (err) { /* bỏ qua */ }
        banDoDungBien(kq.geojson);
    } catch (err) {
        banDoBao("⚠ Không tải được ranh giới Lâm Đồng (mạng hoặc OpenStreetMap). Vẫn dùng bản đồ bình thường, khung nhìn là vùng Lâm Đồng gần đúng.");
        banDoVeLamDong(false);
    }
}

function banDoDungBien(geo) {
    BD.bien = geo;
    BD.bbox = banDoKhungBao(geo);
    banDoThemLop();
    if (!coDoThi()) banDoVeLamDong(false);
    else banDoVuaKhung(false);
}

// =========================================
// CAMERA
// =========================================
function banDoVeLamDong(mem = true) {
    if (!BD.map) return;
    const [a, b, c, d] = BD.bbox;
    BD.map.fitBounds([[a, b], [c, d]], { padding: 30, pitch: 55, bearing: -12, duration: mem ? 1400 : 0 });
}
function banDoBay(lng, lat) {
    if (BD.map) BD.map.flyTo({ center: [lng, lat], zoom: Math.max(BD.map.getZoom(), 12), duration: 1200 });
}
function banDoVeNha() {
    if (coDoThi() && nodes[0] && nodes[0].lng !== undefined) banDoBay(nodes[0].lng, nodes[0].lat);
    else banDoBao("Chưa chọn nhà.");
}
// Đưa tất cả điểm vào khung nhìn (không có điểm thì về Lâm Đồng)
function banDoVuaKhung(mem = true) {
    if (!BD.map) return;
    const ds = Object.values(nodes).filter(p => p.lng !== undefined);
    if (!ds.length) return banDoVeLamDong(mem);
    if (ds.length === 1) return banDoBay(ds[0].lng, ds[0].lat);
    const lng = ds.map(p => p.lng), lat = ds.map(p => p.lat);
    BD.map.fitBounds([[Math.min(...lng), Math.min(...lat)], [Math.max(...lng), Math.max(...lat)]], { padding: 90, maxZoom: 14, duration: mem ? 1200 : 0 });
}
function banDoQuay(do_) { if (BD.map) BD.map.easeTo({ bearing: BD.map.getBearing() + do_, duration: 500 }); }
function banDoNghieng(do_) { if (BD.map) BD.map.easeTo({ pitch: Math.max(0, Math.min(80, BD.map.getPitch() + do_)), duration: 500 }); }

// =========================================
// ĐỔI CHẾ ĐỘ / NỀN / ĐỊA HÌNH
// =========================================
function banDoApDungChe() {
    const bat = banDoDangBat();
    $("banDo").style.display = bat ? "block" : "none";
    svg.classList.toggle("map-mode", bat);
    $("zoomBar").style.display = bat ? "none" : "";
    document.querySelectorAll(".bd-chi-ban-do").forEach(e => { e.style.display = bat ? "" : "none"; });
    $("bdBat").textContent = bat ? "🕸️ Sơ đồ phẳng" : "🗺️ Bản đồ 3D";
    $("bdNen").value = BD.nen;
    $("bdDiaHinh").classList.toggle("dang-bat", BD.dia);
    $("bdTuNoi").checked = BD.tuNoi;
    banDoDatCheDoNut();
    const foot = document.querySelector(".graph-area .foot");
    if (foot) foot.textContent = bat
        ? "Kéo chuột trái: di chuyển bản đồ · Giữ chuột phải (hoặc Ctrl + kéo): xoay & nghiêng 3D · Cuộn chuột: phóng to / thu nhỏ."
        : "Có thể kéo trực tiếp các đỉnh trên màn hình.";
    if (bat && BD.map) BD.map.resize();
    banDoCapNhatBuoc();
    if (coDoThi()) veDoThi();
}

function banDoDoiChe() {
    BD.bat = !BD.bat;
    if (BD.bat && !BD.map) { if (!banDoKhoiTao()) return; }
    banDoLuuCaiDat();
    banDoApDungChe();
}

function banDoDoiNen(k) {
    if (!NEN_BAN_DO[k]) return;
    BD.nen = k; banDoLuuCaiDat();
    if (BD.map) BD.map.setStyle(kieuNen(k));   // nạp lại style => style.load => banDoThemLop vẽ lại ranh giới
}

function banDoDiaHinh() {
    BD.dia = !BD.dia; banDoLuuCaiDat();
    $("bdDiaHinh").classList.toggle("dang-bat", BD.dia);
    banDoThemLop();
    if (BD.dia && BD.map) BD.map.easeTo({ pitch: Math.max(BD.map.getPitch(), 60), duration: 600 });
    banDoBao(BD.dia ? "⛰️ Địa hình 3D bật (thử nghiệm): khi nghiêng nhiều ở vùng núi, điểm có thể lệch nhẹ so với mặt đất." : "Đã tắt địa hình 3D.");
}

function banDoDatCheDo(c) {
    BD.cheDo = c;
    banDoLuuCaiDat(); banDoDatCheDoNut(); banDoCapNhatBuoc();
    if (c === "noi") BD.diemChon = null;   // chế độ nối: bắt đầu lại, bấm điểm thứ nhất rồi điểm thứ hai
    if (coDoThi()) veDoThi();
}
function banDoDatCheDoNut() {
    ["diem", "noi", "xem"].forEach(c => { const b = $("bdChe_" + c); if (b) b.classList.toggle("dang-bat", BD.cheDo === c); });
}
function banDoDatTuNoi(v) { BD.tuNoi = !!v; banDoLuuCaiDat(); }

// =========================================
// THÊM ĐIỂM / ĐẶT NHÀ / NỐI CẠNH
// =========================================
function banDoDongBoO() {
    $("soDinh").value = n; $("soCanh").value = edges.length;
}

// Đặt NHÀ = đỉnh 0. Chưa có đồ thị thì tạo đồ thị 1 đỉnh; đã có thì dời đỉnh 0 tới vị trí mới
function banDoDatNha(lng, lat, diaChi) {
    if (!coDoThi()) {
        resetEuler(); resetNguoiPhatThu();
        n = 1; edges = [];
        nodes = { 0: { x: 0, y: 0, lng, lat, ten: "Nhà", diaChi: diaChi || "" } };
    } else {
        nodes[0].lng = lng; nodes[0].lat = lat; nodes[0].ten = "Nhà";
        if (diaChi) nodes[0].diaChi = diaChi;
    }
    BD.diemChon = 0;
    banDoDongBoO();
    capNhat();
    banDoBay(lng, lat);
    banDoBao("🏠 Đã đặt nhà. Giờ bấm lên bản đồ để thêm các điểm tiếp theo (tự nối từ điểm đang chọn).");
}

// Thêm một điểm mới; chưa có nhà thì điểm đầu tiên chính là nhà
function banDoThemDiem(lng, lat, ten) {
    if (!coDoThi()) return banDoDatNha(lng, lat, ten);
    const moi = n;
    nodes[moi] = { x: 0, y: 0, lng, lat, ten: ten || "Điểm " + moi };
    n++;
    let msg = `📍 Đã thêm ${tenDiemBD(moi)}.`;
    if (BD.tuNoi && BD.diemChon !== null && nodes[BD.diemChon]) {
        const a = BD.diemChon, loi = kiemTraCanh(a, moi, loaiHienTai(), edges, n);
        if (loi) msg += " ⚠ " + loi;
        else {
            const w = banDoKm(nodes[a], nodes[moi]);
            edges.push(taoCanh(a, moi, w));
            msg += ` Nối ${tenDiemBD(a)} → ${tenDiemBD(moi)}, ${w} km.`;
        }
    }
    BD.diemChon = moi;
    banDoDongBoO();
    capNhat();
    banDoBao(msg);
}

// Bấm vào một điểm: chọn điểm đó, hoặc (chế độ nối) nối từ điểm đang chọn tới điểm này
function banDoChonDiem(i) {
    if (!nodes[i]) return;
    if (BD.cheDo === "noi" && BD.diemChon !== null && BD.diemChon !== i) {
        const a = BD.diemChon, loi = kiemTraCanh(a, i, loaiHienTai());
        if (loi) { banDoBao("⚠ " + loi); return; }
        const w = banDoKm(nodes[a], nodes[i]);
        edges.push(taoCanh(a, i, w));
        BD.diemChon = null;
        banDoDongBoO();
        capNhat();
        banDoBao(`🔗 Đã nối ${tenDiemBD(a)} → ${tenDiemBD(i)} (${w} km).`);
        return;
    }
    BD.diemChon = i;
    banDoBao(`Đang chọn ${tenDiemBD(i)}.` + (BD.cheDo === "noi" ? " Bấm điểm thứ hai để nối." : ""));
    veDoThi();
}

// Trọng số mọi cạnh = khoảng cách đường chim bay giữa hai đầu (dùng sau khi dời điểm)
function banDoTinhLaiTrongSo() {
    if (!coDoThi()) return;
    let dem = 0;
    edges.forEach(e => {
        const a = nodes[e.x], b = nodes[e.y];
        if (a && b && a.lng !== undefined && b.lng !== undefined && e.x !== e.y) { e.w = banDoKm(a, b); dem++; }
    });
    capNhat();
    banDoBao(`📏 Đã tính lại trọng số của ${dem} cạnh theo khoảng cách (km).`);
}

// Xóa điểm cuối cùng (và các cạnh nối vào nó). Xóa tới điểm nhà thì đồ thị trở về trống
function banDoXoaDiemCuoi() {
    if (!coDoThi()) return;
    const k = n - 1;
    if (k === 0) {
        if (!confirm("Xóa nốt điểm nhà? Đồ thị sẽ trống.")) return;
        apDungPhien(null);
        banDoBao("Đã xóa hết. Chọn nhà để bắt đầu lại.");
        return;
    }
    edges = edges.filter(e => e.x !== k && e.y !== k);
    delete nodes[k]; n--;
    if (BD.diemChon === k || !nodes[BD.diemChon]) BD.diemChon = n - 1;
    banDoDongBoO();
    capNhat();
    banDoBao("↩ Đã xóa điểm vừa thêm.");
}

// =========================================
// TÌM ĐỊA CHỈ (Nominatim / OpenStreetMap) + VỊ TRÍ HIỆN TẠI
// =========================================
async function banDoTim() {
    const q = $("bdTim").value.trim();
    if (!q) return;
    const kv = $("bdKetQuaTim");
    kv.textContent = "Đang tìm…";
    const [x0, y0, x1, y1] = BD.bbox;
    const u = `https://nominatim.openstreetmap.org/search?format=jsonv2&limit=6&countrycodes=vn&accept-language=vi&viewbox=${x0},${y1},${x1},${y0}&q=${encodeURIComponent(q)}`;
    try {
        const ds = await (await fetch(u)).json();
        kv.textContent = "";
        if (!ds.length) { kv.textContent = "Không thấy kết quả. Thử gõ thêm tên phường / xã / thành phố."; return; }
        ds.forEach(r => {
            const lng = parseFloat(r.lon), lat = parseFloat(r.lat), ten = r.name || r.display_name.split(",")[0];
            const dong = document.createElement("div"); dong.className = "bd-kq-dong";
            const nd = document.createElement("div"); nd.className = "bd-kq-ten"; nd.textContent = r.display_name;
            const nut = (nhan, hanhDong) => { const b = document.createElement("button"); b.type = "button"; b.textContent = nhan; b.addEventListener("click", hanhDong); return b; };
            const hang = document.createElement("div"); hang.className = "bd-kq-nut";
            hang.append(nut("🏠 Làm nhà", () => banDoDatNha(lng, lat, r.display_name)), nut("➕ Thêm điểm", () => banDoThemDiem(lng, lat, ten)), nut("👁 Xem", () => banDoBay(lng, lat)));
            dong.append(nd, hang);
            kv.appendChild(dong);
        });
    } catch (err) {
        kv.textContent = "⚠ Không tìm được (mạng hoặc dịch vụ tìm kiếm đang bận).";
    }
}

function banDoViTriToi() {
    if (!navigator.geolocation) return banDoBao("⚠ Trình duyệt không hỗ trợ định vị.");
    banDoBao("Đang lấy vị trí…");
    navigator.geolocation.getCurrentPosition(
        p => banDoDatNha(p.coords.longitude, p.coords.latitude, "Vị trí hiện tại"),
        err => banDoBao("⚠ Không lấy được vị trí: " + err.message),
        { enableHighAccuracy: true, timeout: 10000 });
}

// =========================================
// SAU KHI ÁP DỤNG MỘT PHIÊN (luu_tru.js) + SỰ KIỆN CHUỘT
// =========================================
function banDoSauApDung() {
    BD.diemChon = coDoThi() ? 0 : null;
    if (BD.map) banDoVuaKhung(false);
    banDoCapNhatBuoc();
}

// Mỗi vị trí là một điểm cố định: KHÔNG kéo đỉnh trên bản đồ (muốn đổi vị trí thì xóa điểm cuối rồi thêm lại, hoặc dùng "Làm nhà" cho nhà)

// Bấm vào đỉnh (đỉnh có thuộc tính data-i, xem veDinh)
svg.addEventListener("click", e => {
    if (!banDoDangBat()) return;
    const t = e.target.closest && e.target.closest("[data-i]");
    if (t) banDoChonDiem(Number(t.getAttribute("data-i")));
});

// Cuộn chuột khi con trỏ đang nằm trên đỉnh: chuyển cho bản đồ để vẫn zoom được
svg.addEventListener("wheel", e => {
    if (!banDoDangBat()) return;
    e.preventDefault();
    try {
        BD.map.getCanvas().dispatchEvent(new WheelEvent("wheel", { deltaX: e.deltaX, deltaY: e.deltaY, deltaMode: e.deltaMode, clientX: e.clientX, clientY: e.clientY, bubbles: true, cancelable: true }));
    } catch (err) { /* bỏ qua */ }
}, { passive: false });

// Khung vẽ có kích thước thật thì mới tạo bản đồ (màn hình chọn loại đang ẩn khung này); đổi cỡ thì co giãn bản đồ
new ResizeObserver(() => {
    const k = $("khungVe");
    if (!k.clientWidth || !k.clientHeight) return;
    if (BD.bat && !BD.map) banDoKhoiTao();
    else if (BD.map) BD.map.resize();
}).observe($("khungVe"));

banDoApDungChe();
