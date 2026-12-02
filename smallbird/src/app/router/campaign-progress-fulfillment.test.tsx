import { screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { toast } from "sonner";

import { ApiError, serverApi, serverApiV3 } from "@/shared/api";

import { createFilledDetailResponse } from "./campaign-fixtures";
import { createCampaignServerFake } from "./campaign-server-fake";
import { mockV3Get, renderRoute, resetSession } from "./test-utils";

vi.mock("@/shared/api", async (importOriginal) => ({
  ...(await importOriginal<Record<string, unknown>>()),
  serverApi: { get: vi.fn(), post: vi.fn() },
  serverApiV3: {
    get: vi.fn(),
    post: vi.fn(),
    download: vi.fn(),
    put: vi.fn(),
    delete: vi.fn(),
  },
}));

vi.mock("sonner", async (importOriginal) => ({
  ...(await importOriginal<Record<string, unknown>>()),
  toast: Object.assign(vi.fn(), { error: vi.fn(), dismiss: vi.fn() }),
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
  payment: { paidAmount: 0, paidAt: "2026-11-27 10:00:00" },
};

function deliveryRow(idx: number, status: string, invoice: string | null) {
  return {
    proposalIdx: idx,
    platformIdx: 1,
    platformId: `handle${idx}`,
    nickname: `크리에이터${idx}`,
    profileImageUrl: null,
    productName: "반려다움 덴탈츄",
    productOption: null,
    quantity: "1개",
    deliveryCompany: invoice ? "CJ대한통운" : null,
    invoiceNumber: invoice,
    deliveryStatus: status,
  };
}

const DETAIL = {
  platformIdx: 1,
  platformId: "handle1",
  nickname: "크리에이터1",
  profileImageUrl: null,
  productName: "반려다움 덴탈츄",
  quantity: "1개",
  deliveryCompany: null,
  invoiceNumber: null,
  deliveryStatus: "NOT_SHIPPED",
  progressStage: 0,
};

const deliveryRequests: unknown[] = [];
let shouldDeliveryFail = false;

beforeEach(() => {
  // Radix Select가 쓰는데 jsdom에는 없음.
  Element.prototype.hasPointerCapture = () => false;
  Element.prototype.scrollIntoView = vi.fn();
  resetSession(session);
  deliveryRequests.length = 0;
  shouldDeliveryFail = false;
  const fake = createCampaignServerFake();
  fake.seed(createFilledDetailResponse(20, { ...PAID, status: "IN_PROGRESS" }));
  fake.seed(createFilledDetailResponse(23, { ...PAID, status: "ENDED" }));
  const base = createFilledDetailResponse(21, {
    ...PAID,
    status: "IN_PROGRESS",
  }) as { info: Record<string, unknown> };
  fake.seed(
    createFilledDetailResponse(21, {
      ...PAID,
      status: "IN_PROGRESS",
      info: { ...base.info, campaignType: "STORE_VISIT" },
    }),
  );
  mockV3Get((path, config) => {
    if (/\/delivery$/.test(path)) {
      deliveryRequests.push(config);
      if (shouldDeliveryFail)
        return Promise.reject(new ApiError(500, { result: false }));
      return Promise.resolve({
        list: [
          deliveryRow(1, "NOT_SHIPPED", null),
          deliveryRow(2, "IN_TRANSIT", "123"),
        ],
        hasMore: true,
        needsAttention: true,
      });
    }
    if (/\/delivery\/1$/.test(path)) return Promise.resolve(DETAIL);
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
  vi.mocked(serverApi.get).mockResolvedValue([
    { idx: 1, name: "CJ대한통운" },
    { idx: 2, name: "우체국택배" },
  ]);
  vi.mocked(serverApiV3.put).mockReset().mockResolvedValue(DETAIL);
  vi.mocked(toast).mockClear();
});

describe("제품 배송 관리", () => {
  it("첫 쪽을 읽고, 배송 명단을 내려받고 송장 엑셀을 올리면 결과를 알린 뒤 다시 읽는다", async () => {
    vi.mocked(serverApiV3.download).mockResolvedValue({
      blob: new Blob(["x"]),
      fileName: "배송명단.xlsx",
    });
    vi.mocked(serverApiV3.post).mockResolvedValue({
      successCount: 2,
      failCount: 1,
      failedProposals: [9],
    });
    URL.createObjectURL = vi.fn(() => "blob:x");
    URL.revokeObjectURL = vi.fn();
    const user = userEvent.setup();
    await renderRoute("/campaign/20/progress/delivery");

    expect((await screen.findAllByText("크리에이터2")).length).toBeGreaterThan(
      0,
    );
    expect(deliveryRequests[0]).toEqual({ params: { offset: 0, limit: 10 } });
    expect(screen.getAllByText("미발송").length).toBeGreaterThan(0);

    await user.click(screen.getByRole("button", { name: /배송 명단/ }));
    expect(serverApiV3.download).toHaveBeenCalledWith(
      "/campaign/20/delivery/export/recipients",
    );

    const before = deliveryRequests.length;
    await user.upload(
      screen.getByLabelText(/송장 업로드/, { selector: "input" }),
      new File(["x"], "invoices.xlsx"),
    );
    await waitFor(() =>
      expect(toast.error).toHaveBeenCalledWith("송장 2건 등록, 1건 실패"),
    );
    expect(serverApiV3.post).toHaveBeenCalledWith(
      "/campaign/20/delivery/import/invoices",
      expect.any(FormData),
    );
    await waitFor(() =>
      expect(deliveryRequests.length).toBeGreaterThan(before),
    );
  });

  it("조건을 바꾼 뒤 조회가 실패하면 이전 목록 대신 오류와 다시 시도를 보인다", async () => {
    const user = userEvent.setup();
    await renderRoute("/campaign/20/progress/delivery");
    await screen.findAllByText("크리에이터2");

    shouldDeliveryFail = true;
    await user.click(screen.getByRole("link", { name: "2쪽" }));

    expect(
      await screen.findByRole("button", { name: "다시 시도" }),
    ).toBeInTheDocument();
    expect(screen.queryByText("크리에이터2")).toBeNull();
  });

  it("상세에서 송장을 등록한다", async () => {
    const user = userEvent.setup();
    await renderRoute("/campaign/20/progress/delivery");

    await user.click(
      (
        await screen.findAllByRole("button", { name: "크리에이터1 상세 보기" })
      )[0] as HTMLElement,
    );
    expect(
      (await screen.findAllByText("정보 등록 필요", {}, { timeout: 3000 }))
        .length,
    ).toBe(2);
    await user.click(screen.getByRole("button", { name: "송장 등록하기" }));

    const submit = screen.getByRole("button", { name: "송장 등록 완료" });
    expect(submit).toBeDisabled();
    await user.click(screen.getByLabelText("택배사"));
    await user.click(await screen.findByRole("option", { name: "우체국택배" }));
    await user.type(screen.getByLabelText("송장 번호"), "6789012345");
    await user.click(submit);

    await waitFor(() =>
      expect(serverApiV3.put).toHaveBeenCalledWith(
        "/campaign/20/delivery/1/invoice",
        { deliveryCompany: "우체국택배", invoiceNumber: "6789012345" },
      ),
    );
    expect(toast).toHaveBeenCalledWith("송장을 등록했습니다.");
  });

  it("종료된 캠페인은 송장 버튼이 없다", async () => {
    const user = userEvent.setup();
    await renderRoute("/campaign/23/progress/delivery");

    await user.click(
      (
        await screen.findAllByRole("button", { name: "크리에이터1 상세 보기" })
      )[0] as HTMLElement,
    );
    await screen.findAllByText("정보 등록 필요");
    expect(screen.queryByRole("button", { name: "송장 등록하기" })).toBeNull();
  });
});

describe("매장 방문 관리", () => {
  it("방문 예정 줄은 예정일을 보인다", async () => {
    await renderRoute("/campaign/21/progress/visit");

    const list = (
      await screen.findAllByLabelText("매장 방문 목록")
    )[0] as HTMLElement;
    expect(within(list).getByText("방문 예정")).toBeInTheDocument();
    expect(within(list).getByText("2026-12-01")).toBeInTheDocument();
  });
});
