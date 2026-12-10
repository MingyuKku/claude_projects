import { useNavigate, useOutletContext, useParams } from "react-router";

import {
  getCampaignProgressPath,
  getProgressLocks,
  isUnreadableCampaignError,
  parseCampaignIdx,
  toCampaignProgressStep,
  useCampaignDetail,
  useBackToCampaignStatus,
} from "@/entities/campaign";
import { DeliveryStep, VisitStep } from "@/features/campaign-fulfillment";
import { CreatorInfoPanel } from "@/features/campaign-matching";
import { PostingStep } from "@/features/confirm-posting";
import { DetailSections } from "@/features/register-campaign";
import { ManuscriptConversation } from "@/features/review-manuscript";
import { ResultStep } from "@/features/view-campaign-result";
import { PostingGuideStep } from "@/features/write-posting-guide";
import {
  isSubscriptionRequiredError,
  useSubscriptionRequiredStore,
} from "@/shared/api";
import { EmptyState } from "@/shared/components/empty-state";
import { ErrorCatch } from "@/shared/components/error-catch";
import { ScrollPanel } from "@/shared/components/scroll-panel";
import { useTranslation } from "@/shared/i18n";
import { cn, NotFoundError } from "@/shared/lib";
import { FocusShell } from "@/widgets/app-shell";

import { getBookmarkPlatformIdx } from "../model/bookmark-platform";
import { getGroupBuyMetricSet } from "../model/group-buy-metrics";
import { ManuscriptStepSlot } from "./ManuscriptStepSlot";
import { MatchingStepSlot } from "./MatchingStepSlot";
import { ProgressMobileHeader } from "./ProgressMobileHeader";
import { ProgressStepNav } from "./ProgressStepNav";
import { ResultFeedSlot } from "./ResultFeedSlot";
import { CreatorSearchStep } from "./search/CreatorSearchStep";

import type { SessionViewModel } from "@/entities/session";

