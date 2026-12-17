# MOTIONX STUDIO — Giai đoạn 1
Trình chỉnh sửa video PWA (React + TypeScript + Vite), giao diện tiếng Việt.
## Đã có
Quản lý dự án (tạo, đổi tên, nhân đôi, xoá, tìm), lưu IndexedDB tự động, nhập video/ảnh/âm thanh, timeline (kéo playhead, zoom, chọn clip), Tách / Cắt đầu / Cắt cuối / Nhân đôi / Xoá, Undo/Redo, preview canvas, phát video + âm thanh, PWA offline, phím tắt (Space, S, Delete, Ctrl+Z).
## Chưa có (giai đoạn sau)
Keyframe, văn bản, hiệu ứng, xuất video, theo dõi chuyển động 2D, theo dõi 3D.
## Chạy
`npm install` → `npm run dev` → `npm run build`
## GitHub Pages
Đẩy code lên nhánh `main`, vào Settings → Pages → Source: GitHub Actions. Workflow `.github/workflows/deploy.yml` sẽ tự build và deploy.
## iPhone
Safari → nút Chia sẻ → “Thêm vào Màn hình chính”.
## Giới hạn
Clip kéo/di chuyển bằng ngón tay chưa có (dùng Tách/Cắt). Icon dùng SVG; iOS có thể hiện icon mặc định cho đến khi thêm PNG 180×180.
