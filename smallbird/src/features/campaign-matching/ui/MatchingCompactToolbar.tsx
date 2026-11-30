import { RotateCw } from "lucide-react";
import { useId } from "react";

import { ListSearch, PageSizePicker } from "@/shared/components/list-filter";
import { OptionSelect } from "@/shared/components/option-select";
import { useTranslation } from "@/shared/i18n";
import { Button } from "@/shared/ui/button";

import { SEARCH_MAX_LENGTH } from "../model/constants";

import type { useMatchingParams } from "../lib/use-matching-params";
import type { PageSizeSelect } from "@/shared/components/list-filter";
import type { SelectOption } from "@/shared/components/option-select";

interface MatchingCompactToolbarProps {
  params: ReturnType<typeof useMatchingParams>;
  statusOptions: SelectOption[];
  pageSize: PageSizeSelect;
  onRefresh: () => void;
}

// TAB·MO 크리에이터 리스트 탭 툴바(시안): 검색 한 줄, 그 아래 [상태 · 새로고침] + 오른쪽 N개 보기.
export function MatchingCompactToolbar({
  params,
  statusOptions,
  pageSize,
  onRefresh,
}: MatchingCompactToolbarProps) {
  const { t } = useTranslation("features/campaign-matching");
  const { t: tCommon } = useTranslation();
  const statusLabelId = useId();

  return (
    <div className="flex flex-col gap-3">
      <ListSearch
        key={params.keyword}
        keyword={params.keyword}
        onSubmitKeyword={params.setKeyword}
        maxLength={SEARCH_MAX_LENGTH}
      />
      <div className="flex items-center gap-5">
        <div className="flex min-w-0 flex-1 items-center gap-2">
          <span id={statusLabelId} className="sr-only">
            {t("filter.status")}
          </span>
          <div className="min-w-0 flex-1">
            <OptionSelect
              aria-labelledby={statusLabelId}
              value={params.status ?? ""}
              options={statusOptions}
              placeholder={t("filter.status")}
              onChangeValue={params.setStatus}
            />
          </div>
          <Button
            variant="ghost-foreground"
            size="icon"
            aria-label={tCommon("list.filter.refresh")}
            onClick={onRefresh}
          >
            <RotateCw />
          </Button>
        </div>
        <PageSizePicker
          pageSize={pageSize}
          isShort={false}
          className="w-30 shrink-0"
        />
      </div>
    </div>
  );
}
