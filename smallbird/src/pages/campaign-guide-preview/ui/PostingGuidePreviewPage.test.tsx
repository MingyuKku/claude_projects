import { render, screen } from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router";
import { SWRConfig } from "swr";

import { serverApiV3 } from "@/shared/api";

import { PostingGuidePreviewPage } from "./PostingGuidePreviewPage";

vi.mock("@/shared/api", async (importOriginal) => ({
  ...(await importOriginal<Record<string, unknown>>()),
  serverApiV3: { get: vi.fn() },
}));

const GUIDE = {
  idx: 1,
  campaignIdx: 20,
  creationMethod: "MANUAL",
  postingCount: 1,
  minPhotoCount: 2,
  minVideoCount: 1,
  photoType: "REQUIRED",
  videoType: null,
  requiredKeywords: ["수분크림"],
  requiredHashtags: ["초록숲"],
  notice: null,
  referenceUrls: ["https://example.com/a"],
  contentGuide: "반려견이 먹는 모습을 담아 주세요.",
  examples: [],
  status: "DRAFT",
  aiGeneratedAt: null,
  confirmedAt: null,
  needsAttention: true,
};

beforeEach(() => {
  vi.mocked(serverApiV3.get)
    .mockReset()
    .mockImplementation(((path: string) => {
      if (path === "/campaign/20/posting-guide/preview")
        return Promise.resolve({
          campaignName: "반려다움 부드러운 덴탈츄 프리미엄형 인스타그램 캠페인",
          campaignType: "제품발송형",
          progressPeriod: "2026.11.28~2026.12.28",
          campaignCode: "PB-00000000000020",
          brandName: "반려다움",
          brandImageUrl: null,
          guide: GUIDE,
        });
      return Promise.reject(new Error(`unmocked ${path}`));
    }) as never);
});

describe("PostingGuidePreviewPage", () => {
  it("미리보기는 저장한 가이드를 새 탭에서 보여 주고, 빈 선택 항목은 숨긴다", async () => {
    render(
      <SWRConfig
        value={{ provider: () => new Map(), shouldRetryOnError: false }}
      >
        <MemoryRouter initialEntries={["/campaign/20/progress/guide/preview"]}>
          <Routes>
            <Route
              path="/campaign/:campaignIdx/progress/guide/preview"
              element={<PostingGuidePreviewPage />}
            />
          </Routes>
        </MemoryRouter>
      </SWRConfig>,
    );

    expect(
      await screen.findByText(
        "반려다움 부드러운 덴탈츄 프리미엄형 인스타그램 캠페인",
      ),
    ).toBeInTheDocument();
    expect(screen.getByText("2026.11.28 - 2026.12.28")).toBeInTheDocument();
    expect(screen.getByText("수분크림")).toBeInTheDocument();
    expect(
      screen.getByRole("link", { name: "https://example.com/a" }),
    ).toHaveAttribute("target", "_blank");
    expect(
      screen.getByText("반려견이 먹는 모습을 담아 주세요."),
    ).toBeInTheDocument();
    // 유의사항이 비어 있어 행이 없음.
    expect(screen.queryByText("유의사항")).not.toBeInTheDocument();
  });
});
