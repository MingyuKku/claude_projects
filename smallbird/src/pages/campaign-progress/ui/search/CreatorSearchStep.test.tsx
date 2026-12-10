import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router";
import { toast } from "sonner";
import useSWR, { SWRConfig } from "swr";

import { campaignDetailKey } from "@/entities/campaign";
import { ApiError, serverApiV3 } from "@/shared/api";
import { MEDIA_QUERY } from "@/shared/config";

import { CreatorSearchStep } from "./CreatorSearchStep";

import type { SessionViewModel } from "@/entities/session";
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

// Sub ID는 구독·가입일을 읽지 않고 제한 없이 열려 있어, 이용 등급 판단은 따로 시험함.
const SESSION: SessionViewModel = {
  isAllowed: true,
  userIdx: 1,
  accountIdx: 1,
  threadUserIdx: 1,
  authority: "SUB",
  service: "bigbird",
  displayName: "테스터",
  identifier: "tester",
  email: "tester@example.com",
  profileImageUrl: null,
  permissions: {
    campaign: true,
    creatorMatching: true,
    creatorMarket: true,
    commerce: true,
    bigbirdMoney: true,
    purchaserQuestion: true,
    creatorQuestion: true,
  },
};

const ALL_CATEGORY_IDX = 178;
const SEARCH_PATH = "/campaign/20/influencer-search";

const HARU = {
  userIdx: 1,
  platformId: "haru_beauty",
  platformIdx: 1,
  nickname: "하루뷰티",
  profileImageUrl: null,
  platformUrl: null,
  categoryIdx: 3,
  categoryIdxList: [3],
  followerCount: 1234,
  brandIndex: 41.2,
  groupBuyIndex: null,
  avgCommentWriterCount: 120,
  expectedCost: null,
  desiredCost: null,
  bookmarked: false,
};

function searchCalls() {
  return vi
    .mocked(serverApiV3.get)
    .mock.calls.filter(([path]) => path === SEARCH_PATH);
}

const PANEL = {
  influencers: [
    {
      platformIdx: 1,
      platformId: "haru_beauty",
      nickname: "하루뷰티",
      platformUrl: null,
      greetingMessage: "하루뷰티님, 안녕하세요.",
    },
  ],
  campaign: {
    campaignIdx: 20,
    campaignName: "우리 캠페인",
    campaignServiceName: "PICK형",
    groupBuyType: false,
  },
};

/** 제안 창 아래 보내기 버튼(목록 선택 바에도 같은 이름이 있음). */
function sendButton() {
  return screen
    .getAllByRole("button", { name: "캠페인 제안" })
    .find((button) => button.closest("footer")) as HTMLElement;
}

function bookmarkCalls() {
  return vi
    .mocked(serverApiV3.get)
    .mock.calls.filter(([path]) => path === "/matching/bookmark");
}

function mockMedia(matches: boolean | ((query: string) => boolean)) {
  window.matchMedia = vi.fn().mockImplementation((query: string) => ({
    matches: typeof matches === "function" ? matches(query) : matches,
    media: query,
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
  }));
}

const FOLDERS = [
  { folderIdx: null, name: "전체", count: 1, avatarUrls: [] },
  { folderIdx: 7, name: "뷰티 후보군", count: 1, avatarUrls: [] },
];
// Sub ID가 아닌 회원은 구독 목록과 가입일로 이용 등급을 가림.
let subscriptionList: unknown[] = [];
let joinedAt = "2020-01-01 00:00";
// 가입일 응답을 늦춰 등급이 정해지기 전 상태를 만듦.
let masterGate: Promise<void> | null = null;
let searchList: unknown[] = [HARU];
let folderList: unknown[] = FOLDERS;
let bookmarkList: unknown[] = [
  { ...HARU, nickname: "즐겨찾기하루", bookmarked: true },
];

afterEach(() => vi.useRealTimers());

