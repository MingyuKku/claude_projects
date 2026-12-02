import { screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { toast } from "sonner";

import { ApiError, serverApiV3 } from "@/shared/api";

import { createFilledDetailResponse } from "./campaign-fixtures";
import { createCampaignServerFake } from "./campaign-server-fake";
import { mockV3Get, renderRoute, resetSession } from "./test-utils";

vi.mock("@/shared/api", async (importOriginal) => ({
  ...(await importOriginal<Record<string, unknown>>()),
  serverApi: { get: vi.fn(), post: vi.fn() },
  serverApiV3: {
    get: vi.fn(),
    post: vi.fn(),
    put: vi.fn(),
    patch: vi.fn(),
    delete: vi.fn(),
    download: vi.fn(),
  },
}));

vi.mock("sonner", async (importOriginal) => ({
  ...(await importOriginal<Record<string, unknown>>()),
  toast: Object.assign(vi.fn(), { error: vi.fn(), dismiss: vi.fn() }),
}));

const session = {
  result: true,
  userIdx: 1,
  accountIdx: 2,
  threadUserIdx: 3,
  authority: "MASTER",
  service: "client",
  identifier: "tester",
  email: "test@example.com",
};

const PAID = {
  policy: {
    agreements: { service: true, privacy: true, operation: true, reward: true },
  },
  payment: { paidAmount: 0, paidAt: "2026-11-27 10:00:00" },
};

function group(userIdx: number, nickname: string, status: string) {
  return {
    userIdx,
    proposalIdx: userIdx + 100,
    influencerId: `handle${userIdx}`,
    bigbirdNickname: nickname,
    postingPlatform: "INSTAGRAM",
    influencerProfileImgUrl: null,
    totalRounds: 1,
    rounds: [
      {
        postingTimes: 1,
        manuscriptMapId: userIdx * 10,
        postingCheckStatus: status,
        postingExpectDate: "2026-12-10",
        isNew: false,
      },
    ],
  };
}

const APPLIED = {
  counts: { selectedCount: 8, inProgressCount: 5, approvedCount: 3 },
  list: [group(1, "하루뷰티", "PROCEEDING"), group(2, "초록숲", "COMPLETE")],
  hasMore: false,
  addOnApplied: true,
  needsAttention: true,
};

function message(idx: number, body: string, isUserMessage: boolean) {
  return {
    messageIdx: idx,
    threadIdx: 1,
    body,
    userIdx: isUserMessage ? 3 : 9,
    attachmentIdx: null,
    writeTime: "2026-12-01T10:00:00",
    readTime: null,
    modifyTime: null,
    deleteTime: null,
    identifier: "tester",
    isUserMessage,
    fileName: null,
    fileSize: null,
    fileType: null,
    messageId: null,
    auto: false,
  };
}

const CHAT = {
  messages: [
    message(1, "안녕하세요", false),
    message(2, "원고 초안을 전달드립니다.", false),
    message(3, "검토 후 회신드리겠습니다.", true),
  ],
  clientManuscriptMapId: 10,
  approval: false,
  editing: false,
};

const POSTITS = [
  {
    memoId: 5,
    title: "수정 안내",
    memo: "사진을 더 밝게 해 주세요",
    color: null,
  },
];

let addonPreviewError: Error | null = null;
let addonPreview: {
  targetCount: number;
  feePerHead: number;
  totalRequired: number;
  balance: number;
  shortfallAmount: number;
  remainingBalanceAfterPayment: number | null;
} = {
  targetCount: 8,
  feePerHead: 5000,
  totalRequired: 40000,
  balance: 50000,
  shortfallAmount: 0,
  remainingBalanceAfterPayment: 10000,
};

const listRequests: unknown[] = [];
let response: unknown = APPLIED;
let chatResponse: unknown = CHAT;
let shouldFailFiltered = false;

beforeEach(() => {
  // jsdom에는 없음. 대화창이 열 때 맨 아래로 내림.
  Element.prototype.scrollIntoView = vi.fn();
  resetSession(session);
  listRequests.length = 0;
  response = APPLIED;
  chatResponse = CHAT;
  shouldFailFiltered = false;
  addonPreviewError = null;
  addonPreview = {
    ...addonPreview,
    balance: 50000,
    shortfallAmount: 0,
    remainingBalanceAfterPayment: 10000,
  };
  const fake = createCampaignServerFake();
  fake.seed(createFilledDetailResponse(20, { ...PAID, status: "IN_PROGRESS" }));
  fake.seed(createFilledDetailResponse(23, { ...PAID, status: "ENDED" }));
  mockV3Get((path, config) => {
    if (path === "/campaign/20/posting/10/chat")
      return Promise.resolve(chatResponse);
    if (path === "/campaign/20/posting/10/chat-anchor")
      return Promise.resolve({ threadIdx: 1, messageIdx: 2 });
    if (path === "/campaign/20/posting/memo") return Promise.resolve(POSTITS);
    if (path === "/campaign/20/posting/10/download-info")
      return Promise.resolve({
        versions: [
          {
            version: "ORIGINAL",
            manuscriptMapId: 9,
            fileName: "1회차_원고_원본.html",
            fileSize: 2049,
            registeredAt: "2026-09-17T14:17:29.627",
          },
          {
            version: "CLIENT_EDIT",
            manuscriptMapId: 10,
            fileName: "1회차_원고_직권수정본.html",
            fileSize: 2931,
            registeredAt: "2026-09-17T14:20:06.407",
          },
        ],
      });
    if (/^\/campaign\/(20|23)\/manuscript\/addon-preview$/.test(path))
      return addonPreviewError
        ? Promise.reject(addonPreviewError)
        : Promise.resolve(addonPreview);
    if (path.startsWith("/matching/")) return Promise.reject(new Error("skip"));
    if (path === "/campaign/23/posting")
      return Promise.resolve({ ...APPLIED, list: [], addOnApplied: false });
    if (path === "/campaign/20/posting") {
      listRequests.push(config);
      const isFiltered = Boolean(
        (config as { params?: { status?: string } } | undefined)?.params
          ?.status,
      );
      if (shouldFailFiltered && isFiltered)
        return Promise.reject(new Error("network"));
      return Promise.resolve(response);
    }
    return fake.get(path, config);
  });
  vi.mocked(serverApiV3.post).mockReset().mockResolvedValue({});
  vi.mocked(toast).mockClear();
});

describe("원고 컨펌 목록", () => {
  it("집계와 줄을 보이고, 서버 상태를 화면 4종으로 묶는다", async () => {
    await renderRoute("/campaign/20/progress/manuscript?tab=list");

    const list = (
      await screen.findAllByLabelText("원고 목록")
    )[0] as HTMLElement;
    expect(within(list).getByText("수정 중")).toBeInTheDocument();
    expect(within(list).getByText("승인 완료")).toBeInTheDocument();
    expect(listRequests[0]).toEqual({ params: { page: 1, pageSize: 10 } });
  });

  it("상태 필터는 서버 코드로 보낸다", async () => {
    await renderRoute(
      "/campaign/20/progress/manuscript?tab=list&status=UNREVIEWED&q=하루",
    );

    await screen.findAllByLabelText("원고 목록");
    expect(listRequests.at(-1)).toEqual({
      params: { keyword: "하루", status: "CHECK", page: 1, pageSize: 10 },
    });
  });

  it("미신청 캠페인은 집계 대신 '-'와 부가서비스 안내를 보인다", async () => {
    response = { ...APPLIED, list: [], addOnApplied: false };
    await renderRoute("/campaign/20/progress/manuscript?tab=list");

    expect(
      await screen.findByText("부가서비스 미신청 상태입니다."),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "부가서비스 결제하기" }),
    ).toBeEnabled();
  });

  it("조건을 바꾼 뒤 조회가 실패하면 이전 목록 대신 오류를 보인다", async () => {
    shouldFailFiltered = true;
    const router = await renderRoute(
      "/campaign/20/progress/manuscript?tab=list",
    );

    await screen.findAllByLabelText("원고 목록");
    await router.navigate(
      "/campaign/20/progress/manuscript?tab=list&status=APPROVED",
    );

    expect(
      await screen.findByRole("button", { name: "다시 시도" }),
    ).toBeInTheDocument();
    expect(screen.queryByLabelText("원고 목록")).toBeNull();
  });

  it("MO 컨펌 현황 탭은 집계만, 리스트 탭은 목록을 보인다", async () => {
    await renderRoute("/campaign/20/progress/manuscript");

    expect(await screen.findByText("캠페인 선정 인원")).toBeInTheDocument();
    await waitFor(() => expect(screen.getByText("8")).toBeInTheDocument());
    expect(screen.queryByLabelText("원고 목록")).toBeNull();
  });
});

