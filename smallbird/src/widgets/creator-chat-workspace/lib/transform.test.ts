import { describe, expect, it } from "vitest";

import {
  creatorChatListSchema,
  creatorInquiryListSchema,
  creatorProposalListSchema,
  creatorTimelineSchema,
} from "../model/schema";
import {
  transformCreatorChatsToViewModels,
  transformCreatorTimeline,
} from "./transform";

const proposal = (proposalIdx: number, status: string) => ({
  proposalIdx,
  threadIdx: 1,
  campaignIdx: 7851,
  platformIdx: 1,
  platformId: "handle",
  nickname: "닉네임",
  status,
  awaitingResponseFrom: "ADVERTISER",
  amount: 10000,
});

const message = (overrides: Record<string, unknown>) => ({
  messageIdx: 1,
  threadIdx: 2390,
  body: "본문",
  userIdx: 5772,
  attachmentIdx: null,
  writeTime: "2026-12-02T10:14:43",
  readTime: null,
  modifyTime: null,
  deleteTime: null,
  identifier: "",
  isUserMessage: true,
  fileName: null,
  fileSize: null,
  fileType: null,
  auto: false,
  ...overrides,
});

describe("transformCreatorChatsToViewModels", () => {
  it("채팅 목록에 제안·크리에이터 문의 계정을 붙이고, 진행 단계를 배지로, 제안 없는(모집형) 채팅방은 뺀다", () => {
    const row = (
      threadIdx: number,
      proposalIdx: number | null,
      stage: string,
    ) => ({
      threadIdx,
      proposalIdx,
      campaignIdx: 7851,
      brandName: "반려다움",
      campaignName: "덴탈츄",
      stage,
      lastMessageAt: "2026-12-03T16:47:31",
      hasUnread: true,
    });
    const chats = transformCreatorChatsToViewModels(
      creatorChatListSchema.parse({
        list: [
          row(2390, 1, "PROPOSAL"),
          row(2391, 2, "ENDED"),
          row(2392, 3, "NEW_STAGE"),
          row(2393, null, "IN_PROGRESS"),
        ],
        hasMore: false,
      }),
      creatorProposalListSchema.parse({
        data: [
          proposal(1, "NEGOTIATING"),
          proposal(2, "PAID"),
          proposal(3, "PAID"),
        ],
      }),
      creatorInquiryListSchema.parse({
        list: [{ inquiryIdx: 2390, threadUserIdx: 5988 }],
      }),
    );
    expect(chats.map((chat) => chat.key)).toEqual(["1", "2", "3"]);
    expect(chats[0]).toMatchObject({
      brandName: "반려다움",
      campaignName: "덴탈츄",
      creatorThreadUserIdx: 5988,
      status: "negotiation",
      hasUnread: true,
      proposal: { status: "NEGOTIATING", awaitingResponseFrom: "ADVERTISER" },
    });
    expect(chats[1]).toMatchObject({
      status: "ended",
      creatorThreadUserIdx: null,
    });
    expect(chats[2]).toMatchObject({ status: null, rawStage: "NEW_STAGE" });
  });
});

describe("transformCreatorTimeline", () => {
  it("제안 카드는 카드로, 나머지는 말풍선으로 나누고 라운드가 가장 큰 카드를 지금 제안으로 둔다", () => {
    const items = transformCreatorTimeline(
      creatorTimelineSchema.parse({
        result: true,
        data: [
          message({ messageIdx: 1, body: "인사", auto: true }),
          message({
            messageIdx: 2,
            body: "캠페인 제안",
            refType: "PROPOSAL_OFFER",
            proposalRound: 0,
            proposalAmount: 10000,
            proposalProposedBy: "ADVERTISER",
            proposalAction: "SUPERSEDED",
          }),
          message({
            messageIdx: 3,
            isUserMessage: false,
            refType: "PROPOSAL_OFFER",
            proposalRound: 1,
            proposalAmount: 120000,
            proposalProposedBy: "INFLUENCER",
            proposalAction: "PROPOSED",
          }),
          message({ messageIdx: 4, isUserMessage: false, body: "답장" }),
        ],
      }),
    );
    expect(items.map((item) => item.kind)).toEqual([
      "message",
      "offer",
      "offer",
      "message",
    ]);
    expect(items[1]).toMatchObject({
      kind: "offer",
      isLatest: false,
      round: { round: 0, isFromCreator: false, amount: 10000 },
    });
    expect(items[2]).toMatchObject({
      kind: "offer",
      isLatest: true,
      round: { round: 1, isFromCreator: true, action: "PROPOSED" },
    });
    expect(items[3]).toMatchObject({
      kind: "message",
      message: { isMine: false, body: "답장" },
    });
  });

  it("수락·거절 카드는 보낸 쪽에 두고 메시지 종류를 넘긴다", () => {
    const card = (fields: Record<string, unknown>) =>
      message({
        refType: "PROPOSAL_OFFER",
        proposalRound: 1,
        proposalAmount: 1000,
        ...fields,
      });
    const items = transformCreatorTimeline(
      creatorTimelineSchema.parse({
        result: true,
        data: [
          // 크리에이터 재제안을 광고주가 수락.
          card({
            messageIdx: 1,
            messageType: "PROPOSAL_ACCEPTED",
            isUserMessage: true,
            proposalProposedBy: "INFLUENCER",
            proposalAction: "ACCEPTED",
          }),
          // 광고주 제안을 크리에이터가 거절.
          card({
            messageIdx: 2,
            messageType: "PROPOSAL_REJECTED",
            isUserMessage: false,
            proposalProposedBy: "ADVERTISER",
            proposalAction: "REJECTED",
          }),
        ],
      }),
    );
    expect(items[0]).toMatchObject({
      round: { isFromCreator: false, messageType: "PROPOSAL_ACCEPTED" },
    });
    expect(items[1]).toMatchObject({
      round: { isFromCreator: true, messageType: "PROPOSAL_REJECTED" },
    });
  });
});
