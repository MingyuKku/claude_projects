import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { toast } from "sonner";

import { payApi, serverApiV3 } from "@/shared/api";

import { RegisterCardDialog } from "./RegisterCardDialog";

vi.mock("sonner", () => ({
  toast: Object.assign(vi.fn(), { error: vi.fn() }),
}));
vi.mock("@/shared/api", () => ({
  serverApiV3: { get: vi.fn() },
  payApi: { post: vi.fn() },
}));

const CARD_REGISTER_PATH = "/v3/subscription/billing/cards/register";

// 결제 서버가 준 결제창 값. 결제창 주소 외의 값은 이름 그대로 form에 실림.
const ISSUANCE_RESPONSE = {
  issuanceUrl: "https://pay.example/register",
  mid: "m1",
};

const RETURN_PARAMS_KEY = "billing-card-return-params";

function submittedForm() {
  return document.querySelector("form");
}

beforeEach(() => {
  sessionStorage.clear();
  vi.mocked(serverApiV3.get).mockReset().mockResolvedValue({ token: "t1" });
  vi.mocked(payApi.post).mockReset();
  // 이니시스로 떠나는 form 제출. jsdom은 페이지 이동을 못 해 막고 제출된 form만 확인함.
  vi.spyOn(HTMLFormElement.prototype, "submit").mockImplementation(() => {});
  vi.mocked(toast.error).mockReset();
});

afterEach(() => {
  vi.restoreAllMocks();
  document.querySelectorAll("form").forEach((form) => form.remove());
});

function setup(returnParams?: Record<string, string>) {
  const onCancel = vi.fn();
  render(
    <RegisterCardDialog open onCancel={onCancel} returnParams={returnParams} />,
  );
  return { onCancel, user: userEvent.setup() };
}

describe("RegisterCardDialog", () => {
  it("카드가 없다는 안내와 취소·결제 카드 등록하기 버튼을 보여 준다", () => {
    setup();
    expect(
      screen.getByText(
        "등록된 카드가 없습니다. 구독 결제를 위해 카드를 먼저 등록해주세요.",
      ),
    ).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "취소" })).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "결제 카드 등록하기" }),
    ).toBeInTheDocument();
  });

  it("결제 카드 등록하기를 누르면 카드 등록 결제창으로 이동하고 안내는 닫히지 않는다", async () => {
    vi.mocked(payApi.post).mockResolvedValue(ISSUANCE_RESPONSE);
    const { user, onCancel } = setup();

    await user.click(
      screen.getByRole("button", { name: "결제 카드 등록하기" }),
    );

    expect(payApi.post).toHaveBeenCalledWith(
      CARD_REGISTER_PATH,
      expect.objectContaining({
        token: "t1",
        redirectUri: "/mypage/subscribe",
      }),
    );
    expect(submittedForm()?.action).toBe("https://pay.example/register");
    expect(
      submittedForm()?.querySelector<HTMLInputElement>("[name=mid]")?.value,
    ).toBe("m1");
    expect(HTMLFormElement.prototype.submit).toHaveBeenCalledOnce();
    expect(onCancel).not.toHaveBeenCalled();
    expect(screen.getByRole("alertdialog")).toBeInTheDocument();
  });

  it("결제창 값을 받지 못하면 토스트로 알리고 다시 누를 수 있다", async () => {
    vi.mocked(payApi.post).mockRejectedValue(new Error("fail"));
    const { user } = setup();

    await user.click(
      screen.getByRole("button", { name: "결제 카드 등록하기" }),
    );

    expect(toast.error).toHaveBeenCalledWith(
      "카드를 등록하지 못했습니다. 다시 시도해 주세요.",
    );
    expect(HTMLFormElement.prototype.submit).not.toHaveBeenCalled();
    expect(
      screen.getByRole("button", { name: "결제 카드 등록하기" }),
    ).toBeEnabled();
  });

  it("돌아올 쿼리를 받으면 이니시스로 떠나기 전에 남긴다", async () => {
    vi.mocked(payApi.post).mockResolvedValue(ISSUANCE_RESPONSE);
    const { user } = setup({ panel: "checkout", plan: "pick" });

    await user.click(
      screen.getByRole("button", { name: "결제 카드 등록하기" }),
    );

    expect(JSON.parse(sessionStorage.getItem(RETURN_PARAMS_KEY) ?? "")).toEqual(
      { panel: "checkout", plan: "pick" },
    );
  });

  it("결제창 값을 받지 못하면 남긴 쿼리를 지운다", async () => {
    vi.mocked(payApi.post).mockRejectedValue(new Error("fail"));
    const { user } = setup({ panel: "checkout", plan: "pick" });

    await user.click(
      screen.getByRole("button", { name: "결제 카드 등록하기" }),
    );

    expect(sessionStorage.getItem(RETURN_PARAMS_KEY)).toBeNull();
  });

  it("취소는 onCancel을 부른다", async () => {
    const { user, onCancel } = setup();
    await user.click(screen.getByRole("button", { name: "취소" }));
    expect(onCancel).toHaveBeenCalledOnce();
  });
});
