import { useTranslation } from "@/shared/i18n";
import { Badge } from "@/shared/ui/badge";

import type { PostingStatus } from "@/entities/campaign-progress";
import type { ComponentProps } from "react";

type BadgeVariant = NonNullable<ComponentProps<typeof Badge>["variant"]>;

// 포스팅 대기 회색·포스팅 등록 파랑·승인 완료 초록(시안).
const VARIANT: Record<PostingStatus, BadgeVariant> = {
  WAITING: "gray",
  REGISTERED: "blue",
  APPROVED: "green",
};

export function PostingStatusBadge({
  status,
  rawStatus,
}: {
  status: PostingStatus | null;
  rawStatus: string;
}) {
  const { t } = useTranslation("features/confirm-posting");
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