beforeEach(() => {
  subscriptionList = [];
  joinedAt = "2020-01-01 00:00";
  masterGate = null;
  searchList = [HARU];
  folderList = FOLDERS;
  bookmarkList = [{ ...HARU, nickname: "즐겨찾기하루", bookmarked: true }];
  mockMedia(false);
  vi.stubGlobal(
    "IntersectionObserver",
    class {
      observe() {}
      unobserve() {}
      disconnect() {}
    },
  );
  vi.mocked(serverApiV3.get)
    .mockReset()
    .mockImplementation(((path: string) => {
      if (path === SEARCH_PATH)
        return Promise.resolve({ list: searchList, hasMore: false });
      if (path === "/matching/bookmark")
        return Promise.resolve({
          list: bookmarkList,
          hasMore: false,
          totalCount: 1,
        });
      if (path === "/matching/bookmark/folder")
        return Promise.resolve(folderList);
      if (path === "/mypage/subscription/subscriptions")
        return Promise.resolve(subscriptionList);
      if (path === "/mypage/account/master") {
        const response = () => ({
          result: true,
          user: {
            identifier: "tester",
            email: "tester@example.com",
            certification: { certIdx: 1, name: "홍길동", phoneNumber: "010" },
            created: joinedAt,
          },
        });
        return masterGate
          ? masterGate.then(response)
          : Promise.resolve(response());
      }
      if (path === "/matching/category")
        return Promise.resolve({
          result: true,
          list: [
            { categoryIdx: ALL_CATEGORY_IDX, name: "전체", default: true },
            { categoryIdx: 3, name: "뷰티", default: false },
          ],
        });
      return Promise.reject(new Error(`unmocked ${path}`));
    }) as never);
  vi.mocked(toast).mockClear();
  vi.mocked(toast.error).mockClear();
  vi.mocked(serverApiV3.put).mockReset();
  vi.mocked(serverApiV3.delete).mockReset();
  vi.mocked(serverApiV3.post)
    .mockReset()
    .mockImplementation(((path: string) =>
      Promise.resolve(
        path.endsWith("/proposal/panel")
          ? PANEL
          : { results: [{ alreadyExisted: true }] },
      )) as never);
});

