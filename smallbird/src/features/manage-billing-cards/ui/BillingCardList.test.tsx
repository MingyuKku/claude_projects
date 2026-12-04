import { act, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { toast } from "sonner";
import { SWRConfig } from "swr";

import { ApiError, payApi, serverApiV3 } from "@/shared/api";

import { BillingCardList } from "./BillingCardList";

import type * as SharedApi from "@/shared/api";

vi.mock("sonner", () => ({
  toast: Object.assign(vi.fn(), { error: vi.fn() }),
}));
vi.mock("@/shared/api", async (importOriginal) => ({
  ...(await importOriginal<typeof SharedApi>()),
  serverApiV3: { get: vi.fn(), put: vi.fn(), delete: vi.fn() },
  payApi: { post: vi.fn() },
}));

const CARDS_PATH = "/mypage/subscription/billing-cards";
const SUBSCRIPTIONS_PATH = "/mypage/subscription/subscriptions";
const INIT_PATH = "/mypage/subscription/init";
const CARD_REGISTER_PATH = "/v3/subscription/billing/cards/register";

// 카드 목록 응답. 기본 카드가 맨 앞에 옴.
const defaultCard = {
  id: "card-1",
  issuer: "하나카드",
  maskedNumber: "1234-56**-****-***7",
  isDefault: true,
  cardKind: "credit",
};
const extraCard = {
  id: "card-2",
  issuer: "신한카드",
  maskedNumber: "5678-12**-****-***9",
  isDefault: false,
  cardKind: "debit",
};

// 카드별 ⋮ 메뉴 버튼 이름("{카드사} {번호} 카드 메뉴").
const DEFAULT_MENU = /하나카드.*카드 메뉴/;
const EXTRA_MENU = /신한카드.*카드 메뉴/;

type SubscriptionStatus = "active" | "paymentFailed" | "cancelScheduled";

// 구독 목록 응답의 한 항목.
function subscription(status: SubscriptionStatus) {
  return {
    id: "sub-1",
    productType: "recruit",
    productName: "월 구독 상품_모집형",
    startedAt: "2026-11-02",
    endsAt: "2026-12-02",
    amount: 99000,
    paymentMethod: "card",
    cardKind: "credit",
    isCancelScheduled: status === "cancelScheduled",
    status,
    nextRetryAt: status === "paymentFailed" ? "2026-11-04" : null,
  };
}

/** `subscriptions`는 구독 목록 응답. 실패는 Error, 읽는 중은 끝나지 않는 Promise로 넘김. */
async function setup(
  cards: (typeof defaultCard)[],
  subscriptions: unknown[] | Error | Promise<never> = [],
) {
  vi.mocked(serverApiV3.get)
    .mockReset()
    .mockImplementation((path: string) => {
      if (path === CARDS_PATH) return Promise.resolve(cards);
      if (path === INIT_PATH) return Promise.resolve({ token: "t1" });
      if (path !== SUBSCRIPTIONS_PATH) throw new Error(`unexpected ${path}`);
      if (subscriptions instanceof Error) return Promise.reject(subscriptions);
      return Promise.resolve(subscriptions);
    });
  vi.mocked(serverApiV3.delete).mockReset().mockResolvedValue(undefined);
  vi.mocked(serverApiV3.put).mockReset().mockResolvedValue(undefined);
  vi.mocked(payApi.post).mockReset();
  vi.mocked(toast.error).mockReset();
  render(
    <SWRConfig
      value={{
        provider: () => new Map(),
        dedupingInterval: 0,
        shouldRetryOnError: false,
      }}
    >
      <BillingCardList />
    </SWRConfig>,
  );
  await screen.findByRole("list");
  // 구독 목록이 오기 전에는 삭제 메뉴를 숨기므로, 메뉴를 보기 전에 응답을 화면에 반영함(읽는 중을 보는 테스트는 제외).
  if (!(subscriptions instanceof Promise)) {
    await act(async () => {
      await Promise.allSettled(
        vi.mocked(serverApiV3.get).mock.results.map(({ value }) => value),
      );
    });
  }
  return userEvent.setup();
}

describe("BillingCardList", () => {
  it("카드 추가를 누르면 결제창 값을 받아 이동한다", async () => {
    // 이니시스로 떠나는 form 제출. jsdom은 페이지 이동을 못 해 막고 제출된 form만 확인함.
    const submit = vi
      .spyOn(HTMLFormElement.prototype, "submit")
      .mockImplementation(() => {});
    const user = await setup([]);
    vi.mocked(payApi.post).mockResolvedValue({
      issuanceUrl: "https://pay.example/card",
    });

    await user.click(screen.getByRole("button", { name: "카드 추가" }));

    expect(payApi.post).toHaveBeenCalledWith(
      CARD_REGISTER_PATH,
      expect.objectContaining({ token: "t1" }),
    );
    expect(document.querySelector("form")?.action).toBe(
      "https://pay.example/card",
    );
    expect(submit).toHaveBeenCalledOnce();
    submit.mockRestore();
    document.querySelector("form")?.remove();
  });

  it("결제창 값을 받지 못하면 토스트로 알리고 이동하지 않는다", async () => {
    const user = await setup([]);
    vi.mocked(payApi.post).mockRejectedValue(new Error("fail"));

    await user.click(screen.getByRole("button", { name: "카드 추가" }));

    expect(toast.error).toHaveBeenCalledWith(
      "카드를 등록하지 못했습니다. 다시 시도해 주세요.",
    );
    expect(document.querySelector("form")).toBeNull();
  });

  it("카드가 없으면 카드 추가 칸만 보인다", async () => {
    await setup([]);
    expect(screen.getByRole("button", { name: "카드 추가" })).toBeVisible();
    expect(screen.queryByText("기본 카드")).toBeNull();
  });

  it("카드 1장이면 기본 카드와 카드 추가 칸을 보이고 기본 카드 메뉴에는 카드 삭제만 있다", async () => {
    const user = await setup([defaultCard]);
    expect(screen.getByText("기본 카드")).toBeVisible();
    expect(screen.getByRole("button", { name: "카드 추가" })).toBeVisible();

    await user.click(screen.getByRole("button", { name: /카드 메뉴/ }));

    expect(
      await screen.findByRole("menuitem", { name: "카드 삭제" }),
    ).toBeVisible();
    expect(
      screen.queryByRole("menuitem", { name: "결제 카드로 등록" }),
    ).toBeNull();
  });

  it("카드 2장이면 카드 추가 칸이 없고 기본 카드에는 메뉴가 없으며 여분 카드에만 삭제·결제 카드로 등록이 있다", async () => {
    const user = await setup([defaultCard, extraCard]);
    expect(screen.queryByRole("button", { name: "카드 추가" })).toBeNull();
    expect(screen.getAllByRole("button", { name: /카드 메뉴/ })).toHaveLength(
      1,
    );
    expect(screen.queryByRole("button", { name: DEFAULT_MENU })).toBeNull();

    await user.click(screen.getByRole("button", { name: EXTRA_MENU }));
    expect(
      await screen.findByRole("menuitem", { name: "카드 삭제" }),
    ).toBeVisible();
    expect(
      screen.getByRole("menuitem", { name: "결제 카드로 등록" }),
    ).toBeVisible();
  });

  it("여분 카드 삭제는 확인 알럿 뒤 삭제 API를 부르고 목록은 그대로 두고 그 카드만 뺀다", async () => {
    const user = await setup([defaultCard, extraCard]);
    // 삭제 응답 전에 낙관적으로 바뀐 목록을 봄.
    vi.mocked(serverApiV3.delete).mockReturnValue(new Promise(() => {}));
    await user.click(screen.getByRole("button", { name: EXTRA_MENU }));
    await user.click(
      await screen.findByRole("menuitem", { name: "카드 삭제" }),
    );
    expect(
      await screen.findByRole("alertdialog", { name: "카드 삭제" }),
    ).toHaveTextContent(
      "신한카드 5678-12**-****-***9 카드를 삭제하시겠습니까?",
    );
    await user.click(screen.getByRole("button", { name: "삭제" }));

    expect(serverApiV3.delete).toHaveBeenCalledWith(`${CARDS_PATH}/card-2`);
    expect(screen.queryByText(extraCard.maskedNumber)).toBeNull();
    expect(screen.getByText(defaultCard.maskedNumber)).toBeVisible();
  });

  it("마지막 카드(기본 카드)를 삭제하면 카드가 하나도 없는 목록으로 먼저 바뀐다", async () => {
    const user = await setup([defaultCard]);
    vi.mocked(serverApiV3.delete).mockReturnValue(new Promise(() => {}));
    await user.click(screen.getByRole("button", { name: /카드 메뉴/ }));
    await user.click(
      await screen.findByRole("menuitem", { name: "카드 삭제" }),
    );
    await user.click(await screen.findByRole("button", { name: "삭제" }));

    expect(serverApiV3.delete).toHaveBeenCalledWith(`${CARDS_PATH}/card-1`);
    expect(screen.queryByText("기본 카드")).toBeNull();
    expect(screen.getByRole("button", { name: "카드 추가" })).toBeVisible();
  });

  it.each(["active", "paymentFailed"] as const)(
    "%s 구독이 있으면 한 장뿐인 기본 카드에도 삭제 메뉴가 없다",
    async (status) => {
      await setup([defaultCard], [subscription(status)]);
      expect(screen.queryByRole("button", { name: /카드 메뉴/ })).toBeNull();
    },
  );

  it("해지 예정 구독만 있으면 삭제 메뉴를 보이고 서버가 거절하면 이유를 토스트로 알린다", async () => {
    const user = await setup([defaultCard], [subscription("cancelScheduled")]);
    vi.mocked(serverApiV3.delete).mockRejectedValue(
      new ApiError(409, { result: false, reason: "DEFAULT_CARD_IN_USE" }),
    );
    await user.click(screen.getByRole("button", { name: DEFAULT_MENU }));
    await user.click(
      await screen.findByRole("menuitem", { name: "카드 삭제" }),
    );
    await user.click(await screen.findByRole("button", { name: "삭제" }));
    await vi.waitFor(() =>
      expect(toast.error).toHaveBeenCalledWith(
        expect.stringContaining("기본 카드는 삭제할 수 없습니다"),
      ),
    );
  });

  it("구독 목록 읽기에 실패했으면 삭제 메뉴를 보이고 서버 판단에 맡긴다", async () => {
    await setup([defaultCard], new Error("fail"));
    expect(screen.getByRole("button", { name: DEFAULT_MENU })).toBeVisible();
  });

  it("구독 목록을 읽는 중에는 한 장뿐인 기본 카드의 삭제 메뉴가 보이지 않는다", async () => {
    await setup([defaultCard], new Promise(() => {}));
    expect(screen.queryByRole("button", { name: /카드 메뉴/ })).toBeNull();
  });

  it("결제 카드로 등록은 변경 API 뒤 완료 알럿을 연다", async () => {
    const user = await setup([defaultCard, extraCard]);
    await user.click(screen.getByRole("button", { name: EXTRA_MENU }));
    await user.click(
      await screen.findByRole("menuitem", { name: "결제 카드로 등록" }),
    );
    await screen.findByRole("alertdialog", { name: "결제카드 변경" });
    await user.click(screen.getByRole("button", { name: "확인" }));
    expect(serverApiV3.put).toHaveBeenCalledWith(
      `${CARDS_PATH}/card-2/default`,
    );
    expect(
      await screen.findByRole("alertdialog", { name: "결제카드 변경 완료" }),
    ).toBeVisible();
  });
});
