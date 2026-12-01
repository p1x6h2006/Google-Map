// Đồ thị mẫu: mạng đường khu Hòa Thắng (25 đỉnh, liên thông). Cùng nội dung với data/do-thi-mau.json.
// Nút “Nạp đồ thị mẫu” (khung Phiên đồ thị) đọc biến này nên chạy được cả khi mở index.html trực tiếp (không cần máy chủ).
const DO_THI_MAU = {
  "dinhDang": "do-thi-giao-thong",
  "phienBan": 1,
  "ten": "Mạng đường Hòa Thắng",
  "loai": "1",
  "donVi": "mét (khoảng cách đường chim bay giữa hai địa điểm)",
  "soDinh": 25,
  "soCanh": 30,
  "dinh": [
    {
      "chiSo": 0,
      "id": "homyland",
      "ten": "HomylandHoaThang",
      "mx": 2095,
      "my": 28
    },
    {
      "chiSo": 1,
      "id": "gaite",
      "ten": "Quán hải sản GÁI TÊ",
      "mx": 2411,
      "my": 155
    },
    {
      "chiSo": 2,
      "id": "phuonglinh",
      "ten": "Cafe võng cơm Phương Linh",
      "mx": 2523,
      "my": 226
    },
    {
      "chiSo": 3,
      "id": "hailong",
      "ten": "Hải Long Quán",
      "mx": 2243,
      "my": 326
    },
    {
      "chiSo": 4,
      "id": "gioidau",
      "ten": "Cái Tiệm Gội Đầu",
      "mx": 3046,
      "my": 252
    },
    {
      "chiSo": 5,
      "id": "lauanhvu",
      "ten": "Quán Lẩu Bò Anh Vũ",
      "mx": 2979,
      "my": 414
    },
    {
      "chiSo": 6,
      "id": "chuabinhson",
      "ten": "Chùa Bình Sơn",
      "mx": 3092,
      "my": 471
    },
    {
      "chiSo": 7,
      "id": "tahu",
      "ten": "Tahu coffee",
      "mx": 2766,
      "my": 538
    },
    {
      "chiSo": 8,
      "id": "myanh",
      "ten": "My Anh Garden",
      "mx": 2879,
      "my": 809
    },
    {
      "chiSo": 9,
      "id": "chohoathang",
      "ten": "Chợ Hòa Thắng",
      "mx": 2392,
      "my": 659
    },
    {
      "chiSo": 10,
      "id": "nhacuagao",
      "ten": "Homestay NHÀ CỦA GẠO",
      "mx": 2295,
      "my": 958
    },
    {
      "chiSo": 11,
      "id": "loanspa",
      "ten": "Loan Spa",
      "mx": 2071,
      "my": 935
    },
    {
      "chiSo": 12,
      "id": "lacvien",
      "ten": "Homestay Lạc Viên",
      "mx": 1979,
      "my": 830
    },
    {
      "chiSo": 13,
      "id": "lamer",
      "ten": "La'Mer Hill Hoà Thắng",
      "mx": 1789,
      "my": 676
    },
    {
      "chiSo": 14,
      "id": "stopgo",
      "ten": "Stop And Go Làng Chài Resort",
      "mx": 1976,
      "my": 1427
    },
    {
      "chiSo": 15,
      "id": "gaite2",
      "ten": "Quán hải sản GÁI TỆ",
      "mx": 1770,
      "my": 1541
    },
    {
      "chiSo": 16,
      "id": "nungcanh",
      "ten": "Quán ăn Nùng Cảnh",
      "mx": 1915,
      "my": 1562
    },
    {
      "chiSo": 17,
      "id": "baitam",
      "ten": "Bãi tắm Hòa Thắng",
      "mx": 1669,
      "my": 1611
    },
    {
      "chiSo": 18,
      "id": "cotle",
      "ten": "Quán Ăn Hải sản Cọt Lệ",
      "mx": 1311,
      "my": 1555
    },
    {
      "chiSo": 19,
      "id": "honrua",
      "ten": "Hòn Rùa homestay",
      "mx": 1118,
      "my": 1609
    },
    {
      "chiSo": 20,
      "id": "makeup",
      "ten": "Tiệm Makeup tận nơi YNhu",
      "mx": 1017,
      "my": 1518
    },
    {
      "chiSo": 21,
      "id": "solar",
      "ten": "Solar Hiệp",
      "mx": 894,
      "my": 1570
    },
    {
      "chiSo": 22,
      "id": "bienngoc",
      "ten": "Cà phê Biển Ngọc",
      "mx": 1012,
      "my": 1663
    },
    {
      "chiSo": 23,
      "id": "honda",
      "ten": "HonDa NHÍ",
      "mx": 603,
      "my": 1498
    },
    {
      "chiSo": 24,
      "id": "tuandinh",
      "ten": "Homestay Tuấn Đình",
      "mx": 364,
      "my": 1762
    }
  ],
  "canh": [
    {
      "x": 0,
      "y": 1,
      "w": 272
    },
    {
      "x": 1,
      "y": 2,
      "w": 106
    },
    {
      "x": 1,
      "y": 3,
      "w": 192
    },
    {
      "x": 2,
      "y": 4,
      "w": 419
    },
    {
      "x": 4,
      "y": 5,
      "w": 140
    },
    {
      "x": 5,
      "y": 6,
      "w": 101
    },
    {
      "x": 5,
      "y": 7,
      "w": 197
    },
    {
      "x": 7,
      "y": 8,
      "w": 235
    },
    {
      "x": 3,
      "y": 9,
      "w": 292
    },
    {
      "x": 9,
      "y": 7,
      "w": 314
    },
    {
      "x": 9,
      "y": 10,
      "w": 251
    },
    {
      "x": 10,
      "y": 11,
      "w": 180
    },
    {
      "x": 11,
      "y": 12,
      "w": 112
    },
    {
      "x": 12,
      "y": 13,
      "w": 196
    },
    {
      "x": 12,
      "y": 9,
      "w": 358
    },
    {
      "x": 10,
      "y": 8,
      "w": 482
    },
    {
      "x": 10,
      "y": 14,
      "w": 454
    },
    {
      "x": 14,
      "y": 15,
      "w": 188
    },
    {
      "x": 14,
      "y": 16,
      "w": 119
    },
    {
      "x": 15,
      "y": 16,
      "w": 117
    },
    {
      "x": 15,
      "y": 17,
      "w": 98
    },
    {
      "x": 16,
      "y": 17,
      "w": 201
    },
    {
      "x": 17,
      "y": 19,
      "w": 441
    },
    {
      "x": 18,
      "y": 19,
      "w": 160
    },
    {
      "x": 18,
      "y": 20,
      "w": 237
    },
    {
      "x": 20,
      "y": 21,
      "w": 107
    },
    {
      "x": 21,
      "y": 22,
      "w": 120
    },
    {
      "x": 22,
      "y": 19,
      "w": 95
    },
    {
      "x": 21,
      "y": 23,
      "w": 240
    },
    {
      "x": 23,
      "y": 24,
      "w": 285
    }
  ]
};
