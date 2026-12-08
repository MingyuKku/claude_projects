import {
  Eye,
  FileText,
  Handshake,
  Heart,
  MessageSquareText,
  MousePointerClick,
  Share2,
  UsersRound,
} from "lucide-react";

import { CountCard } from "@/shared/components/cards";
import { PROGRESS_METRIC_CARD_CLASS } from "@/shared/components/progress-list";
import { formatNumber, useTranslation } from "@/shared/i18n";
import { cn } from "@/shared/lib/utils";

import type { CampaignResultMetrics } from "@/entities/campaign-progress";
import type { LucideIcon } from "lucide-react";

const METRICS: {
  key: keyof CampaignResultMetrics;
  icon: LucideIcon;
  unit: "people" | "count" | "times" | "items";
}[] = [
  { key: "participant", icon: UsersRound, unit: "people" },
  { key: "posting", icon: FileText, unit: "count" },
  { key: "view", icon: Eye, unit: "times" },
  { key: "engagement", icon: MousePointerClick, unit: "count" },
  { key: "comment", icon: MessageSquareText, unit: "items" },
  { key: "interaction", icon: Handshake, unit: "people" },
  { key: "like", icon: Heart, unit: "items" },
  { key: "share", icon: Share2, unit: "count" },
];

interface ResultMetricsProps {
  /** 결과 없음(승인 0건)이면 null이라 모두 "-". */
  metrics: Partial<CampaignResultMetrics> | null;
  /** 보일 지표(기본 8개 전부). 크리에이터 상세는 참여 인원·포스팅 건수를 뺌. */
  keys?: readonly (keyof CampaignResultMetrics)[];
  /** 칸 배치(기본 PC 4열·TAB·MO 2열). */
  className?: string;
  /** 카드 하나하나의 모양(기본은 진행 집계 카드 보정). */
  cardClassName?: string;
}

/** 핵심 성과 8칸. PC 4열, TAB·MO 2열. 수집 안 된 값은 "-". */
export function ResultMetrics({
  metrics,
  keys,
  className,
  cardClassName,
}: ResultMetricsProps) {
  const { t } = useTranslation("features/view-campaign-result");
  return (
    <div
      className={cn(
        "grid grid-cols-2 gap-3 tablet:gap-4 desktop:grid-cols-4",
        className,
      )}
    >
      {METRICS.filter(({ key }) => !keys || keys.includes(key)).map(
        ({ key, icon: Icon, unit }) => {
          const value = metrics?.[key] ?? null;
          return (
            <CountCard
              key={key}
              className={cn(PROGRESS_METRIC_CARD_CLASS, cardClassName)}
              icon={<Icon aria-hidden />}
              title={t(`metric.${key}`)}
              value={value === null ? "-" : formatNumber(value)}
              unit={t(`unit.${unit}`)}
            />
          );
        },
      )}
    </div>
  );
}
