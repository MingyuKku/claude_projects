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

  it("그릴 카드가 없으면 라운드 이력이 있어도 최초 제안 메시지를 남긴다", () => {
    expect(toBodies({ rounds: [ROUND] })).toEqual([
      "캠페인 제안",
      "안녕하세요",
    ]);
  });
});
