import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router";
import { SWRConfig } from "swr";

import { ApiError, memberApi } from "@/shared/api";

import { JoinWizard } from "./JoinWizard";

import type * as SharedApi from "@/shared/api";

vi.mock("@/shared/api", async (importOriginal) => ({
  ...(await importOriginal<typeof SharedApi>()),
  memberApi: { get: vi.fn(), post: vi.fn() },
}));

const post = vi.mocked(memberApi.post);
const get = vi.mocked(memberApi.get);

const CHECK_PATH = "/check/companyRegistrationNumber/1";
const DUPLICATE_MESSAGE = "이미 가입된 사업자등록번호입니다";

function checkCalls() {
  return post.mock.calls.filter(([path]) => path === CHECK_PATH);
}

async function openCompanyStep() {
  const user = userEvent.setup();
  render(
    <SWRConfig value={{ provider: () => new Map() }}>
      <MemoryRouter>
        <JoinWizard />
      </MemoryRouter>
    </SWRConfig>,
  );
  await user.click(screen.getByRole("button", { name: /본인인증 건너뛰기/ }));
  await user.click(
    screen.getByRole("button", { name: /다음 단계로 건너뛰기/ }),
  );
  return { user, input: screen.getByLabelText("사업자 등록번호") };
}

describe("사업자등록번호 중복확인", () => {
  beforeEach(() => {
    post.mockReset();
    get.mockReset();
    get.mockResolvedValue({ category: [] });
  });

  it("10자리를 다 입력하면 자동으로 확인하고, 중복이면 안내와 가려진 기존 아이디를 보여 준다", async () => {
    post.mockResolvedValue({ result: 1, ids: ["Tokk******", "conc*******"] });
    const { user, input } = await openCompanyStep();

    await user.type(input, "1234567890");

    expect(await screen.findByText(DUPLICATE_MESSAGE)).toBeInTheDocument();
    expect(
      screen.getByText("가입 아이디: Tokk******, conc*******"),
    ).toBeInTheDocument();
    expect(post).toHaveBeenCalledWith(CHECK_PATH, {
      companyRegistrationNumber: "1234567890",
    });
    expect(input).toHaveAttribute("aria-invalid", "true");
  });

  // 서버가 중복인데 아이디 목록 없이 주는 경우가 실제로 있음.
  it("기존 아이디가 없어도 중복 안내는 보여 준다", async () => {
    post.mockResolvedValue({ result: 1, ids: [] });
    const { user, input } = await openCompanyStep();

    await user.type(input, "1234567890");

    expect(await screen.findByText(DUPLICATE_MESSAGE)).toBeInTheDocument();
    expect(screen.queryByText(/가입 아이디:/)).not.toBeInTheDocument();
  });

  it("10자리 미만이면 확인을 보내지 않는다", async () => {
    const { user, input } = await openCompanyStep();

    await user.type(input, "123456789");
    await user.tab();

    // 입력 멈춤 확인(300ms)이 있었다면 이 시간 안에 나갔을 것임.
    await new Promise((resolve) => setTimeout(resolve, 500));
    expect(checkCalls()).toHaveLength(0);
  });

  it("사용 가능하면 아무 안내도 보이지 않는다", async () => {
    post.mockResolvedValue({ result: -1, ids: [] });
    const { user, input } = await openCompanyStep();

    await user.type(input, "1234567890");
    await waitFor(() => expect(checkCalls()).toHaveLength(1));

    expect(screen.queryByText(DUPLICATE_MESSAGE)).not.toBeInTheDocument();
    expect(input).not.toHaveAttribute("aria-invalid", "true");
  });

  it("확인하지 못해도 안내하지 않는다", async () => {
    post.mockRejectedValue(new Error("network"));
    const { user, input } = await openCompanyStep();

    await user.type(input, "1234567890");
    await waitFor(() => expect(checkCalls()).toHaveLength(1));

    expect(screen.queryByText(DUPLICATE_MESSAGE)).not.toBeInTheDocument();
  });

  it("번호를 고치면 이전 안내가 사라진다", async () => {
    post.mockResolvedValue({ result: 1, ids: ["Tokk******"] });
    const { user, input } = await openCompanyStep();
    await user.type(input, "1234567890");
    await screen.findByText(DUPLICATE_MESSAGE);

    await user.type(input, "{Backspace}");

    expect(screen.queryByText(DUPLICATE_MESSAGE)).not.toBeInTheDocument();
    expect(screen.queryByText(/가입 아이디:/)).not.toBeInTheDocument();
  });

  // 요청 중에 번호를 바꾸면, 늦게 도착한 이전 번호의 응답이 지금 입력을 덮어쓰면 안 됨.
  it("번호를 바꾼 뒤 늦게 도착한 이전 번호의 응답은 무시한다", async () => {
    let resolveFirst: (value: unknown) => void = () => {};
    post.mockImplementationOnce(
      () =>
        new Promise((resolve) => {
          resolveFirst = resolve;
        }),
    );
    post.mockResolvedValue({ result: -1, ids: [] });
    const { user, input } = await openCompanyStep();

    await user.type(input, "1234567890");
    await waitFor(() => expect(checkCalls()).toHaveLength(1));
    await user.type(input, "{Backspace}");
    resolveFirst({ result: 1, ids: ["Tokk******"] });

    await new Promise((resolve) => setTimeout(resolve, 100));
    expect(screen.queryByText(DUPLICATE_MESSAGE)).not.toBeInTheDocument();
  });

  // 중복확인을 거쳤어도 같은 번호로 먼저 가입된 경우 서버가 가입을 거절함. 약관 단계에서 이를 받으면
  // 회사 정보 단계로 돌아가 같은 안내를 보여야 함.
  it("가입 제출이 사업자등록번호 중복으로 거절되면 회사 정보 단계로 돌아가 안내한다", async () => {
    post.mockImplementation((path: string) =>
      path === "/join/1"
        ? Promise.reject(
            new ApiError(409, {
              result: false,
              reason: "duplicate_company_registration_number",
            }),
          )
        : Promise.resolve({}),
    );
    const { user } = await openCompanyStep();
    // 개발 편의 버튼으로 약관 단계까지 간 뒤 가입을 제출함.
    await user.click(
      screen.getByRole("button", { name: /다음 단계로 건너뛰기/ }),
    );
    await user.click(
      screen.getByRole("checkbox", { name: /모든 항목에 동의/ }),
    );
    await user.click(screen.getByRole("button", { name: "환영합니다" }));

    expect(await screen.findByText("2. 회사 정보")).toBeInTheDocument();
    expect(screen.getByText(DUPLICATE_MESSAGE)).toBeInTheDocument();
    expect(screen.queryByText("가입 실패하였습니다")).not.toBeInTheDocument();
  });
});
