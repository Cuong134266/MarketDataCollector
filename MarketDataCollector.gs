// ================================================================
//  MARKET DATA COLLECTOR - HỆ THỐNG THU THẬP DỮ LIỆU THỊ TRƯỜNG
//  Tự động lấy: Giá vàng thế giới, Giá vàng VN, Cổ phiếu, Lãi suất
// ================================================================

// =================== CẤU HÌNH ===================
// Dán link Google Sheet của bạn vào đây:
var SHEET_URL = "";
// Nếu để trống, script sẽ dùng sheet đang mở (bound script)

// =================== HÀM CHÍNH ===================

/**
 * Chạy TẤT CẢ các module thu thập dữ liệu
 */
function capNhatTatCa() {
  Logger.log("🚀 BẮT ĐẦU CẬP NHẬT TẤT CẢ DỮ LIỆU...");
  
  try { capNhatGiaVangTheGioi(); } catch(e) { Logger.log("❌ Lỗi vàng thế giới: " + e.message); }
  try { capNhatGiaVangVN(); } catch(e) { Logger.log("❌ Lỗi vàng VN: " + e.message); }
  try { capNhatCoPhieu(); } catch(e) { Logger.log("❌ Lỗi cổ phiếu: " + e.message); }
  try { capNhatLaiSuat(); } catch(e) { Logger.log("❌ Lỗi lãi suất: " + e.message); }
  
  Logger.log("🎉 HOÀN TẤT CẬP NHẬT!");
}

/**
 * Mở Google Sheet (bound hoặc qua URL)
 */
function getSheet() {
  if (SHEET_URL !== "") {
    return SpreadsheetApp.openByUrl(SHEET_URL);
  }
  return SpreadsheetApp.getActiveSpreadsheet();
}

/**
 * Tạo hoặc lấy sheet tab, với headers
 */
function getOrCreateSheet(ss, name, headers) {
  var sheet = ss.getSheetByName(name);
  if (!sheet) {
    sheet = ss.insertSheet(name);
    sheet.getRange(1, 1, 1, headers.length).setValues([headers]).setFontWeight("bold").setBackground("#d9ead3");
    sheet.setFrozenRows(1);
  }
  return sheet;
}


// ================================================================
//  MODULE 1: GIÁ VÀNG / BẠC THẾ GIỚI
// ================================================================

