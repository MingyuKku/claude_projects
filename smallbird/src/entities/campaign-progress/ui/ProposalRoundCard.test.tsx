import { render, screen } from "@testing-library/react";

import { ProposalRoundCard } from "./ProposalRoundCard";

import type { CampaignProposal, ProposalOffer, ProposalRound } from "../index";

const OFFER: ProposalOffer = {
  campaignName: "반려다움 캠페인",
  campaignType: "PICK_브랜드형",
  status: "PAID",
  round: 1,
  amount: 130000,
  groupBuyFeeRate: null,
  uploadScheduleStart: null,
  uploadScheduleEnd: null,
  remainingRenegotiations: 1,
};

const round = (value: Partial<ProposalRound>): ProposalRound => ({
  round: 0,
  isFromCreator: false,
  amount: 100000,
  groupBuyFeeRate: null,
  uploadScheduleStart: null,
  uploadScheduleEnd: null,
  action: "SUPERSEDED",
  sentAt: null,
  messageType: null,
  ...value,
});

const PROPOSAL: CampaignProposal = {
  proposalIdx: 9,
  threadIdx: 2419,
  platformIdx: 1,
  handle: "haru",
  nickname: null,
  profileImageUrl: null,
  status: "PAID",
  rawStatus: "PAID",
  awaitingResponseFrom: null,
  amount: 130000,
  responseDeadline: null,
  lastMessageAt: null,
};

describe("ProposalRoundCard", () => {
  it("지금 라운드는 제안 상태로 배지를 정하고 버튼을 붙인다", () => {
    render(
      <ProposalRoundCard
        round={round({ round: 1, amount: 140000 })}
        offer={{ ...OFFER, groupBuyFeeRate: 10 }}
        isLatest
        proposal={PROPOSAL}
        size="md"
        actions={<button type="button">수락</button>}
      />,
    );

    // 라운드 결과(SUPERSEDED)가 아니라 제안 상태(PAID)로, 금액은 라운드 값으로.
    expect(screen.getByText("매칭 완료")).toBeInTheDocument();
    expect(screen.getByText("140,000원")).toBeInTheDocument();
    // 라운드에 수수료가 없으면 지금 카드 값.
    expect(screen.getByText("10")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "수락" })).toBeInTheDocument();
  });

  it("지난 라운드는 라운드 결과로 배지를 정하고 버튼을 붙이지 않는다", () => {
    const { container } = render(
      <ProposalRoundCard
        round={round({ isFromCreator: true, amount: 150000 })}
        offer={OFFER}
        isLatest={false}
        proposal={PROPOSAL}
        size="md"
        actions={<button type="button">수락</button>}
      />,
    );

    expect(screen.getByText("재협상 요청")).toBeInTheDocument();
    expect(screen.getByText("150,000원")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "수락" })).toBeNull();
    // 크리에이터가 보낸 라운드는 왼쪽.
    expect(container.firstElementChild).toHaveClass("justify-start");
  });

  it("지난 라운드가 수락됐으면 결제가 끝난 제안은 매칭 완료로 보인다", () => {
    render(
      <ProposalRoundCard
        round={round({ action: "ACCEPTED" })}
        offer={OFFER}
        isLatest={false}
        size="md"
      />,
    );

    expect(screen.getByText("매칭 완료")).toBeInTheDocument();
  });

  it("라운드가 하나라도 제안 카드는 캠페인 제안으로 남고, 수락 카드가 매칭 완료를 보인다", () => {
    const accepted = { action: "ACCEPTED", round: 0 };
    render(
      <>
        <ProposalRoundCard
          round={round({ ...accepted, messageType: "PROPOSAL_INITIAL" })}
          offer={OFFER}
          isLatest
          proposal={PROPOSAL}
          size="md"
          actions={<button type="button">수락</button>}
        />
        <ProposalRoundCard
          round={round({
            ...accepted,
            messageType: "PROPOSAL_ACCEPTED",
            isFromCreator: true,
          })}
          offer={OFFER}
          isLatest
          proposal={PROPOSAL}
          size="md"
          actions={<button type="button">수락</button>}
        />
      </>,
    );
    const [offerCard, acceptCard] = screen.getAllByRole("article");
    expect(offerCard).toHaveTextContent("캠페인 제안");
    expect(acceptCard).toHaveTextContent("매칭 완료");
    expect(screen.queryByRole("button", { name: "수락" })).toBeNull();
  });

  it("답을 기다리는 지금 제안 카드에만 버튼을 붙인다", () => {
    render(
      <ProposalRoundCard
        round={round({
          round: 1,
          action: "PROPOSED",
          isFromCreator: true,
          messageType: "PROPOSAL_RENEGOTIATE",
        })}
        offer={{ ...OFFER, status: "NEGOTIATING" }}
        isLatest
        size="md"
        actions={<button type="button">수락</button>}
      />,
    );
    expect(screen.getByRole("button", { name: "수락" })).toBeInTheDocument();
  });
});
