import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import {
  createMemoryRouter,
  Link,
  RouterProvider,
  useNavigate,
} from "react-router";
import { SWRConfig } from "swr";

import { createEmptyDraft, saveCampaignStep } from "@/entities/campaign";

import { useFlagWarnedSteps } from "../model/use-flag-warned-steps";
import { useSaveBeforeLeave } from "../model/use-save-before-leave";
import {
  useSyncCurrentStep,
  useWizardNavigation,
} from "../model/use-wizard-navigation";
import { useRegisterWizardStore } from "../model/wizard-context";
import { RegisterBottomBar } from "./RegisterBottomBar";
import { RegisterWizardDialogs } from "./RegisterWizardDialogs";
import { RegisterWizardProvider } from "./RegisterWizardProvider";

import type { CampaignDetail } from "@/entities/campaign";

vi.mock("sonner", () => ({
  toast: Object.assign(vi.fn(), { success: vi.fn(), error: vi.fn() }),
}));

vi.mock("@/entities/campaign", async (importOriginal) => ({
  ...(await importOriginal<Record<string, unknown>>()),
  saveCampaignStep: vi.fn(),
}));

beforeEach(() => {
  vi.mocked(saveCampaignStep).mockReset().mockResolvedValue(undefined);
});

// 1단계를 채운 캠페인. 테스트에서 바꾼 단계만 저장 대상이 됨.
function createDetail(): CampaignDetail {
  const draft = {
    ...createEmptyDraft(),
    info: {
      name: "봄 체험단",
      brandIdx: 1,
      campaignType: "PRODUCT_DELIVERY" as const,
      startDate: "2026-12-01",
    },
  };
  return {
    campaignIdx: 15,
    campaignCode: "PB-00000000000015",
    serviceType: "PICK",
    productType: "BRAND",
    stage: "DRAFT",
    rawStatus: "DRAFT",
    isDemo: false,
    isDemoCompleted: false,
    rejectReason: null,
    brand: null,
    rawCampaignType: "PRODUCT_DELIVERY",
    endDate: null,
    draft,
    payment: null,
  };
}

// 누를 때마다 다른 값으로 바꿔, 직전에 저장한 값과 같아 보낼 것이 없어지는 일을 막음.
let editCount = 0;

function Harness() {
  const { currentStep, previousStep, goNext, goPrevious, saveTemporarily } =
    useWizardNavigation();
  useSyncCurrentStep();
  useFlagWarnedSteps();
  const leave = useSaveBeforeLeave();
  const navigate = useNavigate();
  const flaggedSteps = useRegisterWizardStore((state) => state.flaggedSteps);
  const pendingSave = useRegisterWizardStore((state) => state.pendingSave);
  const patchStepDraft = useRegisterWizardStore(
    (state) => state.patchStepDraft,
  );
  return (
    <>
      <output aria-label="현재 단계">{currentStep}</output>
      <output aria-label="경고 단계">{flaggedSteps.join(",")}</output>
      <button
        type="button"
        onClick={() => {
          editCount += 1;
          patchStepDraft("product", { productName: `새 제품 ${editCount}` });
        }}
      >
        값 바꾸기
      </button>
      <Link to="/campaign">나가기</Link>
      <button type="button" onClick={() => void navigate(-1)}>
        브라우저 뒤로가기
      </button>
      <RegisterBottomBar
        variant="default"
        preview={null}
        hasPrevious={previousStep !== null}
        isLastStep={false}
        isDemo={false}
        isPaying={false}
        pendingSave={pendingSave}
        onClickSave={() => void saveTemporarily()}
        onClickPrevious={goPrevious}
        onClickNext={goNext}
      />
      <RegisterWizardDialogs leave={leave} />
    </>
  );
}

function renderWizard(detail = createDetail()) {
  const router = createMemoryRouter(
    [
      {
        path: "/campaign/register/:campaignIdx",
        element: (
          <RegisterWizardProvider detail={detail}>
            <Harness />
          </RegisterWizardProvider>
        ),
      },
      { path: "/campaign", element: <p>캠페인 현황</p> },
    ],
    { initialEntries: ["/campaign", "/campaign/register/15?step=product"] },
  );
  return render(
    <SWRConfig value={{ provider: () => new Map() }}>
      <RouterProvider router={router} />
    </SWRConfig>,
  );
}

