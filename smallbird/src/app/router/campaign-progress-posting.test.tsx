import { screen, waitFor, within } from "@testing-library/react";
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
    patch: vi.fn(),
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

function creator(userIdx: number, nickname: string, status: string) {
  return {
    userIdx,
    influencerId: `handle${userIdx}`,
    bigbirdNickname: nickname,
    profileImgUrl: null,
    rounds: [
      {
        postingUrl:
          status === "WAITING" ? null : `https://example.com/${userIdx}`,
        publishedDate: status === "WAITING" ? null : "2026-12-01T10:20:30",
        viewCount: status === "WAITING" ? null : 1200,
        likeCount: 0,
        commentCount: null,
        interactionCount: null,
        engagementCount: null,
        shareCount: null,
        status,
        postingMapIdx: status === "WAITING" ? null : userIdx * 7,
        canOpenPosting: status !== "WAITING",
        manuscriptMapId: userIdx * 10,
      },
    ],
  };
}

const LIST = {
  counts: {
    totalCount: 3,
    registeredCount: 2,
    confirmedCount: 1,
    resultPageAvailable: true,
  },
  list: [
    creator(1, "하루뷰티", "REGISTERED"),
    creator(2, "초록숲", "APPROVED"),
    creator(3, "바다", "WAITING"),
  ],
  hasMore: false,
};

const requests: unknown[] = [];
let getList: () => unknown = () => LIST;

beforeEach(() => {
  resetSession(session);
  requests.length = 0;
  getList = () => LIST;
  const fake = createCampaignServerFake();
  fake.seed(createFilledDetailResponse(20, { ...PAID, status: "IN_PROGRESS" }));
  mockV3Get((path, config) => {
    if (path === "/campaign/20/posting-confirm") {
      requests.push(config);
      const next = getList();
      return next instanceof Promise ? next : Promise.resolve(next);
    }
    return fake.get(path, config);
  });
  vi.mocked(serverApiV3.post).mockReset().mockResolvedValue({});
  vi.mocked(toast).mockClear();
  vi.mocked(toast.error).mockClear();
});

async function openList() {
  await renderRoute("/campaign/20/progress/posting?tab=list");
  return (await screen.findAllByLabelText("포스팅 목록"))[0] as HTMLElement;
}

