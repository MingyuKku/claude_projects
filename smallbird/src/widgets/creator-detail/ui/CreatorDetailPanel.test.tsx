import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { SWRConfig } from "swr";

import { serverApiV3 } from "@/shared/api";

import { CreatorDetailPanel } from "./CreatorDetailPanel";

import type { CreatorViewModel } from "@/entities/creator";
import type * as SharedApi from "@/shared/api";

vi.mock("@/shared/api", async (importOriginal) => ({
  ...(await importOriginal<typeof SharedApi>()),
  serverApiV3: { get: vi.fn() },
}));

const creator: CreatorViewModel = {
  key: "1:haru",
  platformIdx: 1,
  platformId: "haru",
  categoryIdx: 5,
  categoryIdxs: [],
  nickname: "하루뷰티",
  profileImageUrl: null,
  followerCount: 1,
  brandIndex: null,
  groupBuyIndex: null,
  avgCommentWriterCount: null,
  avgViewCount: null,
  avgCommentCount: null,
  avgLikeCount: null,
  avgDailyVisitCount: null,
  expectedCost: null,
  isBookmarked: false,
  platformUrl: "https://instagram.com/haru",
};

const COUNTS = Object.fromEntries(
  [
    "followerCount",
    "avgViewCount",
    "avgLikeCount",
    "avgCommentCount",
    "avgShareRatio",
    "avgCommentWriterCount",
    "brandIndex",
    "groupBuyIndex",
  ].flatMap((key) => [
    [key, null],
    [`${key}Change`, null],
  ]),
);

function setup(
  layout: "desktop" | "mobile" = "desktop",
  row: CreatorViewModel = creator,
  isGroupBuyCampaign = false,
  proposalPlatformIdx?: number,
) {
  vi.mocked(serverApiV3.get).mockImplementation(((
    path: string,
    options?: { params?: { platformIdx?: number; platformId?: string } },
  ) => {
    switch (path) {
      case "/matching/influencer/detail":
        return Promise.resolve({
          userIdx: 1,
          platformIdx: options?.params?.platformIdx ?? 1,
          platformId: options?.params?.platformId ?? "haru",
          nickname: "하루뷰티",
          profileImageUrl: null,
          categoryIdx: 5,
          influencerServiceIdx: 2,
          bookmarked: false,
          linkedPlatforms: [
            { platformIdx: 1, platformId: "haru" },
            { platformIdx: 3, platformId: "haru_tube" },
          ],
        });
      case "/matching/influencer/merged/profile":
        return Promise.reject(new Error("profile"));
      case "/matching/influencer/merged/account-metrics":
        return Promise.resolve({
          followerCount: 73027,
          crawler: {
            ...COUNTS,
            hasData: true,
            followerCount: 73027,
            followerCountChange: -3,
            expectedCost: null,
            desiredCost: null,
            brandIndex: 41.6,
            categoryBreakdown: [
              {
                categoryIdx: 5,
                categoryName: "뷰티",
                brandIndex: 31.5,
                groupBuyIndex: 20,
              },
            ],
            topCommenters: [{ rank: 1, nickname: "jina", commentCount: 99 }],
            activityIndex: [],
            recentActivityTrend: [
              {
                yearMonth: "2026-11",
                followerCount: 1,
                avgViewCount: 48500,
                avgLikeCount: 3200,
              },
            ],
            genderRatio: { male: 48, female: 52 },
            ageRatio: [
              { ageGroup: "20", ratio: 30 },
              { ageGroup: "30", ratio: 60 },
            ],
          },
        });
      case "/matching/influencer/merged/follower-country":
        return Promise.resolve({
          source: "API",
          keyType: "COUNTRY",
          composition: { US: 6.1, KR: 82.4, JP: null },
          detail: "YOUTUBE_SUBSCRIBERS_LIFETIME",
        });
      case "/matching/influencer/intro":
        return Promise.resolve({
          married: false,
          hasChildren: null,
          gender: null,
          age: "20대",
          ageGroup: "중반",
          area: "강남구",
          parentArea: "서울특별시",
          skinType: "복합성",
          currentJobs: ["모델", "마케터"],
          pastJobs: [],
          pet: null,
          interests: ["여행"],
          hopeProducts: [],
        });
      case "/matching/influencer/merged/feed":
        return Promise.resolve({
          hasMore: false,
          list: [
            {
              tmiIdx: null,
              articleUrl: "https://instagram.com/p/1",
              video: false,
              thumbnailUrl: null,
              content: "세럼 후기",
              articleDate: "2026-09-30T02:16:51",
              viewCount: null,
              likeCount: 5,
              commentCount: 6,
            },
          ],
        });
      case "/matching/influencer/merged/feed/detail":
        return Promise.resolve({
          video: false,
          mediaUrls: [],
          content: "세럼 후기 전체 #뷰티",
          articleDate: "2026-09-30T02:16:51",
          likeCount: 5,
          commentCount: 6,
        });
      case "/matching/influencer/merged/feed/comments":
        return Promise.resolve({
          hasMore: false,
          list: [
            {
              nickname: "jina",
              content: "색다른 조합이에요",
              commentDate: "2026-09-30T02:33:08",
            },
          ],
        });
      case "/matching/filter-options":
        return Promise.resolve({
          result: true,
          influencerServiceTypes: [{ idx: 2, name: "브랜드형" }],
        });
      case "/matching/platform":
        return Promise.resolve({
          result: true,
          list: [
            { platformIdx: 1, name: "인스타그램" },
            { platformIdx: 2, name: "네이버 블로그" },
            { platformIdx: 3, name: "유튜브" },
          ],
        });
      default:
        return Promise.resolve({
          result: true,
          list: [
            { categoryIdx: 178, name: "전체", default: true },
            { categoryIdx: 5, name: "뷰티", default: false },
            { categoryIdx: 7, name: "패션", default: false },
          ],
        });
    }
  }) as never);
  const onClickBookmark = vi.fn();
  const onClickPropose = vi.fn();
  render(
    <SWRConfig value={{ provider: () => new Map() }}>
      <CreatorDetailPanel
        creator={row}
        layout={layout}
        onClose={vi.fn()}
        onClickBookmark={onClickBookmark}
        onClickPropose={onClickPropose}
        proposalPlatformIdx={proposalPlatformIdx}
        isGroupBuyCampaign={isGroupBuyCampaign}
      />
    </SWRConfig>,
  );
  return { user: userEvent.setup(), onClickBookmark, onClickPropose };
}

