import { FREE_TRIAL_DAYS, LIMITED_LIST_SIZE } from "./constants";

import type { Subscription } from "@/entities/subscription";

export type CreatorAccessLevel =
  "guest" | "trial" | "subscribed" | "restricted";

export interface CreatorAccessRules {
  /** 보이는 크리에이터 수. null이면 전체. */
  listLimit: number | null;
  canViewDetail: boolean;
  /** 즐겨찾기 저장·해제와 저장한 목록(크리에이터 관리 메뉴·캠페인 진행의 즐겨찾기 탭). */
  canBookmark: boolean;
  canPropose: boolean;
}

export const CREATOR_ACCESS_RULES: Record<
  CreatorAccessLevel,
  CreatorAccessRules
> = {
  guest: {
    listLimit: LIMITED_LIST_SIZE,
    canViewDetail: false,
    canBookmark: false,
    canPropose: false,
  },
  trial: {
    listLimit: null,
    canViewDetail: true,
    canBookmark: true,
    canPropose: false,
  },
  restricted: {
    listLimit: LIMITED_LIST_SIZE,
    canViewDetail: true,
    canBookmark: false,
    canPropose: false,
  },
  subscribed: {
    listLimit: null,
    canViewDetail: true,
    canBookmark: true,
    canPropose: true,
  },
};

interface ResolveMemberLevelInput {
  subscriptions: Subscription[];
  /** 가입일. 모르면 null(체험 중으로 보지 않음). */
  joinedAt: Date | null;
  now: Date;
}

/**
 * 로그인한 회원의 이용 등급. PICK형을 구독 중이면 구독자, 아니면 가입일부터 `FREE_TRIAL_DAYS`일(가입한 날 포함)은 무료체험.
 * 정기결제 실패(`paymentFailed`)는 이용이 멈춘 구독이라 구독으로 보지 않음.
 */
export function resolveMemberLevel({
  subscriptions,
  joinedAt,
  now,
}: ResolveMemberLevelInput): Exclude<CreatorAccessLevel, "guest"> {
  const isPickSubscribed = subscriptions.some(
    (item) => item.type === "pick" && item.status !== "paymentFailed",
  );
  if (isPickSubscribed) return "subscribed";
  if (joinedAt === null) return "restricted";

  const trialEndsAt = new Date(
    joinedAt.getFullYear(),
    joinedAt.getMonth(),
    joinedAt.getDate() + FREE_TRIAL_DAYS,
  );
  return now < trialEndsAt ? "trial" : "restricted";
}
