import { render, screen, waitFor } from "@testing-library/react";
import { SWRConfig } from "swr";

import { serverApiV3 } from "@/shared/api";

import { BuyerConversation } from "./BuyerConversation";

import type { BuyerInquiryViewModel } from "@/entities/inquiry";

const firestore = vi.hoisted(() => ({
  data: undefined as unknown,
  doc: vi.fn(() => ({})),
}));
vi.mock("@/shared/api", async (importOriginal) => {
  const actual = await importOriginal<Record<string, unknown>>();
  return {
    ...actual,
    getFirestoreDb: async () => ({}),
    serverApiV3: { get: vi.fn() },
  };
});
vi.mock("firebase/firestore", () => ({
  doc: firestore.doc,
  // 구독하자마자 상담 문서를 한 번 줌. 문서가 없으면(undefined) 없는 문서로 알림.
  onSnapshot: (
    _ref: unknown,
    next: (snapshot: { exists: () => boolean; data: () => unknown }) => void,
  ) => {
    next({
      exists: () => firestore.data !== undefined,
      data: () => firestore.data,
    });
    return () => {};
  },
}));

const inquiry: BuyerInquiryViewModel = {
  key: "creator-501",
  inquiryIdx: 501,
  source: "creator",
  status: "done",
  campaignIdx: 10,
  orderNumber: null,
  writerName: "이예형",
  body: "마지막",
  writeTime: new Date("2026-10-01T10:05"),
  threadUserIdx: 77,
  userIdx: null,
  sequence: 1318,
  preview: "마지막",
  lastActivityAt: new Date("2026-10-01T10:05"),
  hasUnread: false,
  brandName: null,
  campaignName: null,
  shopName: null,
  creatorNickname: null,
};

const restMessage = (
  messageIdx: number,
  body: string,
  userIdx: number,
  writeTime: string,
) => ({
  messageIdx,
  threadIdx: 501,
  body,
  userIdx,
  sequence: null,
  attachmentIdx: null,
  writeTime,
  readTime: null,
  modifyTime: null,
  deleteTime: null,
  identifier: userIdx === 77 ? "yylee0" : "mgkang",
  isUserMessage: userIdx !== 77,
  fileName: null,
  fileSize: null,
  fileType: null,
  auto: false,
});

const consultationMessage = (
  created: string,
  body: string,
  kind: "auto" | "requester" | "responder",
) => ({
  auto: kind === "auto",
  attachmentIdx: null,
  identifier: null,
  isUserMessage: kind === "auto" ? false : kind === "requester",
  body,
  created: `2026-10-01 ${created}`,
});

function mockThread(finishTime: string | null = "2026-10-01T10:03:16") {
  vi.mocked(serverApiV3.get).mockResolvedValue({
    result: true,
    data: [
      {
        threadIdx: 501,
        sequence: 1318,
        viewing: null,
        toUserIdx: 1,
        fmUserIdx: 77,
        campaignIdx: 10,
        finishTime,
        created: "2026-10-01T10:00:00",
        boardType: false,
        status: "ANSWERED",
        messages: [
          restMessage(1, "안녕 광고주야", 77, "2026-10-01T10:00:00"),
          restMessage(2, "안녕하세요 광고주입니다", 1, "2026-10-01T10:00:46"),
        ],
      },
    ],
  });
}

function renderConversation(target: BuyerInquiryViewModel) {
  render(
    <SWRConfig value={{ provider: () => new Map() }}>
      <BuyerConversation inquiry={target} />
    </SWRConfig>,
  );
}

const STARTED = "실시간 상담이 시작되었습니다.";
const ENDED = "실시간 상담이 종료되었습니다.";

beforeEach(() => {
  vi.mocked(serverApiV3.get).mockReset();
  mockThread();
  firestore.data = {
    sequence: 1318,
    threadIdx: 501,
    messages: [
      consultationMessage("10:00:00", "안녕 광고주야", "requester"),
      consultationMessage("10:00:20", "실시간 상담을 요청했습니다.", "auto"),
      consultationMessage("10:00:46", "안녕하세요 광고주입니다", "responder"),
      // 서버가 종료 때 남기는 안내(REST에는 오지 않음)
      consultationMessage("10:03:16", "상담이 종료되었습니다.", "auto"),
    ],
  };
});

