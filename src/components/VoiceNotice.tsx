import { useEffect, useState } from 'react';
import { hasJapaneseVoice, onVoicesChanged, speechSupported } from '../lib/speech';

/** Nhắc người học cài giọng đọc tiếng Nhật nếu trình duyệt chưa có. */
export function VoiceNotice() {
  const [missing, setMissing] = useState(false);

  useEffect(() => {
    if (!speechSupported()) {
      setMissing(true);
      return;
    }
    // Danh sách giọng nạp bất đồng bộ: chờ một chút rồi mới kết luận.
    const timer = window.setTimeout(() => setMissing(!hasJapaneseVoice()), 1500);
    const off = onVoicesChanged(() => setMissing(!hasJapaneseVoice()));
    return () => {
      window.clearTimeout(timer);
      off();
    };
  }, []);

  if (!missing) return null;
  return (
    <p className="notice" role="status">
      Trình duyệt của bạn chưa có giọng đọc tiếng Nhật nên nút phát âm có thể không hoạt động. Hãy dùng Chrome/Edge/Safari bản mới, hoặc
      cài giọng "Japanese" trong phần cài đặt Giọng nói của hệ điều hành.
    </p>
  );
}
