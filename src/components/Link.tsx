import type { AnchorHTMLAttributes, MouseEvent, ReactNode } from 'react';
import { href, navigate, type Route } from '../lib/router';

interface Props extends Omit<AnchorHTMLAttributes<HTMLAnchorElement>, 'href' | 'onClick'> {
  to: Route;
  children: ReactNode;
  replace?: boolean;
  keepScroll?: boolean;
}

export function Link({ to, children, replace, keepScroll, ...rest }: Props) {
  function onClick(e: MouseEvent<HTMLAnchorElement>) {
    // Giữ hành vi mở tab mới bằng Ctrl/Cmd/Shift/chuột giữa.
    if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    e.preventDefault();
    navigate(to, { replace, keepScroll });
  }
  return (
    <a href={href(to)} onClick={onClick} {...rest}>
      {children}
    </a>
  );
}
