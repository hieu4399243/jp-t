import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// base './' để bản build chạy được ở bất kỳ đường dẫn nào (GitHub Pages, Netlify, Vercel...).
export default defineConfig({
  base: './',
  plugins: [react()],
  // Firebase (đăng nhập, lưu tiến độ theo tài khoản) là file riêng, chỉ tải khi người dùng đăng nhập.
  // Dữ liệu học (các file .txt của từng cấp) tách thành file riêng: sửa giao diện không làm trình duyệt tải lại dữ liệu và ngược lại.
  // Dữ liệu N3 và N2 (giáo trình 9 chương) lớn nên tách riêng từ vựng và phần còn lại, để mỗi file dưới ngưỡng cảnh báo; hội thoại N5, N4 cũng vậy.
  build: {
    chunkSizeWarningLimit: 700,
    rolldownOptions: {
      output: {
        codeSplitting: {
          groups: [
            { name: 'du-lieu-n2-tu-vung', test: /\/src\/data\/n2\/tu-vung\.txt/, priority: 2 },
            { name: 'du-lieu-n2', test: /\/src\/data\/n2\/.+\.txt/, priority: 1 },
            { name: 'du-lieu-n3-tu-vung', test: /\/src\/data\/n3\/tu-vung\.txt/, priority: 2 },
            { name: 'du-lieu-n3', test: /\/src\/data\/n3\/.+\.txt/, priority: 1 },
            { name: 'du-lieu-hoi-thoai', test: /\/src\/data\/n[45]\/(hoi-thoai|nghe)\.txt/, priority: 1 },
            { name: 'du-lieu', test: /\/src\/data\/.+\.(txt|json)/ },
          ],
        },
      },
    },
  },
});
