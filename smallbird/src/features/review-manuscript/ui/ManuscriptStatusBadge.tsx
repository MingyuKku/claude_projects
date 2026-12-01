import { useTranslation } from "@/shared/i18n";
import { Badge } from "@/shared/ui/badge";

import type { ManuscriptStatus } from "@/entities/campaign-progress";
import type { ComponentProps } from "react";

type BadgeVariant = NonNullable<ComponentProps<typeof Badge>["variant"]>;

// 수정 중 파랑·승인 완료 초록(시안). 미제출 회색·미검수 노랑은 시안에 없어 정함(스펙 §5).
const VARIANT: Record<ManuscriptStatus, BadgeVariant> = {
  NOT_SUBMITTED: "gray",
  UNREVIEWED: "yellow",
  EDITING: "blue",
  APPROVED: "green",
};

export function ManuscriptStatusBadge({
  status,
  rawStatus,
}: {
  status: ManuscriptStatus | null;
  rawStatus: string;
}) {
  const { t } = useTranslation("features/review-manuscript");
  if (!status) {
    return (
      <Badge size="sm" variant="gray">
        {rawStatus || "-"}
      </Badge>
    );
  }
  return (
    <Badge size="sm" variant={VARIANT[status]}>
      {t(`status.${status}`)}
    </Badge>
  );
}
