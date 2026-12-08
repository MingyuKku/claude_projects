import { render, screen, within } from "@testing-library/react";
import { MemoryRouter } from "react-router";
import { SWRConfig } from "swr";

import { serverApiV3 } from "@/shared/api";

import { VisitStep } from "./VisitStep";

vi.mock("@/shared/api", async (importOriginal) => ({
  ...(await importOriginal<Record<string, unknown>>()),
  serverApiV3: { get: vi.fn() },
}));

beforeEach(() => {
  vi.mocked(serverApiV3.get)
    .mockReset()
    .mockImplementation(((path: string) => {
      if (path === "/campaign/21/store-visit")
        return Promise.resolve({
          list: [
            {
              proposalIdx: 7,
              platformIdx: 1,
              platformId: "visitor",
              nickname: "방문자",
              profileImageUrl: null,
              productName: "체험권",
              productOption: "평일 저녁",
              quantity: "1회",
              scheduledDate: "2026-12-01",
              visitedAt: null,
              visitStatus: "SCHEDULED",
            },
          ],
          hasMore: false,
        });
      return Promise.reject(new Error(`unmocked ${path}`));
    }) as never);
});

function renderStep({ hasQuantity = true } = {}) {
  render(
    <SWRConfig value={{ provider: () => new Map(), shouldRetryOnError: false }}>
      <MemoryRouter initialEntries={["/"]}>
        <VisitStep
          campaignIdx={21}
          hasQuantity={hasQuantity}
          renderMobileHeader={(actions) => actions}
        />
      </MemoryRouter>
    </SWRConfig>,
  );
}

describe("VisitStep", () => {
  it("PICK형 브랜드형은 수량 칸과 제품 옵션을 보이지 않는다", async () => {
    renderStep({ hasQuantity: false });

    const list = (
      await screen.findAllByLabelText("매장 방문 목록")
    )[0] as HTMLElement;
    expect(within(list).getByText("체험권")).toBeInTheDocument();
    expect(within(list).queryByText("수량")).not.toBeInTheDocument();
    expect(within(list).queryByText("1회")).not.toBeInTheDocument();
    expect(within(list).queryByText("평일 저녁")).not.toBeInTheDocument();
  });

  it("그 밖의 유형은 수량과 제품 옵션을 보인다", async () => {
    renderStep();

    const list = (
      await screen.findAllByLabelText("매장 방문 목록")
    )[0] as HTMLElement;
    expect(within(list).getByText("1회")).toBeInTheDocument();
    expect(within(list).getByText("평일 저녁")).toBeInTheDocument();
  });

  it("방문 예정 줄은 예정일을 보인다", async () => {
    render(
      <SWRConfig
        value={{ provider: () => new Map(), shouldRetryOnError: false }}
      >
        <MemoryRouter initialEntries={["/"]}>
          <VisitStep
            campaignIdx={21}
            hasQuantity
            renderMobileHeader={(actions) => actions}
          />
        </MemoryRouter>
      </SWRConfig>,
    );

    const list = (
      await screen.findAllByLabelText("매장 방문 목록")
    )[0] as HTMLElement;
    expect(within(list).getByText("방문 예정")).toBeInTheDocument();
    expect(within(list).getByText("2026-12-01")).toBeInTheDocument();
  });
});
