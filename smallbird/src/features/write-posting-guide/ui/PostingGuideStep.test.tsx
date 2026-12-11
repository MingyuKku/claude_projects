import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter, useLocation } from "react-router";
import { toast } from "sonner";
import { SWRConfig } from "swr";

import { ApiError, serverApiV3 } from "@/shared/api";
import { ROUTES } from "@/shared/config";

import { PostingGuideStep } from "./PostingGuideStep";

vi.mock("@/shared/api", async (importOriginal) => ({
  ...(await importOriginal<Record<string, unknown>>()),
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

function guideResponse(patch: Record<string, unknown> = {}) {
  return {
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
    referenceUrls: [],
    contentGuide: "반려견이 먹는 모습을 담아 주세요.",
    examples: [],
    status: "DRAFT",
    aiGeneratedAt: null,
    confirmedAt: null,
    needsAttention: true,
    ...patch,
  };
}

function guideWithExamples(examples: unknown[]) {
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

let guide: Record<string, unknown> | null;
let isAiPaid: boolean;
const onSkipped = vi.fn();

beforeEach(() => {
  guide = null;
  isAiPaid = false;
  onSkipped.mockReset();
  vi.mocked(serverApiV3.get)
    .mockReset()
    .mockImplementation(((path: string) => {
      if (/\/posting-guide\/payment$/.test(path))
        return Promise.resolve({
          cost: 10000,
          totalAmount: 10000,
          paymentMethod: "빅버드 머니",
          balance: 0,
          shortfallAmount: 10000,
          alreadyPaid: isAiPaid,
        });
      if (/\/posting-guide$/.test(path))
        return guide
          ? Promise.resolve(guide)
          : Promise.reject(new ApiError(404, { result: false }));
      return Promise.reject(new Error(`unmocked ${path}`));
    }) as never);
  vi.mocked(serverApiV3.post).mockReset();
  vi.mocked(serverApiV3.put).mockReset();
  vi.mocked(serverApiV3.delete).mockReset();
  vi.mocked(toast).mockClear();
  vi.mocked(toast.error).mockClear();
});

function LocationProbe() {
  return <output aria-label="현재 주소">{useLocation().pathname}</output>;
}

function renderStep({
  campaignIdx = 20,
  isReadOnly = false,
  platform = "INSTAGRAM",
}: { campaignIdx?: number; isReadOnly?: boolean; platform?: string } = {}) {
  render(
    <SWRConfig value={{ provider: () => new Map(), shouldRetryOnError: false }}>
      <MemoryRouter initialEntries={["/"]}>
        <LocationProbe />
        <PostingGuideStep
          campaignIdx={campaignIdx}
          isReadOnly={isReadOnly}
          platform={platform}
          onSkipped={onSkipped}
          renderMobileHeader={(actions) => actions}
        />
      </MemoryRouter>
    </SWRConfig>,
  );
}

describe("PostingGuideStep", () => {
  it("처음이면 직접 작성으로 시작해 필수 값을 채운 뒤 임시저장한다", async () => {
    const user = userEvent.setup();
    vi.mocked(serverApiV3.post).mockResolvedValue(guideResponse());
    vi.mocked(serverApiV3.put).mockResolvedValue(guideResponse());
    renderStep();

    const manual = await screen.findByRole("radio", { name: /직접 작성하기/ });
    expect(manual).toBeChecked();
    expect(screen.getAllByText("결제 필요")).not.toHaveLength(0);
    const [confirmButton] = screen.getAllByRole("button", {
      name: "가이드 확정",
    });
    expect(confirmButton).toBeDisabled();

    await user.type(screen.getByLabelText(/사진 수/), "2");
    await user.type(screen.getByLabelText(/영상 수/), "1");
    await user.type(screen.getByLabelText(/필수 키워드/), " #수분크림{Enter}");
    // 예시 탭의 콘텐츠 개요도 필수(*).
    expect(confirmButton).toBeDisabled();
    await user.click(
      screen.getByRole("tab", { name: "예시 이미지/영상 첨부" }),
    );
    await user.type(screen.getByLabelText(/콘텐츠 개요/), "사용 후기");
    expect(confirmButton).toBeEnabled();

    const [saveButton] = screen.getAllByRole("button", { name: "임시저장" });
    await user.click(saveButton as HTMLElement);

    await waitFor(() =>
      expect(toast).toHaveBeenCalledWith("임시 저장이 완료되었습니다."),
    );
    expect(serverApiV3.post).toHaveBeenCalledWith(
      "/campaign/20/posting-guide",
      { creationMethod: "MANUAL" },
    );
    expect(serverApiV3.put).toHaveBeenCalledWith(
      "/campaign/20/posting-guide/basic-condition",
      {
        postingCount: 1,
        minPhotoCount: 2,
        minVideoCount: 1,
        // 필수 키워드(해시태그) 한 칸의 값은 키워드에만 보내고 해시태그는 비움.
        requiredKeywords: ["수분크림"],
        requiredHashtags: null,
        notice: null,
        noticeDoc: null,
        noticeHtml: null,
        referenceUrls: [],
        photoType: null,
        videoType: null,
      },
    );
    expect(serverApiV3.put).toHaveBeenCalledWith(
      "/campaign/20/posting-guide/examples",
      { contentGuide: "사용 후기" },
    );
  });

  it.each(["YOUTUBE", "SHORTS", "TIKTOK", "REELS"])(
    "%s처럼 사진을 올릴 수 없는 플랫폼은 사진 수를 0으로 막고 0으로 저장한다",
    async (platform) => {
      const user = userEvent.setup();
      guide = guideResponse({ minPhotoCount: 3, photoType: "REQUIRED" });
      vi.mocked(serverApiV3.put).mockResolvedValue(guideResponse());
      renderStep({ platform });

      const photoCount = await screen.findByLabelText(/사진 수/);
      expect(photoCount).toHaveValue("0");
      expect(photoCount).toBeDisabled();

      const [saveButton] = screen.getAllByRole("button", { name: "임시저장" });
      await user.click(saveButton as HTMLElement);
      await waitFor(() =>
        expect(serverApiV3.put).toHaveBeenCalledWith(
          "/campaign/20/posting-guide/basic-condition",
          expect.objectContaining({ minPhotoCount: 0, photoType: null }),
        ),
      );
    },
  );

  it("저장된 필수 키워드와 필수 해시태그를 한 칸(필수 키워드(해시태그))에 합쳐 보인다", async () => {
    guide = guideResponse({
      requiredKeywords: ["수분크림", "초록숲"],
      requiredHashtags: ["초록숲", "보습"],
    });
    renderStep();

    expect(
      await screen.findByRole("button", { name: "수분크림 삭제" }),
    ).toBeInTheDocument();
    expect(screen.getAllByRole("button", { name: "초록숲 삭제" })).toHaveLength(
      1,
    );
    expect(
      screen.getByRole("button", { name: "보습 삭제" }),
    ).toBeInTheDocument();
    expect(screen.queryByLabelText(/필수 해시태그/)).toBeNull();
  });

  it("확정은 묻고 나서 저장·확정하고, 확정 뒤에는 고칠 수 없다", async () => {
    const user = userEvent.setup();
    guide = guideResponse();
    vi.mocked(serverApiV3.put).mockImplementation((path) =>
      Promise.resolve(
        guideResponse(
          path.endsWith("/confirm")
            ? { status: "CONFIRMED", confirmedAt: "2026-11-27T10:00:00" }
            : {},
        ),
      ),
    );
    renderStep();

    const [confirmButton] = await screen.findAllByRole("button", {
      name: "가이드 확정",
    });
    await user.click(confirmButton as HTMLElement);
    const dialog = await screen.findByRole("alertdialog");
    expect(
      within(dialog).getByText("포스팅 가이드 등록 완료"),
    ).toBeInTheDocument();
    await user.click(within(dialog).getByRole("button", { name: "확인" }));

    await waitFor(() =>
      expect(serverApiV3.put).toHaveBeenCalledWith(
        "/campaign/20/posting-guide/confirm",
      ),
    );
    // 이미 있는 가이드라 다시 만들지 않고, 받은 사진·영상 필수 여부는 그대로 돌려 보냄.
    expect(serverApiV3.post).not.toHaveBeenCalled();
    expect(serverApiV3.put).toHaveBeenCalledWith(
      "/campaign/20/posting-guide/basic-condition",
      expect.objectContaining({ photoType: "REQUIRED" }),
    );
    await waitFor(() =>
      expect(screen.getByLabelText(/사진 수/)).toBeDisabled(),
    );
  });

  it("서버 방식과 다른 카드로 저장하면 방식을 먼저 바꾼다", async () => {
    const user = userEvent.setup();
    guide = guideResponse({ creationMethod: "AI" });
    vi.mocked(serverApiV3.post).mockResolvedValue(guideResponse());
    vi.mocked(serverApiV3.put).mockResolvedValue(guideResponse());
    renderStep();

    expect(
      await screen.findByRole("radio", { name: /AI 포스팅 가이드 작성/ }),
    ).toBeChecked();
    await user.click(screen.getByRole("radio", { name: /직접 작성하기/ }));
    const [saveButton] = screen.getAllByRole("button", { name: "임시저장" });
    await user.click(saveButton as HTMLElement);

    await waitFor(() =>
      expect(serverApiV3.put).toHaveBeenCalledWith(
        "/campaign/20/posting-guide/basic-condition",
        expect.anything(),
      ),
    );
    expect(serverApiV3.post).toHaveBeenCalledWith(
      "/campaign/20/posting-guide",
      { creationMethod: "MANUAL" },
    );
  });

  it("AI를 결제했으면 AI로 시작하고, 생성하기는 준비 중이다", async () => {
    const user = userEvent.setup();
    isAiPaid = true;
    renderStep();

    expect(
      await screen.findByRole("radio", { name: /AI 포스팅 가이드 작성/ }),
    ).toBeChecked();
    const [generateButton] = screen.getAllByRole("button", {
      name: "AI 포스팅 가이드 생성하기",
    });
    await user.click(generateButton as HTMLElement);

    expect(toast).toHaveBeenCalledWith("준비 중인 기능입니다.");
    expect(serverApiV3.post).not.toHaveBeenCalled();
  });

  it("AI를 결제하지 않았으면 AI를 골라도 방식을 바꾸지 않고 결제 안내를 띄운다", async () => {
    const user = userEvent.setup();
    renderStep();

    await user.click(
      await screen.findByRole("radio", { name: /AI 포스팅 가이드 작성/ }),
    );

    expect(
      await screen.findByRole("alertdialog", {
        name: "AI 포스팅 가이드 결제 안내",
      }),
    ).toBeInTheDocument();
    // 알럿이 열려 있으면 뒤쪽 화면이 aria-hidden이라 숨김 요소까지 찾음
    expect(
      screen.getByRole("radio", { name: /직접 작성하기/, hidden: true }),
    ).toBeChecked();
  });

  it("결제 안내에서 취소하면 그 자리에 머문다", async () => {
    const user = userEvent.setup();
    renderStep();
    await user.click(
      await screen.findByRole("radio", { name: /AI 포스팅 가이드 작성/ }),
    );

    const dialog = await screen.findByRole("alertdialog");
    await user.click(within(dialog).getByRole("button", { name: "취소" }));

    await waitFor(() =>
      expect(screen.queryByRole("alertdialog")).not.toBeInTheDocument(),
    );
    expect(screen.getByLabelText("현재 주소")).toHaveTextContent("/");
    expect(screen.getByRole("radio", { name: /직접 작성하기/ })).toBeChecked();
  });

  it("결제 안내에서 확인하면 구독 페이지로 이동한다", async () => {
    const user = userEvent.setup();
    renderStep();
    await user.click(
      await screen.findByRole("radio", { name: /AI 포스팅 가이드 작성/ }),
    );

    const dialog = await screen.findByRole("alertdialog");
    await user.click(within(dialog).getByRole("button", { name: "확인" }));

    expect(await screen.findByLabelText("현재 주소")).toHaveTextContent(
      ROUTES.mypageSubscribe,
    );
  });

  it("AI를 결제했으면 직접 작성에서 AI로 바꿀 때 안내 없이 바뀐다", async () => {
    const user = userEvent.setup();
    isAiPaid = true;
    guide = guideResponse({ creationMethod: "MANUAL" });
    renderStep();
    await user.click(
      await screen.findByRole("radio", { name: /AI 포스팅 가이드 작성/ }),
    );

    expect(screen.queryByRole("alertdialog")).not.toBeInTheDocument();
    expect(
      screen.getByRole("radio", { name: /AI 포스팅 가이드 작성/ }),
    ).toBeChecked();
  });

  it("종료된 캠페인은 조회만 한다", async () => {
    guide = guideResponse();
    renderStep({ campaignIdx: 23, isReadOnly: true });

    expect(await screen.findByLabelText(/사진 수/)).toBeDisabled();
    for (const button of screen.getAllByRole("button", { name: "임시저장" }))
      expect(button).toBeDisabled();
  });

  it("건너뛰기를 확인하면 건너뛰기 API를 부르고 다음 단계로 보낸다", async () => {
    const user = userEvent.setup();
    vi.mocked(serverApiV3.post).mockResolvedValue(
      guideResponse({ status: "SKIPPED", needsAttention: false }),
    );
    renderStep();

    const [skipButton] = await screen.findAllByRole("button", {
      name: "건너뛰기",
    });
    await user.click(skipButton as HTMLElement);
    const dialog = await screen.findByRole("alertdialog");
    await user.click(within(dialog).getByRole("button", { name: "건너뛰기" }));

    await waitFor(() => expect(onSkipped).toHaveBeenCalledTimes(1));
    expect(serverApiV3.post).toHaveBeenCalledWith(
      "/campaign/20/posting-guide/skip",
    );
  });
});

describe("PostingGuideStep 예시 카드", () => {
  beforeEach(() => {
    guide = guideWithExamples([IMAGE_CARD, VIDEO_CARD]);
  });

  async function openExamples(campaignIdx = 20) {
    const user = userEvent.setup();
    renderStep({
      platform: campaignIdx === 21 ? "YOUTUBE" : "INSTAGRAM",
      campaignIdx,
    });
    await user.click(
      await screen.findByRole("tab", { name: "예시 이미지/영상 첨부" }),
    );
    return user;
  }

  it("카드 제목·코멘트는 써도 바로 보내지 않고, 빈 카드가 있으면 확정을 막는다", async () => {
    const user = await openExamples();

    const [confirmButton] = screen.getAllByRole("button", {
      name: "가이드 확정",
    });
    expect(confirmButton).toBeDisabled();

    await user.type(screen.getByLabelText(/이미지 제목/), "제목");
    await user.type(screen.getByLabelText(/이미지 코멘트/), "코멘트");
    await user.click(document.body);

    expect(confirmButton).toBeEnabled();
    expect(serverApiV3.put).not.toHaveBeenCalled();
    // 인스타그램 캠페인은 타임코드 입력이 없음.
    expect(screen.queryByText("타임코드 입력")).toBeNull();
  });

  it("카드 안 추가하기로 고른 이미지는 가지고 있다가, 임시저장 때 제목·코멘트와 함께 보낸 뒤 기본 조건을 저장한다", async () => {
    URL.createObjectURL = vi.fn(() => "blob:new");
    URL.revokeObjectURL = vi.fn();
    vi.mocked(serverApiV3.post).mockImplementation(((path: string) =>
      Promise.resolve(
        path === "/campaign/files"
          ? {
              attachmentIdx: 30,
              url: "https://cdn.example/new.png",
              mediaType: "IMAGE",
            }
          : guide,
      )) as never);
    vi.mocked(serverApiV3.put).mockResolvedValue(guide);
    const user = await openExamples();

    await user.type(screen.getByLabelText(/이미지 제목/), "제목");
    const [cardInput] = document.querySelectorAll<HTMLInputElement>(
      'input[accept="image/*"]',
    );
    await user.upload(
      cardInput!,
      new File(["c"], "c.png", { type: "image/png" }),
    );
    await user.click(document.body);

    expect(
      await screen.findByRole("img", { name: "3번째 파일" }),
    ).toHaveAttribute("src", "blob:new");
    expect(serverApiV3.post).not.toHaveBeenCalled();
    expect(serverApiV3.put).not.toHaveBeenCalled();

    const [saveButton] = screen.getAllByRole("button", { name: "임시저장" });
    await user.click(saveButton as HTMLElement);

    await waitFor(() =>
      expect(serverApiV3.put).toHaveBeenCalledWith(
        "/campaign/20/posting-guide/basic-condition",
        expect.anything(),
      ),
    );
    expect(serverApiV3.post).toHaveBeenCalledWith(
      "/campaign/20/posting-guide/examples/files/5/files",
      { attachmentIdx: 30 },
    );
    expect(serverApiV3.put).toHaveBeenCalledWith(
      "/campaign/20/posting-guide/examples/files/5",
      { title: "제목", comment: "" },
    );
    const paths = vi.mocked(serverApiV3.put).mock.calls.map(([path]) => path);
    expect(
      paths.indexOf("/campaign/20/posting-guide/examples/files/5"),
    ).toBeLessThan(paths.indexOf("/campaign/20/posting-guide/basic-condition"));
  });

  it("확정할 때도 쓰던 카드 내용을 먼저 보낸다", async () => {
    vi.mocked(serverApiV3.put).mockResolvedValue(guide);
    const user = await openExamples();

    await user.type(screen.getByLabelText(/이미지 제목/), "제목");
    await user.type(screen.getByLabelText(/이미지 코멘트/), "코멘트");
    const [confirmButton] = screen.getAllByRole("button", {
      name: "가이드 확정",
    });
    await user.click(confirmButton as HTMLElement);
    await user.click(
      within(await screen.findByRole("alertdialog")).getByRole("button", {
        name: "확인",
      }),
    );

    await waitFor(() =>
      expect(serverApiV3.put).toHaveBeenCalledWith(
        "/campaign/20/posting-guide/confirm",
      ),
    );
    expect(serverApiV3.put).toHaveBeenCalledWith(
      "/campaign/20/posting-guide/examples/files/5",
      { title: "제목", comment: "코멘트" },
    );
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
        guideWithExamples([IMAGE_CARD, VIDEO_CARD, { ...IMAGE_CARD, idx: 8 }]),
      );
    });
    vi.mocked(serverApiV3.delete).mockResolvedValue(
      guideWithExamples([VIDEO_CARD]),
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

  it("이미지 연결 뒤 제목 저장이 실패하면, 다시 저장할 때 이미지는 다시 보내지 않는다", async () => {
    URL.createObjectURL = vi.fn(() => "blob:new");
    URL.revokeObjectURL = vi.fn();
    vi.mocked(serverApiV3.post).mockImplementation(((path: string) =>
      Promise.resolve(
        path === "/campaign/files"
          ? {
              attachmentIdx: 30,
              url: "https://cdn.example/new.png",
              mediaType: "IMAGE",
            }
          : guide,
      )) as never);
    let isTitleFailing = true;
    vi.mocked(serverApiV3.put).mockImplementation(((path: string) =>
      path.endsWith("/examples/files/5") && isTitleFailing
        ? Promise.reject(new ApiError(500, { result: false }))
        : Promise.resolve(guide)) as never);
    const user = await openExamples();

    await user.type(screen.getByLabelText(/이미지 제목/), "제목");
    const [cardInput] = document.querySelectorAll<HTMLInputElement>(
      'input[accept="image/*"]',
    );
    await user.upload(
      cardInput!,
      new File(["c"], "c.png", { type: "image/png" }),
    );
    const [saveButton] = screen.getAllByRole("button", { name: "임시저장" });
    await user.click(saveButton as HTMLElement);
    await waitFor(() =>
      expect(toast).toHaveBeenCalledWith(
        "저장에 실패했습니다. 다시 시도해 주세요.",
      ),
    );

    isTitleFailing = false;
    await user.click(saveButton as HTMLElement);
    await waitFor(() =>
      expect(serverApiV3.put).toHaveBeenCalledWith(
        "/campaign/20/posting-guide/basic-condition",
        expect.anything(),
      ),
    );
    const appendCalls = vi
      .mocked(serverApiV3.post)
      .mock.calls.filter(([path]) => path.endsWith("/examples/files/5/files"));
    expect(appendCalls).toHaveLength(1);
    expect(serverApiV3.put).toHaveBeenCalledWith(
      "/campaign/20/posting-guide/examples/files/5",
      { title: "제목", comment: "" },
    );
  });

  it("카드 저장이 실패하면 쓴 내용을 남기고 저장 실패를 알린다", async () => {
    vi.mocked(serverApiV3.put).mockRejectedValue(
      new ApiError(500, { result: false }),
    );
    const user = await openExamples();
    const title = screen.getByLabelText(/이미지 제목/);
    await user.type(title, "새 제목");
    const [saveButton] = screen.getAllByRole("button", { name: "임시저장" });
    await user.click(saveButton as HTMLElement);

    await waitFor(() =>
      expect(toast).toHaveBeenCalledWith(
        "저장에 실패했습니다. 다시 시도해 주세요.",
      ),
    );
    expect(title).toHaveValue("새 제목");
    expect(serverApiV3.put).not.toHaveBeenCalledWith(
      "/campaign/20/posting-guide/basic-condition",
      expect.anything(),
    );
  });
});
