import type { MouseEvent, ReactNode } from 'react';
import { href, navigate, type Route } from '../lib/router';

interface Props {
  to: Route;
  className?: string;
  children: ReactNode;
  replace?: boolean;
  keepScroll?: boolean;
  'aria-current'?: 'page' | undefined;
}

export function Link({ to, className, children, replace, keepScroll, ...rest }: Props) {
  function onClick(e: MouseEvent<HTMLAnchorElement>) {
    // Giữ hành vi mở tab mới bằng Ctrl/Cmd/Shift/chuột giữa.
    if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    e.preventDefault();
    navigate(to, { replace, keepScroll });
  }
  return (
    <a href={href(to)} className={className} onClick={onClick} {...rest}>
      {children}
    </a>
  );
}
