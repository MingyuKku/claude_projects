import type { CreatorChatStatus } from "./types";
import type { ChatListBadge } from "@/shared/components/chat-list";

/** 필터 옵션 순서는 시안을 따름(제안·협상 → 매칭 완료 → 원고 컨펌 → 캠페인 완료). */
export const CHAT_STAGES = [
  "PROPOSAL",
  "IN_PROGRESS",
  "MANUSCRIPT_CONFIRM",
  "ENDED",
] as const;

/** 서버 진행 단계(`GET /creator-chat`의 `stage`). */
export type CreatorChatStage = (typeof CHAT_STAGES)[number];

export const STATUS_BY_STAGE = {
  PROPOSAL: "negotiation",
  IN_PROGRESS: "inProgress",
  MANUSCRIPT_CONFIRM: "contentConfirm",
  ENDED: "ended",
} satisfies Record<CreatorChatStage, CreatorChatStatus>;

export function isCreatorChatStage(
  value: string | null,
): value is CreatorChatStage {
  return CHAT_STAGES.some((stage) => stage === value);
}

export const STATUS_BADGE_VARIANT = {
  negotiation: "green",
  inProgress: "blue",
  contentConfirm: "yellow",
  ended: "gray",
} satisfies Record<CreatorChatStatus, ChatListBadge["variant"]>;

// 노랑 배지는 앱 전체가 v4 팔레트(yellow-200/600)로 그리는데 시안은 v3 값이라, 이 화면에서만 시안 색으로 덮음
// (사용자 12-04: 앱 전체 공통 부품은 크리에이터 매칭 화면에서만 맞춤). 시안 배지 fill #FEF08A·글자 #CA8A04
// (크리에이터 채팅 14104:218298 목록·머리글 "원고 컨펌"). 프로젝트 토큰에 같은 값이 없어 임의 값으로 둠.
export const STATUS_BADGE_CLASS_NAME: Partial<
  Record<CreatorChatStatus, string>
> = { contentConfirm: "bg-[#fef08a] text-[#ca8a04]" };

/** 목록 검색어 주소 쿼리. */
export const KEYWORD_PARAM = "q";

/** 진행 유형 필터 주소 쿼리(서버 `stage` 값). */
export const STAGE_PARAM = "stage";

/** 캠페인 필터 주소 쿼리(`campaignIdx`). */
export const CAMPAIGN_PARAM = "campaign";