// 페이지가 넣는 MO 서브 헤더는 자리만 그림.
function renderStep({
  entry = "/",
  session = SESSION,
  isReadOnly = false,
  isFinalEnded = false,
  groupBuyMetrics,
  proposalCampaignSummary,
  bookmarkPlatformIdx,
  probe,
}: {
  entry?: string;
  session?: SessionViewModel;
  bookmarkPlatformIdx?: number;
  probe?: ReactNode;
  isReadOnly?: boolean;
  isFinalEnded?: boolean;
  groupBuyMetrics?: "social" | "video" | "blog";
  proposalCampaignSummary?: {
    brandName: string | null;
    campaignCode: string;
    thumbnailUrl: string | null;
  };
} = {}) {
  render(
    <SWRConfig value={{ provider: () => new Map(), shouldRetryOnError: false }}>
      <MemoryRouter initialEntries={[entry]}>
        <CreatorSearchStep
          campaignIdx={20}
          session={session}
          isReadOnly={isReadOnly}
          isFinalEnded={isFinalEnded}
          mobileHeader={<p>단계 헤더</p>}
          groupBuyMetrics={groupBuyMetrics}
          proposalCampaignSummary={proposalCampaignSummary}
          bookmarkPlatformIdx={bookmarkPlatformIdx}
        />
      </MemoryRouter>
      {probe}
    </SWRConfig>,
  );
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

describe("크리에이터 탐색 단계", () => {
  it("캠페인 탐색 API로 읽고 플랫폼은 보내지 않는다", async () => {
    await renderStep();

    expect((await screen.findAllByText("하루뷰티")).length).toBeGreaterThan(0);
    const params = (
      searchCalls().at(-1)?.[1] as { params: Record<string, unknown> }
    ).params;
    expect(params).toMatchObject({
      categoryIdxList: String(ALL_CATEGORY_IDX),
      sort: "FOLLOWER_DESC",
      offset: 0,
    });
    // 값이 undefined인 쿼리는 HTTP 클라이언트가 보내지 않음.
    expect(params.platformIdx).toBeUndefined();
    expect(screen.queryByRole("combobox", { name: "플랫폼" })).toBeNull();
  });

  it("캠페인 제안은 이 캠페인으로 고정해 보내고, 모두 건너뛰면 그렇게 알린다", async () => {
    const user = userEvent.setup();
    await renderStep();

    await screen.findAllByText("하루뷰티");
    await user.click(
      screen.getAllByRole("button", { name: /캠페인 제안/ })[0] as HTMLElement,
    );
    // 캠페인을 고를 필요 없이 금액만 넣으면 보낼 수 있음.
    expect(await screen.findByText("우리 캠페인")).toBeInTheDocument();
    await user.type(await screen.findByLabelText("제안 금액"), "50000");
    await user.click(sendButton());

    await waitFor(() =>
      expect(serverApiV3.post).toHaveBeenCalledWith(
        "/campaign/20/influencer-search/proposal",
        {
          amount: 50000,
          targets: [
            { platformIdx: 1, platformId: "haru_beauty", categoryIdx: 3 },
          ],
        },
      ),
    );
    // 고른 1명이 모두 이미 제안한 대상이면 보낸 것이 없다고 알림.
    expect(toast).toHaveBeenCalledWith(
      "모두 이미 제안한 크리에이터라 새로 보낸 제안은 없습니다.",
    );
  });

  it("제안 기간이 끝나 409면 안내한다", async () => {
    vi.mocked(serverApiV3.post).mockImplementation((path: string) =>
      path.endsWith("/proposal/panel")
        ? Promise.resolve(PANEL)
        : Promise.reject(new ApiError(409, null)),
    );
    const user = userEvent.setup();
    await renderStep();

    await screen.findAllByText("하루뷰티");
    await user.click(
      screen.getAllByRole("button", { name: /캠페인 제안/ })[0] as HTMLElement,
    );
    await user.type(await screen.findByLabelText("제안 금액"), "50000");
    await user.click(sendButton());

    await waitFor(() =>
      expect(toast.error).toHaveBeenCalledWith(
        "캠페인 제안 기간이 끝나 보낼 수 없습니다.",
      ),
    );
  });

  it("제안을 보내면 LNB가 쓰는 캠페인 상세를 다시 읽는다", async () => {
    const user = userEvent.setup();
    const { reads, probe } = createDetailProbe();
    await renderStep({ probe });

    await screen.findAllByText("하루뷰티");
    await waitFor(() => expect(reads).toHaveLength(1));
    await user.click(
      screen.getAllByRole("button", { name: /캠페인 제안/ })[0] as HTMLElement,
    );
    await user.type(await screen.findByLabelText("제안 금액"), "50000");
    await user.click(sendButton());

    await waitFor(() => expect(reads).toHaveLength(2));
  });

  it("제안이 실패하면 캠페인 상세를 다시 읽지 않는다", async () => {
    vi.mocked(serverApiV3.post).mockImplementation((path: string) =>
      path.endsWith("/proposal/panel")
        ? Promise.resolve(PANEL)
        : Promise.reject(new ApiError(409, null)),
    );
    const user = userEvent.setup();
    const { reads, probe } = createDetailProbe();
    await renderStep({ probe });

    await screen.findAllByText("하루뷰티");
    await waitFor(() => expect(reads).toHaveLength(1));
    await user.click(
      screen.getAllByRole("button", { name: /캠페인 제안/ })[0] as HTMLElement,
    );
    await user.type(await screen.findByLabelText("제안 금액"), "50000");
    await user.click(sendButton());

    await waitFor(() => expect(toast.error).toHaveBeenCalled());
    expect(reads).toHaveLength(1);
  });

  it("PC 표는 팔로워 수만 정렬한다", async () => {
    mockMedia(true);
    const user = userEvent.setup();
    await renderStep();

    const table = await screen.findByRole("table");
    const sortButtons = within(table).getAllByRole("button", {
      name: /정렬$/,
    });
    expect(
      sortButtons.map((button) => button.getAttribute("aria-label")),
    ).toEqual(["팔로워 수 정렬"]);

    await user.click(sortButtons[0] as HTMLElement);
    await waitFor(() =>
      expect(
        (searchCalls().at(-1)?.[1] as { params: { sort: string } }).params.sort,
      ).toBe("FOLLOWER_ASC"),
    );
  });

  it("주소의 카테고리를 서버에 보내고 모르는 번호는 뺀다", async () => {
    await renderStep({ entry: "/?category=3,999" });

    await screen.findAllByText("하루뷰티");
    await waitFor(() =>
      expect(
        (searchCalls().at(-1)?.[1] as { params: { categoryIdxList: string } })
          .params.categoryIdxList,
      ).toBe("3"),
    );
  });

  it.each([
    [
      "social",
      ["팔로워 수", "평균 댓글 수", "평균 좋아요 수"],
      ["1,234", "42", "3,200.5"],
    ],
    [
      "video",
      ["구독자 수", "평균 조회수", "평균 댓글 수"],
      ["1,234", "5,100", "42"],
    ],
    [
      "blog",
      ["구독자 수", "일 평균 방문자 수", "평균 댓글 수"],
      ["1,234", "870", "42"],
    ],
  ] as const)(
    "공구형 PC 표는 플랫폼(%s)에 맞는 칸과 값을 둔다",
    async (groupBuyMetrics, metrics, values) => {
      searchList = [
        {
          ...HARU,
          avgViewCount: 5100,
          avgCommentCount: 42,
          avgLikeCount: 3200.46,
          avgDailyVisitCount: 870,
        },
      ];
      mockMedia(true);
      await renderStep({ groupBuyMetrics });

      const table = await screen.findByRole("table");
      const headers = within(table)
        .getAllByRole("columnheader")
        .map((header) => header.textContent);
      // 첫 칸 체크박스와 끝 동작 칸은 뺌.
      expect(headers.slice(1, -1)).toEqual([
        "크리에이터",
        "플랫폼",
        "카테고리",
        "공구 지수",
        ...metrics,
        "예상 비용",
        "희망 비용",
      ]);
      await within(table).findByText("하루뷰티");
      const row = within(table).getAllByRole("row")[1] as HTMLElement;
      const cells = within(row)
        .getAllByRole("cell")
        .map((cell) => cell.textContent);
      // 체크박스·크리에이터·플랫폼·카테고리·공구 지수 다음 세 칸.
      expect(cells.slice(5, 8)).toEqual(values);
    },
  );

  it("공구형 제안은 수수료·시작일·개런티를 채워야 보내고 함께 보낸다", async () => {
    vi.useFakeTimers({ toFake: ["Date"], now: new Date(2026, 11, 7, 12) });
    vi.mocked(serverApiV3.post).mockImplementation(((path: string) =>
      Promise.resolve(
        path.endsWith("/proposal/panel")
          ? { ...PANEL, campaign: { ...PANEL.campaign, groupBuyType: true } }
          : { results: [{ alreadyExisted: false }] },
      )) as never);
    mockMedia(true);
    const user = userEvent.setup();
    await renderStep({
      groupBuyMetrics: "social",
      proposalCampaignSummary: {
        brandName: "뷰티라운드",
        campaignCode: "PO-1234",
        thumbnailUrl: null,
      },
    });

    await screen.findAllByText("하루뷰티");
    await user.click(
      screen.getAllByRole("button", { name: /캠페인 제안/ })[0] as HTMLElement,
    );
    await user.type(await screen.findByLabelText("제안 금액"), "50000");
    expect(screen.getByText("캠페인 기본 정보")).toBeVisible();
    expect(screen.getByText("뷰티라운드")).toBeVisible();
    expect(screen.getByText("PO-1234")).toBeVisible();
    expect(screen.queryByText("캠페인 리스트")).not.toBeInTheDocument();
    await user.type(screen.getByLabelText("공구 수수료"), "20");
    await user.type(screen.getByLabelText("최소 보장 개런티"), "10000");
    expect(sendButton()).toBeDisabled();
    await user.click(screen.getByRole("button", { name: "희망 공구 시작일" }));
    await user.click(await screen.findByRole("button", { name: /20일/ }));
    await user.click(sendButton());

    await waitFor(() =>
      expect(serverApiV3.post).toHaveBeenCalledWith(
        "/campaign/20/influencer-search/proposal",
        expect.objectContaining({
          amount: 50000,
          groupBuyFeeRate: 20,
          groupBuyStartDate: "2026-12-20",
          guaranteeAmount: 10000,
        }),
      ),
    );
  });

  it("공구형 TAB 표는 브랜드 지수 대신 공구 지수를 둔다", async () => {
    mockMedia((query) => query === MEDIA_QUERY.tabletUp);
    await renderStep({ groupBuyMetrics: "social" });

    const table = await screen.findByRole("table");
    const headers = within(table)
      .getAllByRole("columnheader")
      .map((header) => header.textContent);
    expect(headers).toContain("공구 지수");
    expect(headers).not.toContain("브랜드 지수");
  });

  it("TAB 표는 사이드바 폭에 맞춰 공구 지수 칸을 뺀다", async () => {
    mockMedia((query) => query === MEDIA_QUERY.tabletUp);
    await renderStep();

    const table = await screen.findByRole("table");
    const headers = within(table)
      .getAllByRole("columnheader")
      .map((header) => header.textContent);
    expect(headers).toContain("브랜드 지수");
    expect(headers).not.toContain("공구 지수");
  });

  it("즐겨찾기 탭은 bookmark API로 읽고, 폴더 칩으로 거르며 다시 누르면 전체로 돌아간다", async () => {
    const user = userEvent.setup();
    await renderStep();

    await screen.findAllByText("하루뷰티");
    await user.click(screen.getByRole("tab", { name: "즐겨찾기" }));
    expect((await screen.findAllByText("즐겨찾기하루")).length).toBeGreaterThan(
      0,
    );
    expect(bookmarkCalls().at(-1)?.[1]).toMatchObject({
      params: { offset: 0 },
    });
    expect(
      (bookmarkCalls().at(-1)?.[1] as { params: Record<string, unknown> })
        .params.folderIdx,
    ).toBeUndefined();

    const folder = await screen.findByRole("radio", { name: "뷰티 후보군" });
    await user.click(folder);
    await waitFor(() =>
      expect(bookmarkCalls().at(-1)?.[1]).toMatchObject({
        params: { folderIdx: 7 },
      }),
    );
    expect(folder).toHaveAttribute("aria-checked", "true");

    await user.click(folder);
    expect(screen.getByRole("radio", { name: "전체" })).toHaveAttribute(
      "aria-checked",
      "true",
    );
  });

  it("즐겨찾기 탭의 폴더 관리 버튼은 폴더 관리 화면을 연다", async () => {
    const user = userEvent.setup();
    await renderStep();

    await screen.findAllByText("하루뷰티");
    await user.click(screen.getByRole("tab", { name: "즐겨찾기" }));
    await user.click(await screen.findByRole("button", { name: "폴더 관리" }));
    expect(await screen.findByText("그룹 설정")).toBeInTheDocument();
  });

  it("즐겨찾기 탭은 캠페인 플랫폼으로 거른다", async () => {
    const user = userEvent.setup();
    await renderStep({ bookmarkPlatformIdx: 1 });

    await screen.findAllByText("하루뷰티");
    await user.click(screen.getByRole("tab", { name: "즐겨찾기" }));
    await waitFor(() =>
      expect(bookmarkCalls().at(-1)?.[1]).toMatchObject({
        params: { platformIdx: 1 },
      }),
    );
  });

  it("즐겨찾기 탭 표에는 정렬 버튼이 없다(bookmark API는 정렬을 받지 않음)", async () => {
    mockMedia(true);
    const user = userEvent.setup();
    await renderStep();

    await screen.findAllByText("하루뷰티");
    expect(
      screen.getByRole("button", { name: /팔로워 수/ }),
    ).toBeInTheDocument();
    await user.click(screen.getByRole("tab", { name: "즐겨찾기" }));
    await screen.findAllByText("즐겨찾기하루");
    expect(screen.queryByRole("button", { name: /팔로워 수/ })).toBeNull();
  });

  it("폴더를 고른 채 줄의 즐겨찾기 아이콘을 누르면 그 폴더에서만 해제한다", async () => {
    vi.mocked(serverApiV3.delete).mockResolvedValue({});
    const user = userEvent.setup();
    await renderStep();

    await screen.findAllByText("하루뷰티");
    await user.click(screen.getByRole("tab", { name: "즐겨찾기" }));
    await user.click(await screen.findByRole("radio", { name: "뷰티 후보군" }));
    await screen.findAllByText("즐겨찾기하루");
    await user.click(
      screen.getAllByRole("button", {
        name: "즐겨찾기하루 즐겨찾기",
      })[0] as HTMLElement,
    );
    const dialog = await screen.findByRole("alertdialog");
    await user.click(
      within(dialog).getAllByRole("button").at(-1) as HTMLElement,
    );

    await waitFor(() =>
      expect(serverApiV3.delete).toHaveBeenCalledWith("/matching/bookmark", {
        body: expect.objectContaining({ folderIdx: 7 }),
      }),
    );
  });

  it("고른 폴더가 지워지면 전체로 조회한다", async () => {
    const user = userEvent.setup();
    await renderStep();

    await screen.findAllByText("하루뷰티");
    await user.click(screen.getByRole("tab", { name: "즐겨찾기" }));
    await user.click(await screen.findByRole("radio", { name: "뷰티 후보군" }));
    await waitFor(() =>
      expect(bookmarkCalls().at(-1)?.[1]).toMatchObject({
        params: { folderIdx: 7 },
      }),
    );

    // 폴더 관리에서 그 폴더를 지우고 저장(서버는 그 뒤 폴더 목록에서 뺌).
    vi.mocked(serverApiV3.put).mockImplementation(() => {
      folderList = [FOLDERS[0]];
      return Promise.resolve({});
    });
    await user.click(screen.getByRole("button", { name: "폴더 관리" }));
    await user.click(
      await screen.findByRole("button", { name: "뷰티 후보군 삭제" }),
    );
    await user.click(
      within(await screen.findByRole("alertdialog")).getByRole("button", {
        name: "해제",
      }),
    );
    await user.click(screen.getByRole("button", { name: "저장" }));
    await waitFor(() =>
      expect(screen.getByRole("radio", { name: "전체" })).toHaveAttribute(
        "aria-checked",
        "true",
      ),
    );
    expect(
      (bookmarkCalls().at(-1)?.[1] as { params: Record<string, unknown> })
        .params.folderIdx,
    ).toBeUndefined();
  });

  it("종료 캠페인은 캠페인 제안을 끈다", async () => {
    await renderStep({ isReadOnly: true });

    await screen.findAllByText("하루뷰티");
    for (const button of screen.getAllByRole("button", { name: /캠페인 제안/ }))
      expect(button).toBeDisabled();
  });

  it("같은 크리에이터를 다른 카테고리로 저장한 두 줄은 따로 보이고 따로 선택된다", async () => {
    bookmarkList = [
      { ...HARU, nickname: "주주맘", categoryIdx: 3, bookmarked: true },
      { ...HARU, nickname: "주주맘", categoryIdx: 5, bookmarked: true },
    ];
    const user = userEvent.setup();
    await renderStep();

    await screen.findAllByText("하루뷰티");
    await user.click(screen.getByRole("tab", { name: "즐겨찾기" }));
    const rows = await screen.findAllByRole("checkbox", {
      name: "주주맘 선택",
    });
    expect(rows).toHaveLength(2);

    await user.click(rows[0]!);
    expect(rows[0]).toBeChecked();
    expect(rows[1]).not.toBeChecked();
  });
});

describe("크리에이터 탐색 단계의 이용 등급 제한", () => {
  const MASTER: SessionViewModel = { ...SESSION, authority: "MASTER" };

  it("체험이 끝난 미구독 회원은 상위 10명만 보고 즐겨찾기 탭 대신 안내를 본다", async () => {
    searchList = Array.from({ length: 12 }, (_, index) => ({
      ...HARU,
      userIdx: index + 10,
      platformId: `creator_${index}`,
      nickname: `크리에이터${index}`,
    }));
    const user = userEvent.setup();
    await renderStep({ session: MASTER });

    expect((await screen.findAllByText("크리에이터9")).length).toBeGreaterThan(
      0,
    );
    expect(screen.queryAllByText("크리에이터10")).toHaveLength(0);

    await user.click(screen.getByRole("tab", { name: "즐겨찾기" }));

    expect(
      await screen.findByText("이용 중인 멤버십 없음"),
    ).toBeInTheDocument();
    // 알럿이 열려 있으면 뒤 화면은 접근성 트리에서 숨겨짐.
    expect(
      screen.getByRole("tab", { name: "즐겨찾기", hidden: true }),
    ).toHaveAttribute("aria-selected", "false");
    expect(bookmarkCalls()).toHaveLength(0);
  });

  it("무료체험 중이면 목록을 다 보고 즐겨찾기 탭도 연다", async () => {
    // 지금 시각만 고정하고 타이머는 그대로 둠.
    vi.useFakeTimers({ toFake: ["Date"] });
    vi.setSystemTime(new Date(2026, 11, 10, 12, 0, 0));
    joinedAt = "2026-12-08 10:00";
    const user = userEvent.setup();
    await renderStep({ session: MASTER });

    expect((await screen.findAllByText("하루뷰티")).length).toBeGreaterThan(0);
    await user.click(screen.getByRole("tab", { name: "즐겨찾기" }));

    expect((await screen.findAllByText("즐겨찾기하루")).length).toBeGreaterThan(
      0,
    );
    expect(screen.queryByText("이용 중인 멤버십 없음")).not.toBeInTheDocument();
  });

  it("종료된 캠페인은 미구독 회원도 전체 목록과 즐겨찾기 탭을 쓴다", async () => {
    searchList = Array.from({ length: 12 }, (_, index) => ({
      ...HARU,
      userIdx: index + 10,
      platformId: `creator_${index}`,
      nickname: `크리에이터${index}`,
    }));
    const user = userEvent.setup();
    await renderStep({
      session: MASTER,
      isReadOnly: true,
      isFinalEnded: true,
    });

    expect((await screen.findAllByText("크리에이터11")).length).toBeGreaterThan(
      0,
    );
    await user.click(screen.getByRole("tab", { name: "즐겨찾기" }));

    expect((await screen.findAllByText("즐겨찾기하루")).length).toBeGreaterThan(
      0,
    );
    expect(screen.queryByText("이용 중인 멤버십 없음")).not.toBeInTheDocument();
  });

  it("후속 처리 기간(최종 종료 전)에는 미구독 회원의 제한이 풀리지 않는다", async () => {
    searchList = Array.from({ length: 12 }, (_, index) => ({
      ...HARU,
      userIdx: index + 10,
      platformId: `creator_${index}`,
      nickname: `크리에이터${index}`,
    }));
    await renderStep({ session: MASTER, isReadOnly: true });

    expect((await screen.findAllByText("크리에이터9")).length).toBeGreaterThan(
      0,
    );
    expect(screen.queryAllByText("크리에이터10")).toHaveLength(0);
  });

  it("등급이 정해지기 전에 눌러 둔 즐겨찾기 탭은 미구독으로 정해지면 전체 탭으로 돌아온다", async () => {
    let openGate = () => {};
    masterGate = new Promise<void>((resolve) => {
      openGate = resolve;
    });
    const user = userEvent.setup();
    await renderStep({ session: MASTER });

    await user.click(screen.getByRole("tab", { name: "즐겨찾기" }));
    expect(screen.getByRole("tab", { name: "즐겨찾기" })).toHaveAttribute(
      "aria-selected",
      "true",
    );

    openGate();

    await waitFor(() =>
      expect(screen.getByRole("tab", { name: "전체" })).toHaveAttribute(
        "aria-selected",
        "true",
      ),
    );
  });
});
