import { screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

import { useCampaignStatusReturnStore } from "@/entities/campaign";
import { ApiError, serverApiV3 } from "@/shared/api";
import { ROUTES } from "@/shared/config";

import { createFilledDetailResponse } from "./campaign-fixtures";
import { createCampaignServerFake } from "./campaign-server-fake";
import {
  mockSessionError,
  mockV3Get,
  renderRoute,
  resetSession,
} from "./test-utils";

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
  payment: { paidAmount: 11000, paidAt: "2026-11-16 10:00:00" },
};

function withType(campaignType: string) {
  return {
    name: "초록숲 비건 스킨케어",
    brandIdx: 2,
    brandName: "초록숲",
    campaignType,
    startDate: "2099-01-01",
    endDate: "2099-01-31",
  };
}

// 단계별 진입 확인용 응답. 화면 안의 내용은 각 단계 컴포넌트 옆 테스트가 검사함.
function creator(userIdx: number, nickname: string, status: string) {
  return {
    userIdx,
    influencerId: `handle${userIdx}`,
    bigbirdNickname: nickname,
    profileImgUrl: null,
    rounds: [
      {
        postingUrl:
          status === "WAITING" ? null : `https://example.com/${userIdx}`,
        publishedDate: status === "WAITING" ? null : "2026-12-01T10:20:30",
        viewCount: status === "WAITING" ? null : 1200,
        likeCount: 0,
        commentCount: null,
        interactionCount: null,
        engagementCount: null,
        shareCount: null,
        status,
        postingMapIdx: status === "WAITING" ? null : userIdx * 7,
        canOpenPosting: status !== "WAITING",
        manuscriptMapId: userIdx * 10,
      },
    ],
  };
}

const POSTING_LIST = {
  counts: {
    totalCount: 3,
    registeredCount: 2,
    confirmedCount: 1,
    resultPageAvailable: true,
  },
  list: [
    creator(1, "하루뷰티", "REGISTERED"),
    creator(2, "초록숲", "APPROVED"),
    creator(3, "바다", "WAITING"),
  ],
  hasMore: false,
};

const MATCHING_LIST = {
  result: true,
  data: [
    {
      proposalIdx: 2,
      threadIdx: 2,
      campaignIdx: 20,
      platformIdx: 1,
      platformId: "handle2",
      nickname: "초록숲",
      profileImageUrl: null,
      targetIsMember: true,
      status: "ACCEPTED",
      awaitingResponseFrom: null,
      round: 0,
      amount: 300000,
      responseDeadline: "2099-01-01T00:00:00",
      lastMessageAt: "2026-11-27T10:00:00",
      lastMessageBody: null,
      hasUnread: false,
    },
  ],
  counts: {
    total: 1,
    proposed: 0,
    negotiating: 0,
    pendingPayment: 1,
    matched: 0,
    rejectedOrExpired: 0,
  },
  needsAttention: false,
};

