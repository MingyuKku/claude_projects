import type { CreatorChatStatus } from "./types";
import type { ChatListBadge } from "@/shared/components/chat-list";

export const STATUS_BADGE_VARIANT = {
  negotiation: "green",
  inProgress: "blue",
  contentConfirm: "yellow",
  ended: "gray",
} satisfies Record<CreatorChatStatus, ChatListBadge["variant"]>;

/** 목록 검색어 주소 쿼리. */
export const KEYWORD_PARAM = "q";
