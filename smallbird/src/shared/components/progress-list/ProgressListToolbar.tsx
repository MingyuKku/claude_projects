import { RotateCw } from "lucide-react";
import { useId } from "react";

import { ListSearch, PageSizePicker } from "@/shared/components/list-filter";
import { OptionSelect } from "@/shared/components/option-select";
import { useTranslation } from "@/shared/i18n";
import { cn } from "@/shared/lib/utils";
import { Button } from "@/shared/ui/button";

import { PAGE_SIZE_OPTIONS, SEARCH_MAX_LENGTH } from "./constants";

import type { ProgressListParams } from "./use-progress-list-params";
import type { SelectOption } from "@/shared/components/option-select";
import type { ReactNode } from "react";

// 시안 폭: 상태·N개 보기 PC 120·120, TAB 155·155(양끝), MO 136·100.
const STATUS_WIDTH = {
  desktop: "w-30",
  tablet: "w-38.75",
  mobile: "w-34",
} as const;
const PAGE_SIZE_WIDTH = {
  desktop: "w-30",
  tablet: "w-38.75",
  mobile: "w-25",
} as const;

interface ProgressListToolbarProps<S extends string> {
  layout: "desktop" | "tablet" | "mobile";
  params: ProgressListParams<S>;
  statusLabel: string;
  statusOptions: SelectOption[];
  onRefresh: () => void;
  /** 화면별 추가 버튼(예: 배송 명단·송장 양식·송장 업로드). PC는 줄 오른쪽, TAB·MO는 다음 줄. */
  extraActions?: ReactNode;
  /** TAB 첫 줄이 [검색 · 상태 · 새로고침]이고 N개 보기 없음. 추가 버튼은 다음 줄. */
  isTabletSingleRow?: boolean;
  /** N개 보기를 두지 않음(포스팅 확인 시안). 개수는 주소의 기본값을 씀. */
  isPageSizeHidden?: boolean;
  /** TAB·MO 줄 묶음에 더할 클래스(화면마다 다른 줄 사이 간격). */
  className?: string;
}

// 시안: PC 한 줄 [검색 287 · 상태 120 · 새로고침 … 버튼들 · N개 보기 120],
// TAB·MO는 검색 한 줄 → [상태 · 새로고침 … N개 보기] → 버튼 줄.
export function ProgressListToolbar<S extends string>({
  layout,
  params,
  statusLabel,
  statusOptions,
  onRefresh,
  extraActions,
  isTabletSingleRow = false,
  isPageSizeHidden = false,
  className,
}: ProgressListToolbarProps<S>) {
  const { t: tCommon } = useTranslation();
  const statusLabelId = useId();
  const isDesktop = layout === "desktop";
  const isSingleRow = isTabletSingleRow && layout === "tablet";

  const search = (
    <ListSearch
      key={params.keyword}
      keyword={params.keyword}
      onSubmitKeyword={params.setKeyword}
      maxLength={SEARCH_MAX_LENGTH}
      className={
        isDesktop
          ? "w-71.75 shrink-0"
          : isSingleRow
            ? "min-w-0 flex-1"
            : undefined
      }
    />
  );
  const status = (
    <div
      className={cn("shrink-0", isSingleRow ? "w-27.5" : STATUS_WIDTH[layout])}
    >
      <span id={statusLabelId} className="sr-only">
        {statusLabel}
      </span>
      <OptionSelect
        aria-labelledby={statusLabelId}
        value={params.status ?? ""}
        options={statusOptions}
        placeholder={statusLabel}
        onChangeValue={params.setStatus}
      />
    </div>
  );
  const refresh = (
    <Button
      variant="ghost-foreground"
      size="icon"
      aria-label={tCommon("list.filter.refresh")}
      onClick={onRefresh}
    >
      <RotateCw />
    </Button>
  );
  const pageSize = !isPageSizeHidden && (
    <PageSizePicker
      pageSize={{
        value: params.pageSize,
        options: PAGE_SIZE_OPTIONS,
        onChange: params.setPageSize,
      }}
      isShort={layout === "mobile"}
      className={cn("shrink-0", PAGE_SIZE_WIDTH[layout])}
    />
  );

  if (isDesktop) {
    return (
      <div className="flex items-center gap-3">
        {search}
        {status}
        {refresh}
        <div className="ml-auto flex items-center gap-3">
          {extraActions}
          {pageSize}
        </div>
      </div>
    );
  }

  // MO 시안은 줄 사이 8, TAB은 12.
  return (
    <div className={cn("flex flex-col gap-2 tablet:gap-3", className)}>
      {isSingleRow ? (
        <div className="flex items-center gap-3">
          {search}
          {status}
          {refresh}
        </div>
      ) : (
        <>
          {search}
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              {status}
              {refresh}
            </div>
            {pageSize}
          </div>
        </>
      )}
      {extraActions && (
        <div className="grid grid-cols-3 gap-2 tablet:gap-3">
          {extraActions}
        </div>
      )}
    </div>
  );
}
