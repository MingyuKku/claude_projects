import { ProgressMetrics } from "@/shared/components/progress-list";
import { useTranslation } from "@/shared/i18n";

import type { ManuscriptCounts } from "@/entities/campaign-progress";

const KEYS = ["selected", "inProgress", "approved"] as const;

/** 원고 컨펌 집계 3개. 미신청·읽기 전이면 "-". */
export function ManuscriptMetrics({
  counts,
}: {
  counts: ManuscriptCounts | null;
}) {
  const { t } = useTranslation("features/review-manuscript");
  return (
    <ProgressMetrics
      items={KEYS.map((key) => ({
        id: key,
        title: t(`metric.${key}`),
        value: counts ? counts[key] : null,
        unit: t("metric.unit"),
      }))}
    />
  );
}
