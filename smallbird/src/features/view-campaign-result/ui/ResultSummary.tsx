import { useCampaignResult } from "@/entities/campaign-progress";
import { LoadError } from "@/entities/creator";
import { SkeletonGroup } from "@/shared/components/skeleton-presets";
import { useTranslation } from "@/shared/i18n";
import { Skeleton } from "@/shared/ui/skeleton";

import { ResultMetrics } from "./ResultMetrics";

import type { ReactNode } from "react";

interface ResultSummaryProps {
  campaignIdx: number;
  /** 기본 정보(등록 내역 섹션, 페이지가 넘김). */
  basicInfo: ReactNode;
}

/** 캠페인 요약 탭: 핵심 성과 8칸 + 기본 정보. */
export function ResultSummary({ campaignIdx, basicInfo }: ResultSummaryProps) {
  const { t } = useTranslation("features/view-campaign-result");
  return (
    <>
      <section className="flex flex-col gap-4 desktop:gap-3">
        <h3 className="ds-text-sm-none-semibold">{t("summary.metrics")}</h3>
        <SummaryMetrics campaignIdx={campaignIdx} />
      </section>
      <section className="flex flex-col gap-3">
        <h3 className="ds-text-sm-none-semibold">{t("summary.basicInfo")}</h3>
        {basicInfo}
      </section>
    </>
  );
}

/** 지표 영역: 오류 → 다시 시도, 읽는 중 → 뼈대, 그 밖(결과 없음 포함)은 8칸. */
function SummaryMetrics({ campaignIdx }: { campaignIdx: number }) {
  const { result, error, mutate } = useCampaignResult(campaignIdx);
  if (error) return <LoadError onClickRetry={() => void mutate()} />;
  if (result === undefined) {
    return (
      <SkeletonGroup>
        <Skeleton className="h-105 rounded-lg desktop:h-52" />
      </SkeletonGroup>
    );
  }
  // null = 완료 승인 0건(409)이라 오류가 아니고 지표만 "-".
  return <ResultMetrics metrics={result?.metrics ?? null} />;
}
