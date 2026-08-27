// src/seedData.js
import { doc, setDoc, Timestamp } from "firebase/firestore";
import { db } from "./firebase"; // Trỏ đến file firebase.js của bạn

export async function pushMockDataToFirestore() {
  try {
    console.log("⏳ Bắt đầu đẩy toàn bộ dữ liệu mẫu chuẩn thực tế lên Firebase Firestore...");

    // 1. Collection: Stations (Quản lý các trạm sạc & Cấu hình giá điện Time-of-Use)
    await setDoc(doc(db, "Stations", "ST001"), {
      name: "Trạm sạc Khoa CN Điện Tử - IUH",
      location: "12 Nguyễn Văn Bảo, Gò Vấp, TP.HCM",
      latitude: 10.8231,
      longitude: 106.6297,
      hardware_id: "ESP32_001",
      status: "Active", // Active | Maintenance | Damaged | Overloaded
      price_per_kwh: 3500, // Giá cơ bản
      peak_price_per_kwh: 4550, // Giá cao điểm (nhân hệ số 1.3 như logic App đã code)
      total_slots: 6,
      available_slots: 3,
      max_power_kw: 60,
      connector_type: "CCS2 / Type 2"
    });

    await setDoc(doc(db, "Stations", "ST002"), {
      name: "Trạm sạc Vincom Gò Vấp",
      location: "12 Phan Văn Trị, Gò Vấp, TP.HCM",
      latitude: 10.8329,
      longitude: 106.6822,
      hardware_id: "ESP32_002",
      status: "Active",
      price_per_kwh: 3800,
      peak_price_per_kwh: 4940,
      total_slots: 10,
      available_slots: 0, // Trường hợp quá tải / hết chỗ
      max_power_kw: 120,
      connector_type: "CCS2"
    });

    // 2. Collection: LiveTelemetry (Giám sát thông số phần cứng thời gian thực từ ESP32/Nios II)
    await setDoc(doc(db, "LiveTelemetry", "ESP32_001"), {
      voltage: 220.5,
      current: 6.5,
      power: 1.43,
      temperature: 36.2,
      relay_status: true, // true = đang đóng/sạc, false = ngắt rơ-le
      allowed_current: 10.0,
      last_updated: Timestamp.now()
    });

    // 3. Collection: Users (Quản lý tài khoản, số dư ví và Thẻ RFID gắn với xe)
    await setDoc(doc(db, "Users", "U001"), {
      full_name: "Tran Quoc Loc",
      email: "loc842211@gmail.com",
      phone: "0359771730",
      wallet_balance: 250000,
      rfid_cards: [
        {
          card_id: "RFID-7F3A21",
          vehicle_name: "VinFast Klara S",
          connector: "Type 2",
          isDefault: true
        },
        {
          card_id: "RFID-9E8B12",
          vehicle_name: "VinFast VF e34",
          connector: "CCS2",
          isDefault: false
        }
      ]
    });

    // 4. Collection: Transactions (Lịch sử giao dịch & Thống kê doanh thu cho Web Admin & User App)
    await setDoc(doc(db, "Transactions", "TX1001"), {
      user_id: "U001",
      station_id: "ST001",
      station_name: "Trạm sạc Khoa CN Điện Tử - IUH",
      card_id: "RFID-7F3A21",
      energy_kwh: 2.4,
      duration_min: 65,
      cost: 8400,
      status: "completed",
      date: Timestamp.now()
    });

    await setDoc(doc(db, "Transactions", "TX1002"), {
      user_id: "U001",
      station_id: "ST002",
      station_name: "Trạm sạc Vincom Gò Vấp",
      card_id: "RFID-9E8B12",
      energy_kwh: 12.5,
      duration_min: 40,
      cost: 47500,
      status: "completed",
      date: Timestamp.now()
    });

    // 5. Collection: ErrorLogs (Nhật ký cảnh báo lỗi phần cứng hiển thị sáng đèn đỏ bên Web Admin)
    await setDoc(doc(db, "ErrorLogs", "ERR001"), {
      station_id: "ST001",
      hardware_id: "ESP32_001",
      error_type: "overcurrent",
      message: "Dòng điện vượt ngưỡng an toàn 9A (Thực tế đo được: 9.4A)",
      action_taken: "Đã tự động kích hoạt ngắt rơ-le an toàn chống cháy nổ",
      timestamp: Timestamp.now()
    });

    console.log("✅ Đẩy toàn bộ dữ liệu mẫu chuẩn thực tế lên Firestore THÀNH CÔNG RỰC RỠ!");
  } catch (error) {
    console.error("❌ Lỗi khi đẩy dữ liệu lên Firebase: ", error);
  }
}