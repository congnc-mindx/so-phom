# Sổ Phỏm – Web app tính tiền phỏm

React 19 + Vite + Tailwind CSS v4 + Motion + Zustand. PWA: cài được lên màn hình chính, chạy offline, dữ liệu lưu trên máy (localStorage).

## Chạy
```bash
npm install
npm run dev      # mở trên điện thoại cùng wifi: http://<IP-máy>:5173
npm run build    # xuất ra thư mục dist/ (đường dẫn tương đối, đưa lên GitHub Pages/Netlify/Vercel đều chạy)
```

## Tính năng
- Phiên chơi: tên, ngày, 2–4 người (theo thứ tự ngồi), mức tiền riêng từng phiên.
- Ghi ván thường: chạm lần lượt Nhất → Bét, nút Móm riêng; người cuối tự xếp.
- Ván ù: chọn người ù, kiểu ù (thêm/sửa trong Cài đặt), Ù đền: 1 người trả thay cả làng (ù × số người còn lại, 4 người = 60k).
- Ăn chốt: Đầu 5k / Chốt 2 10k / Chốt 3 15k, mặc định người bị ăn là người ngồi trước; cộng riêng, kể cả ván ù đền.
- Khoản khác/phạt cho luật riêng của nhóm.
- Xem từng ván (sửa/xóa, có hoàn tác), bảng cộng dồn từng ván, tổng kết: ai chuyển cho ai (ít lượt nhất), thống kê nhất/ù/bét/móm/đền/chốt, chia sẻ kết quả.
- Sao lưu/nhập dữ liệu bằng file JSON. Nút Back của điện thoại đóng bảng đang mở.

## Cấu trúc
- `src/lib/scoring.js` – toàn bộ luật tính tiền (sửa luật ở đây).
- `src/store.js` – dữ liệu (Zustand + persist).
- `src/features/RoundSheet.jsx` – màn ghi ván.
- `src/pages/` – Trang chủ, Phiên chơi.
