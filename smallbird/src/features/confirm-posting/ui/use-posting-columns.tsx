import { formatNumber, useTranslation } from "@/shared/i18n";

import { PostingStatusBadge } from "./PostingStatusBadge";

import type { PostingMetrics, PostingRow } from "@/entities/campaign-progress";
import type { ProgressListColumn } from "@/shared/components/progress-list";

const METRIC_KEYS: (keyof PostingMetrics)[] = [
  "view",
  "engagement",
  "comment",
  "interaction",
  "like",
  "share",
];

/** 서버 일시를 "YYYY-MM-DD HH:mm:ss"로(시안). 없으면 "-". */
function formatDateTime(value: string | null) {
  if (!value) return "-";
  return value.replace("T", " ").slice(0, 19);
}

/** 포스팅 확인 표 칸. 지표가 없으면(수집 실패 등) "-", 실제 0은 "0"(0134). */
export function usePostingColumns(): ProgressListColumn<PostingRow>[] {
  const { t } = useTranslation("features/confirm-posting");
  return [
    {
      id: "publishedAt",
      header: t("column.publishedAt"),
      className: "w-42",
      render: (row) => formatDateTime(row.publishedAt),
    },
    ...METRIC_KEYS.map((key) => ({
      id: key,
      header: t(`column.${key}`),
      isCentered: true,
      render: (row: PostingRow) => {
        const value = row.metrics[key];
        return value === null ? "-" : formatNumber(value);
      },
    })),
    {
      id: "status",
      header: t("column.status"),
      isCentered: true,
      render: (row) => (
        <PostingStatusBadge status={row.status} rawStatus={row.rawStatus} />
      ),
    },
  ];
}
