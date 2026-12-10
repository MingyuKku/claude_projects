import { describe, expect, it } from "vitest";

import { proposalMessagesSchema } from "../model/proposal-detail-schema";
import { transformProposalConversation } from "./transform-proposal-detail";

const message = (messageIdx: number, body: string, messageType?: string) => ({
  messageIdx,
  body,
  isUserMessage: true,
  messageType,
});

const ROUND = {
  round: 0,
  proposedBy: "ADVERTISER",
  amount: 10000,
  action: "PROPOSED",
};

const CARD = {
  campaignName: "캠페인",
  status: "PENDING",
  currentRound: 0,
  currentAmount: 10000,
};

function toBodies(given: {
  messages?: unknown[];
  proposalCard?: unknown;
  rounds?: unknown[];
}) {
  const response = proposalMessagesSchema.parse({
    messages: [
      message(1, "캠페인 제안", "PROPOSAL_INITIAL"),
      message(2, "안녕하세요"),
    ],
    ...given,
  });
  return transformProposalConversation(response).messages.map(
    (item) => item.body,
  );
}

describe("transformProposalConversation", () => {
  it("제안 카드가 있으면 최초 제안 메시지를 글로 보이지 않는다", () => {
    expect(toBodies({ proposalCard: CARD, rounds: [ROUND] })).toEqual([
      "안녕하세요",
    ]);
  });

  it("제안 카드가 있으면 재제안 메시지도 글로 보이지 않는다", () => {
    const messages = [
      message(1, "금액 재제안", "PROPOSAL_RENEGOTIATE"),
      message(2, "금액을 재제안했습니다."),
    ];

    expect(toBodies({ messages, proposalCard: CARD })).toEqual([
      "금액을 재제안했습니다.",
    ]);
  });

  it("카드 값이 온 제안·수락 메시지는 숨기지 않고 그 자리에 카드 값을 붙인다", () => {
    const card = (idx: number, body: string, type: string) => ({
      ...message(idx, body, type),
      refType: "PROPOSAL_OFFER",
      proposalRound: 0,
      proposalAmount: 100000,
      proposalProposedBy: "ADVERTISER",
      proposalAction: "ACCEPTED",
    });
    const { messages } = transformProposalConversation(
      proposalMessagesSchema.parse({
        messages: [
          card(1, "캠페인 제안", "PROPOSAL_INITIAL"),
          // 광고주 제안을 크리에이터가 수락한 카드.
          {
            ...card(2, "제안을 수락했습니다.", "PROPOSAL_ACCEPTED"),
            isUserMessage: false,
          },
        ],
        proposalCard: CARD,
      }),
    );
    expect(messages.map((item) => item.proposal?.messageType)).toEqual([
      "PROPOSAL_INITIAL",
      "PROPOSAL_ACCEPTED",
    ]);
    // 제안 카드는 제안한 쪽(광고주), 수락 카드는 보낸 쪽(크리에이터).
    expect(messages.map((item) => item.proposal?.isFromCreator)).toEqual([
      false,
      true,
    ]);
  });

  it("그릴 카드가 없으면 라운드 이력이 있어도 최초 제안 메시지를 남긴다", () => {
    expect(toBodies({ rounds: [ROUND] })).toEqual([
      "캠페인 제안",
      "안녕하세요",
    ]);
  });

  it("원고 제출(원본)·직권 수정 완료(수정본) 메시지는 refId가 있을 때만 원고 카드 값을 붙인다", () => {
    const response = proposalMessagesSchema.parse({
      messages: [
        {
          ...message(1, "원고를 제출했습니다", "MANUSCRIPT_SUBMIT"),
          refId: 5905,
          manuscriptTitle: "1회차 원고",
        },
        message(2, "예전 제출", "MANUSCRIPT_SUBMIT"),
        {
          ...message(3, "원고 수정이 완료되었습니다.", "REVISION_REQUEST"),
          refId: 5906,
          manuscriptTitle: "1회차 원고",
        },
      ],
    });

    expect(
      transformProposalConversation(response).messages.map(
        (item) => item.manuscript,
      ),
    ).toEqual([
      { manuscriptMapId: 5905, title: "1회차 원고", version: "ORIGINAL" },
      null,
      { manuscriptMapId: 5906, title: "1회차 원고", version: "CLIENT_EDIT" },
    ]);
  });
});
