import { useTranslation } from "@/shared/i18n";
import { Badge } from "@/shared/ui/badge";

import type { DeliveryStatus, VisitStatus } from "@/entities/campaign-progress";
import type { ComponentProps } from "react";

type BadgeVariant = ComponentProps<typeof Badge>["variant"];

// 시안 배지 색: 미발송 회색 · 발송 준비 노랑 · 배송 중 파랑 · 배송 완료 초록, 방문 예정 회색 · 방문 완료 초록.
const VARIANT: Record<DeliveryStatus | VisitStatus, BadgeVariant> = {
  NOT_SHIPPED: "gray",
  PREPARING: "yellow",
  IN_TRANSIT: "blue",
  DELIVERED: "green",
  SCHEDULED: "gray",
  COMPLETED: "green",
};

/** 모르는 상태 코드는 서버 값을 회색 배지로 그대로 보임. */
export function FulfillmentStatusBadge({
  status,
  rawStatus,
}: {
  status: DeliveryStatus | VisitStatus | null;
  rawStatus: string;
}) {
  const { t } = useTranslation("features/campaign-fulfillment");
  return (
    <Badge size="sm" variant={status ? VARIANT[status] : "gray"}>
      {status ? t(`status.${status}`) : rawStatus}
    </Badge>
  );
}