function capNhatGiaVangTheGioi() {
  Logger.log("📡 [1/4] Đang lấy giá vàng/bạc thế giới...");
  
  var ss = getSheet();
  var headers = ["Thời gian", "Vàng (XAU) Mua", "Vàng (XAU) Bán", "Bạc (XAG) Mua", "Bạc (XAG) Bán", "Nguồn"];
  var sheet = getOrCreateSheet(ss, "GoldWorld", headers);
  
  var now = new Date();
  var timestamp = Utilities.formatDate(now, "Asia/Ho_Chi_Minh", "yyyy-MM-dd HH:mm:ss");
  
  // Phương pháp 1: DOJI World Gold API 
  try {
    var url = "https://giavang.doji.vn/giavang/vangquocte/json";
    var response = UrlFetchApp.fetch(url, {muteHttpExceptions: true});
    
    if (response.getResponseCode() == 200) {
      var text = response.getContentText();
      var data = JSON.parse(text);
      
      // DOJI trả về giá vàng quốc tế dạng Bid/Ask
      var xauBid = parseFloat(data.bid || data.Buy || 0);
      var xauAsk = parseFloat(data.ask || data.Sell || 0);
      
      var newRow = [timestamp, xauBid, xauAsk, "", "", "DOJI World"];
      sheet.appendRow(newRow);
      Logger.log("   ✅ Giá vàng thế giới: Bid=" + xauBid + " Ask=" + xauAsk);
      return;
    }
  } catch(e) {
    Logger.log("   ⚠️ DOJI World lỗi: " + e.message);
  }
  
  // Phương pháp 2: Metals.Dev API (free 100 req/tháng)
  // Đăng ký tại https://metals.dev để lấy API key
  var METALS_API_KEY = ""; // Dán API key vào đây
  if (METALS_API_KEY !== "") {
    try {
      var url = "https://api.metals.dev/v1/latest?api_key=" + METALS_API_KEY + "&currency=USD&unit=toz";
      var response = UrlFetchApp.fetch(url, {muteHttpExceptions: true});
      
      if (response.getResponseCode() == 200) {
        var data = JSON.parse(response.getContentText());
        var xau = data.metals.gold || 0;
        var xag = data.metals.silver || 0;
        
        var newRow = [timestamp, xau, xau, xag, xag, "Metals.Dev"];
        sheet.appendRow(newRow);
        Logger.log("   ✅ Metals.Dev: Gold=" + xau + " Silver=" + xag);
        return;
      }
    } catch(e) {
      Logger.log("   ⚠️ Metals.Dev lỗi: " + e.message);
    }
  }
  
  // Phương pháp 3: GoldPriceZ (free, no key needed)
  try {
    var url = "https://goldpricez.com/api/rates/currency/usd/measure/ounce";
    var response = UrlFetchApp.fetch(url, {muteHttpExceptions: true, headers: {"User-Agent": "Mozilla/5.0"}});
    
    if (response.getResponseCode() == 200) {
      var data = JSON.parse(response.getContentText());
      var xau = data.gold || data.price_gram_24k * 31.1035 || 0;
      var xag = data.silver || 0;
      
      var newRow = [timestamp, xau, xau, xag, xag, "GoldPriceZ"];
      sheet.appendRow(newRow);
      Logger.log("   ✅ GoldPriceZ: Gold=" + xau + " Silver=" + xag);
      return;
    }
  } catch(e) {
    Logger.log("   ⚠️ GoldPriceZ lỗi: " + e.message);
  }
  
  Logger.log("   ❌ Không thể lấy giá vàng thế giới từ bất kỳ nguồn nào.");
}


// ================================================================
//  MODULE 2: GIÁ VÀNG VIỆT NAM (SJC, DOJI, PNJ)
// ================================================================

function capNhatGiaVangVN() {
  Logger.log("📡 [2/4] Đang lấy giá vàng Việt Nam...");
  
  var ss = getSheet();
  var headers = ["Thời gian", "Thương hiệu", "Loại vàng", "Giá Mua (nghìn/chỉ)", "Giá Bán (nghìn/chỉ)", "Nguồn"];
  var sheet = getOrCreateSheet(ss, "GoldVN", headers);
  
  var now = new Date();
  var timestamp = Utilities.formatDate(now, "Asia/Ho_Chi_Minh", "yyyy-MM-dd HH:mm:ss");
  
  // === DOJI ===
  try {
    var url = "https://giavang.doji.vn/?q=doji/get/json/gia_vang_quoc_te";
    var response = UrlFetchApp.fetch(url, {muteHttpExceptions: true, headers: {"User-Agent": "Mozilla/5.0"}});
    
    if (response.getResponseCode() == 200) {
      var data = JSON.parse(response.getContentText());
      var html = data.main_price || "";
      
      // Parse HTML table từ DOJI
      var rows = parseDOJIGoldTable(html);
      for (var i = 0; i < rows.length; i++) {
        sheet.appendRow([timestamp, "DOJI", rows[i].type, rows[i].buy, rows[i].sell, "giavang.doji.vn"]);
      }
      Logger.log("   ✅ DOJI: " + rows.length + " loại vàng");
    }
  } catch(e) {
    Logger.log("   ⚠️ DOJI lỗi: " + e.message);
  }
  
  // === SJC (scrape HTML) ===
  try {
    var url = "https://sjc.com.vn/";
    var response = UrlFetchApp.fetch(url, {muteHttpExceptions: true, headers: {"User-Agent": "Mozilla/5.0"}, followRedirects: true});
    
    if (response.getResponseCode() == 200) {
      var html = response.getContentText();
      var rows = parseSJCGoldTable(html);
      for (var i = 0; i < rows.length; i++) {
        sheet.appendRow([timestamp, "SJC", rows[i].type, rows[i].buy, rows[i].sell, "sjc.com.vn"]);
      }
      Logger.log("   ✅ SJC: " + rows.length + " loại vàng");
    }
  } catch(e) {
    Logger.log("   ⚠️ SJC lỗi: " + e.message);
  }
  
  Logger.log("   ✅ Hoàn tất cập nhật giá vàng VN");
}