const APPLIED = {
  counts: { selectedCount: 8, inProgressCount: 5, approvedCount: 3 },
  list: [
    {
      userIdx: 1,
      proposalIdx: 101,
      influencerId: "handle1",
      bigbirdNickname: "하루뷰티",
      postingPlatform: "INSTAGRAM",
      influencerProfileImgUrl: null,
      totalRounds: 1,
      rounds: [
        {
          postingTimes: 1,
          manuscriptMapId: 10,
          postingCheckStatus: "PROCEEDING",
          postingExpectDate: "2026-12-10",
          isNew: false,
        },
      ],
    },
  ],
  hasMore: false,
  addOnApplied: true,
  needsAttention: false,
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

function guideResponse(patch: Record<string, unknown> = {}) {
  return {
    idx: 1,
    campaignIdx: 20,
    creationMethod: "MANUAL",
    postingCount: 1,
    minPhotoCount: 2,
    minVideoCount: 1,
    photoType: "REQUIRED",
    videoType: null,
    requiredKeywords: ["수분크림"],
    requiredHashtags: ["초록숲"],
    notice: null,
    referenceUrls: [],
    contentGuide: "반려견이 먹는 모습을 담아 주세요.",
    examples: [],
    status: "DRAFT",
    aiGeneratedAt: null,
    confirmedAt: null,
    needsAttention: true,
    ...patch,
  };
}

// null이면 가이드 작성 전(404).
let guide: Record<string, unknown> | null = null;
const matchingRequests: unknown[] = [];
const manuscriptRequests: unknown[] = [];

// 20 제품발송형 진행 중 · 21 매장방문형 진행 중 · 22 기자단형 진행 중 · 23 종료 · 24 승인 대기 · 25 공구형 진행 중
beforeEach(() => {
  resetSession(session);
  useCampaignStatusReturnStore.setState({ search: "", entryKey: null });
  const fake = createCampaignServerFake();
  fake.seed(createFilledDetailResponse(20, { ...PAID, status: "IN_PROGRESS" }));
  fake.seed(
    createFilledDetailResponse(21, {
      ...PAID,
      status: "IN_PROGRESS",
      info: withType("STORE_VISIT"),
      addOns: ["MANUSCRIPT_CONFIRM"],
    }),
  );
  fake.seed(
    createFilledDetailResponse(22, {
      ...PAID,
      status: "IN_PROGRESS",
      info: withType("PRESS"),
    }),
  );
  fake.seed(createFilledDetailResponse(23, { ...PAID, status: "ENDED" }));
  fake.seed(createFilledDetailResponse(24, { ...PAID, status: "REVIEWING" }));
  fake.seed(
    createFilledDetailResponse(25, {
      ...PAID,
      status: "IN_PROGRESS",
      productType: "GROUP_BUY",
    }),
  );
  guide = null;
  matchingRequests.length = 0;
  manuscriptRequests.length = 0;
  // 가이드는 기본으로 작성 전(404)·AI 미결제로 둠.
  mockV3Get((path, config) => {
    if (/\/posting-guide\/payment$/.test(path))
      return Promise.resolve({
        cost: 10000,
        balance: 0,
        shortfallAmount: 10000,
        alreadyPaid: false,
      });
    if (/\/posting-guide\/(public-)?preview$/.test(path))
      return Promise.resolve({
        campaignName: "반려다움 부드러운 덴탈츄 프리미엄형 인스타그램 캠페인",
        campaignType: "제품발송형",
        progressPeriod: "2026.11.28~2026.12.28",
        campaignCode: "PB-00000000000020",
        brandName: "반려다움",
        brandImageUrl: null,
        guide,
      });
    if (/\/posting-guide$/.test(path))
      return guide
        ? Promise.resolve(guide)
        : Promise.reject(new ApiError(404, { result: false }));
    if (path === "/campaign/20/posting-confirm")
      return Promise.resolve(POSTING_LIST);
    if (path === "/matching/influencer/proposal") {
      matchingRequests.push(config);
      return Promise.resolve(MATCHING_LIST);
    }
    if (path === "/campaign/20/posting") {
      manuscriptRequests.push(config);
      return Promise.resolve({ ...APPLIED, addOnApplied: isAddOnApplied });
    }
    if (path === "/campaign/20/result") return Promise.resolve(RESULT);
    if (/\/delivery$/.test(path))
      return Promise.resolve({
        list: [
          {
            proposalIdx: 1,
            platformIdx: 1,
            platformId: "handle1",
            nickname: "크리에이터1",
            profileImageUrl: null,
            productName: "반려다움 덴탈츄",
            productOption: null,
            quantity: "1개",
            deliveryCompany: null,
            invoiceNumber: null,
            deliveryStatus: "NOT_SHIPPED",
          },
        ],
        hasMore: false,
        needsAttention: false,
      });
    if (/\/store-visit$/.test(path))
      return Promise.resolve({
        list: [
          {
            proposalIdx: 7,
            platformIdx: 1,
            platformId: "visitor",
            nickname: "방문자",
            profileImageUrl: null,
            productName: "체험권",
            productOption: null,
            quantity: "1회",
            scheduledDate: "2026-12-01",
            visitedAt: null,
            visitStatus: "SCHEDULED",
          },
        ],
        hasMore: false,
      });
    return fake.get(path, config);
  });
  vi.mocked(serverApiV3.post).mockReset();
});

let isAddOnApplied = true;
beforeEach(() => {
  isAddOnApplied = true;
});

function stepNames() {
  const nav = screen.getByRole("navigation", { name: "진행 단계" });
  return within(nav)
    .getAllByRole("button")
    .map((button) => button.textContent);
}

describe("캠페인 진행", () => {
  it("기본정보를 먼저 보이고, 유형에 맞는 단계로 옮겨 다닌다", async () => {
    const user = userEvent.setup();
    const router = await renderRoute("/campaign/20/progress");

    // MO 헤더와 PC·TAB 제목이 함께 있음(CSS로 하나만 보임).
    expect(
      await screen.findAllByRole("heading", { name: "기본 정보" }),
    ).not.toHaveLength(0);
    // 유형별 단계 구성은 steps.test.ts가 검사함. 여기서는 그 구성이 번호와 함께 메뉴로 그려지는지만 봄.
    await waitFor(() =>
      expect(stepNames()).toEqual([
        "기본정보",
        "1포스팅 가이드 작성",
        "2크리에이터 탐색",
        "3크리에이터 매칭",
        "4제품 배송 관리",
        "5원고 컨펌",
        "6포스팅 확인",
        "캠페인 결과",
      ]),
    );

    await user.click(screen.getByRole("button", { name: /크리에이터 탐색/ }));
    await waitFor(() =>
      expect(router.state.location.pathname).toBe(
        "/campaign/20/progress/search",
      ),
    );
    // 주소가 바뀐 뒤 화면이 다시 그려질 때까지 기다림(CI가 느림).
    expect(
      await screen.findByRole("tab", { name: "전체" }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: /크리에이터 탐색/ }),
    ).toHaveAttribute("aria-current", "step");
  });

  it("기자단형은 4단계가 없고, 유형에 없는 단계 주소는 기본정보로 보낸다", async () => {
    const router = await renderRoute("/campaign/22/progress/delivery");

    await waitFor(() =>
      expect(router.state.location.pathname).toBe("/campaign/22/progress"),
    );
  });

  it("원고컨펌 부가서비스를 신청하지 않았으면 원고 컨펌 메뉴를 숨긴다", async () => {
    isAddOnApplied = false;
    await renderRoute("/campaign/20/progress");

    await waitFor(() =>
      expect(stepNames()).toEqual([
        "기본정보",
        "1포스팅 가이드 작성",
        "2크리에이터 탐색",
        "3크리에이터 매칭",
        "4제품 배송 관리",
        "5포스팅 확인",
        "캠페인 결과",
      ]),
    );
  });

  it("종료된 캠페인도 모든 단계를 열고, 맨 아래에 캠페인 결과가 있다", async () => {
    const user = userEvent.setup();
    const router = await renderRoute("/campaign/23/progress/guide");

    expect(
      await screen.findByRole("button", { name: /포스팅 가이드 작성/ }),
    ).toHaveAttribute("aria-current", "step");
    expect(router.state.location.pathname).toBe("/campaign/23/progress/guide");
    expect(stepNames()).toContain("기본정보");

    await user.click(screen.getByRole("button", { name: "캠페인 결과" }));
    await waitFor(() =>
      expect(router.state.location.pathname).toBe(
        "/campaign/23/progress/result",
      ),
    );
    await waitFor(() =>
      expect(
        screen.getByRole("button", { name: "캠페인 결과" }),
      ).toHaveAttribute("aria-current", "page"),
    );
  });

  it('헤더 "<"는 현황 기록이 이 탭에 없으면 기억한 쿼리의 캠페인 현황을 새로 연다', async () => {
    const user = userEvent.setup();
    useCampaignStatusReturnStore.setState({
      search: "?tab=active",
      entryKey: null,
    });
    const router = await renderRoute([
      ROUTES.home,
      "/campaign/20/progress/guide",
    ]);

    await screen.findByRole("button", { name: /포스팅 가이드 작성/ });
    await user.click(screen.getByRole("button", { name: "뒤로가기" }));

    await waitFor(() =>
      expect(router.state.location.pathname).toBe(ROUTES.campaign),
    );
    expect(router.state.location.search).toBe("?tab=active");
  });

  it("승인 대기 캠페인은 등록 내역으로 보낸다", async () => {
    const router = await renderRoute("/campaign/24/progress");

    await waitFor(() =>
      expect(router.state.location.pathname).toBe("/campaign/24"),
    );
  });

  it("공구형은 원고 컨펌 주소를 기본정보로 보낸다", async () => {
    const router = await renderRoute("/campaign/25/progress/manuscript");

    await waitFor(() =>
      expect(router.state.location.pathname).toBe("/campaign/25/progress"),
    );
  });
});

