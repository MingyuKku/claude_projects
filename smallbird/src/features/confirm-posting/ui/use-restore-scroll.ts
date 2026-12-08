import { useCallback, useRef } from "react";

const SCROLL_VIEWPORT_SELECTOR = '[data-slot="scroll-area-viewport"]';

/** 다른 보기가 목록 자리를 대신 그렸다가 돌아올 때 스크롤 위치를 되돌림. `restoreScroll`은 목록을 감싼 요소의 ref, `saveScroll`은 바꾸기 직전에 부름. */
export function useRestoreScroll() {
  const rootRef = useRef<HTMLDivElement | null>(null);
  const scrollTopRef = useRef(0);

  const restoreScroll = useCallback((node: HTMLDivElement | null) => {
    rootRef.current = node;
    const viewport = node?.querySelector(SCROLL_VIEWPORT_SELECTOR);
    if (viewport) viewport.scrollTop = scrollTopRef.current;
  }, []);
  const saveScroll = useCallback(() => {
    const viewport = rootRef.current?.querySelector(SCROLL_VIEWPORT_SELECTOR);
    scrollTopRef.current = viewport?.scrollTop ?? 0;
  }, []);

  return { restoreScroll, saveScroll };
}
