import { describe, expect, it } from "vitest";

import { groupWithProposals } from "./group-with-proposals";

import type { ManuscriptMessage } from "@/entities/campaign-progress";

const base: ManuscriptMessage = {
  messageIdx: 1,
  body: "캠페인 제안",
  writeTime: "2026-12-01T10:00:00",
  isMine: true,
  senderName: "a",
  attachment: null,
  submission: null,
  proposal: null,
};

describe("groupWithProposals", () => {
  it("제안 뒤 같은 쪽 첨부가 이어져도 제안은 따로 남는다", () => {
    const proposal = {
      ...base,
      proposal: {
        round: 0,
        isFromCreator: false,
        amount: 100000,
        groupBuyFeeRate: null,
        uploadScheduleStart: null,
        uploadScheduleEnd: null,
        action: "ACCEPTED",
        sentAt: null,
        messageType: "PROPOSAL_INITIAL",
      },
    };
    const file = {
      ...base,
      messageIdx: 2,
      body: "https://cdn.example/a.pdf",
      attachment: {
        attachmentIdx: 9,
        fileName: "a.pdf",
        fileSize: 1,
        fileType: "application/pdf",
      },
    };
    const groups = groupWithProposals([proposal, file]);
    expect(groups[0]).toEqual({ type: "message", message: proposal });
    expect(groups[1]?.type).toBe("files");
  });
});
