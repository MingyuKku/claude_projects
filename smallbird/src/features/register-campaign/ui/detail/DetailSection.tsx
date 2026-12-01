import { PenLine } from "lucide-react";

import { useTranslation } from "@/shared/i18n";
import { cn } from "@/shared/lib/utils";
import { Badge } from "@/shared/ui/badge";
import { Button } from "@/shared/ui/button";

import type { ReactNode } from "react";

interface DetailSectionProps {
  /** 없으면 번호 배지 없이 제목만 크게(캠페인 진행 기본정보, 시안 13288:433793). */
  number?: number;
  title: string;
  /** 넘기면 오른쪽 아래 "수정"(반려 상태의 1·2·3·5·6번). */
  onClickEdit?: () => void;
  /** PC 두 열을 위→아래로 채움(한 줄 배치의 DOM 순서를 시안 순서로 두기 위함). 값은 한 열의 줄 수. */
  columnRows?: 3;
  children: ReactNode;
}

export function DetailSection({
  number,
  title,
  onClickEdit,
  columnRows,
  children,
}: DetailSectionProps) {
  const { t } = useTranslation("features/register-campaign");

  return (
    <section className="flex flex-col rounded-lg border bg-card ds-p-5">
      <div className="flex flex-col ds-gap-5 desktop:flex-row">
        <h3
          className={cn(
            "flex shrink-0 items-center gap-2 px-4 desktop:w-75",
            // 번호 없을 때 줄 높이: MO 22 · PC 24(시안 13288:433453 · 433793)
            number === undefined
              ? "py-3.5 ds-text-base-6-semibold leading-5.5 desktop:self-start desktop:leading-6"
              : "h-12 ds-text-sm-5-medium",
          )}
        >
          {number !== undefined && (
            <Badge size="sm" className="size-5 justify-center">
              {number}
            </Badge>
          )}
          {title}
        </h3>
        <dl
          className={cn(
            "grid min-w-0 flex-1 desktop:grid-cols-2",
            columnRows === 3 &&
              "desktop:grid-flow-col desktop:grid-rows-[repeat(3,auto)]",
          )}
        >
          {children}
        </dl>
      </div>
      {onClickEdit && (
        <div className="flex justify-end pt-3">
          <Button variant="outline" onClick={onClickEdit}>
            <PenLine aria-hidden />
            {t("detail.edit")}
          </Button>
        </div>
      )}
    </section>
  );
}

interface DetailRowProps {
  label: string;
  children: ReactNode;
  /** 긴 값(주소·설명·이미지)은 두 열을 차지함. */
  isWide?: boolean;
  /** MO에서 라벨을 위, 값을 아래로 쌓음(시안의 긴 본문·썸네일 행). TAB 이상은 가로 그대로. */
  isStackedOnMobile?: boolean;
}

export function DetailRow({
  label,
  children,
  isWide,
  isStackedOnMobile,
}: DetailRowProps) {
  return (
    <div
      className={cn(
        "flex min-w-0 items-start",
        isWide && "desktop:col-span-2",
        isStackedOnMobile && "max-tablet:flex-col max-tablet:items-stretch",
      )}
    >
      <dt
        className={cn(
          // 라벨이 두 줄 이상이어도 값과 첫 줄 높이가 같게 둘 다 위쪽 기준으로 놓음. 위 패딩은 한 줄 행(48)에서 글자가 가운데 오던 위치(줄 높이 MO 16·TAB 이상 20)와 같게 계산함.
          // MO 시안은 라벨 칸 110(안쪽 글자 78)에 "포스팅 유지 기간"(92)이 오른쪽 패딩으로 삐져나와 한 줄임. 오른쪽 패딩을 빼 글자 폭 94를 둠.
          "flex min-h-12 w-27.5 shrink-0 items-start py-[calc((3rem-var(--ds-leading-5))/2)] pr-0 pl-4 ds-text-sm-5-semibold tablet:w-42.5 tablet:px-4",
          isStackedOnMobile &&
            "max-tablet:min-h-0 max-tablet:w-auto max-tablet:py-3.5 max-tablet:pr-4",
        )}
      >
        {label}
      </dt>
      <dd
        className={cn(
          "flex min-h-12 min-w-0 flex-1 items-start px-4 py-[calc((3rem-var(--ds-leading-5))/2)] ds-text-sm-5-normal wrap-anywhere",
          isStackedOnMobile &&
            "max-tablet:min-h-0 max-tablet:pt-0 max-tablet:pb-3.5",
        )}
      >
        {children}
      </dd>
    </div>
  );
}

export function StatusBadge({
  isPositive,
  children,
}: {
  isPositive: boolean;
  children: ReactNode;
}) {
  return (
    <Badge size="sm" variant={isPositive ? "green" : "gray"}>
      {children}
    </Badge>
  );
}
