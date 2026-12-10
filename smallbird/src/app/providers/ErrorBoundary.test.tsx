import { render, screen } from "@testing-library/react";
import { StrictMode } from "react";
import { createMemoryRouter, RouterProvider } from "react-router";

import { ApiError, useSubscriptionRequiredStore } from "@/shared/api";

import { RouteErrorBoundary } from "./ErrorBoundary";

function Boom({ error }: { error: Error }): never {
  throw error;
}

function renderAt(
  initialEntries: (string | { pathname: string; state: unknown })[],
  error: Error,
  { isStrict = false }: { isStrict?: boolean } = {},
) {
  const router = createMemoryRouter(
    [
      { path: "/", element: "홈 화면" },
      { path: "/before", element: "이전 화면" },
      {
        path: "/campaign/:campaignIdx/progress/:step?",
        element: "기본 정보 화면",
      },
      {
        path: "/boom",
        element: <Boom error={error} />,
        ErrorBoundary: RouteErrorBoundary,
      },
      {
        path: "/campaign/:campaignIdx/progress/visit",
        element: <Boom error={error} />,
        ErrorBoundary: RouteErrorBoundary,
      },
    ],
    { initialEntries, initialIndex: initialEntries.length - 1 },
  );
  const view = <RouterProvider router={router} />;
  render(isStrict ? <StrictMode>{view}</StrictMode> : view);
}

const subscriptionRequired = new ApiError(403, {
  result: false,
  reason: "SUBSCRIPTION_REQUIRED",
});

describe("RouteErrorBoundary 구독 필요", () => {
  beforeEach(() => {
    vi.spyOn(console, "error").mockImplementation(() => undefined);
    useSubscriptionRequiredStore.getState().close();
  });

  it("오류 화면 대신 이전 화면으로 돌아가고 공통 안내를 연다", async () => {
    renderAt(["/before", "/boom"], subscriptionRequired);

    expect(await screen.findByText("이전 화면")).toBeInTheDocument();
    expect(screen.queryByText("문제가 발생했습니다")).not.toBeInTheDocument();
    expect(useSubscriptionRequiredStore.getState().isOpen).toBe(true);
  });

  it("주소로 바로 들어온 캠페인 진행 단계는 기본 정보로 보낸다", async () => {
    renderAt(["/campaign/7/progress/visit"], subscriptionRequired);

    expect(await screen.findByText("기본 정보 화면")).toBeInTheDocument();
    expect(useSubscriptionRequiredStore.getState().isOpen).toBe(true);
  });

  it("주소로 바로 들어온 그 밖의 화면은 홈으로 보낸다", async () => {
    renderAt(["/boom"], subscriptionRequired);

    expect(await screen.findByText("홈 화면")).toBeInTheDocument();
  });

  it("첫 기록이 replace돼 key가 바뀌었어도 이전 화면이 없으면 홈으로 보낸다", async () => {
    // 라우터가 브라우저 기록에 적는 위치 값(첫 기록 0)을 흉내 냄.
    window.history.replaceState({ idx: 0 }, "");
    try {
      renderAt(["/before", "/boom"], subscriptionRequired);

      expect(await screen.findByText("홈 화면")).toBeInTheDocument();
      expect(screen.queryByText("이전 화면")).not.toBeInTheDocument();
    } finally {
      window.history.replaceState(null, "");
    }
  });

  it("개발 모드(StrictMode)에서도 한 화면만 돌아간다", async () => {
    renderAt(["/", "/before", "/boom"], subscriptionRequired, {
      isStrict: true,
    });

    expect(await screen.findByText("이전 화면")).toBeInTheDocument();
    expect(screen.queryByText("홈 화면")).not.toBeInTheDocument();
  });

  it("대체 화면으로 보낸 뒤에도 같은 오류가 나면 더 돌아가지 않고 오류 화면을 보인다", async () => {
    renderAt(
      [{ pathname: "/boom", state: { isSubscriptionFallback: true } }],
      subscriptionRequired,
    );

    expect(await screen.findByText("문제가 발생했습니다")).toBeInTheDocument();
    expect(screen.queryByText("홈 화면")).not.toBeInTheDocument();
  });

  it("그 밖의 오류는 기존 오류 화면을 보이고 안내를 열지 않는다", async () => {
    renderAt(["/boom"], new ApiError(500, { result: false }));

    expect(await screen.findByText("문제가 발생했습니다")).toBeInTheDocument();
    expect(useSubscriptionRequiredStore.getState().isOpen).toBe(false);
  });
});
