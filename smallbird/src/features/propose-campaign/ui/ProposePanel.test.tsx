import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router";
import { SWRConfig } from "swr";

import { serverApiV3 } from "@/shared/api";

import { ProposePanel } from "./ProposePanel";

import type { CreatorViewModel } from "@/entities/creator";

vi.mock("@/shared/api", async (importOriginal) => ({
  ...(await importOriginal<Record<string, unknown>>()),
  serverApiV3: {
    get: vi.fn(),
    post: vi.fn(),
    put: vi.fn(),
    delete: vi.fn(),
  },
}));

const BEAUTY_CAMPAIGN = {
  campaignIdx: 10,
  campaignName: "뷰티 캠페인",
  campaignServiceName: "PICK형",
  groupBuyType: false,
};
const FOOD_CAMPAIGN = {
  campaignIdx: 20,
  campaignName: "푸드 캠페인",
  campaignServiceName: "PICK형",
  groupBuyType: false,
};

function createCreator(platformId: string, nickname: string): CreatorViewModel {
  return {
    key: `1:${platformId}`,
    platformIdx: 1,
    platformId,
    categoryIdx: 3,
    categoryIdxs: [3],
    nickname,
    profileImageUrl: null,
    followerCount: null,
    brandIndex: null,
    groupBuyIndex: null,
    avgCommentWriterCount: null,
    avgViewCount: null,
    avgCommentCount: null,
    avgLikeCount: null,
    avgDailyVisitCount: null,
    expectedCost: null,
    isBookmarked: false,
    platformUrl: null,
  };
}

const BEAUTY_CREATOR = createCreator("haru_beauty", "하루뷰티");
const FOOD_CREATOR = createCreator("food_lab", "푸드랩");

// 뷰티 크리에이터가 포함될 때만 뷰티 캠페인이 제안 가능 목록에 있음.
let panelRequests: string[][] = [];

beforeEach(() => {
  // 캠페인 카드 캐러셀(embla)이 jsdom에 없는 IntersectionObserver·matchMedia를 부름.
  vi.stubGlobal(
    "IntersectionObserver",
    class {
      observe() {}
      unobserve() {}
      disconnect() {}
    },
  );
  window.matchMedia = vi.fn().mockImplementation((query: string) => ({
    matches: false,
    media: query,
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
  }));
  panelRequests = [];
  vi.mocked(serverApiV3.post)
    .mockReset()
    .mockImplementation(((
      _path: string,
      body: { targets: { platformId: string }[] },
    ) => {
      const platformIds = body.targets.map((target) => target.platformId);
      panelRequests.push(platformIds);
      return Promise.resolve({
        influencers: platformIds.map((platformId) => ({
          platformIdx: 1,
          platformId,
          nickname: platformId,
          platformUrl: null,
          greetingMessage: "안녕하세요.",
        })),
        campaigns: platformIds.includes("haru_beauty")
          ? [BEAUTY_CAMPAIGN, FOOD_CAMPAIGN]
          : [FOOD_CAMPAIGN],
      });
    }) as never);
});

function renderPanel() {
  render(
    <SWRConfig
      value={{
        provider: () => new Map(),
        dedupingInterval: 0,
        shouldRetryOnError: false,
      }}
    >
      <MemoryRouter>
        <ProposePanel
          targets={[BEAUTY_CREATOR, FOOD_CREATOR]}
          isTabletUp
          onClose={vi.fn()}
          onProposed={vi.fn()}
          onClickBookmark={vi.fn()}
        />
      </MemoryRouter>
    </SWRConfig>,
  );
}

describe("ProposePanel 일괄 제안", () => {
  it("체크를 해제할 때마다 남은 크리에이터로 패널을 다시 읽어 캠페인 목록을 바꿈", async () => {
    const user = userEvent.setup();
    renderPanel();

    expect(
      await screen.findByRole("radio", { name: /뷰티 캠페인/ }),
    ).toBeInTheDocument();
    expect(panelRequests).toEqual([["haru_beauty", "food_lab"]]);

    await user.click(screen.getByRole("checkbox", { name: "하루뷰티 선택" }));

    await waitFor(() =>
      expect(panelRequests).toEqual([
        ["haru_beauty", "food_lab"],
        ["food_lab"],
      ]),
    );
    await waitFor(() =>
      expect(
        screen.queryByRole("radio", { name: /뷰티 캠페인/ }),
      ).not.toBeInTheDocument(),
    );
    expect(screen.getByRole("radio", { name: /푸드 캠페인/ })).toBeVisible();
  });

  it("고른 캠페인이 새 목록에서 사라지면 제안을 막음", async () => {
    const user = userEvent.setup();
    renderPanel();

    await user.click(await screen.findByRole("radio", { name: /뷰티 캠페인/ }));
    await user.type(
      screen.getByRole("textbox", { name: "제안 금액" }),
      "10000",
    );
    const sendButton = screen.getByRole("button", { name: "캠페인 제안" });
    expect(sendButton).toBeEnabled();

    await user.click(screen.getByRole("checkbox", { name: "하루뷰티 선택" }));

    // 읽는 중이어서 막힌 것과 구분하려고 새 목록이 그려진 뒤에 확인함.
    await waitFor(() =>
      expect(
        screen.queryByRole("radio", { name: /뷰티 캠페인/ }),
      ).not.toBeInTheDocument(),
    );
    expect(sendButton).toBeDisabled();
  });

  it("새 목록을 읽는 동안에는 직전 목록 기준으로 제안하지 못하게 막음", async () => {
    const user = userEvent.setup();
    renderPanel();

    await user.click(await screen.findByRole("radio", { name: /푸드 캠페인/ }));
    await user.type(
      screen.getByRole("textbox", { name: "제안 금액" }),
      "10000",
    );
    const sendButton = screen.getByRole("button", { name: "캠페인 제안" });
    expect(sendButton).toBeEnabled();

    // 다음 요청은 응답이 오지 않음.
    vi.mocked(serverApiV3.post).mockImplementationOnce(
      () => new Promise(() => {}) as never,
    );
    await user.click(screen.getByRole("checkbox", { name: "하루뷰티 선택" }));

    await waitFor(() => expect(sendButton).toBeDisabled());
  });

  it("새 목록을 읽지 못하면 오류를 보이고 제안하지 못하게 막음", async () => {
    const user = userEvent.setup();
    renderPanel();

    await user.click(await screen.findByRole("radio", { name: /푸드 캠페인/ }));
    await user.type(
      screen.getByRole("textbox", { name: "제안 금액" }),
      "10000",
    );
    const sendButton = screen.getByRole("button", { name: "캠페인 제안" });

    vi.mocked(serverApiV3.post).mockImplementationOnce(() =>
      Promise.reject(new Error("failed")),
    );
    await user.click(screen.getByRole("checkbox", { name: "하루뷰티 선택" }));

    expect(
      await screen.findByRole("button", { name: "다시 시도" }),
    ).toBeVisible();
    expect(sendButton).toBeDisabled();
  });

  it("모두 해제하면 요청을 보내지 않고 직전 캠페인 목록을 그대로 둠", async () => {
    const user = userEvent.setup();
    renderPanel();
    await screen.findByRole("radio", { name: /뷰티 캠페인/ });

    await user.click(screen.getByRole("checkbox", { name: "하루뷰티 선택" }));
    await waitFor(() => expect(panelRequests).toHaveLength(2));
    await user.click(screen.getByRole("checkbox", { name: "푸드랩 선택" }));

    expect(panelRequests).toHaveLength(2);
    expect(screen.getByRole("radio", { name: /푸드 캠페인/ })).toBeVisible();
  });
});
