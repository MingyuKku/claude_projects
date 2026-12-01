import { useTranslation } from "@/shared/i18n";

import { ManuscriptStatusBadge } from "./ManuscriptStatusBadge";
import { PlatformCell } from "./PlatformCell";

import type { ManuscriptRow } from "@/entities/campaign-progress";
import type { ProgressListColumn } from "@/shared/components/progress-list";

/** 원고 목록 칸(프로필·원고 확인 칸은 목록 부품이 그림). */
export function useManuscriptColumns() {
  const { t } = useTranslation("features/review-manuscript");
  const columns: ProgressListColumn<ManuscriptRow>[] = [
    {
      id: "platform",
      header: t("column.platform"),
      className: "w-25",
      isCentered: true,
      render: (row) => <PlatformCell platform={row.platform} />,
    },
    {
      id: "submittedAt",
      header: t("column.submittedAt"),
      className: "w-55",
      // 전체 제출 일시는 아직 API에 없음(Swagger 설명).
      render: () => "-",
    },
    {
      id: "postingDate",
      header: t("column.postingDate"),
      className: "w-55",
      render: (row) => row.postingExpectDate ?? "-",
    },
    {
      id: "status",
      header: t("column.status"),
      className: "w-45",
      render: (row) => (
        <ManuscriptStatusBadge status={row.status} rawStatus={row.rawStatus} />
      ),
    },
  ];
  return columns;
}
