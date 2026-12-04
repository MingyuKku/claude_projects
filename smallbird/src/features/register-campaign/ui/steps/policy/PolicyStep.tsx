import { ChevronRight } from "lucide-react";
import { useId } from "react";

import { useTranslation } from "@/shared/i18n";
import { cn } from "@/shared/lib/utils";
import { Button } from "@/shared/ui/button";
import { Card } from "@/shared/ui/card";
import { Checkbox } from "@/shared/ui/checkbox";

import { POLICY_KEYS_BY_GROUP } from "../../../model/policy-groups";
import { useInvalidFields } from "../../../model/use-invalid-fields";
import { useRegisterPanel } from "../../../model/use-register-panel";
import { useRegisterWizardStore } from "../../../model/wizard-context";
import {
  INVALID_LIST_BORDER_CLASS_NAME,
  LIST_BORDER_TRANSITION_CLASS_NAME,
} from "../../fields/invalid";

import type { PolicyGroup } from "../../../model/policy-groups";
import type { RegisterTermsKind } from "../../../model/use-register-panel";
import type { CampaignPolicyAgreements } from "@/entities/campaign";

/** 오류는 체크박스마다가 아니라 목록 전체의 테두리로 보임(공용 Checkbox의 빨간 테두리를 평소 색으로 돌림). */
const POLICY_CHECKBOX_CLASS_NAME = "aria-invalid:border-muted-foreground";

const POLICY_ITEMS: readonly {
  key: keyof CampaignPolicyAgreements;
  /** 전문을 열 약관. 캠페인 운영·리워드 정책은 원문이 없어 ">"를 숨김. */
  termsKind: RegisterTermsKind | null;
}[] = [
  { key: "service", termsKind: "service" },
  { key: "privacy", termsKind: "privacy" },
  { key: "operation", termsKind: null },
  { key: "reward", termsKind: null },
];

export function PolicyStep() {
  return (
    <Card className="ds-gap-4 ds-p-6">
      <PolicyAgreementList group="policy" />
    </Card>
  );
}

interface PolicyAgreementListProps {
  /** 7단계는 캠페인 정책, 8단계는 서비스·결제 정책을 받음. */
  group: PolicyGroup;
  className?: string;
}

export function PolicyAgreementList({
  group,
  className,
}: PolicyAgreementListProps) {
  const { t } = useTranslation("features/register-campaign");
  const allId = useId();
  const policy = useRegisterWizardStore((state) => state.draft.policy);
  const setStepDraft = useRegisterWizardStore((state) => state.setStepDraft);
  const { openTerms } = useRegisterPanel();
  const invalid = useInvalidFields("policy");

  const items = POLICY_ITEMS.filter(({ key }) =>
    (POLICY_KEYS_BY_GROUP[group] as readonly string[]).includes(key),
  );
  const isAllAgreed = items.every(({ key }) => policy[key]);
  const hasInvalid = items.some(({ key }) => invalid.has(key));

  function handleChangeAll(isChecked: boolean) {
    setStepDraft("policy", {
      ...policy,
      ...Object.fromEntries(items.map(({ key }) => [key, isChecked])),
    });
  }

  return (
    <div
      className={cn(
        "flex flex-col ds-gap-4",
        LIST_BORDER_TRANSITION_CLASS_NAME,
        hasInvalid && INVALID_LIST_BORDER_CLASS_NAME,
        className,
      )}
    >
      <div className="flex items-center gap-2 rounded-md bg-muted p-4">
        <Checkbox
          id={allId}
          checked={isAllAgreed}
          aria-invalid={hasInvalid || undefined}
          className={POLICY_CHECKBOX_CLASS_NAME}
          onCheckedChange={(checked) => handleChangeAll(checked === true)}
        />
        <label
          htmlFor={allId}
          className="flex-1 cursor-pointer ds-text-sm-none-medium"
        >
          {t("policy.all")}
        </label>
      </div>
      <ul className="flex flex-col ds-gap-4 pl-4">
        {items.map(({ key, termsKind }) => (
          <PolicyItem
            key={key}
            label={t(`policy.items.${key}`)}
            isChecked={policy[key]}
            isInvalid={invalid.has(key)}
            onChangeChecked={(isChecked) =>
              setStepDraft("policy", { ...policy, [key]: isChecked })
            }
            viewLabel={termsKind ? t(`policy.terms.${termsKind}`) : null}
            onClickView={termsKind ? () => openTerms(termsKind) : undefined}
          />
        ))}
      </ul>
    </div>
  );
}

interface PolicyItemProps {
  label: string;
  isChecked: boolean;
  /** 필수값 오류. 문구 없이 체크박스 테두리만 빨갛게 함. */
  isInvalid: boolean;
  onChangeChecked: (isChecked: boolean) => void;
  /** ">" 버튼의 접근 가능한 이름(약관 제목). 없으면 ">"를 숨김. */
  viewLabel: string | null;
  onClickView?: () => void;
}

function PolicyItem({
  label,
  isChecked,
  isInvalid,
  onChangeChecked,
  viewLabel,
  onClickView,
}: PolicyItemProps) {
  const id = useId();

  return (
    <li className="flex h-5 items-center gap-2">
      <Checkbox
        id={id}
        checked={isChecked}
        aria-invalid={isInvalid || undefined}
        className={POLICY_CHECKBOX_CLASS_NAME}
        onCheckedChange={(checked) => onChangeChecked(checked === true)}
      />
      <label
        htmlFor={id}
        className="flex flex-1 cursor-pointer gap-0.5 ds-text-sm-none-normal"
      >
        {label}
        <span aria-hidden className="ds-text-sm-none-semibold text-primary">
          *
        </span>
      </label>
      {viewLabel && (
        <Button
          variant="ghost-muted"
          size="icon-xss"
          aria-label={viewLabel}
          onClick={onClickView}
        >
          <ChevronRight aria-hidden />
        </Button>
      )}
    </li>
  );
}