/**
 * Parse bảng giá vàng DOJI từ HTML trả về (main_price field)
 */
function parseDOJIGoldTable(html) {
  var results = [];
  if (!html) return results;
  
  // Regex để tìm các hàng trong bảng
  var trRegex = /<tr[^>]*>([\s\S]*?)<\/tr>/gi;
  var tdRegex = /<td[^>]*>([\s\S]*?)<\/td>/gi;
  var tagRegex = /<[^>]+>/g;
  
  var trMatch;
  while ((trMatch = trRegex.exec(html)) !== null) {
    var trContent = trMatch[1];
    var cells = [];
    var tdMatch;
    
    var tdRegexInner = /<td[^>]*>([\s\S]*?)<\/td>/gi;
    while ((tdMatch = tdRegexInner.exec(trContent)) !== null) {
      var cellText = tdMatch[1].replace(tagRegex, "").trim();
      cells.push(cellText);
    }
    
    // cells thường là: [Loại vàng, Giá Mua, Giá Bán]
    if (cells.length >= 3) {
      var type = cells[0].trim();
      var buy = parseGoldPrice(cells[1]);
      var sell = parseGoldPrice(cells[2]);
      
      if (type && buy > 0) {
        results.push({type: type, buy: buy, sell: sell});
      }
    }
  }
  
  return results;
}

/**
 * Parse bảng giá vàng SJC từ HTML
 */
function parseSJCGoldTable(html) {
  var results = [];
  if (!html) return results;
  
  // SJC thường có bảng với class hoặc id cụ thể
  // Tìm các hàng trong bảng giá
  var tableRegex = /<table[^>]*class="[^"]*sjc-table[^"]*"[^>]*>([\s\S]*?)<\/table>/gi;
  var tableMatch = tableRegex.exec(html);
  
  // Fallback: tìm bất kỳ bảng nào có giá vàng
  if (!tableMatch) {
    tableRegex = /<table[^>]*>([\s\S]*?)<\/table>/gi;
    while ((tableMatch = tableRegex.exec(html)) !== null) {
      if (tableMatch[1].indexOf("SJC") !== -1 || tableMatch[1].indexOf("Mua") !== -1) {
        break;
      }
    }
  }
  
  if (tableMatch) {
    var trRegex = /<tr[^>]*>([\s\S]*?)<\/tr>/gi;
    var trMatch;
    var tagRegex = /<[^>]+>/g;
    
    while ((trMatch = trRegex.exec(tableMatch[1])) !== null) {
      var cells = [];
      var tdRegex = /<td[^>]*>([\s\S]*?)<\/td>/gi;
      var tdMatch;
      
      while ((tdMatch = tdRegex.exec(trMatch[1])) !== null) {
        cells.push(tdMatch[1].replace(tagRegex, "").trim());
      }
      
      if (cells.length >= 3) {
        var type = cells[0].trim();
        var buy = parseGoldPrice(cells[1]);
        var sell = parseGoldPrice(cells[2]);
        
        if (type && buy > 0) {
          results.push({type: type, buy: buy, sell: sell});
        }
      }
    }
  }
  
  return results;
}

/**
 * Parse giá vàng từ text ("16,670" → 16670)
 */
function parseGoldPrice(text) {
  if (!text) return 0;
  var cleaned = text.replace(/[^0-9.,]/g, "").replace(/,/g, "");
  return parseFloat(cleaned) || 0;
}


