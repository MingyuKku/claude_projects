import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { createMemoryRouter, Outlet, RouterProvider } from "react-router";
import { SWRConfig } from "swr";

import {
  useCampaignDetail,
  useRefreshCampaignDetail,
} from "@/entities/campaign";
import {
  ApiError,
  serverApiV3,
  useSubscriptionRequiredStore,
} from "@/shared/api";

import { CampaignProgressPage } from "./CampaignProgressPage";

import type { SessionViewModel } from "@/entities/session";
import type { ReactNode } from "react";

vi.mock("@/shared/api", async (importOriginal) => ({
  ...(await importOriginal<Record<string, unknown>>()),
  serverApiV3: { get: vi.fn() },
}));

// 셸과 기본정보 본문은 다른 레이어라 자리만 그림.
vi.mock("@/widgets/app-shell", () => ({
  FocusShell: ({
    sidebar,
    children,
  }: {
    sidebar?: ReactNode;
    children?: ReactNode;
  }) => (
    <div>
      <aside>{sidebar}</aside>
      {children}
    </div>
  ),
}));
let isBodyBlocked = false;
vi.mock("@/features/register-campaign", () => ({
  DetailSections: () => {
    if (isBodyBlocked) {
      throw new ApiError(403, {
        result: false,
        reason: "SUBSCRIPTION_REQUIRED",
      });
    }
    return <p>기본 정보 내용</p>;
  },
}));

const SESSION = { displayName: "tester" } as SessionViewModel;

const DETAIL = {
  campaignIdx: 20,
  serviceType: "PICK",
  productType: "BRAND",
  status: "IN_PROGRESS",
  demo: false,
  demoCompleted: false,
  info: {
    campaignCode: "PB-00000000000020",
    name: "반려다움 덴탈츄",
    brandIdx: null,
    brandName: null,
    brandLogoUrl: null,
    campaignType: null,
    startDate: null,
    endDate: null,
  },
  product: {},
  influencer: { platform: null, gender: null, ageGroups: [], topics: [] },
  groupBuyingConditions: null,
  addOns: [],
  intro: {
    mainImage: null,
    detailMedia: [],
    description: null,
    notice: null,
    descriptionDoc: null,
    noticeDoc: null,
    titleHashtags: [],
    contentHashtags: [],
  },
  conditions: {
    headcount: null,
    rewardPerInfluencer: null,
    postingPeriodMonths: null,
    secondaryCopyright: null,
  },
  lnbWarnings: null,
  postingConfirmHasNew: false,
};

// 메뉴가 부르는 원고 컨펌 부가서비스 조회 응답.
const ADDON_SUMMARY = {
  counts: { selectedCount: 0, inProgressCount: 0, approvedCount: 0 },
  list: [],
  hasMore: false,
  addOnApplied: false,
  needsAttention: false,
};

let isDetailFailing = false;

beforeEach(() => {
  isDetailFailing = false;
  isBodyBlocked = false;
  useSubscriptionRequiredStore.getState().close();
  vi.mocked(serverApiV3.get)
    .mockReset()
    .mockImplementation(((path: string) => {
      if (path !== "/campaign/20") return Promise.resolve(ADDON_SUMMARY);
      return isDetailFailing
        ? Promise.reject(new ApiError(500, null))
        : Promise.resolve(DETAIL);
    }) as never);
});

/** 라우트 밖에서 상세 읽기 상태를 보이고, 누르면 동작 뒤처럼 상세를 다시 읽는 자리. */
function RefreshProbe() {
  const { error } = useCampaignDetail(20, { isFilledByLoader: true });
  const refresh = useRefreshCampaignDetail(20);
  return (
    <>
      <p>{error ? "상세 읽기 실패" : "상세 읽기 정상"}</p>
      <button type="button" onClick={refresh}>
        상세 다시 읽기
      </button>
    </>
  );
}

function renderPage() {
  const router = createMemoryRouter(
    [
      {
        path: "/",
        element: (
          <>
            <Outlet context={SESSION} />
            <RefreshProbe />
          </>
        ),
        children: [
          {
            path: "campaign/:campaignIdx/progress",
            element: <CampaignProgressPage />,
            errorElement: <p>오류 화면</p>,
          },
        ],
      },
    ],
    { initialEntries: ["/campaign/20/progress"] },
  );
  render(
    <SWRConfig value={{ provider: () => new Map(), shouldRetryOnError: false }}>
      <RouterProvider router={router} />
    </SWRConfig>,
  );
}

describe("캠페인 진행 화면", () => {
  it("동작 뒤 상세를 다시 읽다 실패해도 이미 받은 화면을 지우지 않는다", async () => {
    const user = userEvent.setup();
    renderPage();
    expect(await screen.findByText("기본 정보 내용")).toBeInTheDocument();

    isDetailFailing = true;
    await user.click(screen.getByRole("button", { name: "상세 다시 읽기" }));

    expect(await screen.findByText("상세 읽기 실패")).toBeInTheDocument();
    expect(screen.getByText("기본 정보 내용")).toBeInTheDocument();
    expect(screen.queryByText("오류 화면")).toBeNull();
  });

  it("본문이 구독 필요로 거절되면 메뉴는 두고 본문만 비우고 안내를 연다", async () => {
    isBodyBlocked = true;
    renderPage();

    await waitFor(() =>
      expect(useSubscriptionRequiredStore.getState().isOpen).toBe(true),
    );
    expect(screen.getByRole("complementary")).not.toBeEmptyDOMElement();
    expect(screen.queryByText("기본 정보 내용")).toBeNull();
    expect(screen.queryByText("오류 화면")).toBeNull();
  });

  it("처음 읽기가 실패하면 오류 화면으로 보낸다", async () => {
    isDetailFailing = true;
    renderPage();

    expect(await screen.findByText("오류 화면")).toBeInTheDocument();
    await waitFor(() =>
      expect(screen.queryByText("기본 정보 내용")).toBeNull(),
    );
  });
});
