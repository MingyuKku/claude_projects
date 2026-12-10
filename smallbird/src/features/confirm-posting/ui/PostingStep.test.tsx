import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router";
import { toast } from "sonner";
import useSWR, { SWRConfig } from "swr";

import { campaignDetailKey } from "@/entities/campaign";
import { ApiError, serverApiV3 } from "@/shared/api";

import { PostingStep } from "./PostingStep";

import type { ReactNode } from "react";
import type { Cache } from "swr";

vi.mock("@/shared/api", async (importOriginal) => ({
  ...(await importOriginal<Record<string, unknown>>()),
  serverApiV3: { get: vi.fn(), post: vi.fn() },
}));

vi.mock("sonner", async (importOriginal) => ({
  ...(await importOriginal<Record<string, unknown>>()),
  toast: Object.assign(vi.fn(), { error: vi.fn(), dismiss: vi.fn() }),
}));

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
let getList: (config: unknown) => unknown = () => LIST;

beforeEach(() => {
  requests.length = 0;
  getList = () => LIST;
  vi.mocked(serverApiV3.get)
    .mockReset()
    .mockImplementation(((path: string, config: unknown) => {
      if (path === "/campaign/20/posting-confirm") {
        requests.push(config);
        const next = getList(config);
        return next instanceof Promise ? next : Promise.resolve(next);
      }
      return Promise.reject(new Error(`unmocked ${path}`));
    }) as never);
  vi.mocked(serverApiV3.post).mockReset().mockResolvedValue({});
  vi.mocked(toast).mockClear();
  vi.mocked(toast.error).mockClear();
});

// 테스트가 중간에 실패해도 IntersectionObserver 대역이 다음 테스트로 새지 않게 함.
afterEach(() => {
  vi.unstubAllGlobals();
});

// 페이지가 넣는 대화·크리에이터 정보는 다른 feature라 자리만 그림.
function renderStep(
  entry = "/?tab=list",
  {
    onOpenResult = vi.fn(),
    cache = new Map(),
    probe,
  }: { onOpenResult?: () => void; cache?: Cache; probe?: ReactNode } = {},
) {
  return render(
    <SWRConfig
      value={{
        provider: () => cache,
        shouldRetryOnError: false,
        dedupingInterval: 0,
      }}
    >
      <MemoryRouter initialEntries={[entry]}>
        <PostingStep
          campaignIdx={20}
          isReadOnly={false}
          renderMobileHeader={(actions) => actions}
          renderConversation={() => <p>문의 대화</p>}
          renderCreatorInfo={(proposalIdx) => (
            <p>{`크리에이터 정보 ${proposalIdx}`}</p>
          )}
          onOpenResult={onOpenResult}
        />
      </MemoryRouter>
      {probe}
    </SWRConfig>,
  );
}

// 표식이 그려지면 곧바로 보인 것으로 알림.
function stubReachedSentinel() {
  vi.stubGlobal(
    "IntersectionObserver",
    class {
      constructor(private callback: IntersectionObserverCallback) {}
      observe() {
        this.callback(
          [{ isIntersecting: true } as IntersectionObserverEntry],
          this as unknown as IntersectionObserver,
        );
      }
      disconnect() {}
    },
  );
}

async function openList(entry?: string) {
  renderStep(entry);
  return (await screen.findAllByLabelText("포스팅 목록"))[0] as HTMLElement;
}

async function approveFromInquiry(list: HTMLElement) {
  const user = userEvent.setup();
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
  return user;
}