// ================================================================
//  MODULE 3: GIÁ CỔ PHIẾU & CHỈ SỐ THỊ TRƯỜNG (TCBS API)
// ================================================================

// Danh sách mã cổ phiếu theo dõi (thêm/bớt tùy ý)
var MA_CO_PHIEU = [
  "VNM", "HPG", "MBB", "FPT", "VCB", "BID", "CTG", "VHM", 
  "VIC", "MSN", "MWG", "PNJ", "TCB", "ACB", "STB", "SSI",
  "VCI", "VND", "HCM", "KDH", "NVL", "PDR", "DGW", "PVS"
];

function capNhatCoPhieu() {
  Logger.log("📡 [3/4] Đang lấy giá cổ phiếu...");
  
  var ss = getSheet();
  var headers = [
    "Thời gian", "Mã CP", "Giá mở cửa", "Giá cao nhất", "Giá thấp nhất", 
    "Giá đóng cửa", "Khối lượng", "Thay đổi (%)", "Vốn hóa (tỷ VND)"
  ];
  var sheet = getOrCreateSheet(ss, "Stocks", headers);
  
  var now = new Date();
  var timestamp = Utilities.formatDate(now, "Asia/Ho_Chi_Minh", "yyyy-MM-dd HH:mm:ss");
  
  // === LẤY CHỈ SỐ VN-INDEX ===
  try {
    var indexData = fetchTCBSData("VNINDEX", "index");
    if (indexData) {
      sheet.appendRow([
        timestamp, "VNINDEX", indexData.open, indexData.high, 
        indexData.low, indexData.close, indexData.volume, 
        indexData.change, ""
      ]);
      Logger.log("   ✅ VN-Index: " + indexData.close);
    }
  } catch(e) {
    Logger.log("   ⚠️ VN-Index lỗi: " + e.message);
  }
  
  // === LẤY HNX-INDEX ===
  try {
    var hnxData = fetchTCBSData("HNX", "index");
    if (hnxData) {
      sheet.appendRow([
        timestamp, "HNX-INDEX", hnxData.open, hnxData.high,
        hnxData.low, hnxData.close, hnxData.volume,
        hnxData.change, ""
      ]);
      Logger.log("   ✅ HNX-Index: " + hnxData.close);
    }
  } catch(e) {
    Logger.log("   ⚠️ HNX-Index lỗi: " + e.message);
  }
  
  // === LẤY GIÁ TỪNG CỔ PHIẾU ===
  var count = 0;
  for (var i = 0; i < MA_CO_PHIEU.length; i++) {
    try {
      var ticker = MA_CO_PHIEU[i];
      var stockData = fetchTCBSData(ticker, "stock");
      
      if (stockData) {
        // Lấy thêm thông tin overview (vốn hóa)
        var marketCap = fetchTCBSMarketCap(ticker);
        
        sheet.appendRow([
          timestamp, ticker, stockData.open, stockData.high,
          stockData.low, stockData.close, stockData.volume,
          stockData.change, marketCap
        ]);
        count++;
      }
      
      // Delay để tránh bị chặn (200ms giữa mỗi request)
      Utilities.sleep(200);
      
    } catch(e) {
      Logger.log("   ⚠️ " + MA_CO_PHIEU[i] + " lỗi: " + e.message);
    }
  }
  
  Logger.log("   ✅ Hoàn tất: " + count + "/" + MA_CO_PHIEU.length + " mã CP");
}

/**
 * Lấy dữ liệu giá từ TCBS API (OHLCV)
 */
