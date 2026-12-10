import { ChevronDown, Settings2, X } from "lucide-react";
import { useId, useState } from "react";

import { Combobox } from "@/shared/components/combobox";
import { MEDIA_QUERY } from "@/shared/config";
import { useTranslation } from "@/shared/i18n";
import { useMediaQuery } from "@/shared/lib/use-media-query";
import { Button } from "@/shared/ui/button";
import {
  Dialog,
  DialogContent,
  DialogTitle,
  DialogTrigger,
} from "@/shared/ui/dialog";
import { Popover, PopoverContent, PopoverTrigger } from "@/shared/ui/popover";
import { Toggle } from "@/shared/ui/toggle";

import { CHAT_STAGES } from "../model/constants";

import type { CreatorChatCampaign } from "../model/types";
import type { CreatorChatFilters } from "../model/use-creator-chat-filters";
import type { ReactNode } from "react";

const ALL = "all";

interface CreatorChatFilterDialogProps {
  value: CreatorChatFilters;
  campaigns: CreatorChatCampaign[];
  onApply: (filters: CreatorChatFilters) => void;
}

export function CreatorChatFilterDialog({
  value,
  campaigns,
  onApply,
}: CreatorChatFilterDialogProps) {
  const { t } = useTranslation("widgets/creator-chat-workspace");
  const { t: tCommon } = useTranslation("common");
  const isTabletUp = useMediaQuery(MEDIA_QUERY.tabletUp);
  const isDesktop = useMediaQuery(MEDIA_QUERY.desktop);
  const [open, setOpen] = useState(false);
  const [draft, setDraft] = useState<CreatorChatFilters>(value);
  const titleId = useId();
  const hasChanges =
    draft.stage !== value.stage || draft.campaignIdx !== value.campaignIdx;

  // 다른 조건으로 목록이 좁혀져 선택한 캠페인이 선택지에서 빠졌어도 고른 값은 보임.
  const campaignOptions = [
    ...campaigns,
    ...(value.campaignIdx !== undefined &&
    !campaigns.some((campaign) => campaign.campaignIdx === value.campaignIdx)
      ? [{ campaignIdx: value.campaignIdx, name: null }]
      : []),
  ].map((campaign) => ({
    value: String(campaign.campaignIdx),
    label:
      campaign.name ??
      t("filter.campaignFallback", { idx: campaign.campaignIdx }),
  }));

  function handleOpenChange(next: boolean) {
    if (next) setDraft(value);
    setOpen(next);
  }

  function handleApply() {
    onApply(draft);
    setOpen(false);
  }

  const trigger = (
    <Button
      variant="outline"
      size="default"
      className="h-9.5 transition-[color,background-color,border-color,box-shadow,transform] data-[state=open]:ring-2 data-[state=open]:ring-primary data-[state=open]:ring-offset-2 desktop:h-10"
    >
      <Settings2 className="size-4" />
      {t("filter.action")}
    </Button>
  );

  const form = (
    <>
      <div className="flex flex-1 flex-col gap-2 overflow-y-auto px-4 pt-4 pb-3 tablet:flex-none tablet:gap-3 tablet:px-5 tablet:pt-5">
        <fieldset>
          <legend className="mb-2 text-sm font-medium">
            {t("filter.stage")}
          </legend>
          <div className="grid grid-cols-3 gap-2">
            {[undefined, ...CHAT_STAGES].map((stage) => (
              <Toggle
                key={stage ?? ALL}
                variant="outline"
                size="sm"
                pressed={draft.stage === stage}
                className="h-auto min-h-9 min-w-0 py-1.75 text-center whitespace-normal ko:break-keep"
                onPressedChange={() =>
                  setDraft((current) => ({ ...current, stage }))
                }
              >
                {t(`filter.stageOption.${stage ?? "ALL"}`)}
              </Toggle>
            ))}
          </div>
        </fieldset>
        <Combobox
          label={t("filter.campaign")}
          isSearchable={false}
          triggerIcon={
            <ChevronDown className="-mr-1 ml-3 size-4 shrink-0 tablet:mr-0 tablet:ml-4" />
          }
          value={draft.campaignIdx?.toString() ?? ""}
          onValueChange={(selected) =>
            setDraft((current) => ({
              ...current,
              campaignIdx: selected === ALL ? undefined : Number(selected),
            }))
          }
          options={[{ value: ALL, label: t("filter.all") }, ...campaignOptions]}
          placeholder={t("filter.campaignPlaceholder")}
          searchPlaceholder=""
          emptyText=""
        />
      </div>
      <div className="p-4 tablet:p-5">
        <Button
          type="button"
          size="default"
          className="h-9.5 w-full desktop:h-10"
          disabled={!hasChanges}
          onClick={handleApply}
        >
          {t("filter.apply")}
        </Button>
      </div>
    </>
  );

  function renderHeader(title: ReactNode) {
    return (
      <header className="flex h-15 shrink-0 items-center justify-between gap-2 pr-2 pl-4 tablet:pl-5">
        {title}
        <Button
          variant="ghost-foreground"
          size="icon-lg"
          aria-label={tCommon("action.close")}
          onClick={() => setOpen(false)}
        >
          <X />
        </Button>
      </header>
    );
  }

  // PC·TAB은 필터 버튼 아래에 붙는 팝오버, MO는 헤더 아래 전체 화면.
  if (isTabletUp) {
    return (
      <Popover open={open} onOpenChange={handleOpenChange}>
        <PopoverTrigger asChild>{trigger}</PopoverTrigger>
        <PopoverContent
          align="end"
          sideOffset={2}
          alignOffset={isDesktop ? -4 : 0}
          aria-labelledby={titleId}
          className="flex w-85 flex-col rounded-md border border-border bg-card p-0 shadow-lg"
        >
          {renderHeader(
            <h2 id={titleId} className="text-base leading-none font-semibold">
              {t("filter.title")}
            </h2>,
          )}
          {form}
        </PopoverContent>
      </Popover>
    );
  }

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogTrigger asChild>{trigger}</DialogTrigger>
      <DialogContent
        className="top-(--app-header-height) left-0 flex h-[calc(100dvh-var(--app-header-height))] w-screen max-w-none translate-x-0 translate-y-0 flex-col gap-0 rounded-none border-0 p-0 sm:max-w-none"
        overlayClassName="bg-transparent"
        showCloseButton={false}
        aria-describedby={undefined}
      >
        {renderHeader(
          <DialogTitle className="text-base leading-none font-semibold">
            {t("filter.title")}
          </DialogTitle>,
        )}
        {form}
      </DialogContent>
    </Dialog>
  );
}
