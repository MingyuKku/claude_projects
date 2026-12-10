import { act, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { createMemoryRouter, Outlet, RouterProvider } from "react-router";
import { SWRConfig } from "swr";

import { serverApiV3 } from "@/shared/api";
import { ROUTES } from "@/shared/config";

import { CreatorChatPage } from "./CreatorChatPage";

import type * as SharedApi from "@/shared/api";

const { snapshots } = vi.hoisted(() => ({
  snapshots: [] as ((snapshot: { get: () => undefined }) => void)[],
}));

vi.mock("@/shared/api", async (importOriginal) => ({
  ...(await importOriginal<typeof SharedApi>()),
  serverApiV3: { get: vi.fn() },
  getFirestoreDb: vi.fn(async () => ({})),
}));
vi.mock("firebase/firestore", () => ({
  doc: () => ({}),
  onSnapshot: (_ref: unknown, next: (typeof snapshots)[number]) => {
    snapshots.push(next);
    return () => {};
  },
}));

const get = vi.mocked(serverApiV3.get);
const MESSAGES_URL = "/matching/influencer/proposal/1/messages";
const UNREAD = "읽지 않은 메시지";
let hasUnread = false;
let chatStage = "PROPOSAL";
let proposalStatus = "PROPOSED";

const countCalls = (url: string) =>
  get.mock.calls.filter(([called]) => called === url).length;

// 서버처럼 매칭 대화를 받으면 읽음 처리해, 그 뒤에 받는 목록만 안 읽음이 풀림.
async function respond(url: string): Promise<unknown> {
  if (url === "/creator-chat") {
    return {
      list: [
        {
          threadIdx: 2390,
          proposalIdx: 1,
          campaignIdx: 7851,
          brandName: "반려다움",
          campaignName: "덴탈츄",
          stage: chatStage,
          lastMessageAt: "2026-12-07T10:00:00",
          hasUnread,
        },
      ],
    };
  }
  if (url === "/matching/influencer/proposal") {
    return {
      data: [
        {
          proposalIdx: 1,
          threadIdx: 2390,
          campaignIdx: 7851,
          platformIdx: 1,
          platformId: "handle",
          nickname: "닉네임",
          status: proposalStatus,
          awaitingResponseFrom: "INFLUENCER",
          amount: 10000,
        },
      ],
    };
  }
  if (url === "/help/influencer-inquiry") {
    return { list: [{ inquiryIdx: 2390, threadUserIdx: 5988 }] };
  }
  if (url === MESSAGES_URL) {
    hasUnread = false;
    return { messages: [] };
  }
  if (url === "/matching/influencer/proposal/1/info") {
    return {
      influencer: { platformIdx: 1, platformId: "handle" },
      campaign: { campaignName: "덴탈츄" },
      offer: { initialAmount: 10000, currentAmount: 10000 },
    };
  }
  return { result: true, data: [] };
}

function renderChat(search = "") {
  const router = createMemoryRouter(
    [
      {
        element: <Outlet context={{ profileImageUrl: null }} />,
        children: [
          { path: ROUTES.creatorChatRoom, element: <CreatorChatPage /> },
        ],
      },
    ],
    { initialEntries: [`${ROUTES.creatorChat}/1${search}`] },
  );
  render(
    <SWRConfig value={{ provider: () => new Map(), dedupingInterval: 0 }}>
      <RouterProvider router={router} />
    </SWRConfig>,
  );
}

describe("CreatorChatPage 안 읽음 표시", () => {
  beforeEach(() => {
    snapshots.length = 0;
    get.mockReset();
    get.mockImplementation(respond);
    window.matchMedia = vi.fn().mockImplementation((query: string) => ({
      matches: true,
      media: query,
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
    }));
  });

  it("안 읽은 채팅방을 열면 읽음 처리 뒤 목록을 다시 받아 안 읽음 표시를 지운다", async () => {
    hasUnread = true;
    renderChat();

    await screen.findByText("@닉네임");
    await waitFor(() =>
      expect(screen.queryByText(UNREAD)).not.toBeInTheDocument(),
    );
  });

  it("보고 있는 채팅방에 새 메시지가 오면 다시 읽음 처리하고 안 읽음 표시를 지운다", async () => {
    hasUnread = false;
    renderChat();
    await waitFor(() => expect(countCalls(MESSAGES_URL)).toBe(1));
    await waitFor(() => expect(snapshots).toHaveLength(1));
    const notify = () => snapshots[0]?.({ get: () => undefined });
    act(notify); // 구독 직후 오는 첫 스냅숏은 변경이 아님.

    hasUnread = true;
    act(notify);

    await waitFor(() => expect(countCalls(MESSAGES_URL)).toBe(2));
    await waitFor(() =>
      expect(screen.queryByText(UNREAD)).not.toBeInTheDocument(),
    );
  });
});

describe("CreatorChatPage 입력창", () => {
  const INPUT = { name: /문의 내용을 입력하세요/ };

  beforeEach(() => {
    snapshots.length = 0;
    get.mockReset();
    get.mockImplementation(respond);
    window.matchMedia = vi.fn().mockImplementation((query: string) => ({
      matches: true,
      media: query,
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
    }));
  });

  afterEach(() => {
    chatStage = "PROPOSAL";
    proposalStatus = "PROPOSED";
  });

  it("채팅방이 종료(ENDED)돼도 입력창을 보인다", async () => {
    chatStage = "ENDED";
    proposalStatus = "PAID";
    renderChat();

    expect(await screen.findByRole("textbox", INPUT)).toBeInTheDocument();
  });

  it.each(["REJECTED", "PROPOSED"])(
    "제안이 %s면 입력창이 없다",
    async (status) => {
      proposalStatus = status;
      renderChat();

      await screen.findByText("@닉네임");
      expect(screen.queryByRole("textbox", INPUT)).toBeNull();
    },
  );

  it("제안이 재협상(NEGOTIATING)이면 입력창을 보인다", async () => {
    proposalStatus = "NEGOTIATING";
    renderChat();

    expect(await screen.findByRole("textbox", INPUT)).toBeInTheDocument();
  });
});

describe("CreatorChatPage 목록 필터", () => {
  const chat = (proposalIdx: number, campaignIdx: number, name: string) => ({
    threadIdx: 2390 + proposalIdx,
    proposalIdx,
    campaignIdx,
    brandName: "반려다움",
    campaignName: name,
    stage: "IN_PROGRESS",
    lastMessageAt: "2026-12-07T10:00:00",
    hasUnread: false,
  });

  beforeEach(() => {
    snapshots.length = 0;
    get.mockReset();
    // 서버처럼 캠페인 조건에 맞는 채팅만 돌려줌.
    get.mockImplementation(
      async (url: string, options?: { params?: { campaignIdx?: number } }) => {
        if (url === "/creator-chat") {
          const list = [chat(1, 7851, "덴탈츄"), chat(2, 7852, "사료")];
          const campaignIdx = options?.params?.campaignIdx;
          return {
            list: list.filter(
              (item) => !campaignIdx || item.campaignIdx === campaignIdx,
            ),
          };
        }
        if (url === "/creator-chat/campaigns") {
          return [
            {
              campaignIdx: 7851,
              campaignName: "덴탈츄",
              brandName: "반려다움",
            },
            { campaignIdx: 7852, campaignName: "사료", brandName: "반려다움" },
          ];
        }
        if (url === "/matching/influencer/proposal") {
          return {
            data: [1, 2].map((proposalIdx) => ({
              proposalIdx,
              threadIdx: 2390 + proposalIdx,
              campaignIdx: 7850 + proposalIdx,
              platformIdx: 1,
              platformId: `handle${proposalIdx}`,
              nickname: `닉네임${proposalIdx}`,
              status: "PROPOSED",
              awaitingResponseFrom: "INFLUENCER",
              amount: 10000,
            })),
          };
        }
        return respond(url);
      },
    );
    window.matchMedia = vi.fn().mockImplementation((query: string) => ({
      matches: true,
      media: query,
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
    }));
  });

  const chatListParams = () =>
    get.mock.calls
      .filter(([url]) => url === "/creator-chat")
      .map(([, options]) => (options as { params: object }).params);

  it("주소의 진행 유형·캠페인을 서버 조건으로 보내고 캠페인 이름을 칩으로 보인다", async () => {
    renderChat("?stage=IN_PROGRESS&campaign=7852");

    expect(await screen.findByText("@닉네임2")).toBeInTheDocument();
    expect(screen.queryByText("@닉네임1")).not.toBeInTheDocument();
    expect(chatListParams()[0]).toEqual({
      stage: "IN_PROGRESS",
      campaignIdx: 7852,
      pageSize: 100,
    });
    expect(
      await screen.findByRole("button", { name: "사료 조건 해제" }),
    ).toBeInTheDocument();
  });

  it("모르는 진행 유형·캠페인 값은 전체로 본다", async () => {
    renderChat("?stage=UNKNOWN&campaign=abc");

    expect(await screen.findByText("@닉네임1")).toBeInTheDocument();
    expect(screen.getByText("@닉네임2")).toBeInTheDocument();
    expect(chatListParams()[0]).toEqual({ pageSize: 100 });
  });

  it("칩의 ×를 누르면 그 조건만 풀고 목록을 다시 받는다", async () => {
    const user = userEvent.setup();
    renderChat("?stage=IN_PROGRESS&campaign=7852");
    await screen.findByText("@닉네임2");

    await user.click(
      await screen.findByRole("button", { name: "사료 조건 해제" }),
    );

    await waitFor(() =>
      expect(chatListParams().at(-1)).toEqual({
        stage: "IN_PROGRESS",
        pageSize: 100,
      }),
    );
    expect(await screen.findByText("@닉네임1")).toBeInTheDocument();
  });
});
