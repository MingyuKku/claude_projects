import { formatNumber, useTranslation } from "@/shared/i18n";
import { cn } from "@/shared/lib/utils";
import { Progress } from "@/shared/ui/progress";

import {
  METRIC_CARD_CLASS_NAME,
  MetricComingSoon,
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
}

export function DemographicCard({ genderRatio }: DemographicCardProps) {
  const { t } = useTranslation("widgets/creator-detail");
  const genderTotal = genderRatio ? genderRatio.male + genderRatio.female : 0;

  return (
    <section className={cn(METRIC_CARD_CLASS_NAME, "ds-gap-6")}>
      <div className="flex flex-1 flex-col ds-gap-3">
        <MetricTitle title={t("metrics.title.demographic")} />
        <MetricComingSoon />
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
