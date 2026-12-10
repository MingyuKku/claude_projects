import { render, screen, within } from "@testing-library/react";
import { MemoryRouter } from "react-router";
import { SWRConfig } from "swr";

import { serverApiV3 } from "@/shared/api";

import { ProgressStepNav } from "./ProgressStepNav";

import type { CampaignDetail, CampaignLnbMarks } from "@/entities/campaign";

vi.mock("@/shared/api", async (importOriginal) => ({
  ...(await importOriginal<Record<string, unknown>>()),
  serverApiV3: { get: vi.fn() },
}));

const WARNING = "처리가 필요한 단계";
const NOTICE = "확인하지 않은 새 포스팅";

beforeEach(() => {
  // 원고컨펌 부가서비스를 신청한 캠페인이라 원고 컨펌 단계가 메뉴에 보임.
  vi.mocked(serverApiV3.get)
    .mockReset()
    .mockResolvedValue({
      counts: { selectedCount: 0, inProgressCount: 0, approvedCount: 0 },
      list: [],
      hasMore: false,
      addOnApplied: true,
      needsAttention: false,
    } as never);
});

function renderNav(lnbMarks: CampaignLnbMarks) {
  const detail = {
    campaignIdx: 20,
    productType: "BRAND",
    draft: { info: { campaignType: "PRODUCT_DELIVERY" } },
    lnbMarks,
  } as CampaignDetail;
  render(
    <SWRConfig value={{ provider: () => new Map() }}>
      <MemoryRouter>
        <ProgressStepNav detail={detail} currentStep={null} size="md" />
      </MemoryRouter>
    </SWRConfig>,
  );
}

function stepButton(name: string) {
  return screen.getByRole("button", { name: new RegExp(name) });
}

describe("ProgressStepNav 느낌표", () => {
  it("서버가 켠 단계에만 빨간 느낌표를, 새 포스팅이 있으면 포스팅 확인에 파란 느낌표를 보인다", async () => {
    renderNav({
      warnings: {
        search: true,
        matching: false,
        manuscript: true,
        fulfillment: true,
      },
      hasNewPosting: true,
    });
    await screen.findByRole("button", { name: /원고 컨펌/ });

    for (const name of ["크리에이터 탐색", "제품 배송 관리", "원고 컨펌"]) {
      expect(within(stepButton(name)).getByRole("img")).toHaveAccessibleName(
        WARNING,
      );
    }
    expect(
      within(stepButton("포스팅 확인")).getByRole("img"),
    ).toHaveAccessibleName(NOTICE);
    for (const name of ["포스팅 가이드 작성", "크리에이터 매칭"]) {
      expect(within(stepButton(name)).queryByRole("img")).toBeNull();
    }
    expect(screen.getAllByRole("img", { name: WARNING })).toHaveLength(3);
    expect(screen.getAllByRole("img", { name: NOTICE })).toHaveLength(1);
  });

  it("모두 꺼져 있으면 느낌표가 없다", async () => {
    renderNav({
      warnings: {
        search: false,
        matching: false,
        manuscript: false,
        fulfillment: false,
      },
      hasNewPosting: false,
    });
    await screen.findByRole("button", { name: /원고 컨펌/ });

    expect(screen.queryAllByRole("img")).toHaveLength(0);
  });
});
