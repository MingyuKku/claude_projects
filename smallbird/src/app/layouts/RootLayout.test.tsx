import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { createMemoryRouter, RouterProvider } from "react-router";

import { useSubscriptionRequiredStore } from "@/shared/api";

import { RootLayout } from "./RootLayout";

function renderLayout() {
  const router = createMemoryRouter(
    [
      {
        path: "/",
        Component: RootLayout,
        children: [
          { index: true, element: "홈 화면" },
          { path: "mypage/subscribe", element: "구독 화면" },
        ],
      },
    ],
    { initialEntries: ["/"] },
  );
  render(<RouterProvider router={router} />);
}

describe("RootLayout 구독 필요 안내", () => {
  beforeEach(() => useSubscriptionRequiredStore.getState().close());

  it("신호가 오면 지금 화면 위에 안내를 띄우고, 취소하면 닫는다", async () => {
    const user = userEvent.setup();
    renderLayout();
    expect(screen.queryByText("구독이 필요합니다")).not.toBeInTheDocument();

    useSubscriptionRequiredStore.getState().open();
    expect(await screen.findByText("구독이 필요합니다")).toBeInTheDocument();
    expect(screen.getByText("홈 화면")).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "취소" }));

    expect(screen.queryByText("구독이 필요합니다")).not.toBeInTheDocument();
    expect(screen.getByText("홈 화면")).toBeInTheDocument();
  });

  it("구독하기를 누르면 안내를 닫고 구독 화면으로 이동한다", async () => {
    const user = userEvent.setup();
    renderLayout();

    useSubscriptionRequiredStore.getState().open();
    await user.click(await screen.findByRole("button", { name: "구독하기" }));

    expect(await screen.findByText("구독 화면")).toBeInTheDocument();
    expect(screen.queryByText("구독이 필요합니다")).not.toBeInTheDocument();
  });
});
