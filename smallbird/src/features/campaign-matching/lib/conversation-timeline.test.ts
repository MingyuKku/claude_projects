import { buildTimeline, toRoundStatus } from "./conversation-timeline";

import type {
  ProposalMessage,
  ProposalOffer,
  ProposalRound,
} from "@/entities/campaign-progress";

const message = (key: string, writtenAt: string | null): ProposalMessage => ({
  key,
  messageIdx: null,
  body: key,
  isMine: false,
  writtenAt,
  attachment: null,
});

const round = (
  value: number,
  sentAt: string | null,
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
  sentAt,
});

const offer = { status: "NEGOTIATING" } as ProposalOffer;

describe("buildTimeline", () => {
  it("라운드 카드를 보낸 시각 자리에 끼우고, 시각이 같으면 메시지 뒤, 모르면 맨 뒤", () => {
    const items = buildTimeline(
      [
        message("a", "2026-12-01T10:00:00"),
        message("b", "2026-12-01T12:00:00"),
      ],
      [
        round(0, "2026-12-01T10:00:00", false),
        round(1, "2026-12-01T11:00:00", true),
        round(2, null, false, "PROPOSED"),
      ],
    );
    expect(items.map((item) => item.key)).toEqual([
      "m-a",
      "r-0",
      "r-1",
      "m-b",
      "r-2",
    ]);
    expect(
      items.filter((item) => item.kind === "round" && item.isLatest),
    ).toHaveLength(1);
  });
});

describe("toRoundStatus", () => {
  it("결과가 있으면 그대로, 지난 제안은 보낸 쪽으로 배지를 정함", () => {
    expect(toRoundStatus(round(1, null, true, "REJECTED"), offer)).toBe(
      "REJECTED",
    );
    expect(toRoundStatus(round(1, null, true, "EXPIRED"), offer)).toBe(
      "EXPIRED",
    );
    expect(toRoundStatus(round(1, null, true, "ACCEPTED"), offer)).toBe(
      "ACCEPTED",
    );
    expect(
      toRoundStatus(round(1, null, true, "ACCEPTED"), {
        ...offer,
        status: "PAID",
      }),
    ).toBe("PAID");
    expect(toRoundStatus(round(1, null, true), offer)).toBe("NEGOTIATING");
    expect(toRoundStatus(round(0, null, false), offer)).toBe("PROPOSED");
  });
});
