import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { createMemoryRouter, RouterProvider } from "react-router";
import { toast } from "sonner";
import useSWR, { SWRConfig } from "swr";

import { campaignDetailKey } from "@/entities/campaign";
import { ApiError, serverApiV3 } from "@/shared/api";

import { ManuscriptStep } from "./ManuscriptStep";

import type { ReactNode } from "react";

vi.mock("@/shared/api", async (importOriginal) => ({
  ...(await importOriginal<Record<string, unknown>>()),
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

function group(userIdx: number, nickname: string, status: string) {
  return {
    userIdx,
    proposalIdx: userIdx + 100,
    influencerId: `handle${userIdx}`,
    bigbirdNickname: nickname,
    postingPlatform: "NAVER",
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
  vi.mocked(serverApiV3.get)
    .mockReset()
    .mockImplementation(((path: string, config: unknown) => {
      if (path === "/campaign/20/posting/10/chat")
        return Promise.resolve(chatResponse);
      if (path === "/campaign/20/posting/10/chat-anchor")
        return Promise.resolve({ threadIdx: 1, messageIdx: 2 });
      if (path === "/campaign/20/posting/memo") return Promise.resolve(POSTITS);
      if (path === "/matching/influencer/proposal/101/info")
        return Promise.resolve({
          result: true,
          influencer: { platformIdx: 1, platformId: "haru", nickname: null },
          campaign: { campaignName: "반려다움 덴탈츄", campaignType: "PICK형" },
          offer: { initialAmount: 100000, currentAmount: 110000 },
        });
      if (path === "/campaign/20/posting/10/text")
        return Promise.resolve({
          title: "덴탈츄 원고",
          content:
            '<p style="text-align: center;">본문</p><p><img src="https://x/error.svg" alt="a.png" title="a.png" width="200" data-display="inline"></p>',
        });
      if (path === "/campaign/20/posting/10/images")
        return Promise.resolve([
          {
            id: 1,
            imageIndex: 0,
            imageUrl: "https://cdn/a.png",
            fileName: "a.png",
          },
        ]);
      if (path === "/campaign/20/posting/10/videos") return Promise.resolve([]);
      if (path === "/campaign/20/posting/10/download-info")
        return Promise.resolve({
          versions: [
            {
              version: "ORIGINAL",
              manuscriptMapId: 9,
              fileName: "1회차_원고_원본.html",
              fileSize: 2049,
              registeredAt: "2026-09-17T14:17:29.627",
              files: [
                {
                  format: "HTML",
                  fileName: "1회차_원고_원본.html",
                  fileSize: 2049,
                },
                {
                  format: "PDF",
                  fileName: "1회차_원고_원본.pdf",
                  fileSize: 2049000,
                },
                {
                  format: "WORD",
                  fileName: "1회차_원고_원본.docx",
                  fileSize: 2253900,
                },
              ],
            },
            {
              version: "CLIENT_EDIT",
              manuscriptMapId: 10,
              fileName: "1회차_원고_직권수정본.html",
              fileSize: 2931,
              registeredAt: "2026-09-17T14:20:06.407",
              files: [
                {
                  format: "HTML",
                  fileName: "1회차_원고_직권수정본.html",
                  fileSize: 2931,
                },
                {
                  format: "PDF",
                  fileName: "1회차_원고_직권수정본.pdf",
                  fileSize: 2931000,
                },
                {
                  format: "WORD",
                  fileName: "1회차_원고_직권수정본.docx",
                  fileSize: 3224100,
                },
              ],
            },
          ],
        });
      if (path === "/campaign/20/manuscript/addon-preview")
        return addonPreviewError
          ? Promise.reject(addonPreviewError)
          : Promise.resolve(addonPreview);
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
      return Promise.reject(new Error(`unmocked ${path}`));
    }) as never);
  vi.mocked(serverApiV3.post).mockReset().mockResolvedValue({});
  vi.mocked(serverApiV3.put).mockReset().mockResolvedValue({});
  // 크리에이터가 마지막으로 제출한 원본 다운로드 파일(서버 형식: 제목 h1 + 본문 + 첨부파일 목록).
  vi.mocked(serverApiV3.download)
    .mockReset()
    .mockResolvedValue({
      blob: new Blob([
        '<!DOCTYPE html><html><head><meta charset="utf-8"><title>덴탈츄 원고</title></head><body><h1>덴탈츄 원고</h1><p style="text-align: center;">처음 본문</p><h2>첨부파일</h2><ul><li><a href="https://cdn/a.png">a.png</a></li></ul></body></html>',
      ]),
      fileName: null,
    });
  vi.mocked(toast).mockClear();
});

// 주소 쿼리 변화(`addon`·상태 필터)는 router.state.location 으로 확인함.
// 크리에이터 정보·충전 화면은 다른 feature라 페이지가 넘기는 자리만 그림.
// 종료 캠페인은 페이지가 `isReadOnly`·`isAddonClosed`로 넘김.
function renderStep(
  entry: string,
  {
    isClosed = false,
    isGroupBuy = false,
    probe,
  }: { isClosed?: boolean; isGroupBuy?: boolean; probe?: ReactNode } = {},
) {
  const router = createMemoryRouter(
    [
      {
        path: "*",
        element: (
          <ManuscriptStep
            campaignIdx={20}
            campaignName="반려다움 덴탈츄"
            myName="tester"
            isReadOnly={isClosed}
            isAddonClosed={isClosed}
            isGroupBuy={isGroupBuy}
            renderMobileHeader={(actions) => actions}
            renderMobileHeaderTitled={(title) => <h1>{title}</h1>}
            renderCreatorInfo={(proposalIdx) => (
              <p>{`크리에이터 정보 ${proposalIdx}`}</p>
            )}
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

describe("원고 컨펌 목록", () => {
  it("집계와 줄을 보이고, 서버 상태를 화면 4종으로 묶는다", async () => {
    renderStep("/?tab=list");

    const list = (
      await screen.findAllByLabelText("원고 목록")
    )[0] as HTMLElement;
    expect(within(list).getByText("수정 중")).toBeInTheDocument();
    expect(within(list).getByText("승인 완료")).toBeInTheDocument();
    expect(listRequests[0]).toEqual({ params: { page: 1, pageSize: 10 } });
  });

  it("미신청 캠페인은 집계 대신 '-'와 부가서비스 안내를 보인다", async () => {
    response = { ...APPLIED, list: [], addOnApplied: false };
    renderStep("/?tab=list");

    expect(
      await screen.findByText("부가서비스 미신청 상태입니다."),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "부가서비스 결제하기" }),
    ).toBeEnabled();
  });

  it("조건을 바꾼 뒤 조회가 실패하면 이전 목록 대신 오류를 보인다", async () => {
    shouldFailFiltered = true;
    const router = renderStep("/?tab=list");

    await screen.findAllByLabelText("원고 목록");
    await router.navigate("/?tab=list&status=APPROVED");

    expect(
      await screen.findByRole("button", { name: "다시 시도" }),
    ).toBeInTheDocument();
    expect(screen.queryByLabelText("원고 목록")).toBeNull();
  });

  it("MO 컨펌 현황 탭은 집계만, 리스트 탭은 목록을 보인다", async () => {
    renderStep("/");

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
    renderStep("/?tab=list");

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
  async function openDetail(name: string, probe?: ReactNode) {
    const user = userEvent.setup();
    renderStep("/?tab=list", { probe });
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

  it("원고를 승인하면 LNB가 쓰는 캠페인 상세를 다시 읽는다", async () => {
    const { reads, probe } = createDetailProbe();
    const user = await openDetail("하루뷰티", probe);
    await screen.findByText("원고 초안을 전달드립니다.");
    await waitFor(() => expect(reads).toHaveLength(1));

    await user.click(screen.getByRole("button", { name: "원고 승인" }));

    await waitFor(() => expect(reads).toHaveLength(2));
  });

  it("원고 승인이 실패하면 캠페인 상세를 다시 읽지 않는다", async () => {
    vi.mocked(serverApiV3.post).mockRejectedValue(new ApiError(409, null));
    const { reads, probe } = createDetailProbe();
    const user = await openDetail("하루뷰티", probe);
    await screen.findByText("원고 초안을 전달드립니다.");
    await waitFor(() => expect(reads).toHaveLength(1));

    await user.click(screen.getByRole("button", { name: "원고 승인" }));

    await waitFor(() => expect(toast.error).toHaveBeenCalled());
    expect(reads).toHaveLength(1);
  });

  it("대화의 이미지 첨부는 파일 이름 대신 썸네일로 보인다", async () => {
    CHAT.messages.push({
      ...message(4, "https://cdn.example/draft.jpg", false),
      attachmentIdx: 80,
      fileName: "draft.jpg",
      fileSize: 2048,
      fileType: "image/jpeg",
    } as never);
    try {
      await openDetail("하루뷰티");

      expect(
        await screen.findByRole("img", { name: "draft.jpg" }),
      ).toHaveAttribute("src", "https://cdn.example/draft.jpg");
      expect(screen.queryByText("draft.jpg")).not.toBeInTheDocument();
    } finally {
      CHAT.messages.pop();
    }
  });

  it("제안 카드는 결정 버튼 없이 보이고, 보낸 때 배지로 남고 수락 카드가 매칭 완료다", async () => {
    const offer = (
      idx: number,
      round: number,
      proposedBy: string,
      action: string,
      messageType: string,
    ) => ({
      ...message(idx, "캠페인 제안", proposedBy === "ADVERTISER"),
      messageType,
      refType: "PROPOSAL_OFFER",
      proposalRound: round,
      proposalAmount: 100000 + round * 10000,
      proposalProposedBy: proposedBy,
      proposalAction: action,
    });
    chatResponse = {
      ...CHAT,
      messages: [
        offer(20, 0, "ADVERTISER", "SUPERSEDED", "PROPOSAL_INITIAL"),
        offer(21, 1, "INFLUENCER", "ACCEPTED", "PROPOSAL_RENEGOTIATE"),
        // 크리에이터 재제안을 광고주가 수락.
        {
          ...offer(22, 1, "INFLUENCER", "ACCEPTED", "PROPOSAL_ACCEPTED"),
          isUserMessage: true,
        },
        ...CHAT.messages,
      ],
    };
    await openDetail("하루뷰티");

    expect(await screen.findByText("캠페인 제안")).toBeInTheDocument();
    // 제목·진행 내용은 제안 정보 조회에서 옴.
    await waitFor(() =>
      expect(
        screen
          .getAllByRole("article")
          .every(
            (card) =>
              within(card).queryByText("반려다움 덴탈츄") !== null &&
              within(card).queryByText("PICK형") !== null,
          ),
      ).toBe(true),
    );
    const badges = screen
      .getAllByRole("article")
      .map((card) => card.querySelector("[data-slot=badge]")?.textContent);
    expect(badges).toEqual(["캠페인 제안", "재협상 요청", "매칭 완료"]);
    // 재제안 카드는 제안한 크리에이터 쪽, 수락 카드는 보낸 광고주 쪽.
    expect(
      screen
        .getAllByRole("article")
        .map((card) => card.parentElement?.classList.contains("justify-end")),
    ).toEqual([true, false, true]);
    expect(screen.getByText("100,000원")).toBeInTheDocument();
    expect(screen.getAllByText("110,000원")).toHaveLength(2);
    expect(
      screen.queryByRole("button", { name: /수락|거절|다시 제안/ }),
    ).toBeNull();
  });

  it("글을 보낸다", async () => {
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
  });

  it("포스트잇을 추가·수정·복사하고, 확인 창을 거쳐 삭제한다", async () => {
    vi.mocked(serverApiV3.patch).mockResolvedValue({});
    vi.mocked(serverApiV3.delete).mockResolvedValue({});
    const user = await openDetail("하루뷰티");
    const writeText = vi
      .spyOn(navigator.clipboard, "writeText")
      .mockResolvedValue();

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
    expect(toast).toHaveBeenCalledWith(
      "메모가 추가되었습니다. 내용을 작성해 주세요.",
    );

    const memo = await screen.findByRole("textbox", {
      name: "내용을 입력하세요.",
    });
    await user.clear(memo);
    await user.type(memo, "고친 메모");
    // 저장이 끝나기 전에 눌러도 칸에 쓴 지금 글이 복사됨.
    await user.click(screen.getByRole("button", { name: "복사" }));
    await waitFor(() =>
      expect(serverApiV3.patch).toHaveBeenCalledWith(
        "/campaign/20/posting/memo/5",
        { title: "수정 안내", memo: "고친 메모" },
      ),
    );
    expect(writeText).toHaveBeenCalledWith("고친 메모");
    expect(toast).toHaveBeenCalledWith("메모가 복사되었습니다.");

    await user.click(screen.getByRole("button", { name: "삭제" }));
    const dialog = await screen.findByRole("alertdialog");
    expect(serverApiV3.delete).not.toHaveBeenCalled();
    await user.click(within(dialog).getByRole("button", { name: "삭제" }));
    await waitFor(() =>
      expect(serverApiV3.delete).toHaveBeenCalledWith(
        "/campaign/20/posting/memo/5",
      ),
    );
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
  describe("원고 수정 에디터", () => {
    async function openEditor() {
      const user = await openDetail("하루뷰티");
      await screen.findByText("원고 초안을 전달드립니다.");
      await user.click(screen.getByRole("button", { name: "수정" }));
      await screen.findByRole("heading", { name: "원고 수정 에디터" });
      return user;
    }

    it("원고를 열고, 임시 저장은 직권 수정을 시작한 뒤 제목·본문을 저장한다", async () => {
      const user = await openEditor();
      const title = await screen.findByLabelText(/원고 제목/);
      expect(title).toHaveValue("덴탈츄 원고");

      await user.clear(title);
      await user.type(title, "고친 제목");
      await user.click(screen.getByRole("button", { name: "임시 저장" }));

      await waitFor(() =>
        expect(serverApiV3.post).toHaveBeenCalledWith(
          "/campaign/20/posting/10/text",
          expect.objectContaining({ title: "고친 제목" }),
        ),
      );
      expect(serverApiV3.put).toHaveBeenCalledWith(
        "/campaign/20/posting/10/editing",
      );
      const saved = vi
        .mocked(serverApiV3.post)
        .mock.calls.find(
          ([path]) => path === "/campaign/20/posting/10/text",
        )?.[1] as { content: string };
      // 정렬과 이미지(파일 주소로 맞춘 src·나머지 속성)를 그대로 저장.
      expect(saved.content).toContain("text-align: center;");
      expect(saved.content).toContain(
        '<img src="https://cdn/a.png" alt="a.png" title="a.png" width="200" data-display="inline">',
      );
      expect(toast).toHaveBeenCalledWith("임시 저장이 완료되었습니다.");
    });

    it("원고 수정 요청은 고친 것이 있어야 켜지고, 임시 저장해도 켜진 채로 남는다", async () => {
      const user = await openEditor();
      const request = screen.getByRole("button", { name: "원고 수정 요청" });
      expect(request).toBeDisabled();
      await user.type(await screen.findByLabelText(/원고 제목/), "!");
      expect(request).toBeEnabled();
      await user.click(screen.getByRole("button", { name: "임시 저장" }));
      await waitFor(() =>
        expect(toast).toHaveBeenCalledWith("임시 저장이 완료되었습니다."),
      );
      expect(request).toBeEnabled();
    });

    it("원고 수정 요청은 저장 뒤 수정 완료를 보내고, 완료 알럿을 닫으면 대화로 돌아간다", async () => {
      const user = await openEditor();
      await user.type(await screen.findByLabelText(/원고 제목/), "!");
      await user.click(screen.getByRole("button", { name: "원고 수정 요청" }));

      expect(await screen.findByText("수정사항 전달 완료")).toBeInTheDocument();
      // 블로그 수정 요청본은 원본과 비교해 지운 글자는 빨간 취소선, 추가한 글자는 파란 글씨(REQ-14-0110).
      const sent = vi
        .mocked(serverApiV3.post)
        .mock.calls.find(
          ([path]) => path === "/campaign/20/posting/10/text",
        )?.[1] as { content: string };
      expect(sent.content).toContain(
        '<span style="color: rgb(255, 0, 0);"><s>처음 </s></span>본문',
      );
      expect(serverApiV3.post).toHaveBeenCalledWith(
        "/campaign/20/posting/10/chat/editing",
      );
      await user.click(screen.getByRole("button", { name: "완료" }));
      expect(
        await screen.findByText("원고 초안을 전달드립니다."),
      ).toBeVisible();
      expect(
        screen.queryByRole("heading", { name: "원고 수정 에디터" }),
      ).toBeNull();
    });

    it("수정 요청 전송이 실패하면 칠하기 전 본문으로 임시 저장본을 되돌린다", async () => {
      const user = await openEditor();
      vi.mocked(serverApiV3.post).mockImplementation((path: string) =>
        path === "/campaign/20/posting/10/chat/editing"
          ? Promise.reject(new Error("network"))
          : Promise.resolve({}),
      );
      await user.type(await screen.findByLabelText(/원고 제목/), "!");
      await user.click(screen.getByRole("button", { name: "원고 수정 요청" }));

      await waitFor(() =>
        expect(toast.error).toHaveBeenCalledWith(
          "저장하지 못했습니다. 잠시 후 다시 시도해 주세요.",
        ),
      );
      const saved = vi
        .mocked(serverApiV3.post)
        .mock.calls.filter(([path]) => path === "/campaign/20/posting/10/text")
        .map(([, body]) => (body as { content: string }).content);
      expect(saved).toHaveLength(2);
      expect(saved[0]).toContain("<s>처음 </s>");
      expect(saved[1]).not.toContain("<s>");
    });

    it("임시 저장 뒤 닫았다가 다시 열면 저장한 제목으로 연다", async () => {
      const user = await openEditor();
      const title = await screen.findByLabelText(/원고 제목/);
      await user.clear(title);
      await user.type(title, "저장한 제목");
      await user.click(screen.getByRole("button", { name: "임시 저장" }));
      await waitFor(() =>
        expect(toast).toHaveBeenCalledWith("임시 저장이 완료되었습니다."),
      );

      await user.click(
        within(
          screen.getByRole("region", { name: "원고 수정 에디터" }),
        ).getByRole("button", { name: "뒤로가기" }),
      );
      await user.click(await screen.findByRole("button", { name: "수정" }));
      expect(await screen.findByLabelText(/원고 제목/)).toHaveValue(
        "저장한 제목",
      );
    });

    it("메모를 보고 돌아와도 고치던 내용이 남는다", async () => {
      const user = await openEditor();
      await user.type(await screen.findByLabelText(/원고 제목/), "!");
      await user.click(
        within(
          screen.getByRole("region", { name: "원고 수정 에디터" }),
        ).getByRole("button", { name: "메모" }),
      );
      await screen.findByRole("button", { name: "메모 추가하기" });
      await user.click(await screen.findByRole("button", { name: "뒤로가기" }));
      expect(await screen.findByLabelText(/원고 제목/)).toHaveValue(
        "덴탈츄 원고!",
      );
    });

    it("TAB·MO 상세 머리줄의 닫기도 고친 내용이 있으면 묻고, 나가면 목록으로 돌아간다", async () => {
      const user = await openEditor();
      await user.type(await screen.findByLabelText(/원고 제목/), "!");
      await user.click(screen.getByRole("button", { name: "닫기" }));

      expect(await screen.findByText("원고 수정 취소")).toBeInTheDocument();
      await user.click(screen.getByRole("button", { name: "취소" }));
      expect(screen.getByLabelText(/원고 제목/)).toHaveValue("덴탈츄 원고!");

      await user.click(screen.getByRole("button", { name: "닫기" }));
      await user.click(
        await screen.findByRole("button", { name: "에디터 나가기" }),
      );
      expect(screen.queryByLabelText(/원고 제목/)).toBeNull();
    });

    it("PC 드로어를 Esc로 닫을 때 고친 내용이 있으면 묻고, 취소하면 그대로 둔다", async () => {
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
      const user = await openEditor();
      await user.type(await screen.findByLabelText(/원고 제목/), "!");
      await user.keyboard("{Escape}");

      expect(await screen.findByText("원고 수정 취소")).toBeInTheDocument();
      await user.click(screen.getByRole("button", { name: "취소" }));
      expect(screen.getByLabelText(/원고 제목/)).toHaveValue("덴탈츄 원고!");
    });

    it("이미지·영상 목록을 못 읽어도 저장된 본문으로 연다", async () => {
      const get = vi.mocked(serverApiV3.get).getMockImplementation();
      vi.mocked(serverApiV3.get).mockImplementation((path, config) =>
        /\/posting\/10\/(images|videos)$/.test(path)
          ? Promise.reject(new ApiError(404, { result: false }))
          : (get?.(path, config) as never),
      );
      await openEditor();
      expect(await screen.findByLabelText(/원고 제목/)).toHaveValue(
        "덴탈츄 원고",
      );
    });

    it("사진·영상 목록이 404가 아닌 오류면 빈 목록으로 열지 않고 다시 시도를 보인다", async () => {
      const get = vi.mocked(serverApiV3.get).getMockImplementation();
      vi.mocked(serverApiV3.get).mockImplementation((path, config) =>
        /\/posting\/10\/images$/.test(path)
          ? Promise.reject(new ApiError(500, { result: false }))
          : (get?.(path, config) as never),
      );
      const user = await openDetail("하루뷰티");
      await screen.findByText("원고 초안을 전달드립니다.");
      await user.click(screen.getByRole("button", { name: "수정" }));
      expect(
        await screen.findByRole("button", { name: "다시 시도" }),
      ).toBeInTheDocument();
      expect(screen.queryByLabelText(/원고 제목/)).toBeNull();
    });

    it("인스타그램 원고는 제목 없이 글자 본문만 고치고 본문만 저장한다", async () => {
      response = {
        ...APPLIED,
        list: [
          { ...APPLIED.list[0], postingPlatform: "INSTAGRAM" },
          APPLIED.list[1],
        ],
      };
      const user = await openEditor();
      const body = await screen.findByRole("textbox", { name: "원고 본문" });
      expect(body.tagName).toBe("TEXTAREA");
      expect(screen.queryByLabelText(/원고 제목/)).toBeNull();
      const region = screen.getByRole("region", { name: "원고 이미지/동영상" });
      expect(region).toHaveTextContent(
        "포스팅 순서대로 업로드해 주세요. (이미지 최대 4개, 동영상 최대 1개)",
      );
      expect(screen.getByRole("img", { name: "사진 1" })).toHaveAttribute(
        "src",
        "https://cdn/a.png",
      );
      expect(screen.queryByRole("toolbar")).toBeNull();

      await user.clear(body);
      await user.type(body, "인스타 본문");
      await user.click(screen.getByRole("button", { name: "임시 저장" }));

      await waitFor(() =>
        expect(serverApiV3.post).toHaveBeenCalledWith(
          "/campaign/20/posting/10/text",
          { content: "인스타 본문" },
        ),
      );
    });

    it("글자 원고는 사진·동영상을 추가·이동해 임시 저장 때 v2 모양으로 보낸다", async () => {
      response = {
        ...APPLIED,
        list: [
          { ...APPLIED.list[0], postingPlatform: "INSTAGRAM" },
          APPLIED.list[1],
        ],
      };
      // jsdom에는 미리보기 주소가 없어 이 테스트에서만 채움.
      const { createObjectURL, revokeObjectURL } = URL;
      URL.createObjectURL = vi.fn(() => "blob:new");
      URL.revokeObjectURL = vi.fn();
      onTestFinished(() => {
        URL.createObjectURL = createObjectURL;
        URL.revokeObjectURL = revokeObjectURL;
      });
      const user = await openEditor();
      const region = await screen.findByRole("region", {
        name: "원고 이미지/동영상",
      });
      const input = region.querySelector<HTMLInputElement>(
        'input[type="file"]',
      ) as HTMLInputElement;
      const photo = new File(["b"], "b.png", { type: "image/png" });
      await user.upload(input, photo);
      expect(within(region).getAllByRole("listitem")).toHaveLength(2);
      await user.click(
        within(region).getByRole("button", { name: "사진 2 앞으로" }),
      );
      await user.click(screen.getByRole("button", { name: "임시 저장" }));

      await waitFor(() =>
        expect(serverApiV3.post).toHaveBeenCalledWith(
          "/campaign/20/posting/10/images",
          expect.any(FormData),
        ),
      );
      const form = vi
        .mocked(serverApiV3.post)
        .mock.calls.find(
          ([path]) => path === "/campaign/20/posting/10/images",
        )?.[1] as FormData;
      const part = (name: string) =>
        (form.get(name) as Blob).text().then((text) => JSON.parse(text));
      expect(form.getAll("files")).toHaveLength(1);
      expect(await part("filesIndex")).toEqual([0]);
      expect(await part("delArr")).toEqual([]);
      expect(await part("orderIndex")).toEqual([
        { prevIndex: 0, nextIndex: 1 },
      ]);
      // 영상은 바뀐 것이 없어 보내지 않음.
      expect(serverApiV3.post).not.toHaveBeenCalledWith(
        "/campaign/20/posting/10/videos",
        expect.anything(),
      );
    });

    it("유튜브 원고는 동영상만 4개까지 받고, 서버가 준 영상 길이를 보여 준다", async () => {
      response = {
        ...APPLIED,
        list: [
          { ...APPLIED.list[0], postingPlatform: "YOUTUBE" },
          APPLIED.list[1],
        ],
      };
      const get = vi.mocked(serverApiV3.get).getMockImplementation();
      vi.mocked(serverApiV3.get).mockImplementation((path: string) =>
        path === "/campaign/20/posting/10/videos"
          ? Promise.resolve([
              {
                id: 5,
                videoIndex: 0,
                thumbnailUrl: "https://cdn/v.jpg",
                duration: 65,
              },
              { id: 6, videoIndex: 1, thumbnailUrl: "https://cdn/w.jpg" },
            ])
          : (get?.(path) ?? Promise.resolve({})),
      );
      const { createObjectURL, revokeObjectURL } = URL;
      URL.createObjectURL = vi.fn(() => "blob:new");
      URL.revokeObjectURL = vi.fn();
      onTestFinished(() => {
        URL.createObjectURL = createObjectURL;
        URL.revokeObjectURL = revokeObjectURL;
      });
      const user = await openEditor();
      const region = await screen.findByRole("region", { name: "원고 동영상" });
      expect(region).toHaveTextContent("동영상 최대 4개까지 업로드 가능");
      // 길이를 준 영상만 표시(B-70 전에는 서버 값이 없어 숨김).
      expect(within(region).getAllByText(/^\d\d:\d\d$/)).toHaveLength(1);
      expect(region).toHaveTextContent("01:05");

      const input = region.querySelector<HTMLInputElement>(
        'input[type="file"]',
      ) as HTMLInputElement;
      const clip = (name: string) =>
        new File(["v"], name, { type: "video/mp4" });
      await user.upload(input, [clip("a.mp4"), clip("b.mp4"), clip("c.mp4")]);
      // 서버 사진 1장 + 영상 2개 + 새 영상 2개(셋째는 4개를 넘어 뺌).
      expect(within(region).getAllByRole("listitem")).toHaveLength(5);
      expect(toast.error).toHaveBeenCalledWith(
        "동영상은 최대 4개까지 올릴 수 있어요.",
      );
      expect(
        within(region).getByRole("button", {
          name: /포스팅 순서대로 업로드 해주세요/,
        }),
      ).toBeDisabled();
    });

    it("유튜브 원고는 제목과 글자 본문을 고친다", async () => {
      response = {
        ...APPLIED,
        list: [
          { ...APPLIED.list[0], postingPlatform: "YOUTUBE" },
          APPLIED.list[1],
        ],
      };
      await openEditor();
      expect(await screen.findByLabelText(/원고 제목/)).toHaveValue(
        "덴탈츄 원고",
      );
      expect(screen.getByRole("textbox", { name: "원고 본문" }).tagName).toBe(
        "TEXTAREA",
      );
      expect(screen.queryByRole("toolbar")).toBeNull();
    });

    it("고친 내용이 있으면 뒤로 갈 때 묻고, 나가면 저장하지 않는다", async () => {
      const user = await openEditor();
      await user.type(await screen.findByLabelText(/원고 제목/), "!");
      await user.click(
        within(
          screen.getByRole("region", { name: "원고 수정 에디터" }),
        ).getByRole("button", { name: "뒤로가기" }),
      );

      expect(await screen.findByText("원고 수정 취소")).toBeInTheDocument();
      await user.click(screen.getByRole("button", { name: "에디터 나가기" }));
      expect(
        screen.queryByRole("heading", { name: "원고 수정 에디터" }),
      ).toBeNull();
      expect(serverApiV3.post).not.toHaveBeenCalledWith(
        "/campaign/20/posting/10/text",
        expect.anything(),
      );
    });
  });
});

describe("원고컨펌 부가서비스 결제", () => {
  const UNAPPLIED = () => ({ ...APPLIED, list: [], addOnApplied: false });

  it("미신청 화면에서 결제 화면으로 가서 동의 후 결제하고 돌아온다", async () => {
    response = UNAPPLIED();
    const user = userEvent.setup();
    const router = renderStep("/?tab=list");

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

  it("공구형 캠페인은 동의 문구에 공구 수수료 안내를 넣는다", async () => {
    renderStep("/?addon=1", { isGroupBuy: true });

    expect(await screen.findByText(/공구 수수료는/)).toBeInTheDocument();
  });

  it("공구형이 아니면 공구 수수료 안내를 넣지 않는다", async () => {
    renderStep("/?addon=1");

    await screen.findByRole("checkbox", { name: /결제에 동의/ });
    expect(screen.queryByText(/공구 수수료는/)).toBeNull();
  });

  it("잔액이 모자라면 충전 버튼을 보인다", async () => {
    addonPreview = {
      ...addonPreview,
      balance: 10000,
      shortfallAmount: 30000,
      remainingBalanceAfterPayment: null,
    };
    renderStep("/?addon=1");

    expect(
      await screen.findByRole("button", { name: "빅버드 머니 충전" }),
    ).toBeEnabled();
    expect(screen.queryByRole("button", { name: "결제" })).toBeNull();
  });

  it("결제 409 뒤 다시 읽기도 409면 안내 하나만 보이고 원고 컨펌으로 돌아간다", async () => {
    vi.mocked(serverApiV3.post).mockRejectedValueOnce(new ApiError(409, null));
    const user = userEvent.setup();
    const router = renderStep("/?addon=1");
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
    const router = renderStep("/?addon=1");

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
    renderStep("/?addon=1");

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
    response = UNAPPLIED();
    renderStep("/?tab=list", { isClosed: true });

    expect(
      await screen.findByRole("button", { name: "부가서비스 결제하기" }),
    ).toBeDisabled();
  });

  it("종료 캠페인은 결제 화면의 결제 버튼을 끈다", async () => {
    const user = userEvent.setup();
    renderStep("/?addon=1", { isClosed: true });
    await user.click(
      await screen.findByRole("checkbox", { name: /결제에 동의/ }),
    );
    expect(screen.getByRole("button", { name: "결제" })).toBeDisabled();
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
        // 광고주 직권 수정 완료도 같은 회차(10)의 카드지만 내려받기만.
        {
          ...submitted(5, 10, "CHECK", "2회차 수정본"),
          ...message(5, "원고 수정이 완료되었습니다.", true),
          messageType: "REVISION_REQUEST",
          refType: "MANUSCRIPT_MAP",
          refId: 10,
          manuscriptCheckStatus: "CHECK",
          manuscriptTitle: "2회차 수정본",
        },
      ],
    };
    const user = userEvent.setup();
    renderStep("/?tab=list");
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
    ).toHaveLength(4);
    expect(screen.getByText("2회차 수정본")).toBeInTheDocument();
  });

  it.each([
    ["EDITING", 1],
    ["PROCEEDING", 0],
  ])(
    "연 회차가 %s면 원고 카드 결정 버튼을 %i개 보인다(임시 저장 뒤에도 이어서 고치고 수정 요청)",
    async (status, count) => {
      chatResponse = {
        ...CHAT,
        messages: [
          {
            ...message(1, "1회차 원고컨펌입니다", false),
            messageType: "MANUSCRIPT_SUBMIT",
            refType: "MANUSCRIPT_MAP",
            refId: 10,
            manuscriptCheckStatus: status,
            manuscriptTitle: "1회차 리뷰",
          },
        ],
      };
      const user = userEvent.setup();
      renderStep("/?tab=list");
      await user.click(
        (
          await screen.findAllByRole("button", { name: "하루뷰티 상세 보기" })
        )[0] as HTMLElement,
      );

      expect(await screen.findByText("1회차 리뷰")).toBeInTheDocument();
      expect(
        screen.queryAllByRole("button", { name: "원고 승인" }),
      ).toHaveLength(count);
    },
  );

  it("MO는 원고 내려받기를 드로어로 열고 고른 파일을 받는다", async () => {
    vi.mocked(serverApiV3.download).mockResolvedValue({
      blob: new Blob(["<html></html>"]),
      fileName: null,
    });
    URL.createObjectURL = vi.fn(() => "blob:x");
    URL.revokeObjectURL = vi.fn();
    // MO 폭(모든 미디어 쿼리 거짓). 드로어 라이브러리가 matchMedia를 부름.
    const originalMatchMedia = window.matchMedia;
    window.matchMedia = vi.fn().mockImplementation((query: string) => ({
      matches: false,
      media: query,
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
      addListener: vi.fn(),
      removeListener: vi.fn(),
    }));
    // 드로어 라이브러리가 끌기 처리에 쓰는 포인터 캡처(jsdom에 없음).
    const originalSetPointerCapture = Element.prototype.setPointerCapture;
    Element.prototype.setPointerCapture = () => {};
    onTestFinished(() => {
      window.matchMedia = originalMatchMedia;
      Element.prototype.setPointerCapture = originalSetPointerCapture;
    });
    const user = userEvent.setup();
    renderStep("/?tab=list");
    await user.click(
      (
        await screen.findAllByRole("button", { name: "하루뷰티 상세 보기" })
      )[0] as HTMLElement,
    );

    await user.click(
      await screen.findByRole("button", { name: "원고 내려받기" }),
    );
    const drawer = await screen.findByRole("dialog");
    expect(await within(drawer).findByText("PDF 다운로드")).toBeInTheDocument();
    // 제출 카드는 원본 한 버전의 PDF·Word 두 줄만.
    expect(within(drawer).getAllByText(/ 다운로드$/)).toHaveLength(2);
    expect(screen.queryByRole("menu")).toBeNull();

    await user.click(within(drawer).getByText("PDF 다운로드"));
    await waitFor(() =>
      expect(serverApiV3.download).toHaveBeenCalledWith(
        "/campaign/20/posting/10/download",
        { params: { version: "ORIGINAL", format: "PDF" } },
      ),
    );
  });

  it.each([
    ["크리에이터 제출", null, "ORIGINAL"],
    ["광고주 직권 수정 완료", "REVISION_REQUEST", "CLIENT_EDIT"],
  ])(
    "%s 원고 카드 내려받기는 그 버전(%s→%s)의 PDF·Word만 보이고 고른 파일을 받는다",
    async (_, messageType, version) => {
      if (messageType)
        chatResponse = {
          ...CHAT,
          messages: [
            {
              ...message(1, "원고 수정이 완료되었습니다.", true),
              messageType,
              refType: "MANUSCRIPT_MAP",
              refId: 10,
              manuscriptCheckStatus: "PROCEEDING",
              manuscriptTitle: "1회차 리뷰",
            },
          ],
        };
      // PC 폭(모든 미디어 쿼리 참): 메뉴로 열림. MO는 드로어.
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
      vi.mocked(serverApiV3.download).mockResolvedValue({
        blob: new Blob(["<html></html>"]),
        fileName: null,
      });
      URL.createObjectURL = vi.fn(() => "blob:x");
      URL.revokeObjectURL = vi.fn();
      const user = userEvent.setup();
      renderStep("/?tab=list");
      await user.click(
        (
          await screen.findAllByRole("button", { name: "하루뷰티 상세 보기" })
        )[0] as HTMLElement,
      );

      await user.click(
        await screen.findByRole("button", { name: "원고 내려받기" }),
      );
      const items = await screen.findAllByRole("menuitem");
      expect(items.map((item) => item.textContent)).toEqual([
        "PDF 다운로드",
        "Word 다운로드",
      ]);

      await user.click(screen.getByText("Word 다운로드"));
      await waitFor(() =>
        expect(serverApiV3.download).toHaveBeenCalledWith(
          "/campaign/20/posting/10/download",
          { params: { version, format: "WORD" } },
        ),
      );
    },
  );
});
