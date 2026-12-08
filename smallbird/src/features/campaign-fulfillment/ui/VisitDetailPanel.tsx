import { useVisitDetail } from "@/entities/campaign-progress";
import { LoadError } from "@/entities/creator";
import { MEDIA_QUERY } from "@/shared/config";
import { useTranslation } from "@/shared/i18n";
import { useMediaQuery } from "@/shared/lib";
import { Badge } from "@/shared/ui/badge";
import { Skeleton } from "@/shared/ui/skeleton";

import { formatDateTimeOrDash, formatScheduleOrDash } from "../lib/format";
import { CreatorInfoCard } from "./CreatorInfoCard";
import { DetailInfoRow, DetailPanel, DetailSection } from "./DetailPanel";
import { FulfillmentStatusBadge } from "./FulfillmentStatusBadge";

interface VisitDetailPanelProps {
  campaignIdx: number;
  proposalIdx: number;
  onClose: () => void;
}

// 매장 방문 상세(조회만).
export function VisitDetailPanel({
  campaignIdx,
  proposalIdx,
  onClose,
}: VisitDetailPanelProps) {
  const { t } = useTranslation("features/campaign-fulfillment");
  const { detail, error, mutate } = useVisitDetail(campaignIdx, proposalIdx);
  // MO 시안만 크리에이터 카드에 "인증 상태 · 확인 완료"를 씀. TAB·PC는 방문 상태.
  const isMobile = !useMediaQuery(MEDIA_QUERY.tabletUp);

  return (
    <DetailPanel
      title={t("visit.detail.title")}
      onClose={onClose}
      isNarrowOnMobile
      contentClassName="gap-4 tablet:gap-5"
    >
      {error && !detail ? (
        <LoadError onClickRetry={() => void mutate()} />
      ) : !detail ? (
        <Skeleton className="h-50 w-full" />
      ) : (
        <>
          {/* MO 제목→카드 12, TAB부터 16. */}
          <DetailSection
            title={t("detail.creator")}
            className="gap-3 tablet:gap-4"
          >
            <CreatorInfoCard
              creator={detail}
              statusLabel={
                isMobile
                  ? t("visit.detail.verifyStatus")
                  : t("visit.field.status")
              }
              status={
                isMobile && detail.status === "COMPLETED" ? (
                  <Badge size="sm" variant="green">
                    {t("visit.detail.verified")}
                  </Badge>
                ) : (
                  <FulfillmentStatusBadge
                    status={detail.status}
                    rawStatus={detail.rawStatus}
                  />
                )
              }
            />
          </DetailSection>
          {/* 제목→행·행 사이 MO 8, TAB부터 12. */}
          <DetailSection
            title={t("visit.detail.info")}
            className="gap-2 tablet:gap-3"
          >
            <div className="flex flex-col gap-2 tablet:gap-3">
              <DetailInfoRow label={t("visit.field.store")}>
                {detail.storeName ?? "-"}
              </DetailInfoRow>
              <DetailInfoRow label={t("visit.field.address")}>
                {detail.storeAddress ?? "-"}
              </DetailInfoRow>
              <DetailInfoRow label={t("visit.field.scheduled")}>
                {formatScheduleOrDash(detail.scheduledDate)}
              </DetailInfoRow>
              <DetailInfoRow label={t("visit.field.status")}>
                <FulfillmentStatusBadge
                  status={detail.status}
                  rawStatus={detail.rawStatus}
                />
              </DetailInfoRow>
              <DetailInfoRow label={t("visit.field.visitedAt")}>
                {formatDateTimeOrDash(detail.visitedAt)}
              </DetailInfoRow>
            </div>
          </DetailSection>
        </>
      )}
    </DetailPanel>
  );
}
