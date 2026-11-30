import { screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { toast } from "sonner";

import { serverApiV3 } from "@/shared/api";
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

function mockMedia(matches: boolean | ((query: string) => boolean)) {
  window.matchMedia = vi.fn().mockImplementation((query: string) => ({
    matches: typeof matches === "function" ? matches(query) : matches,
    media: query,
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
  }));
}

beforeEach(() => {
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
  mockV3Get((path, config) => {
    if (path === SEARCH_PATH)
      return Promise.resolve({ list: [HARU], hasMore: false });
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

  it("캠페인 제안은 다음 MR 전까지 준비 중", async () => {
    const user = userEvent.setup();
    await renderRoute("/campaign/20/progress/search");

    await screen.findAllByText("하루뷰티");
    await user.click(
      screen.getAllByRole("button", { name: /캠페인 제안/ })[0] as HTMLElement,
    );
    expect(toast).toHaveBeenCalledWith("준비 중인 기능입니다.");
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
});
