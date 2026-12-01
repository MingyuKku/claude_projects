import { Check, RotateCw, Settings2 } from "lucide-react";

import { ListSearch } from "@/shared/components/list-filter";
import { SEARCH_MAX_LENGTH } from "@/shared/components/progress-list";
import { useTranslation } from "@/shared/i18n";
import { cn } from "@/shared/lib/utils";
import { Button } from "@/shared/ui/button";
import {
  Drawer,
  DrawerClose,
  DrawerContent,
  DrawerTitle,
  DrawerTrigger,
} from "@/shared/ui/drawer";

import type { ManuscriptStatus } from "@/entities/campaign-progress";
import type { ProgressListParams } from "@/shared/components/progress-list";

interface ManuscriptMobileToolbarProps {
  params: ProgressListParams<ManuscriptStatus>;
  statuses: readonly ManuscriptStatus[];
  onRefresh: () => void;
}

// MO 크리에이터 리스트 탭(시안): [검색 · 필터 · 새로고침], 필터는 아래에서 올라오는 상태 목록. 고른 상태를 다시 누르면 해제.
export function ManuscriptMobileToolbar({
  params,
  statuses,
  onRefresh,
}: ManuscriptMobileToolbarProps) {
  const { t } = useTranslation("features/review-manuscript");
  const { t: tCommon } = useTranslation();
  return (
    <div className="flex items-center gap-3">
      <ListSearch
        key={params.keyword}
        keyword={params.keyword}
        onSubmitKeyword={params.setKeyword}
        maxLength={SEARCH_MAX_LENGTH}
        className="min-w-0 flex-1"
      />
      <Drawer>
        <DrawerTrigger asChild>
          <Button
            variant="outline"
            size="icon"
            aria-label={t("filter.status")}
            aria-pressed={params.status !== null}
          >
            <Settings2 />
          </Button>
        </DrawerTrigger>
        <DrawerContent>
          <DrawerTitle className="sr-only">{t("filter.status")}</DrawerTitle>
          <div role="group" aria-label={t("filter.status")} className="p-4">
            {statuses.map((status) => {
              const isSelected = params.status === status;
              return (
                <DrawerClose key={status} asChild>
                  <button
                    type="button"
                    aria-pressed={isSelected}
                    className={cn(
                      "flex w-full items-center justify-between rounded-sm p-2 text-left text-sm leading-5 outline-hidden hover:bg-accent focus-visible:bg-accent",
                      isSelected && "font-semibold",
                    )}
                    onClick={() => params.setStatus(isSelected ? "" : status)}
                  >
                    {t(`status.${status}`)}
                    {isSelected && <Check aria-hidden className="size-4" />}
                  </button>
                </DrawerClose>
              );
            })}
          </div>
        </DrawerContent>
      </Drawer>
      <Button
        variant="ghost-foreground"
        size="icon"
        aria-label={tCommon("list.filter.refresh")}
        onClick={onRefresh}
      >
        <RotateCw />
      </Button>
    </div>
  );
}