function fetchTCBSData(ticker, type) {
  var now = Math.floor(Date.now() / 1000);
  var from = now - 86400 * 3; // 3 ngày trước (để đảm bảo có data)
  
  var url = "https://apipubaws.tcbs.com.vn/stock-insight/v1/stock/bars-long-term" +
    "?ticker=" + ticker +
    "&type=" + type +
    "&resolution=D" +
    "&from=" + from +
    "&to=" + now;
  
  var options = {
    muteHttpExceptions: true,
    headers: {
      "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64)",
      "Accept": "application/json",
      "Origin": "https://tcinvest.tcbs.com.vn",
      "Referer": "https://tcinvest.tcbs.com.vn/"
    }
  };
  
  var response = UrlFetchApp.fetch(url, options);
  
  if (response.getResponseCode() == 200) {
    var data = JSON.parse(response.getContentText());
    
    // TCBS trả về mảng data
    var bars = data.data || data;
    if (Array.isArray(bars) && bars.length > 0) {
      var latest = bars[bars.length - 1]; // Lấy phiên gần nhất
      
      var open = latest.open || latest.o || 0;
      var high = latest.high || latest.h || 0;
      var low = latest.low || latest.l || 0;
      var close = latest.close || latest.c || 0;
      var volume = latest.volume || latest.v || 0;
      
      // Tính % thay đổi
      var change = open > 0 ? ((close - open) / open * 100).toFixed(2) : 0;
      
      return {
        open: open,
        high: high,
        low: low,
        close: close,
        volume: volume,
        change: change
      };
    }
  }
  
  return null;
}

/**
 * Lấy vốn hóa thị trường từ TCBS Overview API
 */
function fetchTCBSMarketCap(ticker) {
  try {
    var url = "https://apipubaws.tcbs.com.vn/tcanalysis/v1/ticker/" + ticker + "/overview";
    var options = {
      muteHttpExceptions: true,
      headers: {
        "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64)",
        "Accept": "application/json"
      }
    };
    
    var response = UrlFetchApp.fetch(url, options);
    if (response.getResponseCode() == 200) {
      var data = JSON.parse(response.getContentText());
      // marketCap thường tính bằng tỷ VND
      return data.marketCap || data.mktCap || "";
    }
  } catch(e) {
    // Silently fail
  }
  return "";
}


// ================================================================
//  MODULE 4: LÃI SUẤT NGÂN HÀNG VIỆT NAM
// ================================================================

var DANH_SACH_NGAN_HANG = [
  {name: "Vietcombank", url: "https://www.vietcombank.com.vn/vi-VN/KHCN/Cong-cu-Tien-ich/KHCN---Lai-suat"},
  {name: "BIDV",        url: "https://www.bidv.com.vn/vn/lai-suat"},
  {name: "VietinBank",  url: "https://www.vietinbank.vn/lai-suat"},
  {name: "Techcombank", url: "https://techcombank.com/lai-suat"},
  {name: "MB Bank",     url: "https://www.mbbank.com.vn/lai-suat"},
  {name: "ACB",         url: "https://www.acb.com.vn/lai-suat"},
  {name: "VPBank",      url: "https://www.vpbank.com.vn/lai-suat"},
  {name: "Sacombank",   url: "https://www.sacombank.com.vn/lai-suat"},
  {name: "TPBank",      url: "https://tpb.vn/lai-suat"},
  {name: "HDBank",      url: "https://www.hdbank.com.vn/lai-suat"}
];

