import { Handshake } from "lucide-react";

import { Inform } from "@/shared/components/inform";
import { ProgressMetrics } from "@/shared/components/progress-list";
import { useTranslation } from "@/shared/i18n";
import { Button } from "@/shared/ui/button";

import type { PostingConfirmList } from "@/entities/campaign-progress";

/** 집계 3칸. 못 읽었으면 "-". */
export function PostingMetrics({
  counts,
}: {
  counts: PostingConfirmList["counts"] | null;
}) {
  const { t } = useTranslation("features/confirm-posting");
  return (
    <ProgressMetrics
      items={[
        {
          id: "total",
          title: t("metric.total"),
          value: counts?.total ?? null,
          unit: t("metric.unitPeople"),
        },
        {
          id: "registered",
          title: t("metric.registered"),
          value: counts?.registered ?? null,
          unit: t("metric.unit"),
        },
        {
          id: "confirmed",
          title: t("metric.confirmed"),
          value: counts?.confirmed ?? null,
          unit: t("metric.unit"),
        },
      ]}
    />
  );
}

/** 하단 바: 결과 페이지 안내 + 캠페인 결과 확인(완료 승인 1건 이상이면 켜짐, 백엔드 확정 2026-11-24). */
export function PostingFooter({
  isDesktop,
  isResultAvailable,
  onOpenResult,
}: {
  isDesktop: boolean;
  isResultAvailable: boolean;
  onOpenResult: () => void;
}) {
  const { t } = useTranslation("features/confirm-posting");
  return (
    <div className="flex shrink-0 items-center justify-between gap-3 border-t bg-background px-5 py-3 desktop:border-t-0 desktop:pt-0">
      <Inform
        variant="line"
        // 시안: 14 / 행간 20, 아이콘 16.
        className="hidden w-auto tablet:flex"
        items={[
          {
            id: "result",
            text: t(isDesktop ? "footer.notice" : "footer.noticeShort"),
          },
        ]}
      />
      <Button
        className="ml-auto"
        disabled={!isResultAvailable}
        onClick={onOpenResult}
      >
        <Handshake />
        {t("footer.result")}
      </Button>
    </div>
  );
}
