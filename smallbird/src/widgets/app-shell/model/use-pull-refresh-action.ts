import { useRevalidator } from "react-router";
import { useSWRConfig } from "swr";

import { requestSessionRefresh } from "@/entities/session";
import { runAppRefresh } from "@/shared/lib";

/**
 * 당겨서 새로고침이 갱신할 것: 로그인 상태·권한(`GET /v3/sec`)과 화면의 SWR 데이터(헤더의 빅버드머니 포함),
 * 전역 `mutate`가 닿지 않는 무한 스크롤 목록(`runAppRefresh`). 하나가 실패해도 나머지는 계속하고,
 * 실패는 각 데이터 훅이 자기 자리에 보이므로 여기서는 끝나기만 기다림.
 */
export function usePullRefreshAction() {
  const { revalidate } = useRevalidator();
  const { mutate } = useSWRConfig();

  return async function refreshApp() {
    requestSessionRefresh();
    await Promise.allSettled([
      revalidate(),
      mutate(() => true),
      runAppRefresh(),
    ]);
  };
}