// 캠페인 진행(스펙 campaign/progress §3). 열 수 있는 캠페인·단계인지는 loader가 정하고, 화면은 틀과 단계 내용을 그림.
// 단계 화면은 단계마다 MR로 붙이고, 그 전까지는 준비 중 화면.
export function CampaignProgressPage() {
  const { t } = useTranslation("pages/campaign-progress");
  const { t: tCommon } = useTranslation();
  const params = useParams();
  const campaignIdx = parseCampaignIdx(params.campaignIdx);
  const currentStep = toCampaignProgressStep(params.step);
  const session = useOutletContext<SessionViewModel>();
  const navigate = useNavigate();
  const backToStatus = useBackToCampaignStatus();
  const { detail, error } = useCampaignDetail(campaignIdx, {
    isFilledByLoader: true,
  });

  if (campaignIdx === null) throw new NotFoundError();
  // 동작 뒤 LNB용으로 다시 읽다 실패해도 이미 받은 화면은 지우지 않음.
  if (error && !detail) {
    if (isUnreadableCampaignError(error)) throw new NotFoundError();
    throw error;
  }

  // 후속 처리 기간에는 신규 제안·결제만 막고 배송·원고·포스팅은 열어 둠(B-4).
  const locks = detail
    ? getProgressLocks(detail)
    : { isNewActionClosed: false, isFinalEnded: false };
  // PICK형 브랜드형 협찬은 제품 옵션이 없고, 매장 방문은 수량도 없음.
  const isPickBrand =
    detail?.serviceType === "PICK" && detail.productType === "BRAND";
  const stepTitle = currentStep
    ? t(`step.${currentStep}`)
    : t("overview.title");

  return (
    <>
      <title>{t("title")}</title>
      <FocusShell
        session={session}
        title={t("title")}
        isPullToRefreshEnabled={false}
        sidebar={
          detail && (
            <ScrollPanel
              className="h-full border-r bg-muted/40"
              contentClassName="px-4 py-5"
            >
              <ProgressStepNav
                detail={detail}
                currentStep={currentStep}
                size="md"
              />
            </ScrollPanel>
          )
        }
        onBack={backToStatus}
      >
        {detail && (
          // 1440보다 넓은 화면은 1440일 때 본문 폭(1440 - 사이드바 222 = 1218)을 유지하고 가운데 둠(사용자 12-01).
          <div className="mx-auto flex min-h-0 w-full max-w-304.5 flex-1 flex-col">
            {/* 구독이 필요해 단계 화면을 못 그리면 메뉴(MO는 서브헤더 메뉴 포함)는 두고 본문만 비움(안내는 앱 공통 알럿). 다른 단계·캠페인으로 옮기면 초기화. */}
            <ErrorCatch
              key={`${detail.campaignIdx}-${currentStep ?? "overview"}`}
              isCatchable={isSubscriptionRequiredError}
              onCatch={() => useSubscriptionRequiredStore.getState().open()}
              fallback={
                <ProgressMobileHeader
                  detail={detail}
                  currentStep={currentStep}
                  title={currentStep ? stepTitle : t("step.overview")}
                />
              }
            >
              {currentStep === "search" ? (
                <CreatorSearchStep
                  campaignIdx={detail.campaignIdx}
                  isReadOnly={locks.isNewActionClosed}
                  isFinalEnded={locks.isFinalEnded}
                  session={session}
                  groupBuyMetrics={getGroupBuyMetricSet(detail)}
                  bookmarkPlatformIdx={getBookmarkPlatformIdx(detail)}
                  proposalCampaignSummary={
                    detail.productType === "GROUP_BUY"
                      ? {
                          brandName: detail.brand?.name ?? null,
                          campaignCode: detail.campaignCode,
                          thumbnailUrl:
                            detail.draft.intro.mainImage?.url ?? null,
                        }
                      : undefined
                  }
                  mobileHeader={
                    <ProgressMobileHeader
                      detail={detail}
                      currentStep={currentStep}
                      title={stepTitle}
                    />
                  }
                />
              ) : currentStep === "delivery" ? (
                <DeliveryStep
                  campaignIdx={detail.campaignIdx}
                  isReadOnly={locks.isFinalEnded}
                  isGroupBuy={detail.productType === "GROUP_BUY"}
                  hasOption={!isPickBrand}
                  renderMobileHeader={(actions) => (
                    <ProgressMobileHeader
                      detail={detail}
                      currentStep={currentStep}
                      title={stepTitle}
                      actions={actions}
                    />
                  )}
                />
              ) : currentStep === "visit" ? (
                <VisitStep
                  campaignIdx={detail.campaignIdx}
                  hasQuantity={!isPickBrand}
                  renderMobileHeader={(actions) => (
                    <ProgressMobileHeader
                      detail={detail}
                      currentStep={currentStep}
                      title={stepTitle}
                      actions={actions}
                    />
                  )}
                />
              ) : currentStep === "manuscript" ? (
                <ManuscriptStepSlot
                  campaignIdx={detail.campaignIdx}
                  campaignName={detail.draft.info.name}
                  myName={session.displayName}
                  isReadOnly={locks.isFinalEnded}
                  isAddonClosed={locks.isNewActionClosed}
                  isGroupBuy={detail.productType === "GROUP_BUY"}
                  renderMobileHeaderTitled={(title) => (
                    <ProgressMobileHeader
                      detail={detail}
                      currentStep={currentStep}
                      title={title}
                    />
                  )}
                  renderCreatorInfo={(proposalIdx, hasHeader, className) => (
                    <CreatorInfoPanel
                      proposalIdx={proposalIdx}
                      hasHeader={hasHeader}
                      className={cn(
                        hasHeader ? "w-69.25 shrink-0" : "flex-1",
                        className,
                      )}
                    />
                  )}
                  renderMobileHeader={(actions) => (
                    <ProgressMobileHeader
                      detail={detail}
                      currentStep={currentStep}
                      title={stepTitle}
                      actions={actions}
                    />
                  )}
                />
              ) : currentStep === "posting" ? (
                <PostingStep
                  campaignIdx={detail.campaignIdx}
                  isReadOnly={locks.isFinalEnded}
                  renderConversation={(row, layout) => (
                    <ManuscriptConversation
                      campaignIdx={detail.campaignIdx}
                      row={row}
                      title={detail.draft.info.name}
                      myName={session.displayName}
                      isReadOnly={locks.isFinalEnded}
                      layout={layout}
                      onChanged={() => undefined}
                    />
                  )}
                  renderCreatorInfo={(proposalIdx, hasHeader, className) => (
                    <CreatorInfoPanel
                      proposalIdx={proposalIdx}
                      hasHeader={hasHeader}
                      className={className}
                    />
                  )}
                  onOpenResult={() =>
                    void navigate(
                      getCampaignProgressPath(detail.campaignIdx, "result"),
                      { replace: true },
                    )
                  }
                  renderMobileHeader={(actions) => (
                    <ProgressMobileHeader
                      detail={detail}
                      currentStep={currentStep}
                      title={stepTitle}
                      actions={actions}
                    />
                  )}
                />
              ) : currentStep === "result" ? (
                <ResultStep
                  campaignIdx={detail.campaignIdx}
                  platform={detail.draft.creator.platform}
                  renderRecentPostings={(row) => (
                    <ResultFeedSlot
                      campaignIdx={detail.campaignIdx}
                      userIdx={row.userIdx}
                      handle={row.handle}
                      platform={detail.draft.creator.platform}
                    />
                  )}
                  basicInfo={
                    <DetailSections detail={detail} isNumbered={false} />
                  }
                  renderMobileHeader={(actions) => (
                    <ProgressMobileHeader
                      detail={detail}
                      currentStep={currentStep}
                      title={stepTitle}
                      actions={actions}
                    />
                  )}
                />
              ) : currentStep === "matching" ? (
                <MatchingStepSlot
                  campaignIdx={detail.campaignIdx}
                  myName={session.displayName}
                  isReadOnly={locks.isNewActionClosed}
                  isGroupBuy={detail.productType === "GROUP_BUY"}
                  renderMobileHeader={(actions, title) => (
                    <ProgressMobileHeader
                      detail={detail}
                      currentStep={currentStep}
                      title={title ?? stepTitle}
                      actions={actions}
                    />
                  )}
                />
              ) : currentStep === "guide" ? (
                <PostingGuideStep
                  campaignIdx={detail.campaignIdx}
                  isReadOnly={locks.isFinalEnded}
                  platform={detail.draft.creator.platform}
                  // 메뉴 이동처럼 기록을 쌓지 않음.
                  onSkipped={() =>
                    void navigate(
                      getCampaignProgressPath(detail.campaignIdx, "search"),
                      { replace: true },
                    )
                  }
                  renderMobileHeader={(actions) => (
                    <ProgressMobileHeader
                      detail={detail}
                      currentStep={currentStep}
                      title={stepTitle}
                      actions={actions}
                    />
                  )}
                />
              ) : (
                <>
                  <ProgressMobileHeader
                    detail={detail}
                    currentStep={currentStep}
                    // MO 서브헤더는 메뉴 이름(시안 "기본정보"), TAB·PC 본문 제목은 "기본 정보".
                    title={currentStep ? stepTitle : t("step.overview")}
                  />
                  {currentStep === null ? (
                    <ScrollPanel
                      className="flex-1"
                      contentClassName="px-4 pb-4 tablet:ds-p-5"
                    >
                      <section className="flex flex-col ds-gap-4">
                        <h2 className="hidden ds-text-base-none-semibold tablet:block">
                          {stepTitle}
                        </h2>
                        <DetailSections detail={detail} isNumbered={false} />
                      </section>
                    </ScrollPanel>
                  ) : (
                    <div className="flex flex-1 items-center justify-center">
                      <EmptyState
                        type="construction"
                        title={tCommon("status.comingSoon")}
                      />
                    </div>
                  )}
                </>
              )}
            </ErrorCatch>
          </div>
        )}
      </FocusShell>
    </>
  );
}
