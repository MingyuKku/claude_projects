import { useNavigate } from "react-router";

import { getCampaignRegisterPath } from "@/entities/campaign";
import { ScrollPanel } from "@/shared/components/scroll-panel";
import { StepSidebar } from "@/shared/components/step-sidebar";
import { useTranslation } from "@/shared/i18n";

import { STEP_LABEL_KEYS } from "../../model/step-labels";
import { getRegisterSteps } from "../../model/steps";

import type { CampaignDetail } from "@/entities/campaign";

const OVERVIEW_ID = "overview";

interface CampaignDetailSidebarProps {
  detail: CampaignDetail;
  canManage: boolean;
}

interface CampaignDetailStepNavProps extends CampaignDetailSidebarProps {
  size: "md" | "sm";
  /** 단계를 고른 뒤(모바일 드로어 닫기 등). */
  onSelected?: () => void;
}

// 반려 상태에서만 단계를 눌러 수정 모드로 들어감. 그 밖은 조회라 단계를 막음.
export function CampaignDetailStepNav({
  detail,
  canManage,
  size,
  onSelected,
}: CampaignDetailStepNavProps) {
  const { t } = useTranslation("features/register-campaign");
  const navigate = useNavigate();
  const steps = getRegisterSteps(
    detail.serviceType ?? "PICK",
    detail.productType ?? "BRAND",
  );
  const isEditable = canManage && detail.stage === "REJECTED";

  function handleSelect(id: string) {
    onSelected?.();
    const target = steps.find(({ step }) => step === id)?.step;
    // 기록을 쌓지 않아(replace) 헤더 "<"가 들어온 화면(현황)으로 한 번에 돌아감.
    if (target)
      void navigate(getCampaignRegisterPath(detail.campaignIdx, target), {
        replace: true,
      });
  }

  return (
    <StepSidebar
      label={t("nav.label")}
      size={size}
      warningLabel={t("nav.warning")}
      overviewItem={{
        id: OVERVIEW_ID,
        label: t("detail.title"),
        isCurrent: true,
      }}
      items={steps.map(({ step }, index) => ({
        id: step,
        number: index + 1,
        label: t(STEP_LABEL_KEYS[step]),
        state: isEditable ? "default" : "disabled",
      }))}
      onSelect={handleSelect}
    />
  );
}

export function CampaignDetailSidebar(props: CampaignDetailSidebarProps) {
  return (
    <ScrollPanel
      className="h-full border-r bg-muted/40"
      contentClassName="px-4 py-5"
    >
      <CampaignDetailStepNav {...props} size="md" />
    </ScrollPanel>
  );
}
