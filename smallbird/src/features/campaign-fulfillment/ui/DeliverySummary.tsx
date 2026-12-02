import { formatNumber, useTranslation } from "@/shared/i18n";

import { CreatorInfoCard } from "./CreatorInfoCard";
import { DetailSection } from "./DetailPanel";
import { FulfillmentStatusBadge } from "./FulfillmentStatusBadge";

import type { DeliveryDetail } from "@/entities/campaign-progress";

/** 크리에이터 정보 + 제품 정보(조회·송장 입력 공통). */
export function DeliverySummary({ detail }: { detail: DeliveryDetail }) {
  const { t } = useTranslation("features/campaign-fulfillment");
  return (
    <>
      <DetailSection title={t("detail.creator")}>
        <CreatorInfoCard
          creator={detail}
          statusLabel={t("delivery.field.status")}
          status={
            <FulfillmentStatusBadge
              status={detail.status}
              rawStatus={detail.rawStatus}
            />
          }
        />
      </DetailSection>
      {/* 옵션은 기획에서 빠짐(B-30), 시안의 옵션 줄 자리에 수량을 보임. */}
      <DetailSection title={t("delivery.detail.product")}>
        <div className="flex items-center gap-5">
          {detail.productImageUrl ? (
            <img
              src={detail.productImageUrl}
              alt=""
              className="size-20 shrink-0 rounded-sm bg-muted object-cover"
            />
          ) : (
            <div aria-hidden className="size-20 shrink-0 rounded-sm bg-muted" />
          )}
          <div className="flex min-w-0 flex-1 flex-col gap-2">
            <p className="ds-text-sm-5-semibold wrap-anywhere">
              {detail.productName}
            </p>
            <div className="flex flex-col gap-1.5">
              <div className="flex items-center justify-between gap-2 ds-text-xs-4-normal">
                <span className="font-medium text-muted-foreground">
                  {t("delivery.field.price")}
                </span>
                <span>
                  {detail.productPrice === null
                    ? "-"
                    : t("delivery.field.won", {
                        amount: formatNumber(detail.productPrice),
                      })}
                </span>
              </div>
              <div className="flex items-center justify-between gap-2 ds-text-xs-4-normal">
                <span className="font-medium text-muted-foreground">
                  {t("delivery.field.quantity")}
                </span>
                <span>{detail.quantity ?? "-"}</span>
              </div>
            </div>
          </div>
        </div>
      </DetailSection>
    </>
  );
}
