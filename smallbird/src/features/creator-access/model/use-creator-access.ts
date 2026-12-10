import { useState } from "react";

import { useMasterAccount } from "@/entities/account";
import { useSubscriptions } from "@/entities/subscription";

import {
  CREATOR_ACCESS_RULES,
  resolveMemberLevel,
  type CreatorAccessLevel,
  type CreatorAccessRules,
} from "./access";

import type { SessionViewModel } from "@/entities/session";

export interface CreatorAccess extends CreatorAccessRules {
  level: CreatorAccessLevel;
  /** 등급을 판단할 구독·가입일을 읽는 중. 이 동안은 제한하지 않고 목록만 로딩으로 둠. */
  isLoading: boolean;
}

/**
 * 크리에이터 검색·상세·즐겨찾기·제안·관리의 이용 등급. 비회원은 `null` 세션.
 * 구독 목록과 가입일 API는 Master·관리자만 부를 수 있어 Sub ID는 서버가 등급을 알려 줄 때까지 제한하지 않고,
 * 두 값을 읽지 못한 때도 막지 않음(서버가 막는 것이 기준).
 */
export function useCreatorAccess(
  session: SessionViewModel | null,
): CreatorAccess {
  const [now] = useState(() => new Date());
  const isMember = session !== null && session.authority !== "SUB";
  const subscriptions = useSubscriptions({ isEnabled: isMember });
  const {
    master,
    isLoading: isMasterLoading,
    isError,
  } = useMasterAccount(isMember);

  function open(isLoading: boolean): CreatorAccess {
    return {
      level: "subscribed",
      ...CREATOR_ACCESS_RULES.subscribed,
      isLoading,
    };
  }

  if (session === null) {
    return { level: "guest", ...CREATOR_ACCESS_RULES.guest, isLoading: false };
  }
  if (!isMember || isError || subscriptions.isError) return open(false);
  if (!subscriptions.data || isMasterLoading || !master) return open(true);

  const level = resolveMemberLevel({
    subscriptions: subscriptions.data,
    joinedAt: master.profile.joinedAt,
    now,
  });
  return { level, ...CREATOR_ACCESS_RULES[level], isLoading: false };
}
