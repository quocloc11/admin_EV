# React + Vite

This template provides a minimal setup to get React working in Vite with HMR and some ESLint rules.

Currently, two official plugins are available:

- [@vitejs/plugin-react](https://github.com/vitejs/vite-plugin-react/blob/main/packages/plugin-react) uses [Oxc](https://oxc.rs)
- [@vitejs/plugin-react-swc](https://github.com/vitejs/vite-plugin-react/blob/main/packages/plugin-react-swc) uses [SWC](https://swc.rs/)

## React Compiler

The React Compiler is not enabled on this template because of its impact on dev & build performances. To add it, see [this documentation](https://react.dev/learn/react-compiler/installation).

## Expanding the ESLint configuration

If you are developing a production application, we recommend using TypeScript with type-aware lint rules enabled. Check out the [TS template](https://github.com/vitejs/vite/tree/main/packages/create-vite/template-react-ts) for information on how to integrate TypeScript and [`typescript-eslint`](https://typescript-eslint.io) in your project.

## Build Web User và Admin cùng một địa chỉ

Đặt checkout `Do_ap_App` cạnh `admin_EV`. Nếu thư mục App có tên khác, đặt biến `EV_APP_DIR` trỏ tới thư mục đó. Chạy `npm ci --legacy-peer-deps` trong App và `npm ci` trong Web. Đặt `VITE_API_URL` ở `admin_EV/.env.local` và `EXPO_PUBLIC_API_URL` ở `Do_ap_App/.env` để hai giao diện dùng cùng Backend.

Trong `admin_EV`, chạy `npm run build:platform` rồi `npm run preview`. Kết quả nằm trong một thư mục `dist`. Trang Web User ở `/`, giao diện dựng trực tiếp từ Expo ở `/app/`, cổng quản trị ở `/admin/`. Expo Web dùng danh sách trạm thay cho bản đồ native. Khi host tĩnh, ưu tiên phục vụ file có thật trong `dist`, gồm `/app/index.html` khi mở `/app/`. Các route Web Admin như `/admin/billing` fallback về `/index.html`. Build Android và iOS tiếp tục dùng Expo.

Tổng quan hiển thị tồn kho trụ và tình trạng từng trạm từ API. Trang doanh thu chỉ tính khoản thực thu đã xác nhận, có bộ lọc ngày theo giờ Việt Nam và khoảng tiền từng giao dịch. Nạp ví vẫn nằm trong lịch sử giao dịch.