describe("원고 목록 제출 일시", () => {
  it("회차의 마지막 제출 시각을 보이고, 없으면 '-'", async () => {
    response = {
      ...APPLIED,
      list: [
        {
          ...group(1, "하루뷰티", "CHECK"),
          rounds: [
            {
              ...group(1, "하루뷰티", "CHECK").rounds[0],
              submittedAt: "2026-11-30T14:23:18",
            },
          ],
        },
        group(2, "초록숲", "NONE"),
      ],
    };
    await renderRoute("/campaign/20/progress/manuscript?tab=list");

    const list = (
      await screen.findAllByLabelText("원고 목록")
    )[0] as HTMLElement;
    expect(within(list).getByText("2026-11-30 14:23:18")).toBeInTheDocument();
    const other = within(list)
      .getAllByText("초록숲")[0]!
      .closest("li, tr") as HTMLElement;
    expect(within(other).getByText("-")).toBeInTheDocument();
  });
});

describe("원고 상세", () => {
  async function openDetail(name: string) {
    const user = userEvent.setup();
    await renderRoute("/campaign/20/progress/manuscript?tab=list");
    const button = (
      await screen.findAllByRole("button", { name: `${name} 상세 보기` })
    )[0] as HTMLElement;
    // 상세를 여는 버튼이라 토글(눌림 상태)로 읽히지 않아야 함.
    expect(button).not.toHaveAttribute("aria-pressed");
    await user.click(button);
    return user;
  }

  it("대화를 보이고 원고 카드는 가장 최근 제출 메시지에 붙는다", async () => {
    const user = await openDetail("하루뷰티");

    expect(
      await screen.findByText("원고 초안을 전달드립니다."),
    ).toBeInTheDocument();
    expect(screen.getByText("제출한 원고")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "원고 내려받기" })).toBeEnabled();

    await user.click(screen.getByRole("button", { name: "원고 승인" }));
    await waitFor(() =>
      expect(serverApiV3.post).toHaveBeenCalledWith(
        "/campaign/20/posting/10/chat/approval",
      ),
    );
    expect(await screen.findByText("원고 승인 완료")).toBeInTheDocument();
  });

  it("글을 보내고, 포스트잇 메모 전송은 입력창에 넣는다", async () => {
    const user = await openDetail("하루뷰티");

    const input = await screen.findByRole("textbox", {
      name: "수정 요청 사항을 입력하세요. (최대 3,000자)",
    });
    await user.type(input, "제목을 바꿔 주세요");
    await user.click(screen.getByRole("button", { name: "전송" }));
    await waitFor(() =>
      expect(serverApiV3.post).toHaveBeenCalledWith(
        "/campaign/20/posting/10/chat/messages",
        { body: "제목을 바꿔 주세요", attachmentIdx: null },
      ),
    );

    await user.click(screen.getByRole("button", { name: "메모" }));
    await user.click(await screen.findByRole("button", { name: "메모 전송" }));
    expect(
      await screen.findByRole("textbox", {
        name: "수정 요청 사항을 입력하세요. (최대 3,000자)",
      }),
    ).toHaveValue("사진을 더 밝게 해 주세요");
  });

  it("포스트잇을 추가·수정·삭제하고, 고친 글을 바로 메모 전송한다", async () => {
    vi.mocked(serverApiV3.patch).mockResolvedValue({});
    vi.mocked(serverApiV3.delete).mockResolvedValue({});
    const user = await openDetail("하루뷰티");

    await user.click(await screen.findByRole("button", { name: "메모" }));
    await user.click(
      await screen.findByRole("button", { name: "메모 추가하기" }),
    );
    await waitFor(() =>
      expect(serverApiV3.post).toHaveBeenCalledWith(
        "/campaign/20/posting/memo",
        { title: "", memo: "" },
      ),
    );

    const memo = await screen.findByRole("textbox", {
      name: "내용을 입력하세요.",
    });
    await user.clear(memo);
    await user.type(memo, "고친 메모");
    await user.click(screen.getByRole("button", { name: "메모 전송" }));
    await waitFor(() =>
      expect(serverApiV3.patch).toHaveBeenCalledWith(
        "/campaign/20/posting/memo/5",
        { title: "수정 안내", memo: "고친 메모" },
      ),
    );
    expect(
      await screen.findByRole("textbox", {
        name: "수정 요청 사항을 입력하세요. (최대 3,000자)",
      }),
    ).toHaveValue("고친 메모");

    await user.click(screen.getByRole("button", { name: "메모" }));
    // 고친 직후 바로 삭제하면 저장은 보내지 않고 삭제만 보냄.
    vi.mocked(serverApiV3.patch).mockClear();
    await user.type(
      await screen.findByRole("textbox", { name: "내용을 입력하세요." }),
      " 더",
    );
    await user.click(screen.getByRole("button", { name: "삭제" }));
    await waitFor(() =>
      expect(serverApiV3.delete).toHaveBeenCalledWith(
        "/campaign/20/posting/memo/5",
      ),
    );
    expect(serverApiV3.patch).not.toHaveBeenCalled();
  });

  it("원고가 아직 전달되지 않은 줄은 안내만 보인다", async () => {
    response = {
      ...APPLIED,
      list: [
        {
          ...group(1, "하루뷰티", "NONE"),
          rounds: [
            {
              ...group(1, "하루뷰티", "NONE").rounds[0],
              manuscriptMapId: null,
            },
          ],
        },
      ],
    };
    await openDetail("하루뷰티");

    expect(
      await screen.findByText("아직 전달된 원고가 없습니다."),
    ).toBeInTheDocument();
  });
});

