import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router";
import { SWRConfig } from "swr";

import { serverApiV3 } from "@/shared/api";

import { ResultFeedSlot } from "./ResultFeedSlot";

vi.mock("@/shared/api", async (importOriginal) => ({
  ...(await importOriginal<Record<string, unknown>>()),
  serverApiV3: { get: vi.fn() },
}));

const BASE = "/campaign/20/result/creator-performance/1/recent-postings";

beforeEach(() => {
  vi.stubGlobal(
    "IntersectionObserver",
    class {
      observe() {}
      unobserve() {}
      disconnect() {}
    },
  );
  vi.mocked(serverApiV3.get)
    .mockReset()
    .mockImplementation(((path: string) => {
      if (path === BASE)
        return Promise.resolve({
          list: [
            {
              tmiIdx: 7,
              articleUrl: "https://example.com/a/1",
              video: false,
              thumbnailUrl: null,
              content: "최근 글 본문",
              articleDate: "2026-11-29",
              viewCount: 10,
              likeCount: 2,
              commentCount: 1,
              shareCount: 0,
            },
          ],
          hasMore: false,
        });
      if (path === `${BASE}/detail`)
        return Promise.resolve({
          video: false,
          mediaUrls: [],
          content: "최근 글 전체 본문",
          articleDate: "2026-11-29",
          viewCount: 10,
          likeCount: 2,
          commentCount: 1,
          shareCount: 0,
        });
      if (path === `${BASE}/comment`)
        return Promise.resolve({
          list: [
            { nickname: "팬1", content: "좋아요!", commentDate: "2026-11-29" },
          ],
          hasMore: false,
        });
      return Promise.reject(new Error(`unmocked ${path}`));
    }) as never);
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("ResultFeedSlot", () => {
  it("이 캠페인·크리에이터의 최근 포스팅을 읽고, 게시물을 누르면 상세와 댓글을 보인다", async () => {
    const user = userEvent.setup();
    render(
      <SWRConfig
        value={{ provider: () => new Map(), shouldRetryOnError: false }}
      >
        <MemoryRouter>
          <ResultFeedSlot
            campaignIdx={20}
            userIdx={1}
            handle="handle1"
            platform="INSTAGRAM"
          />
        </MemoryRouter>
      </SWRConfig>,
    );

    expect(await screen.findByText("최근 글 본문")).toBeInTheDocument();
    expect(serverApiV3.get).toHaveBeenCalledWith(BASE, {
      params: { offset: 0, limit: 15 },
    });

    await user.click(screen.getByRole("button", { name: /최근 글 본문/ }));
    expect(await screen.findByText("좋아요!")).toBeInTheDocument();
    expect(serverApiV3.get).toHaveBeenCalledWith(`${BASE}/detail`, {
      params: { articleUrl: "https://example.com/a/1", tmiIdx: 7 },
    });
  });
});
