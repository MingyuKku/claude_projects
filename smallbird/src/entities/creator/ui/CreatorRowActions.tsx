import { Bookmark, Mail } from "lucide-react";

import { useTranslation } from "@/shared/i18n";
import { cn } from "@/shared/lib/utils";
import { Toggle, toggleVariants } from "@/shared/ui/toggle";

import { useCreatorTerms } from "../lib/use-creator-terms";

import type { CreatorViewModel } from "../model/types";

interface CreatorRowActionsProps {
  creator: CreatorViewModel;
  onClickBookmark: (creator: CreatorViewModel) => void;
  /** 없으면 제안 버튼은 비활성. */
  onClickPropose?: (creator: CreatorViewModel) => void;
}

// 저장 여부는 아이콘 채움으로 보이므로 공통 Toggle의 선택 링은 끔.
const BOOKMARK_TOGGLE_CLASS_NAME =
  "data-[state=on]:ring-0 data-[state=on]:ring-offset-0";

// 행 오른쪽 버튼 둘(즐겨찾기·캠페인 제안). 간격은 감싸는 쪽이 정함.
export function CreatorRowActions({
  creator,
  onClickBookmark,
  onClickPropose,
}: CreatorRowActionsProps) {
  const { t } = useTranslation("entities/creator");

  return (
    <>
      <CreatorBookmarkToggle
        creator={creator}
        onClickBookmark={onClickBookmark}
      />
      {/* 시안은 Toggle이지만 제안 창을 여는 버튼이라 모양만 빌려 일반 버튼으로 그림(aria-pressed 없음). */}
      <button
        type="button"
        className={toggleVariants({ variant: "outline", size: "sm" })}
        disabled={!onClickPropose}
        onClick={() => onClickPropose?.(creator)}
        aria-label={t("action.propose", { name: creator.nickname })}
      >
        <Mail />
      </button>
    </>
  );
}

type CreatorBookmarkToggleProps = Pick<
  CreatorRowActionsProps,
  "creator" | "onClickBookmark"
>;

// 저장된 크리에이터는 채운 아이콘. 누르면 저장 창 또는 해제 알럿을 엶(부르는 쪽이 정함).
export function CreatorBookmarkToggle({
  creator,
  onClickBookmark,
}: CreatorBookmarkToggleProps) {
  const { bookmarkLabel } = useCreatorTerms();

  return (
    <Toggle
      variant="outline"
      size="sm"
      className={BOOKMARK_TOGGLE_CLASS_NAME}
      aria-label={bookmarkLabel(creator.nickname)}
      pressed={creator.isBookmarked}
      onPressedChange={() => onClickBookmark(creator)}
    >
      <Bookmark
        className={cn(creator.isBookmarked && "fill-current text-primary")}
      />
    </Toggle>
  );
}
