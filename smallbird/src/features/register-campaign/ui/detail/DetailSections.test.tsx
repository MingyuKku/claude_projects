import { render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router";

import { fetchCampaignDetail } from "@/entities/campaign";
import { serverApiV3 } from "@/shared/api";

import { DetailSections } from "./DetailSections";

import type * as SharedApi from "@/shared/api";

vi.mock("@/shared/api", async (importOriginal) => ({
  ...(await importOriginal<typeof SharedApi>()),
  serverApiV3: { get: vi.fn() },
}));

function createResponse(serviceType: "PICK" | "RECRUIT") {
  return {
    campaignIdx: 1,
    serviceType,
    productType: "BRAND",
    status: "IN_PROGRESS",
    demo: false,
    demoCompleted: false,
    info: {
      campaignCode: "PB-00000000000001",
      name: "캠페인",
      brandIdx: null,
      brandName: "브랜드",
      brandLogoUrl: null,
      campaignType: null,
      startDate: "2026-12-08",
      endDate: "2027-02-06",
    },
    product: {},
    influencer: { platform: null, gender: null, ageGroups: [], topics: [] },
    groupBuyingConditions: null,
    addOns: [],
    intro: {},
    conditions: {},
  };
}

async function renderPeriod(serviceType: "PICK" | "RECRUIT") {
  vi.mocked(serverApiV3.get).mockResolvedValue(createResponse(serviceType));
  const detail = await fetchCampaignDetail(1);
  render(
    <MemoryRouter>
      <DetailSections detail={detail} isNumbered={false} />
    </MemoryRouter>,
  );
}

describe("DetailSections 진행 기간", () => {
  it("픽형은 시작일자만 보이고 뒤에 ~를 붙인다", async () => {
    await renderPeriod("PICK");

    expect(screen.getByText("2026.12.08 ~")).toBeInTheDocument();
    expect(screen.queryByText(/2027\.02\.06/)).not.toBeInTheDocument();
  });

  it("모집형은 시작일자와 종료일자를 모두 보인다", async () => {
    await renderPeriod("RECRUIT");

    expect(screen.getByText("2026.12.08 - 2027.02.06")).toBeInTheDocument();
  });
});
