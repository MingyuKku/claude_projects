import { SquareArrowOutUpRight } from "lucide-react";

import { CreatorPanel } from "@/entities/creator";
import { getCreatorName } from "@/shared/components/progress-list";
import { ScrollPanel } from "@/shared/components/scroll-panel";
import { useTranslation } from "@/shared/i18n";
import { Avatar, AvatarImage, AvatarPlaceholder } from "@/shared/ui/avatar";
import { Button } from "@/shared/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/shared/ui/tabs";

import { ResultMetrics } from "../ResultMetrics";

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

interface CreatorPerformanceDetailProps {
  row: CreatorPerformanceRow;
  /** 최근 포스팅(크리에이터 상세의 피드 화면, 다른 레이어라 페이지가 넘김). */
  recentPostings: ReactNode;
  onClose: () => void;
}

// 크리에이터 성과 상세보기: 프로필·포스팅 바로가기, 성과 요약(지표 6개)·최근 포스팅 탭.
export function CreatorPerformanceDetail({
  row,
  recentPostings,
  onClose,
}: CreatorPerformanceDetailProps) {
  const { t } = useTranslation("features/view-campaign-result");
  return (
    <CreatorPanel title={t("detail.title")} onClose={onClose}>
      <ScrollPanel
        className="min-h-0 flex-1"
        contentClassName="flex flex-col gap-5 px-5 pt-5 pb-5"
      >
        <section className="flex flex-col gap-4 tablet:flex-row tablet:items-center tablet:justify-between">
          <div className="flex min-w-0 items-center gap-3">
            <Avatar size="xl">
              <AvatarImage src={row.profileImageUrl ?? undefined} alt="" />
              <AvatarPlaceholder />
            </Avatar>
            <div className="flex min-w-0 flex-col gap-1.5">
              <p className="truncate ds-text-lg-none-semibold">
                {getCreatorName(row)}
              </p>
              <p className="truncate ds-text-base-none-normal text-muted-foreground">
                @{row.handle}
              </p>
            </div>
          </div>
          <Button
            variant="outline-foreground"
            size="sm"
            disabled={!row.postingUrl}
            onClick={() =>
              row.postingUrl &&
              window.open(row.postingUrl, "_blank", "noopener,noreferrer")
            }
          >
            {t("rating.openPosting")}
            <SquareArrowOutUpRight />
          </Button>
        </section>
        <Tabs defaultValue="summary" className="gap-5">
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
            />
          </TabsContent>
          <TabsContent value="recent">{recentPostings}</TabsContent>
        </Tabs>
      </ScrollPanel>
    </CreatorPanel>
  );
}