// 단계마다 주소가 그 단계 화면을 그리는지 하나씩 확인함.
describe("캠페인 진행 단계 진입", () => {
  it("포스팅 가이드 주소가 가이드 작성 화면을 그린다", async () => {
    guide = guideResponse();
    await renderRoute("/campaign/20/progress/guide");

    expect(await screen.findByLabelText(/사진 수/)).toBeInTheDocument();
  });

  it("가이드 미리보기 주소가 미리보기 화면을 그린다", async () => {
    guide = guideResponse();
    await renderRoute("/campaign/20/progress/guide/preview");

    expect(
      await screen.findByText(
        "반려다움 부드러운 덴탈츄 프리미엄형 인스타그램 캠페인",
      ),
    ).toBeInTheDocument();
  });

  it("token이 붙은 가이드 미리보기는 로그인하지 않아도 공개 미리보기를 그린다", async () => {
    guide = guideResponse();
    mockSessionError(new ApiError(401, undefined));
    await renderRoute("/campaign/20/progress/guide/preview?token=20.1.sig");

    expect(
      await screen.findByText(
        "반려다움 부드러운 덴탈츄 프리미엄형 인스타그램 캠페인",
      ),
    ).toBeInTheDocument();
    expect(serverApiV3.get).toHaveBeenCalledWith(
      "/campaign/20/posting-guide/public-preview",
      { params: { token: "20.1.sig" } },
    );
  });

  it("token이 무효·만료면 찾을 수 없음 화면을 보인다", async () => {
    mockSessionError(new ApiError(401, undefined));
    mockV3Get(() => Promise.reject(new ApiError(404, { result: false })));
    await renderRoute("/campaign/20/progress/guide/preview?token=expired");

    expect(
      await screen.findByText("페이지를 찾을 수 없습니다"),
    ).toBeInTheDocument();
  });

  it("token 없는 가이드 미리보기는 로그인하지 않았으면 로그인으로 보낸다", async () => {
    mockSessionError(new ApiError(401, undefined));
    await renderRoute("/campaign/20/progress/guide/preview");

    expect(
      await screen.findByRole("button", { name: "로그인" }),
    ).toBeInTheDocument();
  });

  it("매칭 주소의 상태 필터를 서버에 함께 보낸다", async () => {
    await renderRoute(
      "/campaign/20/progress/matching?tab=list&status=ACCEPTED&q=초록",
    );

    await screen.findAllByText("초록숲");
    expect(matchingRequests.at(-1)).toEqual({
      params: { campaignIdx: 20, status: "ACCEPTED", keyword: "초록" },
    });
  });

  it("제품발송형 캠페인의 배송 주소가 제품 배송 관리 화면을 그린다", async () => {
    await renderRoute("/campaign/20/progress/delivery");

    expect(
      (await screen.findAllByLabelText("제품 배송 목록")).length,
    ).toBeGreaterThan(0);
  });

  it("매장방문형 캠페인의 방문 주소가 매장 방문 관리 화면을 그린다", async () => {
    await renderRoute("/campaign/21/progress/visit");

    expect(
      (await screen.findAllByLabelText("매장 방문 목록")).length,
    ).toBeGreaterThan(0);
  });

  it("원고 컨펌 주소의 상태 필터는 서버 코드로 보낸다", async () => {
    await renderRoute(
      "/campaign/20/progress/manuscript?tab=list&status=UNREVIEWED&q=하루",
    );

    await screen.findAllByLabelText("원고 목록");
    expect(manuscriptRequests.at(-1)).toEqual({
      params: { keyword: "하루", status: "CHECK", page: 1, pageSize: 10 },
    });
  });

  it("포스팅 확인 주소가 포스팅 목록을 그린다", async () => {
    await renderRoute("/campaign/20/progress/posting?tab=list");

    expect(await screen.findAllByLabelText("포스팅 목록")).not.toHaveLength(0);
    const nav = screen.getByRole("navigation", { name: "진행 단계" });
    expect(
      within(nav).getByRole("button", { name: /포스팅 확인/ }),
    ).toHaveAttribute("aria-current", "step");
  });

  it("캠페인 결과 주소가 결과 화면을 그린다", async () => {
    await renderRoute("/campaign/20/progress/result");

    expect(
      await screen.findByRole("tab", { name: "크리에이터별 성과" }),
    ).toBeInTheDocument();
    expect(await screen.findByText("115,000")).toBeInTheDocument();
  });
});

describe("포스팅 가이드 이동", () => {
  it("건너뛰면 다음 단계(크리에이터 탐색)로 간다", async () => {
    guide = guideResponse();
    const user = userEvent.setup();
    vi.mocked(serverApiV3.post).mockResolvedValue(
      guideResponse({ status: "SKIPPED", needsAttention: false }),
    );
    const router = await renderRoute("/campaign/20/progress/guide");

    const [skipButton] = await screen.findAllByRole("button", {
      name: "건너뛰기",
    });
    await user.click(skipButton as HTMLElement);
    const dialog = await screen.findByRole("alertdialog");
    await user.click(within(dialog).getByRole("button", { name: "건너뛰기" }));

    await waitFor(() =>
      expect(router.state.location.pathname).toBe(
        "/campaign/20/progress/search",
      ),
    );
    expect(serverApiV3.post).toHaveBeenCalledWith(
      "/campaign/20/posting-guide/skip",
    );
  });
});
