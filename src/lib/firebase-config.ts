import type { FirebaseOptions } from 'firebase/app';

/**
 * Cấu hình Firebase cho đăng nhập Google và lưu tiến độ theo tài khoản.
 * Đặt thành `null` thì web chạy như cũ (chỉ lưu trên máy) và không hiện nút đăng nhập.
 *
 * Lấy ở Firebase console → Project settings → Your apps → Web app → "SDK setup and configuration" → Config,
 * rồi dán vào đây, ví dụ:
 *   export const firebaseConfig: FirebaseOptions | null = {
 *     apiKey: '...',
 *     authDomain: 'ten-du-an.firebaseapp.com',
 *     projectId: 'ten-du-an',
 *     appId: '...',
 *   };
 * Các giá trị này được phép công khai: quyền đọc, ghi dữ liệu do Firestore rules (file firestore.rules) quyết định.
 */
export const firebaseConfig: FirebaseOptions | null = {
  apiKey: 'AIzaSyCluxtvdmJIBNgXhiiW4scGYP976GuWAB4',
  authDomain: 'jp-t-827a1.firebaseapp.com',
  projectId: 'jp-t-827a1',
  messagingSenderId: '807415504136',
  appId: '1:807415504136:web:cb6dc7fff27d54737ce0bd',
};