describe("구매자·크리에이터 문의 대화의 실시간 시작·종료 줄", () => {
  it("연결 첫 응답 앞에 시작 줄, 종료 안내 자리에 종료 줄을 한 번씩 그린다", async () => {
    renderConversation(inquiry);
    expect(await screen.findByText(STARTED)).toBeInTheDocument();
    expect(screen.getByText(ENDED)).toBeInTheDocument();
    const order = screen
      .getAllByText(
        /안녕 광고주야|실시간 상담이 시작되었습니다|안녕하세요 광고주입니다|실시간 상담이 종료되었습니다/,
      )
      .map((element) => element.textContent);
    expect(order).toEqual([
      "안녕 광고주야",
      STARTED,
      "안녕하세요 광고주입니다",
      ENDED,
    ]);
  });

  it("종료 안내가 없는 진행 중 상담은 시작 줄만 그린다", async () => {
    mockThread(null);
    firestore.data = {
      sequence: 1318,
      threadIdx: 501,
      matchRequestedAt: "2026-10-01 10:00:20",
      acceptedAt: "2026-10-01 10:00:46",
      messages: [
        consultationMessage("10:00:20", "실시간 상담을 요청했습니다.", "auto"),
        consultationMessage("10:00:46", "안녕하세요 광고주입니다", "responder"),
      ],
    };
    renderConversation(inquiry);
    expect(await screen.findByText(STARTED)).toBeInTheDocument();
    expect(screen.queryByText(ENDED)).not.toBeInTheDocument();
  });

  it("서버의 종료 안내가 없어도 스레드가 끝났으면 그 시각에 종료 줄을 한 번 그린다", async () => {
    firestore.data = {
      sequence: 1318,
      threadIdx: 501,
      messages: [
        consultationMessage("10:00:00", "안녕 광고주야", "requester"),
        consultationMessage("10:00:20", "실시간 상담을 요청했습니다.", "auto"),
        consultationMessage("10:00:46", "안녕하세요 광고주입니다", "responder"),
      ],
    };
    renderConversation(inquiry);
    expect(await screen.findByText(STARTED)).toBeInTheDocument();
    expect(screen.getAllByText(ENDED)).toHaveLength(1);
  });

  it("연결되지 않은 요청(시작 줄 없음)은 스레드가 끝나도 종료 줄을 그리지 않는다", async () => {
    firestore.data = {
      sequence: 1318,
      threadIdx: 501,
      messages: [
        consultationMessage("10:00:00", "안녕 광고주야", "requester"),
        consultationMessage("10:00:20", "실시간 상담을 요청했습니다.", "auto"),
      ],
    };
    renderConversation(inquiry);
    expect(
      await screen.findByText("안녕하세요 광고주입니다"),
    ).toBeInTheDocument();
    expect(screen.queryByText(ENDED)).not.toBeInTheDocument();
  });

  it("상담 문서가 없으면 줄 없이 REST 대화만 보인다", async () => {
    firestore.data = undefined;
    vi.spyOn(console, "error").mockImplementation(() => {});
    renderConversation(inquiry);
    expect(
      await screen.findByText("안녕하세요 광고주입니다"),
    ).toBeInTheDocument();
    expect(screen.queryByText(STARTED)).not.toBeInTheDocument();
    expect(screen.queryByText(ENDED)).not.toBeInTheDocument();
  });

  it("구매자(마켓) 문의 대화에도 같은 시작·종료 줄을 그린다", async () => {
    renderConversation({
      ...inquiry,
      key: "purchaser-501",
      source: "purchaser",
    });
    expect(await screen.findByText(STARTED)).toBeInTheDocument();
    expect(screen.getByText(ENDED)).toBeInTheDocument();
  });
});

describe("상대 메시지의 프로필 이미지", () => {
  const PROFILE = "https://img.test/profile.png";

  beforeEach(() => {
    // Radix Avatar는 이미지를 불러온 뒤에야 <img>를 그려서, jsdom에서는 이미 불러온 이미지로 처리함.
    vi.stubGlobal(
      "Image",
      class {
        complete = true;
        naturalWidth = 10;
        src = "";
        crossOrigin: string | null = null;
        referrerPolicy = "";
        addEventListener() {}
        removeEventListener() {}
      },
    );
    firestore.data = undefined;
    vi.spyOn(console, "error").mockImplementation(() => {});
    const thread = {
      result: true,
      data: [
        {
          threadIdx: 501,
          sequence: 1318,
          viewing: null,
          toUserIdx: 1,
          fmUserIdx: 77,
          campaignIdx: 10,
          finishTime: null,
          created: "2026-10-01T10:00:00",
          boardType: true,
          status: "WAITING",
          messages: [
            restMessage(1, "텍스트만", 77, "2026-10-01T10:00:00"),
            restMessage(2, "파일과 함께", 77, "2026-10-01T10:01:00"),
            {
              ...restMessage(
                3,
                "https://image.bigbird.co/sample.pptx",
                77,
                "2026-10-01T10:01:05",
              ),
              attachmentIdx: 9,
              fileName: "sample.pptx",
              fileSize: 1600,
            },
          ],
        },
      ],
    };
    vi.mocked(serverApiV3.get).mockImplementation(async (url: string) =>
      url.startsWith("/help/user/")
        ? {
            result: true,
            data: { nickname: null, id: null, profileImage: PROFILE },
          }
        : thread,
    );
  });

  afterEach(() => vi.unstubAllGlobals());

  it("텍스트만 보낸 메시지와 파일이 붙은 메시지 모두 같은 프로필 이미지를 쓴다", async () => {
    renderConversation(inquiry);
    expect(await screen.findByText("파일과 함께")).toBeInTheDocument();
    await waitFor(() =>
      expect(document.querySelectorAll(`img[src="${PROFILE}"]`)).toHaveLength(
        2,
      ),
    );
  });
});

