import { useEffect, useEffectEvent } from "react";

import { takePendingCampaignChanges } from "../model/list-changes";

import type { useInfinitePages } from "@/shared/lib";

type InfiniteCampaignList<T> = ReturnType<typeof useInfinitePages<T>>;

function includesAny(
  records: readonly { campaignIdx: number }[],
  campaignIdxs: ReadonlySet<number>,
) {
  return records.some((record) => campaignIdxs.has(record.campaignIdx));
}

/**
 * 이어 읽는 캠페인 목록이 다시 보일 때(마운트·조건 전환) 마지막으로 맞춘 뒤의 직접 변경을 반영함.
 * 내용만 바뀐 캠페인은 그 캠페인이 있는 페이지만, 목록 구성이 바뀌었으면 페이지 경계가 밀렸을 수 있어 읽어 둔 페이지를 모두 다시 읽음.
 * 검색 중이면 이름이 바뀌어 검색 결과에서 빠질 수 있어 모두 다시 읽음. `listKey`는 목록 캐시(목록·조건)마다 달라야 함.
 */
export function useCampaignChangeSync<T extends { campaignIdx: number }>(
  list: InfiniteCampaignList<T>,
  listKey: string,
  hasKeyword: boolean,
) {
  const { hasData } = list;

  const syncChanges = useEffectEvent((key: string) => {
    const pending = takePendingCampaignChanges(key);
    if (!pending) return;
    const { campaignIdxs } = pending;
    if (pending.isStructural || (hasKeyword && campaignIdxs.size > 0)) {
      void list.reload();
      return;
    }
    if (includesAny(list.records, campaignIdxs)) {
      void list.revalidatePages((page) =>
        includesAny(page.records, campaignIdxs),
      );
    }
  });
  useEffect(() => {
    if (hasData) syncChanges(listKey);
  }, [listKey, hasData]);

  // 직접 다시 읽으면 그때까지의 변경은 반영되므로, 다음에 다시 보일 때 또 읽지 않게 함.
  function reload() {
    takePendingCampaignChanges(listKey);
    return list.reload();
  }

  return { ...list, reload };
}
