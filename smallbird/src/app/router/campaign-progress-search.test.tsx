import { screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { toast } from "sonner";

import { ApiError, serverApiV3 } from "@/shared/api";
import { MEDIA_QUERY } from "@/shared/config";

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
    delete: vi.fn(),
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
let folderList: unknown[] = FOLDERS;
let bookmarkList: unknown[] = [
  { ...HARU, nickname: "즐겨찾기하루", bookmarked: true },
];

beforeEach(() => {
  folderList = FOLDERS;
  bookmarkList = [{ ...HARU, nickname: "즐겨찾기하루", bookmarked: true }];
  resetSession(session);
  mockMedia(false);
  vi.stubGlobal(
    "IntersectionObserver",
    class {
      observe() {}
      unobserve() {}
      disconnect() {}
    },
  );
  const fake = createCampaignServerFake();
  fake.seed(createFilledDetailResponse(20, { ...PAID, status: "IN_PROGRESS" }));
  fake.seed(createFilledDetailResponse(21, { ...PAID, status: "ENDED" }));
  mockV3Get((path, config) => {
    if (path === SEARCH_PATH || path === "/campaign/21/influencer-search")
      return Promise.resolve({ list: [HARU], hasMore: false });
    if (path === "/matching/bookmark")
      return Promise.resolve({
        list: bookmarkList,
        hasMore: false,
        totalCount: 1,
      });
    if (path === "/matching/bookmark/folder")
      return Promise.resolve(folderList);
    if (path === "/matching/category")
      return Promise.resolve({
        result: true,
        list: [
          { categoryIdx: ALL_CATEGORY_IDX, name: "전체", default: true },
          { categoryIdx: 3, name: "뷰티", default: false },
        ],
      });
    return fake.get(path, config);
  });
  vi.mocked(toast).mockClear();
  vi.mocked(toast.error).mockClear();
  vi.mocked(serverApiV3.post).mockImplementation((path: string) =>
    Promise.resolve(
      path.endsWith("/proposal/panel")
        ? PANEL
        : { results: [{ alreadyExisted: true }] },
    ),
  );
});

describe("크리에이터 탐색", () => {
  it("캠페인 탐색 API로 읽고 플랫폼은 보내지 않는다", async () => {
    await renderRoute("/campaign/20/progress/search");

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
    await renderRoute("/campaign/20/progress/search");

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
    await renderRoute("/campaign/20/progress/search");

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

  it("PC 표는 팔로워 수만 정렬한다", async () => {
    mockMedia(true);
    const user = userEvent.setup();
    await renderRoute("/campaign/20/progress/search");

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
    await renderRoute("/campaign/20/progress/search?category=3,999");

    await screen.findAllByText("하루뷰티");
    await waitFor(() =>
      expect(
        (searchCalls().at(-1)?.[1] as { params: { categoryIdxList: string } })
          .params.categoryIdxList,
      ).toBe("3"),
    );
  });

  it("TAB 표는 사이드바 폭에 맞춰 공구 지수 칸을 뺀다", async () => {
    mockMedia((query) => query === MEDIA_QUERY.tabletUp);
    await renderRoute("/campaign/20/progress/search");

    const table = await screen.findByRole("table");
    const headers = within(table)
      .getAllByRole("columnheader")
      .map((header) => header.textContent);
    expect(headers).toContain("브랜드 지수");
    expect(headers).not.toContain("공구 지수");
  });

  it("즐겨찾기 탭은 bookmark API로 읽고, 폴더 칩으로 거르며 다시 누르면 전체로 돌아간다", async () => {
    const user = userEvent.setup();
    await renderRoute("/campaign/20/progress/search");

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
    await renderRoute("/campaign/20/progress/search");

    await screen.findAllByText("하루뷰티");
    await user.click(screen.getByRole("tab", { name: "즐겨찾기" }));
    await user.click(await screen.findByRole("button", { name: "폴더 관리" }));
    expect(await screen.findByText("그룹 설정")).toBeInTheDocument();
  });

  it("즐겨찾기 탭 표에는 정렬 버튼이 없다(bookmark API는 정렬을 받지 않음)", async () => {
    mockMedia(true);
    const user = userEvent.setup();
    await renderRoute("/campaign/20/progress/search");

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
    await renderRoute("/campaign/20/progress/search");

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
    const router = await renderRoute("/campaign/20/progress/search");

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
    expect(router.state.location.pathname).toBe("/campaign/20/progress/search");
  });

  it("종료 캠페인은 캠페인 제안을 끈다", async () => {
    await renderRoute("/campaign/21/progress/search");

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
    await renderRoute("/campaign/20/progress/search");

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
