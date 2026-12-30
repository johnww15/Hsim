import { useEffect, useState } from 'react';

/**
 * Says whether a scrolling element has content below what shows. Give the
 * returned ref to that element.
 */
export function useMoreBelow() {
  const [element, setElement] = useState<HTMLDivElement | null>(null);
  const [moreBelow, setMoreBelow] = useState(false);

  useEffect(() => {
    if (!element) {
      return;
    }
    // A pixel of slack, as zoomed pages measure in fractions.
    const check = () =>
      setMoreBelow(element.scrollHeight - element.scrollTop - element.clientHeight > 1);
    check();
    element.addEventListener('scroll', check);
    // The content changes with the tab, and the room for it with the window.
    const content = new MutationObserver(check);
    content.observe(element, { childList: true, subtree: true });
    const size = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(check);
    size?.observe(element);
    return () => {
      element.removeEventListener('scroll', check);
      content.disconnect();
      size?.disconnect();
    };
  }, [element]);

  return { ref: setElement, moreBelow: element !== null && moreBelow };
}
