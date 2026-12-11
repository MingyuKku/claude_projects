import { useTranslation } from "@/shared/i18n";
import { Card } from "@/shared/ui/card";

import { POSTING_PERIOD_MONTHS } from "../../../model/step-completion";
import { useInvalidFields } from "../../../model/use-invalid-fields";
import { useRegisterWizardStore } from "../../../model/wizard-context";
import { ChoiceField } from "../../fields/ChoiceField";

function toCopyrightChoice(secondaryCopyright: boolean | null) {
  if (secondaryCopyright === null) return null;
  return secondaryCopyright ? "USE" : "NOT_USE";
}

// 리워드·진행 인원은 모집형 전용이라 PICK형에는 없음.
export function ConditionsStep() {
  const { t } = useTranslation("features/register-campaign");
  const invalid = useInvalidFields("conditions");
  const conditions = useRegisterWizardStore((state) => state.draft.conditions);
  const patchStepDraft = useRegisterWizardStore(
    (state) => state.patchStepDraft,
  );

  // 선택지 밖의 값(옛 직접 입력)이 저장돼 있으면 아무것도 고르지 않은 것으로 보여 다시 고르게 함.
  const periodChoice =
    POSTING_PERIOD_MONTHS.map(String).find(
      (months) => Number(months) === conditions.postingPeriodMonths,
    ) ?? null;

  return (
    <Card className="grid ds-gap-4 ds-p-6 desktop:grid-cols-2 desktop:gap-6">
      <ChoiceField
        label={t("conditions.period.label")}
        value={periodChoice}
        isInvalid={invalid.has("postingPeriodMonths")}
        options={POSTING_PERIOD_MONTHS.map((months) => ({
          value: String(months),
          label: t("conditions.period.months", { count: months }),
        }))}
        onChangeValue={(choice) =>
          patchStepDraft("conditions", { postingPeriodMonths: Number(choice) })
        }
      />
      <ChoiceField
        label={t("conditions.copyright.label")}
        value={toCopyrightChoice(conditions.secondaryCopyright)}
        isInvalid={invalid.has("secondaryCopyright")}
        options={[
          { value: "USE", label: t("conditions.copyright.use") },
          { value: "NOT_USE", label: t("conditions.copyright.notUse") },
        ]}
        onChangeValue={(choice) =>
          patchStepDraft("conditions", { secondaryCopyright: choice === "USE" })
        }
      />
    </Card>
  );
}
