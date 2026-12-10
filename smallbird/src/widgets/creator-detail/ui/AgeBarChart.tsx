import { formatNumber, useTranslation } from "@/shared/i18n";

import { AGE_GROUPS } from "../model/constants";

import type { CreatorMetrics } from "@/entities/creator";

interface AgeBarChartProps {
  ageRatio: NonNullable<CreatorMetrics["ageRatio"]>;
}

/** 연령대별 막대. 가장 큰 비율이 막대 영역 전체 높이이고 나머지는 그에 비례함. */
export function AgeBarChart({ ageRatio }: AgeBarChartProps) {
  const { t } = useTranslation("widgets/creator-detail");
  const bars = AGE_GROUPS.map((ageGroup) => ({
    ageGroup,
    ratio: ageRatio.find((item) => item.ageGroup === ageGroup)?.ratio ?? 0,
  }));
  const maxRatio = Math.max(...bars.map(({ ratio }) => ratio));

  return (
    <div className="flex items-center justify-between px-4 tablet:justify-center tablet:gap-5">
      {bars.map(({ ageGroup, ratio }) => (
        <div key={ageGroup} className="flex min-w-8 flex-col gap-0.5">
          <div className="flex h-51.5 flex-col justify-end tablet:h-50.5">
            <div
              role="img"
              aria-label={`${t(`metrics.age.${ageGroup}`)} ${formatNumber(ratio / 100, { style: "percent", maximumFractionDigits: 1 })}`}
              className="w-8 rounded-sm bg-primary"
              style={{ height: `${(ratio / maxRatio) * 100}%` }}
            />
          </div>
          <span className="flex h-5 items-center justify-center ds-text-xs-5-normal whitespace-nowrap text-muted-foreground">
            {t(`metrics.age.${ageGroup}`)}
          </span>
        </div>
      ))}
    </div>
  );
}
