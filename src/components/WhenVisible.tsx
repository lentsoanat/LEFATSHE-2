import { useEffect, useRef, useState, type ReactNode } from 'react';

interface WhenVisibleProps {
  children: ReactNode;
  fallback?: ReactNode;
  className?: string;
  minHeight?: number;
  rootMargin?: string;
}

function findScrollContainer(node: HTMLElement | null): Element | null {
  let parent = node?.parentElement ?? null;
  while (parent && parent !== document.body && parent !== document.documentElement) {
    const style = window.getComputedStyle(parent);
    const overflowY = style.overflowY;
    if (
      (overflowY === 'auto' || overflowY === 'scroll' || overflowY === 'overlay') &&
      parent.clientHeight > 0
    ) {
      return parent;
    }
    parent = parent.parentElement;
  }
  return null;
}

/** Mounts children only once the placeholder actually scrolls into view. */
export function WhenVisible({
  children,
  fallback = null,
  className,
  minHeight = 160,
  rootMargin = '0px',
}: WhenVisibleProps) {
  const ref = useRef<HTMLDivElement>(null);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el || visible) return;
    if (typeof IntersectionObserver === 'undefined') {
      setVisible(true);
      return;
    }
    const root = findScrollContainer(el);
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          setVisible(true);
          observer.disconnect();
        }
      },
      { root, rootMargin, threshold: 0.01 }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, [visible, rootMargin]);

  return (
    <div ref={ref} className={className} style={visible ? undefined : { minHeight }}>
      {visible ? children : fallback}
    </div>
  );
}
