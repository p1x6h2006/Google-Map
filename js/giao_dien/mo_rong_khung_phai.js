// =====================================================
// MỞ RỘNG KHUNG THÔNG TIN BÊN PHẢI
// Bấm mũi tên ở mép trái khung: khung xổ ngang sang trái (đè lên khung đồ thị, đồ thị không bị co lại);
// bấm lại để thu về. Ghi nhớ lựa chọn trong localStorage.
// =====================================================
const KHOA_MO_RONG = "moPhongDoThi.khungPhaiRong";
function datMoRongKhungPhai(bat, luu) {
    const ct = document.querySelector(".container"), nut = $("nutMoRong");
    if (!ct || !nut) return;
    ct.classList.toggle("info-rong", !!bat);
    nut.setAttribute("aria-expanded", bat ? "true" : "false");
    const t = bat ? "Thu nhỏ khung thông tin" : "Mở rộng khung thông tin để xem bảng rõ hơn";
    nut.title = t; nut.setAttribute("aria-label", t);
    nut.firstElementChild.textContent = bat ? "›" : "‹";
    if (luu) { try { localStorage.setItem(KHOA_MO_RONG, bat ? "1" : "0"); } catch (e) { /* bỏ qua */ } }
}
(function () {
    const nut = $("nutMoRong"); if (!nut) return;
    nut.addEventListener("click", () => datMoRongKhungPhai(!document.querySelector(".container").classList.contains("info-rong"), true));
    let v = null; try { v = localStorage.getItem(KHOA_MO_RONG); } catch (e) { /* bỏ qua */ }
    datMoRongKhungPhai(v === "1", false);
})();
