import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { createMemoryRouter, RouterProvider } from "react-router";
import { toast } from "sonner";
import { SWRConfig } from "swr";

import { createEmptyDraft, saveCampaignStep } from "@/entities/campaign";

import { applyDraftDefaults } from "../model/draft-defaults";
import { useOpenPreview } from "../model/use-open-preview";
import { useRegisterWizardStore } from "../model/wizard-context";
import { RegisterBottomBar } from "./RegisterBottomBar";
import { RegisterWizardProvider } from "./RegisterWizardProvider";

import type { CampaignDetail } from "@/entities/campaign";

vi.mock("sonner", () => ({
  toast: Object.assign(vi.fn(), { success: vi.fn(), error: vi.fn() }),
}));

vi.mock("@/entities/campaign", async (importOriginal) => ({
  ...(await importOriginal<Record<string, unknown>>()),
  saveCampaignStep: vi.fn(),
}));

const PREVIEW_URL =
  "https://stage.bigbird.co.kr/detail/?code=PB-00000000000015&previewMode=true";

interface FakeWindow {
  opener: unknown;
  location: { href: string };
  close: ReturnType<typeof vi.fn>;
}

let fakeWindow: FakeWindow;

beforeEach(() => {
  vi.mocked(saveCampaignStep).mockReset().mockResolvedValue(undefined);
  vi.mocked(toast.error).mockReset();
  fakeWindow = { opener: {}, location: { href: "" }, close: vi.fn() };
  vi.spyOn(window, "open").mockReturnValue(fakeWindow as unknown as Window);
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
  const openPreview = useOpenPreview();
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
  it("누르면 바로 빈 탭을 열고, 저장이 끝나면 인플루언서 상세 주소를 넣는다", async () => {
    const user = userEvent.setup();
    renderWizard();
    const finish = holdSave();

    await user.click(screen.getByRole("button", { name: "값 바꾸기" }));
    await user.click(screen.getByRole("button", { name: "미리보기" }));

    expect(window.open).toHaveBeenCalledWith("", "_blank");
    expect(fakeWindow.opener).toBeNull();
    expect(fakeWindow.location.href).toBe("");

    finish();
    await waitFor(() => expect(fakeWindow.location.href).toBe(PREVIEW_URL));
    expect(fakeWindow.close).not.toHaveBeenCalled();
  });

  it("저장하는 동안 버튼을 막아 다시 눌러도 탭을 한 번만 연다", async () => {
    const user = userEvent.setup();
    renderWizard();
    const finish = holdSave();

    await user.click(screen.getByRole("button", { name: "값 바꾸기" }));
    await user.click(screen.getByRole("button", { name: "미리보기" }));
    expect(screen.getByRole("button", { name: "미리보기" })).toBeDisabled();
    await user.click(screen.getByRole("button", { name: "미리보기" }));
    expect(window.open).toHaveBeenCalledTimes(1);

    finish();
    await waitFor(() => expect(fakeWindow.location.href).toBe(PREVIEW_URL));
    expect(screen.getByRole("button", { name: "미리보기" })).toBeEnabled();
  });

  it("저장에 실패하면 열어 둔 탭을 닫고 실패 토스트를 띄운다", async () => {
    const user = userEvent.setup();
    renderWizard();
    vi.mocked(saveCampaignStep).mockRejectedValueOnce(new Error("fail"));

    await user.click(screen.getByRole("button", { name: "값 바꾸기" }));
    await user.click(screen.getByRole("button", { name: "미리보기" }));

    await waitFor(() => expect(fakeWindow.close).toHaveBeenCalled());
    expect(fakeWindow.location.href).toBe("");
    expect(toast.error).toHaveBeenCalledWith(
      "저장에 실패하였습니다. 다시 시도해 주세요.",
    );
  });

  it("팝업이 차단되면 저장하지 않고 안내 토스트를 띄운다", async () => {
    const user = userEvent.setup();
    vi.mocked(window.open).mockReturnValue(null);
    renderWizard();

    await user.click(screen.getByRole("button", { name: "값 바꾸기" }));
    await user.click(screen.getByRole("button", { name: "미리보기" }));

    expect(toast.error).toHaveBeenCalledWith(
      "팝업이 차단되었습니다. 팝업을 허용한 뒤 다시 시도해 주세요.",
    );
    expect(saveCampaignStep).not.toHaveBeenCalled();
  });
});