describe("포스팅 확인", () => {
  it("집계·지표·상태를 보이고, 없는 지표는 '-', 0은 0으로 둔다", async () => {
    const list = await openList();

    expect(within(list).getByText("포스팅 등록")).toBeInTheDocument();
    expect(within(list).getByText("승인 완료")).toBeInTheDocument();
    expect(within(list).getByText("포스팅 대기")).toBeInTheDocument();
    expect(within(list).getAllByText("2026-12-01 10:20:30")).not.toHaveLength(
      0,
    );
    expect(within(list).getAllByText("1,200")).not.toHaveLength(0);
    expect(requests[0]).toEqual({ params: { page: 1, pageSize: 10 } });
  });

  it("포스팅 등록 줄만 완료 승인할 수 있고, 확인 뒤 승인 API를 부른다", async () => {
    const user = userEvent.setup();
    const list = await openList();

    const buttons = within(list).getAllByRole("button", { name: "완료 승인" });
    expect(
      buttons.filter((button) => !button.hasAttribute("disabled")),
    ).toHaveLength(1);
    await user.click(
      buttons.find((button) => !button.hasAttribute("disabled"))!,
    );
    await user.click(
      await screen.findByRole("button", { name: "완료 승인하기" }),
    );

    await waitFor(() =>
      expect(serverApiV3.post).toHaveBeenCalledWith(
        "/campaign/20/posting-confirm/7/approve",
      ),
    );
    expect(toast).toHaveBeenCalledWith("포스팅을 완료 승인했습니다.");
  });

  it("이미 승인돼 409면 안내하고 다시 읽는다", async () => {
    vi.mocked(serverApiV3.post).mockRejectedValueOnce(new ApiError(409, null));
    const user = userEvent.setup();
    const list = await openList();
    const before = requests.length;

    const enabled = within(list)
      .getAllByRole("button", { name: "완료 승인" })
      .find((button) => !button.hasAttribute("disabled"))!;
    await user.click(enabled);
    await user.click(
      await screen.findByRole("button", { name: "완료 승인하기" }),
    );

    await waitFor(() =>
      expect(toast.error).toHaveBeenCalledWith(
        "이미 승인했거나 지금은 승인할 수 없습니다. 최신 상태로 다시 불러왔습니다.",
      ),
    );
    await waitFor(() => expect(requests.length).toBeGreaterThan(before));
  });

  it("문의 드로어에서 승인하면 다시 읽은 상태로 버튼이 꺼진다", async () => {
    let approved = false;
    vi.mocked(serverApiV3.post).mockImplementation(() => {
      approved = true;
      return Promise.resolve({});
    });
    getList = () => ({
      ...LIST,
      list: [creator(1, "하루뷰티", approved ? "APPROVED" : "REGISTERED")],
    });
    const user = userEvent.setup();
    const list = await openList();

    await user.click(
      within(list).getByRole("button", {
        name: "하루뷰티 포스팅 확인 문의하기",
      }),
    );
    const approve = await screen.findByRole("button", {
      name: "완료 승인하기",
    });
    expect(approve).toBeEnabled();
    await user.click(approve);
    const dialog = await screen.findByRole("alertdialog");
    await user.click(
      within(dialog).getByRole("button", { name: "완료 승인하기" }),
    );

    await waitFor(() =>
      expect(
        screen.getByRole("button", { name: "완료 승인하기" }),
      ).toBeDisabled(),
    );
  });

  it("필터로 승인한 줄이 목록에서 빠져도 드로어 버튼은 꺼진다", async () => {
    let approved = false;
    vi.mocked(serverApiV3.post).mockImplementation(() => {
      approved = true;
      return Promise.resolve({});
    });
    getList = () => ({
      ...LIST,
      list: approved ? [] : [creator(1, "하루뷰티", "REGISTERED")],
    });
    const user = userEvent.setup();
    await renderRoute(
      "/campaign/20/progress/posting?tab=list&status=REGISTERED",
    );
    const list = (
      await screen.findAllByLabelText("포스팅 목록")
    )[0] as HTMLElement;

    await user.click(
      within(list).getByRole("button", {
        name: "하루뷰티 포스팅 확인 문의하기",
      }),
    );
    await user.click(
      await screen.findByRole("button", { name: "완료 승인하기" }),
    );
    const dialog = await screen.findByRole("alertdialog");
    await user.click(
      within(dialog).getByRole("button", { name: "완료 승인하기" }),
    );

    await waitFor(() => expect(requests.length).toBeGreaterThan(1));
    expect(
      screen.getByRole("button", { name: "완료 승인하기" }),
    ).toBeDisabled();
  });

  it("http(s)가 아닌 포스팅 주소는 열지 않는다", async () => {
    const unsafe = creator(1, "하루뷰티", "REGISTERED");
    unsafe.rounds[0]!.postingUrl = "javascript:alert(1)";
    getList = () => ({
      ...LIST,
      list: [unsafe, creator(2, "초록숲", "APPROVED")],
    });
    const list = await openList();

    expect(
      within(list).getByRole("button", { name: "하루뷰티 포스팅 열기" }),
    ).toBeDisabled();
    expect(
      within(list).getByRole("button", { name: "초록숲 포스팅 열기" }),
    ).toBeEnabled();
  });

  it("승인 직후 다시 읽기 전에도 드로어·표의 승인 버튼이 꺼진다", async () => {
    let approved = false;
    vi.mocked(serverApiV3.post).mockImplementation(() => {
      approved = true;
      return Promise.resolve({});
    });
    // 승인 뒤 다시 읽기는 끝나지 않게 둠(옛 목록이 남은 상태).
    getList = () =>
      approved
        ? new Promise(() => undefined)
        : { ...LIST, list: [creator(1, "하루뷰티", "REGISTERED")] };
    const user = userEvent.setup();
    const list = await openList();

    await user.click(
      within(list).getByRole("button", {
        name: "하루뷰티 포스팅 확인 문의하기",
      }),
    );
    await user.click(
      await screen.findByRole("button", { name: "완료 승인하기" }),
    );
    const dialog = await screen.findByRole("alertdialog");
    await user.click(
      within(dialog).getByRole("button", { name: "완료 승인하기" }),
    );

    await waitFor(() =>
      expect(
        screen.getByRole("button", { name: "완료 승인하기" }),
      ).toBeDisabled(),
    );
    // 테스트 화면은 MO라 문의가 목록을 덮음. 닫고 돌아온 목록도 꺼져 있어야 함.
    await user.click(screen.getByRole("button", { name: "닫기" }));
    const after = (
      await screen.findAllByLabelText("포스팅 목록")
    )[0] as HTMLElement;
    expect(
      within(after).getByRole("button", { name: "완료 승인" }),
    ).toBeDisabled();
  });

  it("결과 페이지를 열 수 있으면 캠페인 결과 확인이 켜진다", async () => {
    await openList();

    expect(
      screen.getByRole("button", { name: "캠페인 결과 확인" }),
    ).toBeEnabled();
  });

  it("문의는 크리에이터 정보 탭에서 매칭 상세 정보를 읽는다(제안 번호가 있을 때)", async () => {
    getList = () => ({
      ...LIST,
      list: [{ ...creator(1, "하루뷰티", "REGISTERED"), proposalIdx: 55 }],
    });
    const user = userEvent.setup();
    const list = await openList();

    await user.click(
      within(list).getByRole("button", {
        name: "하루뷰티 포스팅 확인 문의하기",
      }),
    );
    await user.click(
      await screen.findByRole("tab", { name: "크리에이터 정보" }),
    );
    await waitFor(() =>
      expect(vi.mocked(serverApiV3.get)).toHaveBeenCalledWith(
        "/matching/influencer/proposal/55/info",
      ),
    );
  });
});
