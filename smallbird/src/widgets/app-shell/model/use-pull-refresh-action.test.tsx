import { act, render, screen, waitFor } from "@testing-library/react";
import { RouterProvider, createMemoryRouter } from "react-router";
import useSWR, { SWRConfig } from "swr";

import { takeSessionRefreshRequest } from "@/entities/session";
import { resetAppRefresh, useAppRefresh } from "@/shared/lib";

import { usePullRefreshAction } from "./use-pull-refresh-action";

const fetchBalance = vi.fn(async () => 1000);
const loader = vi.fn(() => null);
const refreshList = vi.fn();

function Screen() {
  const refreshApp = usePullRefreshAction();
  const { data } = useSWR(["balance"], fetchBalance);
  useAppRefresh(refreshList);
  return <button onClick={() => void refreshApp()}>{data ?? "loading"}</button>;
}

beforeEach(() => {
  fetchBalance.mockClear();
  loader.mockClear();
  refreshList.mockClear();
  takeSessionRefreshRequest();
});

afterEach(() => resetAppRefresh());

describe("usePullRefreshAction", () => {
  it("세션 다시 확인 요청·라우터 revalidate·SWR 재요청·무한 목록 신호를 함께 보낸다", async () => {
    const router = createMemoryRouter(
      [
        {
          path: "/",
          element: <Screen />,
          loader,
          shouldRevalidate: () => true,
        },
      ],
      { initialEntries: ["/"] },
    );
    render(
      <SWRConfig value={{ provider: () => new Map(), dedupingInterval: 0 }}>
        <RouterProvider router={router} />
      </SWRConfig>,
    );
    const button = await screen.findByText("1000");
    expect(fetchBalance).toHaveBeenCalledTimes(1);
    expect(loader).toHaveBeenCalledTimes(1);

    act(() => button.click());

    await waitFor(() => expect(fetchBalance).toHaveBeenCalledTimes(2));
    await waitFor(() => expect(loader).toHaveBeenCalledTimes(2));
    expect(refreshList).toHaveBeenCalledTimes(1);
    expect(takeSessionRefreshRequest()).toBe(true);
  });
});
