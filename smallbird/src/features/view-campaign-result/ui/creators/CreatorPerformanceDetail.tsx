import { CreatorPanel } from "@/entities/creator";
import { ScrollPanel } from "@/shared/components/scroll-panel";
import { useTranslation } from "@/shared/i18n";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/shared/ui/tabs";

import { ResultMetrics } from "../ResultMetrics";
import { PerformanceProfile } from "./PerformanceProfile";

import type { CampaignPlatform } from "@/entities/campaign";
import type { CreatorPerformanceRow } from "@/entities/campaign-progress";
import type { ReactNode } from "react";

const DETAIL_METRICS = [
  "view",
  "engagement",
  "comment",
  "interaction",
  "like",
  "share",
] as const;

// 숫자 글자가 작아져도 카드 높이는 유지함.
const MOBILE_METRIC_CARD_CLASS_NAME =
  "max-tablet:min-h-24 max-tablet:[&_[data-slot=card-header]]:px-4 max-tablet:[&_[data-slot=card-content]]:px-4 max-tablet:[&_p>span:first-child]:text-xl";

interface CreatorPerformanceDetailProps {
  row: CreatorPerformanceRow;
  platform: CampaignPlatform | null;
  /** 최근 포스팅(크리에이터 상세의 피드 화면, 다른 레이어라 페이지가 넘김). */
  recentPostings: ReactNode;
  onClose: () => void;
}

// 크리에이터 성과 상세보기: 프로필·포스팅 바로가기, 성과 요약(지표 6개)·최근 포스팅 탭.
export function CreatorPerformanceDetail({
  row,
  platform,
  recentPostings,
  onClose,
}: CreatorPerformanceDetailProps) {
  const { t } = useTranslation("features/view-campaign-result");
  return (
    <CreatorPanel
      title={t("detail.title")}
      onClose={onClose}
      headerSize="large"
    >
      <ScrollPanel
        className="min-h-0 flex-1"
        contentClassName="flex flex-col ds-gap-5 ds-px-5 ds-pt-5 pb-5"
      >
        <PerformanceProfile row={row} platform={platform} />
        <Tabs defaultValue="summary" className="ds-gap-5">
          <TabsList variant="line" className="w-full justify-start">
            <TabsTrigger value="summary" className="flex-none">
              {t("detail.summary")}
            </TabsTrigger>
            <TabsTrigger value="recent" className="flex-none">
              {t("detail.recent")}
            </TabsTrigger>
          </TabsList>
          <TabsContent value="summary">
            <ResultMetrics
              metrics={row.metrics}
              keys={DETAIL_METRICS}
              className="desktop:grid-cols-2"
              cardClassName={MOBILE_METRIC_CARD_CLASS_NAME}
            />
          </TabsContent>
          <TabsContent value="recent">{recentPostings}</TabsContent>
        </Tabs>
      </ScrollPanel>
    </CreatorPanel>
  );
}
