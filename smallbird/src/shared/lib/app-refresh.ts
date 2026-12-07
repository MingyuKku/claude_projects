import { useEffect, useEffectEvent } from "react";

type Refresher = () => Promise<unknown> | void;

const refreshers = new Set<Refresher>();

/** 당겨서 새로고침이 일어났음을 알림. 등록된 갱신이 모두 끝나면(실패 포함) 마침. */
export async function runAppRefresh() {
  await Promise.allSettled(
    [...refreshers].map(async (refresh) => {
      await refresh();
    }),
  );
}

/**
 * 당겨서 새로고침이 일어날 때 부를 갱신을 등록함. SWR 전역 `mutate`가 닿지 않는 데이터(무한 스크롤 목록)가
 * 스스로 갱신하는 자리. 화면에서 사라지면 등록이 풀림.
 */
export function useAppRefresh(refresh: Refresher) {
  const run = useEffectEvent(refresh);
  useEffect(() => {
    const refresher: Refresher = () => run();
    refreshers.add(refresher);
    return () => {
      refreshers.delete(refresher);
    };
  }, []);
}

/** 테스트 사이에 앞 테스트의 등록이 남지 않게 비움. */
export function resetAppRefresh() {
  refreshers.clear();
}
