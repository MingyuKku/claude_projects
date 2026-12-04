import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router";

import { createEmptyDraft } from "@/entities/campaign";

import { useRegisterWizardStore } from "../../../model/wizard-context";
import { RegisterWizardProvider } from "../../RegisterWizardProvider";
import { PaymentStep } from "./PaymentStep";

import type { CampaignDetail } from "@/entities/campaign";

const balanceState = vi.hoisted(() => ({
  balance: undefined as { amount: number } | undefined,
}));

vi.mock("@/entities/bigbird-money", async (importOriginal) => ({
  ...(await importOriginal<Record<string, unknown>>()),
  useBigbirdMoneyBalance: () => ({ balance: balanceState.balance }),
}));

// AI 포스팅 가이드(부가세 포함 11,000원)를 고른 캠페인. 안 고르면 결제 금액이 0원임.
function createDetail(
  addOns: CampaignDetail["draft"]["addOns"],
  stage: "DRAFT" | "REJECTED" = "DRAFT",
) {
  const draft = createEmptyDraft();
  draft.addOns = addOns;
  return {
    campaignIdx: 15,
    campaignCode: "PB-00000000000015",
    serviceType: "PICK",
    productType: "BRAND",
    stage,
    rawStatus: stage,
    isDemo: false,
    isDemoCompleted: false,
    rejectReason: null,
    brand: null,
    rawCampaignType: null,
    endDate: null,
    draft,
    payment: null,
  } as CampaignDetail;
}

function ForceChargeButton() {
  const markChargeForced = useRegisterWizardStore(
    (state) => state.markChargeForced,
  );
  return (
    <button type="button" onClick={markChargeForced}>
      서버 잔액 부족
    </button>
  );
}

function renderPayment(
  addOns: CampaignDetail["draft"]["addOns"],
  stage: "DRAFT" | "REJECTED" = "DRAFT",
) {
  return render(
    <MemoryRouter>
      <RegisterWizardProvider detail={createDetail(addOns, stage)}>
        <ForceChargeButton />
        <PaymentStep chargeSlot={<p>충전 입력 영역</p>} />
      </RegisterWizardProvider>
    </MemoryRouter>,
  );
}

describe("PaymentStep 결제 수단", () => {
  it("잔액이 충분하면 결제 예정 금액과 예상 잔액을 보이고 충전 영역은 숨긴다", () => {
    balanceState.balance = { amount: 50_000 };
    renderPayment(["POSTING_GUIDE"]);

    expect(screen.getByText("결제 예정 금액")).toBeInTheDocument();
    expect(screen.getByText("결제 후 예상 잔액")).toBeInTheDocument();
    expect(screen.getByText("39,000원")).toBeInTheDocument();
    expect(screen.queryByText("충전 입력 영역")).not.toBeInTheDocument();
  });

  it("잔액이 부족하면 예상 잔액을 빨간 음수로 보이고 충전 영역을 보인다", () => {
    balanceState.balance = { amount: 5_000 };
    renderPayment(["POSTING_GUIDE"]);

    expect(screen.getByText("-6,000원")).toHaveClass("text-destructive");
    expect(screen.getByText("충전 입력 영역")).toBeInTheDocument();
  });

  it("잔액을 아직 못 읽었으면 예상 잔액은 대시이고 충전 영역을 보인다", () => {
    balanceState.balance = undefined;
    renderPayment(["POSTING_GUIDE"]);

    expect(
      screen.getByText("결제 후 예상 잔액").parentElement,
    ).toHaveTextContent("—");
    expect(screen.getByText("충전 입력 영역")).toBeInTheDocument();
  });

  it("결제 금액이 0원이면 잔액이 없어도 충전 영역을 숨긴다", () => {
    balanceState.balance = { amount: 0 };
    renderPayment([]);

    expect(screen.queryByText("충전 입력 영역")).not.toBeInTheDocument();
  });

  it("서버가 잔액 부족으로 응답하면 화면 잔액이 충분해 보여도 충전 영역을 보인다", async () => {
    const user = userEvent.setup();
    balanceState.balance = { amount: 50_000 };
    renderPayment(["POSTING_GUIDE"]);

    expect(screen.queryByText("충전 입력 영역")).not.toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "서버 잔액 부족" }));

    expect(screen.getByText("충전 입력 영역")).toBeInTheDocument();
  });
});

describe("PaymentStep 반려 뒤 수정 모드", () => {
  it("결제 수단·충전 영역은 그리지 않고 결제 요약을 이미 낸 금액으로 보인다", () => {
    balanceState.balance = { amount: 50_000 };
    renderPayment(["POSTING_GUIDE"], "REJECTED");

    expect(screen.queryByText("결제 수단")).not.toBeInTheDocument();
    expect(screen.queryByText("결제 예정 금액")).not.toBeInTheDocument();
    expect(screen.queryByText("결제 후 예상 잔액")).not.toBeInTheDocument();
    expect(screen.queryByText("충전 입력 영역")).not.toBeInTheDocument();
    expect(screen.getByText("결제 완료 금액")).toBeInTheDocument();
    expect(screen.queryByText("총 결제 금액")).not.toBeInTheDocument();
    expect(
      screen.getByText("재승인 요청에는 추가 결제가 없습니다."),
    ).toBeInTheDocument();
  });

  it("일반 등록에서는 기존 결제 문구를 그대로 쓴다", () => {
    balanceState.balance = { amount: 50_000 };
    renderPayment(["POSTING_GUIDE"]);

    expect(screen.getByText("총 결제 금액")).toBeInTheDocument();
    expect(screen.queryByText("결제 완료 금액")).not.toBeInTheDocument();
  });
});

describe("PaymentStep 결제 요약 부가서비스 표기", () => {
  it("PICK형에서 고른 원고컨펌은 결제 상품에 '매칭 시 결제'로 함께 보이고 총액에는 넣지 않는다", () => {
    balanceState.balance = { amount: 50_000 };
    renderPayment(["POSTING_GUIDE", "MANUSCRIPT_CONFIRM"]);

    expect(
      screen.getByText("포스팅 가이드, 원고컨펌(매칭 시 결제)"),
    ).toBeInTheDocument();
    expect(screen.getByText("총 결제 금액").parentElement).toHaveTextContent(
      "11,000원",
    );
  });

  it("원고컨펌만 골라도 결제 상품이 비어 보이지 않고 금액은 0원이다", () => {
    balanceState.balance = { amount: 50_000 };
    renderPayment(["MANUSCRIPT_CONFIRM"]);

    expect(screen.getByText("원고컨펌(매칭 시 결제)")).toBeInTheDocument();
    expect(screen.getByText("총 결제 금액").parentElement).toHaveTextContent(
      "0원",
    );
  });

  it("매칭 시 결제할 부가서비스가 없으면 표기를 붙이지 않는다", () => {
    balanceState.balance = { amount: 50_000 };
    renderPayment(["POSTING_GUIDE"]);

    expect(screen.queryByText(/매칭 시 결제/)).not.toBeInTheDocument();
  });
});
