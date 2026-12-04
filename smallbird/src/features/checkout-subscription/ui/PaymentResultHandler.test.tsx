import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter, useLocation } from "react-router";
import { toast } from "sonner";
import { SWRConfig } from "swr";

import { useSubscriptions } from "@/entities/subscription";
import { serverApiV3 } from "@/shared/api";

import { PaymentResultHandler } from "./PaymentResultHandler";

vi.mock("sonner", () => ({ toast: { error: vi.fn() } }));
vi.mock("@/shared/api", () => ({
  serverApiV3: { get: vi.fn() },
  payApi: {},
}));

const SUBSCRIPTIONS_PATH = "/mypage/subscription/subscriptions";

function Search() {
  return <output data-testid="search">{useLocation().search}</output>;
}

// 구독 화면이 이미 읽어 둔 구독 목록. 처리기가 구독 데이터를 다시 읽게 했는지는 이 목록의 재요청으로 확인함.
function SubscriptionList() {
  useSubscriptions();
  return null;
}

function subscriptionRequestCount() {
  return vi
    .mocked(serverApiV3.get)
    .mock.calls.filter(([path]) => path === SUBSCRIPTIONS_PATH).length;
}

async function setup(search: string) {
  render(
    <SWRConfig value={{ provider: () => new Map(), dedupingInterval: 0 }}>
      <MemoryRouter initialEntries={[`/mypage/subscribe${search}`]}>
        <SubscriptionList />
        <PaymentResultHandler />
        <Search />
      </MemoryRouter>
    </SWRConfig>,
  );
  // 목록의 첫 요청이 나간 뒤 확인함(다시 읽지 않았다는 확인이 요청 전에 통과하지 않게).
  await waitFor(() => expect(subscriptionRequestCount()).toBeGreaterThan(0));
}

beforeEach(() => {
  vi.mocked(serverApiV3.get).mockReset().mockResolvedValue([]);
  vi.mocked(toast.error).mockReset();
});

describe("PaymentResultHandler", () => {
  it("결과 쿼리가 없으면 아무것도 하지 않는다", async () => {
    await setup("");
    expect(screen.queryByRole("alertdialog")).toBeNull();
    expect(subscriptionRequestCount()).toBe(1);
    expect(toast.error).not.toHaveBeenCalled();
  });

  it("성공이면 구독 데이터를 다시 읽고 완료 알럿을 연다. 확인하면 쿼리를 지운다", async () => {
    await setup("?result=success&subscriptionId=12");
    expect(
      await screen.findByText("구독 결제가 완료되었습니다."),
    ).toBeInTheDocument();
    await waitFor(() => expect(subscriptionRequestCount()).toBe(2));

    await userEvent.click(screen.getByRole("button", { name: "확인" }));

    await waitFor(() =>
      expect(screen.getByTestId("search")).toHaveTextContent(/^$/),
    );
  });

  it("카드 추가 성공(cardId)은 결제 완료로 다루지 않는다", async () => {
    await setup("?result=success&cardId=32");
    expect(screen.queryByRole("alertdialog")).toBeNull();
    expect(subscriptionRequestCount()).toBe(1);
  });

  it("실패면 이유를 토스트로 알리고 쿼리를 지운다", async () => {
    await setup("?result=fail&reason=PAYMENT_FAILED");

    await waitFor(() =>
      expect(toast.error).toHaveBeenCalledWith(
        "결제에 실패했습니다. 다시 시도해 주세요.",
        expect.objectContaining({ description: undefined }),
      ),
    );
    expect(screen.queryByRole("alertdialog")).toBeNull();
    await waitFor(() =>
      expect(screen.getByTestId("search")).toHaveTextContent(/^$/),
    );
  });

  it("결제사 거절 사유(pgMessage)가 있으면 토스트 설명으로 그대로 보이고 pgCode와 함께 쿼리를 지운다", async () => {
    await setup(
      `?result=fail&reason=PAYMENT_FAILED&pgCode=01&pgMessage=${encodeURIComponent("잔액부족")}`,
    );

    await waitFor(() =>
      expect(toast.error).toHaveBeenCalledWith(
        "결제에 실패했습니다. 다시 시도해 주세요.",
        expect.objectContaining({ description: "잔액부족" }),
      ),
    );
    await waitFor(() =>
      expect(screen.getByTestId("search")).toHaveTextContent(/^$/),
    );
  });

  it("pgMessage가 공백뿐이면 설명 없이 공통 문구만 보인다", async () => {
    await setup(`?result=fail&reason=PAYMENT_FAILED&pgMessage=%20`);
    await waitFor(() => expect(toast.error).toHaveBeenCalled());
    expect(toast.error).toHaveBeenLastCalledWith(
      expect.any(String),
      expect.objectContaining({ description: undefined }),
    );
  });

  it("pgMessage가 너무 길면 100자까지만 보인다", async () => {
    await setup(
      `?result=fail&reason=PAYMENT_FAILED&pgMessage=${"가".repeat(300)}`,
    );
    await waitFor(() => expect(toast.error).toHaveBeenCalled());
    expect(toast.error).toHaveBeenLastCalledWith(
      expect.any(String),
      expect.objectContaining({ description: "가".repeat(100) }),
    );
  });
});
