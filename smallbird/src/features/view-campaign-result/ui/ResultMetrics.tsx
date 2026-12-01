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
import { formatNumber, useTranslation } from "@/shared/i18n";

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
  metrics: CampaignResultMetrics | null;
}

/** 핵심 성과 8칸. PC 4열, TAB·MO 2열. 수집 안 된 값은 "-". */
export function ResultMetrics({ metrics }: ResultMetricsProps) {
  const { t } = useTranslation("features/view-campaign-result");
  return (
    <div className="grid grid-cols-2 gap-3 tablet:gap-4 desktop:grid-cols-4">
      {METRICS.map(({ key, icon: Icon, unit }) => {
        const value = metrics?.[key] ?? null;
        return (
          <CountCard
            key={key}
            // 공통 CountCard는 MO·TAB 제목 행간 22지만 결과 시안은 모든 기기 24.
            className="[&_[data-slot=card-title]]:leading-6"
            icon={<Icon aria-hidden />}
            title={t(`metric.${key}`)}
            value={value === null ? "-" : formatNumber(value)}
            unit={t(`unit.${unit}`)}
          />
        );
      })}
    </div>
  );
}
