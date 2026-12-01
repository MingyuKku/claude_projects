import { useState } from "react";

import { MEDIA_QUERY } from "@/shared/config";
import { useMediaQuery } from "@/shared/lib";

/** 기기 배치와, 상세 창 열림(닫는 동안 내용을 지우지 않으려고 연 줄은 남김). */
export function useStepLayout() {
  const isDesktop = useMediaQuery(MEDIA_QUERY.desktop);
  const isTabletUp = useMediaQuery(MEDIA_QUERY.tabletUp);
  const [openedIdx, setOpenedIdx] = useState<number | null>(null);
  const [isDetailOpen, setIsDetailOpen] = useState(false);
  // 열 때마다 바뀌는 값. 상세의 key에 넣어, 같은 행을 다시 열어도 송장 입력 같은 안쪽 상태가 처음부터 시작되게 함.
  const [openCount, setOpenCount] = useState(0);
  return {
    layout: isDesktop ? "desktop" : isTabletUp ? "tablet" : "mobile",
    isDesktop,
    openedIdx,
    detailKey: `${openedIdx}-${openCount}`,
    isDetailOpen,
    openDetail: (proposalIdx: number) => {
      setOpenedIdx(proposalIdx);
      setOpenCount((count) => count + 1);
      setIsDetailOpen(true);
    },
    closeDetail: () => setIsDetailOpen(false),
  } as const;
}
