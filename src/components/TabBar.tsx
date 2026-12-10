import { useLayoutEffect, useRef, type ReactNode } from 'react';

interface Props {
  /** Mã mục đang chọn: đổi thì nền đậm trượt tới mục mới. */
  active: string;
  label: string;
  className?: string;
  children: ReactNode;
}

/**
 * Thanh mục dạng viên thuốc (các phần tử con có class `tab`, mục đang chọn thêm `active`).
 * Nền đậm của mục đang chọn là một lớp riêng (::before của thanh), đặt theo vị trí, độ rộng đo được của mục đó.
 */
export function TabBar({ active, label, className = '', children }: Props) {
  const ref = useRef<HTMLElement>(null);

  useLayoutEffect(() => {
    const nav = ref.current;
    if (!nav) return;
    const ready = nav.dataset.ready !== undefined;

    function place() {
      const tab = nav!.querySelector<HTMLElement>('.tab.active');
      if (!tab) {
        nav!.style.removeProperty('--pill-w');
        return;
      }
      nav!.style.setProperty('--pill-x', `${tab.offsetLeft}px`);
      nav!.style.setProperty('--pill-w', `${tab.offsetWidth}px`);
    }

    place();
    // Thanh cuộn ngang (điện thoại) mà mục đang chọn bị khuất thì cuộn tới giữa.
    const tab = nav.querySelector<HTMLElement>('.tab.active');
    if (tab && (tab.offsetLeft < nav.scrollLeft || tab.offsetLeft + tab.offsetWidth > nav.scrollLeft + nav.clientWidth)) {
      const smooth = ready && !window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      nav.scrollTo({ left: tab.offsetLeft - (nav.clientWidth - tab.offsetWidth) / 2, behavior: smooth ? 'smooth' : 'auto' });
    }
    // Lần đầu chỉ đặt chỗ, không trượt từ mép trái vào; từ lần đổi mục sau mới trượt.
    const frame = ready ? 0 : requestAnimationFrame(() => (nav.dataset.ready = ''));
    // Phông chữ tải xong, xoay màn hình... làm đổi độ rộng các mục.
    const observer = new ResizeObserver(place);
    observer.observe(nav);
    nav.querySelectorAll('.tab').forEach((t) => observer.observe(t));
    return () => {
      cancelAnimationFrame(frame);
      observer.disconnect();
    };
  }, [active]);

  return (
    <nav ref={ref} className={`tabs tab-bar ${className}`} aria-label={label}>
      {children}
    </nav>
  );
}
