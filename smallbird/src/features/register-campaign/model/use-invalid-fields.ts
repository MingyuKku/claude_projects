import { useMemo } from "react";

import { getInvalidFields } from "./step-completion";
import { useRegisterWizardStore } from "./wizard-context";

import type { CampaignDraftStep } from "@/entities/campaign";

const NO_FIELDS: ReadonlySet<string> = new Set();

/**
 * 단계 화면에서 오류 테두리를 보일 칸. 사이드바 경고가 붙었던 단계를 열었거나 "결제하기"로 막힌 뒤에만 보임
 * (처음 여는 빈 단계와 입력 도중에는 보이지 않음, 스펙 §3 필수값 검증).
 */
export function useInvalidFields(step: CampaignDraftStep): ReadonlySet<string> {
  const draft = useRegisterWizardStore((state) => state.draft);
  const isShown = useRegisterWizardStore(
    (state) => state.isPaymentAttempted || state.flaggedSteps.includes(step),
  );
  return useMemo(
    () => (isShown ? getInvalidFields(step, draft) : NO_FIELDS),
    [isShown, step, draft],
  );
}
