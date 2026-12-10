import { render, screen, waitFor } from "@testing-library/react";
import { createMemoryRouter, RouterProvider } from "react-router";
import { SWRConfig } from "swr";

import { serverApiV3 } from "@/shared/api";

import { MatchingStepSlot } from "./MatchingStepSlot";

vi.mock("@/shared/api", async (importOriginal) => ({
  ...(await importOriginal<Record<string, unknown>>()),
  serverApiV3: { get: vi.fn(), post: vi.fn(), put: vi.fn(), delete: vi.fn() },
}));

vi.mock("sonner", async (importOriginal) => ({
  ...(await importOriginal<Record<string, unknown>>()),
  toast: Object.assign(vi.fn(), { error: vi.fn(), dismiss: vi.fn() }),
}));

function previewItem(idx: number, nickname: string) {
  return {
    proposalIdx: idx,
    platformIdx: 1,
    platformId: `handle${idx}`,
    nickname,
    profileImageUrl: null,
    categoryName: "반려동물",
    campaignName: "반려다움 덴탈츄",
    amount: 300000,
    fee: 15000,
    vat: 1500,
    manuscriptConfirmFee: 0,
    total: 316500,
  };
}

const PREVIEW = {
  items: [previewItem(2, "초록숲"), previewItem(3, "반려다움")],
  totalAmount: 600000,
  totalFee: 30000,
  totalVat: 3000,
  totalManuscriptConfirmFee: 0,
  totalRequired: 633000,
  balance: 633000,
  shortfallAmount: 0,
  remainingBalanceAfterPayment: 0,
};

beforeEach(() => {
  Element.prototype.scrollIntoView = vi.fn();
  sessionStorage.clear();
  vi.mocked(serverApiV3.get)
    .mockReset()
    .mockImplementation(((path: string) =>
      path === "/matching/influencer/proposal"
        ? Promise.resolve({
            result: true,
            data: [],
            counts: {},
            needsAttention: false,
          })
        : Promise.reject(new Error(`unmocked ${path}`))) as never);
  vi.mocked(serverApiV3.post)
    .mockReset()
    .mockImplementation((path: string) =>
      path.endsWith("/payment/preview")
        ? Promise.resolve(PREVIEW)
        : Promise.resolve({}),
    );
});

function renderSlot(entry: string) {
  const router = createMemoryRouter(
    [
      {
        path: "*",
        element: (
          <MatchingStepSlot
            campaignIdx={20}
            myName="tester"
            isReadOnly={false}
            isChatClosed={false}
            isGroupBuy={false}
            renderMobileHeader={(actions) => actions}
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

describe("MatchingStepSlot", () => {
  it("충전 결제창에서 돌아오면 남겨 둔 대상으로 결제 화면을 다시 연다", async () => {
    sessionStorage.setItem("matching-pending-payment:20", "pay=2%2C3");
    const router = renderSlot("/?isPaid=true");

    expect(await screen.findByText("충전 요청 완료")).toBeInTheDocument();
    await waitFor(() =>
      expect(router.state.location.search).toBe("?pay=2%2C3"),
    );
    expect(sessionStorage.getItem("matching-pending-payment:20")).toBeNull();
  });

  it("채팅에서 시작한 결제는 충전 뒤에도 채팅으로 돌아가도록 표시를 되돌린다", async () => {
    sessionStorage.setItem("matching-pending-payment:20", "pay=2&from=chat");
    const router = renderSlot("/?isPaid=true");

    expect(await screen.findByText("충전 요청 완료")).toBeInTheDocument();
    await waitFor(() =>
      expect(router.state.location.search).toBe("?pay=2&from=chat"),
    );
  });
});
