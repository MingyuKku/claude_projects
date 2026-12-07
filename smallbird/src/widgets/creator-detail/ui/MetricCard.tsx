import { cva } from "class-variance-authority";

import { useTranslation } from "@/shared/i18n";
import { EMPTY_VALUE } from "@/shared/lib";
import { cn } from "@/shared/lib/utils";
import { Badge } from "@/shared/ui/badge";

import type { ReactNode } from "react";

export const METRIC_CARD_CLASS_NAME =
  "flex min-w-0 flex-col rounded-md border bg-background p-4";

interface MetricCardProps {
  title: string;
  /** 제목 줄 오른쪽(범례). */
  legend?: ReactNode;
  children: ReactNode;
}

export function MetricCard({ title, legend, children }: MetricCardProps) {
  return (
    <section className={cn(METRIC_CARD_CLASS_NAME, "ds-gap-3")}>
      <MetricTitle title={title} legend={legend} />
      {children}
    </section>
  );
}

export function MetricTitle({
  title,
  legend,
}: Omit<MetricCardProps, "children">) {
  const heading = (
    <h4 className="ds-text-sm-none-medium text-muted-foreground">{title}</h4>
  );

  if (!legend) return heading;

  return (
    <div className="flex items-center justify-between gap-2">
      {heading}
      {legend}
    </div>
  );
}

interface MetricLegendProps {
  items: { label: string; value?: string; tone: "blue" | "green" }[];
  className?: string;
}

/** 색 배지 + 값. */
export function MetricLegend({ items, className }: MetricLegendProps) {
  return (
    <ul
      className={cn(
        "flex flex-wrap items-center justify-end gap-x-3 gap-y-1",
        className,
      )}
    >
      {items.map(({ label, value, tone }) => (
        <li key={label} className="flex items-center gap-1.5">
          <Badge variant={tone} size="sm">
            {label}
          </Badge>
          {value && (
            <span className={legendValueVariants({ tone })}>{value}</span>
          )}
        </li>
      ))}
    </ul>
  );
}

const legendValueVariants = cva("ds-text-xs-5-medium", {
  variants: {
    tone: { blue: "text-primary", green: "text-green-600" },
  },
});

function MetricMessage({ children }: { children: ReactNode }) {
  return (
    <p className="flex min-h-20 flex-1 items-center justify-center ds-text-sm-5-medium text-muted-foreground">
      {children}
    </p>
  );
}

/** 서버가 아직 값을 주지 않는 카드. */
export function MetricComingSoon() {
  const { t } = useTranslation();

  return <MetricMessage>{t("status.comingSoon")}</MetricMessage>;
}

/** 이 크리에이터의 값이 없는 카드. */
export function MetricEmpty() {
  return <MetricMessage>{EMPTY_VALUE}</MetricMessage>;
}
