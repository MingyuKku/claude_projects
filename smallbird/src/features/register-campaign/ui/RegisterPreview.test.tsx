import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { createMemoryRouter, RouterProvider } from "react-router";
import { toast } from "sonner";
import { SWRConfig } from "swr";

import { createEmptyDraft, saveCampaignStep } from "@/entities/campaign";

import { applyDraftDefaults } from "../model/draft-defaults";
import { useOpenPreview } from "../model/use-open-preview";
import { useRegisterWizardStore } from "../model/wizard-context";
import { RegisterBottomBar } from "./RegisterBottomBar";
import { RegisterPreviewDialog } from "./RegisterPreviewDialog";
import { RegisterWizardProvider } from "./RegisterWizardProvider";

import type { CampaignDetail } from "@/entities/campaign";

vi.mock("sonner", () => ({
  toast: Object.assign(vi.fn(), { success: vi.fn(), error: vi.fn() }),
}));

// 개발자 PC 의 .env.local(VITE_INFLUENCER_ORIGIN)에 테스트가 휘둘리지 않게 비워 둠.
vi.mock("@/shared/config/env", () => ({
  ENV: { influencerOrigin: undefined },
}));

vi.mock("@/entities/campaign", async (importOriginal) => ({
  ...(await importOriginal<Record<string, unknown>>()),
  saveCampaignStep: vi.fn(),
}));

const PREVIEW_URL =
  "https://stage.bigbird.co.kr/detail/?code=PB-00000000000015&previewMode=true&embed=true";

beforeEach(() => {
  vi.mocked(saveCampaignStep).mockReset().mockResolvedValue(undefined);
  vi.mocked(toast.error).mockReset();
});

afterEach(() => {
  vi.restoreAllMocks();
});

function createDetail(): CampaignDetail {
  const saved = {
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
    draft: applyDraftDefaults(saved, { hasServerCampaignType: true }),
    payment: null,
  };
}

let editCount = 0;

function Harness() {
  const { previewUrl, openPreview, closePreview } = useOpenPreview();
  const pendingSave = useRegisterWizardStore((state) => state.pendingSave);
  const patchStepDraft = useRegisterWizardStore(
    (state) => state.patchStepDraft,
  );
  return (
    <>
      <button
        type="button"
        onClick={() => {
          editCount += 1;
          patchStepDraft("product", { productName: `새 제품 ${editCount}` });
        }}
      >
        값 바꾸기
      </button>
      <RegisterBottomBar
        variant="default"
        preview={{ isEnabled: true, onClick: () => void openPreview() }}
        hasPrevious
        isLastStep={false}
        isDemo={false}
        isPaying={false}
        pendingSave={pendingSave}
        onClickSave={() => {}}
        onClickPrevious={() => {}}
        onClickNext={() => {}}
      />
      <RegisterPreviewDialog url={previewUrl} onClose={closePreview} />
    </>
  );
}

function renderWizard() {
  const router = createMemoryRouter(
    [
      {
        path: "/campaign/register/:campaignIdx",
        element: (
          <RegisterWizardProvider detail={createDetail()}>
            <Harness />
          </RegisterWizardProvider>
        ),
      },
    ],
    { initialEntries: ["/campaign/register/15?step=intro"] },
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

describe("5단계 미리보기", () => {
  it("누르면 저장한 뒤 인플루언서 상세 화면을 모달 안 iframe 으로 연다", async () => {
    const user = userEvent.setup();
    renderWizard();
    const finish = holdSave();

    await user.click(screen.getByRole("button", { name: "값 바꾸기" }));
    await user.click(screen.getByRole("button", { name: "미리보기" }));

    // 저장이 끝나기 전에는 열리지 않음.
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();

    finish();
    const dialog = await screen.findByRole("dialog", { name: "미리보기" });
    expect(within(dialog).getByTitle("미리보기")).toHaveAttribute(
      "src",
      PREVIEW_URL,
    );
    expect(within(dialog).getByTitle("미리보기")).toHaveAttribute(
      "allow",
      "clipboard-write",
    );
  });

  it("저장하는 동안 버튼을 막아 다시 눌러도 저장을 한 번만 한다", async () => {
    const user = userEvent.setup();
    renderWizard();
    const finish = holdSave();

    await user.click(screen.getByRole("button", { name: "값 바꾸기" }));
    await user.click(screen.getByRole("button", { name: "미리보기" }));
    expect(screen.getByRole("button", { name: "미리보기" })).toBeDisabled();
    await user.click(screen.getByRole("button", { name: "미리보기" }));
    expect(saveCampaignStep).toHaveBeenCalledTimes(1);

    finish();
    await screen.findByRole("dialog", { name: "미리보기" });
  });

  it("닫기를 누르면 모달이 닫히고, 다시 누르면 새로 연다", async () => {
    const user = userEvent.setup();
    renderWizard();

    await user.click(screen.getByRole("button", { name: "값 바꾸기" }));
    await user.click(screen.getByRole("button", { name: "미리보기" }));
    const dialog = await screen.findByRole("dialog", { name: "미리보기" });

    await user.click(within(dialog).getByRole("button", { name: "닫기" }));
    await waitFor(() =>
      expect(screen.queryByRole("dialog")).not.toBeInTheDocument(),
    );

    await user.click(screen.getByRole("button", { name: "미리보기" }));
    expect(
      await screen.findByRole("dialog", { name: "미리보기" }),
    ).toBeInTheDocument();
  });

  it("저장에 실패하면 모달을 열지 않고 실패 토스트를 띄운다", async () => {
    const user = userEvent.setup();
    renderWizard();
    vi.mocked(saveCampaignStep).mockRejectedValueOnce(new Error("fail"));

    await user.click(screen.getByRole("button", { name: "값 바꾸기" }));
    await user.click(screen.getByRole("button", { name: "미리보기" }));

    await waitFor(() =>
      expect(toast.error).toHaveBeenCalledWith(
        "저장에 실패하였습니다. 다시 시도해 주세요.",
      ),
    );
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });
});
