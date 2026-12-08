import { useState } from "react";
import { useSearchParams } from "react-router";

import { ScrollPanel } from "@/shared/components/scroll-panel";
import { useTranslation } from "@/shared/i18n";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/shared/ui/tabs";

import { RESULT_TABS, TAB_QUERY, toResultTab } from "../model/constants";
import { ResultCreators } from "./creators/ResultCreators";
import { ResultPostings } from "./ResultPostings";
import { ResultSummary } from "./ResultSummary";

import type { CampaignPlatform } from "@/entities/campaign";
import type { CreatorPerformanceRow } from "@/entities/campaign-progress";
import type { ReactNode } from "react";

interface ResultStepProps {
  campaignIdx: number;
  renderMobileHeader: (actions: ReactNode) => ReactNode;
  /** 기본 정보(등록 내역 섹션, 다른 기능이라 페이지가 넘김). */
  basicInfo: ReactNode;
  /** 캠페인 등록 플랫폼(대표 포스팅 안내·카드 모양). */
  platform: CampaignPlatform | null;
  /** 크리에이터 상세의 최근 포스팅(크리에이터 피드 화면, 페이지가 넘김). */
  renderRecentPostings: (row: CreatorPerformanceRow) => ReactNode;
}

// 캠페인 결과(스펙 campaign/progress "캠페인 결과"). 종료 전에도 열림. 탭은 주소(`?tab=`)가 소유.
export function ResultStep({
  campaignIdx,
  renderMobileHeader,
  basicInfo,
  platform,
  renderRecentPostings,
}: ResultStepProps) {
  const { t } = useTranslation("features/view-campaign-result");
  // 크리에이터 상세·평가 전체 화면이 스크롤 영역이 아니라 본문 전체(MO는 서브헤더 포함)를 덮게 옮겨 그릴 자리.
  const [overlayRoot, setOverlayRoot] = useState<HTMLElement | null>(null);
  const [searchParams, setSearchParams] = useSearchParams();
  const tab = toResultTab(searchParams.get(TAB_QUERY));
  const setTab = (next: string) =>
    setSearchParams(
      (prev) => {
        const params = new URLSearchParams(prev);
        if (next === "summary") params.delete(TAB_QUERY);
        else params.set(TAB_QUERY, next);
        return params;
      },
      { replace: true },
    );

  return (
    <div
      ref={setOverlayRoot}
      data-flush-screen
      className="relative flex min-h-0 flex-1 flex-col"
    >
      {renderMobileHeader(null)}
      <ScrollPanel
        className="flex-1"
        contentClassName="flex flex-col gap-5 px-4 pt-1 pb-5 tablet:p-5 desktop:gap-4"
      >
        <h2 className="hidden ds-text-base-none-semibold tablet:block">
          {t("title")}
        </h2>
        <Tabs
          value={tab}
          onValueChange={setTab}
          className="gap-5 desktop:gap-4"
        >
          <TabsList variant="line" className="w-full justify-start">
            {RESULT_TABS.map((item) => (
              <TabsTrigger key={item} value={item} className="flex-none">
                {t(`tab.${item}`)}
              </TabsTrigger>
            ))}
          </TabsList>
          <TabsContent
            value="summary"
            className="flex flex-col gap-5 desktop:gap-4"
          >
            <ResultSummary campaignIdx={campaignIdx} basicInfo={basicInfo} />
          </TabsContent>
          <TabsContent value="postings" className="flex flex-col gap-4">
            <ResultPostings campaignIdx={campaignIdx} platform={platform} />
          </TabsContent>
          <TabsContent value="creators" className="flex flex-col">
            <ResultCreators
              campaignIdx={campaignIdx}
              platform={platform}
              overlayRoot={overlayRoot}
              renderRecentPostings={renderRecentPostings}
            />
          </TabsContent>
        </Tabs>
      </ScrollPanel>
    </div>
  );
}
