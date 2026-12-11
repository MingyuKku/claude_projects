import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router";

import { createEmptyDraft } from "@/entities/campaign";

import { useRegisterWizardStore } from "../../model/wizard-context";
import { RegisterWizardProvider } from "../RegisterWizardProvider";
import { ConditionsStep } from "./conditions/ConditionsStep";
import { PolicyAgreementList, PolicyStep } from "./policy/PolicyStep";

import type { CampaignDetail, CampaignDraft } from "@/entities/campaign";
import type { ReactNode } from "react";

function createDetail(patch?: (draft: CampaignDraft) => void): CampaignDetail {
  const draft = createEmptyDraft();
  patch?.(draft);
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
    rawCampaignType: null,
    endDate: null,
    draft,
    payment: null,
  };
}

function renderStep(step: ReactNode, detail = createDetail()) {
  render(
    <MemoryRouter>
      <RegisterWizardProvider detail={detail}>{step}</RegisterWizardProvider>
    </MemoryRouter>,
  );
}

describe("ConditionsStep", () => {
  it("포스팅 유지기간은 3·6·12개월 중 하나만 고른다", async () => {
    const user = userEvent.setup();
    renderStep(<ConditionsStep />);

    expect(screen.getAllByRole("radio", { name: /개월$/ })).toHaveLength(3);
    expect(screen.queryByRole("radio", { name: "직접 입력" })).toBeNull();

    await user.click(screen.getByRole("radio", { name: "6개월" }));
    expect(screen.getByRole("radio", { name: "6개월" })).toBeChecked();

    await user.click(screen.getByRole("radio", { name: "12개월" }));
    expect(screen.getByRole("radio", { name: "6개월" })).not.toBeChecked();
    expect(screen.getByRole("radio", { name: "12개월" })).toBeChecked();
  });

  it("선택지 밖의 값(옛 직접 입력)이 저장돼 있으면 아무것도 고르지 않은 것으로 보인다", () => {
    renderStep(
      <ConditionsStep />,
      createDetail((draft) => {
        draft.conditions.postingPeriodMonths = 24;
      }),
    );

    for (const radio of screen.getAllByRole("radio", { name: /개월$/ })) {
      expect(radio).not.toBeChecked();
    }
  });
});

describe("PolicyStep", () => {
  it("결제하기로 막힌 뒤에는 동의하지 않은 약관을 오류로 표시하고, 동의하면 풀린다", async () => {
    const user = userEvent.setup();

    function AttemptButton() {
      const markPaymentAttempted = useRegisterWizardStore(
        (state) => state.markPaymentAttempted,
      );
      return (
        <button type="button" onClick={markPaymentAttempted}>
          결제 시도
        </button>
      );
    }

    renderStep(
      <>
        <AttemptButton />
        <PolicyStep />
      </>,
    );
    const all = screen.getByRole("checkbox", { name: "약관 전체 동의" });

    expect(all).not.toHaveAttribute("aria-invalid");

    await user.click(screen.getByRole("button", { name: "결제 시도" }));

    expect(all).toHaveAttribute("aria-invalid", "true");

    await user.click(all);

    expect(all).not.toHaveAttribute("aria-invalid");
  });

  it("약관 전체 동의는 4개를 한꺼번에 켜고 끈다", async () => {
    const user = userEvent.setup();
    renderStep(<PolicyStep />);

    await user.click(screen.getByRole("checkbox", { name: "약관 전체 동의" }));

    for (const checkbox of screen.getAllByRole("checkbox")) {
      expect(checkbox).toBeChecked();
    }

    await user.click(screen.getByRole("checkbox", { name: "약관 전체 동의" }));

    for (const checkbox of screen.getAllByRole("checkbox")) {
      expect(checkbox).not.toBeChecked();
    }
  });

  it("7단계는 캠페인 정책만 받고, 켜면 전체 동의도 켜진다", async () => {
    const user = userEvent.setup();
    renderStep(<PolicyStep />);

    expect(screen.getAllByRole("checkbox")).toHaveLength(2);

    await user.click(
      screen.getByRole("checkbox", { name: "캠페인 운영 정책 동의" }),
    );

    expect(
      screen.getByRole("checkbox", { name: "약관 전체 동의" }),
    ).toBeChecked();
  });

  it("전문이 있는 서비스 이용약관·개인정보 처리방침은 8단계 정책에 있다", () => {
    renderStep(<PolicyAgreementList group="payment" />);

    expect(
      screen.getByRole("button", { name: "서비스 이용약관" }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "개인정보 처리방침" }),
    ).toBeInTheDocument();
    expect(screen.getAllByRole("button")).toHaveLength(2);
    expect(
      screen.queryByRole("checkbox", { name: "캠페인 운영 정책 동의" }),
    ).not.toBeInTheDocument();
  });

  it("7단계와 8단계 정책은 서로 다른 동의라 한쪽 전체 동의가 다른 쪽을 켜지 않는다", async () => {
    const user = userEvent.setup();
    renderStep(
      <>
        <PolicyStep />
        <PolicyAgreementList group="payment" />
      </>,
    );

    await user.click(
      screen.getAllByRole("checkbox", { name: "약관 전체 동의" })[0]!,
    );

    expect(
      screen.getByRole("checkbox", { name: "캠페인 운영 정책 동의" }),
    ).toBeChecked();
    for (const name of [
      "서비스 이용약관 동의",
      "개인정보 처리방침 동의",
      "리워드 및 결제 관련 정책 동의",
    ]) {
      expect(screen.getByRole("checkbox", { name })).not.toBeChecked();
    }

    await user.click(
      screen.getAllByRole("checkbox", { name: "약관 전체 동의" })[1]!,
    );
    await user.click(
      screen.getAllByRole("checkbox", { name: "약관 전체 동의" })[1]!,
    );

    expect(
      screen.getByRole("checkbox", { name: "캠페인 운영 정책 동의" }),
    ).toBeChecked();
  });
});
