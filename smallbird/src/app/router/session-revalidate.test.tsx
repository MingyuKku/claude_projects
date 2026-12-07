import { act, render, screen, waitFor } from "@testing-library/react";
import {
  RouterProvider,
  createMemoryRouter,
  useRevalidator,
} from "react-router";

import { requestSessionRefresh } from "@/entities/session";
import { serverApiV3 } from "@/shared/api";
import { ROUTES } from "@/shared/config";

import {
  requireSession,
  resetSessionMiddleware,
  sessionLoader,
} from "./session-middleware";

vi.mock("@/shared/api", async (importOriginal) => ({
  ...(await importOriginal<Record<string, unknown>>()),
  serverApiV3: { get: vi.fn() },
}));

const allowed = {
  result: true,
  userIdx: 1,
  accountIdx: 2,
  threadUserIdx: 3,
  authority: "MASTER",
  service: "client",
  nickname: "테스트",
  identifier: "tester",
  email: "test@example.com",
};

function Screen() {
  const { revalidate } = useRevalidator();
  return <button onClick={() => void revalidate()}>screen</button>;
}

beforeEach(() => {
  resetSessionMiddleware();
  vi.mocked(serverApiV3.get).mockReset().mockResolvedValue(allowed);
});

// 당겨서 새로고침이 라우터 `revalidate()`로 세션을 다시 확인한다는 전제를 실제 라우터로 확인함.
describe("라우터 revalidate와 세션 확인", () => {
  function setup() {
    const router = createMemoryRouter(
      [
        {
          path: ROUTES.mypageAccount,
          element: <Screen />,
          middleware: [requireSession],
          loader: sessionLoader,
          shouldRevalidate: () => true,
        },
      ],
      { initialEntries: [ROUTES.mypageAccount] },
    );
    render(<RouterProvider router={router} />);
    return router;
  }

  it("다시 묻기를 요청하고 revalidate하면 서버에 세션을 다시 묻는다", async () => {
    setup();
    const button = await screen.findByText("screen");
    expect(serverApiV3.get).toHaveBeenCalledTimes(1);

    requestSessionRefresh();
    act(() => button.click());

    await waitFor(() => expect(serverApiV3.get).toHaveBeenCalledTimes(2));
  });
});
