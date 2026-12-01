// =====================================================
// DỮ LIỆU BẢN ĐỒ: ảnh nền + danh sách địa điểm (mỗi địa điểm = 1 điểm có thể chọn làm đỉnh)
// =====================================================
// Toạ độ x, y tính bằng PIXEL TRONG ẢNH GỐC (assets/ban-do.png, 1920 × 1034), gốc (0,0) ở góc trên trái.
// Muốn thêm / sửa địa điểm: chỉ cần thêm / sửa một dòng trong DIA_DIEM bên dưới (id phải khác nhau).
const BAN_DO_ANH = { src: "assets/ban-do.png", rong: 1920, cao: 1034 };

// Tỉ lệ: thanh "100 mét" trong ảnh dài 125 px => 1 px = 0,8 m (dùng để tính trọng số mặc định của cạnh)
const MET_MOI_PX = 100 / 125;

const DIA_DIEM = [
    { id: "ghim",     ten: "Điểm ghim đỏ",                     x: 727,  y: 422 },
    { id: "homyland", ten: "HomylandHoaThang",                  x: 394,  y: 28 },
    { id: "gaite",    ten: "Quán hải sản GÁI TÊ",               x: 710,  y: 155 },
    { id: "phuonglinh", ten: "Cafe võng cơm Phương Linh",       x: 822,  y: 226 },
    { id: "hailong",  ten: "Hải Long Quán",                     x: 542,  y: 326 },
    { id: "gioidau",  ten: "Cái Tiệm Gội Đầu",                  x: 1345, y: 252 },
    { id: "ongxi",    ten: "Resort Ông Xị",                     x: 1828, y: 173 },
    { id: "bautrang", ten: "Trang trại cây cảnh Bàu Trắng",     x: 1772, y: 224 },
    { id: "lauanhvu", ten: "Quán Lẩu Bò Anh Vũ",                x: 1278, y: 414 },
    { id: "chuabinhson", ten: "Chùa Bình Sơn",                  x: 1391, y: 471 },
    { id: "tahu",     ten: "Tahu coffee",                       x: 1065, y: 538 },
    { id: "chohoathang", ten: "Chợ Hòa Thắng",                  x: 691,  y: 659 },
    { id: "myanh",    ten: "My Anh Garden",                     x: 1178, y: 809 },
    { id: "loanspa",  ten: "Loan Spa",                          x: 370,  y: 935 },
    { id: "nhacuagao", ten: "Homestay NHÀ CỦA GẠO",             x: 594,  y: 958 },
    { id: "lamer",    ten: "La'Mer Hill Hoà Thắng",             x: 88,   y: 676 },
    { id: "lacvien",  ten: "Homestay Lạc Viên",                 x: 278,  y: 830 }
];
