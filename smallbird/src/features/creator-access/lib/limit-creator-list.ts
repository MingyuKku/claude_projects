import type { CreatorAccess } from "../model/use-creator-access";
import type { CreatorListView } from "@/entities/creator";

/** 이용 등급이 보여 주는 만큼만 자름. 한 묶음이 한도보다 적으면 한도를 채울 때까지만 더 불러옴. */
export function limitCreatorList(
  list: CreatorListView,
  access: CreatorAccess,
): CreatorListView {
  const { listLimit } = access;
  const limited =
    listLimit === null
      ? list
      : {
          ...list,
          items: list.items.slice(0, listLimit),
          hasMore: list.items.length < listLimit && list.hasMore,
        };
  return { ...limited, isLoading: list.isLoading || access.isLoading };
}
