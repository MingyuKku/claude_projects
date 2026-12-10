import { act, render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { createMemoryRouter, RouterProvider } from "react-router";
import { toast } from "sonner";
import useSWR, { SWRConfig } from "swr";

import { campaignDetailKey } from "@/entities/campaign";
import { ApiError, serverApiV3 } from "@/shared/api";

import { MatchingStep } from "./MatchingStep";

import type { ReactNode } from "react";

vi.mock("@/shared/api", async (importOriginal) => ({
  ...(await importOriginal<Record<string, unknown>>()),
  serverApiV3: {
    get: vi.fn(),
    post: vi.fn(),
    put: vi.fn(),
    delete: vi.fn(),
  },
}));

vi.mock("sonner", async (importOriginal) => ({
  ...(await importOriginal<Record<string, unknown>>()),
  toast: Object.assign(vi.fn(), { error: vi.fn(), dismiss: vi.fn() }),
}));

function proposal(
  idx: number,
  status: string,
  nickname: string,
  awaitingResponseFrom: string | null = null,
) {
  return {
    proposalIdx: idx,
    threadIdx: idx,
    campaignIdx: 20,
    platformIdx: 1,
    platformId: `handle${idx}`,
    nickname,
    profileImageUrl: null,
    targetIsMember: true,
    status,
    awaitingResponseFrom,
    round: 0,
    amount: 300000,
    responseDeadline: "2099-01-01T00:00:00",
    lastMessageAt: "2026-11-27T10:00:00",
    lastMessageBody: null,
    hasUnread: false,
  };
}

const LIST = {
  result: true,
  data: [
    proposal(1, "NEGOTIATING", "하루뷰티", "ADVERTISER"),
    proposal(2, "ACCEPTED", "초록숲"),
    proposal(3, "ACCEPTED", "반려다움"),
    proposal(4, "PAID", "빅링크"),
  ],
  counts: {
    total: 128,
    proposed: 30,
    negotiating: 20,
    pendingPayment: 6,
    matched: 50,
    rejectedOrExpired: 28,
  },
  needsAttention: true,
};

const MESSAGES = {
  result: true,
  messages: [
    {
      messageIdx: 11,
      threadIdx: 1,
      body: "안녕하세요, 함께해 주세요.",
      userIdx: 3,
      attachmentIdx: null,
      writeTime: "2026-11-27T09:00:00",
      readTime: null,
      modifyTime: null,
      deleteTime: null,
      identifier: "tester",
      isUserMessage: true,
      fileName: null,
      fileSize: null,
      fileType: null,
      messageId: null,
      auto: true,
    },
    {
      messageIdx: 12,
      threadIdx: 1,
      body: "금액 조정 가능할까요?",
      userIdx: 9,
      attachmentIdx: null,
      writeTime: "2026-11-27T10:00:00",
      readTime: null,
      modifyTime: null,
      deleteTime: null,
      identifier: "haru",
      isUserMessage: false,
      fileName: null,
      fileSize: null,
      fileType: null,
      messageId: null,
      auto: false,
    },
  ],
  proposalCard: {
    campaignName: "반려다움 덴탈츄",
    campaignType: "PICK형",
    status: "NEGOTIATING",
    tag: "재협상 요청",
    currentRound: 1,
    currentAmount: 300000,
    previousAmount: 250000,
    groupBuyFeeRate: null,
    uploadScheduleStart: "2026-12-01",
    uploadScheduleEnd: "2026-12-10",
    responseDeadline: "2099-01-01T00:00:00",
  },
};

const INFO = {
  result: true,
  influencer: {
    platformIdx: 1,
    platformId: "handle1",
    nickname: "하루뷰티",
    profileImageUrl: null,
    realName: null,
    email: null,
    member: true,
  },
  campaign: {
    campaignName: "반려다움 덴탈츄",
    campaignType: "PICK형",
    progressStatus: "모집중",
    progressStartDate: "2026-12-01",
    progressEndDate: "2026-12-31",
    campaignCode: "PB00000000007823",
  },
  offer: {
    initialAmount: 250000,
    currentAmount: 300000,
    uploadScheduleStart: null,
    uploadScheduleEnd: null,
  },
  memo: null,
};

const listRequests: unknown[] = [];
let shouldListFail = false;
let isListEmpty = false;
let listData: unknown[] | null = null;

beforeEach(() => {
  // jsdom에는 없음. 상세 대화창이 열 때 맨 아래로 내림.
  Element.prototype.scrollIntoView = vi.fn();
  listRequests.length = 0;
  shouldListFail = false;
  isListEmpty = false;
  listData = null;
  vi.mocked(serverApiV3.get)
    .mockReset()
    .mockImplementation(((path: string, config: unknown) => {
      if (path === "/matching/influencer/proposal") {
        listRequests.push(config);
        if (shouldListFail) return Promise.reject(new Error("network"));
        return Promise.resolve(
          isListEmpty
            ? { ...LIST, data: [] }
            : listData
              ? { ...LIST, data: listData }
              : LIST,
        );
      }
      if (path === "/matching/influencer/proposal/1/messages")
        return Promise.resolve(MESSAGES);
      if (path === "/matching/influencer/proposal/1/info")
        return Promise.resolve(INFO);
      return Promise.reject(new Error(`unmocked ${path}`));
    }) as never);
  vi.mocked(serverApiV3.post).mockReset();
  vi.mocked(serverApiV3.put).mockReset().mockResolvedValue({});
  vi.mocked(toast.error).mockClear();
  vi.mocked(toast).mockClear();
});

// 테스트가 중간에 실패해도 IntersectionObserver 대역이 다음 테스트로 새지 않게 함.
afterEach(() => {
  vi.unstubAllGlobals();
});

// 주소 쿼리 변화(결제 화면 `pay`, 상태 필터)는 router.state.location 으로 확인함.
// 충전 화면은 다른 feature라 페이지가 넘기는 자리만 그림.
function renderStep(
  entry: string,
  {
    isReadOnly = false,
    probe,
  }: { isReadOnly?: boolean; probe?: ReactNode } = {},
) {
  const router = createMemoryRouter(
    [
      {
        path: "*",
        element: (
          <MatchingStep
            campaignIdx={20}
            myName="tester"
            isReadOnly={isReadOnly}
            isGroupBuy={false}
            renderMobileHeader={(actions) => actions}
            renderCharge={() => <p>충전 화면</p>}
          />
        ),
      },
    ],
    { initialEntries: [entry] },
  );
  render(
    <SWRConfig value={{ provider: () => new Map(), shouldRetryOnError: false }}>
      <RouterProvider router={router} />
      {probe}
    </SWRConfig>,
  );
  return router;
}

/** LNB가 쓰는 캠페인 상세를 읽은 횟수를 세는 자리. */
function createDetailProbe() {
  const reads: number[] = [];

  function DetailProbe() {
    useSWR(campaignDetailKey(20), () => reads.push(reads.length + 1));
    return null;
  }

  return { reads, probe: <DetailProbe /> };
}

describe("크리에이터 매칭", () => {
  it("PC 표는 결제 대기 줄을 눌러도 선택·해제하고, 다른 줄은 눌러도 고르지 않는다", async () => {
    // PC 폭(모든 미디어 쿼리 참). 이 테스트에서만 바꾸고 되돌림.
    const originalMatchMedia = window.matchMedia;
    window.matchMedia = vi.fn().mockImplementation((query: string) => ({
      matches: true,
      media: query,
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
    }));
    onTestFinished(() => {
      window.matchMedia = originalMatchMedia;
    });
    const user = userEvent.setup();
    renderStep("/?tab=list");
    const table = await screen.findByRole("table");
    const row = (name: string) =>
      within(table).getByText(name).closest("tr") as HTMLTableRowElement;
    const checkbox = (name: string) => within(row(name)).getByRole("checkbox");

    await user.click(within(row("초록숲")).getByText("초록숲"));
    expect(checkbox("초록숲")).toBeChecked();
    await user.click(row("초록숲").cells[3] as HTMLElement);
    expect(checkbox("초록숲")).not.toBeChecked();

    await user.click(within(row("하루뷰티")).getByText("하루뷰티"));
    expect(checkbox("하루뷰티")).not.toBeChecked();
  });

  it("집계와 목록을 보이고, 결제 대기만 골라 개수를 센다", async () => {
    const user = userEvent.setup();
    const router = renderStep("/?tab=list");

    expect((await screen.findAllByText("초록숲")).length).toBeGreaterThan(0);
    expect(listRequests[0]).toEqual({ params: { campaignIdx: 20 } });
    expect(screen.getAllByText("재협상 요청").length).toBeGreaterThan(0);

    const rowCheckbox = (name: string) =>
      screen.getAllByRole("checkbox", {
        name: `${name} 선택`,
      })[0] as HTMLElement;
    expect(rowCheckbox("하루뷰티")).toBeDisabled();
    expect(rowCheckbox("빅링크")).toBeDisabled();

    await user.click(rowCheckbox("초록숲"));
    await user.click(rowCheckbox("반려다움"));
    expect(screen.getByText("개 선택 됨").parentElement).toHaveTextContent(
      "2개 선택 됨",
    );
    const payButton = screen.getByRole("button", {
      name: "선택된 크리에이터 결제하기",
    });
    expect(payButton).toBeEnabled();

    // 고른 결제 대기 줄로 결제 화면(주소 `pay`)을 염.
    await user.click(payButton);
    await waitFor(() =>
      expect(router.state.location.search).toContain("pay=2%2C3"),
    );
  });

  it("N개씩 보이고 목록 끝이 보이면 N개를 더 붙인다(무한 스크롤)", async () => {
    listData = Array.from({ length: 25 }, (_, i) =>
      proposal(i + 1, "ACCEPTED", `크리에이터${i + 1}`),
    );
    // jsdom에는 없음. 목록 끝 표식이 보였다고 알리는 함수만 모아 둠.
    const reach: Array<() => void> = [];
    vi.stubGlobal(
      "IntersectionObserver",
      class {
        constructor(callback: IntersectionObserverCallback) {
          reach.push(() =>
            callback(
              [{ isIntersecting: true } as IntersectionObserverEntry],
              this as unknown as IntersectionObserver,
            ),
          );
        }
        observe() {}
        disconnect() {}
      },
    );
    renderStep("/?tab=list");

    await screen.findAllByText("크리에이터10");
    expect(screen.queryByText("크리에이터11")).toBeNull();
    expect(screen.queryByRole("navigation", { name: /페이지/ })).toBeNull();

    act(() => reach.at(-1)?.());
    await screen.findAllByText("크리에이터20");
    expect(screen.queryByText("크리에이터21")).toBeNull();

    act(() => reach.at(-1)?.());
    await screen.findAllByText("크리에이터25");
  });

  it("종료된 캠페인은 결제를 막는다", async () => {
    renderStep("/?tab=list", { isReadOnly: true });

    await screen.findAllByText("초록숲");
    for (const button of screen.getAllByRole("button", { name: "결제하기" }))
      expect(button).toBeDisabled();
    const list = screen.getAllByLabelText(
      "크리에이터 매칭 목록",
    )[0] as HTMLElement;
    expect(
      within(list).getAllByRole("checkbox", { name: /선택/ })[0],
    ).toBeDisabled();
    await waitFor(() =>
      expect(
        screen.getByRole("button", { name: "선택된 크리에이터 결제하기" }),
      ).toBeDisabled(),
    );
  });

  it("받은 목록이 있으면 다시 읽기가 실패해도 목록을 그대로 둔다", async () => {
    const router = renderStep("/?tab=list");
    await screen.findAllByText("초록숲");

    shouldListFail = true;
    await router.navigate("/?tab=list&status=PAID");

    await waitFor(() => expect(listRequests.length).toBeGreaterThan(1));
    expect(screen.getAllByText("초록숲").length).toBeGreaterThan(0);
  });

  it("TAB·MO는 제안 현황 탭에 집계를, 크리에이터 리스트 탭에 목록과 선택 바를 둔다", async () => {
    const user = userEvent.setup();
    renderStep("/");

    expect(await screen.findByText("128")).toBeInTheDocument();
    expect(screen.queryByText("초록숲")).toBeNull();
    expect(
      screen.queryByRole("button", { name: "선택된 크리에이터 결제하기" }),
    ).toBeNull();

    await user.click(screen.getByRole("tab", { name: "크리에이터 리스트" }));
    expect((await screen.findAllByText("초록숲")).length).toBeGreaterThan(0);
    expect(screen.queryByText("128")).toBeNull();
    expect(
      screen.getByRole("button", { name: "선택된 크리에이터 결제하기" }),
    ).toBeInTheDocument();
  });

  it("MO 빈 목록은 표가 아니라 안내만 보인다", async () => {
    isListEmpty = true;
    renderStep("/?tab=list");

    expect(
      await screen.findByText("아직 제안한 크리에이터가 없습니다."),
    ).toBeInTheDocument();
    expect(screen.queryByRole("table")).toBeNull();
  });
});

describe("매칭 상세보기", () => {
  async function openDetail() {
    const user = userEvent.setup();
    renderStep("/?tab=list");
    await screen.findAllByText("초록숲");
    const detailButton = screen.getAllByRole("button", {
      name: "하루뷰티 매칭 내역 보기",
    })[0] as HTMLElement;
    // 상세를 여는 버튼이라 토글(눌림 상태)로 읽히지 않아야 함.
    expect(detailButton).not.toHaveAttribute("aria-pressed");
    await user.click(detailButton);
    await screen.findByText("금액 조정 가능할까요?");
    return user;
  }

  it("대화와 재협상 요청 카드를 보이고 정보 탭에서 제안 정보를 보인다", async () => {
    const user = await openDetail();

    expect(screen.getByText("캠페인 제안 및 협상 단계")).toBeInTheDocument();
    expect(screen.getByText("안녕하세요, 함께해 주세요.")).toBeInTheDocument();
    // 제안 카드에 희망 업로드 일정은 보이지 않음.
    expect(screen.queryByText("희망 업로드 일정")).not.toBeInTheDocument();
    expect(
      screen.queryByText("2026.12.01 ~ 2026.12.10"),
    ).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: "수락" })).toBeEnabled();

    await user.click(screen.getByRole("tab", { name: "크리에이터 정보" }));
    expect(await screen.findByText("250,000원")).toBeInTheDocument();
    expect(screen.getByText("모집중")).toBeInTheDocument();
    expect(screen.queryByText("희망 업로드일")).not.toBeInTheDocument();
  });

  async function openMatchedDetail(
    options: Parameters<typeof renderStep>[1] = {},
    target = { idx: 4, name: "빅링크" },
  ) {
    const user = userEvent.setup();
    const getMock = vi.mocked(serverApiV3.get).getMockImplementation()!;
    vi.mocked(serverApiV3.get).mockImplementation(((
      path: string,
      config: unknown,
    ) =>
      getMock(
        path.replace(`/proposal/${target.idx}/`, "/proposal/1/"),
        config as never,
      )) as never);
    vi.mocked(serverApiV3.post).mockResolvedValue({});
    renderStep("/?tab=list", options);
    await screen.findAllByText(target.name);
    await user.click(
      screen.getAllByRole("button", {
        name: `${target.name} 매칭 내역 보기`,
      })[0]!,
    );
    await screen.findByText("금액 조정 가능할까요?");
    return user;
  }

  it("매칭 완료 건은 협상 단계 안내 대신 입력창을 보이고, 보낸 글을 매칭 대화로 보낸다", async () => {
    const user = await openMatchedDetail();

    expect(screen.queryByText("캠페인 제안 및 협상 단계")).toBeNull();
    await user.type(
      screen.getByRole("textbox", { name: /문의 내용을 입력하세요/ }),
      "배송 일정 알려 주세요{Enter}",
    );

    await waitFor(() =>
      expect(serverApiV3.post).toHaveBeenCalledWith(
        "/matching/influencer/proposal/4/message",
        { body: "배송 일정 알려 주세요", attachmentIdx: null },
      ),
    );
  });

  // 후속 처리 기간과 최종 종료 모두 페이지가 `isReadOnly`로 넘기며, 입력창은 둘 다 보임.
  it("종료된 캠페인에도 매칭 완료 건은 입력창을 보인다", async () => {
    await openMatchedDetail({ isReadOnly: true });
    expect(
      screen.getByRole("textbox", { name: /문의 내용을 입력하세요/ }),
    ).toBeInTheDocument();
  });

  it("결제 전 수락 건은 협상 단계 안내와 함께 입력창을 보인다", async () => {
    await openMatchedDetail({}, { idx: 2, name: "초록숲" });

    expect(screen.getByText("캠페인 제안 및 협상 단계")).toBeInTheDocument();
    expect(
      screen.getByRole("textbox", { name: /문의 내용을 입력하세요/ }),
    ).toBeInTheDocument();
  });

  it("재협상 중인 건은 협상 단계 안내와 함께 입력창을 보인다", async () => {
    await openDetail();

    expect(screen.getByText("캠페인 제안 및 협상 단계")).toBeInTheDocument();
    expect(
      screen.getByRole("textbox", { name: /문의 내용을 입력하세요/ }),
    ).toBeInTheDocument();
  });

  it("캠페인 제안(제안함) 건은 입력창 없이 협상 단계 안내를 보인다", async () => {
    const getMock = vi.mocked(serverApiV3.get).getMockImplementation()!;
    vi.mocked(serverApiV3.get).mockImplementation(((
      path: string,
      config: unknown,
    ) => {
      const response = getMock(path, config as never);
      if (path !== "/matching/influencer/proposal") return response;
      return {
        ...LIST,
        data: LIST.data.map((row) =>
          row.proposalIdx === 2 ? { ...row, status: "PROPOSED" } : row,
        ),
      };
    }) as never);
    await openMatchedDetail({}, { idx: 2, name: "초록숲" });

    expect(screen.getByText("캠페인 제안 및 협상 단계")).toBeInTheDocument();
    expect(
      screen.queryByRole("textbox", { name: /문의 내용을 입력하세요/ }),
    ).toBeNull();
  });

  it("크리에이터가 보낸 이미지·동영상은 첨부 썸네일로 보인다", async () => {
    const attachment = (
      messageIdx: number,
      attachmentIdx: number,
      fileName: string,
      fileType: string,
    ) => ({
      ...MESSAGES.messages[1]!,
      messageIdx,
      // 첨부 메시지는 body에 파일 주소가 옴(백엔드 2026-12-08).
      body: `https://cdn.example/${fileName}`,
      attachmentIdx,
      fileName,
      fileSize: 1024,
      fileType,
      writeTime: "2026-11-27T10:05:00",
    });
    const getMock = vi.mocked(serverApiV3.get).getMockImplementation()!;
    vi.mocked(serverApiV3.get).mockImplementation(((
      path: string,
      config: unknown,
    ) =>
      path === "/matching/influencer/proposal/1/messages"
        ? Promise.resolve({
            ...MESSAGES,
            messages: [
              ...MESSAGES.messages,
              attachment(13, 70, "photo.png", "image/png"),
              attachment(14, 71, "clip.mp4", "video/mp4"),
            ],
          })
        : getMock(path, config as never)) as never);
    await openDetail();

    expect(screen.getByRole("img", { name: "photo.png" })).toHaveAttribute(
      "src",
      "https://cdn.example/photo.png",
    );
    expect(
      screen.getByRole("button", { name: "clip.mp4" }).querySelector("video"),
    ).toHaveAttribute(
      "src",
      expect.stringContaining("https://cdn.example/clip.mp4"),
    );
  });

  it("원고 제출 뒤 첨부가 이어져도 원고 카드(내려받기만)를 붙인다", async () => {
    const getMock = vi.mocked(serverApiV3.get).getMockImplementation()!;
    vi.mocked(serverApiV3.get).mockImplementation(((
      path: string,
      config: unknown,
    ) =>
      path === "/matching/influencer/proposal/1/messages"
        ? Promise.resolve({
            ...MESSAGES,
            messages: [
              ...MESSAGES.messages,
              {
                ...MESSAGES.messages[1]!,
                messageIdx: 15,
                body: "1회차 원고컨펌입니다.",
                messageType: "MANUSCRIPT_SUBMIT",
                refId: 5905,
                manuscriptTitle: "1회차 원고",
                writeTime: "2026-11-27T10:05:00",
              },
              {
                ...MESSAGES.messages[1]!,
                messageIdx: 16,
                body: "https://cdn.example/photo.png",
                attachmentIdx: 70,
                fileName: "photo.png",
                fileSize: 1024,
                fileType: "image/png",
                writeTime: "2026-11-27T10:05:10",
              },
            ],
          })
        : getMock(path, config as never)) as never);
    await openDetail();

    expect(screen.getByText("1회차 원고")).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "원고 내려받기" }),
    ).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /원고 승인/ })).toBeNull();
  });

  it("금액을 다시 제안한다", async () => {
    const user = await openDetail();

    await user.click(screen.getByRole("button", { name: "다시 제안" }));
    const submit = screen.getByRole("button", { name: "금액 제안하기" });
    expect(submit).toBeDisabled();
    await user.type(screen.getByLabelText("제안 금액"), "350000");
    await user.click(submit);

    expect(serverApiV3.put).toHaveBeenCalledWith(
      "/matching/influencer/proposal/1/counter",
      { amount: 350000 },
    );
  });

  it("수락하면 이어서 결제 진행을 묻는다", async () => {
    const user = await openDetail();

    await user.click(screen.getByRole("button", { name: "수락" }));
    const dialog = await screen.findByRole("alertdialog");
    await user.click(within(dialog).getByRole("button", { name: "수락" }));

    expect(serverApiV3.put).toHaveBeenCalledWith(
      "/matching/influencer/proposal/1/accept",
    );
    expect(await screen.findByText("이어서 결제 진행")).toBeInTheDocument();
  });

  it("서버가 막으면(409) 안내하고 다시 읽는다", async () => {
    const user = await openDetail();
    vi.mocked(serverApiV3.put).mockRejectedValueOnce(new ApiError(409, null));

    await user.click(screen.getByRole("button", { name: "거절" }));
    const dialog = await screen.findByRole("alertdialog");
    await user.click(within(dialog).getByRole("button", { name: "거절" }));

    await waitFor(() =>
      expect(toast.error).toHaveBeenCalledWith(
        "이미 처리됐거나 지금은 할 수 없는 요청입니다. 화면을 새로 고쳤습니다.",
      ),
    );
  });

  it("저장한 메모는 닫았다 다시 열어도 남는다", async () => {
    const user = await openDetail();
    await user.click(screen.getByRole("tab", { name: "크리에이터 정보" }));
    await user.type(await screen.findByLabelText("메모"), "답장 빠름");
    await waitFor(
      () =>
        expect(serverApiV3.put).toHaveBeenCalledWith(
          "/matching/influencer/proposal/1/memo",
          { memo: "답장 빠름" },
        ),
      { timeout: 3000 },
    );

    await user.click(
      screen.getByRole("button", { name: "매칭 상세보기 닫기" }),
    );
    await user.click(
      screen.getAllByRole("button", {
        name: "하루뷰티 매칭 내역 보기",
      })[0] as HTMLElement,
    );
    await user.click(
      await screen.findByRole("tab", { name: "크리에이터 정보" }),
    );
    expect(await screen.findByLabelText("메모")).toHaveValue("답장 빠름");
  });
});