function capNhatLaiSuat() {
  Logger.log("📡 [4/4] Đang lấy lãi suất ngân hàng...");
  
  var ss = getSheet();
  var headers = [
    "Thời gian", "Ngân hàng", "Kỳ hạn", "Lãi suất tiền gửi (%/năm)", 
    "Loại", "Nguồn URL"
  ];
  var sheet = getOrCreateSheet(ss, "InterestRates", headers);
  
  var now = new Date();
  var timestamp = Utilities.formatDate(now, "Asia/Ho_Chi_Minh", "yyyy-MM-dd HH:mm:ss");
  
  // === VIETCOMBANK (Scrape HTML) ===
  try {
    var rates = scrapeVietcombankRates();
    for (var i = 0; i < rates.length; i++) {
      sheet.appendRow([
        timestamp, "Vietcombank", rates[i].term, rates[i].rate, 
        rates[i].type || "Tiền gửi tiết kiệm", DANH_SACH_NGAN_HANG[0].url
      ]);
    }
    Logger.log("   ✅ Vietcombank: " + rates.length + " mức lãi suất");
  } catch(e) {
    Logger.log("   ⚠️ Vietcombank lỗi: " + e.message);
  }
  
  // === BIDV ===
  try {
    var rates = scrapeBIDVRates();
    for (var i = 0; i < rates.length; i++) {
      sheet.appendRow([
        timestamp, "BIDV", rates[i].term, rates[i].rate,
        rates[i].type || "Tiền gửi tiết kiệm", DANH_SACH_NGAN_HANG[1].url
      ]);
    }
    Logger.log("   ✅ BIDV: " + rates.length + " mức lãi suất");
  } catch(e) {
    Logger.log("   ⚠️ BIDV lỗi: " + e.message);
  }
  
  // === GENERIC SCRAPER cho các bank khác ===
  for (var b = 2; b < DANH_SACH_NGAN_HANG.length; b++) {
    try {
      var bank = DANH_SACH_NGAN_HANG[b];
      var rates = scrapeGenericBankRates(bank.url, bank.name);
      for (var i = 0; i < rates.length; i++) {
        sheet.appendRow([
          timestamp, bank.name, rates[i].term, rates[i].rate,
          rates[i].type || "Tiền gửi tiết kiệm", bank.url
        ]);
      }
      Logger.log("   ✅ " + bank.name + ": " + rates.length + " mức lãi suất");
      Utilities.sleep(500); // Delay giữa các bank
    } catch(e) {
      Logger.log("   ⚠️ " + DANH_SACH_NGAN_HANG[b].name + " lỗi: " + e.message);
    }
  }
  
  Logger.log("   ✅ Hoàn tất cập nhật lãi suất");
}

/**
 * Scrape lãi suất Vietcombank
 */
function scrapeVietcombankRates() {
  var results = [];
  var url = "https://www.vietcombank.com.vn/vi-VN/KHCN/Cong-cu-Tien-ich/KHCN---Lai-suat";
  
  var response = UrlFetchApp.fetch(url, {
    muteHttpExceptions: true,
    headers: {"User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36"},
    followRedirects: true
  });
  
  if (response.getResponseCode() != 200) return results;
  
  var html = response.getContentText();
  
  // Tìm bảng lãi suất
  var tableRegex = /<table[^>]*>([\s\S]*?)<\/table>/gi;
  var tableMatch;
  var tagRegex = /<[^>]+>/g;
  
  while ((tableMatch = tableRegex.exec(html)) !== null) {
    var tableContent = tableMatch[1];
    
    // Kiểm tra xem bảng này có liên quan đến lãi suất không
    if (tableContent.indexOf("Kỳ hạn") === -1 && tableContent.indexOf("tháng") === -1 &&
        tableContent.indexOf("Không kỳ hạn") === -1 && tableContent.indexOf("lãi suất") === -1) {
      continue;
    }
    
    var trRegex = /<tr[^>]*>([\s\S]*?)<\/tr>/gi;
    var trMatch;
    
    while ((trMatch = trRegex.exec(tableContent)) !== null) {
      var cells = [];
      var cellRegex = /<t[dh][^>]*>([\s\S]*?)<\/t[dh]>/gi;
      var cellMatch;
      
      while ((cellMatch = cellRegex.exec(trMatch[1])) !== null) {
        cells.push(cellMatch[1].replace(tagRegex, "").trim());
      }
      
      if (cells.length >= 2) {
        var term = cells[0].trim();
        var rateText = cells[1].trim();
        
        // Parse lãi suất (tìm số + %)
        var rateMatch = rateText.match(/([0-9]+[.,][0-9]+)/);
        if (rateMatch && term && term.indexOf("Kỳ hạn") === -1) {
          results.push({
            term: term,
            rate: parseFloat(rateMatch[1].replace(",", ".")),
            type: "Tiền gửi tiết kiệm"
          });
        }
      }
    }
    
    if (results.length > 0) break; // Đã tìm thấy bảng lãi suất
  }
  
  return results;
}

