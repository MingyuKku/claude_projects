import { act, render, screen, waitFor } from "@testing-library/react";
import { SWRConfig } from "swr";

import { resetAppRefresh, runAppRefresh } from "./app-refresh";
import { useInfinitePages } from "./use-infinite-pages";

import type { PagedResult } from "./use-infinite-pages";

type Server = Record<number, string[]>;

function List({
  fetchPage,
}: {
  fetchPage: (page: number) => Promise<PagedResult<string>>;
}) {
  const { records, hasMore, loadMore } = useInfinitePages(["list"], fetchPage);
  return (
    <div>
      <p data-testid="records">{records.join(",")}</p>
      {hasMore && <button onClick={loadMore}>more</button>}
    </div>
  );
}

function setup(server: Server) {
  const fetchPage = vi.fn(async (page: number) => ({
    records: [...(server[page] ?? [])],
    totalCount: 4,
    totalPages: 2,
  }));
  render(
    <SWRConfig value={{ provider: () => new Map(), dedupingInterval: 0 }}>
      <List fetchPage={fetchPage} />
    </SWRConfig>,
  );
  return fetchPage;
}

afterEach(() => resetAppRefresh());

describe("당겨서 새로고침 때 무한 목록", () => {
  it("읽어 둔 페이지가 여러 개여도 첫 페이지만 한 번 읽어 그 한 페이지로 바꾼다", async () => {
    const server: Server = { 1: ["a", "b"], 2: ["c", "d"] };
    const fetchPage = setup(server);
    await screen.findByText("a,b");
    act(() => screen.getByText("more").click());
    await screen.findByText("a,b,c,d");
    fetchPage.mockClear();

    server[1] = ["new", "a"];
    await act(() => runAppRefresh());

    expect(screen.getByTestId("records")).toHaveTextContent("new,a");
    expect(fetchPage).toHaveBeenCalledTimes(1);
    expect(fetchPage).toHaveBeenCalledWith(1);
  });

  it("이어 읽을 때 옛 2페이지 캐시가 아니라 새로 받은 2페이지를 붙인다", async () => {
    const server: Server = { 1: ["a", "b"], 2: ["c", "d"] };
    const fetchPage = setup(server);
    await screen.findByText("a,b");
    act(() => screen.getByText("more").click());
    await screen.findByText("a,b,c,d");

    server[1] = ["new", "a"];
    server[2] = ["b", "c"];
    await act(() => runAppRefresh());
    fetchPage.mockClear();
    act(() => screen.getByText("more").click());

    await waitFor(() =>
      expect(screen.getByTestId("records")).toHaveTextContent("new,a,b,c"),
    );
    expect(fetchPage).toHaveBeenCalledWith(2);
  });

  it("첫 페이지를 받지 못하면 보던 목록을 그대로 둔다", async () => {
    const server: Server = { 1: ["a", "b"], 2: ["c", "d"] };
    const fetchPage = setup(server);
    await screen.findByText("a,b");
    act(() => screen.getByText("more").click());
    await screen.findByText("a,b,c,d");

    fetchPage.mockRejectedValueOnce(new Error("network"));
    await act(() => runAppRefresh());

    expect(screen.getByTestId("records")).toHaveTextContent("a,b,c,d");
  });
});