describe("CreatorDetailPanel", () => {
  it("프로필과 주요 지표를 보여 주고 값이 없으면 -로 둔다", async () => {
    setup();

    expect(await screen.findByText("73,027")).toBeInTheDocument();
    expect(screen.getByText("-3%")).toBeInTheDocument();
    expect(screen.getAllByText("-").length).toBeGreaterThan(0);
    expect(await screen.findByText("브랜드형")).toBeInTheDocument();
    expect(screen.getByText("99개")).toBeInTheDocument();
  });

  it("팔로워 구성은 국기와 화면 언어 이름으로, 성별 비율과 조회수·좋아요 추이를 보인다", async () => {
    setup();

    expect(await screen.findByText("대한민국")).toBeInTheDocument();
    expect(screen.getByText("82.4%")).toBeInTheDocument();
    expect(screen.getByText("미국")).toBeInTheDocument();
    expect(
      screen.getByText("구독자 국가 기준(채널 개설 이후)"),
    ).toBeInTheDocument();
    expect(screen.getByText("48%")).toBeInTheDocument();
    expect(screen.getByText("52%")).toBeInTheDocument();
    expect(
      screen.getByRole("progressbar", { name: "성별 비율" }),
    ).toBeInTheDocument();
    expect(screen.getByRole("img", { name: "30대 60%" }).style.height).toBe(
      "100%",
    );
    expect(screen.getByRole("img", { name: "20대 30%" }).style.height).toBe(
      "50%",
    );
    expect(screen.getByText("조회수")).toBeInTheDocument();
    expect(screen.getByText("좋아요 수")).toBeInTheDocument();
  });

  it("팔로워 구성 조회가 실패하면 다시 시도할 수 있다", async () => {
    setup();
    const getMock = vi.mocked(serverApiV3.get).getMockImplementation();
    vi.mocked(serverApiV3.get).mockImplementation(((path: string, options) =>
      path === "/matching/influencer/merged/follower-country"
        ? Promise.reject(new Error("follower-country"))
        : getMock?.(path, options)) as typeof serverApiV3.get);

    expect(
      await screen.findByRole("button", { name: "다시 시도" }),
    ).toBeInTheDocument();
    vi.mocked(serverApiV3.get).mockImplementation(getMock as never);
    await userEvent.click(screen.getByRole("button", { name: "다시 시도" }));
    expect(await screen.findByText("대한민국")).toBeInTheDocument();
  });

  it("공구형 캠페인에서는 지수 분석에 공구 영향력 지수만 보인다", async () => {
    setup("desktop", creator, true);

    expect(await screen.findByText("공구 영향력 지수")).toBeInTheDocument();
    expect(screen.queryByText("브랜드 영향력 지수")).not.toBeInTheDocument();
  });

  it("카테고리별 지수 상세는 누르면 두 카드가 함께 펼쳐진다", async () => {
    const { user } = setup();
    const [button] = await screen.findAllByRole("button", {
      name: "카테고리별 지수 상세",
    });
    expect(screen.queryByText("31.5")).not.toBeInTheDocument();
    await user.click(button as HTMLElement);

    expect(screen.getByText("31.5")).toBeInTheDocument();
    expect(screen.getByText("20")).toBeInTheDocument();
  });

  it("카테고리는 처음 연 플랫폼이면 목록 행의 카테고리를 모두, 다른 플랫폼 탭이면 상세의 카테고리 하나를 보인다", async () => {
    const { user } = setup("desktop", { ...creator, categoryIdxs: [7, 5] });

    expect(await screen.findByText("패션")).toBeInTheDocument();
    expect(screen.getByText("뷰티")).toBeInTheDocument();

    await user.click(await screen.findByRole("tab", { name: "유튜브" }));
    await waitFor(() =>
      expect(screen.queryByText("패션")).not.toBeInTheDocument(),
    );
    expect(await screen.findByText("뷰티")).toBeInTheDocument();
  });

  it("캠페인 플랫폼이 없으면 다른 플랫폼 탭에서도 그 계정으로 제안한다", async () => {
    const { user, onClickPropose } = setup();
    await user.click(await screen.findByRole("tab", { name: "유튜브" }));

    const propose = screen.getByRole("button", { name: "캠페인 제안" });
    await waitFor(() => expect(propose).toBeEnabled());
    await user.click(propose);

    expect(onClickPropose).toHaveBeenCalledWith(
      expect.objectContaining({ platformIdx: 3, platformId: "haru_tube" }),
    );
  });

  it("캠페인 플랫폼이 정해지면 다른 플랫폼 탭에서는 제안할 수 없고 돌아오면 다시 할 수 있다", async () => {
    const { user, onClickPropose } = setup("desktop", creator, false, 1);
    const propose = await screen.findByRole("button", { name: "캠페인 제안" });
    await waitFor(() => expect(propose).toBeEnabled());

    await user.click(screen.getByRole("tab", { name: "유튜브" }));
    // 상세를 다 읽은 뒤에도 꺼져 있어야 플랫폼 때문임.
    await waitFor(() =>
      expect(serverApiV3.get).toHaveBeenCalledWith(
        "/matching/influencer/merged/account-metrics",
        { params: { platformIdx: 3, platformId: "haru_tube", categoryIdx: 5 } },
      ),
    );
    expect(await screen.findByText("73,027")).toBeInTheDocument();
    expect(propose).toBeDisabled();

    await user.click(screen.getByRole("tab", { name: "인스타그램" }));
    await waitFor(() => expect(propose).toBeEnabled());
    await user.click(propose);
    expect(onClickPropose).toHaveBeenCalledWith(
      expect.objectContaining({ platformIdx: 1, platformId: "haru" }),
    );
  });

  it("다른 플랫폼 탭은 그 플랫폼의 핸들로 다시 읽는다", async () => {
    const { user } = setup();
    await user.click(await screen.findByRole("tab", { name: "유튜브" }));

    expect(serverApiV3.get).toHaveBeenCalledWith(
      "/matching/influencer/merged/account-metrics",
      { params: { platformIdx: 3, platformId: "haru_tube", categoryIdx: 5 } },
    );
  });

  it("소개 탭은 입력한 항목만 보이고 없는 항목은 -로 둔다", async () => {
    const { user } = setup();
    await user.click(await screen.findByRole("tab", { name: "소개" }));

    expect(await screen.findByText("현직업: 모델, 마케터")).toBeInTheDocument();
    expect(screen.queryByText(/전직업/)).not.toBeInTheDocument();
    expect(screen.getByText("20대 중반")).toBeInTheDocument();
    expect(screen.getByText("미혼")).toBeInTheDocument();
    expect(
      screen.getByRole("img", { name: "대한민국 지도: 서울시" }),
    ).toBeInTheDocument();
    expect(screen.getByText("여행")).toBeInTheDocument();
    // 자녀 관계·반려동물·희망 공구 품목
    expect(screen.getAllByText("-")).toHaveLength(3);
  });

  it("즐겨찾기를 누르면 저장 대상을 넘긴다", async () => {
    const { user, onClickBookmark } = setup();
    await user.click(
      await screen.findByRole("button", { name: "하루뷰티 즐겨찾기" }),
    );

    expect(onClickBookmark).toHaveBeenCalledWith(
      expect.objectContaining({ key: "1:haru", isBookmarked: false }),
    );
  });

  it.each(["desktop", "mobile"] as const)(
    "%s: 피드에서 게시물을 열어 댓글을 보고 목록으로 돌아오면 그 카드에 초점이 있다",
    async (layout) => {
      const { user } = setup(layout);

      await user.click(await screen.findByRole("tab", { name: "최근 피드" }));
      await user.click(
        await screen.findByRole("button", { name: "세럼 후기 2026. 09. 30" }),
      );
      expect(await screen.findByText("세럼 후기 전체")).toBeInTheDocument();
      expect(screen.getByText("#뷰티")).toBeInTheDocument();
      expect(
        screen.getByRole("link", { name: /^haru$|하루뷰티/ }),
      ).toHaveAttribute("href", "https://instagram.com/p/1");
      expect(await screen.findByText("색다른 조합이에요")).toBeInTheDocument();

      await user.click(
        screen.getByRole("button", { name: "목록으로 돌아가기" }),
      );
      expect(
        screen.getByRole("button", { name: "세럼 후기 2026. 09. 30" }),
      ).toHaveFocus();
    },
  );

  it("원본 게시물 주소가 http(s)가 아니면 작성자를 링크로 만들지 않는다", async () => {
    const { user } = setup();
    const getMock = vi.mocked(serverApiV3.get).getMockImplementation();
    vi.mocked(serverApiV3.get).mockImplementation((async (
      path: string,
      options,
    ) => {
      const response = await getMock?.(path, options);
      if (path !== "/matching/influencer/merged/feed") return response;
      const feed = response as unknown as { list: { articleUrl: string }[] };
      return {
        ...feed,
        list: feed.list.map((post) => ({
          ...post,
          articleUrl: "javascript:alert(1)",
        })),
      };
    }) as typeof serverApiV3.get);

    await user.click(await screen.findByRole("tab", { name: "최근 피드" }));
    await user.click(
      await screen.findByRole("button", { name: "세럼 후기 2026. 09. 30" }),
    );
    expect(await screen.findByText("세럼 후기 전체")).toBeInTheDocument();
    expect(screen.queryByRole("link", { name: /haru|하루뷰티/ })).toBeNull();
  });

  it("네이버 블로그는 팔로워 구성 카드를 그리지 않고 팔로워 국가도 요청하지 않는다", async () => {
    setup("desktop", { ...creator, key: "2:haru", platformIdx: 2 });

    expect(await screen.findByText("73,027")).toBeInTheDocument();
    expect(await screen.findByText("52%")).toBeInTheDocument();
    expect(screen.queryByText("팔로워 구성")).not.toBeInTheDocument();
    expect(serverApiV3.get).not.toHaveBeenCalledWith(
      "/matching/influencer/merged/follower-country",
      expect.anything(),
    );
  });

  it.each([
    ["인스타그램은 이미지가 없어도 회색 이미지 칸을 둔다", creator, true],
    [
      "네이버 블로그는 이미지가 없으면 이미지 칸을 뺀다",
      { ...creator, key: "2:haru", platformIdx: 2 },
      false,
    ],
  ] as const)("피드 카드: %s", async (_name, row, hasBlankImage) => {
    const { user } = setup("desktop", row);

    await user.click(await screen.findByRole("tab", { name: "최근 피드" }));
    await screen.findByRole("button", { name: "세럼 후기 2026. 09. 30" });
    expect(document.querySelector('img[src^="data:image/gif"]') !== null).toBe(
      hasBlankImage,
    );
  });

  it("PC 게시물 상세는 이미지가 없으면 빈 이미지 안내를 보인다", async () => {
    const { user } = setup();

    await user.click(await screen.findByRole("tab", { name: "최근 피드" }));
    await user.click(
      await screen.findByRole("button", { name: "세럼 후기 2026. 09. 30" }),
    );
    expect(
      await screen.findByText("등록된 이미지가 없습니다."),
    ).toBeInTheDocument();
  });

  it("다른 플랫폼을 읽는 동안에도 플랫폼 탭이 남는다", async () => {
    const { user } = setup();
    const youtube = await screen.findByRole("tab", { name: "유튜브" });
    const getMock = vi.mocked(serverApiV3.get).getMockImplementation();
    vi.mocked(serverApiV3.get).mockImplementation(((path: string, options) =>
      path === "/matching/influencer/detail"
        ? new Promise(() => {})
        : getMock?.(path, options)) as typeof serverApiV3.get);

    await user.click(youtube);

    expect(screen.getByRole("tab", { name: "유튜브" })).toHaveAttribute(
      "aria-selected",
      "true",
    );
    expect(screen.getByRole("tab", { name: "인스타그램" })).toBeInTheDocument();
  });
});
