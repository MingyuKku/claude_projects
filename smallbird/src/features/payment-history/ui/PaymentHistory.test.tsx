import { act, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter, Route, Routes } from "react-router";
import { SWRConfig } from "swr";

import { serverApiV3 } from "@/shared/api";
import { resetListSync } from "@/shared/lib";

import { PaymentHistory } from "./PaymentHistory";

vi.mock("@/shared/api", () => ({
  serverApiV3: { get: vi.fn() },
  payApi: {},
}));

const PAYMENTS_PATH = "/mypage/subscription/payments";
const TABLET_UP_QUERY = "(min-width: 768px)";

// jsdom에는 matchMedia가 없어 기본은 MO 폭. TAB 폭은 tabletUp만 맞게 함.
function stubTabletWidth() {
  vi.stubGlobal("matchMedia", (query: string) => ({
    matches: query === TABLET_UP_QUERY,
    addEventListener: () => {},
    removeEventListener: () => {},
  }));
}

function renderHistory(initialEntry: string) {
  render(
    <SWRConfig
      value={{
        provider: () => new Map(),
        dedupingInterval: 0,
        shouldRetryOnError: false,
      }}
    >
      <MemoryRouter initialEntries={[initialEntry]}>
        <Routes>
          <Route path="/" element={<PaymentHistory />} />
        </Routes>
      </MemoryRouter>
    </SWRConfig>,
  );
  return userEvent.setup();
}

// 결제 내역 응답의 한 항목.
function record(id: number) {
  return {
    id: `pay-${id}`,
    paidAt: new Date(2026, 9, 28 - id).toISOString(),
    name: `상품 ${id}`,
    productType: null,
    billingPeriod: null,
    amount: 99999,
    method: "card",
    cardKind: "credit",
    status: "paid",
    receiptUrl: "https://example.com/receipt",
  };
}

function page(items: ReturnType<typeof record>[], totalCount = items.length) {
  return { totalCount, items };
}

/** 마지막 결제 내역 요청의 조건. */
function lastQuery() {
  const call = vi.mocked(serverApiV3.get).mock.lastCall;
  return (call?.[1] as { params?: unknown } | undefined)?.params;
}

async function setup(
  items: ReturnType<typeof record>[],
  initialEntry = "/",
  totalCount = items.length,
) {
  vi.mocked(serverApiV3.get)
    .mockReset()
    .mockResolvedValue(page(items, totalCount));
  const user = renderHistory(initialEntry);
  await settleRequests();
  return user;
}

/** 지금까지 보낸 요청의 응답을 화면에 반영함. */
async function settleRequests() {
  await act(async () => {
    await Promise.allSettled(
      vi.mocked(serverApiV3.get).mock.results.map(({ value }) => value),
    );
  });
}

describe("PaymentHistory (PC·TAB)", () => {
  beforeEach(stubTabletWidth);
  afterEach(() => vi.unstubAllGlobals());

  it("내역이 없으면 빈 상태를 보이고 쪽 이동을 숨긴다", async () => {
    await setup([]);
    expect(screen.getByText("구독 결제한 내역이 없습니다.")).toBeVisible();
    expect(
      screen.queryByRole("navigation", { name: "페이지 이동" }),
    ).toBeNull();
  });

  it("한 쪽에 10건만 보이고 쪽 이동이 있다", async () => {
    await setup(
      Array.from({ length: 10 }, (_, index) => record(index + 1)),
      "/",
      12,
    );
    expect(
      within(screen.getByRole("list", { name: "구독 결제 내역" })).getAllByRole(
        "listitem",
      ),
    ).toHaveLength(10);
    expect(
      screen.getByRole("navigation", { name: "페이지 이동" }),
    ).toBeVisible();
  });

  it("필터 결과가 없으면 필터 빈 상태 문구를 보인다", async () => {
    await setup([], "/?status=refunded");
    expect(
      screen.getByText("선택한 조건에 맞는 결과가 없습니다."),
    ).toBeVisible();
    expect(
      screen.queryByRole("navigation", { name: "페이지 이동" }),
    ).toBeNull();
  });

  it("쪽·필터를 서버 요청 조건으로 보낸다", async () => {
    await setup(
      [record(1)],
      "/?page=2&dateFrom=2026-10-01&dateTo=2026-10-31&method=card&status=paid",
      11,
    );
    expect(serverApiV3.get).toHaveBeenLastCalledWith(PAYMENTS_PATH, {
      params: expect.anything(),
    });
    expect(lastQuery()).toEqual({
      page: 2,
      size: 10,
      from: "2026-10-01",
      to: "2026-10-31",
      method: "card",
      status: "paid",
    });
  });

  it("주소의 개수(size)를 서버 요청에 쓴다", async () => {
    await setup([record(1)], "/?size=30");
    expect(lastQuery()).toEqual(expect.objectContaining({ size: 30 }));
  });

  it("선택지에 없는 개수(size)는 10으로 요청한다", async () => {
    await setup([record(1)], "/?size=7");
    expect(lastQuery()).toEqual(expect.objectContaining({ size: 10 }));
  });

  it("결제 내역 필터를 결제 주기와 상품 유형 조건으로 나눠 요청한다", async () => {
    await setup([record(1)], "/?item=yearly_pick");
    expect(lastQuery()).toEqual(
      expect.objectContaining({ billingPeriod: "yearly", productType: "pick" }),
    );
  });

  it("선택지에 없는 결제 내역 필터 값은 거르지 않는다", async () => {
    await setup([record(1)], "/?item=unknown");
    expect(lastQuery()).toEqual(
      expect.objectContaining({
        billingPeriod: undefined,
        productType: undefined,
      }),
    );
  });

  it("개수 버튼을 누를 때마다 10 → 20 → 30 → 10으로 돌며 그 개수로 다시 요청하고 1쪽으로 돌아간다", async () => {
    const user = await setup([record(1)], "/?page=2", 30);
    const button = () =>
      screen.getByRole("button", { name: /^한 번에 볼 개수/ });

    expect(button()).toHaveAccessibleName("한 번에 볼 개수, 10개 보기");
    await user.click(button());
    await vi.waitFor(() =>
      expect(lastQuery()).toEqual(
        expect.objectContaining({ page: 1, size: 20 }),
      ),
    );
    await user.click(button());
    await vi.waitFor(() =>
      expect(lastQuery()).toEqual(
        expect.objectContaining({ page: 1, size: 30 }),
      ),
    );
    await user.click(button());
    await vi.waitFor(() =>
      expect(lastQuery()).toEqual(
        expect.objectContaining({ page: 1, size: 10 }),
      ),
    );
  });

  it("거래명세서는 서버가 준 주소를 새 창으로 연다", async () => {
    const open = vi.spyOn(window, "open").mockReturnValue(null);
    const user = await setup([record(1)]);
    await user.click(screen.getByRole("button", { name: "거래명세서" }));

    expect(open).toHaveBeenCalledWith(
      "https://example.com/receipt",
      "_blank",
      "noopener,noreferrer",
    );
    open.mockRestore();
  });
});

