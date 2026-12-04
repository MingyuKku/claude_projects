import { act, render, screen, waitFor } from "@testing-library/react";
import { MemoryRouter, useLocation } from "react-router";
import { toast } from "sonner";
import { SWRConfig } from "swr";

import { useBillingCards } from "@/entities/subscription";
import { serverApiV3 } from "@/shared/api";

import { BillingCardResultHandler } from "./BillingCardResultHandler";

vi.mock("sonner", () => ({ toast: { success: vi.fn() } }));
vi.mock("@/shared/api", () => ({
  serverApiV3: { get: vi.fn() },
  payApi: {},
}));

const CARDS_PATH = "/mypage/subscription/billing-cards";

function Search() {
  return <output data-testid="search">{useLocation().search}</output>;
}

// 구독 화면이 이미 읽어 둔 카드 목록. 처리기가 목록을 다시 읽게 했는지는 이 목록의 재요청으로 확인함.
function CardList() {
  useBillingCards();
  return null;
}

function cardRequestCount() {
  return vi
    .mocked(serverApiV3.get)
    .mock.calls.filter(([path]) => path === CARDS_PATH).length;
}

async function setup(search: string) {
  render(
    <SWRConfig value={{ provider: () => new Map(), dedupingInterval: 0 }}>
      <MemoryRouter initialEntries={[`/mypage/subscribe${search}`]}>
        <CardList />
        <BillingCardResultHandler
          onRegistered={(params) => params.set("tab", "payments")}
        />
        <Search />
      </MemoryRouter>
    </SWRConfig>,
  );
  // 목록의 첫 요청이 나간 뒤 확인함(다시 읽지 않았다는 확인이 요청 전에 통과하지 않게).
  await waitFor(() => expect(cardRequestCount()).toBeGreaterThan(0));
}

beforeEach(() => {
  sessionStorage.clear();
  vi.mocked(serverApiV3.get).mockReset().mockResolvedValue([]);
  vi.mocked(toast.success).mockReset();
});

describe("BillingCardResultHandler", () => {
  it("결과 쿼리가 없으면 아무것도 하지 않는다", async () => {
    await setup("");
    expect(toast.success).not.toHaveBeenCalled();
    expect(cardRequestCount()).toBe(1);
  });

  it("카드 추가 성공이면 목록을 다시 읽고 토스트를 띄우고 결제내역 탭으로 옮긴다", async () => {
    await setup("?result=success&cardId=32");

    await waitFor(() =>
      expect(screen.getByTestId("search")).toHaveTextContent("?tab=payments"),
    );
    expect(toast.success).toHaveBeenCalledWith(
      "카드가 등록되었습니다.",
      expect.anything(),
    );
    await waitFor(() => expect(cardRequestCount()).toBe(2));
  });

  it("등록 전에 남긴 돌아올 쿼리가 있으면 새 카드 목록을 받은 뒤 그 화면으로 옮긴다", async () => {
    sessionStorage.setItem(
      "billing-card-return-params",
      JSON.stringify({ panel: "checkout", plan: "pick", period: "yearly" }),
    );
    // 처음 읽기는 바로 끝나고, 처리기가 다시 읽는 요청은 끝내기 전까지 기다리게 함.
    let finishReload: (cards: unknown[]) => void = () => {};
    vi.mocked(serverApiV3.get)
      .mockResolvedValueOnce([])
      .mockReturnValue(
        new Promise((resolve) => {
          finishReload = resolve;
        }),
      );
    await setup("?result=success&cardId=32");

    await waitFor(() => expect(cardRequestCount()).toBe(2));
    // 새 목록을 받기 전에는 옮기지 않음(0장으로 읽은 목록 때문에 카드 없음 안내가 다시 뜨지 않게).
    expect(screen.getByTestId("search")).toHaveTextContent(
      "?result=success&cardId=32",
    );

    await act(async () => finishReload([]));
    await waitFor(() =>
      expect(screen.getByTestId("search")).toHaveTextContent(
        "?panel=checkout&plan=pick&period=yearly",
      ),
    );
    expect(sessionStorage.getItem("billing-card-return-params")).toBeNull();
  });

  it("구독 결제 성공(subscriptionId)은 처리하지 않는다", async () => {
    await setup("?result=success&subscriptionId=12");
    expect(toast.success).not.toHaveBeenCalled();
    expect(cardRequestCount()).toBe(1);
  });
});
