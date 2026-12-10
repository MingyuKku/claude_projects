import type {
  CampaignProposal,
  ProposalRound,
} from "@/entities/campaign-progress";
import type { InquiryMessageViewModel } from "@/entities/inquiry";

/** 목록 배지 상태(서버 진행 단계). */
export type CreatorChatStatus =
  "negotiation" | "inProgress" | "contentConfirm" | "ended";

export interface CreatorChatViewModel {
  /** 주소의 채팅방 번호(proposalIdx). */
  key: string;
  proposal: CampaignProposal;
  threadIdx: number;
  campaignIdx: number;
  brandName: string | null;
  campaignName: string | null;
  /** 크리에이터의 문의 계정 번호. 대화·Firestore 구독에 씀. 문의 목록에서 못 찾으면 null. */
  creatorThreadUserIdx: number | null;
  /** 모르는 진행 단계면 null(서버 값 `rawStage`를 그대로 보임). */
  status: CreatorChatStatus | null;
  rawStage: string;
  lastMessageAt: Date | null;
  hasUnread: boolean;
}

/** 필터 선택지의 캠페인. `GET /creator-chat/campaigns`로 받은, 채팅이 있는 캠페인. */
export interface CreatorChatCampaign {
  campaignIdx: number;
  name: string | null;
}

export type CreatorTimelineItem =
  | { kind: "message"; key: string; message: InquiryMessageViewModel }
  | { kind: "offer"; key: string; round: ProposalRound; isLatest: boolean };
