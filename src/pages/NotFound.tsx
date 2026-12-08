import { Link } from '../components/Link';

interface Props {
  what?: string;
  /** Thay tiêu đề và lời giải thích mặc định */
  title?: string;
  message?: string;
}

export function NotFound({ what = 'trang', title, message }: Props) {
  return (
    <div className="empty not-found">
      <p className="jp big-symbol">？</p>
      <h1>{title ?? `Không tìm thấy ${what}`}</h1>
      <p className="muted">{message ?? 'Đường dẫn có thể đã sai hoặc nội dung đã được đổi tên.'}</p>
      <Link to={{ page: 'home' }} className="btn btn-primary">
        Về trang chủ
      </Link>
    </div>
  );
}