/** 저장 요청을 붙잡아 두고, 원할 때 끝내게 함. */
function holdSave() {
  let finish: () => void = () => {};
  vi.mocked(saveCampaignStep).mockImplementationOnce(
    () => new Promise((resolve) => (finish = () => resolve(undefined))),
  );
  return () => finish();
}

describe("단계 이동 저장 중 표시", () => {
  it("'다음'은 저장하는 동안 Loading이고 다른 버튼을 막으며, 다시 눌러도 한 번만 저장한 뒤 옮긴다", async () => {
    const user = userEvent.setup();
    renderWizard();
    const finish = holdSave();

    await user.click(screen.getByRole("button", { name: "값 바꾸기" }));
    await user.click(screen.getByRole("button", { name: /다음/ }));

    const next = screen.getByRole("button", { name: /다음/ });
    expect(next).toHaveAttribute("aria-busy", "true");
    expect(next).toBeDisabled();
    expect(screen.getByRole("button", { name: /이전/ })).toBeDisabled();
    expect(screen.getByRole("button", { name: "임시저장" })).toBeDisabled();

    await user.click(next);
    expect(saveCampaignStep).toHaveBeenCalledTimes(1);
    expect(screen.getByLabelText("현재 단계")).toHaveTextContent("product");

    finish();
    await waitFor(() =>
      expect(screen.getByLabelText("현재 단계")).toHaveTextContent("creator"),
    );
    expect(saveCampaignStep).toHaveBeenCalledTimes(1);
    expect(screen.getByRole("button", { name: /다음/ })).not.toHaveAttribute(
      "aria-busy",
    );
  });

  it("'이전'과 '임시저장'은 누른 버튼에 Loading을 표시한다", async () => {
    const user = userEvent.setup();
    renderWizard();

    let finish = holdSave();
    await user.click(screen.getByRole("button", { name: "값 바꾸기" }));
    await user.click(screen.getByRole("button", { name: "임시저장" }));
    expect(screen.getByRole("button", { name: "임시저장" })).toHaveAttribute(
      "aria-busy",
      "true",
    );
    expect(screen.getByRole("button", { name: /다음/ })).not.toHaveAttribute(
      "aria-busy",
    );
    finish();
    await waitFor(() =>
      expect(
        screen.getByRole("button", { name: "임시저장" }),
      ).not.toBeDisabled(),
    );

    finish = holdSave();
    await user.click(screen.getByRole("button", { name: "값 바꾸기" }));
    await user.click(screen.getByRole("button", { name: /이전/ }));
    expect(screen.getByRole("button", { name: /이전/ })).toHaveAttribute(
      "aria-busy",
      "true",
    );
    expect(screen.getByRole("button", { name: /다음/ })).toBeDisabled();
    finish();
    await waitFor(() =>
      expect(screen.getByLabelText("현재 단계")).toHaveTextContent(
        "campaign-info",
      ),
    );
  });

  it("'다음' 저장 중에 떠나면 단계를 옮기지 않고, 떠나기 저장이 끝날 때까지 Loading을 유지한 뒤 떠난다", async () => {
    const user = userEvent.setup();
    renderWizard();
    const finishNext = holdSave();
    const finishLeave = holdSave();

    await user.click(screen.getByRole("button", { name: "값 바꾸기" }));
    await user.click(screen.getByRole("button", { name: /다음/ }));
    // 저장 중에 고친 값은 떠나기 저장이 보냄.
    await user.click(screen.getByRole("button", { name: "값 바꾸기" }));
    await user.click(screen.getByRole("link", { name: "나가기" }));

    finishNext();
    await waitFor(() => expect(saveCampaignStep).toHaveBeenCalledTimes(2));
    expect(screen.getByRole("button", { name: /다음/ })).toHaveAttribute(
      "aria-busy",
      "true",
    );
    expect(screen.getByLabelText("현재 단계")).toHaveTextContent("product");

    finishLeave();
    expect(await screen.findByText("캠페인 현황")).toBeInTheDocument();
  });

  it("'다음' 저장 중에 뒤로가기를 하면 저장이 끝나도 단계를 옮기지 않고 떠나기 알럿을 유지한다", async () => {
    const user = userEvent.setup();
    renderWizard();
    const finishNext = holdSave();

    await user.click(screen.getByRole("button", { name: "값 바꾸기" }));
    await user.click(screen.getByRole("button", { name: /다음/ }));
    await user.click(screen.getByRole("button", { name: "브라우저 뒤로가기" }));
    expect(await screen.findByRole("alertdialog")).toBeInTheDocument();

    finishNext();
    // 알럿이 열려 있어 뒤 화면은 접근성 트리에서 빠짐.
    await waitFor(() =>
      expect(
        screen.getByRole("button", { name: /다음/, hidden: true }),
      ).not.toHaveAttribute("aria-busy"),
    );
    expect(screen.getByLabelText("현재 단계")).toHaveTextContent("product");
    expect(screen.getByRole("alertdialog")).toBeInTheDocument();
  });

  it("떠나기 알럿의 '저장'은 저장하는 동안 알럿 버튼을 모두 막고, 저장이 끝나면 떠난다", async () => {
    const user = userEvent.setup();
    renderWizard();
    const finish = holdSave();

    await user.click(screen.getByRole("button", { name: "값 바꾸기" }));
    await user.click(screen.getByRole("button", { name: "브라우저 뒤로가기" }));
    const dialog = within(await screen.findByRole("alertdialog"));
    await user.click(dialog.getByRole("button", { name: "저장" }));

    expect(saveCampaignStep).toHaveBeenCalledTimes(1);
    expect(dialog.getByRole("button", { name: "저장" })).toBeDisabled();
    expect(dialog.getByRole("button", { name: "나가기" })).toBeDisabled();
    expect(dialog.getByRole("button", { name: "취소" })).toBeDisabled();

    finish();
    expect(await screen.findByText("캠페인 현황")).toBeInTheDocument();
  });

  it("떠나기 알럿의 '나가기'는 저장하지 않고 떠난다", async () => {
    const user = userEvent.setup();
    renderWizard();

    await user.click(screen.getByRole("button", { name: "값 바꾸기" }));
    await user.click(screen.getByRole("button", { name: "브라우저 뒤로가기" }));
    await user.click(
      within(await screen.findByRole("alertdialog")).getByRole("button", {
        name: "나가기",
      }),
    );

    expect(await screen.findByText("캠페인 현황")).toBeInTheDocument();
    expect(saveCampaignStep).not.toHaveBeenCalled();
  });

  it("떠나기 알럿의 '취소'는 저장하지 않고 작성 화면에 머문다", async () => {
    const user = userEvent.setup();
    renderWizard();

    await user.click(screen.getByRole("button", { name: "값 바꾸기" }));
    await user.click(screen.getByRole("button", { name: "브라우저 뒤로가기" }));
    await user.click(
      within(await screen.findByRole("alertdialog")).getByRole("button", {
        name: "취소",
      }),
    );

    await waitFor(() =>
      expect(screen.queryByRole("alertdialog")).not.toBeInTheDocument(),
    );
    expect(screen.getByLabelText("현재 단계")).toHaveTextContent("product");
    expect(saveCampaignStep).not.toHaveBeenCalled();
  });
});

describe("경고가 붙었던 단계 기억", () => {
  it("다른 단계를 보는 동안 사이드바 경고가 붙은 단계만 기억한다", async () => {
    const user = userEvent.setup();
    renderWizard();

    // 2단계를 보는 동안에는 지금 단계라서 경고가 없고(입력 전), 기억하는 단계도 없음.
    expect(screen.getByLabelText("경고 단계")).toHaveTextContent("");

    await user.click(screen.getByRole("button", { name: "값 바꾸기" }));
    await user.click(screen.getByRole("button", { name: /다음/ }));
    await waitFor(() =>
      expect(screen.getByLabelText("현재 단계")).toHaveTextContent("creator"),
    );

    // 일부만 입력한 2단계를 떠나 3단계를 보면 2단계에 경고가 붙고, 지금 보는 3단계는 기억하지 않음.
    expect(screen.getByLabelText("경고 단계")).toHaveTextContent("product");
    expect(screen.getByLabelText("경고 단계")).not.toHaveTextContent("creator");
  });
});
