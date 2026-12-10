import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router";
import { toast } from "sonner";
import useSWR, { SWRConfig } from "swr";

import { campaignDetailKey } from "@/entities/campaign";
import { ApiError, serverApi, serverApiV3 } from "@/shared/api";

import { DeliveryStep } from "./DeliveryStep";

import type { ReactNode } from "react";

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
  deliveryRequests.length = 0;
  shouldDeliveryFail = false;
  vi.mocked(serverApiV3.get)
    .mockReset()
    .mockImplementation(((path: string, config: unknown) => {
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
      return Promise.reject(new Error(`unmocked ${path}`));
    }) as never);
  vi.mocked(serverApi.get)
    .mockReset()
    .mockResolvedValue([
      { idx: 1, name: "CJ대한통운" },
      { idx: 2, name: "우체국택배" },
    ]);
  vi.mocked(serverApiV3.put).mockReset().mockResolvedValue(DETAIL);
  vi.mocked(serverApiV3.post).mockReset();
  vi.mocked(serverApiV3.download).mockReset();
  vi.mocked(toast).mockClear();
  vi.mocked(toast.error).mockClear();
});

afterEach(() => vi.unstubAllGlobals());

/** jsdom에는 matchMedia가 없어 기본은 MO 배치. 화면 폭을 흉내 냄. */
function stubScreenWidth(width: number) {
  vi.stubGlobal("matchMedia", (query: string) => ({
    matches: width >= Number(/min-width: (\d+)px/.exec(query)?.[1] ?? Infinity),
    addEventListener: () => {},
    removeEventListener: () => {},
  }));
}

function renderStep({
  isReadOnly = false,
  isGroupBuy = false,
  hasOption = true,
  probe,
}: {
  isReadOnly?: boolean;
  isGroupBuy?: boolean;
  hasOption?: boolean;
  probe?: ReactNode;
} = {}) {
  render(
    <SWRConfig value={{ provider: () => new Map(), shouldRetryOnError: false }}>
      <MemoryRouter initialEntries={["/"]}>
        <DeliveryStep
          campaignIdx={20}
          isReadOnly={isReadOnly}
          isGroupBuy={isGroupBuy}
          hasOption={hasOption}
          renderMobileHeader={(actions) => actions}
        />
      </MemoryRouter>
      {probe}
    </SWRConfig>,
  );
}

describe("DeliveryStep", () => {
  it("PICK형 브랜드형은 제품 옵션을 보이지 않고 수량은 보인다", async () => {
    vi.mocked(serverApiV3.get).mockImplementation(((path: string) =>
      /\/delivery$/.test(path)
        ? Promise.resolve({
            list: [
              { ...deliveryRow(1, "NOT_SHIPPED", null), productOption: "블루" },
            ],
            hasMore: false,
          })
        : Promise.reject(new Error(`unmocked ${path}`))) as never);
    renderStep({ hasOption: false });

    expect(
      (await screen.findAllByText("반려다움 덴탈츄")).length,
    ).toBeGreaterThan(0);
    expect((await screen.findAllByText("1개")).length).toBeGreaterThan(0);
    expect(screen.queryByText("블루")).not.toBeInTheDocument();
  });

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
    renderStep();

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
    renderStep();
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
    const reads: number[] = [];

    // LNB의 배송 느낌표는 송장이 하나라도 있으면 꺼지므로 등록 뒤 상세를 다시 읽음.
    function DetailProbe() {
      useSWR(campaignDetailKey(20), () => reads.push(reads.length + 1));
      return null;
    }

    renderStep({ probe: <DetailProbe /> });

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
    await waitFor(() => expect(reads).toHaveLength(2));
  });

  it.each([
    { isGroupBuy: true, title: "협찬 제품 배송 관리", pageSizeCount: 0 },
    { isGroupBuy: false, title: "제품 배송 관리", pageSizeCount: 1 },
  ])(
    "TAB 제목과 개수 선택은 공구형 여부를 따른다(공구형 $isGroupBuy)",
    async ({ isGroupBuy, title, pageSizeCount }) => {
      stubScreenWidth(768);
      renderStep({ isGroupBuy });
      await screen.findAllByText("크리에이터2");

      expect(screen.getByRole("heading", { name: title })).toBeInTheDocument();
      expect(screen.queryAllByText("10개 보기")).toHaveLength(pageSizeCount);
      expect(
        screen.getByRole("button", { name: "전체 배송 명단" }),
      ).toBeInTheDocument();
    },
  );

  it.each([
    { width: 1440, backCount: 1 },
    { width: 768, backCount: 0 },
    { width: 360, backCount: 0 },
  ])(
    "송장 입력의 뒤로가기 버튼은 PC에만 있다(폭 $width)",
    async ({ width, backCount }) => {
      stubScreenWidth(width);
      const user = userEvent.setup();
      renderStep();

      await user.click(
        (
          await screen.findAllByRole("button", {
            name: "크리에이터1 상세 보기",
          })
        )[0] as HTMLElement,
      );
      await user.click(
        await screen.findByRole("button", { name: "송장 등록하기" }),
      );

      expect(
        screen.getByRole("button", { name: "송장 등록 완료" }),
      ).toBeInTheDocument();
      expect(
        screen.queryAllByRole("button", { name: "뒤로가기" }),
      ).toHaveLength(backCount);
    },
  );

  it("종료된 캠페인은 송장 버튼이 없다", async () => {
    const user = userEvent.setup();
    renderStep({ isReadOnly: true });

    await user.click(
      (
        await screen.findAllByRole("button", { name: "크리에이터1 상세 보기" })
      )[0] as HTMLElement,
    );
    await screen.findAllByText("정보 등록 필요");
    expect(screen.queryByRole("button", { name: "송장 등록하기" })).toBeNull();
  });
});