describe("PostingStep", () => {
  it("목록을 읽고 나면 LNB가 쓰는 캠페인 상세를 다시 읽는다", async () => {
    const reads: number[] = [];

    // 서버가 이 목록을 읽을 때 새 포스팅 표시를 꺼서, 상세를 다시 읽어야 LNB의 파란 느낌표가 꺼짐.
    function DetailProbe() {
      useSWR(campaignDetailKey(20), () => reads.push(reads.length + 1));
      return null;
    }

    renderStep("/?tab=list", { probe: <DetailProbe /> });
    await screen.findAllByLabelText("포스팅 목록");

    await waitFor(() => expect(reads).toHaveLength(2));
  });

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

  it("목록 끝이 보이면 다음 묶음을 이어 읽고, 쪽 번호는 두지 않는다", async () => {
    stubReachedSentinel();
    getList = (config) => {
      const page = (config as { params: { page: number } }).params.page;
      return {
        ...LIST,
        list: [creator(page, `크리에이터${page}`, "REGISTERED")],
        hasMore: page < 3,
      };
    };
    const list = await openList();

    expect(await within(list).findByText("크리에이터3")).toBeInTheDocument();
    expect(within(list).getByText("크리에이터1")).toBeInTheDocument();
    expect(
      requests.map(
        (config) => (config as { params: { page: number } }).params.page,
      ),
    ).toEqual([1, 2, 3]);
    expect(screen.queryByRole("navigation", { name: /페이지/ })).toBeNull();
  });

  it("이어 읽기에 실패하면 읽은 줄과 다시 시도를 남기고, 누르면 이어 붙인다", async () => {
    stubReachedSentinel();
    const user = userEvent.setup();
    let isSecondFailing = true;
    getList = (config) => {
      const page = (config as { params: { page: number } }).params.page;
      if (page === 2 && isSecondFailing) {
        return Promise.reject(new ApiError(500, null));
      }
      return {
        ...LIST,
        list: [creator(page, `크리에이터${page}`, "REGISTERED")],
        hasMore: page < 2,
      };
    };
    const list = await openList();
    const retry = await screen.findByRole("button", { name: "다시 시도" });
    expect(within(list).getByText("크리에이터1")).toBeInTheDocument();
    const before = requests.length;
    await new Promise((resolve) => setTimeout(resolve, 50));
    expect(requests).toHaveLength(before);

    isSecondFailing = false;
    await user.click(retry);

    expect(await screen.findByText("크리에이터2")).toBeInTheDocument();
  });

  it("읽어 둔 목록이 있어도 단계에 다시 들어오면 다시 읽는다", async () => {
    const cache: Cache = new Map();
    const first = renderStep("/?tab=list", { cache });
    await screen.findAllByLabelText("포스팅 목록");
    first.unmount();
    const before = requests.length;

    renderStep("/?tab=list", { cache });

    await waitFor(() => expect(requests.length).toBeGreaterThan(before));
  });

  it("검색을 풀어 읽어 둔 목록으로 돌아오면 다시 읽는다", async () => {
    const user = userEvent.setup();
    await openList();
    await user.type(
      screen.getByPlaceholderText("원하는 조건을 입력해 보세요."),
      "하루{Enter}",
    );
    await waitFor(() =>
      expect(requests.at(-1)).toEqual({
        params: { keyword: "하루", page: 1, pageSize: 10 },
      }),
    );
    const before = requests.length;

    await user.click(screen.getByRole("button", { name: "새로고침" }));

    await waitFor(() =>
      expect(requests.slice(before)).toContainEqual({
        params: { page: 1, pageSize: 10 },
      }),
    );
  });

  it("0건 목록을 다시 읽다 실패하면 빈 안내가 아니라 오류를 보인다", async () => {
    const user = userEvent.setup();
    getList = () => ({ ...LIST, list: [] });
    renderStep();
    await screen.findByText("아직 포스팅할 크리에이터가 없습니다.");
    getList = () => Promise.reject(new ApiError(500, null));

    await user.click(screen.getByRole("button", { name: "새로고침" }));

    expect(
      await screen.findByRole("button", { name: "다시 시도" }),
    ).toBeInTheDocument();
  });

  it("다시 읽어 쪽이 줄면 이어 읽기 표시를 남기지 않는다", async () => {
    stubReachedSentinel();
    let isShrunk = false;
    getList = (config) => {
      const page = (config as { params: { page: number } }).params.page;
      return {
        ...LIST,
        list: [creator(page, `크리에이터${page}`, "REGISTERED")],
        hasMore: !isShrunk && page < 2,
      };
    };
    const user = userEvent.setup();
    const list = await openList();
    await within(list).findByText("크리에이터2");
    isShrunk = true;

    await user.click(screen.getByRole("button", { name: "새로고침" }));

    await waitFor(() =>
      expect(screen.queryByText("크리에이터2")).not.toBeInTheDocument(),
    );
    expect(screen.queryByRole("status")).not.toBeInTheDocument();
  });

  it("다른 조건의 목록을 받는 동안에도 집계는 직전 값을 둔다", async () => {
    const user = userEvent.setup();
    await openList();
    getList = () => new Promise(() => undefined);

    await user.type(
      screen.getByPlaceholderText("원하는 조건을 입력해 보세요."),
      "하루{Enter}",
    );
    await waitFor(() => expect(requests).toHaveLength(2));
    await user.click(screen.getByRole("tab", { name: "포스팅 현황" }));

    expect(screen.getByText("전체 포스팅 인원")).toBeInTheDocument();
    expect(screen.queryByText("-")).not.toBeInTheDocument();
  });

  it("TAB·MO에서 문의를 닫으면 보던 스크롤 위치로 돌아온다", async () => {
    const user = userEvent.setup();
    const list = await openList();
    const viewport = () =>
      screen
        .getAllByLabelText("포스팅 목록")[0]!
        .closest('[data-slot="scroll-area-viewport"]')!;
    viewport().scrollTop = 240;

    await user.click(
      within(list).getByRole("button", {
        name: "하루뷰티 포스팅 확인 문의하기",
      }),
    );
    await user.click(await screen.findByRole("button", { name: "닫기" }));

    await screen.findAllByLabelText("포스팅 목록");
    expect(viewport().scrollTop).toBe(240);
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
    const list = await openList();

    await approveFromInquiry(list);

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
    const list = await openList("/?tab=list&status=REGISTERED");

    await approveFromInquiry(list);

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
    const list = await openList();

    const user = await approveFromInquiry(list);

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

  it("결과 페이지를 열 수 있으면 캠페인 결과 확인이 켜지고, 누르면 결과로 보낸다", async () => {
    const onOpenResult = vi.fn();
    const user = userEvent.setup();
    renderStep("/?tab=list", { onOpenResult });
    await screen.findAllByLabelText("포스팅 목록");

    const button = screen.getByRole("button", { name: "캠페인 결과 확인" });
    expect(button).toBeEnabled();
    await user.click(button);
    expect(onOpenResult).toHaveBeenCalledTimes(1);
  });

  it("문의의 크리에이터 정보 탭은 그 줄의 제안 번호로 정보를 그린다", async () => {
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
    expect(await screen.findByText("크리에이터 정보 55")).toBeInTheDocument();
  });
});
