import { CountCard } from "@/shared/components/cards";
import { cn } from "@/shared/lib/utils";

import { PROGRESS_METRIC_CARD_CLASS } from "./constants";

export interface ProgressMetric {
  id: string;
  title: string;
  /** 읽기 전·쓸 수 없으면 null("-"). */
  value: number | null;
  unit: string;
}

/** 진행 단계 집계 카드 3개. PC·TAB 한 줄, MO는 첫 카드가 한 줄 전체·나머지 둘이 반씩(시안). */
export function ProgressMetrics({ items }: { items: ProgressMetric[] }) {
  return (
    <div className="grid grid-cols-2 gap-4 tablet:grid-cols-3">
      {items.map((item, index) => (
        <CountCard
          key={item.id}
          className={cn(
            PROGRESS_METRIC_CARD_CLASS,
            index === 0 && "col-span-2 tablet:col-span-1",
          )}
          title={item.title}
          value={item.value ?? "-"}
          unit={item.unit}
        />
      ))}
    </div>
  );
}
