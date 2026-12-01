// Chế độ mượt: bật = tắt hiệu ứng trang trí (canvas phi thuyền, kính mờ, animation). Nhớ lựa chọn trong localStorage; mặc định BẬT.
const KHOA_NHE = "moPhongDoThi.nhe";
function datCheDoNhe(bat, luu) {
    document.body.classList.toggle("che-do-nhe", !!bat);
    const o = $("cheDoNhe"); if (o) o.checked = !!bat;
    if (luu) { try { localStorage.setItem(KHOA_NHE, bat ? "1" : "0"); } catch (e) { /* bỏ qua */ } }
}
(function () {
    let v = null; try { v = localStorage.getItem(KHOA_NHE); } catch (e) { /* bỏ qua */ }
    datCheDoNhe(v === null ? true : v === "1", false);
})();
