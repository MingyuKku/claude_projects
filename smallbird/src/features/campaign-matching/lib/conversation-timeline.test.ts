import { buildTimeline } from "./conversation-timeline";

import type {
  ProposalMessage,
  ProposalRound,
} from "@/entities/campaign-progress";

const message = (key: string, writtenAt: string | null): ProposalMessage => ({
  key,
  messageIdx: null,
  body: key,
  isMine: false,
  writtenAt,
  attachment: null,
  manuscript: null,
  proposal: null,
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
  messageType: null,
});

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

describe("buildTimeline 카드 메시지", () => {
  it("카드 메시지가 있으면 그 자리에 카드를 하나씩 두고 라운드 목록은 쓰지 않는다", () => {
    const card = (key: string, messageType: string) => ({
      ...message(key, "2026-12-08T15:43:22"),
      proposal: {
        ...round(0, "2026-12-08T15:43:22", false, "ACCEPTED"),
        messageType,
      },
    });
    const items = buildTimeline(
      [
        card("a", "PROPOSAL_INITIAL"),
        message("b", "2026-12-08T15:43:22"),
        card("c", "PROPOSAL_ACCEPTED"),
      ],
      [round(0, "2026-12-08T15:43:22", false, "ACCEPTED")],
    );
    expect(items.map((item) => item.key)).toEqual(["r-a", "m-b", "r-c"]);
    expect(
      items.filter((item) => item.kind === "round" && item.isLatest),
    ).toHaveLength(2);
  });

  it("제안 카드 메시지가 없는 라운드는 라운드 목록에서 채우고, 마지막 라운드를 지금으로 본다", () => {
    const items = buildTimeline(
      [
        {
          ...message("a", "2026-12-01T10:00:00"),
          proposal: {
            ...round(0, "2026-12-01T10:00:00", false),
            messageType: "PROPOSAL_INITIAL",
          },
        },
        message("b", "2026-12-01T12:00:00"),
      ],
      [
        round(0, "2026-12-01T10:00:00", false),
        round(1, "2026-12-01T11:00:00", true, "PROPOSED"),
      ],
    );
    expect(items.map((item) => item.key)).toEqual(["r-a", "r-1", "m-b"]);
    expect(
      items.filter((item) => item.kind === "round" && item.isLatest),
    ).toHaveLength(1);
  });
});
