import { render, screen, waitFor } from "@testing-library/react";
import { createMemoryRouter, RouterProvider } from "react-router";
import { SWRConfig } from "swr";

import { serverApiV3 } from "@/shared/api";

import { ManuscriptStepSlot } from "./ManuscriptStepSlot";

vi.mock("@/shared/api", async (importOriginal) => ({
  ...(await importOriginal<Record<string, unknown>>()),
  serverApiV3: { get: vi.fn(), post: vi.fn(), put: vi.fn(), delete: vi.fn() },
}));

vi.mock("sonner", async (importOriginal) => ({
  ...(await importOriginal<Record<string, unknown>>()),
  toast: Object.assign(vi.fn(), { error: vi.fn(), dismiss: vi.fn() }),
}));

beforeEach(() => {
  sessionStorage.clear();
  vi.mocked(serverApiV3.get)
    .mockReset()
    .mockImplementation(((path: string) => {
      if (path === "/campaign/20/posting")
        return Promise.resolve({
          counts: { selectedCount: 8, inProgressCount: 5, approvedCount: 3 },
          list: [],
          hasMore: false,
          addOnApplied: false,
          needsAttention: false,
        });
      if (path === "/campaign/20/manuscript/addon-preview")
        return Promise.resolve({
          targetCount: 8,
          feePerHead: 5000,
          totalRequired: 40000,
          balance: 50000,
          shortfallAmount: 0,
          remainingBalanceAfterPayment: 10000,
        });
      return Promise.reject(new Error(`unmocked ${path}`));
    }) as never);
});

function renderSlot(entry: string) {
  const router = createMemoryRouter(
    [
      {
        path: "*",
        element: (
          <ManuscriptStepSlot
            campaignIdx={20}
            campaignName="반려다움 덴탈츄"
            myName="tester"
            isReadOnly={false}
            isAddonClosed={false}
            isGroupBuy={false}
            renderMobileHeader={(actions) => actions}
            renderMobileHeaderTitled={(title) => <h1>{title}</h1>}
            renderCreatorInfo={() => <p>크리에이터 정보</p>}
          />
        ),
      },
    ],
    { initialEntries: [entry] },
  );
  render(
    <SWRConfig value={{ provider: () => new Map(), shouldRetryOnError: false }}>
      <RouterProvider router={router} />
    </SWRConfig>,
  );
  return router;
}

describe("ManuscriptStepSlot", () => {
  it("충전 결제창에서 돌아오면 부가서비스 결제 화면을 다시 연다", async () => {
    sessionStorage.setItem("manuscript-pending-addon:20", "1");
    const router = renderSlot("/?isPaid=true");

    expect(await screen.findByText("충전 요청 완료")).toBeInTheDocument();
    await waitFor(() => expect(router.state.location.search).toBe("?addon=1"));
  });
});