/**
 * Scrape lãi suất BIDV
 */
function scrapeBIDVRates() {
  var results = [];
  
  try {
    // BIDV có thể có JSON API ẩn
    var url = "https://www.bidv.com.vn/ServicesBIDV/InterestDetailServlet";
    var response = UrlFetchApp.fetch(url, {
      muteHttpExceptions: true,
      headers: {"User-Agent": "Mozilla/5.0", "Accept": "application/json"}
    });
    
    if (response.getResponseCode() == 200) {
      var text = response.getContentText();
      
      // Thử parse JSON trước
      try {
        var data = JSON.parse(text);
        if (data && data.length) {
          for (var i = 0; i < data.length; i++) {
            results.push({
              term: data[i].term || data[i].kyHan || data[i].name || "",
              rate: parseFloat(data[i].rate || data[i].laiSuat || 0),
              type: data[i].type || "Tiền gửi tiết kiệm"
            });
          }
          return results;
        }
      } catch(e) {
        // Không phải JSON, parse HTML
      }
    }
  } catch(e) {
    // API không hoạt động, fallback sang scrape
  }
  
  // Fallback: Scrape HTML
  return scrapeGenericBankRates("https://www.bidv.com.vn/vn/lai-suat", "BIDV");
}

/**
 * Generic bank rate scraper - tìm bảng lãi suất trong bất kỳ trang HTML nào
 */
function scrapeGenericBankRates(url, bankName) {
  var results = [];
  
  try {
    var response = UrlFetchApp.fetch(url, {
      muteHttpExceptions: true,
      headers: {"User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36"},
      followRedirects: true
    });
    
    if (response.getResponseCode() != 200) return results;
    
    var html = response.getContentText();
    var tagRegex = /<[^>]+>/g;
    
    // Strategy: tìm tất cả bảng, lọc bảng nào có từ khóa lãi suất
    var tableRegex = /<table[^>]*>([\s\S]*?)<\/table>/gi;
    var tableMatch;
    
    while ((tableMatch = tableRegex.exec(html)) !== null) {
      var table = tableMatch[1].toLowerCase();
      
      // Kiểm tra bảng có liên quan
      if (table.indexOf("tháng") === -1 && table.indexOf("month") === -1 &&
          table.indexOf("kỳ hạn") === -1 && table.indexOf("%") === -1) {
        continue;
      }
      
      var trRegex = /<tr[^>]*>([\s\S]*?)<\/tr>/gi;
      var trMatch;
      
      while ((trMatch = trRegex.exec(tableMatch[1])) !== null) {
        var cells = [];
        var cellRegex = /<t[dh][^>]*>([\s\S]*?)<\/t[dh]>/gi;
        var cellMatch;
        
        while ((cellMatch = cellRegex.exec(trMatch[1])) !== null) {
          cells.push(cellMatch[1].replace(tagRegex, "").trim());
        }
        
        // Tìm hàng có kỳ hạn + lãi suất
        if (cells.length >= 2) {
          var term = cells[0].trim();
          
          // Tìm cell chứa số % (lãi suất)
          for (var c = 1; c < cells.length; c++) {
            var rateMatch = cells[c].match(/([0-9]+[.,][0-9]+)/);
            if (rateMatch && (term.indexOf("tháng") !== -1 || term.indexOf("Không kỳ") !== -1 || 
                term.indexOf("month") !== -1 || /^[0-9]/.test(term))) {
              results.push({
                term: term,
                rate: parseFloat(rateMatch[1].replace(",", ".")),
                type: "Tiền gửi tiết kiệm"
              });
              break;
            }
          }
        }
      }
      
      if (results.length > 0) break;
    }
    
  } catch(e) {
    Logger.log("   ⚠️ scrapeGenericBankRates(" + bankName + ") lỗi: " + e.message);
  }
  
  return results;
}


