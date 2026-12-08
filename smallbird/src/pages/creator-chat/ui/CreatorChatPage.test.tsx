import { act, render, screen, waitFor } from "@testing-library/react";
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
          stage: "PROPOSAL",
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
          status: "PROPOSED",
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

function renderChat() {
  const router = createMemoryRouter(
    [
      {
        element: <Outlet context={{ profileImageUrl: null }} />,
        children: [
          { path: ROUTES.creatorChatRoom, element: <CreatorChatPage /> },
        ],
      },
    ],
    { initialEntries: [`${ROUTES.creatorChat}/1`] },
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