// 화면 아래 표식이 보이는 것을 흉내 냄. 관찰자는 쪽마다 새로 만들어지므로 가장 최근 것만 깨움.
const observers: Array<{
  callback: IntersectionObserverCallback;
  isLive: boolean;
}> = [];
class FakeIntersectionObserver {
  private readonly entry: {
    callback: IntersectionObserverCallback;
    isLive: boolean;
  };
  constructor(callback: IntersectionObserverCallback) {
    this.entry = { callback, isLive: true };
    observers.push(this.entry);
  }
  observe() {}
  unobserve() {}
  disconnect() {
    this.entry.isLive = false;
  }
}

async function reachBottom() {
  const live = observers.filter((observer) => observer.isLive).at(-1);
  if (!live) throw new Error("살아 있는 표식이 없다");
  await act(async () => {
    live.callback(
      [{ isIntersecting: true } as IntersectionObserverEntry],
      {} as IntersectionObserver,
    );
    await Promise.resolve();
  });
}

describe("PaymentHistory (MO)", () => {
  beforeEach(() => {
    resetListSync();
    observers.length = 0;
    vi.stubGlobal("IntersectionObserver", FakeIntersectionObserver);
  });
  afterEach(() => vi.unstubAllGlobals());

  it("쪽 나눔 목록은 읽지 않고, 주소의 쪽을 빼고 조건을 보내 이어 읽는다", async () => {
    await setup([record(1), record(2)], "/?page=2&size=20&status=paid", 12);

    expect(serverApiV3.get).toHaveBeenCalledOnce();
    expect(lastQuery()).toEqual(
      expect.objectContaining({ page: 1, size: 20, status: "paid" }),
    );
    expect(
      within(screen.getByRole("list", { name: "구독 결제 내역" })).getAllByRole(
        "listitem",
      ),
    ).toHaveLength(2);
    expect(
      screen.queryByRole("navigation", { name: "페이지 이동" }),
    ).toBeNull();
  });

  it("내역이 없으면 빈 상태를 보인다", async () => {
    await setup([]);
    expect(screen.getByText("구독 결제한 내역이 없습니다.")).toBeVisible();
  });

  it("이어 읽기에 실패하면 먼저 읽은 목록을 두고 다시 시도 버튼으로 다시 읽는다", async () => {
    const user = await setup([record(1)], "/", 12);
    vi.mocked(serverApiV3.get).mockRejectedValueOnce(new Error("fail"));

    await reachBottom();
    await settleRequests();

    expect(screen.getByRole("list", { name: "구독 결제 내역" })).toBeVisible();
    vi.mocked(serverApiV3.get).mockClear();
    await user.click(screen.getByRole("button", { name: "다시 시도" }));
    // 읽어 둔 쪽과 실패한 쪽을 처음부터 다시 읽음.
    await vi.waitFor(() =>
      expect(
        vi
          .mocked(serverApiV3.get)
          .mock.calls.map(([, options]) => options?.params?.page),
      ).toEqual([1, 2]),
    );
  });
});