// ================================================================
//  SETUP: TẠO TRIGGER TỰ ĐỘNG
// ================================================================

/**
 * Thiết lập trigger tự động chạy
 * Chạy hàm này MỘT LẦN để tạo cron jobs
 */
function setupTriggers() {
  // Xóa tất cả trigger cũ
  var triggers = ScriptApp.getProjectTriggers();
  for (var i = 0; i < triggers.length; i++) {
    ScriptApp.deleteTrigger(triggers[i]);
  }
  
  // Trigger 1: Giá vàng thế giới - mỗi 1 giờ
  ScriptApp.newTrigger("capNhatGiaVangTheGioi")
    .timeBased()
    .everyHours(1)
    .create();
  
  // Trigger 2: Giá vàng VN - mỗi 30 phút (trong giờ giao dịch)
  ScriptApp.newTrigger("capNhatGiaVangVN")
    .timeBased()
    .everyMinutes(30)
    .create();
  
  // Trigger 3: Cổ phiếu - mỗi ngày lúc 15:30 (sau giờ đóng cửa sàn)
  ScriptApp.newTrigger("capNhatCoPhieu")
    .timeBased()
    .atHour(15)
    .nearMinute(30)
    .everyDays(1)
    .create();
  
  // Trigger 4: Lãi suất - mỗi ngày lúc 8:00 sáng
  ScriptApp.newTrigger("capNhatLaiSuat")
    .timeBased()
    .atHour(8)
    .nearMinute(0)
    .everyDays(1)
    .create();
  
  Logger.log("✅ Đã thiết lập 4 triggers tự động:");
  Logger.log("   - Vàng thế giới: mỗi 1 giờ");
  Logger.log("   - Vàng VN: mỗi 30 phút");
  Logger.log("   - Cổ phiếu: hàng ngày 15:30");
  Logger.log("   - Lãi suất: hàng ngày 08:00");
}

/**
 * Xóa tất cả trigger
 */
function xoaTatCaTrigger() {
  var triggers = ScriptApp.getProjectTriggers();
  for (var i = 0; i < triggers.length; i++) {
    ScriptApp.deleteTrigger(triggers[i]);
  }
  Logger.log("✅ Đã xóa tất cả " + triggers.length + " triggers");
}


// ================================================================
//  TIỆN ÍCH: XÓA DỮ LIỆU CŨ
// ================================================================

/**
 * Xóa dữ liệu cũ hơn X ngày (giữ sheet gọn)
 * Mặc định: giữ 30 ngày gần nhất
 */
function xoaDuLieuCu(soNgayGiu) {
  soNgayGiu = soNgayGiu || 30;
  var ss = getSheet();
  var sheetNames = ["GoldWorld", "GoldVN", "Stocks", "InterestRates"];
  
  var cutoffDate = new Date();
  cutoffDate.setDate(cutoffDate.getDate() - soNgayGiu);
  
  for (var s = 0; s < sheetNames.length; s++) {
    var sheet = ss.getSheetByName(sheetNames[s]);
    if (!sheet) continue;
    
    var data = sheet.getDataRange().getValues();
    var rowsToDelete = [];
    
    for (var r = 1; r < data.length; r++) { // Bỏ qua header
      var rowDate = new Date(data[r][0]);
      if (rowDate < cutoffDate) {
        rowsToDelete.push(r + 1); // 1-indexed
      }
    }
    
    // Xóa từ dưới lên để không lệch index
    for (var d = rowsToDelete.length - 1; d >= 0; d--) {
      sheet.deleteRow(rowsToDelete[d]);
    }
    
    Logger.log("   🗑️ " + sheetNames[s] + ": đã xóa " + rowsToDelete.length + " hàng cũ");
  }
}
