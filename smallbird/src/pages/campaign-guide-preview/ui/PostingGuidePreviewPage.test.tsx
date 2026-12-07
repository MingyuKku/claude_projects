import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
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

const EXAMPLES = [
  {
    idx: 1,
    mediaType: "IMAGE",
    files: [
      { idx: 11, attachmentIdx: 101, url: "https://example.com/1.png" },
      { idx: 12, attachmentIdx: 102, url: "https://example.com/2.png" },
    ],
    title: "패키지 컷",
    comment: "패키지가 잘 보이게 찍어 주세요.",
    timecodes: [],
  },
  {
    idx: 2,
    mediaType: "VIDEO",
    files: [{ idx: 21, attachmentIdx: 201, url: "https://example.com/v.mp4" }],
    title: "시식 영상",
    comment: "먹는 장면을 담아 주세요.",
    timecodes: [],
  },
];

function mockPreview(guide: Partial<Record<keyof typeof GUIDE, unknown>> = {}) {
  vi.mocked(serverApiV3.get)
    .mockReset()
    .mockImplementation(((path: string) => {
      if (
        path === "/campaign/20/posting-guide/preview" ||
        path === "/campaign/20/posting-guide/public-preview"
      )
        return Promise.resolve({
          campaignName: "반려다움 부드러운 덴탈츄 프리미엄형 인스타그램 캠페인",
          campaignType: "제품발송형",
          progressPeriod: "2026.11.28~2026.12.28",
          campaignCode: "PB-00000000000020",
          brandName: "반려다움",
          brandImageUrl: null,
          guide: { ...GUIDE, ...guide },
        });
      return Promise.reject(new Error(`unmocked ${path}`));
    }) as never);
}

function renderPage(search = "") {
  render(
    <SWRConfig value={{ provider: () => new Map(), shouldRetryOnError: false }}>
      <MemoryRouter
        initialEntries={[`/campaign/20/progress/guide/preview${search}`]}
      >
        <Routes>
          <Route
            path="/campaign/:campaignIdx/progress/guide/preview"
            element={<PostingGuidePreviewPage />}
          />
        </Routes>
      </MemoryRouter>
    </SWRConfig>,
  );
}

beforeEach(() => mockPreview());

describe("PostingGuidePreviewPage", () => {
  it("미리보기는 저장한 가이드를 새 탭에서 보여 주고, 빈 선택 항목은 숨긴다", async () => {
    renderPage();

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

  it("이미지·영상 예시를 번호 카드로 보여 주고, 영상을 누르면 재생 창이 열린다", async () => {
    mockPreview({ contentGuide: null, examples: EXAMPLES });
    renderPage();

    expect(await screen.findByText("패키지 컷")).toBeInTheDocument();
    expect(
      screen.getByText("패키지가 잘 보이게 찍어 주세요."),
    ).toBeInTheDocument();
    expect(screen.getByText("시식 영상")).toBeInTheDocument();
    expect(screen.getByText("먹는 장면을 담아 주세요.")).toBeInTheDocument();
    // 번호는 이미지·영상 따로 1부터.
    expect(screen.getAllByText("예시 1")).toHaveLength(2);
    expect(screen.getByRole("img", { name: "이미지 2" })).toHaveAttribute(
      "src",
      "https://example.com/2.png",
    );
    // 개요를 안 썼어도 예시는 보이고, 빈 개요 자리에는 안내 문구.
    expect(screen.getByText("콘텐츠 개요를 입력하세요.")).toBeInTheDocument();

    await userEvent.click(screen.getByRole("button", { name: "영상 재생" }));
    expect(
      screen
        .getByRole("dialog", { name: "미리보기" })
        .querySelector("video[controls]"),
    ).toHaveAttribute("src", "https://example.com/v.mp4");
  });

  // 값 없는 token은 세션 확인·API 선택과 같이 광고주 미리보기로 봄.
  it.each(["", "?token="])(
    "미리보기(%s)에서 예시를 아직 안 넣었으면 안내 문구를 보여 준다",
    async (search) => {
      renderPage(search);

      expect(
        await screen.findByText("이미지 예시를 추가하세요."),
      ).toBeInTheDocument();
      expect(screen.getByText("영상 예시를 추가하세요.")).toBeInTheDocument();
    },
  );

  it("크리에이터가 token으로 열면 빈 칸은 작성 안내 대신 '-'로 보여 준다", async () => {
    mockPreview({ contentGuide: null, examples: [] });
    renderPage("?token=abc");

    await screen.findByText("예시 이미지/영상 첨부");
    for (const label of ["콘텐츠 개요", "이미지 예시", "영상 예시"]) {
      expect(screen.getByText(label).nextElementSibling).toHaveTextContent(
        /^-$/,
      );
    }
    expect(screen.queryByText(/추가하세요|입력하세요/)).not.toBeInTheDocument();
  });
});
