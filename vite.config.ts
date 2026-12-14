import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// base './' để bản build chạy được ở bất kỳ đường dẫn nào (GitHub Pages, Netlify, Vercel...).
export default defineConfig({
  base: './',
  plugins: [react()],
  // Firebase (đăng nhập, lưu tiến độ theo tài khoản) là file riêng, chỉ tải khi người dùng đăng nhập.
  // Dữ liệu học (các file .txt của từng cấp) tách thành file riêng: sửa giao diện không làm trình duyệt tải lại dữ liệu và ngược lại.
  build: {
    chunkSizeWarningLimit: 700,
    rolldownOptions: { output: { codeSplitting: { groups: [{ name: 'du-lieu', test: /\/src\/data\/.+\.txt/ }] } } },
  },
});
