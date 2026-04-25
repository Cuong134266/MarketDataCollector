# 📊 Market Data Tracker - Hệ Thống Theo Dõi Thị Trường Việt Nam

Hệ thống thu thập dữ liệu thị trường tài chính **tự động hoàn toàn** bằng Google Apps Script, sử dụng Google Sheets làm database. Phục vụ xây dựng app theo dõi thị trường.

## 🎯 Tính năng

| Module | Dữ liệu | Nguồn | Tần suất |
|--------|----------|-------|----------|
| 🥇 **Giá vàng thế giới** | XAU, XAG (USD) | DOJI World / Metals.Dev / GoldPriceZ | Mỗi 1 giờ |
| 🏆 **Giá vàng Việt Nam** | SJC, DOJI, PNJ (VND/chỉ) | DOJI JSON API + SJC HTML scraping | Mỗi 30 phút |
| 📈 **Cổ phiếu & Index** | 24 mã CP + VN-Index + HNX | TCBS Public API (OHLCV) | Hàng ngày 15:30 |
| 🏦 **Lãi suất ngân hàng** | Tiền gửi tiết kiệm, 10 ngân hàng | HTML scraping website ngân hàng | Hàng ngày 08:00 |

## 🏗️ Kiến trúc

```
📁 Google Drive (File Excel quỹ đầu tư)
      ↓ Apps Script xử lý
📊 Google Sheets (Database trung tâm)
  ├── GoldWorld       → Giá vàng/bạc thế giới
  ├── GoldVN          → Giá vàng SJC, DOJI, PNJ
  ├── Stocks          → Giá cổ phiếu + VN-Index
  ├── InterestRates   → Lãi suất 10 ngân hàng
  └── [Quỹ tabs]      → BMFF, DCAF, DCDE... (danh mục quỹ)
      ↓ Google Sheets API v4
🌐 Website Dashboard (HTML/JS/Tailwind + Chart.js)
      ↓ (tương lai)
📱 Flutter App
```

## 📋 Danh sách cổ phiếu theo dõi

```
VNM, HPG, MBB, FPT, VCB, BID, CTG, VHM,
VIC, MSN, MWG, PNJ, TCB, ACB, STB, SSI,
VCI, VND, HCM, KDH, NVL, PDR, DGW, PVS
```

> Có thể thêm/bớt mã bằng cách sửa biến `MA_CO_PHIEU` trong code.

## 🏦 Ngân hàng theo dõi lãi suất

Vietcombank, BIDV, VietinBank, Techcombank, MB Bank, ACB, VPBank, Sacombank, TPBank, HDBank

## 🚀 Hướng dẫn cài đặt

### Bước 1: Chuẩn bị Google Sheet
- Tạo hoặc sử dụng Google Sheet hiện có
- Copy link Google Sheet

### Bước 2: Tạo Apps Script
1. Mở [Google Apps Script](https://script.google.com/) → **Dự án mới**
2. Tạo file mới → đặt tên `MarketDataCollector`
3. Copy toàn bộ nội dung file `MarketDataCollector.gs` vào editor
4. Sửa biến cấu hình ở đầu file:

```javascript
var SHEET_URL = "https://docs.google.com/spreadsheets/d/YOUR_SHEET_ID/edit";
```

5. **Lưu** (Ctrl+S)

### Bước 3: Chạy thử
1. Chọn hàm `capNhatTatCa` từ dropdown
2. Click ▶️ **Chạy**
3. Cấp quyền khi được hỏi (Google Sheets, UrlFetch)
4. Kiểm tra Google Sheet → 4 tab mới: `GoldWorld`, `GoldVN`, `Stocks`, `InterestRates`

### Bước 4: Bật tự động
1. Chọn hàm `setupTriggers` → ▶️ **Chạy**
2. Hệ thống tự tạo 4 triggers:
   - Vàng thế giới: mỗi 1 giờ
   - Vàng VN: mỗi 30 phút
   - Cổ phiếu: hàng ngày 15:30 (sau giờ đóng cửa sàn)
   - Lãi suất: hàng ngày 08:00

## 📖 Các hàm chính

| Hàm | Mô tả |
|-----|-------|
| `capNhatTatCa()` | Chạy tất cả 4 module |
| `capNhatGiaVangTheGioi()` | Cập nhật giá vàng/bạc thế giới |
| `capNhatGiaVangVN()` | Cập nhật giá vàng SJC, DOJI |
| `capNhatCoPhieu()` | Cập nhật 24 mã CP + VN-Index + HNX |
| `capNhatLaiSuat()` | Cập nhật lãi suất 10 ngân hàng |
| `setupTriggers()` | Thiết lập chạy tự động |
| `xoaTatCaTrigger()` | Tắt tất cả tự động |
| `xoaDuLieuCu(30)` | Xóa dữ liệu cũ hơn 30 ngày |

## 📡 API & Nguồn dữ liệu

### Giá vàng thế giới
- **DOJI World**: `https://giavang.doji.vn/giavang/vangquocte/json` (ưu tiên)
- **Metals.Dev**: `https://api.metals.dev/v1/latest` (cần API key, free 100 req/tháng)
- **GoldPriceZ**: `https://goldpricez.com/api/rates/...` (backup)

### Giá vàng Việt Nam
- **DOJI JSON**: `https://giavang.doji.vn/?q=doji/get/json/gia_vang_quoc_te`
- **SJC**: HTML scraping từ `https://sjc.com.vn/`

### Cổ phiếu
- **TCBS API**: `https://apipubaws.tcbs.com.vn/stock-insight/v1/stock/bars-long-term`
- **TCBS Overview**: `https://apipubaws.tcbs.com.vn/tcanalysis/v1/ticker/{TICKER}/overview`

### Lãi suất ngân hàng
- HTML scraping trực tiếp từ website chính thức của từng ngân hàng

## ⚠️ Lưu ý

- **TCBS API** là API công khai không chính thức, có thể thay đổi endpoint bất cứ lúc nào
- **Scraping lãi suất** phụ thuộc cấu trúc HTML website ngân hàng, có thể cần cập nhật khi bank đổi giao diện
- Google Apps Script có giới hạn: **6 phút/lần chạy**, **20.000 URL fetch/ngày**
- Dữ liệu chỉ dùng cho mục đích **cá nhân, nghiên cứu**, không dùng cho giao dịch tự động

## 📁 Cấu trúc dự án

```
MarketTracker/
├── README.md                  # Tài liệu mô tả dự án
├── MarketDataCollector.gs     # Code chính: 4 module thu thập dữ liệu
└── (tương lai)
    ├── website/               # Dashboard web (HTML/JS)
    └── flutter_app/           # Mobile app Flutter
```

## 🗺️ Roadmap

- [x] **Phase 1**: Data Collection Scripts (Apps Script)
- [ ] **Phase 2**: Google Sheets Structure & Schema
- [ ] **Phase 3**: Website Dashboard (clone + mở rộng)
- [ ] **Phase 4**: Flutter Mobile App

## 📄 License

Dự án cá nhân - Sử dụng cho mục đích nghiên cứu và theo dõi thị trường.
