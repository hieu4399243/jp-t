import { Link } from '../components/Link';

export function NotFound({ what = 'trang' }: { what?: string }) {
  return (
    <div className="empty not-found">
      <p className="jp big-symbol">？</p>
      <h1>Không tìm thấy {what}</h1>
      <p className="muted">Đường dẫn có thể đã sai hoặc nội dung đã được đổi tên.</p>
      <Link to={{ page: 'hub', tab: 'tu-vung', script: 'hiragana' }} className="btn btn-primary">
        Về Góc học tập
      </Link>
    </div>
  );
}
