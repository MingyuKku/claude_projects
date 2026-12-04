import { isProposalStatus } from "@/entities/campaign-progress";
import { transformInquiryMessagesToViewModels } from "@/entities/inquiry";

import type {
  CreatorChatList,
  CreatorInquiryList,
  CreatorProposalList,
  CreatorTimeline,
} from "../model/schema";
import type {
  CreatorChatStatus,
  CreatorChatViewModel,
  CreatorTimelineItem,
} from "../model/types";

const STATUS_BY_STAGE: Record<string, CreatorChatStatus> = {
  PROPOSAL: "negotiation",
  IN_PROGRESS: "inProgress",
  MANUSCRIPT_CONFIRM: "contentConfirm",
  ENDED: "ended",
};

const PROPOSAL_OFFER = "PROPOSAL_OFFER";

function toDate(value: string | null) {
  if (!value) return null;
  const date = new Date(value.replace(" ", "T"));
  return Number.isNaN(date.getTime()) ? null : date;
}

/**
 * 채팅 목록에 매칭 채팅함의 제안(상태·차례·프로필)과 크리에이터 문의 계정을 붙임. 제안이 없는 채팅방(모집형)은 뺌.
 */
export function transformCreatorChatsToViewModels(
  chats: CreatorChatList,
  proposals: CreatorProposalList,
  inquiries: CreatorInquiryList,
): CreatorChatViewModel[] {
  const proposalByIdx = new Map(
    proposals.data.map((proposal) => [proposal.proposalIdx, proposal]),
  );
  const creatorByThread = new Map(
    inquiries.list.map((inquiry) => [
      inquiry.inquiryIdx,
      inquiry.threadUserIdx,
    ]),
  );
  return chats.list.flatMap((chat) => {
    const proposal =
      chat.proposalIdx === null
        ? undefined
        : proposalByIdx.get(chat.proposalIdx);
    if (!proposal) return [];
    return {
      key: String(proposal.proposalIdx),
      proposal: {
        proposalIdx: proposal.proposalIdx,
        platformIdx: proposal.platformIdx,
        handle: proposal.platformId,
        nickname: proposal.nickname,
        profileImageUrl: proposal.profileImageUrl,
        status: isProposalStatus(proposal.status) ? proposal.status : null,
        rawStatus: proposal.status,
        awaitingResponseFrom: proposal.awaitingResponseFrom,
        amount: proposal.amount,
        responseDeadline: proposal.responseDeadline,
        lastMessageAt: proposal.lastMessageAt,
      },
      threadIdx: chat.threadIdx,
      campaignIdx: chat.campaignIdx,
      brandName: chat.brandName,
      campaignName: chat.campaignName,
      creatorThreadUserIdx: creatorByThread.get(chat.threadIdx) ?? null,
      status: STATUS_BY_STAGE[chat.stage] ?? null,
      rawStage: chat.stage,
      lastMessageAt: toDate(chat.lastMessageAt),
      hasUnread: chat.hasUnread,
    };
  });
}

/**
 * 타임라인을 말풍선과 제안 카드로 나눔. 종료된 스레드에 메시지를 보내면 서버가 새 스레드를 열어 이어 가므로 스레드로
 * 거르지 않고 이 캠페인·크리에이터의 대화를 모두 보임. 카드는 라운드가 가장 큰 것이 지금 제안.
 */
export function transformCreatorTimeline(
  timeline: CreatorTimeline,
): CreatorTimelineItem[] {
  const rows = timeline.data;
  const messages = transformInquiryMessagesToViewModels(rows);
  const lastRound = Math.max(
    -1,
    ...rows.flatMap((row) =>
      row.refType === PROPOSAL_OFFER && row.proposalRound !== null
        ? [row.proposalRound]
        : [],
    ),
  );
  return rows.map((row, index) => {
    const message = messages[index]!;
    const key = `${row.messageIdx ?? row.writeTime ?? "n"}-${index}`;
    if (row.refType !== PROPOSAL_OFFER || row.proposalRound === null)
      return { kind: "message", key, message };
    return {
      kind: "offer",
      key,
      isLatest: row.proposalRound === lastRound,
      round: {
        round: row.proposalRound,
        isFromCreator: row.proposalProposedBy === "INFLUENCER",
        amount: row.proposalAmount ?? 0,
        groupBuyFeeRate: row.proposalGroupBuyFeeRate,
        uploadScheduleStart: row.proposalUploadScheduleStart,
        uploadScheduleEnd: row.proposalUploadScheduleEnd,
        action: row.proposalAction ?? "",
        sentAt: row.writeTime,
      },
    };
  });
}
