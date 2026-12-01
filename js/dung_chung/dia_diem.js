// =====================================================
// DỮ LIỆU BẢN ĐỒ: ảnh nền + danh sách địa điểm (mỗi địa điểm = 1 điểm có thể chọn làm đỉnh)
// =====================================================
// Toạ độ x, y tính bằng PIXEL TRONG ẢNH GỐC (assets/ban-do.png, 3621 × 2006), gốc (0,0) ở góc trên trái.
// Muốn thêm / sửa địa điểm: chỉ cần thêm / sửa một dòng trong DIA_DIEM bên dưới (id phải khác nhau).
const BAN_DO_ANH = { src: "assets/ban-do.png", rong: 3621, cao: 2006 };

// Bản đồ được GHÉP từ nhiều mảnh ảnh (ảnh gốc cũ nằm ở nửa trên bên phải, các mảnh mới nối xuống phía nam / tây nam); toạ độ cũ đã được dời +1701 px theo trục x.

// Tỉ lệ: thanh "100 mét" của ảnh gốc dài 125 px => 1 px = 0,8 m (thanh này đã được xóa khỏi ảnh; hằng số dùng để tính trọng số mặc định của cạnh)
const MET_MOI_PX = 100 / 125;

const DIA_DIEM = [
    { id: "ghim",     ten: "Điểm ghim đỏ",                     x: 2428,  y: 422 },
    { id: "homyland", ten: "HomylandHoaThang",                  x: 2095,  y: 28 },
    { id: "gaite",    ten: "Quán hải sản GÁI TÊ",               x: 2411,  y: 155 },
    { id: "phuonglinh", ten: "Cafe võng cơm Phương Linh",       x: 2523,  y: 226 },
    { id: "hailong",  ten: "Hải Long Quán",                     x: 2243,  y: 326 },
    { id: "gioidau",  ten: "Cái Tiệm Gội Đầu",                  x: 3046, y: 252 },
    { id: "ongxi",    ten: "Resort Ông Xị",                     x: 3529, y: 173 },
    { id: "bautrang", ten: "Trang trại cây cảnh Bàu Trắng",     x: 3473, y: 224 },
    { id: "lauanhvu", ten: "Quán Lẩu Bò Anh Vũ",                x: 2979, y: 414 },
    { id: "chuabinhson", ten: "Chùa Bình Sơn",                  x: 3092, y: 471 },
    { id: "tahu",     ten: "Tahu coffee",                       x: 2766, y: 538 },
    { id: "chohoathang", ten: "Chợ Hòa Thắng",                  x: 2392,  y: 659 },
    { id: "myanh",    ten: "My Anh Garden",                     x: 2879, y: 809 },
    { id: "loanspa",  ten: "Loan Spa",                          x: 2071,  y: 935 },
    { id: "nhacuagao", ten: "Homestay NHÀ CỦA GẠO",             x: 2295,  y: 958 },
    { id: "lamer",    ten: "La'Mer Hill Hoà Thắng",             x: 1789,   y: 676 },
    { id: "lacvien",  ten: "Homestay Lạc Viên",                 x: 1979,  y: 830 },
    { id: "tuandinh", ten: "Homestay Tuấn Đình", x: 364, y: 1762 },
    { id: "honda", ten: "HonDa NHÍ", x: 603, y: 1498 },
    { id: "makeup", ten: "Tiệm Makeup tận nơi YNhu", x: 1017, y: 1518 },
    { id: "solar", ten: "Solar Hiệp", x: 894, y: 1570 },
    { id: "bienngoc", ten: "Cà phê Biển Ngọc", x: 1012, y: 1663 },
    { id: "honrua", ten: "Hòn Rùa homestay", x: 1118, y: 1609 },
    { id: "cotle", ten: "Quán Ăn Hải sản Cọt Lệ", x: 1311, y: 1555 },
    { id: "baitam", ten: "Bãi tắm Hòa Thắng", x: 1669, y: 1611 },
    { id: "gaite2", ten: "Quán hải sản GÁI TỆ", x: 1770, y: 1541 },
    { id: "nungcanh", ten: "Quán ăn Nùng Cảnh", x: 1915, y: 1562 },
    { id: "stopgo", ten: "Stop And Go Làng Chài Resort", x: 1976, y: 1427 }
];
