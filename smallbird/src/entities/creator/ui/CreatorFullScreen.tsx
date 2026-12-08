import { createPortal } from "react-dom";

import { FocusLayer } from "./FocusLayer";

import type { ReactNode } from "react";

interface CreatorFullScreenProps {
  children: ReactNode;
  /** 덮을 영역(`relative`·`data-flush-screen`). 스크롤 영역 안처럼 부모가 본문 전체가 아니면 그 영역으로 옮겨 그림. */
  container?: HTMLElement | null;
}

// TAB·MO에서 셸 본문 여백까지 목록을 덮음. 목록을 남겨 두어 닫으면 보던 스크롤 위치로 돌아감. 부모가 relative여야 함.
// 셸 여백 없이 여백을 스스로 두는 화면은 data-flush-screen을 달아 부모 크기만 덮음(넘치면 화면이 밀림).
export function CreatorFullScreen({
  children,
  container,
}: CreatorFullScreenProps) {
  const layer = (
    <FocusLayer className="absolute -inset-x-(--ds-p-5) -top-(--ds-p-0_5) -bottom-(--ds-p-5) z-20 bg-background outline-none in-data-flush-screen:inset-0">
      {children}
    </FocusLayer>
  );

  return container ? createPortal(layer, container) : layer;
}