describe("원고컨펌 부가서비스 결제", () => {
  const UNAPPLIED = () => ({ ...APPLIED, list: [], addOnApplied: false });

  it("미신청 화면에서 결제 화면으로 가서 동의 후 결제하고 돌아온다", async () => {
    response = UNAPPLIED();
    const user = userEvent.setup();
    const router = await renderRoute(
      "/campaign/20/progress/manuscript?tab=list",
    );

    await user.click(
      await screen.findByRole("button", { name: "부가서비스 결제하기" }),
    );
    await waitFor(() =>
      expect(router.state.location.search).toContain("addon=1"),
    );
    expect(await screen.findByText("x 8명")).toBeInTheDocument();
    const payButton = screen.getByRole("button", { name: "결제" });
    expect(payButton).toBeDisabled();

    await user.click(screen.getByRole("checkbox", { name: /결제에 동의/ }));
    await user.click(payButton);
    await waitFor(() =>
      expect(serverApiV3.post).toHaveBeenCalledWith(
        "/campaign/20/manuscript/addon-apply",
      ),
    );
    await user.click(await screen.findByRole("button", { name: "확인" }));
    await waitFor(() =>
      expect(router.state.location.search).not.toContain("addon="),
    );
  });

  it("잔액이 모자라면 충전 버튼을 보인다", async () => {
    addonPreview = {
      ...addonPreview,
      balance: 10000,
      shortfallAmount: 30000,
      remainingBalanceAfterPayment: null,
    };
    await renderRoute("/campaign/20/progress/manuscript?addon=1");

    expect(
      await screen.findByRole("button", { name: "빅버드 머니 충전" }),
    ).toBeEnabled();
    expect(screen.queryByRole("button", { name: "결제" })).toBeNull();
  });

  it("결제 409 뒤 다시 읽기도 409면 안내 하나만 보이고 원고 컨펌으로 돌아간다", async () => {
    vi.mocked(serverApiV3.post).mockRejectedValueOnce(new ApiError(409, null));
    const user = userEvent.setup();
    const router = await renderRoute(
      "/campaign/20/progress/manuscript?addon=1",
    );
    await user.click(
      await screen.findByRole("checkbox", { name: /결제에 동의/ }),
    );
    addonPreviewError = new ApiError(409, null);
    await user.click(screen.getByRole("button", { name: "결제" }));

    await waitFor(() =>
      expect(router.state.location.search).not.toContain("addon="),
    );
    expect(toast.error).toHaveBeenCalledTimes(1);
    expect(toast.error).toHaveBeenCalledWith(
      "이미 신청했거나 지금은 신청할 수 없습니다.",
    );
  });

  it("이미 신청한 캠페인의 결제 화면(안내 조회 409)은 원고 컨펌으로 돌아간다", async () => {
    addonPreviewError = new ApiError(409, null);
    const router = await renderRoute(
      "/campaign/20/progress/manuscript?addon=1",
    );

    await waitFor(() =>
      expect(router.state.location.search).not.toContain("addon="),
    );
    expect(screen.queryByRole("button", { name: "결제" })).toBeNull();
    expect(toast.error).toHaveBeenCalledWith(
      "이미 신청했거나 지금은 신청할 수 없습니다.",
    );
  });

  it("이미 신청돼 결제가 409면 안내한다", async () => {
    vi.mocked(serverApiV3.post).mockRejectedValueOnce(new ApiError(409, null));
    const user = userEvent.setup();
    await renderRoute("/campaign/20/progress/manuscript?addon=1");

    await user.click(
      await screen.findByRole("checkbox", { name: /결제에 동의/ }),
    );
    await user.click(screen.getByRole("button", { name: "결제" }));
    await waitFor(() =>
      expect(toast.error).toHaveBeenCalledWith(
        "이미 신청했거나 지금은 신청할 수 없습니다. 금액을 다시 확인해 주세요.",
      ),
    );
  });

  it("종료 캠페인은 결제하기 버튼을 끈다", async () => {
    await renderRoute("/campaign/23/progress/manuscript?tab=list");

    expect(
      await screen.findByRole("button", { name: "부가서비스 결제하기" }),
    ).toBeDisabled();
  });

  it("종료 캠페인은 결제 화면의 결제 버튼을 끈다", async () => {
    const user = userEvent.setup();
    await renderRoute("/campaign/23/progress/manuscript?addon=1");
    await user.click(
      await screen.findByRole("checkbox", { name: /결제에 동의/ }),
    );
    expect(screen.getByRole("button", { name: "결제" })).toBeDisabled();
  });

  it("충전 결제창에서 돌아오면 부가서비스 결제 화면을 다시 연다", async () => {
    sessionStorage.setItem("manuscript-pending-addon:20", "1");
    const router = await renderRoute(
      "/campaign/20/progress/manuscript?isPaid=true",
    );

    expect(await screen.findByText("충전 요청 완료")).toBeInTheDocument();
    await waitFor(() => expect(router.state.location.search).toBe("?addon=1"));
  });

  it("회차마다 원고 카드를 붙이고, 결정이 끝난 지난 원고는 내려받기만 보인다", async () => {
    const submitted = (
      idx: number,
      mapId: number,
      status: string,
      title: string,
    ) => ({
      ...message(idx, `${mapId}회차 원고컨펌입니다`, false),
      messageType: "MANUSCRIPT_SUBMIT",
      refType: "MANUSCRIPT_MAP",
      refId: mapId,
      manuscriptCheckStatus: status,
      manuscriptTitle: title,
    });
    chatResponse = {
      ...CHAT,
      messages: [
        submitted(1, 9, "APPROVAL", "1회차 리뷰"),
        message(2, "확인했습니다", true),
        submitted(3, 10, "CHECK", "2회차 리뷰"),
        submitted(4, 11, "CHECK", "다른 회차"),
      ],
    };
    const user = userEvent.setup();
    await renderRoute("/campaign/20/progress/manuscript?tab=list");
    await user.click(
      (
        await screen.findAllByRole("button", { name: "하루뷰티 상세 보기" })
      )[0] as HTMLElement,
    );

    expect(await screen.findByText("1회차 리뷰")).toBeInTheDocument();
    expect(screen.getByText("2회차 리뷰")).toBeInTheDocument();
    // 결정 버튼은 지금 연 회차(10)가 결정 전(CHECK)일 때 그 카드에만.
    expect(screen.getAllByRole("button", { name: "원고 승인" })).toHaveLength(
      1,
    );
    expect(
      screen.getAllByRole("button", { name: "원고 내려받기" }),
    ).toHaveLength(3);
  });

  it("원고 카드 내려받기는 원본·직권 수정본을 보이고 고른 파일을 받는다", async () => {
    vi.mocked(serverApiV3.download).mockResolvedValue({
      blob: new Blob(["<html></html>"]),
      fileName: null,
    });
    URL.createObjectURL = vi.fn(() => "blob:x");
    URL.revokeObjectURL = vi.fn();
    const user = userEvent.setup();
    await renderRoute("/campaign/20/progress/manuscript?tab=list");
    await user.click(
      (
        await screen.findAllByRole("button", { name: "하루뷰티 상세 보기" })
      )[0] as HTMLElement,
    );

    await user.click(
      await screen.findByRole("button", { name: "원고 내려받기" }),
    );
    expect(await screen.findByText("1회차_원고_원본.html")).toBeInTheDocument();
    expect(screen.getByText("2KB · 2026-09-17 14:17")).toBeInTheDocument();
    expect(screen.getByText("2.9KB · 2026-09-17 14:20")).toBeInTheDocument();

    await user.click(screen.getByText("1회차_원고_직권수정본.html"));
    await waitFor(() =>
      expect(serverApiV3.download).toHaveBeenCalledWith(
        "/campaign/20/posting/10/download",
        { params: { version: "CLIENT_EDIT" } },
      ),
    );
  });
});
