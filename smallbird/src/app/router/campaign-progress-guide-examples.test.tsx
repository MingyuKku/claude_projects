import { screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { toast } from "sonner";

import { ApiError, serverApiV3 } from "@/shared/api";

import { createFilledDetailResponse } from "./campaign-fixtures";
import { createCampaignServerFake } from "./campaign-server-fake";
import { mockV3Get, renderRoute, resetSession } from "./test-utils";

vi.mock("@/shared/api", async (importOriginal) => ({
  ...(await importOriginal<Record<string, unknown>>()),
  serverApi: { get: vi.fn(), post: vi.fn() },
  serverApiV3: {
    get: vi.fn(),
    post: vi.fn(),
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
  payment: { paidAmount: 11000, paidAt: "2026-11-16 10:00:00" },
};

const INFLUENCER = { gender: "FEMALE", ageGroups: ["AGE_20S"], topics: [] };

function guideResponse(examples: unknown[]) {
  return {
    idx: 1,
    campaignIdx: 20,
    creationMethod: "MANUAL",
    postingCount: 1,
    minPhotoCount: 2,
    minVideoCount: 1,
    photoType: null,
    videoType: null,
    requiredKeywords: ["수분크림"],
    requiredHashtags: ["초록숲"],
    notice: null,
    referenceUrls: [],
    contentGuide: "개요",
    examples,
    status: "DRAFT",
    aiGeneratedAt: null,
    confirmedAt: null,
    needsAttention: false,
  };
}

const IMAGE_CARD = {
  idx: 5,
  mediaType: "IMAGE",
  files: [
    { idx: 51, attachmentIdx: 1, url: "https://cdn.example/a.png" },
    { idx: 52, attachmentIdx: 2, url: "https://cdn.example/b.png" },
  ],
  title: null,
  comment: null,
  timecodes: [],
};

const VIDEO_CARD = {
  idx: 7,
  mediaType: "VIDEO",
  files: [{ idx: 71, attachmentIdx: 3, url: "https://cdn.example/v.mp4" }],
  title: "영상",
  comment: "설명",
  timecodes: [
    { idx: 9, timecode: "00:30", startTime: "00:20", endTime: "00:30" },
  ],
};

let guide: Record<string, unknown>;

// 20 인스타그램 · 21 유튜브
beforeEach(() => {
  resetSession(session);
  guide = guideResponse([IMAGE_CARD, VIDEO_CARD]);
  const fake = createCampaignServerFake();
  fake.seed(createFilledDetailResponse(20, { ...PAID, status: "IN_PROGRESS" }));
  fake.seed(
    createFilledDetailResponse(21, {
      ...PAID,
      status: "IN_PROGRESS",
      influencer: { ...INFLUENCER, platform: "YOUTUBE" },
    }),
  );
  mockV3Get((path, config) => {
    if (/\/posting-guide\/payment$/.test(path))
      return Promise.resolve({
        cost: 10000,
        totalAmount: 10000,
        paymentMethod: "빅버드 머니",
        balance: 0,
        shortfallAmount: 10000,
        alreadyPaid: false,
      });
    if (/\/posting-guide$/.test(path)) return Promise.resolve(guide);
    return fake.get(path, config);
  });
  vi.mocked(serverApiV3.post).mockReset();
  vi.mocked(serverApiV3.put).mockReset();
  vi.mocked(serverApiV3.delete).mockReset();
  vi.mocked(toast.error).mockClear();
});

async function openExamples(campaignIdx = 20) {
  const user = userEvent.setup();
  await renderRoute(`/campaign/${campaignIdx}/progress/guide`);
  await user.click(
    await screen.findByRole("tab", { name: "예시 이미지/영상 첨부" }),
  );
  return user;
}

describe("포스팅 가이드 예시 카드", () => {
  it("제목·코멘트가 빈 카드가 있으면 확정을 막고, 쓰고 벗어나면 카드만 저장한다", async () => {
    const filled = guideResponse([
      { ...IMAGE_CARD, title: "제목", comment: "코멘트" },
      VIDEO_CARD,
    ]);
    vi.mocked(serverApiV3.put).mockResolvedValue(filled);
    const user = await openExamples();

    const [confirmButton] = screen.getAllByRole("button", {
      name: "가이드 확정",
    });
    expect(confirmButton).toBeDisabled();

    await user.type(screen.getByLabelText(/이미지 제목/), "제목");
    await user.type(screen.getByLabelText(/이미지 코멘트/), "코멘트");
    await user.click(document.body);

    await waitFor(() =>
      expect(serverApiV3.put).toHaveBeenCalledWith(
        "/campaign/20/posting-guide/examples/files/5",
        { title: "제목", comment: "코멘트" },
      ),
    );
    await waitFor(() => expect(confirmButton).toBeEnabled());
    // 인스타그램 캠페인은 타임코드 입력이 없음.
    expect(screen.queryByText("타임코드 입력")).toBeNull();
  });

  it("이미지 예시 추가는 올린 파일들로 카드 하나를 만들고, 썸네일 삭제는 그 파일만 지운다", async () => {
    vi.mocked(serverApiV3.post).mockImplementation((path) => {
      if (path === "/campaign/files")
        return Promise.resolve({
          attachmentIdx: vi.mocked(serverApiV3.post).mock.calls.length,
          url: "https://cdn.example/new.png",
          mediaType: "IMAGE",
        });
      return Promise.resolve(
        guideResponse([IMAGE_CARD, VIDEO_CARD, { ...IMAGE_CARD, idx: 8 }]),
      );
    });
    vi.mocked(serverApiV3.delete).mockResolvedValue(
      guideResponse([VIDEO_CARD]),
    );
    const user = await openExamples();

    const addInput = [
      ...document.querySelectorAll<HTMLInputElement>('input[accept="image/*"]'),
    ].at(-1);
    await user.upload(addInput!, [
      new File(["a"], "a.png", { type: "image/png" }),
      new File(["b"], "b.png", { type: "image/png" }),
    ]);

    await waitFor(() =>
      expect(serverApiV3.post).toHaveBeenCalledWith(
        "/campaign/20/posting-guide/examples/files/8/files",
        { attachmentIdx: 2 },
      ),
    );
    expect(serverApiV3.post).toHaveBeenCalledWith(
      "/campaign/20/posting-guide/examples/files",
      { attachmentIdx: 1, mediaType: "IMAGE" },
    );

    await user.click(
      screen.getAllByRole("button", { name: "2번째 파일 삭제" })[0]!,
    );
    expect(serverApiV3.delete).toHaveBeenCalledWith(
      "/campaign/20/posting-guide/examples/files/5/files/52",
    );
  });

  it("유튜브 캠페인 영상은 구간을 추가하고, 끝이 시작보다 빠르면 막는다", async () => {
    vi.mocked(serverApiV3.post).mockResolvedValue(guide);
    vi.mocked(serverApiV3.delete).mockResolvedValue(guide);
    const user = await openExamples(21);

    expect(await screen.findByText("타임코드 입력")).toBeInTheDocument();
    const minutes = screen.getAllByLabelText("구간 시작 분");
    const seconds = screen.getAllByLabelText("구간 시작 초");
    const endSeconds = screen.getAllByLabelText("구간 종료 초");
    // 저장된 구간은 분:초로 채워짐.
    expect(seconds[1]).toHaveValue("20");

    await user.type(minutes[0]!, "1");
    await user.click(screen.getByRole("button", { name: "구간 추가" }));
    expect(screen.getByRole("alert")).toHaveTextContent(
      "구간 종료는 구간 시작보다 늦어야 합니다.",
    );
    expect(serverApiV3.post).not.toHaveBeenCalled();

    await user.clear(minutes[0]!);
    await user.type(seconds[0]!, "40");
    await user.type(endSeconds[0]!, "50");
    await user.click(screen.getByRole("button", { name: "구간 추가" }));
    expect(serverApiV3.post).toHaveBeenCalledWith(
      "/campaign/21/posting-guide/examples/files/7/timecode",
      { startTime: "00:40", timecode: "00:50" },
    );

    await user.click(screen.getByRole("button", { name: "구간 삭제" }));
    expect(serverApiV3.delete).toHaveBeenCalledWith(
      "/campaign/21/posting-guide/examples/files/7/timecode/9",
    );
  });

  it("저장에 실패하면 알리고 서버 값을 다시 읽는다", async () => {
    vi.mocked(serverApiV3.delete).mockRejectedValue(
      new ApiError(500, { result: false }),
    );
    const user = await openExamples();
    await user.click(
      screen.getAllByRole("button", { name: "1번째 예시 삭제" })[0]!,
    );
    await waitFor(() =>
      expect(toast.error).toHaveBeenCalledWith(
        "예시를 저장하지 못했습니다. 잠시 후 다시 시도해 주세요.",
      ),
    );
  });

  it("제목 저장이 실패하면 입력칸을 서버 값으로 되돌린다", async () => {
    vi.mocked(serverApiV3.put).mockRejectedValue(
      new ApiError(500, { result: false }),
    );
    const user = await openExamples();
    const title = screen.getByLabelText(/이미지 제목/);
    await user.type(title, "새 제목");
    await user.click(document.body);

    await waitFor(() => expect(title).toHaveValue(""));
    expect(toast.error).toHaveBeenCalled();
  });
});
