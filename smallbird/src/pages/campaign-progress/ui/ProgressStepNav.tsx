import { useNavigate } from "react-router";

import { getCampaignProgressPath } from "@/entities/campaign";
import { StepSidebar } from "@/shared/components/step-sidebar";
import { useTranslation } from "@/shared/i18n";

import { getProgressMenuSteps, getStepMark } from "../model/steps";
import { useManuscriptAddOn } from "../model/use-manuscript-add-on";

import type { CampaignDetail, CampaignProgressStep } from "@/entities/campaign";

const OVERVIEW_ID = "overview";
const RESULT_ID = "result";

interface ProgressStepNavProps {
  detail: CampaignDetail;
  /** 없으면 기본정보. */
  currentStep: CampaignProgressStep | null;
  size: "md" | "sm";
  /** 단계를 고른 뒤(모바일 드로어 닫기). */
  onSelected?: () => void;
  className?: string;
}

// 맨 위 기본정보 + 번호 단계(잠금 없음) + 맨 아래 캠페인 결과(시안 13288:433441). 결과는 진행 중에도 언제든 봄
// (REQ-14-0125·0143, 사용자 2026-12-02: 여러 크리에이터가 따로 끝나 수시로 확인). 종료 뒤에도 모든 단계 조회(REQ-14-0010),
// 단계 안의 동작 제한은 각 단계 화면이 맡음.
// 느낌표는 상세 응답의 값을 그대로 보임(스펙 §3 느낌표). 완료 체크는 쓰지 않음.
export function ProgressStepNav({
  detail,
  currentStep,
  size,
  onSelected,
  className,
}: ProgressStepNavProps) {
  const { t } = useTranslation("pages/campaign-progress");
  const navigate = useNavigate();
  // 원고컨펌 부가서비스 신청 여부를 읽는 동안에는 원고 컨펌을 숨겨 둠(보였다 사라지지 않게).
  const isAddOnApplied = useManuscriptAddOn(detail.campaignIdx);
  const steps = getProgressMenuSteps(detail, isAddOnApplied === true);

  function handleSelect(id: string) {
    onSelected?.();
    const step =
      steps.find((item) => item === id) ??
      (id === RESULT_ID ? RESULT_ID : undefined);
    // 단계 사이 이동은 기록을 쌓지 않아 헤더 "<"가 들어온 화면(현황)으로 한 번에 돌아감.
    void navigate(getCampaignProgressPath(detail.campaignIdx, step), {
      replace: true,
    });
  }

  return (
    <StepSidebar
      label={t("nav.label")}
      size={size}
      className={className}
      warningLabel={t("nav.warning")}
      noticeLabel={t("nav.notice")}
      overviewItem={{
        id: OVERVIEW_ID,
        label: t("step.overview"),
        isCurrent: currentStep === null,
      }}
      items={steps.map((step, index) => {
        const mark = getStepMark(detail, step);
        return {
          id: step,
          number: index + 1,
          label: t(`step.${step}`),
          state: step === currentStep ? "current" : "default",
          hasWarning: mark === "warning",
          hasNotice: mark === "notice",
        };
      })}
      footerItem={{
        id: RESULT_ID,
        label: t("step.result"),
        isCurrent: currentStep === RESULT_ID,
      }}
      onSelect={handleSelect}
    />
  );
}
