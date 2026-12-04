import { useEffect } from "react";

import { getStepStatuses } from "./step-status";
import { useWizardNavigation } from "./use-wizard-navigation";
import { useRegisterWizardStore } from "./wizard-context";

/**
 * 다른 단계를 보는 동안 사이드바 경고가 붙은 단계를 기억함. 그 단계를 열면 빈 필수 칸에 오류 테두리를 보이려는 것
 * (현재 단계는 사이드바 경고를 일부라도 입력했을 때만 붙여, 열어 둔 빈 단계에서는 경고가 사라지기 때문). 마법사 본문에서 한 번만 부름.
 */
export function useFlagWarnedSteps() {
  const { steps, currentStep } = useWizardNavigation();
  const draft = useRegisterWizardStore((state) => state.draft);
  const markStepFlagged = useRegisterWizardStore(
    (state) => state.markStepFlagged,
  );

  useEffect(() => {
    for (const { step, state, hasWarning } of getStepStatuses({
      steps,
      draft,
      currentStep,
    })) {
      if (!hasWarning || state === "current") continue;
      const draftStep = steps.find(
        (definition) => definition.step === step,
      )?.draftStep;
      if (draftStep) markStepFlagged(draftStep);
    }
  }, [steps, draft, currentStep, markStepFlagged]);
}
