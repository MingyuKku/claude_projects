import { screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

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
  },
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

const RESULT = {
  counts: {
    participantCount: 30,
    postingCount: 40,
    viewCount: 115000,
    likeCount: 0,
    commentCount: null,
    engagementCount: 590,
    interactionCount: 20,
    shareCount: null,
    lastUpdatedAt: "2026-12-01 10:00:00",
  },
};

function performer(userIdx: number, rated: boolean) {
  return {
    userIdx,
    influencerId: `haru_${userIdx}`,
    bigbirdNickname: `하루${userIdx}`,
    profileImgUrl: null,
    platform: "인스타그램",
    viewCount: 1200,
    likeCount: 0,
    commentCount: null,
    interactionCount: 3,
    engagementCount: 10,
    shareCount: null,
    lastUpdatedAt: null,
    rated,
    rating: rated ? 4 : null,
    feedback: rated ? "응대가 빨랐어요" : null,
    rounds: [{ postingUrl: `https://example.com/c/${userIdx}` }],
  };
}

const CREATORS = {
  list: [performer(1, false), performer(2, true)],
  hasMore: false,
};

let baseGet: (path: string, config?: unknown) => Promise<unknown>;
let resultResponse: () => Promise<unknown> = () => Promise.resolve(RESULT);

function posting(userIdx: number, url: string | null) {
  return {
    userIdx,
    influencerId: `beauty_${userIdx}`,
    bigbirdNickname: null,
    profileImgUrl: null,
    platform: "인스타그램",
    postingUrl: url,
    video: false,
    thumbnailUrl: null,
    content: "요즘 잘 쓰는 세럼",
    postedAt: "2026-11-30T10:00:00",
    likeCount: 4521,
    commentCount: null,
    lastUpdatedAt: null,
  };
}

const POSTINGS = {
  list: [posting(1, "https://example.com/p/1"), posting(2, "javascript:x")],
  hasMore: false,
};
let postingsResponse: () => Promise<unknown> = () => Promise.resolve(POSTINGS);

beforeEach(() => {
  resetSession(session);
  resultResponse = () => Promise.resolve(RESULT);
  postingsResponse = () => Promise.resolve(POSTINGS);
  const fake = createCampaignServerFake();
  baseGet = (path, config) => fake.get(path, config);
  fake.seed(createFilledDetailResponse(20, { ...PAID, status: "IN_PROGRESS" }));
  mockV3Get((path, config) => {
    if (path === "/campaign/20/result") return resultResponse();
    if (path === "/campaign/20/result/creator-performance")
      return Promise.resolve(CREATORS);
    if (path === "/campaign/20/result/creator-performance/1/recent-postings")
      return Promise.resolve({
        list: [
          {
            tmiIdx: 7,
            articleUrl: "https://example.com/a/1",
            video: false,
            thumbnailUrl: null,
            content: "최근 글 본문",
            articleDate: "2026-11-29",
            viewCount: 10,
            likeCount: 2,
            commentCount: 1,
            shareCount: 0,
          },
        ],
        hasMore: false,
      });
    if (
      path ===
      "/campaign/20/result/creator-performance/1/recent-postings/detail"
    )
      return Promise.resolve({
        video: false,
        mediaUrls: [],
        content: "최근 글 전체 본문",
        articleDate: "2026-11-29",
        viewCount: 10,
        likeCount: 2,
        commentCount: 1,
        shareCount: 0,
      });
    if (
      path ===
      "/campaign/20/result/creator-performance/1/recent-postings/comment"
    )
      return Promise.resolve({
        list: [
          { nickname: "팬1", content: "좋아요!", commentDate: "2026-11-29" },
        ],
        hasMore: false,
      });
    if (path === "/campaign/20/result/representative-postings")
      return postingsResponse();
    return fake.get(path, config);
  });
});

