import { formatNumber, useTranslation } from "@/shared/i18n";
import { cn } from "@/shared/lib/utils";
import { Progress } from "@/shared/ui/progress";

import { AGE_GROUPS } from "../model/constants";
import { AgeBarChart } from "./AgeBarChart";
import {
  METRIC_CARD_CLASS_NAME,
  MetricEmpty,
  MetricLegend,
  MetricTitle,
} from "./MetricCard";

import type { CreatorMetrics } from "@/entities/creator";

function formatRatio(value: number) {
  return formatNumber(value / 100, {
    style: "percent",
    maximumFractionDigits: 1,
  });
}

interface DemographicCardProps {
  genderRatio: CreatorMetrics["genderRatio"];
  ageRatio: CreatorMetrics["ageRatio"];
}

export function DemographicCard({
  genderRatio,
  ageRatio,
}: DemographicCardProps) {
  const { t } = useTranslation("widgets/creator-detail");
  const genderTotal = genderRatio ? genderRatio.male + genderRatio.female : 0;
  const hasAgeRatio =
    ageRatio?.some(
      ({ ageGroup, ratio }) =>
        ratio > 0 && AGE_GROUPS.some((code) => code === ageGroup),
    ) ?? false;

  return (
    // 시안 테두리는 안쪽이라 CSS 테두리 1px만큼 패딩을 줄임. 이 카드는 TAB·MO도 354(옆 카드는 350)라 부모의 350을 덮음.
    <section
      className={cn(METRIC_CARD_CLASS_NAME, "min-h-88.5! ds-gap-6 p-3.75")}
    >
      <div className="flex flex-1 flex-col ds-gap-3">
        <MetricTitle title={t("metrics.title.demographic")} />
        {hasAgeRatio && ageRatio ? (
          <AgeBarChart ageRatio={ageRatio} />
        ) : (
          <MetricEmpty />
        )}
      </div>
      <div className="flex flex-col ds-gap-3">
        <MetricTitle
          title={t("metrics.title.gender")}
          legend={
            genderRatio && (
              <MetricLegend
                items={[
                  {
                    label: t("metrics.gender.male"),
                    value: formatRatio(genderRatio.male),
                    tone: "blue",
                  },
                  {
                    label: t("metrics.gender.female"),
                    value: formatRatio(genderRatio.female),
                    tone: "green",
                  },
                ]}
              />
            )
          }
        />
        {genderTotal > 0 && genderRatio ? (
          <Progress
            size="lg"
            value={(genderRatio.male / genderTotal) * 100}
            aria-label={t("metrics.title.gender")}
            className="bg-green-500"
          />
        ) : (
          <MetricEmpty />
        )}
      </div>
    </section>
  );
}
