import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router";

import { DemoNotice } from "./DemoNotice";

const convertCampaignDemo = vi.hoisted(() => vi.fn());
const toastError = vi.hoisted(() => vi.fn());

vi.mock("sonner", () => ({ toast: { error: toastError, success: vi.fn() } }));
vi.mock("@/entities/campaign", async (importOriginal) => ({
  ...(await importOriginal<Record<string, unknown>>()),
  convertCampaignDemo,
}));

function renderNotice() {
  return render(
    <MemoryRouter>
      <DemoNotice campaignIdx={15} isSubscribed canManage />
    </MemoryRouter>,
  );
}

describe("DemoNotice 실제 전환", () => {
  beforeEach(() => {
    convertCampaignDemo.mockReset();
    toastError.mockReset();
  });

  it("확인 버튼을 연속 클릭해도 전환 요청은 한 번만 보낸다", async () => {
    convertCampaignDemo.mockImplementation(
      () => new Promise((resolve) => setTimeout(resolve, 50)),
    );
    const user = userEvent.setup();
    renderNotice();

    await user.click(
      screen.getByRole("button", { name: "실제 캠페인으로 전환" }),
    );
    const confirm = await screen.findByRole("button", { name: "전환하기" });
    await user.dblClick(confirm);
    await waitFor(() => expect(convertCampaignDemo).toHaveBeenCalled());
    await new Promise((resolve) => setTimeout(resolve, 100));

    expect(convertCampaignDemo).toHaveBeenCalledTimes(1);
    expect(toastError).not.toHaveBeenCalled();
  });

  it("전환이 끝난 뒤 화면이 넘어가기 전에는 다시 전환할 수 없다", async () => {
    convertCampaignDemo.mockResolvedValue(undefined);
    const user = userEvent.setup();
    renderNotice();

    await user.click(
      screen.getByRole("button", { name: "실제 캠페인으로 전환" }),
    );
    await user.click(await screen.findByRole("button", { name: "전환하기" }));
    await waitFor(() => expect(convertCampaignDemo).toHaveBeenCalledTimes(1));

    // 이동 중에도 이전 화면이 남아 있는 상태를 흉내냄(MemoryRouter 에는 라우트가 없음).
    expect(
      screen.getByRole("button", { name: "실제 캠페인으로 전환" }),
    ).toBeDisabled();
  });
});
