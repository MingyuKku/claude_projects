import { unstable_serialize, useSWRConfig } from "swr";
import useSWRInfinite from "swr/infinite";

import { useAppRefresh } from "./app-refresh";

import type { Arguments } from "swr";
import type {
  SWRInfiniteConfiguration,
  SWRInfiniteResponse,
} from "swr/infinite";

/**
 * 무한 스크롤 목록의 공통 입구. `useSWRInfinite`와 같게 쓰고, 모든 목록에 필요한 동작을 여기서 더함.
 * - 당겨서 새로고침: 읽어 둔 페이지 수와 관계없이 첫 페이지만 새로 받아 그 한 페이지로 바꿈. 전역 `mutate`는 `$inf$` 키를
 *   건드리지 않고, SWR는 페이지마다 캐시를 따로 둬서 비우지 않으면 이어 읽을 때 옛 2페이지가 새 1페이지에 붙음.
 *   첫 페이지를 먼저 받아 두므로 실패하면 보던 목록이 그대로 남음.
 */
export function useInfiniteList<
  Page extends Previous,
  Key extends Arguments,
  // 이전 페이지에서 일부 필드만 보는 getKey도 받게 페이지 타입은 fetcher에서 추론함(useSWRInfinite와 같음).
  Previous = Page,
>(
  getKey: (index: number, previous: Previous | null) => Key | null,
  fetcher: (key: Key) => Promise<Page>,
  config?: SWRInfiniteConfiguration<Page>,
): SWRInfiniteResponse<Page> {
  const response = useSWRInfinite(getKey, fetcher, config);
  const { data, mutate, setSize } = response;
  const { cache, mutate: mutateGlobal } = useSWRConfig();

  useAppRefresh(async () => {
    const firstKey = getKey(0, null);
    if (!firstKey) return;
    const first = await fetcher(firstKey);

    const loaded = data ?? [];
    for (let index = 1; index < loaded.length; index += 1) {
      const pageKey = getKey(index, loaded[index - 1] ?? null);
      if (pageKey) cache.delete(unstable_serialize(pageKey));
    }
    // 첫 페이지의 페이지 캐시와 목록 캐시를 같은 값으로 맞춰 두면 크기를 줄일 때 다시 읽지 않음.
    await mutateGlobal(firstKey, first, { revalidate: false });
    await mutate([first], { revalidate: false });
    await setSize(1);
  });

  return response;
}