describe("크리에이터 문의 대화의 원고·제안 카드", () => {
  it("원고 카드는 내려받기만 있고, 제안 카드는 결정 버튼 없이 보인다", async () => {
    firestore.data = undefined;
    vi.mocked(serverApiV3.get).mockResolvedValue({
      result: true,
      data: [
        {
          threadIdx: 501,
          sequence: 1318,
          viewing: null,
          toUserIdx: 1,
          fmUserIdx: 77,
          campaignIdx: 10,
          finishTime: null,
          created: "2026-10-01T10:00:00",
          boardType: true,
          status: "ANSWERED",
          messages: [
            {
              ...restMessage(1, "제안을 보냈습니다", 1, "2026-10-01T10:00:00"),
              messageType: "PROPOSAL_INITIAL",
              refType: "PROPOSAL_OFFER",
              proposalRound: 0,
              proposalAmount: 300000,
              proposalProposedBy: "CLIENT",
              proposalAction: "ACCEPTED",
            },
            {
              ...restMessage(
                2,
                "원고를 제출했습니다",
                77,
                "2026-10-02T10:00:00",
              ),
              messageType: "MANUSCRIPT_SUBMIT",
              refType: "MANUSCRIPT_MAP",
              refId: 5801,
              manuscriptTitle: "1회차 원고",
            },
          ],
        },
      ],
    });
    renderConversation({ ...inquiry, campaignName: "반려다움 캠페인" });

    expect(await screen.findByText("1회차 원고")).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "원고 내려받기" }),
    ).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /원고 승인/ })).toBeNull();
    expect(screen.queryByRole("button", { name: /수정/ })).toBeNull();
    expect(screen.getByText("반려다움 캠페인")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /수락|거절/ })).toBeNull();
  });

  it("제안 카드와 수락 카드를 한 장씩 보이고, 제안 카드는 캠페인 제안·결제가 끝난 수락 카드는 매칭 완료다", async () => {
    firestore.data = undefined;
    const thread = {
      result: true,
      data: [
        {
          threadIdx: 501,
          sequence: 1318,
          viewing: null,
          toUserIdx: 1,
          fmUserIdx: 77,
          campaignIdx: 10,
          finishTime: null,
          created: "2026-10-01T10:00:00",
          boardType: true,
          status: "WAITING",
          messages: [
            {
              ...restMessage(1, "캠페인 제안", 1, "2026-10-01T10:00:00"),
              auto: true,
              messageType: "PROPOSAL_INITIAL",
              refType: "PROPOSAL_OFFER",
              proposalRound: 0,
              proposalAmount: 10000,
              proposalProposedBy: "ADVERTISER",
              proposalAction: "ACCEPTED",
            },
            // 카드 값 없는 일반 자동 메시지도 크리에이터 문의에서는 보임.
            {
              ...restMessage(3, "자동 안내", 77, "2026-10-01T10:00:30"),
              auto: true,
            },
            {
              ...restMessage(
                2,
                "제안을 수락했습니다.",
                77,
                "2026-10-01T10:01:00",
              ),
              auto: true,
              messageType: "PROPOSAL_ACCEPTED",
              refType: "PROPOSAL_OFFER",
              proposalRound: 0,
              proposalAmount: 10000,
              proposalProposedBy: "ADVERTISER",
              proposalAction: "ACCEPTED",
            },
          ],
        },
      ],
    };
    const proposals = {
      result: true,
      data: [
        {
          proposalIdx: 9,
          threadIdx: 501,
          platformIdx: 1,
          platformId: "haru",
          status: "PAID",
          amount: 10000,
        },
      ],
    };
    vi.mocked(serverApiV3.get).mockImplementation(async (url: string) => {
      if (url === "/matching/influencer/proposal") return proposals;
      if (url.startsWith("/matching/")) throw new Error("대화 없음");
      if (url.startsWith("/help/thread/campaign/"))
        return { result: true, campaignType: "구매평 체험단" };
      return thread;
    });
    renderConversation(inquiry);

    expect(await screen.findByText("매칭 완료")).toBeInTheDocument();
    expect(screen.getByText("자동 안내")).toBeInTheDocument();
    const [offerCard, acceptCard] = screen.getAllByRole("article");
    expect(offerCard).toHaveTextContent("캠페인 제안");
    expect(acceptCard).toHaveTextContent("매칭 완료");
    // 제안 카드는 제안한 광고주 쪽(오른쪽), 수락 카드는 보낸 크리에이터 쪽(왼쪽).
    expect(offerCard?.parentElement).toHaveClass("justify-end");
    expect(acceptCard?.parentElement).toHaveClass("justify-start");
    // 진행 내용은 고객센터 캠페인 정보에서, 매칭 대화 API(조회가 곧 읽음 처리)는 부르지 않음.
    await waitFor(() => expect(offerCard).toHaveTextContent("구매평 체험단"));
    expect(
      vi
        .mocked(serverApiV3.get)
        .mock.calls.some(([url]) => /\/proposal\/\d+\/messages/.test(url)),
    ).toBe(false);
  });
});