function card(title: string) {
  return screen.getByText(title).closest("[data-slot=card]") as HTMLElement;
}

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("캠페인 결과", () => {
  it("진행 중 캠페인도 요약 8개 지표와 기본 정보를 보인다", async () => {
    await renderRoute("/campaign/20/progress/result");

    expect(await screen.findByText("115,000")).toBeInTheDocument();
    expect(within(card("좋아요 수")).getByText("0")).toBeInTheDocument();
    expect(within(card("댓글 수")).getByText("-")).toBeInTheDocument();
    expect(screen.getByText("기본 정보")).toBeInTheDocument();
  });

  it("완료 승인된 포스팅이 없어 409면 지표를 '-'로 둔다", async () => {
    resultResponse = () => Promise.reject(new ApiError(409, null));
    await renderRoute("/campaign/20/progress/result");

    await screen.findByText("기본 정보");
    expect(within(card("조회 수")).getByText("-")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "다시 시도" })).toBeNull();
  });

  it("탭은 주소가 소유한다", async () => {
    const user = userEvent.setup();
    const router = await renderRoute("/campaign/20/progress/result");

    await screen.findByText("115,000");
    await user.click(screen.getByRole("tab", { name: "크리에이터별 성과" }));
    expect(router.state.location.search).toBe("?tab=creators");
  });

  it("대표 포스팅은 대상 플랫폼 안내와 카드를 보이고, http(s) 주소만 연다", async () => {
    const open = vi.spyOn(window, "open").mockReturnValue(null);
    const user = userEvent.setup();
    await renderRoute("/campaign/20/progress/result?tab=postings");

    expect(await screen.findByText("beauty_1")).toBeInTheDocument();
    expect(
      screen.getByText("해당 캠페인의 대상 플랫폼은 인스타그램 입니다."),
    ).toBeInTheDocument();
    expect(screen.getAllByText("4,521")).toHaveLength(2);
    expect(screen.getAllByText("2026. 11. 30")).toHaveLength(2);
    expect(
      screen.queryByRole("button", { name: "beauty_2 게시물 열기" }),
    ).toBeNull();

    await user.click(
      screen.getByRole("button", { name: "beauty_1 게시물 열기" }),
    );
    expect(open).toHaveBeenCalledWith(
      "https://example.com/p/1",
      "_blank",
      "noopener,noreferrer",
    );
    open.mockRestore();
  });

  it("완료 승인 0건(409)이면 대표 포스팅은 빈 목록 안내", async () => {
    postingsResponse = () => Promise.reject(new ApiError(409, null));
    await renderRoute("/campaign/20/progress/result?tab=postings");

    expect(
      await screen.findByText("등록된 포스팅이 없습니다."),
    ).toBeInTheDocument();
  });

  it("대표 포스팅은 hasMore가 이어지면 3쪽까지 이어 읽는다", async () => {
    // 표식이 그려지면 곧바로 보인 것으로 알림.
    vi.stubGlobal(
      "IntersectionObserver",
      class {
        constructor(private callback: IntersectionObserverCallback) {}
        observe() {
          this.callback(
            [{ isIntersecting: true } as IntersectionObserverEntry],
            this as unknown as IntersectionObserver,
          );
        }
        disconnect() {}
      },
    );
    const pages: number[] = [];
    vi.mocked(serverApiV3.get).mockClear();
    postingsResponse = () => Promise.reject(new Error("unused"));
    mockV3Get((path, config) => {
      if (path === "/campaign/20/result/representative-postings") {
        const page = (config as { params: { page: number } }).params.page;
        pages.push(page);
        return Promise.resolve({
          list: [posting(page, `https://example.com/p/${page}`)],
          hasMore: page < 3,
        });
      }
      return baseGet(path, config);
    });
    await renderRoute("/campaign/20/progress/result?tab=postings");

    expect(await screen.findByText("beauty_3")).toBeInTheDocument();
    expect(pages).toEqual([1, 2, 3]);
  });

  it("크리에이터별 성과는 지표와 평가하기·등록 별점을 보이고, 평가를 보낸다", async () => {
    vi.mocked(serverApiV3.post).mockResolvedValue({});
    const user = userEvent.setup();
    await renderRoute("/campaign/20/progress/result?tab=creators");

    const list = (
      await screen.findAllByLabelText("크리에이터별 성과 목록")
    )[0] as HTMLElement;
    expect(within(list).getAllByText("1,200")).toHaveLength(2);
    expect(
      within(list).getByRole("button", { name: "등록한 별점 4점 보기" }),
    ).toBeInTheDocument();

    await user.click(within(list).getByRole("button", { name: "평가하기" }));
    const submit = await screen.findByRole("button", { name: "평가 등록하기" });
    expect(submit).toBeDisabled();
    await user.click(screen.getByRole("radio", { name: "5점" }));
    await user.type(
      screen.getByPlaceholderText("다른 캠페인을 위해 피드백을 작성해 주세요."),
      "좋았어요",
    );
    await user.click(submit);

    await waitFor(() =>
      expect(serverApiV3.post).toHaveBeenCalledWith(
        "/campaign/20/result/creator-performance/1/rating",
        { rating: 5, feedback: "좋았어요" },
      ),
    );
  });

  it("등록한 평가는 조회만 한다", async () => {
    const user = userEvent.setup();
    await renderRoute("/campaign/20/progress/result?tab=creators");

    const list = (
      await screen.findAllByLabelText("크리에이터별 성과 목록")
    )[0] as HTMLElement;
    await user.click(
      within(list).getByRole("button", { name: "등록한 별점 4점 보기" }),
    );
    expect(await screen.findByDisplayValue("응대가 빨랐어요")).toHaveAttribute(
      "readonly",
    );
    expect(screen.getByRole("radio", { name: "4점" })).toBeDisabled();
    expect(screen.queryByRole("button", { name: "평가 등록하기" })).toBeNull();
  });

  it("상세 보기는 성과 요약과 최근 포스팅(이 캠페인 크리에이터 피드)을 보인다", async () => {
    vi.stubGlobal(
      "IntersectionObserver",
      class {
        observe() {}
        unobserve() {}
        disconnect() {}
      },
    );
    const user = userEvent.setup();
    await renderRoute("/campaign/20/progress/result?tab=creators");

    const list = (
      await screen.findAllByLabelText("크리에이터별 성과 목록")
    )[0] as HTMLElement;
    await user.click(
      within(list).getAllByRole("button", { name: "상세 보기" })[0]!,
    );
    expect(
      await screen.findByText("크리에이터 성과 상세보기"),
    ).toBeInTheDocument();
    expect(screen.getAllByText("1,200").length).toBeGreaterThan(0);

    await user.click(screen.getByRole("tab", { name: "최근 포스팅" }));
    expect(await screen.findByText("최근 글 본문")).toBeInTheDocument();
    expect(vi.mocked(serverApiV3.get)).toHaveBeenCalledWith(
      "/campaign/20/result/creator-performance/1/recent-postings",
      { params: { offset: 0, limit: 15 } },
    );

    await user.click(screen.getByRole("button", { name: /최근 글 본문/ }));
    expect(await screen.findByText("좋아요!")).toBeInTheDocument();
    expect(vi.mocked(serverApiV3.get)).toHaveBeenCalledWith(
      "/campaign/20/result/creator-performance/1/recent-postings/detail",
      { params: { articleUrl: "https://example.com/a/1", tmiIdx: 7 } },
    );
  });
});