function paymentPreview(shortfall: number) {
  const item = (idx: number, nickname: string) => ({
    proposalIdx: idx,
    platformIdx: 1,
    platformId: `handle${idx}`,
    nickname,
    profileImageUrl: null,
    categoryName: "반려동물",
    campaignName: "반려다움 덴탈츄",
    amount: 300000,
    fee: 15000,
    vat: 1500,
    manuscriptConfirmFee: 0,
    total: 316500,
  });
  return {
    items: [item(2, "초록숲"), item(3, "반려다움")],
    totalAmount: 600000,
    totalFee: 30000,
    totalVat: 3000,
    totalManuscriptConfirmFee: 0,
    totalRequired: 633000,
    balance: 633000 - shortfall,
    shortfallAmount: shortfall,
    remainingBalanceAfterPayment: shortfall > 0 ? null : 0,
  };
}

describe("매칭 결제", () => {
  function mockPreview(shortfall: number) {
    vi.mocked(serverApiV3.post).mockImplementation((path: string) =>
      path.endsWith("/payment/preview")
        ? Promise.resolve(paymentPreview(shortfall))
        : Promise.resolve({}),
    );
  }

  it("동의해야 결제되고, 결제하면 완료 알림 뒤 목록으로 돌아간다", async () => {
    mockPreview(0);
    const user = userEvent.setup();
    const router = renderStep("/?tab=list&pay=2,3");

    expect((await screen.findAllByText("633,000원")).length).toBeGreaterThan(0);
    expect(serverApiV3.post).toHaveBeenCalledWith(
      "/matching/influencer/proposal/payment/preview",
      { proposalIdxList: [2, 3] },
    );
    const payButton = screen.getByRole("button", { name: "결제" });
    expect(payButton).toBeDisabled();

    await user.click(screen.getByRole("checkbox", { name: /결제에 동의/ }));
    await user.click(payButton);

    expect(serverApiV3.post).toHaveBeenCalledWith(
      "/matching/influencer/proposal/payment",
      { proposalIdxList: [2, 3] },
    );
    await user.click(await screen.findByRole("button", { name: "확인" }));
    await waitFor(() =>
      expect(router.state.location.search).not.toContain("pay="),
    );
  });

  it("결제를 마치면 LNB가 쓰는 캠페인 상세를 다시 읽는다", async () => {
    mockPreview(0);
    const user = userEvent.setup();
    const { reads, probe } = createDetailProbe();
    renderStep("/?tab=list&pay=2,3", { probe });

    await screen.findAllByText("633,000원");
    await waitFor(() => expect(reads).toHaveLength(1));
    await user.click(screen.getByRole("checkbox", { name: /결제에 동의/ }));
    await user.click(screen.getByRole("button", { name: "결제" }));
    await user.click(await screen.findByRole("button", { name: "확인" }));

    await waitFor(() => expect(reads).toHaveLength(2));
  });

  it("채팅에서 시작한 결제를 마치고 채팅으로 돌아갈 때도 상세를 다시 읽는다", async () => {
    mockPreview(0);
    const user = userEvent.setup();
    const { reads, probe } = createDetailProbe();
    renderStep("/?pay=2&from=chat", { probe });

    await screen.findAllByText("633,000원");
    await waitFor(() => expect(reads).toHaveLength(1));
    await user.click(screen.getByRole("checkbox", { name: /결제에 동의/ }));
    await user.click(screen.getByRole("button", { name: "결제" }));
    await user.click(
      await screen.findByRole("button", { name: "채팅으로 돌아가기" }),
    );

    await waitFor(() => expect(reads).toHaveLength(2));
  });

  it("결제하지 않고 닫으면 캠페인 상세를 다시 읽지 않는다", async () => {
    mockPreview(0);
    const user = userEvent.setup();
    const { reads, probe } = createDetailProbe();
    const router = renderStep("/?pay=2", { probe });

    await screen.findAllByText("633,000원");
    await waitFor(() => expect(reads).toHaveLength(1));
    await user.click(screen.getByRole("button", { name: "취소" }));

    await waitFor(() => expect(router.state.location.search).toBe(""));
    expect(reads).toHaveLength(1);
  });

  it("채팅에서 시작한 결제는 완료 알림의 확인이 그 제안의 채팅으로 돌아간다", async () => {
    mockPreview(0);
    const user = userEvent.setup();
    const router = renderStep("/?pay=2&from=chat");

    await screen.findAllByText("633,000원");
    await user.click(screen.getByRole("checkbox", { name: /결제에 동의/ }));
    await user.click(screen.getByRole("button", { name: "결제" }));

    expect(screen.queryByRole("button", { name: "확인" })).toBeNull();
    await user.click(
      await screen.findByRole("button", { name: "채팅으로 돌아가기" }),
    );
    await waitFor(() =>
      expect(router.state.location.pathname).toBe("/creators/chat/2"),
    );
  });

  it("결제 화면을 취소로 닫으면 채팅에서 시작했다는 표시도 주소에서 지운다", async () => {
    mockPreview(0);
    const user = userEvent.setup();
    const router = renderStep("/?pay=2&from=chat");

    await screen.findAllByText("633,000원");
    await user.click(screen.getByRole("button", { name: "취소" }));

    await waitFor(() =>
      expect(router.state.location.search).not.toContain("from="),
    );
    expect(router.state.location.pathname).toBe("/");
  });

  it("크리에이터 카드 쪽 이동은 주소에 쪽을 남겨 새 탭에서도 같은 쪽이 열린다", async () => {
    const preview = paymentPreview(0);
    vi.mocked(serverApiV3.post).mockImplementation((path: string) =>
      path.endsWith("/payment/preview")
        ? Promise.resolve({
            ...preview,
            items: [...preview.items, { ...preview.items[0], proposalIdx: 4 }],
          })
        : Promise.resolve({}),
    );
    const user = userEvent.setup();
    const router = renderStep("/?pay=2,3,4");

    const secondPage = await screen.findByRole("link", { name: "2쪽" });
    expect(secondPage.getAttribute("href")).toContain("payPage=2");
    await user.click(secondPage);
    await waitFor(() =>
      expect(router.state.location.search).toContain("payPage=2"),
    );
  });

  it("잔액이 모자라면 부족 금액과 충전 버튼을 보인다", async () => {
    mockPreview(33000);
    renderStep("/?pay=2,3");

    expect((await screen.findAllByText("-33,000원")).length).toBeGreaterThan(0);
    expect(
      screen.getByRole("button", { name: "빅버드 머니 충전" }),
    ).toBeEnabled();
    expect(screen.queryByRole("button", { name: "결제" })).toBeNull();
  });

  it("409 뒤 금액 다시 읽기도 거절되면 목록으로 갈 수 있다", async () => {
    let previewCount = 0;
    vi.mocked(serverApiV3.post).mockImplementation((path: string) => {
      if (!path.endsWith("/payment/preview"))
        return Promise.reject(new ApiError(409, null));
      previewCount += 1;
      return previewCount === 1
        ? Promise.resolve(paymentPreview(0))
        : Promise.reject(new ApiError(409, null));
    });
    const user = userEvent.setup();
    const router = renderStep("/?pay=2,3");

    await user.click(
      await screen.findByRole("checkbox", { name: /결제에 동의/ }),
    );
    await user.click(screen.getByRole("button", { name: "결제" }));
    await user.click(await screen.findByRole("button", { name: "목록으로" }));

    await waitFor(() =>
      expect(router.state.location.search).not.toContain("pay="),
    );
  });

  it("서버가 막으면(409) 안내하고 금액을 다시 읽는다", async () => {
    vi.mocked(serverApiV3.post).mockImplementation((path: string) =>
      path.endsWith("/payment/preview")
        ? Promise.resolve(paymentPreview(0))
        : Promise.reject(new ApiError(409, null)),
    );
    const user = userEvent.setup();
    renderStep("/?pay=2,3");

    await user.click(
      await screen.findByRole("checkbox", { name: /결제에 동의/ }),
    );
    await user.click(screen.getByRole("button", { name: "결제" }));

    await waitFor(() =>
      expect(toast.error).toHaveBeenCalledWith(
        "결제할 수 없는 크리에이터가 있습니다. 금액을 다시 확인해 주세요.",
      ),
    );
    expect(
      vi
        .mocked(serverApiV3.post)
        .mock.calls.filter(([path]) => String(path).endsWith("/preview"))
        .length,
    ).toBeGreaterThan(1);
    // 금액이 바뀌었을 수 있어 다시 동의해야 함.
    expect(
      screen.getByRole("checkbox", { name: /결제에 동의/ }),
    ).not.toBeChecked();
  });
});
