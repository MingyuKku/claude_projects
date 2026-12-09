import { describe, expect, it } from "vitest";

import { toRoundStatus } from "./round-status";

import type { ProposalOffer, ProposalRound } from "../model/proposal-detail";

const round = (
  value: number,
  isFromCreator: boolean,
  action = "SUPERSEDED",
): ProposalRound => ({
  round: value,
  isFromCreator,
  amount: 1000 * (value + 1),
  groupBuyFeeRate: null,
  uploadScheduleStart: null,
  uploadScheduleEnd: null,
  action,
  sentAt: null,
  messageType: null,
});

const offer = { status: "NEGOTIATING" } as ProposalOffer;

describe("toRoundStatus", () => {
  it("결과가 있으면 그대로, 지난 제안은 보낸 쪽으로 배지를 정함", () => {
    expect(toRoundStatus(round(1, true, "REJECTED"), offer)).toBe("REJECTED");
    expect(toRoundStatus(round(1, true, "EXPIRED"), offer)).toBe("EXPIRED");
    expect(toRoundStatus(round(1, true, "ACCEPTED"), offer)).toBe("ACCEPTED");
    expect(
      toRoundStatus(round(1, true, "ACCEPTED"), {
        ...offer,
        status: "PAID",
      }),
    ).toBe("PAID");
    expect(toRoundStatus(round(1, true), offer)).toBe("NEGOTIATING");
    expect(toRoundStatus(round(0, false), offer)).toBe("PROPOSED");
  });

  it("카드 메시지면 종류로 정함: 거절 카드는 거절, 제안 카드는 만료만 반영하고 결과가 나도 보낸 때 배지", () => {
    const card = (
      messageType: string,
      action: string,
      isFromCreator = false,
    ) => ({
      ...round(1, isFromCreator, action),
      messageType,
    });
    expect(toRoundStatus(card("PROPOSAL_REJECTED", "REJECTED"), offer)).toBe(
      "REJECTED",
    );
    expect(toRoundStatus(card("PROPOSAL_ACCEPTED", "ACCEPTED"), offer)).toBe(
      "ACCEPTED",
    );
    expect(
      toRoundStatus(card("PROPOSAL_ACCEPTED", "ACCEPTED"), {
        ...offer,
        status: "PAID",
      }),
    ).toBe("PAID");
    expect(toRoundStatus(card("PROPOSAL_INITIAL", "EXPIRED"), offer)).toBe(
      "EXPIRED",
    );
    expect(toRoundStatus(card("PROPOSAL_INITIAL", "REJECTED"), offer)).toBe(
      "PROPOSED",
    );
    expect(
      toRoundStatus(card("PROPOSAL_RENEGOTIATE", "ACCEPTED", true), offer),
    ).toBe("NEGOTIATING");
  });
});
