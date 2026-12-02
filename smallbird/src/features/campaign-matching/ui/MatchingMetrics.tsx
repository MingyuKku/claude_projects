import { CountCard } from "@/shared/components/cards";
import { Inform } from "@/shared/components/inform";
import { PROGRESS_METRIC_CARD_CLASS } from "@/shared/components/progress-list";
import { useTranslation } from "@/shared/i18n";

import type { ProposalCounts } from "@/entities/campaign-progress";

const METRIC_KEYS = [
  "total",
  "proposed",
  "negotiating",
  "pendingPayment",
  "matched",
  "rejectedOrExpired",
] as const;

/** 결제 안내 2줄. */
export function MatchingNotice() {
  const { t } = useTranslation("features/campaign-matching");
  return (
    <Inform
      // 공통 Inform은 MO에서 여백 16·행간 16이지만 이 안내는 시안상 모든 기기 여백 20·행간 20.
      className="p-5 [&_li]:leading-5"
      variant="filled"
      items={[
        { id: "payment", text: t("notice.payment") },
        { id: "fee", text: t("notice.fee") },
      ]}
    />
  );
}

interface MatchingMetricsProps {
  /** 읽기 전이면 "-". */
  counts: ProposalCounts | undefined;
  /** TAB·MO "제안 현황" 탭은 안내를 탭 위에 따로 둠. */
  isCountsOnly?: boolean;
}

// 상단 집계 6개. PC는 한 줄 6칸, TAB·MO는 2열.
export function MatchingMetrics({
  counts,
  isCountsOnly = false,
}: MatchingMetricsProps) {
  const { t } = useTranslation("features/campaign-matching");
  const grid = (
    <div className="grid grid-cols-2 gap-4 desktop:grid-cols-6">
      {METRIC_KEYS.map((key) => (
        <CountCard
          key={key}
          className={PROGRESS_METRIC_CARD_CLASS}
          title={t(`metric.${key}`)}
          value={counts ? counts[key] : "-"}
          unit={t("metric.unit")}
        />
      ))}
    </div>
  );
  if (isCountsOnly) return grid;
  return (
    <>
      <MatchingNotice />
      {grid}
    </>
  );
}
